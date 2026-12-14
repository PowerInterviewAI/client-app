import { LiveSuggestion, Speaker, SuggestionState, Transcript } from '../types/app-state.js';
import { ExportFormat } from '../types/export.js';
import { Language } from '../types/language.js';
import { getExportLabels } from './export-labels.js';

interface ExportMarkdownInput {
  username: string;
  summary: string;
  transcripts: Transcript[];
  suggestions: LiveSuggestion[];
  /** Interview language. Decides the words this file adds around the model's summary. */
  language: Language;
  /** Version of the app writing the report. Passed in, since this file cannot import `electron`. */
  appVersion: string;
}

/**
 * The line under the export timestamp that says which build wrote the report. Shared by both
 * exports. It is a product name and a number, so it has no entry in `export-labels.ts`.
 */
export function buildAppVersionLine(appVersion: string): string {
  return `##### Power Interview AI v${appVersion}`;
}

/**
 * Builds the report every export format is rendered from. Kept free of any `electron` import so
 * it stays loadable outside an Electron process - see test/tools-export.test.mjs.
 */
export function buildExportMarkdown({
  username,
  summary,
  transcripts,
  suggestions,
  language,
  appVersion,
}: ExportMarkdownInput): string {
  // The summary already arrives in the interview language, headings included - the summarize
  // prompt asks for that explicitly. These are the words this file adds on top of it, and
  // leaving them English is what made the export a half-translated document.
  const labels = getExportLabels(language);

  // Add Date/Time and the app version to the summary (insert after first line). With no summary
  // there is no title to go under, and they open the document instead.
  const datetimeNow = new Date().toLocaleString();
  const stamp = `##### ${labels.dateTime}: ${datetimeNow}\n\n${buildAppVersionLine(appVersion)}`;
  let summaryPart = stamp;
  if (summary) {
    const lines = summary.split('\n');
    lines.splice(1, 0, `\n${stamp}`);
    summaryPart = lines.join('\n');
  }

  // Build Transcripts section
  const transcriptLines: string[] = [];
  for (const t of transcripts) {
    const timeStr = new Date(t.timestamp).toLocaleString();
    const speakerName = t.speaker === Speaker.Self ? username : labels.interviewer;
    transcriptLines.push(`#### ***${timeStr} | ${speakerName}***\n${t.text}\n`);
  }
  const transcriptsPart = `# **${labels.transcripts}**\n\n${transcriptLines.join('\n')}`;

  // Build Suggestions section. Finished answers only: a stopped one is half a sentence the
  // candidate never saw (the panel hides it), and a failed or cancelled one has no text at all,
  // which printed a question over an empty suggestion. The questions themselves are still in the
  // transcript section. One answer per turn, the newest, which is the one the panel ended on: a
  // question that grew was answered again in full.
  const finished = suggestions
    .filter((s) => s.state === SuggestionState.Success && s.answer.trim().length > 0)
    .filter(
      (s, i, all) =>
        s.turn === undefined || !all.slice(i + 1).some((later) => later.turn === s.turn)
    );
  const suggestionLines: string[] = [];
  for (const s of finished) {
    const timeStr = new Date(s.timestamp).toLocaleString();
    suggestionLines.push(
      `#### ***${timeStr} | ${labels.interviewer}***\n${s.last_question}\n\n#### ***${labels.suggestion}***\n${s.answer}\n`
    );
  }
  const suggestionsPart = `# **${labels.suggestions}**\n\n${suggestionLines.join('\n')}`;

  return `${summaryPart}\n\n${transcripts.length > 0 ? transcriptsPart : ''}\n\n${finished.length > 0 ? suggestionsPart : ''}`.trim();
}

/**
 * `2026-12-13_23h53m07`, in local time. Year first, zero-padded and on a 24-hour clock, so sorting
 * by name is sorting by date. Letters split the time because Windows refuses a colon. The seconds
 * keep a second export in the same minute from suggesting the first one's name.
 */
function formatFilenameDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const day = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  return `${day}_${pad(d.getHours())}h${pad(d.getMinutes())}m${pad(d.getSeconds())}`;
}

/** `<prefix>_<date>_<time>.<ext>` */
export function generateExportFilename(
  format: ExportFormat,
  prefix: string = 'pia-live',
  date: Date = new Date()
): string {
  // Anything that is not an explicit `md` falls back to docx: `format` arrives over IPC from the
  // renderer, where the type annotation is erased, so an unexpected value must not reach the
  // extension.
  const ext = format === 'md' ? 'md' : 'docx';

  return `${prefix}_${formatFilenameDate(date)}.${ext}`;
}

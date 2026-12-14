/**
 * Export is assembled as Markdown and only then converted, so the same string is what a .md
 * export writes verbatim and what the .docx converter is fed. These pin that assembly and the
 * filename extension, which is what decides the format the save dialog offers.
 *
 * Only the pure helpers are covered - exportTranscript() itself needs `dialog` and the LLM API,
 * neither of which the electron stub provides.
 */
import { createChecker, loadMain } from './helpers.mjs';

export async function run() {
  const { check, failures } = createChecker('tools-export');

  const { buildExportMarkdown, generateExportFilename } = await loadMain(
    'utils/export-markdown.js'
  );
  const { getExportLabels, hasTranslatedExportLabels } = await loadMain('utils/export-labels.js');
  const { Language } = await loadMain('types/language.js');

  const transcripts = [
    { timestamp: Date.now(), text: 'I led the migration.', speaker: 'self' },
    { timestamp: Date.now(), text: 'Tell me about a hard bug.', speaker: 'other' },
  ];
  const suggestions = [
    {
      timestamp: Date.now(),
      last_question: 'Why did you leave?',
      answer: 'Growth.',
      state: 'success',
    },
  ];

  const md = buildExportMarkdown({
    username: 'Ada Lovelace',
    summary: '# **Report**\nBody text.',
    transcripts,
    suggestions,
    language: Language.English,
    appVersion: '1.2.3',
  });

  check('keeps the summary', md.includes('# **Report**'));
  check('stamps the export time under the title', md.includes('##### Date/Time:'));
  check(
    'and the app version under that',
    /^# \*\*Report\*\*\n\n##### Date\/Time: .+\n\n##### Power Interview AI v1\.2\.3\nBody text\./.test(
      md
    )
  );
  check('emits the transcripts section', md.includes('# **Transcripts**'));
  check('emits the suggestions section', md.includes('# **Suggestions**'));
  check('labels the candidate by name', md.includes('| Ada Lovelace***'));
  check('labels everyone else as the interviewer', md.includes('| Interviewer***'));
  check(
    'carries the question and the suggested answer',
    md.includes('Why did you leave?') && md.includes('Growth.')
  );

  // Only finished answers reach the suggestions section; the questions stay in the transcript.
  const unfinished = [
    {
      timestamp: 1,
      last_question: 'Cut off?',
      answer: 'At my last company I first',
      state: 'stopped',
    },
    { timestamp: 2, last_question: 'Cancelled early?', answer: '', state: 'stopped' },
    { timestamp: 3, last_question: 'Failed?', answer: '', state: 'error', error: 'network' },
    { timestamp: 4, last_question: 'Still streaming?', answer: 'Part', state: 'loading' },
    { timestamp: 5, last_question: 'Blank success?', answer: '  ', state: 'success' },
  ];
  const mixed = buildExportMarkdown({
    username: 'Ada Lovelace',
    summary: '# **Report**',
    transcripts,
    suggestions: [...unfinished, ...suggestions],
    language: Language.English,
    appVersion: '1.2.3',
  });
  check(
    'keeps finished suggestions',
    mixed.includes('Why did you leave?') && mixed.includes('Growth.')
  );
  check(
    'drops stopped, failed, in-flight and empty suggestions',
    unfinished.every((s) => !mixed.includes(s.last_question)) && !mixed.includes('I first')
  );
  const turnAnswer = (timestamp, turn, answer) => ({ ...suggestions[0], timestamp, turn, answer });
  const grown = buildExportMarkdown({
    username: 'Ada Lovelace',
    summary: '',
    transcripts,
    suggestions: [
      turnAnswer(1, 0, 'Replaced.'),
      turnAnswer(2, 0, 'Covers both.'),
      turnAnswer(3, 1, 'Next turn.'),
      { ...turnAnswer(4, 1, 'Half'), state: 'stopped' },
    ],
    language: Language.English,
    appVersion: '1.2.3',
  });
  check(
    'a question that grew is exported once, with its newest finished answer',
    !grown.includes('Replaced.') && grown.includes('Covers both.') && grown.includes('Next turn.')
  );

  check(
    'a report with no summary still carries the app version',
    grown.startsWith('##### Date/Time:') && grown.includes('##### Power Interview AI v1.2.3\n')
  );

  const onlyUnfinished = buildExportMarkdown({
    username: 'Ada Lovelace',
    summary: '# **Report**',
    transcripts,
    suggestions: unfinished,
    language: Language.English,
    appVersion: '1.2.3',
  });
  check(
    'omits the suggestions heading when none finished',
    !onlyUnfinished.includes('# **Suggestions**') && onlyUnfinished.includes('# **Transcripts**')
  );

  const empty = buildExportMarkdown({
    username: 'Ada Lovelace',
    summary: '# **Report**',
    transcripts: [],
    suggestions: [],
    language: Language.English,
    appVersion: '1.2.3',
  });
  check('omits the transcripts heading when there are none', !empty.includes('# **Transcripts**'));
  check('omits the suggestions heading when there are none', !empty.includes('# **Suggestions**'));

  // The report is the one part of this app that is deliberately not in English. The summarize
  // prompt translates the headings it writes; everything this file adds around them used to stay
  // English, which produced the half-translated document that prompt exists to avoid.
  const es = getExportLabels(Language.Spanish);
  const spanish = buildExportMarkdown({
    username: 'Ada Lovelace',
    summary: '# **Informe**',
    transcripts,
    suggestions,
    language: Language.Spanish,
    appVersion: '1.2.3',
  });
  check(
    'the transcripts heading follows the interview language',
    spanish.includes(`# **${es.transcripts}**`)
  );
  check('the suggestions heading follows it too', spanish.includes(`# **${es.suggestions}**`));
  check('the suggestion sub-heading follows it', spanish.includes(`***${es.suggestion}***`));
  check('the interviewer is attributed in it', spanish.includes(`| ${es.interviewer}***`));
  check('the export timestamp is labelled in it', spanish.includes(`##### ${es.dateTime}:`));
  check('no English scaffolding survives', !spanish.includes('# **Transcripts**'));
  check('the candidate is still named, not translated', spanish.includes('| Ada Lovelace***'));

  // Every enum member needs an entry: a missing one is a report that is Japanese apart from the
  // five words this file contributes.
  check(
    'every language has a full set of labels',
    Object.values(Language).every((code) => {
      const labels = getExportLabels(code);
      return ['transcripts', 'suggestions', 'suggestion', 'interviewer', 'dateTime'].every(
        (key) => typeof labels?.[key] === 'string' && labels[key].length > 0
      );
    })
  );

  // An English fallback would satisfy the check above for every language, so it says nothing about
  // translation. The fallback list is a type in export-labels.ts; this pins the other half - that
  // the major languages, the ones most reports are in, are never quietly on it.
  check(
    'the major languages have labels of their own',
    [
      'es',
      'de',
      'fr',
      'pt',
      'ru',
      'ja',
      'zh',
      'zh-hk',
      'zh-tw',
      'ko',
      'hi',
      'bn',
      'ur',
      'fa',
      'ar',
      'tr',
      'vi',
      'id',
    ].every((code) => hasTranslatedExportLabels(code))
  );
  check(
    'a low-resource language falls back to English on purpose',
    !hasTranslatedExportLabels('ab') && getExportLabels('ab').transcripts === 'Transcripts'
  );

  // Resolved rather than thrown on. `configStore.getConfig()` already stops an unknown code, so
  // this is the belt over that brace - and an English heading beats an export that fails.
  check(
    'an unknown language falls back to English rather than throwing',
    getExportLabels('kl').transcripts === 'Transcripts'
  );

  const docxName = generateExportFilename('docx');
  const mdName = generateExportFilename('md');
  check('names the Word export .docx', docxName.endsWith('.docx'));
  check('names the Markdown export .md', mdName.endsWith('.md'));
  check(
    'names the live report pia-live_<date>_<time>',
    /^pia-live_\d{4}-\d{2}-\d{2}_\d{2}h\d{2}m\d{2}\.md$/.test(mdName)
  );
  const dated = (...parts) => generateExportFilename('docx', 'pia-mock', new Date(...parts));
  check(
    'takes the mock prefix, and zero-pads the date and time',
    dated(2026, 0, 5, 0, 7, 9) === 'pia-mock_2026-01-05_00h07m09.docx'
  );
  const inOrder = [
    dated(2025, 11, 31, 23, 59),
    dated(2026, 0, 5, 9, 5),
    dated(2026, 0, 5, 13, 0, 5),
    dated(2026, 0, 5, 13, 0, 40),
    dated(2026, 0, 10, 1, 0),
    dated(2026, 9, 1, 0, 0),
  ];
  check('two exports in one minute get different names', new Set(inOrder).size === inOrder.length);
  check('sorting by name sorts by date', [...inOrder].reverse().sort().join() === inOrder.join());
  // `format` crosses IPC from the renderer, where the type annotation is erased.
  check(
    'falls back to docx for an unknown format',
    generateExportFilename('exe').endsWith('.docx')
  );

  return failures;
}

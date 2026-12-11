/**
 * Which interviewer words each live question and the live bubble consist of.
 *
 * The panel shows each question once, under the answer it belongs to. Reading that off the merged
 * transcript blocks got it wrong in four ways, none of which raises an error - the panel simply
 * reads wrong:
 *
 * - a follow-up asked inside the 5-second merge window repeated the question above it;
 * - a question split by a longer pause showed only its last fragment ("Okay?" over a Kafka answer);
 * - the renderer cut the previous question off by string match, which failed whenever the ASR
 *   revised a word, and showed the answered question a second time;
 * - any candidate "mm-hmm", or speaker echo on the microphone channel, ended the interviewer's turn
 *   and cut the bubble in two.
 *
 * `utils/question-span.ts` keeps positions in the raw finals instead. The second half of this file
 * pins `visibleLiveSuggestions`, whose stopped-turn rule main mirrors when it decides whether a
 * stopped card's question is still on screen.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import ts from 'typescript';

import { createChecker, loadMain, readSource } from './helpers.mjs';

export async function run() {
  const { check, failures } = createChecker('live-turns');

  const { interviewerSpan, selfBoundary, joinTranscriptText } =
    await loadMain('utils/question-span.js');
  const { Speaker } = await loadMain('types/app-state.js');
  const { Language } = await loadMain('types/language.js');

  const other = (text, timestamp, language = Language.English) => ({
    timestamp,
    endTimestamp: timestamp + 500,
    text,
    isFinal: true,
    speaker: Speaker.Other,
    language,
  });
  const self = (text, timestamp) => ({ ...other(text, timestamp), speaker: Speaker.Self });

  // A follow-up after a finished answer: the earlier request answered final 0, so the next
  // question starts at 1 even though both finals merge into one transcript block.
  const finals = [other('Tell me about your Kafka work.', 1000), other('And why Kafka?', 4000)];
  const first = interviewerSpan(finals.slice(0, 1), 0, 0);
  check(
    'a question spans the finals it was asked in',
    first?.text === 'Tell me about your Kafka work.'
  );
  check('its end is a position in the finals', first?.through === 1);
  const followUp = interviewerSpan(finals, first.through, 0);
  check('a follow-up does not repeat the question above it', followUp?.text === 'And why Kafka?');

  // A question split by a pause longer than the merge window, with no candidate turn between.
  const paused = [other('Tell me about your Kafka work.', 1000), other('Okay?', 9000)];
  check(
    'a question split by a pause keeps its first part',
    interviewerSpan(paused, 0, 0)?.text === 'Tell me about your Kafka work. Okay?'
  );

  // Positions, not string matching: a word the final revised does not bring the old question back.
  check(
    'nothing after the answered span is no live turn',
    interviewerSpan(finals, finals.length, 0) === null
  );
  const partial = { ...other('So walk me thr', 6000), isFinal: false };
  check(
    'the live turn is the in-flight partial after the answered span',
    interviewerSpan(finals, finals.length, 0, partial)?.text === 'So walk me thr'
  );
  check(
    'and its end is when the latest words arrived',
    interviewerSpan(finals, finals.length, 0, partial)?.endTimestamp === 6500
  );

  // The candidate taking the floor bounds the turn; a backchannel or echo does not.
  check('no candidate speech is no boundary', selfBoundary([]) === 0);
  check('a candidate backchannel is not a boundary', selfBoundary([self('Mm-hmm.', 2000)]) === 0);
  check(
    'a real candidate reply is',
    selfBoundary([self('I used it for event sourcing.', 2000), self('Yeah.', 3000)]) === 2500
  );
  const reply = selfBoundary([self('I used it for event sourcing.', 2000)]);
  check(
    'interviewer words before the reply belong to no later question',
    interviewerSpan(finals, 0, reply)?.text === 'And why Kafka?'
  );

  // The candidate's final lands after their speech ends, so an interviewer who starts the next
  // question as they finish has a start before the boundary. Testing the start dropped it.
  const overlap = [other('Why not Redis?', 2300)];
  check(
    'a question started as the candidate finished is kept',
    interviewerSpan(overlap, 0, reply)?.text === 'Why not Redis?'
  );

  // Only the card that put a span on screen takes it off again.
  const svc = readSource(new URL('../src/main/services/transcript.service.ts', import.meta.url));
  check(
    "an unrendered superseded request does not pull back a visible card's words",
    /else if \(through === this\.renderedThrough\)/.test(svc)
  );
  check(
    'a gated question stays in the bubble rather than being dismissed',
    /if \(blockedByPartial \|\| skipDueToRecentSelf\) return;/.test(svc)
  );

  // Joined the way the transcript blocks are: per piece, under its own language.
  check(
    'unspaced languages join without a space',
    joinTranscriptText([
      other('次の', 0, Language.Japanese),
      other('質問です', 1, Language.Japanese),
    ]) === '次の質問です'
  );
  check('blank finals are skipped', joinTranscriptText([other('  ', 0), other('Hi', 1)]) === 'Hi');

  // Main owns the question; neither side goes back to the merged block.
  const live = readSource(
    new URL('../src/main/services/suggestion-live.service.ts', import.meta.url)
  );
  check(
    'the request sends the span as last_question',
    /last_question: question\?\.text \|\|/.test(live)
  );
  const page = readSource(new URL('../src/renderer/pages/main/index.tsx', import.meta.url));
  check('the page reads the live turn off app state', /appState\?\.liveInterviewer/.test(page));
  // The renderer's state reader copies a fixed list of fields; one it leaves out is undefined
  // everywhere, and the bubble then never appears - the words only show once a card renders.
  const reader = readSource(new URL('../src/renderer/hooks/use-app-state.tsx', import.meta.url));
  check(
    'the renderer state reader carries the live turn through',
    /liveInterviewer: raw\.liveInterviewer/.test(reader)
  );
  check(
    'and no longer derives it from the transcript',
    !/liveInterviewerTurn\(/.test(page) &&
      !/liveInterviewerTurn/.test(
        readSource(new URL('../src/renderer/lib/live-turns.ts', import.meta.url))
      )
  );

  // A mock hint starts as soon as its question is installed, while the voice is still reading it;
  // a question bubble in the hints panel showed the whole question before it had been spoken.
  const mock = readSource(
    new URL('../src/renderer/pages/mock-interview/session.tsx', import.meta.url)
  );
  check('the mock hints panel shows no question bubbles', /showQuestions=\{false\}/.test(mock));

  // visibleLiveSuggestions: transpiled from source with its one runtime import stubbed.
  const source = readSource(new URL('../src/renderer/lib/live-turns.ts', import.meta.url)).replace(
    /^import .*'@\/types\/suggestion';$/m,
    "const SuggestionState = { Stopped: 'stopped' };"
  );
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pia-live-turns-'));
  const file = path.join(dir, 'live-turns.mjs');
  fs.writeFileSync(file, outputText);
  const { visibleLiveSuggestions } = await import(pathToFileURL(file).href);

  const card = (state, answer = 'An answer.') => ({ state, answer });
  const done = card('success');
  check(
    'a stopped turn with something newer is dropped',
    visibleLiveSuggestions([card('stopped'), done]).length === 1
  );
  check(
    'the newest stopped turn with text stays until replaced',
    visibleLiveSuggestions([done, card('stopped')]).length === 2
  );
  check(
    'a newest stopped turn with no text is dropped',
    visibleLiveSuggestions([done, card('stopped', '  ')]).length === 1
  );
  check('the mirror in main agrees', /s\.answer\.trim\(\) === ''/.test(live));

  fs.rmSync(dir, { recursive: true, force: true });
  return failures;
}

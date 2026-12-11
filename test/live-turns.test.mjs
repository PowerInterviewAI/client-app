/**
 * Which interviewer words each live question and the live bubble consist of.
 *
 * Interviewer speech is grouped the way the transcript panel groups it, and each turn is shown once
 * with the answer to all of it. Getting that wrong raises no error - the panel simply reads wrong:
 *
 * - a follow-up inside the 5-second merge window belongs to the question above it, and its answer
 *   replaces the earlier one only once there is something to read;
 * - a question split by a longer pause showed only its last fragment ("Okay?" over a Kafka answer);
 * - matching the question by text failed whenever the ASR revised a word;
 * - any candidate "mm-hmm" ended the interviewer's turn and cut the bubble in two;
 * - an interviewer "okay" after a question asked for a new answer to it.
 *
 * `utils/question-span.ts` keeps positions in the raw finals instead. The rest of this file drives
 * the real services through those cases, and pins `visibleLiveSuggestions` and `groupLiveTurns`.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import ts from 'typescript';

import { createChecker, loadMain, readSource } from './helpers.mjs';

export async function run() {
  const { check, failures } = createChecker('live-turns');

  const { interviewerSpan, selfBoundary, joinTranscriptText, turnStart } =
    await loadMain('utils/question-span.js');
  const { classifyInterviewerTurn, TurnVerdict } = await loadMain('utils/interviewer-turn.js');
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

  const finals = [other('Tell me about your Kafka work.', 1000), other('And why Kafka?', 4000)];
  const first = interviewerSpan(finals.slice(0, 1), 0, 0);
  check(
    'a question spans the finals it was asked in',
    first?.text === 'Tell me about your Kafka work.'
  );
  check('its end is a position in the finals', first?.through === 1);

  // Where a turn starts.
  const ends = (...positions) => new Set(positions);
  check('a follow-up inside the window is the same turn', turnStart(finals, 0, ends(1)) === 0);
  const later = [finals[0], other('And why Kafka?', 9000)];
  check(
    'a question after an answer and a long pause is a new turn',
    turnStart(later, 0, ends(1)) === 1
  );
  check('a long pause before any answer is not', turnStart(later, 0, ends()) === 0);
  check('nor once the whole of it has been answered', turnStart(later, 0, ends(2)) === 0);
  check(
    'a filler after the answer does not keep the turn open',
    turnStart([finals[0], other('Okay.', 3000), other('And why Kafka?', 12000)], 0, ends(1)) === 2
  );
  check(
    'words still unanswered before the pause do',
    turnStart([finals[0], other('And why Kafka?', 3000), other('Or Redis?', 12000)], 0, ends(1)) ===
      0
  );
  check(
    'the id holds from partial to final',
    turnStart([finals[0]], 0, ends(1), later[1]) === turnStart(later, 0, ends(1))
  );

  // A question split by a pause longer than the merge window, with no candidate turn between.
  const paused = [other('Tell me about your Kafka work.', 1000), other('Okay?', 9000)];
  check(
    'a question split by a pause keeps its first part, on a line of its own',
    interviewerSpan(paused, 0, 0)?.text === 'Tell me about your Kafka work.\nOkay?'
  );

  // The last block alone is pure backchannel, and classifying that dropped the question before it.
  check(
    'the whole turn is classified, not its last block',
    classifyInterviewerTurn(interviewerSpan(paused, 0, 0).text) === TurnVerdict.Answer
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

  await runServices(check);

  // visibleLiveSuggestions: transpiled from source with its one runtime import stubbed.
  const source = readSource(new URL('../src/renderer/lib/live-turns.ts', import.meta.url)).replace(
    /^import .*'@\/types\/suggestion';$/m,
    "const SuggestionState = { Stopped: 'stopped', Error: 'error' };"
  );
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pia-live-turns-'));
  const file = path.join(dir, 'live-turns.mjs');
  fs.writeFileSync(file, outputText);
  const { visibleLiveSuggestions, groupLiveTurns } = await import(pathToFileURL(file).href);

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

  const answerTo = (timestamp, turn, state = 'success', answer = `A${timestamp}`) => ({
    timestamp,
    turn,
    state,
    answer,
    last_question: `Q${timestamp}`,
  });
  const shape = (groups) =>
    groups.map((g) => `${g.key}:${g.cards.map((c) => c.timestamp)}`).join(' ');
  const a1 = answerTo(1, 0);
  check(
    'a pending replacement leaves the earlier answer, with itself under it',
    shape(groupLiveTurns([a1, answerTo(2, 0, 'pending', '')])) === 'turn-0:1,2'
  );
  check(
    'so does a failed one, even with text streamed before it failed',
    shape(groupLiveTurns([a1, answerTo(2, 0, 'error', 'Half')])) === 'turn-0:1,2'
  );
  const replaced = groupLiveTurns([a1, answerTo(2, 0, 'loading', 'So')]);
  check('its first text replaces the earlier answer', shape(replaced) === 'turn-0:2');
  check('and the question is the grown one', replaced[0].question === 'Q2');
  check('turns stay apart', shape(groupLiveTurns([a1, answerTo(2, 1)])) === 'turn-0:1 turn-1:2');
  check(
    'cards with no turn, the mock hints, stay apart',
    shape(groupLiveTurns([answerTo(1), answerTo(2)])) === 'card-1:1 card-2:2'
  );
  const growing = groupLiveTurns([a1], { turn: 0, text: 'Q1 and more', endTimestamp: 9 });
  check(
    'live words grow the question they belong to',
    shape(growing) === 'turn-0:1' &&
      growing[0].question === 'Q1 and more' &&
      growing[0].speakingSince === 9
  );
  check(
    'and a new turn gets a bubble of its own',
    shape(groupLiveTurns([a1], { turn: 1, text: 'New', endTimestamp: 9 })) === 'turn-0:1 turn-1:'
  );

  fs.rmSync(dir, { recursive: true, force: true });
  return failures;
}

/** The real transcript and suggestion services, over a scripted model stream and clock. */
async function runServices(check) {
  const { transcriptService } = await loadMain('services/transcript.service.js');
  const { liveSuggestionService } = await loadMain('services/suggestion-live.service.js');
  const { appStateService } = await loadMain('services/app-state.service.js');

  const realNow = Date.now;
  const realApi = liveSuggestionService.llmApi;
  let clock = realNow();
  Date.now = () => clock;

  const streams = [];
  liveSuggestionService.llmApi = {
    generateLiveSuggestions: async (_body, signal) => {
      let push;
      const body = new ReadableStream({ start: (c) => void (push = c) });
      signal.addEventListener('abort', () => {
        try {
          push.error(signal.reason);
        } catch {
          // already closed
        }
      });
      streams.push(push);
      return body;
    },
  };

  const settle = () => new Promise((resolve) => setTimeout(resolve, 20));
  const state = () => appStateService.getState();
  const live = () => state().liveInterviewer;
  const say = async (channel, type, text, afterMs = 1000) => {
    clock += afterMs;
    await transcriptService.ingest(channel, type, text);
    await settle();
  };
  const asks = (text, afterMs) => say('ch_0', 'final', text, afterMs);
  const answers = async (text) => {
    clock += 100;
    streams.at(-1).enqueue(new TextEncoder().encode(text));
    streams.at(-1).close();
    await settle();
  };
  const reset = async () => {
    await liveSuggestionService.clear();
    transcriptService.clear();
    await settle();
    streams.length = 0;
  };
  const cards = () => state().liveSuggestions;

  try {
    await transcriptService.start();
    await reset();

    await asks('How did you scale it?');
    await answers('I sharded it.');
    check('an answered turn leaves no live words', live() === null && cards().length === 1);

    await asks('Okay.', 2000);
    check('a filler after the answer asks for nothing', streams.length === 1);
    check('and does not touch the question', live() === null);

    await say('ch_0', 'partial', 'And what about', 2000);
    check(
      'a follow-up grows the answered question',
      live()?.turn === cards()[0].turn &&
        live()?.text === 'How did you scale it? Okay. And what about'
    );
    await asks('And what about the database?', 500);
    await answers('Both.');
    check(
      'its answer is for the same turn and the whole question',
      streams.length === 2 &&
        cards().at(-1).turn === cards()[0].turn &&
        cards().at(-1).last_question === 'How did you scale it? Okay. And what about the database?'
    );

    await say('ch_0', 'partial', 'Why did you', 8000);
    const id = live()?.turn;
    check('after an answer and a long pause the turn is new', live()?.text === 'Why did you');
    await asks('Why did you leave?', 500);
    await answers('Growth.');
    check('and keeps its id', cards().at(-1).turn === id && id !== cards()[0].turn);

    await reset();
    await asks('How did you scale it?');
    await asks('Right.', 2000);
    check('a filler does not supersede an answer on its way', streams.length === 1);
    check('nor take its question off screen', live()?.text.startsWith('How did you scale it?'));
    await answers('I sharded it.');
    check('which still lands', cards().length === 1 && cards()[0].state === 'success');

    await reset();
    await asks('How did you scale the Kafka pipeline?');
    await asks('And what broke?', 8000);
    await answers('Both.');
    check(
      'a pause inside an unanswered question is a new line of the same turn',
      cards().at(-1).last_question === 'How did you scale the Kafka pipeline?\nAnd what broke?'
    );
    await say('ch_0', 'partial', 'And how', 2000);
    check('and answering it does not split it', live()?.turn === cards().at(-1).turn);

    await reset();
    await say('ch_0', 'partial', 'So tell me how you');
    await say('ch_1', 'final', 'Mm-hmm.', 500);
    check('a candidate backchannel does not split the question', live()?.turn === 0);
    await asks('So tell me how you scaled it?', 4000);
    check('nor cost it its answer', streams.length === 1);
    await answers('I sharded it.');
    await say('ch_1', 'final', 'I sharded it across regions.', 3000);
    await say('ch_0', 'partial', 'And why', 500);
    check('a real reply ends the turn', live()?.turn === 1 && live()?.text === 'And why');

    await reset();
    await asks('How did you scale it?');
    await answers('I sharded it.');
    await asks('And can you hold on?', 2000);
    await answers('NO_SUGGESTION_NEEDED');
    check(
      'a suppressed replacement leaves the earlier answer',
      cards().length === 1 && cards()[0].answer === 'I sharded it.' && live() === null
    );
  } finally {
    await reset();
    await transcriptService.stop();
    Date.now = realNow;
    liveSuggestionService.llmApi = realApi;
  }
}

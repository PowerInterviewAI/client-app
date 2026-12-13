/**
 * Which interviewer words each turn on the live panel consists of.
 *
 * The live panel is the only place the interviewer's words appear on screen. Each turn is shown
 * once, with the answer to all of it when there is one. Getting that wrong raises no error - the
 * panel simply reads wrong:
 *
 * - a follow-up inside the 5-second merge window belongs to the question above it, and its answer
 *   replaces the earlier one only once there is something to read;
 * - a question split by a longer pause showed only its last fragment ("Okay?" over a Kafka answer);
 * - matching the question by text failed whenever the ASR revised a word;
 * - any candidate "mm-hmm" ended the interviewer's turn and cut the bubble in two;
 * - an interviewer "okay" after a question asked for a new answer to it;
 * - a turn that got no answer left the screen when the candidate spoke, or when the next was answered;
 * - a candidate stalling with "Good question, let me think" lost the answer altogether.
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

  const { interviewerSpan, replyEnds, joinTranscriptText, turnStart, turnStarts, uncoveredTurns } =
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
  check('a follow-up inside the window is the same turn', turnStart(finals, [], ends(1)) === 0);
  const later = [finals[0], other('And why Kafka?', 9000)];
  check(
    'a question after an answer and a long pause is a new turn',
    turnStart(later, [], ends(1)) === 1
  );
  check('a long pause before any answer is not', turnStart(later, [], ends()) === 0);
  check('nor once the whole of it has been answered', turnStart(later, [], ends(2)) === 0);
  check(
    'a filler after the answer does not keep the turn open',
    turnStart([finals[0], other('Okay.', 3000), other('And why Kafka?', 12000)], [], ends(1)) === 2
  );
  const nods = [3000, 7000, 11000].map((at) => other('Okay.', at));
  check(
    'nor do several, each soon after the last',
    turnStart([finals[0], ...nods, other('And why Kafka?', 15000)], [], ends(1)) === 4
  );
  check(
    'words still unanswered before the pause do',
    turnStart(
      [finals[0], other('And why Kafka?', 3000), other('Or Redis?', 12000)],
      [],
      ends(1)
    ) === 0
  );
  check(
    'the id holds from partial to final',
    turnStart([finals[0]], [], ends(1), ends(), later[1]) === turnStart(later, [], ends(1))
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
  check('a candidate backchannel is not a reply', replyEnds([self('Mm-hmm.', 2000)]).length === 0);
  check(
    'a real candidate reply is',
    replyEnds([self('I used it for event sourcing.', 2000), self('Yeah.', 3000)]).join() === '2500'
  );
  // Their last words land after the interviewer has begun.
  const halves = [
    other('So tell me about a time when you', 1000),
    other('disagreed with your manager.', 4000),
  ];
  const tail = { ...self('and then we shipped it.', 500), endTimestamp: 1700 };
  check(
    'one finishing as the question starts does not cut it in two',
    turnStarts(halves, replyEnds([tail], halves), ends()).join() === '0'
  );
  const abrupt = [{ ...other('And how', 1000), endTimestamp: 1000 }, halves[1]];
  check(
    'nor when its first words had no partial',
    turnStarts(abrupt, replyEnds([tail], abrupt), ends()).join() === '0'
  );
  check(
    'and still ends what was asked before it',
    turnStarts(
      [other('First?', 0), halves[0], halves[1]],
      replyEnds([{ ...tail, timestamp: 600 }], [other('First?', 0), halves[0]]),
      ends()
    ).join() === '0,1'
  );
  check(
    'one who talks on past it took the floor',
    turnStarts(halves, replyEnds([{ ...tail, endTimestamp: 3500 }], halves), ends()).join() ===
      '0,1'
  );
  check(
    'nor does a remark said over their last words open the next one',
    replyEnds([tail], [other('Right.', 1000)]).join() === '1700'
  );
  check(
    'a whole question said over them stays one of its own',
    replyEnds([tail], [other('With Postgres?', 1000)]).join() === '1000,1700'
  );
  const [reply] = replyEnds([self('I used it for event sourcing.', 2000)]);
  check('each reply starts a turn', turnStarts(finals, [2500], ends()).join() === '0,1');
  check(
    'the candidate having the floor puts the turn after every final',
    turnStart(finals, [9000], ends()) === 2
  );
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

  // A reply heard late cuts a turn in two whose card is already on screen with all of it.
  const cut = uncoveredTurns({
    otherFinals: [...finals, other('Okay.', 6000)],
    partial: { ...other('and how it relates to', 7000), isFinal: false },
    replies: [3000],
    answeredEnds: ends(),
    splits: ends(),
    answeredThrough: 0,
    shown: new Map([[0, 2]]),
    active: true,
  });
  check(
    'words a card shows past the cut are not drawn a second time',
    cut.length === 1 && cut[0].turn === 2 && cut[0].text === 'Okay. and how it relates to'
  );

  // Joined the way the transcript blocks are: per piece, under its own language.
  check(
    'unspaced languages join without a space',
    joinTranscriptText([
      other('次の', 0, Language.Japanese),
      other('質問です', 1, Language.Japanese),
    ]) === '次の質問です'
  );
  const sentence = `${'We run a large platform with many teams '.repeat(7)}and that is the background.`;
  check(
    'a long introduction breaks into paragraphs at a sentence end',
    joinTranscriptText([other(sentence, 0), other('So tell me about you.', 1)]) ===
      `${sentence}\nSo tell me about you.`
  );
  check(
    'never inside a sentence',
    !joinTranscriptText([other(sentence.slice(0, -1), 0), other('and more.', 1)]).includes('\n')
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
  check('the page reads the turns off app state', /appState\?\.interviewerTurns/.test(page));
  check('the page shows no transcript', !/transcripts/i.test(page));
  // The renderer's state reader copies a fixed list of fields; one it leaves out is undefined
  // everywhere, and the bubble then never appears - the words only show once a card renders.
  const reader = readSource(new URL('../src/renderer/hooks/use-app-state.tsx', import.meta.url));
  check(
    'the renderer state reader carries the turns through',
    /interviewerTurns: raw\.interviewerTurns/.test(reader) &&
      /onlyCandidateHeard: raw\.onlyCandidateHeard/.test(reader)
  );
  // Earlier hints have no question beside them, and the last one answers the question that left.
  const mock = readSource(
    new URL('../src/renderer/pages/mock-interview/session.tsx', import.meta.url)
  );
  check(
    'the mock interview shows the hint for the question on screen and no other',
    /<MockHintPanel\s+hint=\{latestHint\?\.last_question === currentQuestion\?\.text \? latestHint : undefined\}/.test(
      mock
    )
  );

  await runServices(check);

  // visibleLiveSuggestions: transpiled from source with its one runtime import stubbed.
  const source = readSource(new URL('../src/renderer/lib/live-turns.ts', import.meta.url)).replace(
    /^import .*'@\/types\/suggestion';$/m,
    "const SuggestionState = { Stopped: 'stopped', Error: 'error', Success: 'success' };"
  );
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pia-live-turns-'));
  const file = path.join(dir, 'live-turns.mjs');
  fs.writeFileSync(file, outputText);
  const { visibleLiveSuggestions, groupLiveTurns, focusOf } = await import(
    pathToFileURL(file).href
  );

  const card = (state, answer = 'An answer.') => ({ state, answer });
  const done = card('success');
  check(
    'a stopped turn with no text is dropped',
    visibleLiveSuggestions([card('stopped', ''), done]).length === 1
  );
  check(
    'one being read when the session stopped stays, a later answer finished or not',
    visibleLiveSuggestions([card('stopped'), done]).length === 2
  );
  check(
    'the newest stopped turn with text stays until replaced',
    visibleLiveSuggestions([done, card('stopped')]).length === 2
  );
  check(
    'stopping with two answers streaming keeps both',
    visibleLiveSuggestions([card('stopped'), card('stopped')]).length === 2
  );
  check(
    'or the one being read, when the next had no text yet',
    visibleLiveSuggestions([card('stopped'), card('stopped', '')]).length === 1
  );
  check(
    'a newest stopped turn with no text is dropped',
    visibleLiveSuggestions([done, card('stopped', '  ')]).length === 1
  );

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
    'so does one that failed after a word or two',
    shape(groupLiveTurns([a1, answerTo(2, 0, 'error', 'Half')])) === 'turn-0:1,2'
  );
  const lost = answerTo(2, 0, 'error', '**Sharding**\n- by cus');
  check(
    'one that failed part-way through is kept, with the finished answer back under it',
    shape(groupLiveTurns([a1, lost])) === 'turn-0:2,1'
  );
  check(
    'which is the one to read while another is tried',
    shape(groupLiveTurns([a1, lost, answerTo(3, 0, 'pending', '')])) === 'turn-0:1,3'
  );
  check(
    'a few words stay when nothing else is there to read',
    groupLiveTurns([answerTo(1, 0, 'error', 'I sharded')])[0].cards[0].answer === 'I sharded'
  );
  const barely = groupLiveTurns([a1, answerTo(2, 0, 'loading', 'So')]);
  check('its first word does not replace the earlier answer', shape(barely) === 'turn-0:1,2');
  check('nor show under it', barely[0].cards[1].answer === '');
  check('the question is the grown one', barely[0].question === 'Q2');
  check(
    'a whole first line does',
    shape(groupLiveTurns([a1, answerTo(2, 0, 'loading', '**Sharding**\n')])) === 'turn-0:2'
  );
  check('so does a short finished one', shape(groupLiveTurns([a1, answerTo(2, 0)])) === 'turn-0:2');
  check(
    'one cut off before that leaves the earlier answer alone',
    shape(groupLiveTurns([a1, answerTo(2, 0, 'stopped', 'So')])) === 'turn-0:1'
  );
  check(
    'a first answer shows from its first word',
    groupLiveTurns([answerTo(1, 0, 'loading', 'So')])[0].cards[0].answer === 'So'
  );
  check('turns stay apart', shape(groupLiveTurns([a1, answerTo(2, 1)])) === 'turn-0:1 turn-1:2');
  check(
    'cards with no turn, the mock hints, stay apart',
    shape(groupLiveTurns([answerTo(1), answerTo(2)])) === 'card-1:1 card-2:2'
  );
  const words = (turn, text, open = false) => ({ turn, text, endTimestamp: 9, open });
  const growing = groupLiveTurns([a1], [words(0, 'Q1 and more', true)]);
  check(
    'uncovered words grow the question they belong to',
    shape(growing) === 'turn-0:1' &&
      growing[0].question === 'Q1 and more' &&
      growing[0].speakingSince === 9
  );
  const mixed = groupLiveTurns(
    [a1, answerTo(2, 3)],
    [words(1, 'We use AWS.'), words(2, 'And five teams.'), words(4, 'Next', true)]
  );
  check(
    'unanswered turns sit where they were spoken',
    shape(mixed) === 'turn-0:1 turn-1: turn-2: turn-3:2 turn-4:'
  );
  check(
    'and one right after another shares its label',
    mixed.map((g) => g.continued).join() === 'false,false,true,true,false'
  );
  check('only the open one is live', mixed.filter((g) => g.speakingSince).length === 1);

  // What is highlighted and held in view.
  const key = (g) => g?.key;
  const waiting = focusOf(groupLiveTurns([a1, answerTo(2, 1, 'pending', '')]));
  check('a turn waiting for its answer does not take the focus', key(waiting.active) === 'turn-0');
  check('but its question is kept in sight', key(waiting.open) === 'turn-1');
  const begun = focusOf(groupLiveTurns([a1, answerTo(2, 1, 'loading', 'So')]));
  check('it does with its first word', key(begun.active) === 'turn-1' && !begun.open);
  check(
    'a failure takes it too',
    key(focusOf(groupLiveTurns([a1, answerTo(2, 1, 'error', '')])).active) === 'turn-1'
  );
  const opening = focusOf(groupLiveTurns([answerTo(1, 0, 'pending', '')]));
  check('the first turn has it from the start', key(opening.active) === 'turn-0' && !opening.open);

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

  // The services' own timers run on the scripted clock too; the test's waits stay on the real one.
  const realSetTimeout = globalThis.setTimeout;
  const realClearTimeout = globalThis.clearTimeout;
  const timers = new Map();
  let timerId = 0;
  const fakeTimers = () => {
    globalThis.setTimeout = (fn, ms = 0) => {
      timers.set(++timerId, { fn, at: clock + ms });
      return timerId;
    };
    globalThis.clearTimeout = (id) => {
      if (!timers.delete(id)) realClearTimeout(id);
    };
  };
  const pass = async (ms) => {
    const end = clock + ms;
    for (;;) {
      const [id, timer] =
        [...timers].filter(([, t]) => t.at <= end).sort((x, y) => x[1].at - y[1].at)[0] ?? [];
      if (!timer) break;
      timers.delete(id);
      clock = Math.max(clock, timer.at);
      timer.fn();
      await settle();
    }
    clock = end;
    await settle();
  };

  const streams = [];
  const bodies = [];
  const failures = [];
  let requests = 0;
  liveSuggestionService.llmApi = {
    generateLiveSuggestions: async (body, signal) => {
      requests += 1;
      bodies.push(body);
      const failure = failures.shift();
      if (failure) throw failure;
      let push;
      const stream = new ReadableStream({ start: (c) => void (push = c) });
      signal.addEventListener('abort', () => {
        try {
          push.error(signal.reason);
        } catch {
          // already closed
        }
      });
      streams.push(push);
      return stream;
    },
  };

  const settle = () => new Promise((resolve) => realSetTimeout(resolve, 10));
  const state = () => appStateService.getState();
  const turns = () => state().interviewerTurns;
  const live = () => turns().find((t) => t.open) ?? null;
  const say = async (channel, type, text, afterMs = 1000) => {
    await pass(afterMs);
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
    bodies.length = 0;
    requests = 0;
  };
  const cards = () => state().liveSuggestions;

  try {
    fakeTimers();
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
      'words after an answer are drawn below it while they arrive, so it does not move',
      live()?.turn > cards()[0].turn && live()?.text === 'Okay. And what about'
    );
    await asks('And what about the database?', 500);
    await answers('Both.');
    check(
      'a follow-up question then joins the one it adds to, and its answer is for both',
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
    check(
      'nor take its question off screen',
      cards().at(-1)?.last_question === 'How did you scale it?'
    );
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
    check(
      'and answering it does not split it',
      cards().at(-1).turn === 0 && turns().every((turn) => turn.turn === 2)
    );

    await reset();
    await asks('How did you scale it?');
    await answers('I sharded it.');
    await asks('Okay.', 1000);
    await say('ch_0', 'partial', 'Tell me about a', 8000);
    const arriving = live();
    await asks('Tell me about a failure.', 500);
    check(
      'a new question after a long pause is drawn once, the same from its first word',
      arriving?.text === 'Tell me about a' && arriving.turn === live()?.turn
    );

    // The candidate is still finishing their answer when the next question begins.
    await reset();
    await asks('How did you scale it?');
    await answers('I sharded it.');
    await say('ch_1', 'partial', 'We split it by customer and then', 1000);
    await say('ch_0', 'partial', 'So tell me about', 500);
    await say('ch_0', 'final', 'So tell me about a time when you', 500);
    await say('ch_1', 'final', 'We split it by customer and then we shipped it.', 200);
    await say('ch_0', 'final', 'disagreed with your manager.', 800);
    check(
      'a question that starts over the end of an answer is one question',
      live()?.text === 'So tell me about a time when you disagreed with your manager.'
    );

    // A remark while the answer is read aloud: in the question it pushed the answer down, then back.
    await reset();
    await asks('How would you design a rate limiter?');
    await answers('Start with a token bucket.');
    const questions = [];
    for (const heard of ['You can', 'You can assume a single', 'You can assume a single region']) {
      await say('ch_0', 'partial', heard, 300);
      questions.push(turns().some((turn) => turn.turn === cards()[0].turn));
    }
    const remark = live()?.turn;
    await asks('You can assume a single region to start.', 300);
    check(
      'a remark after an answer never touches its question, and keeps its place when it is whole',
      !questions.includes(true) && remark === 1 && turns().at(-1)?.turn !== cards()[0].turn
    );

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
    check(
      'and its words stay on the question',
      turns()[0]?.text === 'How did you scale it? And can you hold on?'
    );

    // Everything the interviewer says stays, answered or not.
    await reset();
    await asks('We run everything on AWS.');
    await pass(1000);
    await answers('NO_SUGGESTION_NEEDED');
    check(
      'a statement that needs no answer stays',
      turns()[0]?.text === 'We run everything on AWS.'
    );
    check('but is no longer waiting for one', turns()[0]?.open === false);
    await say('ch_1', 'final', 'Right, we used that at my last job too.', 1000);
    check('and the candidate speaking does not remove it', turns().length === 1);
    await asks('How did you scale it?', 3000);
    await answers('I sharded it.');
    check(
      'nor does the next question being answered',
      turns().length === 1 && turns()[0].turn === 0 && cards().length === 1
    );

    await reset();
    await say('ch_0', 'partial', 'Okay');
    check('a filler never appears', turns().length === 0);
    await say('ch_0', 'partial', 'Okay so tell me', 300);
    check('until it turns out to be a question', live()?.text === 'Okay so tell me');

    // An answer that has started to appear is finished, whatever is said meanwhile.
    const writes = async (stream, text) => {
      stream.enqueue(new TextEncoder().encode(text));
      await settle();
    };
    const ends = async (stream) => {
      stream.close();
      await settle();
    };
    await reset();
    await asks('How did you scale it?');
    await writes(streams[0], 'I shar');
    await say('ch_1', 'final', 'I sharded it across three regions.', 3000);
    await asks('We did that as well.', 3000);
    await pass(1000);
    check('a remark is sent', requests === 2);
    await writes(streams[0], 'ded it.');
    check('and does not cut off the answer', cards()[0].answer === 'I sharded it.');
    await answers('NO_SUGGESTION_NEEDED');
    await ends(streams[0]);
    check('which finishes', cards().length === 1 && cards()[0].state === 'success');

    await reset();
    await asks('How did you scale it?');
    await writes(streams[0], 'I shar');
    await say('ch_1', 'final', 'I sharded it across three regions.', 3000);
    await asks('What broke?', 3000);
    await answers('The network.');
    await writes(streams[0], 'ded it.');
    await ends(streams[0]);
    check(
      'nor does the next question: both are answered, in order',
      cards()
        .map((c) => c.answer)
        .join() === 'I sharded it.,The network.'
    );

    // With nothing on screen yet there is nothing to keep.
    await reset();
    await asks('How did you scale it?');
    await say('ch_1', 'final', 'Sorry, could you say that again please?', 1000);
    await asks('What broke?', 3000);
    await answers('The network.');
    check(
      'a question replaced before its answer began stays on screen without one',
      cards()
        .map((c) => c.answer)
        .join() === ',The network.' &&
        turns()
          .map((t) => t.text)
          .join() === 'How did you scale it?'
    );

    // A remark straight after a question must not cost the question its answer.
    await reset();
    await asks('How did you scale it?');
    await say('ch_1', 'final', 'Sure, so let me think about it.', 1000);
    await asks('Take all the time you need.', 3000);
    await pass(1000);
    check('a remark leaves a waiting question alone', requests === 2);
    await answers('NO_SUGGESTION_NEEDED');
    await writes(streams[0], 'I sharded it.');
    await ends(streams[0]);
    check('which still gets its answer', cards()[0]?.answer === 'I sharded it.');

    await reset();
    await asks('How did you scale it?');
    await writes(streams[0], 'I shar');
    await liveSuggestionService.stop();
    await settle();
    check('stopping the session does cut it off', cards()[0].state === 'stopped');

    await reset();
    await asks('How did you scale it?');
    await writes(streams[0], 'I sharded');
    streams[0].error(new TypeError('terminated'));
    await settle();
    check(
      'a connection lost part-way keeps the text and explains itself in words',
      cards()[0].answer === 'I sharded' && !/terminated/.test(cards()[0].error) && requests === 1
    );

    // The candidate stalling.
    await reset();
    await say('ch_0', 'partial', 'How did you');
    await say('ch_1', 'partial', 'That is a good', 500);
    await asks('How did you scale it?', 200);
    check('a question asked over the candidate waits', requests === 0);
    await say('ch_1', 'final', 'That is a good question, let me think.', 1500);
    check('and keeps its words on screen', turns()[0]?.text === 'How did you scale it?');
    await pass(1900);
    check('until they have been quiet', requests === 0);
    await pass(200);
    check('then it is sent', requests === 1);
    await answers('I sharded it.');
    check(
      'and its answer lands on the question',
      cards()[0]?.turn === 0 && cards()[0]?.last_question === 'How did you scale it?'
    );

    await reset();
    await say('ch_1', 'partial', 'And that was');
    await asks('Why?', 500);
    for (const more of [
      'And that was how',
      'And that was how we did it',
      'And that was how we did it because',
    ])
      await say('ch_1', 'partial', more, 1500);
    await say('ch_1', 'final', 'And that was how we did it because the old one fell over.', 1500);
    await pass(5000);
    check('a candidate already answering gets no late answer', requests === 0);
    check(
      'but still sees the question',
      turns()
        .map((t) => t.text)
        .join() === 'Why?'
    );

    await reset();
    await say('ch_1', 'final', 'Mm-hmm.');
    await asks('How did you scale it?', 500);
    check('a candidate filler holds nothing back', requests === 1);

    await reset();
    await say('ch_1', 'final', 'That was the whole project.');
    await asks('Why Kafka?', 500);
    await asks('Or rather, why not Redis?', 500);
    await pass(3000);
    check('a question that grows while waiting is sent once', requests === 1);

    await reset();
    await say('ch_1', 'final', 'That was the whole project.');
    await asks('Why Kafka?', 500);
    await transcriptService.stop();
    await pass(5000);
    check('stopping cancels a waiting question', requests === 0);
    check('and leaves it on screen, closed', turns().length === 1 && live() === null);
    await transcriptService.start();

    // What a request ends on is what the backend judges, so it has to be the words it is about.
    const lastHeard = (i) => bodies[i]?.transcripts.at(-1).text;
    for (const remark of ['We have plenty of time.', 'はい、どうぞ。', 'Vale, sin prisa.']) {
      await reset();
      await say('ch_1', 'final', 'That was the whole project.');
      await asks('How did you scale it?', 500);
      await say('ch_1', 'final', 'Good question, let me think.', 1000);
      await asks(remark, 500);
      await pass(4000);
      check(
        `"${remark}" does not replace a waiting question`,
        lastHeard(0) === 'How did you scale it?'
      );
      check('and is asked about on its own, after it', requests === 2 && lastHeard(1) === remark);
      await answers('NO_SUGGESTION_NEEDED');
      await writes(streams[0], 'I sharded it.');
      await ends(streams[0]);
      check('the question gets its answer', cards().length === 1 && cards()[0].turn === 0);
    }

    for (const filler of ['Sure.', 'Vale.', 'はい。', 'Take your time.']) {
      await reset();
      await say('ch_1', 'final', 'That was the whole project.');
      await asks('How did you scale it?', 500);
      await say('ch_1', 'final', 'Good question, let me think.', 1000);
      await asks(filler, 500);
      await pass(4000);
      check(
        `"${filler}" while it waits is not what the request ends on`,
        requests === 1 && lastHeard(0) === 'How did you scale it?'
      );
    }

    // The candidate's words can cut a waiting turn in two after the fact: both halves are asked.
    await reset();
    await say('ch_0', 'partial', 'Tell me');
    await say('ch_1', 'partial', 'So I would', 500);
    await asks('Tell me about Kafka.', 500);
    await say('ch_0', 'partial', 'And why', 100);
    await asks('And why Redis?', 800);
    await say('ch_1', 'final', 'So I would say, let me think.', 300);
    await pass(3000);
    check(
      'two questions put over the candidate are both asked, in order',
      requests === 2 && lastHeard(0) === 'Tell me about Kafka.' && lastHeard(1) === 'And why Redis?'
    );

    await reset();
    await asks('We use Kafka in our team.');
    await say('ch_1', 'partial', 'Yes I did', 100);
    await asks('Okay.', 200);
    transcriptService.handleChannelDisconnected('ch_1');
    await pass(4000);
    check(
      'and a filler cut off from its question is not asked about instead',
      requests === 1 && lastHeard(0) === 'We use Kafka in our team.'
    );

    // The candidate's final lands after the question and moves where their reply ended.
    await reset();
    await asks('We moved to Kafka recently.');
    await pass(1000);
    await answers('Nice, I used it too.');
    await say('ch_1', 'partial', 'Let me', 6000);
    await asks('Okay.', 1500);
    await say('ch_0', 'partial', 'What about', 400);
    await asks('What about the queue?', 500);
    await say('ch_1', 'final', 'Let me think about that.', 600);
    await pass(4000);
    check(
      'a question keeps its turn when a late reply moves the one before it',
      cards().some((c) => c.last_question.includes('the queue')) &&
        turns().every((t) => !t.text.includes('the queue'))
    );

    await reset();
    await asks('We moved to Kafka recently.');
    await pass(1000);
    await asks('Right.', 500);
    await say('ch_1', 'partial', 'Let me', 3000);
    await asks('We moved to Redis recently.', 500);
    await answers('Nice, I used it too.');
    await say('ch_1', 'final', 'Let me think.', 500);
    await pass(4000);
    check(
      'an okay after words already asked about does not ask them again',
      requests === 2 && lastHeard(1) === 'We moved to Redis recently.'
    );

    await reset();
    await asks('How did you scale Kafka?');
    await asks('and the part with Redis', 500);
    streams.at(-1).enqueue(new TextEncoder().encode('**Sharding**\n- by customer'));
    await settle();
    await asks('Right.', 200);
    await pass(3000);
    check(
      'words waiting in two turns at once are asked about once',
      requests === 2 && lastHeard(1).startsWith('and the part with Redis')
    );

    // A listening noise is one in every language.
    await reset();
    await asks('Erzählen Sie mir, wie Sie in Ihrem letzten Projekt');
    await say('ch_1', 'final', 'Ja.', 300);
    await asks('die Datenbank skaliert haben.', 300);
    await pass(1000);
    check(
      'a "Ja." inside a question does not cut it in two',
      requests === 1 &&
        lastHeard(0) ===
          'Erzählen Sie mir, wie Sie in Ihrem letzten Projekt die Datenbank skaliert haben.'
    );

    // A statement is not a question for having a "what" in it.
    await reset();
    await asks('How did you scale it?');
    await say('ch_1', 'final', 'Let me think for a second.', 500);
    await asks("Sure, I know what it's like.", 500);
    await pass(4000);
    check('a kind word does not cancel the question', !cards().some((c) => c.state === 'stopped'));
    await writes(streams[0], 'Sharding.');
    check('whose answer arrives', cards()[0]?.answer === 'Sharding.');

    // A cough heard as a word, then taken back: no final ever comes.
    await reset();
    await say('ch_1', 'partial', 'the');
    await asks('How did you scale it?', 3000);
    await pass(1100);
    check('a withdrawn word does not hold a question for long', requests === 1);
    await reset();
    await say('ch_1', 'partial', 'the');
    await asks('How did you scale it?', 8000);
    check('nor at all once it is old', requests === 1);
    await asks('And what broke?', 9000);
    await say('ch_1', 'partial', 'Well,', 100);
    await say('ch_1', 'final', 'Well, let me think.', 900);
    await pass(2500);
    check(
      'and lends its age to nothing said later',
      lastHeard(requests - 1).endsWith('And what broke?')
    );

    // A whole sentence whose final was lost, with no disconnect to say so.
    await reset();
    await say('ch_0', 'partial', 'Tell me about a time you had to scale a database');
    await say('ch_0', 'partial', 'And what would you', 6000);
    const kept = () =>
      turns()
        .map((t) => t.text)
        .join(' ');
    check('a sentence that never got its final is kept', kept().includes('scale a database'));
    check('beside what is said next', kept().includes('And what would you'));
    await reset();
    await say('ch_0', 'partial', 'Tell me about a time you had to');
    await say('ch_0', 'final', 'Tell me about a time you had to scale a database.', 6000);
    check('and not twice when it was only late', kept().split('Tell me').length === 2);
    await reset();
    await say('ch_0', 'partial', 'Have you worked with Kafka before');
    await say('ch_1', 'final', 'Yes, for about three years now.', 3000);
    await say('ch_0', 'partial', 'So the next thing I', 30_000);
    await pass(3000);
    check('one already answered is kept but not asked about', requests === 0);
    check('and is still on screen', kept().includes('Kafka'));
    await reset();
    await say('ch_0', 'partial', 'Have you worked with Kafka before');
    await say('ch_1', 'final', 'Yes, for about three years now.', 3000);
    await pass(30_000);
    transcriptService.handleChannelDisconnected('ch_0');
    await pass(3000);
    check('nor when the connection then drops', requests === 0);
    await reset();
    await say('ch_0', 'partial', 'Tell me about a time you had to scale a database');
    await say('ch_1', 'final', 'Good question, let me think.', 2000);
    await say('ch_0', 'final', 'Take your time.', 4000);
    await pass(6000);
    check('one being thought about is', requests >= 1 && lastHeard(0).includes('database'));
    await reset();
    await say('ch_0', 'partial', 'Um, tell me about a time you failed');
    await say('ch_0', 'final', 'Tell me about a time you failed.', 6000);
    check('nor when its opening filler went', kept() === 'Tell me about a time you failed.');
    await reset();
    await say('ch_0', 'partial', 'We have about twenty five engineers. How would you lead them');
    await say('ch_0', 'final', 'We have about 25 engineers. How would you lead them?', 6000);
    check('nor when it was corrected', !kept().includes('twenty') && kept().includes('25'));
    await reset();
    await say('ch_0', 'partial', 'We have about twenty five engineers on the team');
    await say('ch_0', 'partial', 'We have about 25 engineers on the team and they', 6000);
    check('nor when it is still going on', !kept().includes('twenty') && kept().includes('25'));
    await reset();
    await say('ch_1', 'partial', 'I would say that');
    await asks('What is your biggest strength?', 60_000);
    await say('ch_1', 'final', 'I would say that I finish things.', 3000);
    const order = state().transcripts.map((t) => t.text);
    check(
      'and an answer is not put before its question',
      order.findIndex((t) => t.includes('strength')) < order.findIndex((t) => t.includes('finish'))
    );
    await reset();
    await say('ch_0', 'partial', 'What is your experience with React');
    await say('ch_0', 'partial', 'What is your experience with Docker', 6000);
    const react = kept();
    for (const [lost, next] of [
      ['I would add a cache in front of the database', 'I would add an index to the database.'],
      ['你为什么想来我们公司', '你为什么离开上一家公司？'],
    ]) {
      await reset();
      await say('ch_0', 'partial', lost);
      await say('ch_0', 'final', next, 6000);
      check(`nor is one only like it: ${next}`, kept().includes(lost) && kept().includes(next));
    }
    check(
      'one that opens the same is another question',
      react.includes('React') && react.includes('Docker')
    );

    // The same from the interviewer's side: nothing left on screen for it.
    await reset();
    await say('ch_0', 'partial', 'the');
    check('a word is shown as it is heard', live()?.text === 'the');
    for (const [heard, said] of [
      ['That makes', 'That makes sense.'],
      ["That's a really good", "That's a really good point."],
      ['Sure, take', 'Sure, take your time.'],
      ['はい、ありがとう', 'はい、ありがとうございます。'],
    ]) {
      await reset();
      await say('ch_0', 'partial', heard);
      check(`not shown while it may be only listening: ${heard}`, turns().length === 0);
      await say('ch_0', 'final', said);
      check(`nor once it is: ${said}`, turns().length === 0);
    }
    for (const heard of ['That makes three', 'So tell', 'はい、次', 'I see you worked']) {
      await reset();
      await say('ch_0', 'partial', heard);
      check(`shown as soon as it is more: ${heard}`, live()?.text === heard);
    }
    await reset();
    await say('ch_0', 'partial', 'the');
    await pass(4100);
    check('and goes when it is withdrawn', turns().length === 0);
    transcriptService.handleChannelDisconnected('ch_0');
    await pass(1000);
    check('nothing is asked about it', requests === 0);
    await say('ch_0', 'partial', 'So tell me about a time when you');
    await pass(6000);
    transcriptService.handleChannelDisconnected('ch_0');
    await pass(1000);
    check('but speech cut off by a dead connection is kept and asked about', requests === 1);
    for (const short of ['Why Kafka?', '自己紹介をお願いします']) {
      await reset();
      await say('ch_0', 'partial', short);
      await pass(6000);
      transcriptService.handleChannelDisconnected('ch_0');
      await pass(1000);
      check(`however short: ${short}`, requests === 1);
    }

    await reset();
    await asks('How did you scale it?');
    await writes(streams[0], ' \n');
    await ends(streams[0]);
    check('an answer with nothing in it is asked for again', requests === 2);
    await writes(streams[1], ' ');
    await ends(streams[1]);
    check('and then reported', cards()[0]?.state === 'error');

    await reset();
    await asks('How did you scale it?');
    await asks('We have plenty of time.', 2000);
    await pass(1000);
    check(
      'a remark right after a question is judged alone',
      lastHeard(1) === 'We have plenty of time.'
    );
    await writes(streams[0], 'I sharded it.');
    check('and does not restart its answer', cards()[0].answer === 'I sharded it.');
    await answers('NO_SUGGESTION_NEEDED');
    await ends(streams[0]);
    check('nor replace it', cards().length === 1 && cards()[0].state === 'success');
    check('but stays as a bubble of its own', turns()[0]?.text === 'We have plenty of time.');

    const shown = () =>
      cards()
        .map((c) => `${c.last_question} ${c.answer}`)
        .join(' | ');
    await reset();
    await asks('How did you scale the database?');
    await answers('Sharding.');
    await asks('And the message queue.', 1500);
    await pass(1000);
    await answers('Kafka.');
    check(
      'words added to an answered question get an answer beside it, not instead of it',
      cards()[0].turn !== cards()[1]?.turn &&
        shown() === 'How did you scale the database? Sharding. | And the message queue. Kafka.'
    );

    // No question mark, so not certainly a question.
    await reset();
    await asks('規模をどう拡張しましたか。');
    await pass(1000);
    await answers('シャーディング。');
    await asks('はい、どうぞ。', 1500);
    await pass(1000);
    check('the same without a question mark', lastHeard(1) === 'はい、どうぞ。');
    await answers('NO_SUGGESTION_NEEDED');
    check('and its answer stands', shown() === '規模をどう拡張しましたか。 シャーディング。');

    await reset();
    for (const line of [
      'We are a fintech.',
      'We process card payments.',
      'The team is in Berlin.',
    ]) {
      await asks(line, 1500);
      await pass(1000);
      await answers('NO_SUGGESTION_NEEDED');
    }
    check(
      'statements that need no answer stay one introduction',
      turns().length === 1 &&
        turns()[0].text === 'We are a fintech. We process card payments. The team is in Berlin.'
    );

    const stall = async (question, ...exchange) => {
      await reset();
      await say('ch_1', 'final', 'That was the whole project.');
      await asks(question, 500);
      for (const [i, text] of exchange.entries()) {
        await say(i % 2 ? 'ch_0' : 'ch_1', 'final', text, 800);
      }
      await pass(5000);
    };
    await stall(
      '規模をどう拡張しましたか。',
      'いい質問ですね。',
      'はい、どうぞ。',
      '少し考えます。',
      '大丈夫です。'
    );
    check(
      'two remarks do not push out a waiting question',
      lastHeard(0) === '規模をどう拡張しましたか。'
    );
    await stall('How did you scale it?', 'Let me think.', 'Take a minute for that, okay?');
    check(
      'nor does a remark that ends like a question',
      requests === 2 && lastHeard(0) === 'How did you scale it?'
    );
    await writes(streams[0], 'Sharding.');
    check('and both get their answers', cards()[0]?.answer === 'Sharding.');

    await stall(
      'How did you scale it?',
      'Let me think.',
      'Or what broke first?',
      'That one is harder.',
      'We have plenty of time.'
    );
    check(
      'the newest words wait behind two questions, as they may ask something too',
      bodies.map((b) => b.transcripts.at(-1).text).join() ===
        'How did you scale it?,Or what broke first?,We have plenty of time.'
    );
    await stall(
      'How did you scale it?',
      'Let me think.',
      'Or what broke first?',
      'That one is harder.',
      'We have plenty of time.',
      'Let me think.',
      'And who fixed it?'
    );
    check(
      'a remark makes room for the questions, not the other way round',
      bodies.map((b) => b.transcripts.at(-1).text).join() ===
        'How did you scale it?,Or what broke first?,And who fixed it?'
    );

    // The first may itself be a remark, which must not cost either question behind it its answer.
    await reset();
    await asks('How did you scale it?');
    await answers('Sharding.');
    await say('ch_1', 'partial', 'So I would', 200);
    await asks('We do that as well.', 2500);
    await say('ch_1', 'final', 'So I would say.', 200);
    await asks('What broke first?', 300);
    await say('ch_1', 'final', 'Let me think.', 300);
    await asks('And who fixed it?', 300);
    await pass(5000);
    check(
      'two questions behind a waiting remark are both asked',
      ['What broke first?', 'And who fixed it?'].every((q) =>
        bodies.some((b) => b.transcripts.at(-1).text.includes(q))
      )
    );

    await reset();
    await asks('Tell me about a time.');
    await say('ch_0', 'partial', 'in your last role', 200);
    await asks('in your last role with a difficult stakeholder.', 600);
    await pass(1000);
    await answers('At my last job.');
    check(
      'a question the ASR cut with a full stop is one question',
      cards()
        .map((c) => c.last_question)
        .join() === 'Tell me about a time. in your last role with a difficult stakeholder.'
    );

    await reset();
    await say('ch_1', 'final', 'That was the whole project.');
    await asks('So tell me about the pipeline', 500);
    await say('ch_1', 'final', 'Sure, good question, one second.', 800);
    await asks('Mostly, how did you scale it?', 800);
    await say('ch_0', 'partial', 'I mean', 1000);
    await pass(5000);
    check(
      'questions that waited together are asked in order',
      bodies.map((b) => b.transcripts.at(-1).text).join() ===
        'So tell me about the pipeline,Mostly, how did you scale it?'
    );

    // The first answer begins, and so ends its turn, while later words wait to be sent.
    await reset();
    await asks('We run everything on AWS.');
    await pass(1000);
    await asks('We have five teams', 8000);
    await writes(streams[0], 'Good to know.');
    await pass(1000);
    await say('ch_0', 'partial', 'and');
    check(
      'words waiting while an earlier answer begins are shown once',
      cards()
        .map((c) => c.last_question)
        .concat(turns().map((t) => t.text))
        .filter((text) => text.includes('five teams')).length === 1
    );

    // The ASR finalises on a short pause, so a final can be half a sentence still being spoken.
    await reset();
    await asks('So tell me about');
    await say('ch_0', 'partial', 'your Kafka', 400);
    await say('ch_0', 'partial', 'your Kafka work and', 600);
    await pass(1000);
    check('half a question is not asked while it is still being spoken', requests === 0);
    await asks('your Kafka work and how it scaled.', 300);
    await pass(1000);
    check(
      'the whole of it is',
      requests === 1 && /Kafka work and how it scaled/.test(lastHeard(0))
    );
    await reset();
    await asks('So tell me about the pipeline');
    await say('ch_0', 'partial', 'and', 400);
    await pass(600);
    check('a continuation opening on a filler word counts', requests === 0);
    await pass(3000);
    check('but words that stop arriving do not hold it', requests === 1);

    // An answer being written is an answer: what comes after a long pause is a new question.
    await reset();
    await asks('How did you scale it?');
    await writes(streams[0], 'I sharded it');
    await asks('And why Kafka?', 7000);
    await writes(streams[0], ' by customer.');
    await ends(streams[0]);
    await answers('Throughput.');
    check(
      'a later question does not replace an answer still being written',
      cards()
        .map((c) => `${c.turn}:${c.last_question}`)
        .join() === '0:How did you scale it?,1:And why Kafka?'
    );

    // The candidate answering in one breath, no final until the end.
    await reset();
    await say('ch_1', 'partial', 'And that was');
    await asks('Why?', 500);
    await say('ch_1', 'partial', 'And that was how we did it', 3000);
    await say('ch_1', 'partial', 'And that was how we did it because the old one', 3000);
    await asks('大丈夫です。', 500);
    await say('ch_1', 'final', 'And that was how we did it because the old one fell over.', 1000);
    await pass(6000);
    check(
      'a remark does not bring back a question they answered',
      !bodies.some((b) => /Why/.test(b.transcripts.at(-1).text))
    );

    // One automatic retry, for failures that another try can fix.
    const { ApiRequestError } = await loadMain('api/client.js');
    const failsWith = async (...errors) => {
      await reset();
      failures.push(...errors);
      await asks('How did you scale it?');
      await settle();
    };
    await failsWith(new ApiRequestError('busy', 503));
    check('a server error is tried once more', requests === 2);
    await answers('I sharded it.');
    check('on the same card', cards().length === 1 && cards()[0].state === 'success');
    await failsWith(new ApiRequestError('busy', 503), new ApiRequestError('busy', 503));
    check('and only once', requests === 2 && cards()[0]?.state === 'error');
    check(
      'with the question above the error',
      cards()[0]?.last_question === 'How did you scale it?'
    );
    await failsWith(new ApiRequestError('slow down', 429));
    check('a rate limit is not', requests === 1 && cards()[0]?.state === 'error');
    await failsWith(new ApiRequestError('offline', 0));
    check('nor an unreachable server', requests === 1 && cards()[0]?.state === 'error');

    // A dropped socket never sends the final.
    await reset();
    await say('ch_0', 'partial', 'So what happened when');
    transcriptService.handleChannelDisconnected('ch_0');
    check('words cut off by a dropped connection stay', live()?.text === 'So what happened when');

    await pass(1000);
    check('and are asked about', requests === 1);
    await reset();
    await say('ch_1', 'partial', 'So that is');
    await asks('How did you scale it?', 500);
    await say('ch_1', 'partial', 'So that is it', 200);
    transcriptService.handleChannelDisconnected('ch_1');
    await pass(2500);
    check('a dropped microphone connection does not hold a question', requests === 1);

    await reset();
    await say('ch_0', 'partial', 'Can you tell me how you scaled the Kafka pipeline');
    await say('ch_1', 'final', 'Good question, let me think.', 500);
    transcriptService.handleChannelDisconnected('ch_0');
    await pass(3000);
    check('a question cut off before the candidate stalled is still asked', requests === 1);

    await reset();
    await say('ch_1', 'final', 'So that is how we built it.');
    await say('ch_0', 'final', 'And how did you scale it?', 0);
    await pass(3000);
    check('nor does a reply in the same millisecond lose one', requests === 1);

    // A remark that reads as a question, while the real one is slow to start.
    await reset();
    await asks('How did you scale it?');
    const slow = streams.at(-1);
    await say('ch_1', 'final', 'Good question, let me think.');
    await asks('Can you hear me?');
    await pass(3000);
    await answers('NO_SUGGESTION_NEEDED');
    slow.enqueue(new TextEncoder().encode('I sharded it.'));
    slow.close();
    await settle();
    check(
      'a remark that gets no answer does not cost the question before it its own',
      requests === 2 && cards().some((c) => c.state === 'success' && c.answer === 'I sharded it.')
    );

    // The call playing on another device.
    await transcriptService.stop();
    await reset();
    await transcriptService.start();
    await say('ch_1', 'final', 'Hello, can you hear me on this end?', 5000);
    check('an early hello is not an alarm', state().onlyCandidateHeard === false);
    await pass(26_000);
    check('an interviewer unheard for that long is', state().onlyCandidateHeard === true);
    await say('ch_0', 'partial', 'Hello');
    check('and hearing them ends it', state().onlyCandidateHeard === false);

    // A token that expires mid-interview.
    const { authService } = await loadMain('services/auth.service.js');
    const client = authService.client;
    authService.client = { logout: async () => ({}) };
    await authService.logout();
    authService.client = client;
    await asks('How did you scale it?');
    await pass(3000);
    check(
      'signing out stops the interview, so nothing said after it is kept or asked about',
      state().hasHistory === false && requests === 0
    );
  } finally {
    await reset();
    await transcriptService.stop();
    Date.now = realNow;
    globalThis.setTimeout = realSetTimeout;
    globalThis.clearTimeout = realClearTimeout;
    liveSuggestionService.llmApi = realApi;
  }
}

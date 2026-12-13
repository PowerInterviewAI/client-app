import { ArrowDown } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { StreamingQuestion } from '@/components/custom/panels/streaming-question';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { useConfigStore } from '@/hooks/use-config-store';
import { useT } from '@/i18n';
import { PlaceKeeper } from '@/lib/reading-place';
import { cn } from '@/lib/utils';
import {
  isMockInterviewSessionActive,
  type MockInterviewSessionState,
  MockInterviewState,
} from '@/types/mock-interview';

import { ScrollJumpButton } from './scroll-jump-button';
import { SpeechBubble } from './speech-bubble';

interface Turn {
  key: string;
  speaker: 'interviewer' | 'candidate';
  text: string;
  skipped?: boolean;
  isFollowUp?: boolean;
  /**
   * The question being asked right now, which is written out as it is spoken rather than
   * appearing whole. True for at most one turn, and only while the interviewer is still
   * speaking - once it is the candidate's turn the whole question stays on screen to be read.
   */
  streaming?: boolean;
  /** Whether that question is going to be spoken, which is what the reveal waits for. */
  spoken?: boolean;
}

/**
 * Every question-and-answer turn so far, plus the one in progress.
 *
 * Turns here are never merged: each entry
 * is already a whole question or a whole answer rather than an ASR final, so consecutive same-
 * speaker rows never occur except across a skipped question, where the candidate's row is kept
 * (as "Skipped") rather than dropped - losing the row would make the interviewer's next question
 * read as a second question the candidate never got, with no explanation for the gap.
 *
 * **`currentQuestion` outlives the turn it belongs to**, and reading it as "the live turn" is
 * what duplicated every question on screen. Main folds the finished turn into `answers` and only
 * replaces `currentQuestion` when the *next* question is installed, so between the two - through
 * Evaluating, Generating, Scoring and Stopping, which is every gap between questions - the same
 * question (and its answer) is present in both places at once. The state is the discriminator:
 * the question is live only while the candidate can still act on it, which is exactly `Speaking`
 * and `Listening`. Everywhere else it has either not been asked yet or is already in `answers`.
 */
function buildTurns(session: MockInterviewSessionState): Turn[] {
  const turns: Turn[] = [];

  session.answers.forEach((a, i) => {
    turns.push({ key: `q-${i}`, speaker: 'interviewer', text: a.question });
    turns.push({
      key: `a-${i}`,
      speaker: 'candidate',
      text: a.answer,
      skipped: a.skipped,
    });
  });

  const questionIsLive =
    session.state === MockInterviewState.Speaking || session.state === MockInterviewState.Listening;

  if (session.currentQuestion && questionIsLive) {
    turns.push({
      // What it will be once it is in `answers`.
      key: `q-${session.answers.length}`,
      speaker: 'interviewer',
      text: session.currentQuestion.text,
      isFollowUp: session.currentQuestion.isFollowUp,
      streaming: session.state === MockInterviewState.Speaking,
      spoken: session.currentQuestion.hasAudio,
    });

    // Only once something has actually been transcribed. Pushed on entering `Listening` instead,
    // it was a row carrying the candidate's name and nothing else for as long as they were still
    // thinking - and the status line below the panel already says the microphone is open.
    if (session.currentAnswerText) {
      turns.push({
        key: `a-${session.answers.length}`,
        speaker: 'candidate',
        text: session.currentAnswerText,
      });
    }
  }

  return turns;
}

/**
 * One side of the conversation, drawn the way the live panel draws it: the interviewer on the left,
 * the candidate on the right. Who is speaking reads from the side, and practising looks like the
 * screen it is practice for.
 */
function TurnBubble({
  turn,
  current,
  answered = false,
  questionRef,
}: {
  turn: Turn;
  /** Part of the newest exchange, the one that fills the panel. */
  current: boolean;
  answered?: boolean;
  questionRef?: React.Ref<HTMLDivElement>;
}) {
  const t = useT();
  const mine = turn.speaker === 'candidate';
  const asking = current && !mine;
  const label = mine ? t.panels.you : t.panels.interviewer;

  return (
    <div
      ref={asking ? questionRef : undefined}
      className={cn(
        // The question stays in view while a long answer to it scrolls. Capped once the answer has
        // begun, or a long question would leave no room for it.
        asking && 'sticky top-0 z-10 bg-card py-1.5',
        asking && answered && 'max-h-[45cqh] overflow-y-auto'
      )}
    >
      <SpeechBubble
        side={turn.speaker}
        label={turn.isFollowUp ? `${label} · ${t.panels.followUp}` : label}
        fixedWidth={current && mine}
      >
        {/* An answered turn can still be empty - "Done answering" pressed with nothing
            transcribed, or the silence backstop firing on a dead microphone - and that is not the
            same as a skip. An empty bubble would read as a rendering fault rather than as what
            happened. The export says the same thing with its own placeholder. */}
        {turn.skipped || !turn.text ? (
          <p className="text-sm text-muted-foreground italic">
            {turn.skipped ? t.panels.skipped : t.panels.noAnswer}
          </p>
        ) : turn.streaming ? (
          <StreamingQuestion text={turn.text} spoken={turn.spoken ?? false} />
        ) : (
          <p dir="auto" className="text-sm text-foreground/90 leading-relaxed wrap-break-word">
            {turn.text}
          </p>
        )}
      </SpeechBubble>
    </div>
  );
}

interface MockTranscriptPanelProps {
  session: MockInterviewSessionState;
}

/**
 * Every turn of a mock session so far, speaker-labelled and scrollable - so the interview itself reads the way an interview
 * transcript reads, rather than as a single card that replaces its own content on every question.
 */
function MockTranscriptPanel({ session }: MockTranscriptPanelProps) {
  const t = useT();
  const { config, updateConfig } = useConfigStore();
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [autoScroll, setAutoScroll] = useState<boolean>(() => config?.autoScrollTranscript ?? true);
  // A callback ref rather than a `useRef`, because the observer below has to be re-attached when
  // this element is swapped out - the empty state renders in its place until the first question.
  const [questionEl, setQuestionEl] = useState<HTMLDivElement | null>(null);
  const [contentEl, setContentEl] = useState<HTMLDivElement | null>(null);

  // Off while the reader is looking back at an earlier turn. Every word they speak grows the list,
  // and following it then would take away what they scrolled up for.
  const followingRef = useRef(true);
  // They have moved this question themselves, so it is not put back at its first line.
  const movedRef = useRef(false);
  const noteReader = () => {
    movedRef.current = true;
  };
  const lastScrollRef = useRef({ top: 0, range: 0 });
  const placeRef = useRef(new PlaceKeeper(true));
  const [atEnd, setAtEnd] = useState(true);

  const noteScroll = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const range = el.scrollHeight - el.clientHeight;
    const last = lastScrollRef.current;
    const end = range - el.scrollTop <= 8;
    if (end) followingRef.current = true;
    // A list that shrank moves the position up too, and that is not the reader.
    else if (el.scrollTop < last.top - 1 && range >= last.range) followingRef.current = false;
    lastScrollRef.current = { top: el.scrollTop, range };
    placeRef.current.note(el);
    setAtEnd(end);
  }, []);

  /**
   * Scrolls this panel's own scroller, and nothing else.
   *
   * It used to be `endRef.scrollIntoView({ behavior: 'smooth' })` on a sentinel at the end of the
   * list, which reaches upward by definition: it brings the element into view inside *every*
   * scrollable ancestor, and Chromium counts a box with `overflow: hidden` as one. The session
   * screen's panel-and-status column is exactly that, and while a question was being spoken with
   * the transcript already longer than the panel it had something to scroll - so each smooth
   * scroll here dragged the column too, taking the status line and the control bar under it up
   * with it before they settled back. `session.tsx` closes the other half of that by clamping
   * the wrappers so the column has nothing to scroll; scrolling this element by name means the
   * panel could not move anything above it even if it did.
   */
  const scrollToEnd = useCallback((behavior: ScrollBehavior = 'smooth') => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  // A question that is read rather than heard is read from its first line, so one taller than the
  // view opens there and not at its end.
  const reading =
    session.state === MockInterviewState.Listening &&
    session.currentQuestion?.hasAudio === false &&
    !session.currentAnswerText;
  const follow = useCallback(() => {
    const el = scrollerRef.current;
    const exchange = questionEl?.parentElement;
    if (!el || !reading || !exchange) return scrollToEnd('auto');
    if (movedRef.current) return;
    const top =
      el.scrollTop + exchange.getBoundingClientRect().top - el.getBoundingClientRect().top;
    el.scrollTo({ top, behavior: 'auto' });
  }, [questionEl, reading, scrollToEnd]);

  useEffect(() => {
    if (typeof config?.autoScrollTranscript === 'boolean') {
      setAutoScroll(config.autoScrollTranscript);
    }
  }, [config?.autoScrollTranscript]);

  // Keyed on values, never on `session` or on any object hanging off it. Main broadcasts a fresh
  // session on every write - which during a question includes every streamed token of the live
  // hint - and the whole state is structure-cloned across IPC, so *every* array and object in it
  // arrives with a new identity each time however little changed. Memoising on any of those
  // rebuilt this list and re-armed the smooth scroll below dozens of times a second for content
  // that was identical. `answers.length` is a sound proxy for the list: entries are appended and
  // never edited in place, and the only other reset is back to empty.
  const turns = useMemo(
    () => buildTurns(session),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      session.answers.length,
      session.currentQuestion?.text,
      session.currentQuestion?.isFollowUp,
      // Read into the live turn, and it moves without the text moving: `speechFailed` flips it
      // for the question already on screen. It currently rides along on the state change in the
      // same broadcast, which is exactly why leaving it out would be invisible until it did not.
      session.currentQuestion?.hasAudio,
      session.currentAnswerText,
      session.state,
    ]
  );
  const totalQuestions = session.setup?.question_count ?? 0;
  // Clamped to the total once it's known; passed through unchanged before then (there is nothing
  // to clamp against yet).
  const questionNumber =
    totalQuestions > 0 ? Math.min(session.questionNumber, totalQuestions) : session.questionNumber;
  const progressValue = totalQuestions > 0 ? (questionNumber / totalQuestions) * 100 : 0;
  const isRunning = isMockInterviewSessionActive(session);

  /**
   * Follows the transcript whenever the content itself grows, not only when `turns` changes.
   *
   * `turns` is a list of finished strings, so watching it alone misses the reveal entirely: the
   * question arrives whole and `StreamingQuestion` writes it out in the DOM, so for the whole
   * time the voice is speaking - which is most of what there is to follow - the effect below
   * never fires and the panel sat still, catching up only on the next state change. That is the
   * "auto-scroll only works once the voice ends" of it. The same gap covers anything else that
   * changes height on its own: a reflow when the window is resized, or a font finishing loading.
   *
   * A ResizeObserver on the list is the general form - it fires on the content box actually
   * getting taller, whatever made it taller - and only at the moments that matter, since
   * revealing a word mid-line does not change the height at all.
   *
   * Instant rather than smooth, and this is the path essentially every auto-scroll now takes
   * (a new turn grows the list too, so the observer fires there as well and its scroll lands on
   * top of the effect below). Growth arrives a line at a time, and re-targeting a running smooth
   * animation on every wrap leaves the panel permanently trailing the text it is meant to be
   * showing. Smooth is kept for the button, where the reader asked for one long jump.
   */
  useEffect(() => {
    if (!contentEl || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(() => {
      const following = autoScroll && followingRef.current && !(reading && movedRef.current);
      if (scrollerRef.current) placeRef.current.resized(scrollerRef.current, !following);
      if (following) follow();
      noteScroll();
    });
    observer.observe(contentEl);
    if (scrollerRef.current) observer.observe(scrollerRef.current);
    return () => observer.disconnect();
  }, [autoScroll, contentEl, follow, noteScroll, reading]);

  // Covers what the observer cannot see: a turn swapped for one of the same height, and the first
  // render after the list appears, before the observer above is attached to it.
  useEffect(() => {
    if (autoScroll && followingRef.current) follow();
  }, [turns, autoScroll, follow]);

  // A question being asked is always shown, read aloud or waiting to be read: it is what comes next.
  const askedCount = session.answers.length;
  const asking =
    session.state === MockInterviewState.Speaking ||
    (session.state === MockInterviewState.Listening && session.awaitingAnswerReady);
  useEffect(() => {
    if (!asking || !autoScroll) return;
    followingRef.current = true;
    movedRef.current = false;
    follow();
  }, [asking, askedCount, autoScroll, follow]);

  // Each keeps its elements when the next question makes it an earlier one, so a reader looking back
  // at it can be kept on their line.
  const exchanges: Turn[][] = [];
  for (const turn of turns) {
    if (turn.speaker === 'interviewer') exchanges.push([turn]);
    else exchanges.at(-1)?.push(turn);
  }

  return (
    <Card className="relative flex flex-col w-full h-full bg-card p-0 rounded-lg gap-0">
      <div className="px-3 py-1.5 shrink-0 flex items-center justify-between gap-4 border-b border-border/60">
        <div className="flex items-center gap-2">
          {isRunning && (
            <span
              className="h-2 w-2 rounded-full bg-destructive animate-pulse shrink-0"
              aria-hidden="true"
            />
          )}
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {/* Not both: side by side they wrapped the header in longer languages. */}
            {totalQuestions > 0 && questionNumber > 0
              ? t.panels.questionProgress(questionNumber, totalQuestions)
              : t.panels.mockInterview}
          </h3>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {/* Same control as the suggestion panels, with its own stored preference. Without it
              every ASR partial pulled the panel back to the bottom, so re-reading an earlier
              answer mid-interview was not possible while the candidate was still speaking. */}
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <Switch
              size="sm"
              checked={autoScroll}
              onCheckedChange={(v) => {
                const enabled = v === true;
                if (enabled) followingRef.current = true;
                setAutoScroll(enabled);
                updateConfig({ autoScrollTranscript: enabled }).catch((e) =>
                  console.error('Failed to persist auto-scroll setting', e)
                );
              }}
              aria-label={t.panels.enableAutoScroll}
            />
            <span className="select-none">{t.panels.autoScroll}</span>
          </label>
        </div>
      </div>

      {totalQuestions > 0 && (
        <Progress value={progressValue} className="h-1 rounded-none shrink-0" />
      )}

      {/* `overflow-x-hidden` is not decoration: `overflow-y-auto` on its own leaves the other
          axis computing to `auto` rather than staying visible, so the vertical scrollbar
          appearing on a long transcript narrowed the content by ten pixels and could bring a
          horizontal one in behind it - which shortens the content box again. Turn text wraps
          (`wrap-break-word`), so there is nothing here that horizontal scrolling would reach. */}
      <div
        ref={scrollerRef}
        onScroll={noteScroll}
        onWheel={noteReader}
        onPointerDown={noteReader}
        onKeyDown={noteReader}
        // `PlaceKeeper` does this here; the browser's own lets go when a question is asked.
        className="flex-1 overflow-y-auto overflow-x-hidden px-2 isolate [container-type:size] [overflow-anchor:none]"
      >
        {turns.length === 0 ? (
          // What to do once it arrives. That it is on its way is the status line's to say.
          <div className="flex items-center justify-center h-full text-center p-4">
            <p className="max-w-xs text-sm text-balance text-muted-foreground">
              {t.mock.session.howTo(t.mock.session.doneAnswering)}
            </p>
          </div>
        ) : (
          <div ref={setContentEl} className="mx-auto flex max-w-3xl flex-col gap-3">
            {/* The newest is as tall as the view, so the end of the list puts the question at its top
                with room for the answer below. It stays there when the answer is handed in. */}
            {exchanges.map((exchange, i) => {
              const current = i === exchanges.length - 1;
              return (
                <div
                  key={exchange[0].key}
                  className={cn(
                    'flex flex-col',
                    current ? 'min-h-[100cqh] gap-1.5 pb-2' : 'gap-3',
                    !current && i === 0 && 'pt-2'
                  )}
                >
                  {exchange.map((turn) => (
                    <TurnBubble
                      key={turn.key}
                      turn={turn}
                      current={current}
                      answered={exchange.length > 1}
                      questionRef={setQuestionEl}
                    />
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {!atEnd && turns.length > 0 && (
        <ScrollJumpButton
          label={t.panels.scrollToBottom}
          icon={ArrowDown}
          onClick={() => {
            followingRef.current = true;
            movedRef.current = true;
            scrollToEnd();
          }}
        />
      )}
    </Card>
  );
}

export default React.memo(MockTranscriptPanel);

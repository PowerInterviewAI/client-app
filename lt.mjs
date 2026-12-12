const SuggestionState = { Stopped: 'stopped', Error: 'error', Success: 'success' };
/**
 * The live turns the panel shows. A stopped turn was superseded or cut off mid-stream: half an
 * answer is not something to read out, and in a conversation it reads as a reply that trailed
 * off. Shared with the page, whose decision to mount the panel at all has to agree with it.
 *
 * The exception is one with text and nothing but stopped turns after it: the answers being written
 * when the session was stopped, or a mock hint whose replacement has not rendered yet. Dropping
 * those would take what the candidate is reading away with nothing in its place.
 *
 * Kept out of `lib/suggestions.ts`, which tests load straight from source and so must have no
 * runtime imports.
 */
export function visibleLiveSuggestions(suggestions) {
    const lastLive = suggestions.map((s) => s.state !== SuggestionState.Stopped).lastIndexOf(true);
    return suggestions.filter((s, i) => s.state !== SuggestionState.Stopped || (i > lastLive && s.answer.trim().length > 0));
}
// Text without a line break long enough to read as a first line.
const FIRST_LINE_CHARS = 80;
function hasFirstLine(s) {
    const answer = s.answer.trimStart();
    return answer.includes('\n') || answer.length >= FIRST_LINE_CHARS;
}
/**
 * Whether a card has something to read. A failed one does when the connection dropped part-way
 * through an answer that had got going: taking that text away would cost more than the failure did.
 */
export function hasReadableText(s) {
    if (s.state === SuggestionState.Error)
        return hasFirstLine(s);
    return s.answer.trim().length > 0;
}
/**
 * Whether a newer answer can take an earlier one's place. Not on its first word: that blanked the
 * answer the candidate may be reading and put "So" where it was.
 */
function canReplace(s) {
    return hasReadableText(s) && (s.state === SuggestionState.Success || hasFirstLine(s));
}
/** The answer to read, then any newer attempt still waiting, failed or barely started. */
function cardsToShow(run) {
    const newest = run[run.length - 1];
    const standing = run.filter(canReplace).pop() ?? run.find(hasReadableText);
    if (!standing || standing === newest)
        return [newest];
    // Cut off before it was ready: nothing on it is worth putting under a whole answer.
    if (newest.state === SuggestionState.Stopped)
        return [standing];
    // Its first few words are kept back too, or they would show here and then move up a moment later.
    return [standing, newest.state === SuggestionState.Error ? newest : { ...newest, answer: '' }];
}
/**
 * The panel's turns, in the order they were spoken. Cards answering the same interviewer turn are
 * one group, so the candidate is never left without the answer they had. A turn with words no card
 * shows brings its full text: onto its card's question when it has one, else as a bubble of its
 * own, which is how everything the interviewer said stays on screen, answered or not.
 *
 * Grouped by the turn main stamped on each card, never by comparing text. A card without one, which
 * is every mock hint, is a turn of its own.
 */
export function groupLiveTurns(suggestions, interviewerTurns = []) {
    const runs = [];
    for (const s of visibleLiveSuggestions(suggestions)) {
        const run = runs[runs.length - 1];
        if (run && s.turn !== undefined && run[0].turn === s.turn)
            run.push(s);
        else
            runs.push([s]);
    }
    const uncovered = new Map(interviewerTurns.map((t) => [t.turn, t]));
    const groups = runs.map((run) => {
        const newest = run[run.length - 1];
        const words = newest.turn === undefined ? undefined : uncovered.get(newest.turn);
        if (words)
            uncovered.delete(words.turn);
        return {
            turn: newest.turn,
            key: newest.turn === undefined ? `card-${newest.timestamp}` : `turn-${newest.turn}`,
            question: words?.text ?? newest.last_question,
            cards: cardsToShow(run),
            speakingSince: words?.open ? words.endTimestamp : undefined,
            continued: false,
        };
    });
    for (const words of uncovered.values()) {
        const next = groups.findIndex((g) => g.turn !== undefined && g.turn > words.turn);
        groups.splice(next < 0 ? groups.length : next, 0, {
            turn: words.turn,
            key: `turn-${words.turn}`,
            question: words.text,
            cards: [],
            speakingSince: words.open ? words.endTimestamp : undefined,
            continued: false,
        });
    }
    return groups.map((g, i) => ({ ...g, continued: i > 0 && groups[i - 1].cards.length === 0 }));
}
/**
 * A turn still waiting on its answer does not take the focus off the one being read: the words may
 * turn out to need no answer, and the view would have moved off a long answer for nothing.
 */
export function focusOf(groups) {
    const withCards = groups.filter((g) => g.cards.length > 0);
    const newest = withCards[withCards.length - 1];
    const ready = withCards
        .filter(({ cards }) => hasReadableText(cards[0]) || cards[0].state === SuggestionState.Error)
        .pop();
    return {
        active: ready ?? newest,
        open: groups.find((g) => g.speakingSince !== undefined) ??
            (ready && newest !== ready ? newest : undefined),
    };
}

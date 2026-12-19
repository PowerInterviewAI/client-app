# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Documentation Lookups

Always use Context7 MCP (`mcp__context7__resolve-library-id` then `mcp__context7__query-docs`) before answering any question about a library, framework, SDK, or API. This includes Electron, React, Tailwind CSS v4, shadcn/ui, Zustand, TanStack Query, Vite, electron-builder, and electron-updater. Never answer from training data alone.

## Writing Rules

- Never generate em-dashes (--). Use a hyphen (-) or rewrite the sentence instead.
- No filler phrases, no trailing summaries, no explanations of what the code does.
- Comments only when the WHY is non-obvious.

## Commands

```bash
pnpm dev                       # Vite renderer dev server only (http://localhost:15173)
pnpm electron:dev              # Electron + renderer dev, main process rebuilt and relaunched on change
pnpm start                     # Alias for electron:dev

pnpm build                     # tsc + vite build (renderer only)
pnpm electron:build-main       # Build Electron main process to electron-dist/
pnpm electron:build            # Full distribution build via electron-builder

pnpm lint                      # ESLint check
pnpm format                    # Prettier + ESLint auto-fix

pnpm test:main                 # Main-process checks (builds first; needs Node >= 22.15)
```

`.github/workflows/ci.yml` runs eslint, both `tsc` configs, the renderer build, and `pnpm test:main` on every pull request to `main`. Run the same locally first; CI is a backstop, not the first check. Releases are separate: `.github/workflows/release.yml` is `workflow_dispatch` only, so merging never publishes a build.

Prettier is not enforced anywhere, and a number of files do not currently satisfy it, so `pnpm format` produces unrelated churn. Format the files you touch, not the tree.

## Architecture

This is an Electron 40 desktop app. `src/main/` is the Node.js main process; `src/renderer/` is the React/Vite renderer. The renderer **never** calls backend APIs - all network calls go through IPC to main.

Path alias: `@/*` resolves to `./src/renderer/*`.

### IPC Bridge

[src/main/preload.cts](src/main/preload.cts) is compiled to CJS (required by Electron) and exposes `window.electronAPI` (aliased as `window.electron`) via `contextBridge`. Renderer types are declared in [src/renderer/types/electron-api.d.ts](src/renderer/types/electron-api.d.ts).

IPC channel naming convention: `domain:action` (e.g., `config:get`, `auth:login`, `live-suggestion:stop`).

Handler registration lives in [src/main/ipc/](src/main/ipc/) - one file per domain. Each `register*Handlers()` is called in `app.whenReady()` inside [src/main/index.ts](src/main/index.ts). Business logic lives in [src/main/services/](src/main/services/) and is exported as singletons (`export const fooService = new FooService()`).

### State: AppState vs ConfigStore

**AppState** ([src/renderer/hooks/use-app-state.tsx](src/renderer/hooks/use-app-state.tsx)) is read-only in the renderer. An `AppStateManager` singleton (pinned to `globalThis` to survive HMR) subscribes to `app-state-updated` push events from main; it falls back to 1-second polling when that API is unavailable. Never mutate AppState from the renderer - call the appropriate IPC method on main instead.

`AppState` and what the renderer receives are not the same object. `appStateService.getRendererState()` reduces `interviewConfig` to a `{ fullName, hasProfileData, hasContextData }` summary, because the whole state is broadcast on every change and the profile and context can each run to 128,000 characters. Never put the full CV back into the broadcast - `test/app-state.test.mjs` pins this. The configuration dialog fetches the real values on demand over `account:get`.

**ConfigStore** ([src/renderer/hooks/use-config-store.ts](src/renderer/hooks/use-config-store.ts)) is a Zustand store backed by the main-process Electron Store ([src/main/store/config.store.ts](src/main/store/config.store.ts)). Mutations call `window.electronAPI.config.update(...)` via IPC. A runtime migration IIFE at the bottom of the main store backfills newly-added keys on first launch.

**Interview config** (full name, profile/CV, context) is *not* in ConfigStore - the backend account is its durable store, managed by [src/main/services/account.service.ts](src/main/services/account.service.ts) and pulled on login or a remembered session. A pre-sync `runtime.interviewConf` may still exist on disk from older builds; it is migrated onto the account and only deleted once the backend confirms the write, so do not drop it eagerly (`test/config-store.test.mjs` pins this).

### Transcription and Suggestion Flow

[src/main/services/transcript.service.ts](src/main/services/transcript.service.ts) is the central orchestrator. `transcriptService.ingest(channel, type, text)` merges both audio channels, deduplicates overlapping segments, and decides whether a final `Other` transcript is worth answering - and holds the call until Self has been quiet for `LIVE_SUGGESTION_GAP_MS`.

- `ch_0` = `Speaker.Other` (interviewer, captured via loopback audio)
- `ch_1` = `Speaker.Self` (candidate, captured via microphone)

**Not every interviewer turn needs an answer**, and deciding that is a cascade, cheapest stage first. `classifyInterviewerTurn()` ([src/main/utils/interviewer-turn.ts](src/main/utils/interviewer-turn.ts)) runs in-process on the *merged* turn and returns one of three verdicts: `Skip` drops the turn outright with no request and no card, `Answer` generates immediately, and `Uncertain` parks on an `INTERVIEWER_TURN_SETTLE_MS` timer that any further `ch_0` final re-arms. The `NO_SUGGESTION_NEEDED` sentinel is the *last* stage of the same cascade, not the only one.

Three things this ordering buys, all of which the sentinel alone could not. A turn caught at `Skip` costs no upload of the profile and context, no model call, and never reaches the panel, so nothing flashes on screen and is retracted. A question the ASR split across two finals - an ASR final is an acoustic endpoint, not the end of a thought - is classified whole instead of firing a request on the fragment that the continuation immediately aborts. And a completed question skips the settle wait entirely, so the latency is paid only by turns that are genuinely ambiguous.

The classifier is deliberately asymmetric, and `test/interviewer-turn.test.mjs` pins both halves. A filler that slips through costs one request and a card that flashes; a question misread as filler produces *nothing at all*, mid-interview, with no error anywhere. So `Skip` is returned only when the backchannel lexicon consumes the whole turn from the front, and everything it cannot fully consume falls through rather than being guessed at.

**Without a question mark, `Answer` goes by the shape of the sentence, not by a word in it.** `asksSomething` wants a sentence or clause that opens as a question or a request ("How did that go.", "If you could, walk us through it."). Any "which", "what" or "should" anywhere used to do, and that is most of what an interviewer says: 20 of 22 ordinary statements read as certain questions, which skips the backend's gate and stops every request with nothing on screen yet. An introduction was answered a sentence at a time, and "Sure, I know what it's like." lost the answer to the question before it. A verb later in a list does not count either: "We'll meet the team, discuss the role, and finish early." Whatever the shapes miss is `Uncertain`, which costs the settle window and no more.

**Acknowledgements are read in every major language** (`isOnlyAcknowledgement`), for both speakers. They were English only, so a candidate's "Ja." or 「はい。」 was a reply: it cut the interviewer's question in two and held the next one back. One list for all languages, whole turns only; a word that means something else in another offered language stays out. A question mark does not make one a question: "Right?" and "Really?" said over the candidate's answer were answered, which replaced the answer they were reading. "And then?" and "So?" do ask for more (`ASKS_FOR_MORE`). English remarks ("That's a really good point.") are matched by shape, `REMARK`, rather than listed. The rest of the lexicon is still English, which the next two paragraphs are about.

**The lexicon is English, and that used to leak into a test it had no business deciding.** `normalize()` reduces a turn to ASCII, which is correct for matching English backchannel and useless as a test for whether anything was said - a Japanese, Chinese, Thai, Russian, Korean, Arabic, Hindi, Greek or Hebrew turn reduces to nothing at all. Empty then hit the "entirely non-speech" branch meant for `[laugh]` and `(inaudible)`, so **every interviewer question in a non-Latin script was dropped outright**: no request, no card, no error, in roughly a third of the languages the picker offers. The two cases are now told apart by whether any letter in any script survived the non-speech markers (`\p{L}`); if one did, the verdict is `Uncertain`, which defers to the backend gate - the one stage that can actually read the language.

**A turn is not required to be in one script, and that is the same bug one branch further in.** "OK、では次の質問です。" does not normalize to nothing - it normalizes to exactly `ok`, because the loanword the interviewer opened on is Latin and Deepgram transcribes it that way. The lexicon eats it, the core comes back empty, and the question is dropped by the `core.length === 0` branch without the empty-normalized branch ever running. An interviewer opening on "OK" or "Yes" is ordinary in Japanese, Korean, Chinese, Russian, Greek, Arabic, Hebrew, Thai and Hindi alike. So `Skip` there additionally requires that no letter from a script the lexicon cannot read survived. The test is on **script**, not on the codepoint being non-ASCII: an accented Latin letter belongs to a word the lexicon does read, so blanking the umlaut in "Ähm" and matching `hm` stays a correct consumption rather than becoming a gate call on every filler in seventeen Latin-script languages. Non-ASCII question marks (`？`, `؟`) are folded to `?` in `normalize`, so a finished question in those scripts still answers immediately instead of waiting out the settle timer. Greek's `;` is deliberately left alone: it is an ordinary semicolon everywhere else, and reading it as terminal would answer English fragments.

`Answer` and `Uncertain` both reach the backend, as `turn_verdict` on `GenerateLiveSuggestionRequest` ([types/llm.ts](src/main/types/llm.ts) mirrors the wire values `answer` / `uncertain`; `Skip` never becomes a request and has no wire value). `Answer` tells the backend to trust the client and skip its own classifier; `Uncertain` asks it to run one. The backend's decision is speculative - it runs *beside* the generation it might cancel, not in front of it - and the client cooperates by holding the card back: `generateSuggestion()` in [suggestion-live.service.ts](src/main/services/suggestion-live.service.ts) does not append a `Pending` card on request start. It arms a `LIVE_SUGGESTION_RENDER_DELAY_MS` timer instead, so a turn the backend suppresses within that window produces no card at all rather than one that flashes and is retracted - the exact failure this whole cascade exists to remove. Any real write (loading state once headers arrive, a streamed chunk, an error) cancels the timer and renders immediately through `publish()`; a `Stopped` state from being superseded before ever rendering goes through `refresh()` instead, which is a no-op unless a card already exists, so a card the candidate never saw pending does not appear only to say it was cancelled.

Action suggestions are independent of transcripts - triggered by screenshot captures (up to `ACTION_SUGGESTION_MAX_CAPTURES` = 6 new captures per trigger). Each trigger also carries the session's earlier captures as `previous_image_names`, up to `ACTION_SUGGESTION_MAX_IMAGES` = 12 images in all, so a follow-up ("now the failing test") is answered with the problem still in view. `src/main/utils/action-images.ts` decides which go (this trigger's own always win the room), Clear (Ctrl+Shift+F10) and a new session empty the history, and a backend that predates the field ignores it. `test/action-image-history.test.mjs` pins it.

**Triggered suggestions never make the candidate wait for a key to work again.** The screen grab is the only serial step; uploads run beside each other and beside an answer being written, and captures keep the order they were pressed in. An upload has a limit of its own, `CAPTURE_UPLOAD_TIMEOUT_MS`, since a weak uplink can need most of a minute, but a trigger waits only `ACTION_TIMEOUT_MS` for them: then it asks with what is up, or says the screenshot is still going. After that a new question is asked without it, and capture-and-ask takes another (in English, words that may be only a remark take a second press, since going ahead gives the screenshot up); either way one an answer went ahead without is dropped, and the candidate told. A trigger pressed while a screenshot is going up waits for it and then asks once, and a failed capture is reported and not asked about. A trigger during an answer replaces it only when there is something new - a capture, or anything more than a filler from the interviewer since - and otherwise is refused (words still arriving count, and what is new is worked out by position, `saidSince`, never from the text, which the final rewrites), because restarting would throw away what is being written. A trigger that ends without a word of text hands its captures to the next one and its card goes (`unanswered`), so asking again after a failure sends the same screenshots. Text that did arrive always stays, whether the answer was cancelled or its connection dropped; asking again after a drop still sends the same screenshots as the question (`cutShort`), unless there is a new one or the interviewer has asked something else. Nothing in a card may be wider than the panel, since in stealth there is no mouse to scroll sideways with: thumbnails wrap, and a table that does not fit breaks its long words (`FittedTable`). `test/action-suggestion-flow.test.mjs` drives all of it through the real service.

The panel reads oldest to newest, like the live one. Asking puts the new question at the top of the view, once and instantly, and its answer fills in under it: the newest card is at least as tall as the view (`min-h-[100cqh]`), so nothing moves while it streams and older answers are a scroll up. Never per chunk: that pulled the reader back for as long as the answer streamed. The question is put back there when a resize or a zoom reflows what is above it; a reader who has scrolled is put back on their own line instead, since the live panel appearing halves this one under them. Captures waiting for a trigger are a tray under the list, naming the key that asks, and not an item in it, where each one pushed down the answer being read.

**Hint-only mode** (`hintOnlyMode` in ConfigStore, on by default) asks the backend for hints - a headline plus keyword bullets - instead of the full sentences of full-sentence mode. Both suggestion services read the flag once at the top of `generateSuggestion` and send it as `mode` on the request; the backend defaults it to `normal`, so the field is safe to omit against an older deployment.

The setting was called `professionalMode` until it was renamed for the two modes it actually switches between. Two things survive that rename deliberately. `SuggestionMode`'s wire values are still `normal` / `professional`, because they are the backend's contract (`app/schemas/suggestion.py`) and it deploys separately - the TypeScript members are `FullSentence` / `HintOnly`, the strings are not. And the config store's migration reads the old key once to seed the new one before `scrubRetiredKey` removes it, so an upgrading install keeps the mode it was on rather than being moved onto the new default.

The `NO_SUGGESTION_NEEDED` sentinel goes through `isNoSuggestionSentinel()` ([src/main/utils/suggestion-sentinel.ts](src/main/utils/suggestion-sentinel.ts)) rather than a direct comparison. It backs up the deterministic gate above for turns the lexicon cannot settle, and it is in-band by nature - a control decision travelling in the answer stream - which is why it is the fallback rather than the mechanism. It is prefix-matched because it runs on every streamed chunk, and it strips leading markdown first: the hint-only prompt asks for a bold headline on line 1, so a model that carries that format over emits `**NO_SUGGESTION_NEEDED**` and a bare match would leave the sentinel on screen as a card. Unicode format characters are stripped with the emphasis, and that is what makes the fallback hold in Arabic and Hebrew: a model writing right-to-left routinely opens on a directional mark, and U+200F is not whitespace, so it survives `\s` and leaves the comparison starting on a character the sentinel does not - putting `NO_SUGGESTION_NEEDED` on screen as the answer to a question the backend had just decided needed none. `test/suggestion-sentinel.test.mjs` pins both halves - the wrapped forms are suppressed, real answers are not, including a real Hebrew one opening on the same mark.

Both live modes render through `SafeMarkdown`, the same component the action panel uses. It is memoized, and has to be: the state arrives as new objects up to twenty times a second, and parsing every past answer each time fell behind late in an interview. The full-sentence prompt asks for plain text *with light formatting*, so any bold or bullet the model reached for used to land on screen as literal asterisks. Prose is passed through `withHardBreaks()` ([src/renderer/lib/suggestions.ts](src/renderer/lib/suggestions.ts)) first: Markdown folds a single newline into a space, and the `whitespace-pre-wrap` rendering it replaced showed every newline the model emitted.

The backend prompts now ask for inline emphasis on the words an answer turns on, in both modes, so `strong` and `em` are declared explicitly in `SafeMarkdown` rather than left to browser defaults - body copy is deliberately regular weight so that `strong` reads as emphasis against it. Live answers additionally go through `stripDanglingEmphasis()`: the panel re-renders on every streamed chunk, so each emphasized span exists for a few frames as an opening `**` with no closing pair, which Markdown renders as literal asterisks on the card the candidate is reading. It drops that one unmatched marker, leaving the text plain until the span closes. Live only - action suggestions carry code, where an asterisk is a dereference or a glob (`test/suggestion-emphasis.test.mjs` pins both halves, including that a `*` opening a list item is a block marker and never stripped).

Each `LiveSuggestion` still carries the `mode` it was *generated* under, and the panel keys off that rather than the current setting, so toggling mid-interview leaves cards already on screen alone. What the mode selects is the presentation around the Markdown: hint-only promotes the headline line, full-sentence keeps the 🪄 marker in a column of its own - prepending it to the content instead would swallow whatever structure the answer opens with.

The live panel is laid out as a conversation: chronological with the newest turn at the bottom, the interviewer's question, shown in full and never truncated, as a bubble on the left and the suggested answer on the right. The answer's width is fixed: sized to its text and held to the right, every streamed word moved the start of the line being read. **It is the only place on screen that shows the interviewer's words**: the live transcript dock is gone, with its setting, its button and Ctrl+Shift+F8. So everything they say with content stays, answered or not. Words no card covers appear as a bubble of their own, word by word, and a suggestion that answers them takes its place at the same spot; a turn that gets no answer stays as a quiet bubble, stacked under one label with its neighbours. The dot marks the one open turn and pulses only while words are still arriving. The data is kept: main still collects both speakers for the requests, the save prompt and the export, but `getRendererState()` leaves `transcripts` out of the broadcast, since nothing in the renderer reads it and it grows for the whole interview. The candidate's own words are not on the live screen.

**Interviewer speech is grouped into turns the way the exported transcript groups it, and main decides the turn, by position, never the renderer by matching text.** A turn runs from the candidate's last real reply: pieces inside `TRANSCRIPT_INTER_TRANSCRIPT_GAP_MS` run together, and a longer pause is a new line in the same bubble. It also ends at such a pause once everything before it has been answered, or is being (`turnStart` in [question-span.ts](src/main/utils/question-span.ts)); without that, a candidate whose microphone is muted would have one endless turn, each answer replacing the last. It is checked against every position an answer ended at, not just the furthest, because a pause inside a question that was then answered as a whole must not split it afterwards. The pause is measured from the last words answered, not the last heard: an interviewer's "okay" every few seconds kept the turn open and the next question replaced the answer. And a candidate whose last words land just after the interviewer has begun was finishing the answer before, not replying (`replyEnds`), or the new question was cut in two. The one deliberate difference from the transcript is that a candidate "mm-hmm" does not cut the question in two.

A card's `turn` and the `turn` of an `AppState.interviewerTurns` entry are the same id, the turn's start in the raw interviewer finals, and both carry the *whole* turn's text. So a follow-up inside the window grows the question already on screen, and the request for it is for the whole question. While its words are still arriving over an answer they are drawn as a bubble below it (`drawnSplits`): in the question they pushed the answer being read down line by line, and back up when they turned out to be a remark. `groupLiveTurns` ([live-turns.ts](src/renderer/lib/live-turns.ts)) merges the two by that id, in turn order. A newer answer to the same turn takes over once it has a whole first line (or about 80 characters) or has finished, not at its first word, which would blank the answer being read; until then it is a pending attempt under the earlier answer, and a failed one stays there as its error. Main keeps every card, which is what lets a failed or suppressed replacement leave the earlier answer standing. The export keeps the newest finished answer per turn.

**The verdict is taken on that same turn**, not on the last merged block. A question followed by a pause and "Okay?" ends in a block of pure backchannel, and a candidate "mm-hmm" inside a question sorts after it in the merged list (the question's timestamp is its first partial's), leaving no interviewer turn at the end at all: both read as `Skip` and dropped a real question with no request, no card and no error. An interviewer filler *after* a question that has been sent is the reverse: classified with the question it asked again and replaced the answer being read, so `requestedThrough` marks what has been sent and a filler past it is ignored.

`interviewerTurns` lists the turns with words no card shows (`uncoveredTurns`). What is shown is recorded per turn (`shownEnds`), not as one position for the session, which would hide an unanswered turn 2 as soon as turn 3 is answered. Words that are only filler are never listed, so an "Okay" does not appear and then vanish, and words still arriving are held back while they may yet be one (`mayBecomeBackchannel`): "That makes" put up a bubble that "sense." took down, moving the answer being read both times. A card `Stopped` before it had any text does not count as showing its question, because the panel drops that card and the question would go with it. A long run of speech also breaks into a new line at a sentence end (`joinTranscriptText`), so an introduction reads as paragraphs. The candidate's reply is tested against each interviewer final's *end*: a candidate final arrives after the speech it ends, so an interviewer who starts as the candidate finishes has a start before it. Speaker echo of a whole question still reads as a reply, which is #111. Only the card that put words on screen takes them off again, so a superseded request that never rendered cannot pull back words a card above it still shows. `test/live-turns.test.mjs` pins it through the real services.

**A question asked while the candidate is talking waits; it is not dropped.** It used to be dropped, which lost the answer to anyone who says "Good question, let me think" - the moment it is wanted most. `sendHeldWhenReady` in the transcript service sends the held question once they have been quiet for `LIVE_SUGGESTION_GAP_MS`, and drops it only after `SELF_STALL_MAX_MS` of real speech since it was asked, which means they are answering it themselves. That is measured in time rather than words so it holds in every language. A candidate filler holds nothing back, an interviewer filler leaves it waiting, and stop and clear cancel it. Whatever the interviewer says next waits behind it rather than taking its place, a question included: "Take a minute, okay?" reads as one, and so may any remark in a language the lexicon cannot read. At most `MAX_HELD` wait, or `MAX_HELD_QUESTIONS` when the second is a question; the first is never the one dropped, nor the newest until there are more than that, since it may be a request the classifier is not sure of, and what is sent together does not stop each other. A socket that drops promotes its partial and sends what that leaves ready. A partial with nothing after it for `PARTIAL_STALE_MS` is taken as withdrawn: the ASR can hear a cough as a word and take it back without a final, which held the next answer for fifteen seconds and gave the candidate's next words its start time, so a later question read as one they had been answering all along. From either speaker, a word or two left that way is taken off the screen (`watchPartial`); anything longer, or a question, was speech whose final was lost, and is kept: when the connection drops, or when other words arrive instead (`promotePartial`). The same sentence arriving late takes its place (`isSameUtterance`). Being alike is not enough for that: only its fillers and numbers may differ, since a sentence shown twice costs less than one that is lost. `test/stale-partial.test.mjs` pins the pairs. The same weighing decides the rest: a key pressed half-way through a question may ask again once any real word is added or corrected (`hasGrown`), because an answer that never saw it is no answer, and a word left in a mock answer by a lost microphone stays, because it may be the whole answer. The mock answer follows the same rules ([stale-partial.ts](src/main/utils/stale-partial.ts)), or a cough was scored as the answer.

**A request ends on the words it is about, as one message** (`conversationUpTo`), because the backend judges the last interviewer message: a "Sure." said while the question waited was otherwise what it answered, with nothing. For the same reason words added to a question already asked are a turn of their own (`splits`) unless they are a question too. Read together with it they were that question again, which restarted its answer or replaced it; answered alone under the same turn, "And the message queue." put its answer where the database one had been. Before there is an answer on screen that takes a certain question and a pause after it: the ASR can put a full stop in the middle of a sentence, and a run of statements is one introduction. With an answer to lose, either the pause or a finished sentence is enough. A turn's boundaries can move while its words wait, so they are read again as it is sent, and if the candidate's words have cut it in two, each part not asked yet is asked about (`asItStands`). Once it has been sent its start is fixed (`splits`), because its card is under that id: the candidate's final can land later and move where their reply ended, which made the same words part of another turn and put them on screen twice.

**An uncertain turn is not sent while its words are still arriving.** An ASR final comes after about 300 ms of silence, well inside a sentence, so the settle window stays open while the interviewer's partial is fresher than `INTERVIEWER_PARTIAL_FRESH_MS`.

**An answer that has started to appear is never cut off by what is said next.** A new request stops only requests with nothing on screen yet: the one for its own turn at once, and when it is a question (`Answer`) the others too, but only once its own answer has words. "Can you hear me?" reads as a question and gets no answer, and it used to take the one still on its way with it. Two can therefore stream at once, and cards are ordered by when they were asked.

A connection lost part-way keeps the text, with the error under it (`hasReadableText`), and the error names Ctrl+Shift+F11. Error text is always one of our own sentences: a dropped connection's own message is "terminated".

A request that fails before any text is retried once, on the same card. Not on a 4xx or 429, nor when the server cannot be reached: a second try there fails the same way or makes it worse.

`onlyCandidateHeard` is the failure the transcript used to reveal by showing one speaker: the candidate has spoken and nothing has come from the interviewer for `INTERVIEWER_UNHEARD_MS` after the start, so the call is probably playing on another device. The waiting screen says so. In stealth, where the control bar is hidden, the status panel carries `LiveSignal` for dropped connections.

The mock interview has a panel of its own for its hints ([mock-hint-panel.tsx](src/renderer/components/custom/panels/mock-hint-panel.tsx)), and **it shows the hint for the question on screen and no other**. An earlier one has no question beside it there, and the report gives a stronger answer to each. It is plain text marked by an icon, with no bubble and no auto-scroll: it opens at its first line, and Ctrl+Shift+J/K/L scroll it. Bubbles belong to the conversation panel beside it, which draws both speakers with the live panel's own `SpeechBubble`: the interviewer on the left, the candidate on the right. That panel already shows each question, revealed in step with the voice, and a hint is requested `MOCK_HINT_DELAY_MS` after its question has been asked in full (the end of the voice, or "I'm ready" for a written one), never beside it: in a real interview the answer cannot come first, and a candidate shown one at once reads it instead of thinking. **The question on screen is at the top of its panel** (the newest exchange is as tall as the view), and so is its hint in the panel beside it. The hint stays while the next question is being prepared and goes when it appears; a question answered before its hint was due gets none, and turning suggestions on part-way through a question asks for that one. A hint that fails is tried once more by itself, as on the live path, and then offers Retry: it is all that panel has for the question.

The page keeps the panel mounted for the rest of the session once it has shown, so the triggered panel beside it does not change width. It reads the turns and the suggestions straight off the same app state, never through a copy in local state: main moves a question from one to the other in a single write, and a copy that landed a render later left it in neither for a frame, which collapsed the list and read as the reader's own scroll. For the same reason the active turn never has `content-visibility`. Auto-scroll is stick-to-bottom, the way a chat does it: while the reader is at the end, a `ResizeObserver` on the list follows every new turn and streamed chunk, instantly and only ever downward. Two exceptions make it fit an interview. A long answer is never followed past its own first line, which is held in view while the rest streams below, because the candidate reads it aloud from there - at the top under a short question, and at most 40% down the panel under a long one, so the end of the question stays visible above it - unless the reader scrolls on to the end, after which that answer's stream is followed there; one who stops part-way stays where they are, on the same line when the list rewraps: the first capture of a session halves the panel's width. All three panels do this through [reading-place.ts](src/renderer/lib/reading-place.ts), which remembers the first character in view; the browser's own scroll anchoring lets go when a change of width or zoom rewraps the text. The anchor is always the newest *answer*, never the live bubble, and not a turn still waiting for its first word (`focusOf`), which may turn out to need no answer; its question shows in the live line until then. The newest answer keeps full emphasis whatever the bubble does: an interviewer's "mm-hmm" while the candidate reads aloud must not scroll or dim what they are reading. When the open turn is out of view, a slim live line under the list shows its last two lines; it is outside the scroller, so it never moves the answer, and its height is fixed whatever it holds. The same place reports a follow-up that failed while the answer standing above its error fills the view (`FailedLine`), until they ask again. And a scroll up is the reader's (programmatic scrolls only move down, except to put the held line back after the list above it shrank or the width changed, and those are excluded), so it stops following and shows the jump button until they return to the bottom or press it. The jump obeys the same rule: from above the newest answer it goes to that answer's first line, and from at or past that line it goes to the end and follows the stream there - aiming at the first line from below would scroll up, read as the reader's own scroll, and switch following straight back off. Chromium's own scroll anchoring is off while following and on otherwise: after a replaced answer it carried the view along with the stream, past the held first line, with no call from this code, while a reader who has scrolled away relies on it to keep their place when a question above them grows. Two earlier attempts - one scroll per turn into a reserved viewport of blank space, and a smooth scroll restarted per chunk while new turns grew from zero height - both read as strange; do not reintroduce either. Hidden Electron windows deliver no resize or scroll callbacks, so a harness that measures this needs a shown window with `backgroundThrottling: false`. `Stopped` turns are not rendered (`visibleLiveSuggestions`), except those with text, which are the answers the session was stopped in the middle of; a later answer that had already finished does not take them away. A panel that gets taller - entering stealth, the live line closing - also moves the scroll position up, and like a list that shrank is not the reader's scroll. The exported report carries finished answers only.

### Assistant lifecycle

`RunningState` is what every control on the bar is gated on, and `Starting` and `Stopping` disable
all of them - Stop included.

**The primary slot holds one control, Stop, and its label does not move.** It used to relabel
itself `Starting` and `Stopping` and change colour with them, which made the one slot on the
screen that is a control read as a progress indicator that had swapped itself in for one - and the
thing it was reporting is already reported by the running indicator, the status panel and the
button's own tooltip. What is true in those states is simpler and is what the disabled state
already says: this is Stop, and it is not available yet. There is no Start beside it (that
decision is the home screen's) and no Home either - Stop already ends the session and returns
there, and a Home button that left *without* ending it is refused by the navigation lock for the
whole of an interview anyway, so it was live only on an idle console. So the one invariant `useAssistantService` has to hold is that the
state always lands back on a terminal value, whatever went wrong on the way. `stopAssistant`
returns to `Idle` in a `finally`, and tears the four services down through `Promise.allSettled`
rather than `Promise.all`: `all` rejects on the first one that throws and abandons the other three,
so a single failing teardown used to leave the rest running *and* strand the app in `Stopping`
with no reachable control - unrecoverable without restarting the app, mid-interview. A partial
failure is now a toast rather than a throw, because there is nothing left for a caller to do about
it and the session is over either way.

The failed-start path is the mirror of that, and it belongs in exactly one place. `startAssistant`
already tears both services down and returns to `Idle` in its own `catch`, so `doStart` in
[control-panel/index.tsx](src/renderer/components/custom/control-panel/index.tsx) reports the error
and stops there. Calling `stopAssistant()` after it, as it used to, walked the button through a
three-second `Stopping` for a session that never started, and that call's own failure landed
outside the `try` as an unhandled rejection.

`useMediaDevices` reports `ready` alongside the device list because an empty list means two
different things - `enumerateDevices()` has not answered yet, and this machine has none - and the
control panel renders a destructive badge on the second. Reading them as one put a red `!` on a
working microphone for the first frames after every launch. An unset
`audioInputDeviceName` is a third state again, and also not "missing": `AudioGroup` is choosing
the default at that moment, in an effect - never in the render body, where the store write
re-enters React mid-commit and a failed IPC call rolls the value back into the same condition that
triggered it, one write per frame.

### Saving the interview before it is lost

The transcript and the suggestions live only in main-process memory. Nothing is written to disk
until an export, so the actions that empty them - Start (which opens with `clearAll()`),
Stop, signing out, and closing the app - are the only paths in the app that destroy work with no
way back. (The control bar had Clear and Export buttons too; both were disabled whenever the
assistant runs, which is the only time that bar exists, so they were removed. The save is the
one this dialog offers.) All of them ask first, through one dialog:
[save-history-dialog.tsx](src/renderer/components/custom/save-history-dialog.tsx), mounted once in
`MainFrame` because they do not share a screen - the control panel is not rendered in stealth
mode, the close prompt arrives from main with no component of its own, and the stop prompt
outlives the screen that raised it.

**Signing out mid-interview also stops it.** A 401 on a ping signs out with the session running: `logout()` stops the three services before it clears them, and `MainFrame` calls `stopAssistant()`, since `/main` and its Stop go with the redirect.

**Signing out destroys it too, and main is what actually drops it.** `authService.logout()` clears
the transcript, the suggestions and the mock session along with the token - including a mock
session still running, which `clearAll` will not touch unless the caller opts in. Without that,
the state stayed in memory and the close guard read `hasHistory` / `hasMockContent` straight off
it, so the next user to sign in on a shared machine was offered the previous user's interview to
export. Sign-out is also refused while a *mock* session is active: a mock deliberately leaves
`runningState` on Idle, so a check on that alone waved it through.

**Stop is the one that is not a guard.** The other reasons are asked *before* the destructive act
and can be answered with "not now", which leaves the interview alone. `useEndLiveSession`
([use-end-live-session.ts](src/renderer/hooks/use-end-live-session.ts)) stops the assistant, asks,
then clears and goes home whatever the answer was - so the dialog drops its Cancel and refuses Esc
for that reason, because an Esc that read as backing out would silently be the discard. The
stop hotkey does the same, in stealth too: `stopAssistant` drops stealth first, so the dialog lands
on a window that can be clicked. A question raised over this one (closing the app, an update) waits
for its answer and goes ahead on it, and so does one already open when the stop's own question
arrives; settling this one with a "no" dropped the interview unasked. Update toasts wait for an
interview to end.

**The question is only worth asking about a real interview, and length cannot tell you that.**
`setPlaceholderState()` seeds the panels with two suggestions so an empty app
has something to show, and it runs on launch and again after every Stop - so
an empty-panel check is never true and the old guard let the placeholder through. That was
already a live defect on the export path: Export on a machine that had never run an interview
passed the length check and billed a summarize call on sample copy, then wrote the
model's answer into a document titled as a record of the candidate's interview.

`AppState.hasHistory` is the replacement, derived in `withHistory()` and never set by a caller -
`updateState` strips it off incoming updates, because it arrives inside a `Partial<AppState>` the
renderer composes and the close guard trusts it. Only the transcript and suggestion services
write the three history keys and they only ever write real content, so a write to any of them
retires the placeholder and the flag is recomputed from what the write leaves behind. The
untouched arrays are emptied in the same write: `clearAll()` runs before every session so mixed
state is not reachable today, but a real transcript sitting beside two lines of sample suggestion
copy is the one shape that would put placeholder text into an exported report.

**The flag is read from the transcripts and live suggestions only, not from all three.** Those are
what `exportTranscript` builds the report out of; action suggestions have never been in it. So a
session whose only content is a screenshot has nothing a save could capture, and counting it would
both offer to save what the save cannot contain and let the export guard through on an empty
transcript - the billed summarize call over nothing that the guard exists to stop, reached through
a different door. The export guard reads the flag now, and
`test/save-history.test.mjs` pins it.

**A mock report needs two flags, not one, and the difference is which question is being asked.**
`hasMockContent` means a report exists; `hasUnsavedMockContent` means there is something a save
would capture that is not captured yet. Both are derived in `withMockContent` and stripped off
incoming updates, exactly as `hasHistory` is. The guards read the second - the close guard, the
update notice, `useSaveHistoryGuard` - and the export surface reads the first: the save dialog
choosing which of the two exports to offer. Collapsing them breaks
whichever caller loses, silently and in opposite directions. Read as "exists", Done and Practise
again ask the candidate to save the file they saved thirty seconds ago. Read as "unsaved", asking
for Markdown after Word answers "there is nothing to export yet".

What retires the second flag is `mockInterviewService.markExported()`, called by
`toolsService.exportMockReport` **after** the write and never on a cancelled save dialog or a
failed one - those are the two cases where the report is still only in memory. Any answer appended
afterwards retires it again, which is why the three sites that pushed onto `answers` are one
`appendAnswer`. The fast path in `withMockContent` tests `exported` as well as the array identity,
because the flag moves without the answers moving and that is the whole of what `markExported`
does. `test/mock-export-guard.test.mjs` pins both directions.

**Closing is the one that cannot ask on its own behalf.** Start and sign-out are renderer-initiated
and confirm before they act; a close is decided in main - the window button, Cmd+Q, `app.quit()` -
and the renderer would hear about it too late to matter. So
[window-close-guard.ts](src/main/window-close-guard.ts) vetoes the close, sends
`app:save-history-prompt`, and the renderer closes the window itself by replying. Exactly one of
`window:close-confirmed` / `window:close-cancelled` has to come back or the app cannot be closed
at all, which is why the guard gives up on a renderer that is destroyed or crashed rather than
holding the window open with nobody to ask.

Three pieces of state, each for a failure the others do not cover. `closeConfirmed` lets the
answered close through instead of re-prompting on it. `prompting` stops a second close - the
window button pressed while the dialog is up - stacking another prompt. And `quitting`, set from
`before-quit`, is what makes Cmd+Q work: vetoing the close *cancels the quit*, so confirming has
to call `app.quit()` again rather than `win.close()`, or the app would sit there with one window
fewer. Cancelling resets it, or the next Cmd+Q would take that branch for a session the user just
chose to keep.

A save that the user cancels at the system save dialog leaves the prompt open rather than reading
as a decision to discard, and so does a failed export - going ahead there would destroy the
interview on the one path where keeping it did not work.

**Installing an update is a quit the guard must not veto.** `quitAndInstall()` launches the
installer - on macOS `shell.openPath` has already opened the .dmg - and requests the quit
*afterwards*, so a veto there does not cancel the update. It leaves an installer running against
an app that refuses to exit, which on Windows ends with the installer killing it: the interview is
lost anyway, and the prompt asking about it was on screen for a second. So the updater IPC handler
calls `allowNextClose()` before it installs, and `rearmCloseGuard()` if nothing was launched
(`quitAndInstall` returns whether it committed to quitting, which the macOS "no downloaded file"
path does not).

**A failed install reports nothing - it simply does not quit** - so `rearmCloseGuardIfStillRunning()`
puts the guard back unless `before-quit` has fired by then. Without it one failed update disarms
the guard for the rest of the session and the next close takes the interview with it, which is
precisely what the guard exists to stop. The test is `quitting` rather than a window count,
because re-arming a quit that *is* under way turns the guard into a veto of the close it just
approved.

The question is asked one layer up, in `update-notification.tsx`, in front of the install rather
than behind it. It reads `hasHistory` over `appState.get()` on the click instead of through
`useSaveHistoryGuard`: that hook subscribes to the app state, which during an interview is a new
object several times a second, and this component would then re-render and re-arm its status
effect on every ASR partial to answer a question it only asks when a button is pressed.

### Interview language

One setting decides three things: which speech model transcribes the call, what language suggestions come back in, and the language of the exported report. `Language` is mirrored across the processes the way `SuggestionMode` is - [src/main/types/language.ts](src/main/types/language.ts) for the request bodies, [src/renderer/types/language.ts](src/renderer/types/language.ts) for the same enum plus the display metadata the picker needs. 97 languages, which is every language the backend's Deepgram Nova-3 ASR streams as a monolingual model: offering one the ASR cannot hear would not degrade, it would answer a question that was never asked. Codes are lowercase - ISO 639-1 where one exists, ISO 639-3 where it does not (`ckb`, `kok`), and `zh-hk` / `zh-tw` for Cantonese and Traditional Mandarin, whose control-bar labels are `YUE` / `ZHT` - because `resolveLanguage` lowercases what it reads. New members are appended, so the original 28 stay at the top of the picker.

A code this build knows but an older backend does not is resolved back to English on the ASR socket, but the suggestion, summarize and mock request bodies validate `language` strictly and answer 422 - so a release that adds languages has to ship after the backend that knows them. `test/language.test.mjs` pins the two mirrors staying in step, which is the failure the widening made likely: an enum member with no picker entry renders a blank trigger, and a picker entry with no enum member resolves straight back to English when picked. The list is capped and scrolls, because it opens upward from the bottom-most control into an overflow-hidden `main` - an uncapped list runs off the top of the window rather than flipping.

**English is the absence of the feature.** `buildStreamingUrl` sends no `language` parameter at all for English rather than `language=en`, and the backend defaults the request field, so a session that never touches the picker produces exactly the traffic it produced before this existed.

`configStore.getConfig()` resolves the language on the way *out*, not on the way in. The disk holds whatever some build wrote - a code a later release dropped, or one an older release never knew - and every consumer reads through `getConfig`, so that is the single place an unknown code can be stopped before it reaches the ASR URL and three request bodies. `test/language.test.mjs` pins it.

**The picker stays live mid-interview**, because an interview that switches language is the case it exists for and not one the candidate can prepare for by restarting. The two halves of the setting move at different speeds and `useInterviewLanguage` is where that is reconciled. Suggestions need nothing: every request reads the config store as it is built, so the next one already follows. The ASR carries its language as a *connection* parameter, so `liveTranscriptionService.setLanguage()` tears both sockets down and re-opens them - a second or two of gap, and whatever utterance was mid-flight is orphaned, which is why the button shows a spinner rather than pretending the change was instant and why the menu says so before the user commits.

Three guards in `AudioWsStream` make that safe, and all three protect against the same failure - two sockets on one channel, one of them orphaned and still relaying audio into a dead session. `ws.onclose` ignores a close from a socket that is no longer `this.ws`, since that is the tail of a replacement rather than a disconnect; and the `switching` flag suppresses the ordinary backoff reconnect for the close `setLanguage` causes itself, which it then handles immediately instead of after `WS_RETRY_BASE_DELAY_MS`. `connectWebSocket` rebuilds the URL per attempt rather than capturing it, which is what lets a reconnect pick up the new language at all.

The third is `switchSeq`, the generation token the microphone path already had, and it exists because the other two are per-socket while the failure is per-channel. Two switches overlap - the picker disables its trigger on `switching`, but the hook only sets that *after* awaiting the config write, so a second pick lands in the gap - and both run a `connectWithRetry` loop that assigns `this.ws` synchronously per attempt. The older loop wakes from its backoff after the newer one has opened its socket and overwrites the field with its own; the newer socket is then unreferenced, so `stop()` never closes it and the Deepgram session behind it stays open for the life of the app, billing and transcribing a language nobody selected. The loop captures the generation at entry and stops before building another socket, `connectWebSocket` re-checks on open (the window is a whole `WS_OPEN_TIMEOUT_MS`), the reconnect timer carries its own since `setLanguage` can only cancel a timer that has not fired yet, and a superseded switch leaves the backoff and the toast to whichever switch replaced it. `test/language-switch.test.mjs` pins it, source-level, for the same reason the device tests are.

`useInterviewLanguage` needs the same guard one layer up, and so does `useAudioInputDevice`. A superseded switch is *abandoned* by the service, which resolves it in the hook as a success - so without a generation ref there, a switch the user has already moved off clears the warning raised by the one that replaced it and drops the spinner while that one is still reconnecting.

Two consequences of that first guard. `setLanguage` has to report `channelDisconnected` itself rather than leaving it to `onclose`: `new WebSocket` assigns `this.ws` synchronously, so the old socket's close event always arrives after the replacement exists and is correctly ignored. And `setLanguage` keys its own no-op check on `this.ws` rather than on `active`, which `start()` only sets *after* its first connect returns - in that window a socket exists on the old language and an `active` check would skip it.

The setting is persisted *before* the reconnect and never rolled back on failure: a failed reconnect that reverted the setting would leave the user with no route to the language they picked, whereas leaving it set means stopping and starting the assistant recovers.

**That choice leaves the two halves disagreeing, and the UI has to say so for longer than a toast does.** Suggestions have moved and transcription has not, so the menu shows the new language with a check beside it while the transcript is still arriving in the old one - and a candidate reading answers in one language and a transcript in another has no other way to tell which half moved. `reconnectFailed` keeps it visible: the trigger icon goes destructive, the tooltip says "Suggestions only", and the menu replaces its reconnect notice with what actually happened. It is cleared on a switch that succeeds and on leaving `Running`, because the next start opens both sockets on the stored language and the disagreement is gone with the session that produced it.

The trigger shows the code (`EN`, `ES`) next to the icon for the same reason the tooltip names the language - the one question this control has to answer at a glance is what it is currently set to.

**Both pickers search.** At 97 entries scrolling is not a way to find a language, so the control-bar button and `LanguageField` (configuration, onboarding, mock setup) share [language-search-list.tsx](src/renderer/components/custom/language-search-list.tsx): a cmdk list in a Popover, matching each item on its English name, its endonym and its code - someone typing "kurd" in an English UI, someone typing in their own script, and someone who knows the code from the control bar. It is a Popover rather than a DropdownMenu or Select because both of those run their own typeahead on every character key, which pulls focus out of a search box.

**Whether two transcript blocks are joined with a space is a property of the words, not of the setting.** `Transcript` therefore carries the language it was transcribed in, stamped at ingest, and `mergeAdjacentTranscripts` reads it per block. `cleaned` is rebuilt from every stored transcript on each ingest, so a single reading of the current setting did not apply to new text - it applied to the whole session, retroactively: switching an English interview to Japanese an hour in stripped the spaces out of every block merged so far, on screen and in the transcript the next request carries. `test/transcript-merge.test.mjs` pins both directions.

**Arabic and Hebrew need a text direction, and the panels are laid out left-to-right.** Every block `SafeMarkdown` emits carries `dir="auto"`, as do the transcript lines and both panels' question lines. The defect without it is not that RTL text renders left-to-right - it does not - it is that the neutrals go the wrong way: sentence-final punctuation takes the *paragraph's* direction, so the question mark lands at the wrong end, and a technical answer reorders at every switch of script, which is every answer since the prompts keep product names and code in Latin. Per block rather than once on a wrapper, because `auto` resolves from the first strong character it contains. Block code is pinned to `dir="ltr"` instead: code is left-to-right in every language and one RTL comment in a fence flips the whole block. `test/rtl-rendering.test.mjs` pins it, and it is a no-op in every language that shipped before the picker.

**The app's own chrome follows a second setting, and is never derived from this one.** The old rule here was that the chrome is not localised at all, on the grounds that an English button on a Spanish interview is an inconvenience while an English transcript of Spanish speech is a wrong answer read out loud. The second half of that is still why nothing infers one language from the other: a Russian speaker interviewing in English wants an English transcript and a Russian app, and guessing either way gets that user wrong. The first half only ever argued for not guessing. So `uiLanguage` is its own config key, asked outright - the first step of the first-run wizard and the first row on the configuration page - and the interview language is left alone by it. See **Interface language** below.

**The exported report is the one exception**, because it is the one artifact that leaves the machine and is handed to someone who was not there. The summarize prompt translates the headings *it* writes; the five words the client wraps around them - Transcripts, Suggestions, Suggestion, Interviewer, Date/Time - live in [export-labels.ts](src/main/utils/export-labels.ts) and follow the same setting, or the export is the half-translated document that prompt exists to avoid. The candidate is named rather than labelled, and timestamps stay on the machine's locale. Both exports also carry `Power Interview AI v<version>` under the timestamp (`buildAppVersionLine` in `export-markdown.ts`); it is a product name and a number, so it has no label to translate. Nineteen low-resource languages (Abkhazian, Taita, Venda and similar) keep the English labels on purpose, because a wrong word in a document handed to someone who was not there is worse than an untranslated one; they are named in the `EnglishLabelLanguage` type, so `tsc` still fails on a new language that is in neither place. `test/tools-export.test.mjs` pins that every enum member has a full set, that the major languages are never on the fallback list, and that an unknown code falls back to English rather than throwing.

### Interface language

`uiLanguage` ([src/main/types/ui-language.ts](src/main/types/ui-language.ts), mirrored in
[src/renderer/types/ui-language.ts](src/renderer/types/ui-language.ts) the way `Language` is) is
the language the app's buttons, headings, dialogs and toasts are written in: English, German,
Spanish, French, Portuguese (written as Brazilian), Russian, Japanese, Korean and Simplified
Chinese. It is **not** `language`: see the note at the end of **Interview language** for why neither
is ever derived from the other.

**A typed dictionary, not i18next.** `src/renderer/i18n/locales/en.ts` is the source of truth and
exports `Translation = typeof en`; every other locale is an object literal assigned to that type,
so a key Russian is missing - or spells differently - fails the build. i18next's answer for a
missing key is to render the key, which for a handful of locales with no lazy loading and no namespacing is
the only thing its runtime would have bought. A language belongs in the enum once it has a file in
`locales`, not before: offering one without that file is offering a UI that falls back to English
everywhere it matters.

**Strings that take a value are functions, not templates with placeholders.** That is what makes
Russian's three plural forms expressible at all - `1 кредит`, `2 кредита`, `5 кредитов`, and `11
кредитов` again despite ending in 1 - and it is why `CreditsDisplay` hands the locale two integers
rather than a formatted `2 hours 15 mins`. A `{{count}}` scheme would need a plural-rule engine to
say what a one-line function says. The compiler covers the other half: `noUnusedParameters` is on,
so a locale that declares `(email: string)` and writes a sentence without it does not compile.

`useT()` reads the config store directly, so there is no provider. The chosen code is also cached
in `localStorage` and read synchronously at module load, because the store is loaded from an effect
in `MainFrame` - without that cache a Russian install opens in English for the first frames of every
launch, which is the one moment a user is deciding whether the app is translated at all. The cache
is never authoritative: it is read only while the store has not answered.

**`currentTranslation()` is for callbacks that must stay referentially stable.** Several setting
hooks say in their own comments that the global hotkey listeners subscribe to them once rather than
resubscribing on every config change; `useT()` inside such a callback would freeze the dictionary at
creation, and adding `t` to the dependency array would defeat that stability. It is also what the
callers that cannot call a hook at all use - `showExportSuccessToast`, and the zustand store in
`use-assistant-service`.

**Main has its own table**, [ui-strings.ts](src/main/utils/ui-strings.ts), for the strings it writes
itself: the placeholder panel copy it seeds, and the push notifications it raises as toasts from
paths the renderer cannot see - a global hotkey pressed while the window is hidden, a session that
expires, stealth refused at the IPC boundary. Same shape as `export-labels.ts` and deliberately not
that table: the report follows the *interview* language because it is handed to someone who was not
there, this follows the *chrome* language because it is read by the person using the app.
`appStateService.refreshPlaceholderLanguage()` is what keeps the two in step - the placeholder is
written on launch and after a Stop, so a language changed between those two would otherwise leave
English sample copy in the panels of a Russian app. It is a no-op once a real interview has written
to the history, which is the half that matters.

**Backend error text is passed through untranslated.** The client cannot translate a string it did
not write, and replacing a specific server message with a generic local one loses the only useful
half of it. The locale's `errors` blocks are fallbacks, for a failure that arrived without a
message. Two exceptions, each because the local text is the more specific one: a 429 on the auth
forms (the backend's text is a bare "Too Many Requests"), and a saved password the backend refuses,
which is reported as such (`savedPasswordRejected`) so the user knows the remembered one is the
problem and has been dropped.

`test/ui-language.test.mjs` covers what the types cannot: an unknown stored code (which would reach
the lookup and come back `undefined` - an app with no text in it), the two enums drifting, and a
string that is still its English original. That last one type-checks perfectly, ships, and is
otherwise only ever caught by a native speaker reading the screen, so it runs for **every** locale,
in the main-process table as well as the renderer, and how it decides depends on the script:

- **Russian, Japanese, Korean, Chinese** (`NATIVE_SCRIPT`): Latin letters with none of the locale's
  own script in the same string. `LATIN_BY_DESIGN` is the allowlist, and every entry is a
  written-out claim that one string is correct in Latin script (`Markdown`, `Junior`, `/docs`, a
  BCP-47 tag). The domain itself is not in any locale: strings that show it take it as an
  argument from `src/main/domain.ts`.
- **German, Spanish, French, Portuguese**: a script check cannot see these, so a string identical
  to an English one is flagged instead. `SAME_AS_ENGLISH` lists, per locale, the words that are
  spelled the same and genuinely belong to that language (French `Transcription`, Spanish `Plan`).

**Adding a language** is a locale file typed `Translation`, its row in `UI_LANGUAGES`, the member in
both enums, the entry in `TRANSLATIONS`, and a block in `ui-strings.ts` - the compiler names every
one that is missing. The picker lists English first (the fallback) and the rest alphabetically by
endonym, which is the conventional order for a language picker: a user who cannot read the current
language scans for the one name they recognise. `htmlLangFor` gives Chinese the document `lang`
`zh-CN`, because a bare `zh` lets Windows draw Han characters with Japanese glyph shapes. Two fixed
slots - the running-state badge and the Stop button - are checked per locale by character count,
and German is the locale that tests them.

Every locale uses hyphens where its own typography would use `—`, because this repository's writing
rules forbid generating em-dashes and the English source uses hyphens in the same positions. French
uses the typographic apostrophe `’`, which is correct French and keeps every string single-quoted -
the untranslated-copy check reads single-quoted and template literals only.

The new locales were written by Claude and want a native-speaker pass before they are relied on.

### Icons

One meaning each, the same wherever it appears: `Sparkles` a suggested answer and the key that asks for one, `List` / `AlignLeft` hint-only / full sentences, `Radio` a live interview, `MessagesSquare` a mock, `Trash2` clearing captures, `CircleStop` an answer cut off, a filled `Square` stop, `FileText` / `FileCode` Word / Markdown, `Briefcase` the interview context, `Loader` (not `Loader2`) anything in progress. A button spaces its own icon, so no `mr-2` on one inside `Button`.

### Speaker echo

`ch_0` is a loopback of the system's render endpoint, which is the same sound the speakers are
playing. So on speakers the microphone hears the interviewer a fraction of a second after the
loopback does, and the same words arrive on **both** channels. The exported transcript duplicates;
the damaging half is the suggestion. The echo lands as `Self` speech, so `sendHeldWhenReady` in
[transcript.service.ts](src/main/services/transcript.service.ts) waits on it, and an echo longer than
`SELF_STALL_MAX_MS` reads as the candidate answering and drops the suggestion **for the question that
was just asked**, with no error anywhere. The question itself stays on screen.
See #111.

**On Windows 11 and macOS the echo is taken out before it is transcribed.** The live microphone is opened with
`echoCancellation: 'all'` (`openLiveMicrophone` in
[live-transcription.service.ts](src/renderer/services/live-transcription.service.ts)), which cancels
everything the system plays. The default cancels only what this app plays, and the interviewer is
played by another one. Windows 10 falls back to the default by itself, so there the echo is as
described above.

**Not yet tried on a Mac.** It needs the System Audio Recording permission
(`NSAudioCaptureUsageDescription`), and without it the canceller can be fed silence and report
nothing. Where it cannot listen at all, Chromium ends the microphone; `canceller.failed` then opens
it without for the rest of the session, since reopening it the same way would end it again.

Off for a virtual microphone: the candidate's voice is *played into* a cable, so it counts as system
audio, and all of it was cancelled.

Nothing asks for headphones. A notice used to, before every live and mock session.

**Neither a full name nor a profile is required to start**, live or mock: requiring them sent new
accounts to a form before they had seen an interview. The name falls back to the signup username,
capitalised (`candidateName` in [candidate-name.ts](src/main/utils/candidate-name.ts), import-free so
the renderer shares it). An empty profile is sent as `NO_PROFILE_NOTE` (`profileForRequest`), which
keeps answers general and forbids invented employers, projects and numbers: an empty
`[CANDIDATE PROFILE]` block invites the model to make up a background the candidate reads aloud as
their own. Neither fallback is stored, so `hasProfileData` stays false and the context reminder
before every start says the answers will be general. `test/optional-profile.test.mjs` pins it.

**Everything a live start asks is asked on the home screen, and `/main` opens only after it**
([live-start-flow.tsx](src/renderer/components/custom/live-start-flow.tsx)): the account and
credit checks, the context reminder, the screen capture notice, the save prompt, the macOS
permissions and, last, the microphone check. It all used to run on `/main` after arriving, so a
missing profile or a microphone nobody could hear was found on a console with nothing to do but go
back. The home card and the command palette both call `begin()`; backing out of any step stays on
home, and nothing is torn down since no service has been touched. A notice takes an `onCancel`
separate from `onOpenChange(false)`, since proceeding closes through that too. `/main` starts the
session on arrival (`autoStartLive`) and shows "Starting your interview" in the waiting screen's
layout until it runs, because the panels hold placeholder copy until then.

**The microphone check** ([mic-check-dialog.tsx](src/renderer/components/custom/mic-check-dialog.tsx),
#185) is the last step of both starts, live and mock. It opens the microphone
exactly as the session will (`openLiveMicrophone` / `openMockMicrophone`), streams it to a
`kind=mic-check` socket the backend does not bill, and passes as soon as enough of a short sentence
in the interview language is heard (`micCheckPassed`, partials included), then goes on by itself
after a short pause. The picker and the language are in the dialog, because a wrong one is the
usual reason it fails; the tested device is stored when the saved one is not connected, so the
session opens what was heard. It can be skipped, since a hard gate turned away working microphones
the check would not take, but only once it is in trouble: *Start without check* appears with the
first hint (`MIC_CHECK_HINT_MS`, 7 s of listening with no word), when the check stops, or
`MIC_CHECK_SKIP_MS` (12 s) after opening whatever it shows, and then stays for the opening. The timings
are for real people, who read the instructions before the sentence; shorter ones landed on
candidates about to pass. With nothing heard, skipping turns the footer into a warning (no sound,
or sound but no words) with *Back* and *Start anyway*; with words heard, or when the check could
not run at all (`unverifiable`: server, balance, a newer session), it goes straight on. With no
sound at all, or a microphone that would not open, the dialog lists what to try for this platform and opens its sound settings over
`permissions:open-settings`. A skip never stores the device. `test/mic-check.test.mjs` pins the rule, the sentences
and the order; `test/manual/mic-check/run.mjs` runs the real dialog against a local backend.

Each dialog of a start says which step of how many it is (`StartSteps`): live is the context
reminder, the macOS permissions when missing, then the check, and the permissions are read before
the first dialog so its count is the one the start takes; mock is setup, context, check. The save
prompt is a question beside the start, not a step, and is not counted. What the candidate says
while the check's socket opens is held (`preroll`, at most 8 s) and sent once it is, so the
sentence can be read as soon as the microphone is open; an interview never prerolls.

The sentence is first, and dimmed under "One moment" until the microphone is open, since nothing
said before then is heard. The microphone and language are one summary line under it, opening into
pickers (side by side, or the language falls below the fold at 840x600) once a hint is due, the
check stops (not for a server problem, which they cannot fix), or on Change. Two lines say what is being checked, the microphone and the language,
and tick off as each is shown: the microphone on recognised words, never on the level, which room
noise moves on a wrong microphone too. What was heard is shown only when it is not the sentence,
and not while the candidate is still reading, or every "uh" flashed a box under the line. Words
that are not the sentence get a language hint once three have arrived, never on a slow reader's
first "Hello". A pass on plenty of other speech (`languageDoubt`) shows what was heard and asks
about the language, then starts on its own after `DOUBT_PAUSE_MS` (8 s, about thirty words and a
decision): most of the time it is someone saying their own "hi, testing" in the right language. The
language line warns only on that kind of evidence, never on silence.

**During a live interview the microphone is watched for the same failure** (`useMicUnheardWatch`,
mounted in the control panel so it runs in stealth too). `micUnheard`
([mic-unheard.ts](src/renderer/lib/mic-unheard.ts)) goes by recognised words, not the level, since a
wrong microphone in the same room still moves a meter: the interviewer has spoken since the
candidate last did, has then been quiet for `MIC_UNHEARD_INTERVIEWER_QUIET_MS`, and nothing has come
from the microphone for `MIC_UNHEARD_WARN_MS` (90 s, room for a question thought through in
silence), counted from the last word or device change, and at least `MIC_UNHEARD_THINK_MS` (30 s) after the interviewer stops, or a long question left only the quiet gap to think in. A change is measured against the device actually in use, so a failed switch retried does get a window of its own. Before the candidate has been heard at all
it is `MIC_UNHEARD_FIRST_MS` (30 s) from the interviewer's first words, since nearly everyone
answers a greeting within seconds and the full window loses the first answer. The level only picks
the message, no sound or sound without words. It raises one toast per silence with *Change
microphone*, which opens the control bar's audio dialog (in stealth it names the hotkey instead,
since the window takes no clicks, and closes after 15 s rather than sitting over the answers on a
screen share); one closed or timed out stays closed for that silence. The signal pill and the
microphone button stay amber until a word is heard. A lost capture outranks it on the pill but does
not pause it: a muted microphone reads as lost and is recovered every minute or so, and only a real
device change, not that recovery, restarts the window.

**A release with the check has to ship after the backend that knows `kind=mic-check`** (backend
#112). An older one reads any unknown kind as a live interview, so each check would be billed by
the minute and take the account's interview lease, closing a session running elsewhere with 4409.

### System audio permission (macOS)

Since Electron 39 system audio comes through Core Audio taps, behind a permission of their own.
**macOS cannot be asked whether an app has it, and a refusal raises no error**: the capture arrives
ended, or stays silent, and the interviewer is never heard. So the gate's *System Audio* row finds
out: `canHearSystemAudio` ([system-audio.ts](src/renderer/lib/system-audio.ts)) plays a quiet tone
and listens for it, and its first capture is what raises the macOS prompt.

- A success is kept as `systemAudioHeard`, so the gate is not raised before every session. A live
  start whose capture is refused clears it, and the next start asks again.
- A failure is shown but does not block Start. A Mac with no usable output fails it too.
- It never runs while a fresh Screen Recording grant waits for a relaunch (see `permissions.ts`), nor
  on regaining focus, since it can be heard.

### Audio input device

**The microphone can be changed mid-interview**, and for the same reason the language can: the case
it exists for only shows up once the session is running. A headset that dies, is unplugged, or was
the wrong device to begin with is noticed when the interviewer says they cannot hear you, and the
control used to be locked at exactly that moment - the only fix was stopping the assistant, which
drops the transcript and the suggestion history with it.

It is cheaper than the language switch, and the difference is worth keeping straight. The device is
only what feeds the worklet; it is **not** a connection parameter. So `AudioWsStream.setStream()`
replaces the `MediaStreamAudioSourceNode` while the socket, the provider session and any utterance
in flight all survive. Nothing reconnects, there is no gap in the transcript, and the dialog
therefore promises the opposite of what the language menu warns about. Reaching for `setLanguage`'s
machinery here would reintroduce the gap this avoids.

Two things `liveTranscriptionService.setAudioInputDevice()` has to hold, both pinned by
`test/audio-device-switch.test.mjs`. **The replacement stream is acquired before anything is torn
down**, and the previous one stopped only after the swap succeeds, so a device that is unplugged,
held by another app, or refused by permissions leaves the interview on the microphone it already
had. Releasing first reads as the obvious cleanup order and works every time the new device is
present; on the one path that matters it leaves the session with no microphone at all, mid-answer.
And a stream that finishes opening *after* the session stopped is released rather than left holding
the device with its indicator light on, since nothing else keeps a reference to it.

`setStream` reuses the existing `AudioContext` rather than building one. Its `sampleRate` is fixed
at construction and `convertTo16kPcm` reads it, so a fresh context would resample every frame
against the wrong rate - quietly, and only for users whose second device runs at a different rate
than their first.

Its bail-out tests the context **alone**, never also the worklet node, and that is not tidiness.
`start()` creates `source` from `this.stream` and only assigns `workletNode` after
`await addModule()`, so there is a real window where a context and a source exist and the node does
not. An early return covering that window leaves `source` bound to the stream the caller is about
to stop, and `start()` then wires that dead source into the graph: socket up, channel relaying
silence for the rest of the session, nothing reporting it. The worklet connect is guarded instead,
because `start()` has its own `source.connect(workletNode)` and reads `this.source` - which is the
replacement by then.

Only `ch_1` moves. `ch_0` is loopback audio captured from the call and has no device to change.

The setting is persisted before the swap and never rolled back on failure, the same as the language
picker: a failed swap leaves the audio running, so reverting would only remove the user's route to
the device they picked.

**And the same consequence: the picker then names a microphone the session is not using.** That is
the state where the interviewer has just said they cannot hear you, so it is carried on the control
bar rather than only in the dialog - `failedDeviceName` raises the same badge a missing device
raises, and the dialog names the device that failed. Nobody opens a dialog spontaneously
mid-interview. It clears on a swap that succeeds and on leaving `Running`.

The dialog's running-state line is one conditional chain rather than sibling `&&` blocks, and that
is not style: written as siblings, retrying after a failure was both `switching` and
`failedDeviceName` and satisfied neither, so the line vanished at exactly the moment the user was
waiting to hear whether it had worked.

The tests are source-level, unusually for this directory - every other one loads a built
main-process module, and this is renderer code with no runtime harness. They are worth the
awkwardness because the ordering above is what a later tidy-up breaks, with no symptom a type
checker or a linter can see.

### Navigation and external links

The panels render Markdown that came from a language model, and `remark-gfm` autolinks bare URLs,
so an anchor in this app is not necessarily one a person wrote. `installNavigationGuard()`
([src/main/navigation-guard.ts](src/main/navigation-guard.ts)) is installed before the window's
first load and closes the two routes that follow from that, neither of which announced itself.

`setWindowOpenHandler` denies **every** new window. A `target="_blank"` anchor - which is what
`SafeMarkdown` renders - asks Electron for one, and with no handler installed the default is to
make it: a chromeless BrowserWindow with no address bar showing a page the user did not choose.
A web URL is handed to the real browser instead, through `setImmediate` as Electron's own
guidance requires.

`will-navigate` pins the window to the app's own document. An anchor without a target navigates
the frame it is in, and that frame is the app - preload runs on whatever document loads next, so
a remote page would inherit `window.electronAPI`, and with it the session token through
`config.get()` and the candidate's CV through `account.get()`. `file:` origins serialize to
`"null"`, so the packaged build is matched on its exact document URL rather than on an origin
comparison that could never hold.

Both routes and the `external:open` IPC handler go through the same `openExternally()`, which
allows `http:`, `https:` and `mailto:` only. `shell.openExternal` delegates to the OS protocol
handler, so `file:` launches whatever the path points at and a registered custom scheme runs
whatever claimed it. `test/navigation-guard.test.mjs` pins all three.

### Routing

Hash-based router (required for Electron `file://` protocol). Routes: `/` (the launch hub, and the only screen that redirects) -> `/auth/login`, `/auth/signup`, `/auth/forgot-password`, `/onboarding` -> `/main` (live assistant), `/mock-interview`, `/account`, `/configuration`, `/payment`, `/documentation`.

**`/main` is not a destination, and nothing offers it as one.** It is where a running session is, and the only two ways onto it are starting one and returning to one already running - both of which the home screen names. The command palette listed it under "Go to" beside Account and Configuration, which sent an idle user to a bar whose every control is disabled with the sole working one being the way back.

**First-run setup.** `/` sends a signed-in user to `/onboarding` when the account's `onboardingCompleted` is false, and it waits for `interviewConfigLoaded` before acting: the flag lives on the account, so until that account has been read this session its value is the default rather than an answer, and acting sooner would flash the wizard at every user on launch and show it in full to anyone whose pull failed. The wizard writes the flag through `account:set-onboarding-completed`, and only after the backend confirms - an optimistic write would let a failed save look like a finished setup until the next launch put the wizard back. Sign-in lands on `/` rather than `/main` for this reason: `/main` is the one route the gate does not cover.

The wizard also holds a session-local dismissal (`use-onboarding-dismissed.ts`) that the gate reads alongside the flag. Its write to the account resolves over one IPC message and the app state carrying the result arrives over another, with nothing ordering the two - so home re-rendered on the old value the instant the wizard navigated to it and sent the user straight back in, running the whole thing twice. The account flag is what makes setup done; the dismissal is what makes it done *now*. It is cleared on sign-out, or the next account to sign in during the same run would inherit it.

`/onboarding` renders regardless of the flag, which is what lets Configuration offer *Run setup* and what makes Skip safe rather than final. The titlebar menu drops Home, Account and Configuration while it is open - Home would bounce straight back, and the other two are what the wizard is in the middle of collecting.

**An absent `onboarding_completed` counts as done**, not as false (`AccountService.readsAsOnboarded`). A backend deployment that predates the field omits it, and reading that as "not done" would put every user of that deployment into the wizard with no way out - the only two exits from it, Finish and Skip, both write through an endpoint that deployment does not have either. Guessing wrong in that direction locks the app; guessing wrong in the other costs a screen nobody saw.

**The auth pages check the address before the request.** Signup, forgot-password and login refuse a malformed address with `isMalformedEmail` (`src/renderer/lib/email.ts`) and show `t.auth.invalidEmail` themselves: the input's `type="email"` passes `me@x` and `a..b@x.com`, which could only come back as a 422 from a rate-limited endpoint. It is a blacklist of malformed shapes, never stricter than the backend's `valid_email`, and the same list as the backend's send-time check, the admin app and the website: change all four together. `test/malformed-email.test.mjs` pins the verdicts and the order.

`/auth/forgot-password` is a three-step wizard shaped like the signup one (email -> code -> password), and the reset is code-based rather than an emailed link because a link opens the system browser, which has no way to hand a token back without a registered deep-link protocol handler.

**Step one advances on success alone and never reports "no such account".** The backend answers `forgot-password` identically for a registered and an unregistered address so that the endpoint cannot be used to test who has one, and a UI that reported the difference would hand that oracle straight back - which is why the copy on step two is conditional ("if an account exists for..."). `AuthService.forgotPassword` resolving true means the request went through, nothing more.

**The signup wizard works the same way, for the same reason.** `send-verification-code` used to answer 409 for an address that already had an account, so signup reported it inline and immediately - which made the care taken in the reset wizard pointless, since the same question was answerable one screen over. The backend now answers 200 either way and mails a code to a free address or a "you already have an account" notice to a taken one, so signup's step two copy is conditional in the same shape ("if x@y.z does not already have an account...") and mentions the notice, because for that user the code they are waiting to paste is never coming. `AuthService.sendVerificationCode` resolving true means the request went through, not that the address is free.

`AuthService.resetPassword` rewrites the stored password behind **two** guards, `rememberMe` and the address matching the remembered one. The login form pre-fills from that store, so skipping the write leaves a filled-in password that has just stopped working; writing it on `rememberMe` alone puts credentials on disk for a user who did not opt in. The address check is specific to reset, the one password flow left in the app (changing it is the website's) and one that runs while signed out, so it can be run for an account other than the remembered one - on a shared machine, writing unconditionally would replace someone else's remembered login with this one. That write is wrapped in its own `try`, separate from the request. By the time it runs the password has already changed and the code is spent, so letting a disk failure decide the return value would report a failure for a reset that succeeded and send the user to retry with a code that can no longer work - the same trap the login form avoids when it persists remember-me. `test/password-reset.test.mjs` pins all of it, including the failed-reset case and a store that throws.

**The remembered password is never on disk in plaintext.** It is stored as safeStorage ciphertext (DPAPI on Windows, Keychain on macOS, the Secret Service or KWallet on Linux), base64 under `runtime.passwordEnc`, and every read and write goes through [credential-store.ts](src/main/services/credential-store.ts). It was plaintext under `runtime.password` until this, readable by anything that could read the profile directory. `config:get` strips both keys and `updateConfig` refuses them, so the renderer cannot read the ciphertext or write a password through `config:update`; the login form gets the decrypted password from main over `auth:get-saved-credentials`, for the prefill only. With no secure backend (encryption unavailable, or Linux's `basic_text`, whose key is hardcoded in Chromium) nothing is saved and only the email is remembered. Ciphertext that no longer decrypts - a changed OS key, a profile copied from another machine - reads as no saved password and is removed. An older install's plaintext is migrated at `app.whenReady()`, not in the config store's migration block: that runs at import, before `ready`, when safeStorage reports encryption unavailable and the password would be deleted instead of kept. Electron 40 has only the sync safeStorage API; it is deprecated in 45 and removed in 46, so an upgrade past 44 has to move this file to the async methods. `test/credential-store.test.mjs` pins it.

The final step latches on success. `loading` is already back to false while the two-second redirect runs, so a live button there would let a second click resend a code the backend has just spent, toasting a guaranteed failure over the success still on screen.

It also carries its own way out, which the signup wizard does not need. `AuthLayout` renders this card and nothing else - no navigation of its own - and the reset code expires on `PASSWORD_RESET_CODE_EXPIRE_MINUTES` while the user is choosing a password. A failure there is therefore both likely and unrecoverable in place, since retrying the same dead code cannot succeed, so the step offers `Start over` (back to step one, address kept and code dropped) and a link to sign in, and the failure copy sends the user for a new code rather than telling them to try again.

### The interview navigation lock

Navigating off `/main` or `/mock-interview` mid-interview is refused outright
([use-interview-lock.ts](src/renderer/hooks/use-interview-lock.ts)), not confirmed. The live
assistant would otherwise keep streaming behind a screen that no longer shows it - the transcript,
the suggestions and both ASR sockets live in main - with no Stop control anywhere on screen; a mock
session ends outright, scoring whatever was answered and dropping the rest. The mock route used to
raise an "end and leave?" dialog instead, which made ending the interview a side effect of
navigating.

`useBlocker` rather than a guard on each way out, because the list of one-click exits is the kind
that grows without anyone remembering it exists. The surfaces that raise them are disabled too -
the titlebar's search button and its whole menu, and the command palette, which stops rendering and
unregisters Cmd/Ctrl+K rather than opening a list in which nothing works - so the block is the
backstop and the disabled control is the explanation. A silently refused navigation explains
nothing.

`useInterviewLock` is the shared predicate, and it replaced four subtly different copies of it. A
mock session cannot be read off `runningState`: it deliberately leaves that on `Idle`, and one of
those copies already missed it.

**The one navigation that must not be blocked is the one Stop makes**, and it is a race rather than
a condition. `stopAssistant` writes `Idle` to main without awaiting it and the renderer learns
about it over a coalesced broadcast, so `useEndLiveSession` can reach its `navigate('/')` while
this side still believes the session is running - and the lock would refuse the one navigation it
exists to allow, stranding the candidate on a console whose Stop has already been used.
`beginInterviewExit()` says the app itself asked to leave, which is knowable here rather than raced
for. The lock clears it when the guarded route unmounts, and again whenever a session becomes
active, so an exit that never navigated cannot leave the next interview unguarded.

**And the predicate has to be current, which is not the same as being correct.** `useBlocker` hands
its function to the router from a `useEffect`, so the router holds whatever the *previous*
committed render gave it - while `<Navigate>` navigates from an effect of its own, and a child's
passive effect runs before its parent's. A route that renders a redirect in the same commit as the
state change permitting it was therefore asked the question with last render's answer, and refused;
`reset()` then dropped that navigation and `<Navigate>` never asked again, its dep array being
stable. Ending a mock interview with nothing recorded resets the session to Idle, and
`/mock-interview` then rendered `null` for the rest of the session - a blank screen where the home
page should have been. The predicate is a stable `useCallback` reading `active` / `exiting` /
`signedOut` off a ref written in a **layout** effect, which runs during the commit ahead of every
passive effect in it. `/main` only ever escaped this because `useEndLiveSession` awaits several IPC
round trips between `beginInterviewExit()` and its `navigate`, which is a timing accident rather
than a guard. `test/interview-lock.test.mjs` pins it, source-level, for the same reason the device
tests are.

**A redirect that works has to carry the reason with it.** `session.error` is how main explains an
Idle it arrived at on its own, and nothing in the renderer read it - which did not show while that
branch was unreachable, and would have turned a blank screen into a silent bounce to the launch
cards the moment it was. The case it exists for is a dead or muted microphone: the silence backstop
skips its way through a session that has been on the meter the whole time, `finishToScoring` resets
with a message naming the microphone, and the candidate is owed it. `/mock-interview` reports it
deduplicated by the message rather than from one place, because both places see the same string and
neither can be dropped - `start()` writes it onto the session *and* throws, so the broadcast races
the rejection, while a microphone the renderer cannot open fails before main hears about it at all.
The ref is seeded from whatever is on the session at mount, which is an earlier session's ending:
`start()` clears it, but this route mounts before it runs.

**Stealth mode lives on the live control bar and nowhere else.** It was in the titlebar menu and
the command palette, both reachable from the login screen and the payment page, where pulling the
window off the taskbar and making it click-through answers a question nobody is asking - the screen share it exists for
only happens during a real call. Entering is a click; leaving is the global hotkey, because that
bar does not render in stealth mode, which is the point of it.

**Moving the button was not enough, because the button was never the only way in.** The global
shortcut is registered with `globalShortcut` and fires from every screen and from outside the app
entirely, and `window:set-stealth` is an IPC channel with no screen attached at all - so stealth
was still one keypress away on the home page, the account page and the login form, where it takes
the taskbar button, the Dock icon, the traffic lights and mouse input away from an app that has
nothing to hide, leaving the same shortcut as the only way back. `stealthUnavailableReason()` in
[window-control.service.ts](src/main/services/window-control.service.ts) is where that is now
decided, and both routes in go through `requestStealth()`, so the answer cannot differ by route.
It refuses three cases with a message that names which one: signed out, a mock session (practice,
not a live call - and a mock deliberately leaves `runningState` on Idle, so it has to be tested
separately), and no live interview running. The last reads `isAssistantRunning()`, the same
predicate `shouldHideSurfaces()` uses, so the two cannot disagree about when a session is on air;
`Starting` is deliberately not enough, since nothing is being captured yet and a start that fails
would leave stealth on over a console that never opened.

**Only entering is gated, and only entering ever can be.** Leaving is refused from nowhere: the
bar carrying the button does not render in stealth mode, so the hotkey is the sole way out and a
guard on it would be a trap rather than a check. The same asymmetry is why the IPC handler splits
- `requestStealth()` going in, `disableStealth()` coming out - since `stopAssistant` sends that
second one at the end of every session.

**And a session that ends takes stealth with it.** `refreshWindowSurfaces()` drops it when the
running state leaves `Running`, which is the one place in main every start and end passes through.
The renderer's stop path already asked for that, but it is one of several ways a session ends, and
any of the others missing it leaves the window click-through, off the taskbar and
unfocusable, with no interview on screen to explain why.

### The mock interview turn

**Live suggestions are on by default** (`mockLiveHintsEnabled`), and the setting is asked outright
rather than only discoverable. It was turned off for a real reason - a column of model-written
answers beside the question while you are trying to think of your own is the one thing most likely
to stop you composing your own - but that reason argues for asking the question, not for answering
it silently. With the only control on the session bar, a candidate had to already know the
comparison existed to find it, mid-question, which is the worst moment to go looking; so most
people never met it at all. `MockHintsField` now renders the setting on the configuration page and
as its own step in the first-run wizard, and the session bar still turns it off for the run where
composing unaided is the point.

The pre-rename key `mockLiveSuggestionsEnabled` is read forward again, the way `professionalMode`
is: while the default was reversed it deliberately was not, because every stored `true` was the old
migration's write rather than a choice and reading those forward would have undone the reversal on
every machine it was for. The default now matches the old one, so a stored value is either that
same default or a real choice, and there is nothing left to protect against.

**There is no Repeat and no Skip.** Both were escape hatches from a question rather than ways of
answering one, and both cost the interview something the candidate could not see: a skip is
recorded as a skipped turn and scored as one, and a repeat gated the microphone for the length of a
second reading while the silence backstop kept counting against an answer that could not be given.
Skipping survives as the state machine's own fallback - it is what the silence backstop reaches for
when a question is met with nothing at all - with no IPC channel.

**A question that will not be spoken needs its own boundary.** A voiced question carries one: the
microphone is gated shut for the whole of the interviewer's speech, so the answer cannot begin
before the question ends. A language with no Flux voice has none - `installQuestion` goes straight
to `Listening` with the words on screen and the microphone already open - so everything said or
overheard while the candidate was *reading* went into the answer, and `MOCK_ANSWER_SILENCE_MS`
submitted it eight seconds later. `awaitingAnswerReady` makes the renderer's "I'm ready" gate hold
the transcript as well as the clock. It is deliberately not armed by `speechFailed`, which also
clears `hasAudio`: there the question has been read out at least in part, and someone answering the
moment the voice cuts out is answering. `test/mock-text-only-turn.test.mjs` pins it.

**An answer is every word on screen, not only the finished ones.** Done, End and the silence timer all take `spokenAnswer()`, partials included: a candidate who pressed Done as they stopped talking lost their last sentence. `answerDeadline` is when the timer will act, broadcast so the status line can count down to it - the last seconds of a pause, or of nothing being heard - because an answer sent while someone was thinking looked like a fault. While the connection or the microphone is lost (`setHearing`, reported by the status line) the words so far are kept as final and no deadline runs, so nothing is sent or skipped that nobody could hear; a lost microphone is re-acquired the way the live one is.

**End asks first**, the button and Ctrl+Shift+Q alike (which brings a minimized window back, or the question would hold the session open unseen), since it has no way back, with the answer timer stopped while the question is open, and says what will happen: scored, nothing to score, or a report that is still being written. It is never disabled by another call, that report included; a request that hangs is what it is the way out of.

**The conversation follows its end until the reader scrolls up**, and starts again at the end, on the jump button, or with the next question, spoken or written: a written one left below the view was an "I'm ready" with nothing to read.

The session bar carries the live bar's hint-only / full-sentence switch (and Ctrl+Shift+F7), so practice reads the way the real interview will.

**The question's voice is in hand before the question is on screen, and that is the only way the
two can start together.** The gap was an ordering, not an animation: `installQuestion` broadcast
`Speaking`, the renderer saw it, asked for chunk 0 over IPC, and *that* paid the round trip to
`/speak` - so the words went up and the voice followed a second or two later, every question.

Two things were tried against it from the wrong end and neither could work. The reveal in
[streaming-question.tsx](src/renderer/components/custom/panels/streaming-question.tsx) waited for
the first chunk to actually sound (the `playing` event) with a 2.5-second fallback, which on an
ordinary connection *was* the fallback: a blank question row, then the text on the timeout, then
the voice after it. Starting the reveal on the question instead removed the blank row and left the
gap exactly where it was. Waiting for a thing cannot make it simultaneous with the wait.

`primeFirstChunk` moves the round trip in front of the broadcast. The first sentence is
synthesized during `Generating`, where a spinner is already on screen for the question's own LLM
call, and the question is installed with its audio already fetched - so the reveal and the voice
begin within a frame or two of each other and the reveal's pacing (about twice speaking speed,
capped by a budget) keeps them alongside from there.

Four things that shape hold it up. The wait is capped at `MOCK_TTS_PRIME_MS`, and exceeding it is
not a failure: the question goes up, the renderer asks for chunk 0, and `synthesizeChunk` hands
back the *same in-flight promise* rather than starting a second synthesis - the old behaviour,
minus the double bill, reached only when holding the question back would be worse. The prime is
matched by the chunk's own text and language, never by index, because the index is the one thing
two different questions always share. A synthesis that *fails* is dropped rather than cached, so
the renderer's request goes out fresh and the turn gets one more chance before falling back to
text-only. And nothing is written or broadcast before the wait, so a session ended during it
leaves no half-installed question - the `seq` check after the await is what the previously
synchronous `installQuestion` never needed.

The whole audio-start notification - `onAudioStart`, the listener set, and `playBlob`'s
`onStarted`/`onplaying` pair - went with the reveal's wait, since revealing the question was the
only thing that ever subscribed. A question that will not be spoken still appears whole rather
than pacing itself out, because a reveal exists to keep words in step with a voice and there is
none. `test/mock-question-prime.test.mjs` pins the ordering, the single synthesis, the dropped
failure and the abandoned install.

**The exported report uses the live export's heading scheme**, not one of its own. Both are
rendered by `MOCK_DOCX_OPTIONS`, which centres H1 and H5 and ranges everything else left - a style
sheet written for the live report's shape. Picking levels by nesting depth instead put "Your
Answer", "Score" and "Stronger Answer" at H5, so three centred labels appeared over left-ranged
body text in every question.

### What an interview costs

**Pricing is a subscription.** 15 free minutes once on the Lite model, then a prepaid monthly
($25), quarterly ($60) or annual ($180) pass: unlimited interviews on the Max model, no auto-renewal. A
subscriber's sockets are not metered; everything below is about the free time. "Lite" and "Max" are the only names the UI gives the two models; the real model names never appear.

**`AppState.credits` is the free balance, and `AppState.subscribed` sits beside it.** The backend
sends the free balance as `free_credits` and keeps `credits` for clients that predate
subscriptions - for a subscriber that is the time left expressed in credits, so an old client does
not lock a paying user out. `balanceState` (`src/main/utils/balance.ts`) reads `free_credits` when
present and falls back to `credits` against an older backend; `test/balance.test.mjs` pins it.
Never show the legacy figure. Anything that reads the clock in render goes through `useNow`: the
React Compiler refuses `Date.now()` there.

**Every free interview, live or mock, is billed by the minute on its ASR socket, at the same rate,
and nothing else charges.** A mock used to be priced per question, follow-up and report, with
`billing=per_turn` on its requests and `metered=0` on its socket; both are gone. The mock socket is
open from Start until the session reaches Idle or Finished (`use-mock-interview.ts`), so metering it
already covers question generation, speaking, scoring and the report.

The mock socket still sends `channels=1`, and that is the one parameter a tidy-up must not drop:
the backend divides the per-minute price by the number of sockets a session holds, defaulting to
the live session's two, so without it a mock pays half. `test/mock-billing-contract.test.mjs`
pins it, and that nothing still declares per-turn billing - a backend that predates the switch
would honour such a declaration *and* run the clock.

**One start rule for both** (`lib/credit-gate.ts`): subscribed, or at least one minute of the free
time. The home cards, the live control panel and the mock setup form all use it and send the user
to the subscription page. The
backend refuses only at zero, because it cannot tell a new session from a reconnect inside one; this
side can, so the minimum lives here. An unknown balance (before the first ping) is let through
rather than greying both cards out at launch. The mock setup screen gives an estimate in minutes and,
on the free trial, says how far the free time goes, rather than disabling lengths.

**The backend ends a socket at zero with close code 4402** (`WS_CLOSE_INSUFFICIENT_CREDITS`), and
`AudioWsStream` must never reconnect on it - a reconnect is refused the same way, and the backoff
loop would retry it until the user stopped the session by hand. The code is checked in the bound
close handler *before* `active` (a socket refused during `start()` closes before the graph is
built, and `start()` throws `OutOfCreditsError`), before open, and in the retry loop. A 4402 lost on
the network arrives as a 1006, the reconnect is refused with 4402, and the session ends one round
trip later. Live reports it once per session (both channels close), and only once both channels have
started - a refusal during start is `start()` rejecting, not a stop. A report that lands while
`runningState` is still `Starting` is held until `Running`: `startAssistant` writes `Running` a few
seconds after the sockets are up, and a stop inside that window was overwritten by it. Out of stealth it ends through
`useEndLiveSession`, so the transcript can still be saved; in stealth it only stops, because
nobody asked for it and a save prompt and a jump to the dashboard do not belong on a screen share. The
subscription is in the control panel because its hooks run in stealth mode too. Mock ends through `endSession()`, keeping the
answer in progress, and ignores it once scoring has begun. Its socket opens before main is asked
to start, so a refusal that lands while the session still reads Idle is held and acted on once
main's start resolves. `test/out-of-credits.test.mjs` pins all
of it.

**An account runs one interview at a time.** Starting a new one closes the old one's sockets with 4409 (`WS_CLOSE_SESSION_REPLACED`). `AudioWsStream` treats it like 4402: it never reconnects, and the session ends through the same path, with its own toast and no subscribe action.

`useLowBalanceWarning` toasts once at five minutes and once at one, off the ping balance, and never
for a subscriber. A subscription within three days of its end shows "Ends in N days" in the title
bar instead of its end date, and `useSubscriptionExpiryWarning` (mounted in `MainFrame`) toasts
once at each of three, two and one days left, and once when a subscription this session saw active
lapses - never for one that lapsed before launch, and never across a sign-out. Sockets
also carry `kind=mock` and a per-session `client_session_id`, which the backend uses only to label
and group its ledger rows.

### Billing and the password live on the website

**The app shows the plan; the website's account area manages the account.** `/payment` is the current plan and the three pass cards, with prices from `GET /api/payment/subscription-plans`, and *Choose* / *Extend* opens the website's checkout for that pass. Payment history, payment status and the password change are on the website too: the app's own checkout, history and status tabs and its change-password form are gone, because two copies drifted and every checkout change was a client release (and, on macOS, a notarization). Signing in, the plan status, the low-balance and expiry warnings and the interview profile stay here, since they are what using the app needs.

Every link out goes through `webAccountService.open()` ([web-account.service.ts](src/main/services/web-account.service.ts)), over `account:open-web`. It asks the backend for a single-use handoff code that lives five minutes (the backend's `HANDOFF_CODE_TTL_SECONDS`) (`POST /api/auth/handoff`) and opens `WEBSITE_BASE_URL/<locale>/app-sign-in?next=<page>#code=<code>`: the code rides in the **fragment**, which no server log or Referer sees, and the website trades it for a session of the browser's own. The session token itself never goes into a URL. Without a code (a backend that predates the endpoint, a network blip) the page opens anyway and the website asks the user to sign in, then continues to the same place. The locale prefix follows `uiLanguage`, since the website's locales are the app's. `test/web-account.test.mjs` pins the fragment, the paths, the plan-id check and the fallback.

Opening the website is also a save-history guard (`'web-account'` in `useOpenWeb`, [use-open-web.ts](src/renderer/hooks/use-open-web.ts)): any page there can change the password, which ends this session on its next ping and drops an unsaved interview, so it asks first when there is something to save. The same hook allows one link out at a time for the whole window, since each one mints a code and a tab.

Nothing needs to watch for the purchase coming back: the health-check ping refreshes the balance every 5 seconds while signed in. A password changed on the website signs out every other session, this one included, so the app returns to sign-in on the next ping - the same as any other device.

### Window and Stealth Mode

The main window reference is passed to `window-control.service.ts` and `zoom.service.ts` after creation. Window bounds persist to Electron Store on `close` and are restored on next launch with minimum-size clamping (`MIN_WIDTH` / `MIN_HEIGHT` from [src/main/consts.ts](src/main/consts.ts)).

**840x600 is a size the app is actually used at, so screens are laid out to fit it**, less the
36px titlebar and, on the routes that show it, the 52px navigation rail. The home screen once
opened on a scrollbar at that size, with the sign-out row below the fold. It now carries only the
choice it exists for - the two launch cards side by side and the plan as a status chip - because
Account, Configuration, Documentation, Subscription and signing out moved to the rail. Containers
that centre content use `min-h-full` inside an `overflow-auto` scroller, so a large zoom factor
scrolls rather than clipping.

**Dialogs never cover the titlebar.** They are portalled into the area under it (`MainFrame`'s
`bodyRef`, the `MainContainerContext` value), so the window can be moved, minimized and closed with
one open. The window buttons carry `pointer-events-auto`, because a modal Radix dialog turns
pointer events off on the whole page, and `DialogContent` does not treat a press on `#titlebar` as
a click outside, which would dismiss the dialog, and cancel a start, to minimize the window. The
rest of the titlebar (search, menu) stays inert while a dialog is open. `test/dialog-titlebar.test.mjs`
pins all three.

**The navigation rail** ([app-rail.tsx](src/renderer/components/custom/app-rail.tsx)) is drawn
only for a signed-in user on `RAIL_ROUTES` (`use-app-rail.ts`): never on auth, onboarding or the
two interview routes, and never in stealth. It is disabled while `useInterviewLock().locked`, like
the titlebar menu and the command palette. Where it shows, the titlebar menu and `PageHeader`'s
Back step aside, since the rail carries both. `MainFrame` keys the route container on the path for
rail routes and on one shared key otherwise - never on rail visibility, which flips on the same
route as sign-in resolves and would remount the page.

**Theme is Dark / Light / System, dark by default** (`use-theme-store.ts`). The stored preference
is applied to `<html>` at module load, before React's first paint, so a light-mode user does not
get a dark frame from the `class="dark"` that `index.html` ships with.

The app keeps itself off the surfaces a screen share exposes, but only where it has to. There is never a desktop shortcut (the NSIS installer creates none, and `build/installer.nsh` deletes one left by an older install). The taskbar button and the macOS Dock icon are driven by `applySurfaceVisibility()` in [src/main/services/window-control.service.ts](src/main/services/window-control.service.ts) - `setSkipTaskbar(hidden)` plus, on macOS, `app.setActivationPolicy('accessory')` + `app.dock.hide()` going in and `'regular'` + `app.dock.show()` coming out. There is deliberately no `LSUIElement` in the packaged Info.plist: it would pin the app to accessory from launch and there would be no Dock icon to give back.

`hidden` comes from `shouldHideSurfaces()`, which is `_stealth || (_hideTaskbarWhileRunning && isAssistantRunning())`. `hideTaskbarWhileRunning` is an opt-in config setting, off by default: with it off a running assistant leaves the icon, z-order and minimize alone. **The two inputs are independent, not nested.** With the setting on, leaving stealth mid-session must *not* hand the taskbar button back. While hidden the window is also re-raised with `moveTop()` every `RAISE_INTERVAL_MS`, and `canMinimize()` (false in stealth and whenever the setting is on) drives `setMinimizable`, the `window:minimize` handler and the titlebar's minimize button. The macOS traffic lights are the deliberate exception - they follow `_stealth` alone, because a merely running window is still focusable and interactive and needs its close and minimise buttons. `test/running-surface.test.mjs` pins all of it.

Two consequences. A window minimized *in stealth mode* has no button to click, so it can only be brought back by relaunching the app - the single instance lock routes to `restoreWindow()`. And `window-all-closed` quits on every platform including macOS, because a windowless process in stealth mode would otherwise sit there holding the global hotkeys unreachable. `test/stealth-surface.test.mjs` pins all of it.

Always-on-top follows the same `shouldHideSurfaces()` predicate and is owned by `applySurfaceVisibility()`, not by the stealth toggles - that is what keeps the pin when stealth is switched off mid-session. The level is `'screen-saver'`: levels from `'floating'` to `'status'` put the window *below* the Dock and taskbar, so only `'pop-up-menu'` and above are actually on top. `setVisibleOnAllWorkspaces(pinned, { visibleOnFullScreen: pinned })` goes with it, because on macOS an always-on-top window still vanishes when the user switches to a fullscreen Space - which is how most people run a video call. Within `applySurfaceVisibility()` the z-order call must come **before** `setSkipTaskbar`, since changing it re-registers the window with the shell.

Hiding the taskbar button is *registration* state (`ITaskbarList::DeleteTab` on Windows), not a window style, so it does not survive `setFocusable` or z-order changes - the button reappears after a stealth toggle. `applySurfaceVisibility()` re-asserts the right state, is wired to the window's `show`/`restore`/`maximize`/`unmaximize` events, and must be called after anything that reshapes or re-shows the window - and after `_stealth` is updated, since it reads it. `test/stealth-toggle.test.mjs` pins that.

The Dock half has a failure mode of its own: **macOS drops a Dock call made within one second of the previous one**, silently. Toggling stealth twice quickly would otherwise leave the icon on screen for the rest of the session. `applyDockVisibility()` therefore skips no-op calls (so window events do not spend the one-second budget), and when a call does land inside the window it schedules a re-assert `DOCK_RATE_LIMIT_MS` later that re-reads `_stealth`. The activation policy carries no such limit and is applied immediately, so the icon still goes away at once in the swallowed case. `test/stealth-dock.test.mjs` pins this; it loads a second copy of the service through `loadMainAs('darwin', ...)`, since these branches are dead code on the Linux runner CI uses.

Whether the *shell* actually acts on `setSkipTaskbar` is not something a unit test can reach, and it fails without an error. `test/manual/taskbar-probe.mjs` drives the real service in a real Electron process and reads the taskbar back through UI Automation - Windows only, run by hand (`pnpm exec electron test/manual/taskbar-probe.mjs`), deliberately not in `test/run.mjs`.

Stealth mode does **not** decide screen capture. The main process emits `stealth-changed`; the preload script toggles a `stealth` CSS class on `document.body`, and stealth means taskbar/Dock hiding, the on-top pin and click-through - nothing about capture. Whether other apps can capture the window is the `allowScreenCapture` setting alone (Configuration, off by default; the switch is worded "Hide window from screen capture" and is on when the key is off, so it reads the same way as "Hide taskbar icon" beside it), applied through `setContentProtection` by `applyContentProtection()` inside `applySurfaceVisibility()`, so the setting applies live and skips no-op calls like the z-order does. Stealth used to force protection on, which implied a promise the OS does not keep: on macOS `setContentProtection` sets `NSWindowSharingNone`, and apps built on ScreenCaptureKit (newer recorders, several meeting apps) capture the window anyway, by design. The old `--disable-content-protection` launch flag is gone with it.

The app is honest about it instead. `useScreenCaptureStatus()` reports `capturable` (setting on), `protected` (setting off on Windows) or `limited` (setting off anywhere else - macOS for the ScreenCaptureKit reason, Linux because Electron has no protection there at all). Anything but `protected` is said on the live start's first dialog, the context reminder, as a notice with *Hide window* (turns the setting off, and the notice confirms it) - it was a dialog of its own, which made the start one pop-up longer on every Mac. The taskbar or Dock icon is the other thing a shared screen shows, so it is a second row of the same notice, shown whenever either can be seen, with *Hide icon*: that turns on `hideTaskbarWhileRunning`, which also pins the window on top and stops it minimizing, so the row says so before it is pressed. Either button moves focus to the continue button, since it goes with the row it hid. On the control bar the same badge carries the icon too, coloured by the worse of the two, because the bar has no room for a second at 840px; the stealth panel leaves the icon out, since stealth always hides it. During the session `ScreenCaptureBadge` sits on the control bar and in the stealth `StatusPanel` and shows all three states - red, amber, and a green "Invisible to capture" - so protection can be confirmed at a glance rather than inferred from a missing warning. Green is only ever shown where the OS honours the protection, which is why macOS reads as amber. `test/screen-capture-notice.test.mjs` pins the ordering and both badges.

The app's own action-suggestion screenshot still goes through `withContentProtection()`, which protects the window for the capture and waits `CAPTURE_PROTECTION_SETTLE_MS` when it had to switch: the setting is about other apps seeing the window, and that screenshot exists to show the model what is behind it - with the window in it, it can cover the question and feed the model its own earlier answers. `test/content-protection.test.mjs` pins that stealth leaves protection alone and that the own capture still protects.

**Window opacity has two settings and one rule.** `targetOpacity()` in the window service is the stealth level in stealth, `liveOpacity` while a live interview is `Running`, and opaque otherwise - the home screen, the settings and a mock interview are read, not overlaid on a call. `applyOpacity()` runs inside `applySurfaceVisibility()`, so every path that moves stealth or the running state moves the opacity with it. It used to be set only on entering and leaving stealth, which had no notion of a session; a second setter beside the first would bring that back. The call is skipped when unchanged and runs before `setSkipTaskbar`, since on Windows dropping below 1 or returning to it toggles the layered style, which re-registers the taskbar button. Linux has no window opacity in Electron.

`liveOpacity` is a runtime setting (default 0.8), set from the control bar's popover and the configuration page through `useLiveOpacity`, and resolved on read onto the level of `LIVE_OPACITY_LEVELS` at or below it (`resolveLiveOpacity`, so the old 95% default reads as 80%) - 20% per click from 20% to fully opaque: it goes straight to `setOpacity`, where a stored 0 is a window that cannot be seen to be fixed, and snapping is also what carries an older build's finer-grid value onto the levels. `stealthOpacity` lives under `window.*` (default 0.8, the top level: stealth is laid over the call, which has to show through), is cycled by the stealth hotkey down `STEALTH_OPACITY_LEVELS` (80, 60, 40, 20%) and back to the top, from the remembered value rather than the window's, rounded down onto the levels on read the same way (`opacityLevelAtOrBelow`: a value from an older build comes back more see-through, never less), and reads the pre-rename `window.opacityLevel` forward once. `test/live-opacity.test.mjs` pins all of it.

Background throttling is disabled globally (via `app.commandLine` switches and `backgroundThrottling: false` in `webPreferences`) so audio keeps running when the window is occluded.

### Log file

[logging.ts](src/main/logging.ts) writes `main.log` with electron-log: main's console, uncaught errors in main without a dialog, and crashes and hangs (including a renderer that dies). It is the first import in `index.ts`, so every module logs into it from its first line. The folder is pinned to the platform's usual place (`%APPDATA%\Power Interview AI\logs`, `~/Library/Logs/Power Interview AI`, `~/.config/Power Interview AI/logs`) rather than left to `app.getPath('logs')`, which follows the app's name and that is set only after the imports have run. 5 MB a file, four archives, written from a queue rather than synchronously so main never waits on the disk. Configuration's Help section opens the folder over `log:open-folder`, which takes no path from the renderer.

**The renderer's console is not in the file**, deliberately. Forwarding it (`console-message` on every web contents) put main to work on every line, and an interview whose socket backs up logs one per audio frame; on the Intel Mac CI runner the call audio then reached the app silent and the question was read as the candidate's. What the renderer needs in the file has to come over IPC as a line main writes, and sparingly.

**What was said is never logged**, and nothing enforces that but the call sites: no transcript, suggestion, profile or context text goes to `console`. Every line does pass through `redactValue` ([log-redact.ts](src/main/utils/log-redact.ts)), which removes JWTs, bearer tokens, any field named like a secret, provider keys and URL credentials, and cuts an email to its first letter and domain. That is a backstop, not permission. `test/log-redact.test.mjs` pins the redaction and the wiring.

### Backend and Constants

Backend URL: `http://localhost` (port 80) in dev, `BACKEND_URL` (`api.` on the domain) in prod - switched by `EnvUtil.isDev()` in [src/main/consts.ts](src/main/consts.ts). [src/main/domain.ts](src/main/domain.ts) is the only place code names the domain: the backend, website, docs and support addresses are built from its `APP_DOMAIN`, and it imports nothing so the renderer can import it too. All feature constants (zoom steps, suggestion gaps, transcript merge window) live in `consts.ts` too.

[src/main/api/client.ts](src/main/api/client.ts) reads `sessionToken` from the config store before every request and sets it as the Bearer token. Streaming responses return a raw `ReadableStream<Uint8Array>`.

## Project Spec

See [SPEC.md](SPEC.md) for full feature details, tech stack table, and platform support.

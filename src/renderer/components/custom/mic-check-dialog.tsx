import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Circle,
  ExternalLink,
  Languages,
  Loader,
  Mic,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { LanguageField } from '@/components/custom/settings/language-field';
import { MicLevelMeter } from '@/components/custom/settings/mic-level-meter';
import { type StartStepPosition, StartSteps } from '@/components/custom/start-steps';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { defaultMicrophoneName, useAudioInputDevices } from '@/hooks/use-audio-devices';
import { useAudioInputDevice } from '@/hooks/use-audio-input-device';
import { useConfigStore } from '@/hooks/use-config-store';
import { type MicCheckKind, useMicCheck } from '@/hooks/use-mic-check';
import { useT, useUiLanguageCode } from '@/i18n';
import { nextMicCheckKey } from '@/lib/audio-devices';
import { isMac, isWindows } from '@/lib/consts';
import { languageNameIn } from '@/lib/language-name';
import { heardWords, matchedParts } from '@/lib/mic-check-match';
import { systemWideCancellerUsable } from '@/lib/system-audio';
import { cn, getElectron } from '@/lib/utils';
import { getLanguageOption } from '@/types/language';

/** How long the success panel stays up before the interview starts by itself: long enough to read. */
const PASSED_PAUSE_MS = 1600;
/**
 * The same, when what passed was not the sentence. The panel is some thirty words and a decision,
 * which most people take six to eight seconds over, and running out mid-read starts an interview
 * that may be in the wrong language; short enough still that someone who simply said their own
 * "hi, testing" in the right language is not held up by a button they do not need.
 */
const DOUBT_PAUSE_MS = 8000;

type CheckState = 'pending' | 'done' | 'warn';

interface MicCheckDialogProps {
  open: boolean;
  kind: MicCheckKind;
  /** Voice was heard, or the check was skipped: start the interview. Called once per opening. */
  onPassed: () => void;
  /** Backed out of, by Cancel, Esc or the overlay. */
  onCancel: () => void;
  steps?: StartStepPosition;
}

/**
 * The microphone gate in front of every live and mock interview (#185).
 *
 * A microphone that hears nothing used to be found out only in the report: a whole interview with
 * the interviewer's words and none of the candidate's, because the app had stored a silent input
 * while the call used the headset. So the interview starts only once speech-to-text has returned
 * the candidate's own words, from the microphone and in the language the interview will use. Both
 * can be changed here, and either change starts the check again.
 *
 * The sentence comes first, because reading it is the whole task; the microphone and language sit
 * under it as one summary line, and open into pickers once the check is in trouble or on Change.
 * Two lines under the sentence say what is being checked, a working microphone and the right
 * language, and tick off as each is shown.
 *
 * Read aloud, the sentence takes two or three seconds, and the check passes on the first matching
 * text, so on a working microphone it is over about as soon as the candidate stops reading. Until
 * the socket is open nothing said is heard, so the sentence is dimmed and the prompt says to wait.
 *
 * A pass on plenty of speech that was not the sentence is held rather than started: the microphone
 * works, but the words may be coming through in another language, and the candidate is asked.
 *
 * It can be skipped, but only once it is in trouble: a hard gate turned away candidates whose
 * microphone worked but whose words the check would not take, and a skip offered from the first
 * second was taken before the check had been tried. So *Start without check* appears with the
 * first hint, when the check stops, or after `MIC_CHECK_SKIP_MS` of words that do not pass, and
 * then stays. Skipping with nothing heard turns the footer into a warning with *Start anyway*;
 * with words heard, or when the check could not run at all, it goes straight on. A skip never
 * stores the device: only one that was heard is worth keeping.
 */
export default function MicCheckDialog({
  open,
  kind,
  onPassed,
  onCancel,
  steps,
}: MicCheckDialogProps) {
  const t = useT();
  const { config } = useConfigStore();
  const { devices, ready, refresh } = useAudioInputDevices();
  const { deviceName: storedDevice, switching, setDevice } = useAudioInputDevice();

  // The stored device while it is connected, the system default otherwise, which is also what the
  // interview resolves a missing device to.
  const deviceName = devices.some((d) => d.name === storedDevice)
    ? storedDevice
    : (defaultMicrophoneName(devices) ?? '');

  // What restarts the check: see `nextMicCheckKey`. Set while rendering, so an old key is never
  // committed for a new name.
  const current = devices.find((d) => d.name === deviceName);
  const [keyed, setKeyed] = useState(() => ({
    name: deviceName,
    ...nextMicCheckKey({ key: '', labelled: false }, deviceName, current),
  }));
  let deviceKey = keyed.key;
  if (keyed.name !== deviceName) {
    const next = nextMicCheckKey(keyed, deviceName, current);
    deviceKey = next.key;
    setKeyed({ name: deviceName, ...next });
  }

  // Also counted as kept when the tested name is made up: storing "Input Device 1" would read as a
  // missing microphone once the real labels appear, and the interview opens the default anyway.
  const keepStored =
    devices.some((d) => d.name === config?.audioInputDeviceName) ||
    !devices.some((d) => d.name === deviceName && d.labelled);

  const languageOption = getLanguageOption(config?.language);
  const language = languageOption.code;
  // The chip shows the endonym, a name the speaker recognises; sentences use the reader's own
  // word for the language, which is the one that takes the sentence's case and gender.
  const uiLanguage = useUiLanguageCode();
  const languageName = languageNameIn(language, uiLanguage, languageOption.nativeName);

  const check = useMicCheck({
    open: open && ready,
    kind,
    deviceName,
    deviceKey,
    language,
    systemAudio: systemWideCancellerUsable(config?.systemAudioHeard),
  });
  const {
    phase,
    stream,
    heard,
    error,
    sentence,
    parts,
    soundSeen,
    hintDue,
    mismatchShown,
    wordsMatch,
    languageDoubt,
    unverifiable,
    skipOffered,
    retry,
  } = check;

  // The check's own microphone is the permission the labels were waiting for.
  const unlabelled = devices.some((d) => !d.labelled);
  useEffect(() => {
    if (stream && unlabelled) refresh();
  }, [stream, unlabelled, refresh]);

  const heardList = heardWords(heard, language);
  const matched = parts ? matchedParts(parts, heardList) : new Set<number>();
  // What was heard is shown only when it is not already lit up in the sentence: read correctly,
  // the same words twice is noise, and words the sentence does not have are the useful clue. Not
  // while the candidate is still reading, though: an "uh" is not in the sentence, and a box that
  // came and went under it with every filler pulled the eye off the line being read.
  const sentenceWords = new Set(parts?.flatMap((part) => (part.word ? [part.word] : [])) ?? []);
  const offScript = heardList.some((word) => !sentenceWords.has(word));

  // Once per opening, whether the pause runs out or Start is pressed first. Read through a ref
  // so a parent re-rendering with a new callback does not restart the pause.
  const proceeded = useRef(false);
  const latest = useRef({ onPassed, deviceName, keepStored, setDevice });
  useLayoutEffect(() => {
    latest.current = { onPassed, deviceName, keepStored, setDevice };
  });
  useEffect(() => {
    if (open) proceeded.current = false;
  }, [open]);

  // Nothing stored, or a device that is not connected: the one that was heard is stored, so the
  // interview opens it. Only on a pass - stored on opening, a Cancel left the user's own choice
  // replaced by whatever was plugged in at the time. A failed write still goes on: the interview
  // resolves a missing device to the same system default.
  const proceed = () => {
    if (proceeded.current) return;
    proceeded.current = true;
    const {
      onPassed: next,
      deviceName: heardOn,
      keepStored: kept,
      setDevice: store,
    } = latest.current;
    if (kept || !heardOn) {
      next();
      return;
    }
    void store(heardOn)
      .catch(() => {})
      .then(next);
  };

  // A pass in doubt about the language waits longer, for the candidate to read what was heard.
  useEffect(() => {
    if (!open || phase !== 'passed') return;
    const id = window.setTimeout(proceed, languageDoubt ? DOUBT_PAUSE_MS : PASSED_PAUSE_MS);
    return () => window.clearTimeout(id);
  }, [open, phase, languageDoubt]);

  const [skipWarned, setSkipWarned] = useState(false);
  // Nothing is known when the check could not run, so there is nothing to warn about either.
  const warnOnSkip = heard === '' && !unverifiable;
  // The warning is about the silence it was raised on. Once words arrive, or the check passes, it
  // is dropped rather than hidden: kept, it came back by itself when a later attempt started from
  // nothing heard, putting Back and Start anyway where Cancel and Try again were.
  if (skipWarned && (!warnOnSkip || phase === 'passed')) setSkipWarned(false);

  const skip = () => {
    if (proceeded.current) return;
    if (warnOnSkip && !skipWarned) {
      setSkipWarned(true);
      return;
    }
    proceeded.current = true;
    setSkipWarned(false);
    latest.current.onPassed();
  };

  const cancel = () => {
    if (proceeded.current) return;
    setSkipWarned(false);
    onCancel();
  };

  const passed = phase === 'passed';
  const stopped = phase === 'timedOut' || phase === 'failed';
  const noDevices = ready && devices.length === 0;
  const confirming = skipWarned && warnOnSkip && !passed;
  // Silence, not sound without words: those are distance or language, which the hint covers. A
  // microphone that would not open is silence too; a check that could not run says nothing.
  const showFixes =
    !passed &&
    !soundSeen &&
    !unverifiable &&
    (hintDue || phase === 'timedOut' || phase === 'failed');

  // The pickers open by themselves once the check is in trouble, and then stay open for the
  // opening, so nothing folds away from under a candidate reaching for it. The fix steps open by
  // themselves only once the check has stopped; while it still listens, the hint says enough.
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [fixesOpen, setFixesOpen] = useState<boolean | null>(null);
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setSettingsOpen(false);
      setFixesOpen(null);
      setSkipWarned(false);
    }
  }
  // Not for a check that could not run: the server is the problem, and the pickers are not its fix.
  if (
    open &&
    !settingsOpen &&
    (hintDue || mismatchShown || (stopped && !unverifiable) || noDevices)
  ) {
    setSettingsOpen(true);
  }

  // From the doubtful pass: the check starts again and the language list opens, once the form is
  // no longer inert. Opened rather than focused: changing it is what was just asked for.
  const contentRef = useRef<HTMLDivElement>(null);
  const sentenceRef = useRef<HTMLDivElement>(null);
  const passedRef = useRef<HTMLDivElement>(null);
  // The form goes inert on a pass, which drops focus to the page: it goes to the success panel,
  // or to its Start button when there is one.
  useEffect(() => {
    if (passed && !languageDoubt) passedRef.current?.focus();
  }, [passed, languageDoubt]);
  const focusLanguage = useRef(false);
  const changeLanguage = () => {
    focusLanguage.current = true;
    setSettingsOpen(true);
    retry();
  };
  useEffect(() => {
    if (passed || !focusLanguage.current) return;
    focusLanguage.current = false;
    contentRef.current
      ?.querySelector<HTMLElement>('[aria-labelledby="language-field-label"]')
      ?.click();
  }, [passed]);

  // Ticked on words, never on sound: noise in the room moves the level of any microphone, and a
  // wrong one in the same room was ticked "picks up your voice" before a word had been said. Sound
  // without words is left to the language line and the hint; no sound at all is the warning.
  const micState: CheckState =
    passed || heard !== ''
      ? 'done'
      : noDevices || (!soundSeen && (hintDue || (stopped && !unverifiable)))
        ? 'warn'
        : 'pending';
  // Warned only on evidence about the language: words that are not the sentence, or a pass on
  // them. Silence is not evidence, and a room always has some noise, so "sound but no words" left
  // nearly everyone who had not started reading yet with a language warning.
  const languageState: CheckState = passed
    ? languageDoubt
      ? 'warn'
      : 'done'
    : wordsMatch
      ? 'done'
      : mismatchShown
        ? 'warn'
        : 'pending';

  // Opened by the check stopping, the steps land below the fold at 840x600: brought into view.
  const fixesRef = useRef<HTMLDivElement>(null);
  const fixesAutoOpen = showFixes && stopped && fixesOpen === null;
  useEffect(() => {
    if (fixesAutoOpen) fixesRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [fixesAutoOpen]);

  const hint = hintDue
    ? soundSeen
      ? t.micCheck.noWords
      : t.micCheck.noSound
    : mismatchShown
      ? t.micCheck.wordsDontMatch(languageName)
      : null;

  // Waiting only until the microphone is open: from then on what is said is held while the socket
  // connects (`preroll`), so the candidate can read at once. With no microphone at all nothing is
  // getting ready, and the box below says so.
  const waitingForMic = phase === 'connecting' && !stream && !noDevices;
  const prompt = waitingForMic
    ? {
        icon: <Loader className="size-3.5 animate-spin" aria-hidden="true" />,
        text: t.micCheck.getReady,
        tone: 'text-muted-foreground',
      }
    : phase === 'listening' || (phase === 'connecting' && stream)
      ? {
          icon: <Mic className="size-3.5 animate-pulse" aria-hidden="true" />,
          text: sentence ? t.micCheck.readNow : t.micCheck.sayAnything(languageName),
          tone: 'text-primary',
        }
      : {
          icon: null,
          text: sentence ? t.micCheck.readAloud : t.micCheck.sayAnything(languageName),
          tone: 'text-muted-foreground',
        };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && cancel()}>
      {/* Focus goes to the sentence: a focus ring on the first control reads as something to
          change before anything has been tried, and the sentence is what to do first. */}
      <DialogContent
        className="max-h-[calc(100%-2rem)] max-w-lg outline-none"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          sentenceRef.current?.focus();
        }}
      >
        <DialogHeader>
          {steps && <StartSteps {...steps} />}
          <DialogTitle>{t.micCheck.title}</DialogTitle>
          <DialogDescription>
            {sentence ? t.micCheck.description : t.micCheck.descriptionAnySentence}
          </DialogDescription>
        </DialogHeader>

        {/* Tall enough for the doubtful pass, whose question and buttons covered more than the form
            with its pickers folded, and were clipped. */}
        <div
          ref={contentRef}
          className={cn(
            'relative -mx-6 flex min-h-0 flex-1 flex-col',
            passed && languageDoubt && 'min-h-80'
          )}
        >
          <div
            className="min-h-0 flex-1 space-y-3 overflow-y-auto px-6 py-1"
            inert={passed}
            aria-hidden={passed || undefined}
          >
            <div
              ref={sentenceRef}
              tabIndex={-1}
              data-mic-check-sentence
              className="space-y-3 rounded-xl border bg-muted/40 p-4 outline-none"
            >
              <p
                role="status"
                className={cn('flex items-center gap-1.5 text-xs font-medium', prompt.tone)}
              >
                {prompt.icon}
                <span>{prompt.text}</span>
              </p>
              {parts && (
                <p
                  dir="auto"
                  lang={language}
                  className={cn(
                    'text-lg leading-relaxed font-medium transition-opacity duration-300',
                    waitingForMic && 'opacity-40'
                  )}
                >
                  {parts.map((part, index) => {
                    const lit = part.word !== null && matched.has(index);
                    return (
                      // Underlined as well as coloured, so a heard word does not rely on colour.
                      <span
                        key={index}
                        data-lit={lit || undefined}
                        className={cn(
                          'transition-colors duration-200',
                          lit &&
                            'text-primary underline decoration-primary/50 decoration-2 underline-offset-4'
                        )}
                      >
                        {part.text}
                      </span>
                    );
                  })}
                </p>
              )}
              {/* Kept for its height but hidden once passed: the microphone is let go then. Its
                  own "Hearing you" is left out, since the prompt and the checklist say it. */}
              <div className={cn(passed && 'invisible')} aria-hidden={passed || undefined}>
                <MicLevelMeter stream={stream} showHint={false} />
              </div>
            </div>

            <CheckList mic={micState} language={languageState} languageName={languageName} />

            <Feedback
              phase={noDevices ? 'failed' : phase}
              silent={!soundSeen && !unverifiable}
              heard={heard}
              showHeard={
                heard !== '' &&
                !passed &&
                (parts === null || (offScript && (hintDue || mismatchShown || stopped)))
              }
              language={language}
              hint={hint}
              error={noDevices ? t.microphoneField.noDevices : error}
            />

            {settingsOpen ? (
              // Side by side, the microphone given the larger share for its long names: stacked,
              // the language picker fell below the fold at 840x600, the moment it was needed.
              <div className="grid grid-cols-[3fr_2fr] gap-3" data-mic-check-settings>
                <div className="min-w-0 space-y-2">
                  <Label id="mic-check-microphone-label">{t.micCheck.microphone}</Label>
                  {noDevices ? (
                    <p className="flex items-start gap-1.5 text-xs text-destructive">
                      <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{t.microphoneField.noDevices}</span>
                    </p>
                  ) : (
                    <Select
                      value={deviceName}
                      disabled={switching || !ready || passed}
                      onValueChange={(name) => void setDevice(name)}
                    >
                      <SelectTrigger
                        aria-labelledby="mic-check-microphone-label"
                        className="w-full"
                      >
                        <SelectValue
                          placeholder={
                            ready
                              ? t.microphoneField.selectPlaceholder
                              : t.microphoneField.lookingPlaceholder
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {devices.map((device) => (
                          // A made-up name ("Input Device 2") cannot be opened or stored: it
                          // matches no device. Its real label arrives once the check opens the
                          // microphone.
                          <SelectItem
                            key={device.name}
                            value={device.name}
                            disabled={!device.labelled}
                          >
                            <span className="truncate">{device.name}</span>
                            {device.isSystemDefault && (
                              <span className="shrink-0 text-xs text-muted-foreground">
                                {t.micCheck.systemDefault}
                              </span>
                            )}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                {/* No voice notice even for a mock: the interviewer's voice is chosen in the mock
                    setup, and has nothing to do with whether the microphone is heard. */}
                <div className="min-w-0">
                  <LanguageField description={null} disabled={passed} />
                </div>
              </div>
            ) : (
              <div
                data-mic-check-settings-summary
                className="flex items-center gap-3 rounded-xl border px-3 py-1.5 text-sm"
              >
                <span className="flex min-w-0 flex-1 items-center gap-1.5">
                  <Mic className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span className="sr-only">{t.micCheck.microphone}: </span>
                  <span className="truncate" title={deviceName}>
                    {deviceName ||
                      (ready
                        ? t.microphoneField.selectPlaceholder
                        : t.microphoneField.lookingPlaceholder)}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
                  <Languages className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="sr-only">{t.languageField.label}: </span>
                  <span dir="auto">{languageOption.nativeName}</span>
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="shrink-0"
                  disabled={passed}
                  onClick={() => setSettingsOpen(true)}
                >
                  {t.micCheck.change}
                </Button>
              </div>
            )}

            {showFixes && (
              <div ref={fixesRef}>
                <HowToFix
                  open={fixesOpen ?? stopped}
                  onToggle={() => setFixesOpen(!(fixesOpen ?? stopped))}
                />
              </div>
            )}
          </div>

          {/* The pass is its own moment, not a line in the status box: it covers the form in place,
            so the dialog keeps its size, and says which microphone was heard. */}
          {passed && (
            <div
              ref={passedRef}
              tabIndex={-1}
              role="status"
              data-mic-check-passed
              data-language-doubt={languageDoubt || undefined}
              className="absolute inset-0 flex animate-in flex-col items-center justify-center-safe gap-3 overflow-y-auto bg-popover px-6 text-center outline-none duration-300 fade-in-0 zoom-in-95"
            >
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="size-7" aria-hidden="true" />
              </span>
              <p className="text-lg font-semibold">{t.micCheck.passed}</p>
              <CheckList
                mic="done"
                language={languageDoubt ? 'warn' : 'done'}
                languageName={languageName}
                deviceName={deviceName}
              />
              {languageDoubt ? (
                <div className="w-full max-w-sm space-y-3">
                  <div className="flex items-start gap-2 text-left text-sm">
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 space-y-1">
                      <p className="text-amber-800 dark:text-amber-300">
                        {t.micCheck.passedDoubt(languageName)}
                      </p>
                      {/* What was heard decides it: the candidate's own words read right, or
                          speech-to-text in the wrong language made nonsense of them. */}
                      <p className="line-clamp-2 break-words">
                        <span className="text-muted-foreground">{t.micCheck.heardLabel} </span>
                        <span dir="auto" lang={language} data-heard>
                          {heard}
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button variant="outline" onClick={changeLanguage}>
                      <Languages aria-hidden="true" />
                      {t.micCheck.changeLanguage}
                    </Button>
                    <Button autoFocus onClick={proceed}>
                      {t.micCheck.startInterview}
                    </Button>
                  </div>
                  <div className="flex justify-center">
                    <PassedProgress duration={DOUBT_PAUSE_MS} />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <PassedProgress duration={PASSED_PAUSE_MS} />
                  <p className="text-sm text-muted-foreground">{t.micCheck.starting}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* The warning takes the footer's place rather than a line in the scrolling area, which at
            the minimum window size was below the fold while the button beside it changed. */}
        {confirming ? (
          <div
            role="alert"
            data-mic-check-skip-warning
            className="space-y-3 rounded-xl border border-amber-500/50 bg-amber-500/10 p-3"
          >
            <p className="flex items-start gap-2 text-sm text-amber-800 dark:text-amber-300">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{soundSeen ? t.micCheck.skipWarningNoWords : t.micCheck.skipWarning}</span>
            </p>
            <div className="flex justify-end gap-2">
              {/* Focus moves here: the button that was pressed has just gone. */}
              <Button variant="ghost" autoFocus onClick={() => setSkipWarned(false)}>
                {t.common.back}
              </Button>
              <Button variant="outline" onClick={skip}>
                {t.micCheck.startAnyway}
              </Button>
            </div>
          </div>
        ) : (
          <DialogFooter>
            <Button variant="ghost" onClick={cancel}>
              {t.common.cancel}
            </Button>
            {(skipOffered || noDevices) && !passed && (
              <Button variant="outline" onClick={skip}>
                {t.micCheck.skip}
              </Button>
            )}
            {/* No Continue on a pass: the check goes on by itself once it hears the candidate.
                Focused when it appears, so trying again after a fix is one key. */}
            {stopped && (
              <Button autoFocus onClick={retry} disabled={!deviceName}>
                <RotateCcw aria-hidden="true" />
                {t.micCheck.tryAgain}
              </Button>
            )}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** What the check proves, ticked off as each is shown: a working microphone, the right language. */
function CheckList({
  mic,
  language,
  languageName,
  deviceName,
}: {
  mic: CheckState;
  language: CheckState;
  languageName: string;
  /** Under the microphone line, on the pass, so the candidate sees which one was heard. */
  deviceName?: string;
}) {
  const t = useT();
  return (
    <ul data-mic-check-list className="space-y-1 text-left text-sm">
      <CheckItem state={mic} text={t.micCheck.checkMic} detail={deviceName} />
      <CheckItem state={language} text={t.micCheck.checkLanguage(languageName)} />
    </ul>
  );
}

function CheckItem({ state, text, detail }: { state: CheckState; text: string; detail?: string }) {
  return (
    <li data-state={state} className="flex items-start gap-2">
      <span className="mt-0.5 shrink-0">
        {state === 'done' ? (
          <CheckCircle2
            className="size-4 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
        ) : state === 'warn' ? (
          <AlertTriangle className="size-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
        ) : (
          <Circle className="size-4 text-muted-foreground/60" aria-hidden="true" />
        )}
      </span>
      <span className="min-w-0">
        <span className={cn(state === 'pending' && 'text-muted-foreground')}>{text}</span>
        {detail && (
          <span className="block truncate text-xs text-muted-foreground" title={detail}>
            {detail}
          </span>
        )}
      </span>
    </li>
  );
}

/** Fills over the pause before the interview starts, so starting by itself reads as intended. */
function PassedProgress({ duration }: { duration: number }) {
  const [filled, setFilled] = useState(false);
  useEffect(() => {
    // Two frames: the empty bar has to be painted once for the width to transition from it.
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setFilled(true));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, []);
  return (
    <div className="h-1 w-40 overflow-hidden rounded-full bg-muted" aria-hidden="true">
      <div
        className="h-full rounded-full bg-emerald-500 transition-[width] ease-linear motion-reduce:transition-none"
        style={{ width: filled ? '100%' : '0%', transitionDuration: `${duration}ms` }}
      />
    </div>
  );
}

/** What to try when no sound reaches the app at all, for this platform only. */
function HowToFix({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  const t = useT();
  const fix = t.micCheck.fix;
  const system = isWindows ? fix.systemWindows : isMac ? fix.systemMac : fix.systemOther;
  const steps = [fix.pickOther, fix.unmute, system, fix.replug];
  return (
    <div data-mic-check-fixes className="rounded-xl border text-sm">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mic-check-fix-steps"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/15"
      >
        {fix.title}
        <ChevronDown
          className={cn('size-4 shrink-0 opacity-60 transition-transform', open && 'rotate-180')}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div id="mic-check-fix-steps" className="space-y-2 px-3 pb-2.5">
          <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
            {steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          {(isWindows || isMac) && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => void getElectron()?.permissions.openSettings('sound')}
            >
              <ExternalLink aria-hidden="true" />
              {fix.openSettings}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * What went wrong and what to do about it, right under the checklist. Connecting and listening are
 * said by the prompt above the sentence, so this box is empty until there is something to act on.
 * Its status line is always in the tree, so a screen reader hears it change, and what was heard is
 * kept out of it, since that changes with every partial.
 */
function Feedback({
  phase,
  silent,
  heard,
  showHeard,
  language,
  hint,
  error,
}: {
  phase: ReturnType<typeof useMicCheck>['phase'];
  /** No sound at all: a stop says so, rather than the "no words" it says after sound. */
  silent: boolean;
  heard: string;
  showHeard: boolean;
  language: string;
  hint: string | null;
  error: string | null;
}) {
  const t = useT();

  const status =
    phase === 'failed'
      ? {
          icon: <XCircle className="h-4 w-4" aria-hidden="true" />,
          text: error ?? t.micCheck.failed,
          tone: 'text-destructive',
          border: 'border-destructive/50',
        }
      : phase === 'timedOut'
        ? {
            icon: <AlertTriangle className="h-4 w-4" aria-hidden="true" />,
            text: silent ? t.micCheck.noSound : t.micCheck.timedOut,
            tone: 'text-amber-600 dark:text-amber-400',
            border: 'border-amber-500/50',
          }
        : hint && phase === 'listening'
          ? {
              icon: <AlertTriangle className="h-4 w-4" aria-hidden="true" />,
              text: hint,
              tone: 'text-amber-600 dark:text-amber-400',
              border: 'border-amber-500/50',
            }
          : null;
  const visible = status !== null || showHeard;

  return (
    <div
      data-mic-check-feedback
      className={cn(
        visible && 'flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-sm',
        status?.border
      )}
    >
      {status && <span className={cn('mt-0.5 shrink-0', status.tone)}>{status.icon}</span>}
      <div className="min-w-0 flex-1 space-y-0.5">
        {showHeard && (
          <p className="break-words">
            <span className="text-muted-foreground">{t.micCheck.heardLabel} </span>
            <span dir="auto" lang={language} data-heard>
              {heard}
            </span>
          </p>
        )}
        <p role="status" className={status ? status.tone : 'sr-only'}>
          {status?.text}
        </p>
      </div>
    </div>
  );
}

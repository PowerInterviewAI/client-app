import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Loader,
  Mic,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { LanguageField } from '@/components/custom/settings/language-field';
import { MicLevelMeter } from '@/components/custom/settings/mic-level-meter';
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
import { useT } from '@/i18n';
import { nextMicCheckKey } from '@/lib/audio-devices';
import { isMac, isWindows } from '@/lib/consts';
import { heardWords, matchedParts } from '@/lib/mic-check-match';
import { systemWideCancellerUsable } from '@/lib/system-audio';
import { cn, getElectron } from '@/lib/utils';
import { getLanguageOption } from '@/types/language';

/** How long the success panel stays up before the interview starts by itself: long enough to read. */
const PASSED_PAUSE_MS = 1600;

interface MicCheckDialogProps {
  open: boolean;
  kind: MicCheckKind;
  /** Voice was heard, or the check was skipped: start the interview. Called once per opening. */
  onPassed: () => void;
  /** Backed out of, by Cancel, Esc or the overlay. */
  onCancel: () => void;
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
 * Read aloud, the sentence takes two or three seconds, and the check passes on the first matching
 * text, so on a working microphone it is over about as soon as the candidate stops reading.
 *
 * It can be skipped, but only once it is in trouble: a hard gate turned away candidates whose
 * microphone worked but whose words the check would not take, and a skip offered from the first
 * second was taken before the check had been tried. So *Start without check* appears with the
 * first hint, when the check stops, or after `MIC_CHECK_SKIP_MS` of words that do not pass, and
 * then stays. Skipping with nothing heard turns the footer into a warning with *Start anyway*;
 * with words heard, or when the check could not run at all, it goes straight on. A skip never
 * stores the device: only one that was heard is worth keeping.
 */
export default function MicCheckDialog({ open, kind, onPassed, onCancel }: MicCheckDialogProps) {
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
    unverifiable,
    skipOffered,
    retry,
  } = check;

  // The check's own microphone is the permission the labels were waiting for.
  const unlabelled = devices.some((d) => !d.labelled);
  useEffect(() => {
    if (stream && unlabelled) refresh();
  }, [stream, unlabelled, refresh]);

  const matched = parts ? matchedParts(parts, heardWords(heard, language)) : new Set<number>();

  // Once per opening, whether the pause runs out or Continue is pressed first. Read through a ref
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

  useEffect(() => {
    if (!open || phase !== 'passed') return;
    const id = window.setTimeout(proceed, PASSED_PAUSE_MS);
    return () => window.clearTimeout(id);
  }, [open, phase]);

  const [skipWarned, setSkipWarned] = useState(false);
  // Nothing is known when the check could not run, so there is nothing to warn about either.
  const warnOnSkip = heard === '' && !unverifiable;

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

  return (
    <Dialog open={open} onOpenChange={(next) => !next && cancel()}>
      {/* Nothing is focused on open: the first control is the language picker, and a focus ring
          on it reads as something to change before anything has been tried. Focus rests on the
          dialog itself then, and its outline drew a ring around the whole dialog. */}
      <DialogContent
        className="max-h-[calc(100%-2rem)] max-w-lg outline-none"
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>{t.micCheck.title}</DialogTitle>
          <DialogDescription>
            {sentence ? t.micCheck.description : t.micCheck.descriptionAnySentence}
          </DialogDescription>
        </DialogHeader>

        <div className="relative -mx-6 flex min-h-0 flex-1 flex-col">
          <div
            className="min-h-0 flex-1 space-y-3 overflow-y-auto px-6 py-1"
            inert={passed}
            aria-hidden={passed || undefined}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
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
                    <SelectTrigger aria-labelledby="mic-check-microphone-label" className="w-full">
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
                        // A made-up name ("Input Device 2") cannot be opened or stored: it matches
                        // no device. Its real label arrives once the check opens the microphone.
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

              <LanguageField description={null} showVoice={kind === 'mock'} disabled={passed} />
            </div>

            <div className="space-y-3 rounded-xl border bg-muted/40 p-4">
              <p className="text-xs font-medium text-muted-foreground">
                {sentence
                  ? t.micCheck.readAloud
                  : t.micCheck.sayAnything(languageOption.nativeName)}
              </p>
              {parts && (
                <p dir="auto" lang={language} className="text-lg leading-relaxed font-medium">
                  {parts.map((part, index) => (
                    <span
                      key={index}
                      className={cn(
                        'transition-colors duration-200',
                        part.word !== null && matched.has(index) && 'text-primary'
                      )}
                    >
                      {part.text}
                    </span>
                  ))}
                </p>
              )}
              {/* Kept for its height but hidden once passed: the microphone is let go then, and
                "Silent" under "We can hear you" reads as a problem. */}
              <div className={cn(passed && 'invisible')} aria-hidden={passed || undefined}>
                <MicLevelMeter stream={stream} />
              </div>
            </div>

            {/* What was heard and what to do about it, in one place, right under the sentence:
              at the minimum window size a status line of its own was scrolled out of view, and
              it carries the hint the candidate needs most when nothing is working. */}
            <Feedback
              phase={noDevices ? 'failed' : phase}
              heard={heard}
              language={language}
              hint={hintDue ? (soundSeen ? t.micCheck.noWords : t.micCheck.noSound) : null}
              error={noDevices ? t.microphoneField.noDevices : error}
            />

            {showFixes && <HowToFix />}
          </div>

          {/* The pass is its own moment, not a line in the status box: it covers the form in place,
            so the dialog keeps its size, and says which microphone was heard. */}
          {passed && (
            <div
              role="status"
              data-mic-check-passed
              className="absolute inset-0 flex animate-in flex-col items-center justify-center gap-3 bg-popover px-6 text-center duration-300 fade-in-0 zoom-in-95"
            >
              <span className="flex size-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="size-8" aria-hidden="true" />
              </span>
              <p className="text-lg font-semibold">{t.micCheck.passed}</p>
              {deviceName && (
                <p className="flex max-w-full items-center gap-1.5 text-sm text-muted-foreground">
                  <Mic className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{deviceName}</span>
                </p>
              )}
              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Loader className="size-3.5 animate-spin" aria-hidden="true" />
                {t.micCheck.starting}
              </p>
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
            {/* No Continue on a pass: the check goes on by itself once it hears the candidate. */}
            {stopped && (
              <Button onClick={retry} disabled={!deviceName}>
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

/** What to try when no sound reaches the app at all, for this platform only. */
function HowToFix() {
  const t = useT();
  const fix = t.micCheck.fix;
  const system = isWindows ? fix.systemWindows : isMac ? fix.systemMac : fix.systemOther;
  const steps = [fix.pickOther, fix.unmute, system, fix.replug];
  return (
    <div data-mic-check-fixes className="space-y-2 rounded-xl border px-3 py-2.5 text-sm">
      <p className="font-medium">{fix.title}</p>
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
  );
}

function Feedback({
  phase,
  heard,
  language,
  hint,
  error,
}: {
  phase: ReturnType<typeof useMicCheck>['phase'];
  heard: string;
  language: string;
  hint: string | null;
  error: string | null;
}) {
  const t = useT();

  const { icon, text, tone, border } =
    phase === 'passed'
      ? {
          icon: <CheckCircle2 className="h-4 w-4" aria-hidden="true" />,
          text: t.micCheck.passed,
          tone: 'text-emerald-600 dark:text-emerald-400',
          border: 'border-emerald-500/50',
        }
      : phase === 'failed'
        ? {
            icon: <XCircle className="h-4 w-4" aria-hidden="true" />,
            text: error ?? t.micCheck.failed,
            tone: 'text-destructive',
            border: 'border-destructive/50',
          }
        : phase === 'timedOut'
          ? {
              icon: <AlertTriangle className="h-4 w-4" aria-hidden="true" />,
              text: t.micCheck.timedOut,
              tone: 'text-amber-600 dark:text-amber-400',
              border: 'border-amber-500/50',
            }
          : phase === 'connecting'
            ? {
                icon: <Loader className="h-4 w-4 animate-spin" aria-hidden="true" />,
                text: t.micCheck.connecting,
                tone: 'text-muted-foreground',
                border: '',
              }
            : hint
              ? {
                  icon: <AlertTriangle className="h-4 w-4" aria-hidden="true" />,
                  text: hint,
                  tone: 'text-amber-600 dark:text-amber-400',
                  border: 'border-amber-500/50',
                }
              : {
                  icon: <Mic className="h-4 w-4 animate-pulse" aria-hidden="true" />,
                  text: heard ? null : t.micCheck.listening,
                  tone: 'text-muted-foreground',
                  border: '',
                };

  return (
    <div
      role="status"
      className={cn(
        'flex min-h-12 items-start gap-2.5 rounded-xl border px-3 py-2.5 text-sm transition-colors',
        border
      )}
    >
      <span className={cn('mt-0.5 shrink-0', tone)}>{icon}</span>
      <div className="min-w-0 flex-1 space-y-0.5">
        {heard && (
          <p dir="auto" lang={language} data-heard className="break-words">
            {heard}
          </p>
        )}
        {text && <p className={tone}>{text}</p>}
        {phase === 'passed' && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Loader className="h-3 w-3 animate-spin" aria-hidden="true" />
            {t.micCheck.starting}
          </p>
        )}
      </div>
    </div>
  );
}

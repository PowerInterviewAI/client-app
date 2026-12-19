import { Loader, type LucideIcon, Mic, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useAppState } from '@/hooks/use-app-state';
import { useMicLevel } from '@/hooks/use-mic-level';
import { useMicUnheard } from '@/hooks/use-mic-unheard';
import { useT } from '@/i18n';
import { cn } from '@/lib/utils';
import {
  type LiveInput,
  type LiveInputState,
  liveTranscriptionService,
} from '@/services/live-transcription.service';
import { RunningState } from '@/types/app-state';

const BAR_COUNT = 4;
const POLL_MS = 1000;

type InputHealth = 'ok' | 'reconnecting' | 'lost';

// Reconnecting is amber and lost is red, and the difference is the point: a socket coming back
// is in hand and asks nothing of the candidate, while audio that is not reaching transcription may
// need them to act. One alarm for both had a two-second reconnect looking like a dead microphone.
const AMBER_TEXT = 'text-amber-700 dark:text-amber-400';

interface InputView {
  stream: MediaStream | null;
  health: InputHealth;
}

const IDLE: InputView = { stream: null, health: 'ok' };

// Lost first: a capture that has died must not hide behind a socket that happens to be closed,
// or the input reads as a reconnect that will sort itself out while its audio is gone.
function healthOf(state: LiveInputState): InputHealth {
  if (state.stalled) return 'lost';
  return state.connected ? 'ok' : 'reconnecting';
}

function readInput(input: LiveInput): InputView {
  return {
    stream:
      input === 'mic'
        ? liveTranscriptionService.getMicStream()
        : liveTranscriptionService.getLoopbackStream(),
    health: healthOf(liveTranscriptionService.getInputState(input)),
  };
}

/** Ends a phrase for the aria-label, unless it already ends on its own punctuation. */
function sentence(text: string): string {
  return /[.…!?。！？]$/.test(text) ? text : `${text}.`;
}

function sameView(a: InputView, b: InputView): boolean {
  return a.stream === b.stream && a.health === b.health;
}

/**
 * Says, at a glance, that the session can hear both sides: the candidate's microphone and the
 * call's audio, each with its own level meter and health. One merged status hid the failure that
 * matters most - a microphone that is open but not the one being spoken into reads as healthy,
 * the interviewer's questions keep arriving, and every word of the candidate's is lost. Its meter
 * staying still while they talk is what gives it away.
 *
 * Reads the service by polling rather than subscribing: the service has no events for these
 * values, and adding them would mean touching the socket lifecycle the language and device
 * switches depend on. Streams are polled too, because a device change or a loopback recovery
 * swaps them.
 *
 * `status` is the stealth status panel's row: the control bar is hidden there, and nothing else on
 * that screen would show a dropped connection.
 */
export function LiveSignal({
  variant = 'bar',
  className,
}: {
  variant?: 'bar' | 'status';
  className?: string;
}) {
  const t = useT();
  const { runningState } = useAppState();
  const running = runningState === RunningState.Running;

  const [mic, setMic] = useState<InputView>(IDLE);
  const [system, setSystem] = useState<InputView>(IDLE);
  const unheard = useMicUnheard((s) => s.unheard);

  useEffect(() => {
    if (!running) {
      setMic(IDLE);
      setSystem(IDLE);
      return;
    }
    const poll = () => {
      const nextMic = readInput('mic');
      const nextSystem = readInput('system');
      setMic((prev) => (sameView(prev, nextMic) ? prev : nextMic));
      setSystem((prev) => (sameView(prev, nextSystem) ? prev : nextSystem));
    };
    poll();
    const id = window.setInterval(poll, POLL_MS);
    return () => window.clearInterval(id);
  }, [running]);

  if (!running) return null;

  const signal = t.controlPanel.signal;
  const healthy = mic.health === 'ok' && system.health === 'ok';
  const lost = mic.health === 'lost' || system.health === 'lost';
  // Lost audio outranks a reconnect everywhere - the pill's colour, its dot and its words - since it
  // is the one that may need the candidate to act. One input reconnecting beside another that had
  // lost its audio read as an amber "Reconnecting…" that asks nothing of anyone. So the amber state
  // is a reconnect with nothing lost; the tooltip still gives each input its own state.
  const reconnecting = !lost && (mic.health === 'reconnecting' || system.health === 'reconnecting');
  // Below both: a capture that is gone or a socket that is down explains the silence by itself.
  const micUnheard = unheard !== null && !lost && !reconnecting;
  // Both lost at once is not named after either: speakers taken in exclusive mode stall both
  // captures (#164), and "Microphone lost" there sends the candidate to change a microphone that
  // works.
  const label =
    mic.health === 'lost' && system.health === 'lost'
      ? signal.bothLost
      : mic.health === 'lost'
        ? signal.micLost
        : system.health === 'lost'
          ? signal.systemLost
          : reconnecting
            ? signal.reconnecting
            : micUnheard
              ? signal.unheard
              : signal.listening;

  const stateText = (health: InputHealth) =>
    health === 'reconnecting'
      ? signal.inputReconnecting
      : health === 'lost'
        ? signal.inputLost
        : signal.inputConnected;
  const lines = [
    `${signal.mic}: ${stateText(mic.health)}`,
    `${signal.system}: ${stateText(system.health)}`,
  ];
  const hint = lost
    ? signal.lostHint
    : reconnecting
      ? signal.reconnectingHint
      : micUnheard
        ? signal.unheardHint
        : signal.meterHint;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          role="status"
          aria-label={[label, ...lines, hint].map(sentence).join(' ')}
          className={cn(
            'flex items-center gap-2 border text-xs font-medium',
            variant === 'bar' ? 'h-8 rounded-lg px-2.5' : 'h-6 rounded px-2',
            healthy && !micUnheard
              ? 'border-border text-muted-foreground'
              : reconnecting || micUnheard
                ? 'border-amber-500/40 bg-amber-500/10 text-foreground'
                : 'border-destructive/40 bg-destructive/10 text-foreground',
            className
          )}
        >
          {reconnecting ? (
            <Loader
              aria-hidden="true"
              className={cn('h-3 w-3 shrink-0 animate-spin', AMBER_TEXT)}
            />
          ) : (
            <span
              aria-hidden="true"
              className={cn(
                'h-2 w-2 shrink-0 rounded-full',
                micUnheard
                  ? 'animate-pulse bg-amber-500'
                  : healthy
                    ? 'bg-emerald-500'
                    : 'animate-pulse bg-destructive'
              )}
            />
          )}
          {/* Healthy, the two meters fit the control bar at its 840px minimum with about 50px to
              spare (measured in the running app). Below 1000px a label shown only on a failure took
              it to a second row, moving every control at the moment something went wrong, so there
              the label is dropped in every state: the pill changes colour, so does the affected
              input's icon, and the tooltip holds the words. The stealth panel has room, and a candidate glancing
              at an overlay mid-call should not have to hover it to learn what broke, so a failure
              is always spelled out there. */}
          <span
            className={cn(
              'max-w-28 truncate',
              variant === 'status' && (!healthy || micUnheard)
                ? 'inline'
                : 'hidden min-[1000px]:inline'
            )}
          >
            {label}
          </span>
          <InputMeter icon={Mic} view={mic} unheard={micUnheard} />
          <InputMeter icon={Volume2} view={system} />
        </div>
      </TooltipTrigger>
      <TooltipContent className="max-w-80">
        {lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
        {/* The locales use " - " where a dash would go; a wrap there started a line on it. */}
        <p className="mt-1 text-xs text-muted-foreground">{hint.replace(/ - /g, ' - ')}</p>
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * One input's icon and level. The meter writes bar heights to the DOM from its own animation
 * frame, the same way `MicLevelMeter` does, so the control bar does not re-render at frame rate.
 */
function InputMeter({
  icon: Icon,
  view,
  unheard = false,
}: {
  icon: LucideIcon;
  view: InputView;
  unheard?: boolean;
}) {
  const ok = view.health === 'ok';
  const levelRef = useMicLevel(ok ? view.stream : null);
  const barsRef = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    if (!ok) return;
    let raf = 0;
    const tick = () => {
      // Amplified like MicLevelMeter: ordinary speech sits well under a tenth of full scale.
      const level = Math.min(1, levelRef.current * 4);
      barsRef.current.forEach((bar, i) => {
        if (!bar) return;
        // Each bar lights at a higher threshold, so the meter reads as a level, not a pulse.
        const threshold = (i + 0.5) / BAR_COUNT;
        bar.style.opacity = level >= threshold * 0.8 ? '1' : '0.25';
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ok, levelRef]);

  return (
    <span aria-hidden="true" className="flex items-center gap-1">
      <Icon
        className={cn(
          'h-3.5 w-3.5 shrink-0',
          (view.health === 'reconnecting' || unheard) && AMBER_TEXT,
          view.health === 'lost' && 'animate-pulse text-destructive'
        )}
      />
      {ok && (
        <span className="flex h-3.5 items-end gap-[2px]">
          {Array.from({ length: BAR_COUNT }, (_, i) => (
            <span
              key={i}
              ref={(el) => {
                barsRef.current[i] = el;
              }}
              className="w-[3px] rounded-full bg-primary opacity-25 transition-opacity duration-75"
              style={{ height: `${40 + i * 20}%` }}
            />
          ))}
        </span>
      )}
    </span>
  );
}

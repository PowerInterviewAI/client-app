import { Radio, TriangleAlert } from 'lucide-react';

import { useT } from '@/i18n';
import { Hotkey, HOTKEYS } from '@/lib/hotkeys';

/** The shortcuts worth knowing before the first question lands, in the order they get used. */
const TIPS: Hotkey[] = [
  Hotkey.ToggleSuggestionMode,
  Hotkey.ToggleStealth,
  Hotkey.Capture,
  Hotkey.StopAll,
];

/**
 * What a running session shows before anything has been heard.
 *
 * Start empties every panel, so without this the first thing a candidate sees is an empty screen -
 * which reads the same as a microphone that is not working. This says what is actually happening - the app is listening and the answer will appear here - and spends the wait
 * on the four shortcuts that matter most once the interview is under way.
 *
 * `interviewerUnheard` is the one failure only this screen can report: the app hears the candidate
 * but the call is playing somewhere it cannot listen. It comes first, because in stealth nothing
 * below the fold can be scrolled to.
 *
 * `starting` is the same screen while the session connects, between the microphone check and the
 * first frame of a running session. The panels hold sample copy until then, and showing it on
 * arrival flashed a page of placeholder answers between the check and this screen.
 */
export function AwaitingFirstQuestion({
  interviewerUnheard,
  starting = false,
}: {
  interviewerUnheard: boolean;
  starting?: boolean;
}) {
  const t = useT();

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="flex min-h-full items-center justify-center p-6">
        <div className="w-full max-w-md text-center">
          <div className="relative mx-auto mb-5 flex h-12 w-12 items-center justify-center">
            <span
              aria-hidden="true"
              className="absolute inset-0 animate-ping rounded-full bg-primary/20 motion-reduce:animate-none"
            />
            <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary ring-1 ring-primary/30">
              <Radio className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          {/* A status line rather than a heading: `role="status"` on an h2 would override its
            heading role anyway, and what this needs is to be announced when it appears. */}
          <p className="text-base font-semibold tracking-tight" role="status">
            {starting
              ? t.mainRoute.awaitingFirstQuestion.starting
              : t.mainRoute.awaitingFirstQuestion.title}
          </p>
          {interviewerUnheard && !starting && (
            <p
              role="status"
              className="mt-3 mb-3 flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-left text-xs"
            >
              <TriangleAlert
                className="mt-px size-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              {t.mainRoute.awaitingFirstQuestion.interviewerUnheard}
            </p>
          )}
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            {t.mainRoute.awaitingFirstQuestion.description}
          </p>

          <ul className="mt-5 divide-y rounded-xl border bg-card text-left">
            {TIPS.map((hotkey) => (
              <li key={hotkey} className="flex items-center justify-between gap-3 px-3.5 py-2">
                <span className="truncate text-xs">{t.hotkeys.keys[hotkey].title}</span>
                <kbd className="shrink-0 rounded border bg-muted px-1.5 py-0.5 font-sans text-[10px] font-medium text-foreground/80">
                  {HOTKEYS[hotkey].combo}
                </kbd>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

import { Camera, EyeOff, ImageOff, Sparkles } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useAppState } from '@/hooks/use-app-state';
import { useT } from '@/i18n';
import { Hotkey, HOTKEYS } from '@/lib/hotkeys';
import { cn, getElectron } from '@/lib/utils';
import { RunningState } from '@/types/app-state';

import { BAR_GHOST, BAR_ICON_BUTTON } from './bar';
import { OpacityControl } from './opacity-control';

// No Clear and no Export here: both were disabled whenever the assistant runs, and this bar
// only exists while it runs, so neither could ever be used. Saving the interview is offered by
// the prompt Stop raises (save-history-dialog.tsx), and Start clears the previous one.
export function ToolsGroup() {
  const t = useT();
  const { runningState } = useAppState();
  // All of these refuse outright unless the assistant runs. Never disabled for one another: main
  // sorts out a trigger pressed while a screenshot is still going up, the same as for the hotkeys.
  const actionDisabled = runningState !== RunningState.Running;

  const runActionSuggestion = async (
    action: () => Promise<void> | undefined,
    failureMessage: string
  ) => {
    try {
      await action();
    } catch (error) {
      console.error(error);
      toast.error(failureMessage);
    }
  };

  return (
    <div className="flex items-center gap-1">
      {/* Stealth mode lives here and nowhere else.
          It used to be in the titlebar menu and the command palette, both of which are reachable
          from every route - the account page, the payment page, the login screen - where hiding
          the window from a screen capture answers a question nobody is asking. It is a live-call
          control: the screen share it hides from only exists during a real interview, and this
          bar is the only surface that only exists on that screen.

          Being on this bar is not on its own enough, which is why it is disabled off `Running`
          rather than merely present. This screen is reachable with nothing running - a cancelled
          start, or the route opened directly - and entering stealth there takes the taskbar
          button, the Dock icon and mouse input away from an app with nothing to hide. Main
          refuses it too (`stealthUnavailableReason`); this is the half that says so before the
          click rather than after it.

          Entering is a click; leaving is the global hotkey, because this bar does not render in
          stealth mode. That is not a gap - the whole point of stealth is that the app has no
          visible surface to click - and the status panel that replaces it carries the cheatsheet
          the combo is documented in. */}
      <Tooltip>
        <TooltipTrigger asChild>
          {/* Wrapped, like the Stop button: a disabled button fires no pointer events, so the
              tooltip saying why it is unavailable would be unreachable without this. */}
          <span className="inline-flex">
            <Button
              variant="ghost"
              onClick={() => getElectron()?.toggleStealth()}
              size="sm"
              className={cn(BAR_ICON_BUTTON, BAR_GHOST)}
              disabled={actionDisabled}
              aria-label={t.toolsGroup.enterStealth}
            >
              <EyeOff className="h-4 w-4" />
            </Button>
          </span>
        </TooltipTrigger>
        <TooltipContent>
          <p>{t.common.withCombo(t.toolsGroup.stealthMode, HOTKEYS[Hotkey.ToggleStealth].combo)}</p>
          <p className="text-xs text-muted-foreground">
            {actionDisabled ? t.toolsGroup.stealthUnavailable : t.toolsGroup.stealthAvailable}
          </p>
        </TooltipContent>
      </Tooltip>

      <OpacityControl />

      <div className="h-5 w-px bg-border" aria-hidden="true" />

      {/* Previously reachable only via their hotkeys (lib/hotkeys.ts), with nothing on screen to
          point at. Same actions, now also a click. */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            onClick={() =>
              void runActionSuggestion(
                () => getElectron()?.actionSuggestion.capture(),
                t.toolsGroup.captureFailed
              )
            }
            size="sm"
            className={cn(BAR_ICON_BUTTON, BAR_GHOST)}
            disabled={actionDisabled}
            aria-label={t.toolsGroup.captureScreenshot}
          >
            <Camera className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>
            {t.common.withCombo(
              t.toolsGroup.captureScreenshotTooltip,
              HOTKEYS[Hotkey.Capture].combo
            )}
          </p>
        </TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            onClick={() =>
              void runActionSuggestion(
                () => getElectron()?.actionSuggestion.clearImages(),
                t.toolsGroup.clearCapturesFailed
              )
            }
            size="sm"
            className={cn(BAR_ICON_BUTTON, BAR_GHOST)}
            disabled={actionDisabled}
            aria-label={t.toolsGroup.clearCaptures}
          >
            <ImageOff className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>
            {t.common.withCombo(
              t.toolsGroup.clearCapturesTooltip,
              HOTKEYS[Hotkey.ClearCaptures].combo
            )}
          </p>
        </TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            onClick={() =>
              void runActionSuggestion(
                () => getElectron()?.actionSuggestion.trigger(),
                t.toolsGroup.generateSuggestionFailed
              )
            }
            size="sm"
            className={cn(BAR_ICON_BUTTON, BAR_GHOST)}
            disabled={actionDisabled}
            aria-label={t.toolsGroup.generateSuggestion}
          >
            <Sparkles className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>
            {t.common.withCombo(
              t.toolsGroup.generateSuggestionTooltip,
              HOTKEYS[Hotkey.TriggerWithoutCaptures].combo
            )}
          </p>
        </TooltipContent>
      </Tooltip>
    </div>
  );
}

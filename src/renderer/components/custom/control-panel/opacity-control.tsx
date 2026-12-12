import { Blend } from 'lucide-react';

import { LiveOpacityStepper } from '@/components/custom/settings/live-opacity-stepper';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useLiveOpacity } from '@/hooks/use-live-opacity';
import { useQuietFocusReturn } from '@/hooks/use-quiet-focus-return';
import { useT } from '@/i18n';
import { formatOpacity } from '@/lib/opacity';
import { cn } from '@/lib/utils';

import { BAR_GHOST } from './bar';

/**
 * The live opacity on the control bar, where it is wanted: the right level depends on the call
 * behind the window, which is only on screen once the interview has started. Always enabled: it
 * is a view preference, and setting it before Start is how the window
 * opens at the right level. The value sits beside the icon so the current level reads at a
 * glance, the same way the language control shows its code.
 */
export function OpacityControl() {
  const t = useT();
  const { onCloseAutoFocus, onTriggerFocus } = useQuietFocusReturn();
  const { opacity } = useLiveOpacity();

  return (
    <Popover>
      <Tooltip>
        <TooltipTrigger asChild onFocus={onTriggerFocus}>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className={cn('h-8 gap-1.5 rounded-lg px-2', BAR_GHOST)}
              aria-label={t.liveOpacityField.current(formatOpacity(opacity))}
            >
              <Blend className="h-4 w-4" aria-hidden="true" />
              <span className="text-[11px] font-medium tabular-nums">{formatOpacity(opacity)}</span>
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>
          <p>{t.liveOpacityField.label}</p>
        </TooltipContent>
      </Tooltip>
      {/* Upward, for the same reason as the language list: the bar is the bottom-most thing in an
          overflow-hidden <main>, so a downward popover is clipped rather than flipped. */}
      <PopoverContent
        align="end"
        side="top"
        onCloseAutoFocus={onCloseAutoFocus}
        className="w-auto space-y-2 p-3"
      >
        <p id="live-opacity-popover-label" className="text-xs font-medium">
          {t.liveOpacityField.label}
        </p>
        <LiveOpacityStepper labelledBy="live-opacity-popover-label" />
      </PopoverContent>
    </Popover>
  );
}

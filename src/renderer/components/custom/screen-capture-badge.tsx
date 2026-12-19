import { Dock, PanelBottom, ScreenShare, ShieldAlert, ShieldCheck } from 'lucide-react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useHideTaskbar } from '@/hooks/use-hide-taskbar';
import { useScreenCaptureStatus } from '@/hooks/use-screen-capture-status';
import { useT } from '@/i18n';
import { isMac } from '@/lib/consts';
import { cn } from '@/lib/utils';

interface ScreenCaptureBadgeProps {
  /**
   * `bar` is icon-only, because the control bar is already full at the 840px minimum width.
   * `status` adds a label from 1000px up, sized for the stealth status panel's badge row. Below
   * that the icon and the tooltip carry the state: at the 840px minimum in German and Russian this
   * label is the one piece that would crowd the plan out of the row.
   */
  variant: 'bar' | 'status';
  className?: string;
}

/**
 * Says whether a screen share or recording can see the window, and on the control bar whether the
 * taskbar or Dock icon shows: one badge, coloured by the worse of the two, because the bar has no
 * room for a second at 840px. All states render, so the candidate can confirm protection at a
 * glance rather than inferring it from an absent warning. `protected` is only reported where the
 * OS honours it; macOS reads as `limited`. The stealth panel leaves the icon out: stealth always
 * hides it.
 */
export function ScreenCaptureBadge({ variant, className }: ScreenCaptureBadgeProps) {
  const t = useT();
  const status = useScreenCaptureStatus();
  const { enabled: hideTaskbar } = useHideTaskbar();
  const iconShown = variant === 'bar' && !hideTaskbar;
  const iconRow =
    variant === 'bar'
      ? iconShown
        ? {
            label: isMac ? t.screenCapture.dockVisibleTitle : t.screenCapture.taskbarVisibleTitle,
            hint: t.screenCapture.iconVisibleHint,
          }
        : {
            label: isMac ? t.screenCapture.dockHiddenTitle : t.screenCapture.taskbarHiddenTitle,
            hint: '',
          }
      : null;
  const capture = {
    capturable: {
      label: t.screenCapture.capturableLabel,
      hint: t.screenCapture.capturableHint,
      Icon: ScreenShare,
      iconTone: 'text-destructive',
      tone: 'border-destructive/40 bg-destructive/15 text-foreground',
    },
    limited: {
      label: t.screenCapture.limitedLabel,
      hint: t.screenCapture.limitedHint,
      Icon: ShieldAlert,
      iconTone: 'text-amber-700 dark:text-amber-400',
      tone: 'border-amber-500/40 bg-amber-500/15 text-foreground',
    },
    protected: {
      label: t.screenCapture.protectedLabel,
      hint: t.screenCapture.protectedHint,
      Icon: ShieldCheck,
      iconTone: 'text-emerald-700 dark:text-emerald-400',
      tone: 'border-emerald-500/40 bg-emerald-500/15 text-foreground',
    },
  }[status];
  const { label, hint, iconTone, tone } =
    iconShown && status !== 'capturable'
      ? {
          ...capture,
          iconTone: 'text-destructive',
          tone: 'border-destructive/40 bg-destructive/15 text-foreground',
        }
      : capture;
  // Whatever is worst decides the picture: the window first, then the icon.
  const Icon = iconShown && status !== 'capturable' ? (isMac ? Dock : PanelBottom) : capture.Icon;
  const summary = [label, hint, iconRow?.label, iconRow?.hint]
    .filter(Boolean)
    .map((part) => (/[.!?\u3002\uff01\uff1f]$/.test(part!) ? part : `${part}.`))
    .join(' ');

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          role="status"
          aria-label={summary}
          className={cn(
            'flex items-center gap-1 font-medium',
            variant === 'bar' ? 'h-8 rounded-lg border px-2' : 'h-6 rounded border px-2 text-xs',
            tone,
            className
          )}
        >
          <Icon className={cn('h-3.5 w-3.5 shrink-0', iconTone)} />
          {variant === 'status' && (
            <span className="hidden min-[1000px]:inline">{capture.label}</span>
          )}
        </div>
      </TooltipTrigger>
      <TooltipContent sideOffset={4} className="max-w-xs">
        <p>{label}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
        {iconRow && (
          <>
            <p className="mt-1.5">{iconRow.label}</p>
            {iconRow.hint && <p className="text-xs text-muted-foreground">{iconRow.hint}</p>}
          </>
        )}
      </TooltipContent>
    </Tooltip>
  );
}

import { useT } from '@/i18n';
import { cn } from '@/lib/utils';

/** Where a dialog sits in the sequence that starts an interview. */
export interface StartStepPosition {
  /** 1-based. */
  current: number;
  total: number;
}

/**
 * "Step 2 of 3" over each dialog that starts an interview. Those dialogs follow one another, and
 * without it each read as one more pop-up with no end in sight; with it they read as one flow
 * whose end is in view. A question raised beside the flow, such as saving the last interview, is
 * not a step and carries none.
 */
export function StartSteps({ current, total }: StartStepPosition) {
  const t = useT();
  if (total < 2) return null;
  return (
    <div data-start-steps className="mb-1 flex items-center gap-2">
      <div className="flex gap-1" aria-hidden="true">
        {Array.from({ length: total }, (_, index) => (
          <span
            key={index}
            className={cn(
              'h-1 w-5 rounded-full transition-colors',
              index < current ? 'bg-primary' : 'bg-muted-foreground/25'
            )}
          />
        ))}
      </div>
      <span className="text-xs text-muted-foreground tabular-nums">
        {t.startSteps.stepOf(current, total)}
      </span>
    </div>
  );
}

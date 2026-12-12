import type React from 'react';

import { cn } from '@/lib/utils';

interface SpeechBubbleProps {
  /** Whose words: the interviewer on the left, the candidate on the right. */
  side: 'interviewer' | 'candidate';
  /** Left out when the bubble above is the same speaker's. */
  label?: string;
  /** Still being spoken. Sized to its text and held to the right, every word moved the line's start. */
  fixedWidth?: boolean;
  className?: string;
  bubbleRef?: React.Ref<HTMLDivElement>;
  children: React.ReactNode;
}

/** Words somebody said, the same in the live panel and in the mock interview's conversation. */
export function SpeechBubble({
  side,
  label,
  fixedWidth = false,
  className,
  bubbleRef,
  children,
}: SpeechBubbleProps) {
  const mine = side === 'candidate';
  return (
    <div className={cn('flex w-full flex-col gap-0.5', mine ? 'items-end' : 'items-start')}>
      {label && (
        <span className="px-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </span>
      )}
      {/* min-w-0 and wrap-break-word: one long unbroken token would otherwise widen the bubble
          past the panel instead of wrapping */}
      <div
        ref={bubbleRef}
        className={cn(
          'min-w-0 rounded-2xl px-3 py-1.5 wrap-break-word',
          fixedWidth ? 'w-[88%]' : 'max-w-[88%]',
          mine ? 'rounded-tr-sm bg-primary/10' : 'rounded-tl-sm bg-muted',
          className
        )}
      >
        {children}
      </div>
    </div>
  );
}

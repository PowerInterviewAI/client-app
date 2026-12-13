import type { LucideIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface ScrollJumpButtonProps {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  /** The global hotkey that does the same, when the panel has one. */
  combo?: string;
}

/** The floating jump-to-latest button the panels share, with its hotkey in the tooltip. */
export function ScrollJumpButton({ label, icon: Icon, onClick, combo }: ScrollJumpButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          size="icon-sm"
          className="absolute bottom-3 right-3 rounded-full shadow-md bg-primary text-primary-foreground hover:bg-primary/90"
          onClick={onClick}
          aria-label={label}
        >
          <Icon className="size-4" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="left" className="flex items-center gap-2">
        <span>{label}</span>
        {combo && (
          <kbd className="rounded border bg-muted px-1.5 py-0.5 font-sans text-[10px] font-medium text-foreground/80">
            {combo}
          </kbd>
        )}
      </TooltipContent>
    </Tooltip>
  );
}

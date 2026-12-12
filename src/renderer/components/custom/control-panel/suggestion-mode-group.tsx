import { AlignLeft, List } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useSuggestionMode } from '@/hooks/use-suggestion-mode';
import { useT } from '@/i18n';
import { Hotkey, HOTKEYS } from '@/lib/hotkeys';
import { cn } from '@/lib/utils';

import { BAR_ACTIVE, BAR_GHOST, BAR_ICON_BUTTON } from './bar';

/**
 * Hint-only / full-sentence switch.
 *
 * Deliberately takes no `getDisabled`: this is a mid-interview control, like the transcript
 * toggle. It only affects the next suggestion, so leaving it live while the assistant runs
 * cannot corrupt an in-flight stream. The mock interview's bar is the one caller that disables it,
 * while its hints are off and there is nothing for it to change.
 *
 * Signals which mode is on twice over - the fill from `BAR_ACTIVE`, and the icon shape
 * (bullets for hint-only, lines of text for full sentences). The icon swap used to be carrying
 * this alone, because a fill against the `secondary` background the button sat on read as nearly
 * invisible; against the ghost resting state it is the clearer of the two, and the shape still
 * survives a colour-blind reader.
 */
export function SuggestionModeGroup({ disabled = false }: { disabled?: boolean }) {
  const t = useT();
  const { hintOnly, toggle } = useSuggestionMode();

  return (
    <div className="flex items-center">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className={cn(BAR_ICON_BUTTON, hintOnly ? BAR_ACTIVE : BAR_GHOST)}
            aria-pressed={hintOnly}
            disabled={disabled}
            aria-label={
              hintOnly ? t.suggestionMode.ariaHintOnly : t.suggestionMode.ariaFullSentence
            }
            onClick={toggle}
          >
            {hintOnly ? <List className="h-4 w-4" /> : <AlignLeft className="h-4 w-4" />}
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>
            {t.common.withCombo(
              hintOnly ? t.suggestionMode.hintOnlyMode : t.suggestionMode.fullSentenceMode,
              HOTKEYS[Hotkey.ToggleSuggestionMode].combo
            )}
          </p>
          <p className="text-xs text-muted-foreground">
            {hintOnly ? t.suggestionMode.hintOnlySummary : t.suggestionMode.fullSentenceSummary}
          </p>
        </TooltipContent>
      </Tooltip>
    </div>
  );
}

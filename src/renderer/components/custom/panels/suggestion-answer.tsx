import { stripDanglingEmphasis, withHardBreaks } from '@/lib/suggestions';
import { SuggestionMode } from '@/types/llm';
import { type LiveSuggestion } from '@/types/suggestion';

import { SafeMarkdown } from '../safe-markdown';

/**
 * Render one answer in the format it was generated in.
 *
 * Both modes go through `SafeMarkdown`: the normal-mode prompt asks for light formatting, and a
 * model that reaches for bold or a bullet there used to put the asterisks on screen literally.
 * Keyed off the suggestion's own mode rather than the current setting, so toggling mid-interview
 * leaves cards already on screen alone - what the mode still decides is the presentation around
 * the Markdown, not whether it is parsed.
 */
export function SuggestionAnswer({
  suggestion,
  marker = true,
}: {
  suggestion: LiveSuggestion;
  /** Off where an icon already marks the answer. */
  marker?: boolean;
}) {
  const answer = stripDanglingEmphasis(suggestion.answer);

  if (suggestion.mode === SuggestionMode.HintOnly) {
    return (
      // The headline is the line that has to land in a glance. SafeMarkdown gives it weight - it
      // renders as `strong` at 600 over regular body - and the size bump here is what separates it
      // from the bullets under it. Full-strength foreground rather than text-primary: the brand
      // orange is reserved for controls and markers, and a headline in it reads as a link.
      // Applied here, not in SafeMarkdown, because the action panel renders
      // whole documents through the same component and has no headline line to promote.
      <div className="text-sm text-foreground leading-relaxed [&>p:first-child]:text-[0.95rem] [&_ul]:mt-1 [&_li]:my-0.5">
        <SafeMarkdown content={answer} />
      </div>
    );
  }

  return (
    // The wand stays a marker in its own column rather than a character prepended to the content:
    // inside the Markdown it would swallow whatever structure the answer opens with.
    <div className="flex gap-1.5 text-sm text-foreground leading-relaxed">
      {marker && (
        <span aria-hidden="true" className="shrink-0">
          🪄
        </span>
      )}
      <div className="min-w-0 flex-1">
        <SafeMarkdown content={withHardBreaks(answer)} />
      </div>
    </div>
  );
}

import { CircleAlert } from 'lucide-react';

/** An answer is on its way and nothing of it has arrived yet. */
export function TypingDots() {
  return (
    <span className="flex items-center gap-1 py-1" aria-hidden="true">
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="size-1.5 rounded-full bg-primary/70 animate-bounce motion-reduce:animate-none"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </span>
  );
}

/**
 * The red is carried by the icon and the surface behind it; the message itself is body text, since
 * destructive red on its own tint is below 4.5:1 in the dark theme.
 */
export function SuggestionError({ message, hint }: { message: string; hint?: string }) {
  return (
    <div className="flex items-start gap-1.5 text-xs text-foreground">
      <CircleAlert className="size-3.5 mt-px shrink-0 text-destructive" aria-hidden="true" />
      <div className="min-w-0">
        <p>{message}</p>
        {hint && <p className="mt-0.5 text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
}

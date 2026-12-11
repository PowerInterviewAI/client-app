import { Minus, Plus } from 'lucide-react';
import { useRef } from 'react';

import { Button } from '@/components/ui/button';
import { useLiveOpacity } from '@/hooks/use-live-opacity';
import { useT } from '@/i18n';
import { formatOpacity, LIVE_OPACITY_MAX, LIVE_OPACITY_MIN, stepLiveOpacity } from '@/lib/opacity';

/**
 * − / value / + for the live opacity, in 10% steps. Shared by the configuration page and the
 * control bar's popover, which is what keeps the two controls identical.
 */
export function LiveOpacityStepper({ labelledBy }: { labelledBy: string }) {
  const t = useT();
  const { opacity, ready, setOpacity } = useLiveOpacity();
  const lowerRef = useRef<HTMLButtonElement>(null);
  const higherRef = useRef<HTMLButtonElement>(null);

  // A button that reaches its bound is disabled under the focus, which drops it to <body> - out
  // of the bar's popover entirely. Hand it to the other button, as a spin control does.
  const step = (direction: 1 | -1) => {
    const next = stepLiveOpacity(opacity, direction);
    setOpacity(next);
    if (next <= LIVE_OPACITY_MIN) higherRef.current?.focus();
    if (next >= LIVE_OPACITY_MAX) lowerRef.current?.focus();
  };

  return (
    <div className="flex items-center gap-2" role="group" aria-labelledby={labelledBy}>
      <Button
        type="button"
        variant="outline"
        size="icon"
        ref={lowerRef}
        aria-label={t.liveOpacityField.lower}
        disabled={!ready || opacity <= LIVE_OPACITY_MIN}
        onClick={() => step(-1)}
      >
        <Minus className="h-4 w-4" aria-hidden="true" />
      </Button>
      <p className="w-14 text-center text-sm font-medium tabular-nums" role="status">
        {ready ? formatOpacity(opacity) : '—'}
      </p>
      <Button
        type="button"
        variant="outline"
        size="icon"
        ref={higherRef}
        aria-label={t.liveOpacityField.higher}
        disabled={!ready || opacity >= LIVE_OPACITY_MAX}
        onClick={() => step(1)}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
      </Button>
    </div>
  );
}

import { Minus, Plus } from 'lucide-react';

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

  return (
    <div className="flex items-center gap-2" role="group" aria-labelledby={labelledBy}>
      <Button
        type="button"
        variant="outline"
        size="icon"
        aria-label={t.liveOpacityField.lower}
        disabled={!ready || opacity <= LIVE_OPACITY_MIN}
        onClick={() => setOpacity(stepLiveOpacity(opacity, -1))}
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
        aria-label={t.liveOpacityField.higher}
        disabled={!ready || opacity >= LIVE_OPACITY_MAX}
        onClick={() => setOpacity(stepLiveOpacity(opacity, 1))}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
      </Button>
    </div>
  );
}

import { Label } from '@/components/ui/label';
import { useT } from '@/i18n';
import { Hotkey, HOTKEYS } from '@/lib/hotkeys';

import { LiveOpacityStepper } from './live-opacity-stepper';

/** The live interview window opacity, on the configuration page. */
export function LiveOpacityField() {
  const t = useT();

  return (
    <div className="space-y-2">
      <Label id="live-opacity-field-label">{t.liveOpacityField.label}</Label>
      <LiveOpacityStepper labelledBy="live-opacity-field-label" />
      <p className="text-xs text-muted-foreground">
        {t.liveOpacityField.description(HOTKEYS[Hotkey.StealthOpacity].combo)}
      </p>
    </div>
  );
}

import { useId } from 'react';

import { Switch } from '@/components/ui/switch';
import { useAllowScreenCapture } from '@/hooks/use-allow-screen-capture';
import { useT } from '@/i18n';

/**
 * Worded as hiding, on when the window is hidden, so it reads the same way as the taskbar switch
 * beside it. It was "Allow screen capture", on when visible: two switches about what others see,
 * one of them backwards. The stored key keeps its old sense, which main reads.
 */
export function HideFromCaptureField() {
  const t = useT();
  const descriptionId = useId();
  const { enabled: allowed, setEnabled: setAllowed } = useAllowScreenCapture();

  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border p-3">
      <div>
        <p className="text-sm font-medium">{t.hideFromCaptureField.label}</p>
        <p id={descriptionId} className="text-xs text-muted-foreground">
          {t.hideFromCaptureField.description}
        </p>
      </div>
      <Switch
        checked={!allowed}
        onCheckedChange={(hide) => setAllowed(!hide)}
        aria-label={t.hideFromCaptureField.label}
        aria-describedby={descriptionId}
      />
    </label>
  );
}

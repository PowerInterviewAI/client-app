import { CheckCircle, Circle, Loader, Mic, Monitor, Volume2, XCircle } from 'lucide-react';
import { useState } from 'react';

import { type StartStepPosition, StartSteps } from '@/components/custom/start-steps';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { type PermStatus, usePermissions } from '@/hooks/use-permissions';
import { useT } from '@/i18n';
import { getElectron } from '@/lib/utils';

interface PermissionGateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onProceed: () => void;
  /** Backed out of, by Cancel, Esc or the overlay. Not called on the way to `onProceed`. */
  onCancel?: () => void;
  steps?: StartStepPosition;
}

export default function PermissionGateDialog({
  open,
  onOpenChange,
  onProceed,
  onCancel,
  steps,
}: PermissionGateDialogProps) {
  const t = useT();
  const { status, systemAudio, loading, screenOk, canStart, recheck, checkSystemAudio } =
    usePermissions(open);
  const { screenNeedsRelaunch } = status;
  const [requesting, setRequesting] = useState(false);

  const requestMic = async () => {
    setRequesting(true);
    try {
      await getElectron()?.permissions.requestMicrophone();
      await recheck();
    } finally {
      setRequesting(false);
    }
  };

  const openSettings = (pane: 'microphone' | 'screen') => {
    getElectron()?.permissions.openSettings(pane);
  };

  const relaunch = () => {
    getElectron()?.permissions.relaunch();
  };

  const handleProceed = () => {
    onOpenChange(false);
    onProceed();
  };

  const handleCancel = () => {
    onOpenChange(false);
    onCancel?.();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : handleCancel())}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          {steps && <StartSteps {...steps} />}
          <DialogTitle>{t.permissionGate.title}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-1">
          <PermissionRow
            icon={<Mic className="h-4 w-4" />}
            label={t.permissionGate.microphone}
            status={status.mic}
            note={
              status.mic === 'unknown'
                ? t.permissionGate.micChecking
                : status.mic === 'granted'
                  ? t.permissionGate.micGranted
                  : status.mic === 'denied' || status.mic === 'restricted'
                    ? t.permissionGate.micBlocked
                    : t.permissionGate.micRequired
            }
            action={
              status.mic === 'not-determined' ? (
                <Button size="sm" onClick={requestMic} disabled={requesting}>
                  {t.permissionGate.grantAccess}
                </Button>
              ) : status.mic === 'denied' || status.mic === 'restricted' ? (
                <Button size="sm" variant="outline" onClick={() => openSettings('microphone')}>
                  {t.permissionGate.openSettings}
                </Button>
              ) : null
            }
          />

          <PermissionRow
            icon={<Monitor className="h-4 w-4" />}
            label={t.permissionGate.screenRecording}
            status={screenNeedsRelaunch ? 'not-determined' : status.screen}
            note={
              status.screen === 'unknown'
                ? t.permissionGate.screenChecking
                : screenNeedsRelaunch
                  ? t.permissionGate.screenNeedsRelaunch
                  : status.screen === 'granted'
                    ? t.permissionGate.screenGranted
                    : status.screen === 'not-determined'
                      ? t.permissionGate.screenNotDetermined
                      : t.permissionGate.screenBlocked
            }
            action={
              screenNeedsRelaunch ? (
                <Button size="sm" onClick={relaunch}>
                  {t.permissionGate.restartApp}
                </Button>
              ) : status.screen === 'denied' || status.screen === 'restricted' ? (
                <div className="flex flex-col gap-1.5">
                  <Button size="sm" variant="outline" onClick={() => openSettings('screen')}>
                    {t.permissionGate.openSettings}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={relaunch}>
                    {t.permissionGate.restartApp}
                  </Button>
                </div>
              ) : null
            }
          />

          <PermissionRow
            icon={<Volume2 className="h-4 w-4" />}
            label={t.permissionGate.systemAudio}
            status={systemAudio}
            note={
              systemAudio === 'unknown'
                ? t.permissionGate.systemAudioChecking
                : systemAudio === 'granted'
                  ? t.permissionGate.micGranted
                  : systemAudio === 'denied'
                    ? t.permissionGate.systemAudioNotHeard
                    : t.permissionGate.systemAudioRequired
            }
            action={
              systemAudio === 'not-determined' ? (
                // Capturing before a fresh Screen Recording grant has applied can crash macOS audio.
                <Button size="sm" onClick={checkSystemAudio} disabled={!screenOk}>
                  {t.permissionGate.grantAccess}
                </Button>
              ) : systemAudio === 'denied' ? (
                <div className="flex flex-col gap-1.5">
                  {/* macOS lists system audio on the Screen Recording page. */}
                  <Button size="sm" variant="outline" onClick={() => openSettings('screen')}>
                    {t.permissionGate.openSettings}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={relaunch}>
                    {t.permissionGate.restartApp}
                  </Button>
                </div>
              ) : null
            }
          />
        </div>

        <DialogFooter>
          <Button
            variant="ghost"
            size="sm"
            onClick={recheck}
            disabled={loading || systemAudio === 'unknown'}
          >
            {loading ? t.permissionGate.checking : t.permissionGate.checkAgain}
          </Button>
          <Button variant="ghost" size="sm" onClick={handleCancel}>
            {t.common.cancel}
          </Button>
          <Button size="sm" onClick={handleProceed} disabled={!canStart || loading}>
            {t.permissionGate.start}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PermissionRow({
  icon,
  label,
  status,
  note,
  action,
}: {
  icon: React.ReactNode;
  label: string;
  status: PermStatus;
  note: string;
  action: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 text-muted-foreground">{icon}</div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-medium">{label}</span>
          {status === 'granted' ? (
            <CheckCircle className="h-3.5 w-3.5 text-green-500 shrink-0" />
          ) : status === 'unknown' ? (
            <Loader className="h-3.5 w-3.5 text-muted-foreground/40 animate-spin shrink-0" />
          ) : status === 'not-determined' ? (
            <Circle className="h-3.5 w-3.5 text-muted-foreground/40 shrink-0" />
          ) : (
            <XCircle className="h-3.5 w-3.5 text-destructive shrink-0" />
          )}
        </div>
        <p className="text-xs text-muted-foreground mt-0.5" aria-live="polite">
          {note}
        </p>
      </div>
      {action && <div className="shrink-0 ml-2">{action}</div>}
    </div>
  );
}

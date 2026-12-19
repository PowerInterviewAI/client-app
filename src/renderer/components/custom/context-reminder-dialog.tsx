import {
  Briefcase,
  Dock,
  PanelBottom,
  PenLine,
  Play,
  ScreenShare,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { type StartStepPosition, StartSteps } from '@/components/custom/start-steps';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAllowScreenCapture } from '@/hooks/use-allow-screen-capture';
import { useAppState } from '@/hooks/use-app-state';
import { useHideTaskbar } from '@/hooks/use-hide-taskbar';
import type { ScreenCaptureStatus } from '@/hooks/use-screen-capture-status';
import { useT } from '@/i18n';
import { isMac } from '@/lib/consts';
import { cn, getElectron } from '@/lib/utils';

import { nameFromUsername } from '../../../main/utils/candidate-name';

interface ContextReminderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Picks the copy: an empty context is reported as missing, a set one is asked about. */
  hasContext: boolean;
  onProceed: () => void;
  onEditContext: () => void;
  /**
   * Esc or a click on the overlay. Kept apart from `onOpenChange(false)` because both buttons close
   * through that too.
   */
  onCancel?: () => void;
  /**
   * Whether a screen share can see the window, for a live start. With the taskbar or Dock icon, the
   * other thing a shared screen shows, it is said here with a way to hide each. It used to be a
   * dialog of its own after this one, which made the start one more pop-up long on every Mac.
   */
  captureStatus?: ScreenCaptureStatus;
  steps?: StartStepPosition;
}

interface AccountPreview {
  fullName: string;
  profileData: string;
  context: string;
}

// The CV and the context run to 128,000 characters each; only the opening is rendered, and the
// line clamp below does the visual cut. Sliced first so the DOM never holds the whole thing.
const PREVIEW_CHARS = 400;

/**
 * Raised before every live and mock session to confirm the account's job context fits it.
 *
 * The context is one account-wide value that outlives the interview it was written for, so a
 * set context is not a current one: a candidate moving between applications starts the next
 * interview against the last job description, and every suggestion is quietly tailored to the
 * wrong role. Nothing downstream can tell, so it is asked every time.
 *
 * The opening of each field is shown so the answer is a glance rather than a recollection. It is
 * fetched over `account:get` on open, because the app state carries only a summary.
 */
export default function ContextReminderDialog({
  open,
  onOpenChange,
  hasContext,
  onProceed,
  onEditContext,
  onCancel,
  captureStatus,
  steps,
}: ContextReminderDialogProps) {
  const t = useT();
  const { enabled: iconHidden } = useHideTaskbar();
  // A hide button goes with the row it hid; focus goes on to the start rather than to nothing.
  const proceedRef = useRef<HTMLButtonElement>(null);
  const focusProceed = () => proceedRef.current?.focus();
  // Shown for the opening if either could be seen when it opened, so hiding one turns its row into
  // a confirmation rather than taking the section away from under the pointer.
  const [captureNoticed, setCaptureNoticed] = useState(false);
  const [wasOpen, setWasOpen] = useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setCaptureNoticed(
        captureStatus !== undefined && (captureStatus !== 'protected' || !iconHidden)
      );
    }
  }
  const { appState } = useAppState();
  // Read off the state rather than the preview, so the copy is right from the first frame.
  const hasProfile = appState?.interviewConfig?.hasProfileData ?? true;
  const fallbackName = nameFromUsername(appState?.accountUsername ?? '');
  const [preview, setPreview] = useState<AccountPreview | null>(null);
  // A failed fetch hides the preview rather than leaving it on "Loading" or reading as "Not set".
  const [previewFailed, setPreviewFailed] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void getElectron()
      ?.account?.get()
      .then((result) => {
        if (cancelled) return;
        if (!result?.success || !result.data) {
          setPreviewFailed(true);
          return;
        }
        setPreviewFailed(false);
        setPreview({
          fullName: result.data.fullName,
          profileData: result.data.profileData.slice(0, PREVIEW_CHARS),
          context: result.data.context.slice(0, PREVIEW_CHARS),
        });
      })
      .catch((error) => {
        console.error('Failed to load the account preview:', error);
        if (!cancelled) setPreviewFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const copy = hasContext
    ? {
        title: t.contextReminder.setTitle,
        description: t.contextReminder.setDescription,
        edit: t.contextReminder.review,
        proceed: t.contextReminder.confirm,
      }
    : {
        title: t.contextReminder.title,
        description: hasProfile
          ? t.contextReminder.description
          : t.contextReminder.descriptionNoProfile,
        edit: t.contextReminder.edit,
        proceed: t.contextReminder.proceed,
      };

  const handleDismiss = () => {
    onOpenChange(false);
    onCancel?.();
  };

  const handleEdit = () => {
    onOpenChange(false);
    onEditContext();
  };

  const handleProceed = () => {
    onOpenChange(false);
    onProceed();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : handleDismiss())}>
      {/* Held to the window: with the capture notice it ran past 600px and lost its buttons, so
          only the preview scrolls, and the notice and the buttons stay in view. */}
      <DialogContent className="max-h-[calc(100%-2rem)] max-w-md">
        <DialogHeader className="items-center text-center sm:text-center">
          {steps && <StartSteps {...steps} />}
          {/* Room for the notice: the icon is decoration, the notice is not. */}
          {!captureNoticed && (
            <div className="mb-1 flex h-12 w-12 items-center justify-center rounded-full bg-primary/15 text-primary ring-4 ring-primary/10">
              <Briefcase className="h-6 w-6" />
            </div>
          )}
          <DialogTitle className="text-lg">{copy.title}</DialogTitle>
          <DialogDescription className="text-sm text-foreground">
            {copy.description}
          </DialogDescription>
        </DialogHeader>

        <div className="-mx-6 min-h-0 flex-1 space-y-3 overflow-y-auto px-6">
          {!previewFailed && (
            <dl className="space-y-2.5 rounded-xl bg-muted p-3.5 text-sm dark:bg-white/[0.05]">
              {/* First: it is what the dialog asks about, and with the capture notice below only the
                  opening of the preview is in view at 840x600. */}
              <PreviewRow
                label={t.profileFields.context}
                value={preview?.context}
                lines={4}
                notSet={t.contextReminder.notSet}
                loading={t.common.loading}
                highlight
              />
              <PreviewRow
                label={t.profileFields.fullName}
                // What the interview will go by: the username when no name is set.
                value={preview ? preview.fullName.trim() || fallbackName : undefined}
                lines={1}
                notSet={t.contextReminder.notSet}
                loading={t.common.loading}
              />
              <PreviewRow
                label={t.profileFields.profile}
                value={preview?.profileData}
                lines={2}
                notSet={t.contextReminder.notSet}
                loading={t.common.loading}
              />
            </dl>
          )}

          {/* Not a requirement any more, so said here, where the profile row already reads Not set:
            an interview without one runs, with answers kept general. */}
          {!hasProfile && (
            <p className="text-xs text-muted-foreground">{t.contextReminder.noProfile}</p>
          )}
          {!hasContext && <p className="text-xs text-muted-foreground">{t.contextReminder.hint}</p>}
        </div>

        {captureNoticed && captureStatus && (
          <div className="space-y-1.5">
            <CaptureNotice status={captureStatus} onHidden={focusProceed} />
            <TaskbarIconNotice hidden={iconHidden} onHidden={focusProceed} />
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={handleEdit}>
            <PenLine className="h-4 w-4" />
            {copy.edit}
          </Button>
          {/* Focused, so Enter continues: on the first button it went to Edit, which left the
              start for the account page. */}
          <Button ref={proceedRef} autoFocus onClick={handleProceed}>
            <Play className="h-4 w-4" />
            {copy.proceed}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** A screen share can see the window: said where the start is confirmed, with a way to hide it. */
function CaptureNotice({
  status,
  onHidden,
}: {
  status: ScreenCaptureStatus;
  onHidden: () => void;
}) {
  const t = useT();
  const { setEnabled } = useAllowScreenCapture();
  const tone =
    status === 'capturable'
      ? 'border-destructive/50 bg-destructive/10 text-destructive'
      : status === 'limited'
        ? 'border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-400'
        : 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400';
  const Icon =
    status === 'capturable' ? ScreenShare : status === 'limited' ? ShieldAlert : ShieldCheck;
  const title =
    status === 'capturable'
      ? t.screenCapture.capturableTitle
      : status === 'limited'
        ? t.screenCapture.limitedTitle
        : t.screenCapture.protectedLabel;
  const description =
    status === 'capturable'
      ? t.screenCapture.capturableDescription
      : status === 'limited'
        ? t.screenCapture.limitedDescription
        : t.screenCapture.protectedHint;
  return (
    <div
      role="status"
      data-capture-notice={status}
      className={cn('flex items-center gap-2.5 rounded-xl border px-3 py-2 text-sm', tone)}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="font-medium">{title}</p>
        <p className="text-xs text-foreground/80">{description}</p>
      </div>
      {status === 'capturable' && (
        <Button
          size="sm"
          variant="outline"
          className="shrink-0"
          onClick={() => {
            setEnabled(false);
            onHidden();
          }}
        >
          {t.screenCapture.hide}
        </Button>
      )}
    </div>
  );
}

/**
 * The taskbar or Dock icon, the other thing a shared screen shows: it carries the app's icon and,
 * on hover, its name. Hiding it is the `hideTaskbarWhileRunning` setting, which also keeps the
 * window on top and unminimizable, so the row says that before the button is pressed.
 */
function TaskbarIconNotice({ hidden, onHidden }: { hidden: boolean; onHidden: () => void }) {
  const t = useT();
  const { setEnabled } = useHideTaskbar();
  const copy = t.screenCapture;
  const Icon = isMac ? Dock : PanelBottom;
  return (
    <div
      role="status"
      data-taskbar-notice={hidden ? 'hidden' : 'visible'}
      className={cn(
        'flex items-center gap-2.5 rounded-xl border px-3 py-2 text-sm',
        hidden
          ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
          : 'border-destructive/50 bg-destructive/10 text-destructive'
      )}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="font-medium">
          {hidden
            ? isMac
              ? copy.dockHiddenTitle
              : copy.taskbarHiddenTitle
            : isMac
              ? copy.dockVisibleTitle
              : copy.taskbarVisibleTitle}
        </p>
        <p className="text-xs text-foreground/80">
          {hidden ? copy.iconHiddenDescription : copy.iconVisibleDescription}
        </p>
      </div>
      {!hidden && (
        <Button
          size="sm"
          variant="outline"
          className="shrink-0"
          onClick={() => {
            setEnabled(true);
            onHidden();
          }}
        >
          {copy.hideIcon}
        </Button>
      )}
    </div>
  );
}

const LINE_CLAMP = { 1: 'line-clamp-1', 2: 'line-clamp-2', 4: 'line-clamp-4' } as const;

function PreviewRow({
  label,
  value,
  lines,
  notSet,
  loading,
  highlight = false,
}: {
  label: string;
  value: string | undefined;
  lines: keyof typeof LINE_CLAMP;
  notSet: string;
  loading: string;
  /** The context is what this dialog is asking about, so it is the row that stands out. */
  highlight?: boolean;
}) {
  const text = value?.trim();
  return (
    <div className={highlight ? 'border-l-2 border-primary/60 pl-2' : undefined}>
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd
        dir="auto"
        className={`break-words ${LINE_CLAMP[lines]} ${text ? 'text-foreground' : 'italic text-muted-foreground'}`}
      >
        {value === undefined ? loading : text || notSet}
      </dd>
    </div>
  );
}

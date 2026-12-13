import ContextReminderDialog from '@/components/custom/context-reminder-dialog';
import HeadphoneNoticeDialog from '@/components/custom/headphone-notice-dialog';
import { MockInterviewSetupFields } from '@/components/custom/mock-interview-setup-fields';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useMockInterviewSetupForm } from '@/hooks/use-mock-interview-setup-form';
import { useT } from '@/i18n';
import type { MockInterviewSetup } from '@/types/mock-interview';

interface MockInterviewSetupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStart: (setup: MockInterviewSetup) => Promise<void>;
}

/**
 * The way into a mock interview, opened from the home screen's launch card - and from that card
 * alone, since starting a session is a home-screen decision. Uses the same profile and job
 * context the live assistant already reads off the account, so nothing here asks for a CV or job
 * description a second time.
 *
 * Form state (`useMockInterviewSetupForm`) and fields (`MockInterviewSetupFields`) stay split out
 * of this dialog rather than inlined. That split is what let this dialog move from the control
 * bar to the home screen, and earlier let a full-page setup screen be retired, without either of
 * them changing.
 */
export function MockInterviewSetupDialog({
  open,
  onOpenChange,
  onStart,
}: MockInterviewSetupDialogProps) {
  const t = useT();
  const form = useMockInterviewSetupForm(onStart);
  const {
    starting,
    headphoneNoticeOpen,
    setHeadphoneNoticeOpen,
    hasContext,
    contextReminderOpen,
    setContextReminderOpen,
    confirmContext,
    editContext,
    handleStartClick,
    startAfterNotice,
  } = form;

  return (
    <>
      {/* Handed off to the headphone notice rather than stacked under it. Two modal dialogs open
          at once each hold their own scroll lock and pointer-events layer, and here they would
          both unmount in the same commit as a route change - the shape that already left this app
          unclickable once with menus, which is why every menu in it is `modal={false}`.

          Only `open` is computed; this component stays mounted either way, so the form state
          lives through the notice and comes back untouched if the candidate cancels out of it. */}
      <Dialog
        open={open && !headphoneNoticeOpen && !contextReminderOpen}
        onOpenChange={onOpenChange}
      >
        {/* Only the fields scroll. The buttons used to scroll away with them at the minimum window
            size, leaving a form with no visible way to start. */}
        <DialogContent className="max-h-[calc(100%-2rem)] max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t.mock.setup.title}</DialogTitle>
            <DialogDescription>{t.mock.setup.description}</DialogDescription>
          </DialogHeader>

          <div className="-mx-6 min-h-0 flex-1 overflow-y-auto px-6">
            <MockInterviewSetupFields form={form} />
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              {t.common.cancel}
            </Button>
            <Button onClick={handleStartClick} disabled={starting}>
              {starting ? t.mock.setup.starting : t.mock.setup.start}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* No onCancel: backing out returns to the setup form, which stays mounted underneath. */}
      <ContextReminderDialog
        open={contextReminderOpen}
        onOpenChange={setContextReminderOpen}
        hasContext={hasContext}
        onProceed={confirmContext}
        // The setup dialog is closed with it, or it would reopen in the commit that leaves home.
        onEditContext={() => {
          onOpenChange(false);
          editContext();
        }}
      />

      <HeadphoneNoticeDialog
        open={headphoneNoticeOpen}
        onOpenChange={setHeadphoneNoticeOpen}
        onProceed={() => void startAfterNotice()}
        variant="mock"
      />
    </>
  );
}

import { Headphones, MicOff, Volume2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useT } from '@/i18n';

interface HeadphoneNoticeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onProceed: () => void;
  /**
   * Backing out, by any of the three routes out of a Radix dialog that are not the primary
   * button: Cancel, Esc, and a click on the overlay. Separate from `onOpenChange(false)`, which
   * proceeding also goes through - a caller that treated closing as cancelling would run both
   * halves on the one path where the user said yes.
   */
  onCancel?: () => void;
  /**
   * Which capture pipeline this session runs, since the two fail differently on speakers and the
   * copy below is specific to the mechanism, not just "sounds better with headphones":
   *
   * `live` (default) - the interviewer is captured over loopback of the system's render endpoint,
   * so on speakers the microphone hears the same words a fraction of a second later. That echo
   * arrives as `Self` speech, and `sendHeldWhenReady` in `transcript.service.ts` takes it for the
   * candidate answering and holds back or drops the suggestion for the question that was just
   * asked - silently, at the moment the candidate needs it. See #111.
   *
   * `mock` - a mock interview never captures loopback at all (see
   * `mock-transcription.service.ts`); the AI's own question comes out of the speakers instead,
   * and `mock-tts.service.ts`'s mic gate mutes the candidate's track for the duration plus a tail
   * covering room reverb. On speakers the residual failure is narrower - the tail of the
   * question's echo landing at the start of the transcribed answer, not a suppressed suggestion -
   * so the copy names that instead of borrowing the live session's mechanism.
   */
  variant?: 'live' | 'mock';
}

/**
 * Ask for headphones before the session opens.
 *
 * There is no reliable way to detect this from the renderer - `enumerateDevices()` reports what
 * exists, not what the sound is coming out of - so the user's own answer is the only signal
 * available, and it is asked for rather than guessed at.
 *
 * Shown before every session, deliberately with no "don't show again" - whether the call is on
 * speakers is a property of the machine and the meeting, not a setting, and it can change between
 * any two sessions on the same install. A permanent silence option contradicted that: the one
 * fact this dialog exists to establish was the one fact a stale tick could no longer speak to.
 */
export default function HeadphoneNoticeDialog({
  open,
  onOpenChange,
  onProceed,
  onCancel,
  variant = 'live',
}: HeadphoneNoticeDialogProps) {
  const t = useT();

  // Proceeding closes through `onOpenChange` directly, so it never passes through here - Radix
  // does not call back for a close the caller made itself.
  const handleDismiss = () => {
    onOpenChange(false);
    onCancel?.();
  };

  const handleProceed = () => {
    onOpenChange(false);
    onProceed();
  };

  const copy = {
    description: t.headphoneNotice.description,
    rows:
      variant === 'mock'
        ? [
            { icon: <Volume2 className="h-4 w-4" />, text: t.headphoneNotice.mockSpeakers },
            { icon: <MicOff className="h-4 w-4" />, text: t.headphoneNotice.mockConsequence },
          ]
        : [
            { icon: <Volume2 className="h-4 w-4" />, text: t.headphoneNotice.liveSpeakers },
            { icon: <MicOff className="h-4 w-4" />, text: t.headphoneNotice.liveConsequence },
          ],
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : handleDismiss())}>
      <DialogContent className="max-w-sm border-destructive/50">
        <DialogHeader className="items-center text-center sm:text-center">
          <div className="mb-1 flex h-14 w-14 items-center justify-center rounded-full bg-destructive/15 text-destructive ring-4 ring-destructive/10">
            <Headphones className="h-7 w-7" />
          </div>
          <DialogTitle className="text-lg">{t.headphoneNotice.title}</DialogTitle>
          <DialogDescription className="text-sm text-foreground">
            {copy.description}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 rounded-md border border-destructive/40 bg-destructive/10 p-3">
          {copy.rows.map((row, i) => (
            <NoticeRow key={i} icon={row.icon} text={row.text} />
          ))}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={handleDismiss}>
            {t.common.cancel}
          </Button>
          <Button onClick={handleProceed}>
            <Headphones className="h-4 w-4" />
            {t.headphoneNotice.proceed}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function NoticeRow({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 text-destructive">{icon}</div>
      <p className="flex-1 text-sm font-medium text-foreground">{text}</p>
    </div>
  );
}

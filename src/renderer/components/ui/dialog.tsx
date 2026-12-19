import * as DialogPrimitive from '@radix-ui/react-dialog';
import { XIcon } from 'lucide-react';
import * as React from 'react';

import { useMainContainer } from '@/hooks/use-main-container';
import { useT } from '@/i18n';
import { cn } from '@/lib/utils';

function Dialog({ ...props }: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogTrigger({ ...props }: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

interface DialogPortalProps extends React.ComponentProps<typeof DialogPrimitive.Portal> {
  /**
   * optional target element to render the portal into; if omitted the
   * nearest enclosing `MainContainerContext` value will be used, and
   * otherwise `document.body`.
   */
  container?: Element | null;
}

function DialogPortal({ container, ...props }: DialogPortalProps) {
  const ctx = useMainContainer();
  const target = container ?? ctx ?? undefined;

  return <DialogPrimitive.Portal data-slot="dialog-portal" container={target} {...props} />;
}

function DialogClose({ ...props }: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  const container = useMainContainer();
  const pos = container ? 'absolute' : 'fixed';

  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
        pos,
        'inset-0 z-50 bg-black/45 backdrop-blur-sm',
        className
      )}
      {...props}
    />
  );
}

interface DialogContentProps extends React.ComponentProps<typeof DialogPrimitive.Content> {
  showCloseButton?: boolean;
  /** container element for the portal; overrides context */
  container?: Element | null;
}

/**
 * The titlebar's window buttons stay usable while a dialog is open (they opt back in to pointer
 * events, which a modal turns off on the page), and pressing one is not a click outside: that
 * would dismiss the dialog, and cancel a start, to minimize the window.
 */
function fromTitlebar(event: { target: EventTarget | null }) {
  return event.target instanceof Element && event.target.closest('#titlebar') !== null;
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  container,
  onInteractOutside,
  ...props
}: DialogContentProps) {
  const t = useT();
  const ctxContainer = useMainContainer();
  const pos = (container ?? ctxContainer) ? 'absolute' : 'fixed';

  return (
    <DialogPortal container={container} data-slot="dialog-portal">
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          'surface-overlay data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
          pos,
          'top-[50%] left-[50%] z-50 flex flex-col w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] gap-5 rounded-3xl p-6 duration-200 sm:max-w-lg',
          className
        )}
        onInteractOutside={(event) => {
          if (fromTitlebar(event)) {
            event.preventDefault();
            return;
          }
          onInteractOutside?.(event);
        }}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close
            data-slot="dialog-close"
            className="text-muted-foreground absolute top-3 right-3 flex size-7 items-center justify-center rounded-full bg-muted transition-colors hover:bg-accent dark:bg-white/[0.07] dark:hover:bg-white/[0.12] hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus:outline-hidden disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4"
          >
            <XIcon />
            <span className="sr-only">{t.common.close}</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-header"
      className={cn('flex flex-col gap-1.5 text-center sm:text-left', className)}
      {...props}
    />
  );
}

function DialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn('flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', className)}
      {...props}
    />
  );
}

function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn('text-lg leading-none font-semibold tracking-tight', className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn('text-muted-foreground text-sm', className)}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};

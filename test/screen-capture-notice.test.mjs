/**
 * The screen capture notice is renderer code, so these are source-level checks in the shape of
 * `interview-lock.test.mjs`. Stealth no longer hides the window from capture - the
 * `allowScreenCapture` setting alone does - so the warning before a live start and the badge
 * during one are the only things telling the candidate a screen share can see the app. Dropping
 * either is silent: nothing fails, the window simply shows up on the share. The taskbar or Dock
 * icon is the other thing a shared screen shows, so it is said in the same two places.
 */
import { codeOnly, createChecker, readSource } from './helpers.mjs';

export async function run() {
  const { check, failures } = createChecker('screen-capture-notice');

  const read = (path) => codeOnly(readSource(new URL(path, import.meta.url)));
  const panel = read('../src/renderer/components/custom/control-panel/index.tsx');
  const status = read('../src/renderer/components/custom/status-panel.tsx');
  const hook = read('../src/renderer/hooks/use-screen-capture-status.ts');

  check(
    'the status is capturable whenever capture is allowed',
    /if \(enabled\) return 'capturable'/.test(hook)
  );
  check('only Windows is reported as protected', /isWindows \? 'protected' : 'limited'/.test(hook));

  // Said on the first dialog of the start rather than a dialog of its own after it.
  const flow = read('../src/renderer/components/custom/live-start-flow.tsx');
  const reminder = read('../src/renderer/components/custom/context-reminder-dialog.tsx');
  check(
    'the live start hands the capture status to its first dialog, whose cancel backs out',
    /<ContextReminderDialog[\s\S]*?captureStatus=\{captureStatus\}[\s\S]*?onCancel=\{cancel\}/.test(
      flow
    )
  );
  check(
    'a window that can be captured is said, with a way to hide it',
    /captureStatus !== undefined && \(captureStatus !== 'protected' \|\| !iconHidden\)/.test(
      reminder
    ) &&
      reminder.includes('<CaptureNotice status={captureStatus} onHidden={focusProceed} />') &&
      /setEnabled\(false\);\s*onHidden\(\);/.test(reminder)
  );
  check(
    'a visible taskbar or Dock icon is said beside it, with a way to hide it',
    reminder.includes('<TaskbarIconNotice hidden={iconHidden} onHidden={focusProceed} />') &&
      /setEnabled\(true\);\s*onHidden\(\);/.test(reminder) &&
      reminder.includes('const { enabled: iconHidden } = useHideTaskbar();')
  );
  check(
    'hiding either moves focus on to the start, not to nothing',
    reminder.includes('<Button ref={proceedRef} autoFocus onClick={handleProceed}>')
  );

  const badge = read('../src/renderer/components/custom/screen-capture-badge.tsx');
  check(
    'the badge renders the protected state rather than nothing',
    !/status === 'protected'\) return null/.test(badge) && badge.includes('protectedLabel')
  );

  check(
    'the bar badge turns red for a visible icon, the stealth panel leaves the icon out',
    badge.includes("const iconShown = variant === 'bar' && !hideTaskbar;") &&
      /iconShown && status !== 'capturable'\s*\?\s*\{[\s\S]*?text-destructive/.test(badge)
  );

  // The setting page words both as hiding, on when hidden; the stored key keeps its old sense.
  const field = read('../src/renderer/components/custom/settings/hide-from-capture-field.tsx');
  check(
    'the capture switch is on when the window is hidden, like the taskbar switch',
    field.includes('checked={!allowed}') &&
      field.includes('onCheckedChange={(hide) => setAllowed(!hide)}')
  );

  check('the control bar shows the capture badge', panel.includes('<ScreenCaptureBadge'));
  check('the stealth status panel shows the capture badge', status.includes('<ScreenCaptureBadge'));

  return failures;
}

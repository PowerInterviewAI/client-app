/**
 * The screen capture notice is renderer code, so these are source-level checks in the shape of
 * `interview-lock.test.mjs`. Stealth no longer hides the window from capture - the
 * `allowScreenCapture` setting alone does - so the warning before a live start and the badge
 * during one are the only things telling the candidate a screen share can see the app. Dropping
 * either is silent: nothing fails, the window simply shows up on the share.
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

  const flow = read('../src/renderer/components/custom/live-start-flow.tsx');
  const start = flow.indexOf('const afterContext');
  const startBody = flow.slice(start, flow.indexOf('const afterCapture'));
  check('a live start is found', start !== -1);
  check(
    'a capturable window opens the notice instead of starting',
    startBody.includes("captureStatus === 'protected'") && startBody.includes("setStep('capture')")
  );
  check(
    'cancelling the capture notice backs out of the start',
    /<ScreenCaptureNoticeDialog[\s\S]*?onCancel=\{cancel\}/.test(flow)
  );

  const badge = read('../src/renderer/components/custom/screen-capture-badge.tsx');
  check(
    'the badge renders the protected state rather than nothing',
    !/status === 'protected'\) return null/.test(badge) && badge.includes('protectedLabel')
  );

  check('the control bar shows the capture badge', panel.includes('<ScreenCaptureBadge'));
  check('the stealth status panel shows the capture badge', status.includes('<ScreenCaptureBadge'));

  return failures;
}

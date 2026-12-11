/**
 * Window opacity: the stealth level in stealth, the live setting while an interview runs, and
 * opaque otherwise.
 *
 * Opacity used to be set in two places, entering and leaving stealth, and only there - so it had
 * no notion of a session. The live setting adds one, and the failure it invites is a window left
 * at a level that belonged to a state it has already left: still see-through on the home screen
 * after the interview, or at the live level inside stealth. One rule in one function is what this
 * pins, together with the value guard, since a stored 0 would be a window nobody can see to fix.
 */
import { createChecker, loadMain } from './helpers.mjs';

export async function run() {
  const { check, failures } = createChecker('live-opacity');

  const { resolveLiveOpacity } = await loadMain('utils/opacity.js');
  const { configStore } = await loadMain('store/config.store.js');
  const windowControl = await loadMain('services/window-control.service.js');
  const { appStateService } = await loadMain('services/app-state.service.js');
  const { RunningState } = await loadMain('types/app-state.js');
  const { STEALTH_OPACITY_LEVELS, LIVE_OPACITY_DEFAULT } = await loadMain('consts.js');

  // The value guard.
  check('default is 0.95', LIVE_OPACITY_DEFAULT === 0.95 && resolveLiveOpacity(undefined) === 0.95);
  check(
    'snaps to the 0.05 grid',
    resolveLiveOpacity(0.34) === 0.35 &&
      resolveLiveOpacity(0.66) === 0.65 &&
      resolveLiveOpacity(0.71) === 0.7
  );
  check('no float drift', resolveLiveOpacity(0.05 * 13) === 0.65);
  check('never below 0.1', resolveLiveOpacity(0) === 0.1 && resolveLiveOpacity(-3) === 0.1);
  check('never above 1', resolveLiveOpacity(5) === 1);
  check(
    'garbage reads as the default',
    resolveLiveOpacity('x') === 0.95 && resolveLiveOpacity(NaN) === 0.95
  );

  const original = configStore.getConfig().liveOpacity;
  check('a fresh install reads the default', original === 0.95);
  configStore.updateConfig({ liveOpacity: 0 });
  check('a stored 0 is read back as 0.1', configStore.getConfig().liveOpacity === 0.1);

  // The pre-rename stealth key is read forward, and a write retires it.
  const store = configStore.store;
  store.delete('window.stealthOpacity');
  store.set('window.opacityLevel', 0.5);
  check('the old stealth key is read forward', configStore.getStealthOpacity() === 0.5);
  configStore.setStealthOpacity(0.9);
  check(
    'writing the new key retires the old one',
    store.get('window.opacityLevel') === undefined && configStore.getStealthOpacity() === 0.9
  );
  store.delete('window.stealthOpacity');
  check('no stored level reads the default', configStore.getStealthOpacity() === 0.73);

  // The window.
  const applied = [];
  windowControl.setWindowReference({
    isDestroyed: () => false,
    on: () => {},
    setAlwaysOnTop: () => {},
    setSkipTaskbar: () => {},
    setWindowButtonVisibility: () => {},
    setMinimizable: () => {},
    moveTop: () => {},
    setVisibleOnAllWorkspaces: () => {},
    setIgnoreMouseEvents: () => {},
    setFocusable: () => {},
    setContentProtection: () => {},
    setOpacity: (value) => applied.push(value),
    isMinimized: () => false,
    isVisible: () => true,
    restore: () => {},
    webContents: { send: () => {} },
  });
  const start = () => appStateService.updateState({ runningState: RunningState.Running });
  const stop = () => appStateService.updateState({ runningState: RunningState.Idle });
  windowControl.setLiveOpacity(0.7);

  check('idle is opaque', applied.at(-1) === 1);
  start();
  check('a running interview takes the live setting', applied.at(-1) === 0.7);
  windowControl.setLiveOpacity(0.4);
  check('a changed setting applies mid-interview', applied.at(-1) === 0.4);

  const before = applied.length;
  windowControl.refreshWindowSurfaces();
  check('an unchanged level is not re-issued', applied.length === before);

  windowControl.enableStealth();
  check('stealth takes the stealth level, not the live one', applied.at(-1) === 0.73);
  windowControl.cycleStealthOpacity();
  check(
    'the hotkey moves to the next stealth level',
    applied.at(-1) === STEALTH_OPACITY_LEVELS[3] && configStore.getStealthOpacity() === 0.9
  );
  windowControl.cycleStealthOpacity();
  check('and wraps to the lowest', applied.at(-1) === STEALTH_OPACITY_LEVELS[0]);

  windowControl.disableStealth();
  check('leaving stealth mid-interview returns to the live level', applied.at(-1) === 0.4);

  const outside = applied.length;
  windowControl.cycleStealthOpacity();
  check('out of stealth the hotkey changes nothing', applied.length === outside);

  stop();
  check('the interview ending makes the window opaque again', applied.at(-1) === 1);

  windowControl.setLiveOpacity(0.2);
  check('the setting does not apply at idle', applied.at(-1) === 1);

  store.delete('window.stealthOpacity');
  configStore.updateConfig({ liveOpacity: original });
  windowControl.setLiveOpacity(original);
  return failures;
}

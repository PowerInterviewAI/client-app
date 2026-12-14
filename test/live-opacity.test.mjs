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
  const { STEALTH_OPACITY_LEVELS, LIVE_OPACITY_DEFAULT, LIVE_OPACITY_LEVELS } =
    await loadMain('consts.js');

  // The value guard.
  check('default is 0.8', LIVE_OPACITY_DEFAULT === 0.8 && resolveLiveOpacity(undefined) === 0.8);
  check(
    'the levels are 20% steps up to fully opaque',
    LIVE_OPACITY_LEVELS.join() === '0.2,0.4,0.6,0.8,1'
  );
  check(
    'a value between levels rounds down to the one below',
    resolveLiveOpacity(0.34) === 0.2 &&
      resolveLiveOpacity(0.66) === 0.6 &&
      resolveLiveOpacity(0.98) === 0.8
  );
  check('a level is kept as it is', resolveLiveOpacity(0.6) === 0.6 && resolveLiveOpacity(1) === 1);
  check('the old 95% default reads as 80%', resolveLiveOpacity(0.95) === 0.8);
  check('never below 0.2', resolveLiveOpacity(0) === 0.2 && resolveLiveOpacity(-3) === 0.2);
  check('never above 1', resolveLiveOpacity(5) === 1);
  check(
    'garbage reads as the default',
    resolveLiveOpacity('x') === 0.8 && resolveLiveOpacity(NaN) === 0.8
  );

  const original = configStore.getConfig().liveOpacity;
  check('a fresh install reads the default', original === 0.8);
  configStore.updateConfig({ liveOpacity: 0 });
  check('a stored 0 is read back as 0.2', configStore.getConfig().liveOpacity === 0.2);

  // The pre-rename stealth key is read forward, and a write retires it.
  const store = configStore.store;
  store.delete('window.stealthOpacity');
  store.set('window.opacityLevel', 0.6);
  check('the old stealth key is read forward', configStore.getStealthOpacity() === 0.6);
  configStore.setStealthOpacity(0.4);
  check(
    'writing the new key retires the old one',
    store.get('window.opacityLevel') === undefined && configStore.getStealthOpacity() === 0.4
  );
  configStore.setStealthOpacity(0.55);
  check(
    "an older build's level rounds down onto the current ones",
    configStore.getStealthOpacity() === 0.4
  );
  configStore.setStealthOpacity(0.35);
  check(
    'the old most see-through 35% stays at least as see-through',
    configStore.getStealthOpacity() === 0.2
  );
  configStore.setStealthOpacity(1);
  check('opaque is never a stealth level', configStore.getStealthOpacity() === 0.8);
  configStore.setStealthOpacity(0.95);
  check('the old 95% top is read as the new 80% top', configStore.getStealthOpacity() === 0.8);
  store.delete('window.stealthOpacity');
  check('no stored level reads the default', configStore.getStealthOpacity() === 0.8);
  check(
    'the stealth levels are 80, 60, 40 and 20%',
    STEALTH_OPACITY_LEVELS.join() === '0.8,0.6,0.4,0.2'
  );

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
  windowControl.setLiveOpacity(0.6);

  check('idle is opaque', applied.at(-1) === 1);
  start();
  check('a running interview takes the live setting', applied.at(-1) === 0.6);
  windowControl.setLiveOpacity(0.4);
  check('a changed setting applies mid-interview', applied.at(-1) === 0.4);

  const before = applied.length;
  windowControl.refreshWindowSurfaces();
  check('an unchanged level is not re-issued', applied.length === before);

  windowControl.enableStealth();
  check('stealth takes the stealth level, not the live one', applied.at(-1) === 0.8);
  windowControl.cycleStealthOpacity();
  check(
    'the hotkey steps down 20%',
    applied.at(-1) === 0.6 && configStore.getStealthOpacity() === 0.6
  );
  for (let i = 2; i < STEALTH_OPACITY_LEVELS.length; i++) windowControl.cycleStealthOpacity();
  check('down to the lowest', applied.at(-1) === 0.2);
  windowControl.cycleStealthOpacity();
  check('and wraps back to the top', applied.at(-1) === 0.8);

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

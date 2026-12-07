import { app, BrowserWindow, dialog, screen } from 'electron';

import {
  CAPTURE_PROTECTION_SETTLE_MS,
  MIN_HEIGHT,
  MIN_WIDTH,
  RAISE_INTERVAL_MS,
  STEALTH_OPACITY_LEVELS,
} from '../consts.js';
import { configStore } from '../store/config.store.js';
import { RunningState } from '../types/app-state.js';
import { isMockInterviewSessionActive } from '../types/mock-interview.js';
import { uiStrings } from '../utils/ui-strings.js';
import { appStateService } from './app-state.service.js';
import { pushNotificationService } from './push-notification.service.js';

const isMac = process.platform === 'darwin';

// macOS ignores a Dock call made within one second of the previous one, so a quick stealth
// toggle can silently leave the icon in the wrong state. 1100ms is the documented workaround.
const DOCK_RATE_LIMIT_MS = 1100;

// Levels from 'floating' to 'status' put the window *below* the Dock on macOS and below the
// taskbar on Windows, which is not what "on top" means here - the window has to sit over a
// video call that may itself be fullscreen. 'screen-saver' is the first level above both, and
// Apple only discourages going higher than one above it.
const ALWAYS_ON_TOP_LEVEL = 'screen-saver' as const;

// Global reference to the main window
let win: BrowserWindow | null = null;
let _stealth = configStore.getStealth();

// Cached so the window events that run applySurfaceVisibility do not hit the disk each time.
let _hideTaskbarWhileRunning = readHideTaskbarSetting();
let _allowScreenCapture = readAllowScreenCaptureSetting();
let _liveOpacity = readLiveOpacitySetting();
let _stealthOpacity = configStore.getStealthOpacity();

// While surfaces are hidden the window is re-raised on this interval, since something else
// (a call app, a fullscreen share) can still end up above it.
let raiseTimer: NodeJS.Timeout | null = null;

// Last minimizable state we asked for. Changing it alters the window style, which on Windows
// makes the shell re-add the taskbar button, so it is only touched on a real change.
let minimizableApplied: boolean | null = null;

// Last content-protection state we asked for, so window events do not re-issue it.
let contentProtectionApplied: boolean | null = null;

// Last opacity we asked for. On Windows a change below 1 adds the layered window style and a
// return to 1 drops it, which re-registers the taskbar button, so it is only touched on a change.
let opacityApplied: number | null = null;

// The app's own screenshots in flight. Each one protects the window for its duration, whatever
// the setting says, so a capturable window does not end up in the image sent to the model.
let ownCaptures = 0;

// Last z-order state we asked for. `null` means nothing has been applied to this window yet,
// which is what makes the first call after a window is registered always go through.
let alwaysOnTopApplied: boolean | null = null;

// Last Dock state we asked macOS for, and when. `null` means nothing has been applied yet.
let dockVisible: boolean | null = null;
let lastDockCallAt = 0;
let dockRecheckTimer: NodeJS.Timeout | null = null;

function readHideTaskbarSetting(): boolean {
  try {
    return configStore.getConfig().hideTaskbarWhileRunning === true;
  } catch (e) {
    console.warn('Failed to read hideTaskbarWhileRunning:', e);
    return false;
  }
}

function readLiveOpacitySetting(): number {
  try {
    return configStore.getConfig().liveOpacity;
  } catch (e) {
    console.warn('Failed to read liveOpacity:', e);
    return 1;
  }
}

function readAllowScreenCaptureSetting(): boolean {
  try {
    return configStore.getConfig().allowScreenCapture === true;
  } catch (e) {
    console.warn('Failed to read allowScreenCapture:', e);
    return false;
  }
}

// helper: return the display the window mostly occupies (fallback to primary)
function getCurrentDisplay(): Electron.Display {
  if (win && !win.isDestroyed()) {
    try {
      const b = win.getBounds();
      const d = screen.getDisplayMatching(b);
      if (d) return d;
    } catch {
      // fall through
    }
  }
  return screen.getPrimaryDisplay();
}

// Ensure stealth is disabled by default on load
try {
  configStore.setStealth(false);
  _stealth = false;
} catch (e) {
  console.warn('Failed to reset stealth state:', e);
}

export type WindowPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'middle-left'
  | 'center'
  | 'middle-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export type ResizeDirection = 'up' | 'down' | 'left' | 'right';

interface WindowBounds {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}

/**
 * A save dialog owned by the main window. Unowned, it opens as an ordinary window and sits under
 * the main window whenever that is pinned on top, out of reach until the pin is released.
 */
export function showSaveDialog(
  options: Electron.SaveDialogOptions
): Promise<Electron.SaveDialogReturnValue> {
  if (win && !win.isDestroyed()) return dialog.showSaveDialog(win, options);
  return dialog.showSaveDialog(options);
}

/**
 * Set the window reference for all control functions
 */
export function setWindowReference(window: BrowserWindow): void {
  win = window;

  // The tracked z-order belongs to the previous window, not this one. Carrying it over would
  // read the first real call as a no-op and leave the new window unpinned.
  alwaysOnTopApplied = null;
  minimizableApplied = null;
  contentProtectionApplied = null;
  opacityApplied = null;
  stopRaiseTimer();

  // The shell re-registers the taskbar button whenever the window is re-shown or re-shaped, and
  // most of those paths are not ours to intercept - Alt+Tab restoring a minimized window, for one.
  // Re-assert on the events instead of at every call site.
  if (typeof window.on === 'function') {
    window.on('show', applySurfaceVisibility);
    window.on('restore', applySurfaceVisibility);
    window.on('maximize', applySurfaceVisibility);
    window.on('unmaximize', applySurfaceVisibility);
    window.on('closed', stopRaiseTimer);
  }

  applySurfaceVisibility();
}

/**
 * Retrieve the current main BrowserWindow reference (may be null)
 */
export function getWindowReference(): BrowserWindow | null {
  return win;
}

/** Whether the assistant is mid-session. Defaults to false if state is somehow unreadable. */
function isAssistantRunning(): boolean {
  try {
    return appStateService.getState().runningState === RunningState.Running;
  } catch (e) {
    console.warn('Failed to read running state:', e);
    return false;
  }
}

/**
 * Whether the app should be keeping itself off the surfaces a screen share exposes, and pinned
 * above the call.
 *
 * Two independent inputs, either of which is enough. Stealth is the explicit request for it.
 * A running assistant is the implicit one, but only when the user opted in with
 * `hideTaskbarWhileRunning`: otherwise the window is an ordinary one, icon and z-order included.
 * The two are not nested - leaving stealth mid-session with the setting on must not hand the
 * taskbar button back.
 */
function shouldHideSurfaces(): boolean {
  return _stealth || (_hideTaskbarWhileRunning && isAssistantRunning());
}

/**
 * Minimize is unavailable whenever the setting is on (even at idle, so there is no gap around a
 * session) and in stealth: with the taskbar button gone there is nothing to restore from.
 */
export function canMinimize(): boolean {
  return !_stealth && !_hideTaskbarWhileRunning;
}

/**
 * Whether the window is hidden from other apps' screen capture. The setting alone decides it -
 * stealth does not, because protection is not something the app can promise: on macOS,
 * ScreenCaptureKit recorders ignore it by design. The renderer warns before a live session and
 * shows the state during one instead of implying stealth makes the window invisible.
 */
function shouldProtectContent(): boolean {
  return ownCaptures > 0 || !_allowScreenCapture;
}

/**
 * Run the app's own screen capture with the window protected. The user allowing capture is about
 * other apps seeing the window; the action-suggestion screenshot exists to show the model what is
 * *behind* it, and with the window in the image it can cover the question and feed the model its
 * own earlier answers.
 */
export async function withContentProtection<T>(capture: () => Promise<T>): Promise<T> {
  ownCaptures++;
  try {
    const before = contentProtectionApplied;
    applyContentProtection();
    if (before === false && contentProtectionApplied === true) {
      await new Promise((resolve) => setTimeout(resolve, CAPTURE_PROTECTION_SETTLE_MS));
    }
    return await capture();
  } finally {
    ownCaptures--;
    applyContentProtection();
  }
}

/** Apply a changed `allowScreenCapture` setting to the live window. */
export function setAllowScreenCapture(value: boolean): void {
  _allowScreenCapture = value;
  applySurfaceVisibility();
}

function applyContentProtection(): void {
  if (!win || win.isDestroyed()) return;
  const enabled = shouldProtectContent();
  if (contentProtectionApplied === enabled) return;
  try {
    if (typeof win.setContentProtection === 'function') win.setContentProtection(enabled);
    contentProtectionApplied = enabled;
  } catch (e) {
    console.warn('setContentProtection failed:', e);
  }
}

/**
 * The window's opacity: the stealth level in stealth, the live setting while an interview runs,
 * and opaque otherwise - the home screen, the settings and a mock interview are read, not
 * overlaid on a call. One rule for every path, so a session ending or stealth turning off cannot
 * leave the window at a level that belonged to a state it has left.
 */
function targetOpacity(): number {
  if (_stealth) return _stealthOpacity;
  if (isAssistantRunning()) return _liveOpacity;
  return 1;
}

function applyOpacity(): void {
  if (!win || win.isDestroyed()) return;
  const opacity = targetOpacity();
  if (opacityApplied === opacity) return;
  try {
    // Linux has no window opacity in Electron; this is a no-op there.
    win.setOpacity(opacity);
    opacityApplied = opacity;
  } catch (e) {
    console.warn('setOpacity failed:', e);
  }
}

/** Apply a changed `liveOpacity` setting to the live window. */
export function setLiveOpacity(value: number): void {
  _liveOpacity = value;
  applySurfaceVisibility();
}

/** Apply a changed `hideTaskbarWhileRunning` setting to the live window. */
export function setHideTaskbarWhileRunning(value: boolean): void {
  _hideTaskbarWhileRunning = value;
  refreshWindowSurfaces();
}

function applyMinimizable(): void {
  if (!win || win.isDestroyed()) return;
  const allowed = canMinimize();
  if (minimizableApplied === allowed) return;
  try {
    win.setMinimizable(allowed);
    minimizableApplied = allowed;
    // Only the setting, not stealth: restore() activates the window, which must not pull focus
    // out of a call. A window minimized before stealth is brought back by restoreWindow().
    if (!allowed && !_stealth && win.isMinimized()) win.restore();
  } catch (e) {
    console.warn('setMinimizable failed:', e);
  }
}

function stopRaiseTimer(): void {
  if (!raiseTimer) return;
  clearInterval(raiseTimer);
  raiseTimer = null;
}

function syncRaiseTimer(hidden: boolean): void {
  if (!hidden) {
    stopRaiseTimer();
    return;
  }
  if (raiseTimer) return;
  raiseTimer = setInterval(() => {
    if (!win || win.isDestroyed() || !win.isVisible() || win.isMinimized()) return;
    try {
      // moveTop does not take focus and does not re-register the taskbar button, unlike
      // re-issuing setAlwaysOnTop.
      win.moveTop();
    } catch (e) {
      console.warn('moveTop failed:', e);
    }
  }, RAISE_INTERVAL_MS);
  raiseTimer.unref?.();
}

/**
 * Put the taskbar button, the macOS Dock icon and the window's z-order in step with
 * `shouldHideSurfaces()`: present and unpinned when idle out of stealth, gone and pinned on top
 * otherwise, where a labelled button or Dock icon is the first thing a shared screen gives the
 * app away with.
 *
 * This cannot be set once and left alone. Hiding the taskbar button is registration state
 * (`ITaskbarList::DeleteTab` on Windows), not a window style, and the shell re-adds the button
 * when the window's styles change underneath it - which is exactly what toggling stealth does
 * through `setFocusable` and the z-order level. Anything that reshapes or re-shows the window
 * has to call this afterwards.
 */
function applySurfaceVisibility(): void {
  const hidden = shouldHideSurfaces();

  if (win && !win.isDestroyed()) {
    // Ahead of setSkipTaskbar like the other window mutations, in case the shell re-registers.
    applyContentProtection();

    // A style change on Windows (the layered flag), so before setSkipTaskbar as well.
    applyOpacity();

    // Style change, so before setSkipTaskbar for the same reason as the z-order below.
    applyMinimizable();

    // Z-order first. Changing it re-registers the window with the shell and hands the taskbar
    // button back, so setSkipTaskbar below has to be the one that runs last of the two.
    applyAlwaysOnTop(hidden);

    try {
      win.setSkipTaskbar(hidden);
    } catch (e) {
      console.warn('setSkipTaskbar failed:', e);
    }

    syncRaiseTimer(hidden);

    // `titleBarStyle: 'hidden'` draws the traffic lights as native chrome, independent of
    // setSkipTaskbar/the Dock icon - they stay on screen in stealth mode unless hidden here too.
    //
    // Keyed to stealth alone, not `hidden`. A merely running window is still focusable and
    // interactive, so taking its close and minimise buttons away would strand the user.
    if (isMac) {
      try {
        win.setWindowButtonVisibility(!_stealth);
      } catch (e) {
        console.warn('setWindowButtonVisibility failed:', e);
      }
    }
  }

  if (isMac) applyDockVisibility();
}

/**
 * Pin the window above other windows, or release it.
 *
 * `setVisibleOnAllWorkspaces` is the other half on macOS: a window that is merely always-on-top
 * still disappears when the user switches to a fullscreen Space, which is how most people run a
 * video call - so without `visibleOnFullScreen` the pin does nothing in the case it exists for.
 * Both are released together; leaving the window on every Space after a session is over would
 * follow the user around their desktop.
 *
 * No-op calls are skipped, for the same reason `applyDockVisibility` skips them. Window events
 * (show, restore, maximize) run through here too, and re-issuing the pin is not free or even
 * invisible: on Windows it re-raises the window to the front of the topmost band, and on macOS
 * Electron re-runs the whole level lookup and the Cocoa call with no early return of its own.
 */
function applyAlwaysOnTop(pinned: boolean): void {
  if (!win || win.isDestroyed()) return;
  if (alwaysOnTopApplied === pinned) return;

  try {
    if (pinned) {
      win.setAlwaysOnTop(true, ALWAYS_ON_TOP_LEVEL);
    } else {
      win.setAlwaysOnTop(false);
    }
  } catch (e) {
    console.warn('setAlwaysOnTop with level failed:', e);
    // Fall back to plain always-on-top if the level is not supported on this platform.
    try {
      win.setAlwaysOnTop(pinned);
    } catch (e) {
      console.warn('setAlwaysOnTop failed:', e);
    }
  }

  try {
    if (typeof win.setVisibleOnAllWorkspaces === 'function') {
      win.setVisibleOnAllWorkspaces(pinned, { visibleOnFullScreen: pinned });
    }
  } catch (e) {
    console.warn('setVisibleOnAllWorkspaces failed:', e);
  }

  alwaysOnTopApplied = pinned;
}

/**
 * Re-apply the window surfaces after something other than a stealth toggle changed the inputs.
 *
 * Exported for `appStateService`, which owns the running state: the assistant starting or
 * stopping moves `shouldHideSurfaces()` without going through `enableStealth`/`disableStealth`.
 */
export function refreshWindowSurfaces(): void {
  // Stealth does not outlive the session it was entered for. It is a live-call control - see
  // `stealthUnavailableReason()` - so a run that ends takes it with it, and this is the one place
  // every ending passes through. Left to the renderer's stop path alone it would be one of
  // several: the stop hotkey, a teardown decided in main, a session that ends while the window is
  // hidden. Any of those missing it leaves the app click-through, off the taskbar
  // and unfocusable, with no interview on screen to explain why and only a global hotkey out.
  if (_stealth && !isAssistantRunning()) {
    // Applies the surfaces itself, so returning here is not skipping that.
    disableStealth();
    return;
  }

  applySurfaceVisibility();
}

/**
 * macOS counterpart of the taskbar button. An accessory app has no Dock icon and no Cmd+Tab
 * entry, a regular one has both. The activation policy is what actually moves the app between
 * the two - `dock.show()` alone does not lift an accessory app back out - so both are set.
 *
 * `dock.hide()` is rate limited: macOS drops a Dock call made within a second of the previous
 * one. Toggling stealth twice in quick succession therefore leaves the icon on screen with no
 * error of any kind, so a swallowed call schedules a re-assert once the window has passed.
 * The activation policy carries no such limit, which is why it is applied on the spot rather
 * than deferred with the Dock call - the icon goes away immediately even in the swallowed case.
 */
function applyDockVisibility(): void {
  const wantVisible = !shouldHideSurfaces();

  // Window events (show, restore, maximize) land here too. Skipping the no-op keeps them from
  // spending the one-second budget that a real stealth toggle needs.
  if (dockVisible === wantVisible) return;

  const swallowed = dockVisible !== null && Date.now() - lastDockCallAt < DOCK_RATE_LIMIT_MS;

  try {
    if (wantVisible) {
      app.setActivationPolicy('regular');
      void app.dock?.show();
    } else {
      app.setActivationPolicy('accessory');
      app.dock?.hide();
    }
  } catch (e) {
    console.warn('Failed to update Dock visibility:', e);
  }

  dockVisible = wantVisible;
  lastDockCallAt = Date.now();

  if (dockRecheckTimer) {
    clearTimeout(dockRecheckTimer);
    dockRecheckTimer = null;
  }
  if (!swallowed) return;

  dockRecheckTimer = setTimeout(() => {
    dockRecheckTimer = null;
    // Forget what we asked for so the re-assert is not skipped as a no-op, then apply whatever
    // the inputs say by now - the user may have toggled stealth again, or the assistant may
    // have started or stopped, while this was pending.
    dockVisible = null;
    applyDockVisibility();
  }, DOCK_RATE_LIMIT_MS);
  dockRecheckTimer.unref?.();
}

/**
 * Restore and raise the window.
 * In stealth mode there is no taskbar button and no Dock icon to click, so a minimized window is
 * only reachable through this - relaunching the app routes here through the single instance lock.
 */
export function restoreWindow(): void {
  if (!win || win.isDestroyed()) return;

  try {
    if (win.isMinimized()) win.restore();

    // In stealth mode the window is click-through and non-focusable, and `show()` activates the
    // app on macOS. Pulling focus out of the call the user is in is the one thing it must not do.
    if (_stealth) {
      if (!win.isVisible()) win.showInactive();
      applySurfaceVisibility();
      return;
    }

    // `show()` also raises and activates - `focus()` alone does not always bring the window
    // forward on macOS.
    win.show();
    win.focus();
    // Restoring from minimized re-registers the window with the shell.
    applySurfaceVisibility();
  } catch (err) {
    console.warn('⚠️ restoreWindow failed:', err);
  }
}

/**
 * Set window bounds with minimum size enforcement
 */
export function setWindowBounds(bounds: Partial<WindowBounds>): void {
  if (!win || win.isDestroyed()) return;

  // Fill missing values from current bounds
  // Ensure minimums
  if (bounds.width !== undefined && bounds.width < MIN_WIDTH) {
    bounds.width = MIN_WIDTH;
  }
  if (bounds.height !== undefined && bounds.height < MIN_HEIGHT) {
    bounds.height = MIN_HEIGHT;
  }

  win.setBounds(bounds);
}

/**
 * Move window to a specific corner or position
 */
export function moveWindowToCorner(corner: WindowPosition): void {
  if (!win || win.isDestroyed()) return;

  // use the display the window currently occupies; this matches the
  // user's request to operate on the screen where the window is placed.
  const display = getCurrentDisplay();
  const { width: screenWidth, height: screenHeight } = display.workAreaSize;
  const { width: winWidth, height: winHeight } = win.getBounds();
  const { x: displayX, y: displayY } = display.bounds;

  let x = 0,
    y = 0;

  // Support 9 positions: top-left, top-center, top-right,
  // middle-left, center, middle-right,
  // bottom-left, bottom-center, bottom-right
  switch (corner) {
    case 'top-left':
      x = 0;
      y = 0;
      break;
    case 'top-center':
      x = Math.floor((screenWidth - winWidth) / 2);
      y = 0;
      break;
    case 'top-right':
      x = screenWidth - winWidth;
      y = 0;
      break;
    case 'middle-left':
      x = 0;
      y = Math.floor((screenHeight - winHeight) / 2);
      break;
    case 'center':
      x = Math.floor((screenWidth - winWidth) / 2);
      y = Math.floor((screenHeight - winHeight) / 2);
      break;
    case 'middle-right':
      x = screenWidth - winWidth;
      y = Math.floor((screenHeight - winHeight) / 2);
      break;
    case 'bottom-left':
      x = 0;
      y = screenHeight - winHeight;
      break;
    case 'bottom-center':
      x = Math.floor((screenWidth - winWidth) / 2);
      y = screenHeight - winHeight;
      break;
    case 'bottom-right':
      x = screenWidth - winWidth;
      y = screenHeight - winHeight;
      break;
    default:
      // Fallback to center for unknown positions
      x = Math.floor((screenWidth - winWidth) / 2);
      y = Math.floor((screenHeight - winHeight) / 2);
  }

  setWindowBounds({ x: x + displayX, y: y + displayY });
  console.log(`🔄 Window moved to ${corner}`);
}

/**
 * Alias for moveWindowToCorner
 */
export function placeWindow(position: WindowPosition): void {
  try {
    moveWindowToCorner(position);
  } catch (e) {
    console.warn('placeWindow failed:', e);
  }
}

/**
 * Move window by arrow direction (small step)
 */
export function moveWindowByArrow(direction: ResizeDirection): void {
  if (!win || win.isDestroyed()) return;

  const bounds = win.getBounds();
  // pixels to move
  const moveAmount = 20;

  const updated: Partial<WindowBounds> = {};
  switch (direction) {
    case 'up':
      updated.y = bounds.y - moveAmount;
      break;
    case 'down':
      updated.y = bounds.y + moveAmount;
      break;
    case 'left':
      updated.x = bounds.x - moveAmount;
      break;
    case 'right':
      updated.x = bounds.x + moveAmount;
      break;
  }

  setWindowBounds(updated);
  console.log(`🔄 Window moved ${direction} by ${moveAmount}px`);
}

/**
 * Resize window by arrow direction
 */
export function resizeWindowByArrow(direction: ResizeDirection): void {
  if (!win || win.isDestroyed()) return;

  const bounds = win.getBounds();
  // pixels to resize
  const resizeAmount = 20;

  const updated: Partial<WindowBounds> = {};
  switch (direction) {
    case 'up':
      // Decrease height (shrink upward)
      updated.height = Math.max(MIN_HEIGHT, bounds.height - resizeAmount);
      break;
    case 'down':
      // Increase height (grow downward)
      updated.height = bounds.height + resizeAmount;
      break;
    case 'left':
      // Decrease width (shrink leftward)
      updated.width = Math.max(MIN_WIDTH, bounds.width - resizeAmount);
      break;
    case 'right':
      // Increase width (grow rightward)
      updated.width = bounds.width + resizeAmount;
      break;
  }

  setWindowBounds(updated);
  console.log(`🔄 Window resized ${direction} by ${resizeAmount}px`);
}

/**
 * Enable stealth mode (transparent, click-through, always on top)
 */
export function enableStealth(): void {
  if (!win || win.isDestroyed()) return;

  try {
    // Always-on-top and the workspace flags are not set here: applySurfaceVisibility() below
    // owns them, so that a session still running when stealth is switched off keeps the pin.

    // Ignore mouse events so clicks pass through the window
    // forward: true ensures underlying windows still receive events
    win.setIgnoreMouseEvents(true, { forward: true });

    // Make window non-focusable so it doesn't capture keyboard events
    win.setFocusable(false);

    _stealth = true;

    // After every other window mutation, and after _stealth is set - this reads it. setFocusable
    // and the z-order change both hand the taskbar button back.
    applySurfaceVisibility();

    try {
      configStore.setStealth(_stealth);
    } catch (e) {
      console.warn('Failed to save stealth state:', e);
    }

    console.log('Stealth mode enabled');

    try {
      if (win && !win.isDestroyed()) {
        win.webContents.send('window:stealth-changed', _stealth);
      }
    } catch (e) {
      console.warn('Failed to send window:stealth-changed event:', e);
    }
  } catch (err) {
    console.warn('⚠️ enableStealth failed:', err);
  }
}

/**
 * Disable stealth mode (restore normal window behavior)
 */
export function disableStealth(): void {
  if (!win || win.isDestroyed()) return;

  try {
    win.setIgnoreMouseEvents(false);
    win.setFocusable(true);

    _stealth = false;

    // Last, after every other window mutation: setFocusable, the z-order change and dropping
    // the layered style all reshuffle the taskbar registration. This also drops always-on-top,
    // but only when no session is running - stopping stealth mid-interview keeps the pin.
    applySurfaceVisibility();

    try {
      configStore.setStealth(_stealth);
    } catch (e) {
      console.warn('Failed to save stealth state:', e);
    }

    console.log('Stealth mode disabled');

    try {
      if (win && !win.isDestroyed()) {
        win.webContents.send('window:stealth-changed', _stealth);
      }
    } catch (e) {
      console.warn('Failed to send window:stealth-changed event:', e);
    }
  } catch (err) {
    console.warn('⚠️ disableStealth failed:', err);
  }
}

/**
 * Why entering stealth is refused right now, or `null` when it is available.
 *
 * **Stealth is a live-interview control, and this is where that is enforced.** What it does is
 * take the window off the taskbar and pin it over the call; the screen share it stays out of
 * the way of only exists during a real interview. Everywhere else it is a mode with nothing to
 * hide that
 * takes the taskbar button, the Dock icon, the traffic lights and mouse input away - so a hotkey
 * pressed on the home screen, on the account page or on the login form left the app apparently
 * gone, with the same hotkey as the only way back. The button on the control bar was already
 * only on the interview screen; the global shortcut and `window:set-stealth` were not, and they
 * are the routes that reached everywhere else.
 *
 * Only *entering* is gated. Leaving is never refused from anywhere: the bar that carries the
 * button does not render in stealth mode, so the hotkey is the only way out and a gate on it
 * would be a trap rather than a guard.
 */
function stealthUnavailableReason(): string | null {
  const state = appStateService.getState();

  if (!state.isLoggedIn) return uiStrings().stealthSignedOut;

  // Mock interview is deliberate practice, not a live call - it needs no always-on-top and no
  // screen-share hiding, and a click-through, non-focusable window would strand the session
  // screen the user is looking straight at. Named separately from the check below because a mock
  // session deliberately leaves `runningState` on Idle, so the answer "start a live interview
  // first" would be the wrong thing to say to someone who is mid-interview already.
  if (isMockInterviewSessionActive(state.mockInterview)) {
    return uiStrings().stealthDuringMock;
  }

  // The same predicate `shouldHideSurfaces()` reads, so the two cannot disagree about when a
  // session is on air. `Starting` is deliberately not enough: nothing is being captured yet, and
  // a start that fails leaves stealth on over a console that never opened.
  if (!isAssistantRunning()) {
    return uiStrings().stealthNotRunning;
  }

  return null;
}

/**
 * Enter stealth mode if the session allows it, saying why if it does not.
 *
 * The single entry point for turning it *on*: both the global hotkey and `window:set-stealth`
 * come through here, so the gate cannot be bypassed by whichever route a later change forgets.
 */
export function requestStealth(): void {
  const reason = stealthUnavailableReason();
  if (reason) {
    pushNotificationService.pushNotification({ message: reason, type: 'warning' });
    console.log(`⚠️ Stealth mode refused: ${reason}`);
    return;
  }

  enableStealth();
}

/**
 * Toggle stealth mode on/off
 */
export function toggleStealth(): void {
  if (_stealth) {
    disableStealth();
    return;
  }

  requestStealth();
}

/**
 * Cycle the stealth opacity to its next level, and remember it for the next stealth session.
 * Stealth only: out of stealth the window follows the live setting, which the control bar and
 * the configuration page set.
 */
export function cycleStealthOpacity(): void {
  if (!win || win.isDestroyed()) return;

  if (!_stealth) {
    pushNotificationService.pushNotification({
      message: uiStrings().stealthOpacityOnly,
      type: 'warning',
    });
    return;
  }

  // From the remembered level rather than the window's, which Linux never changes. One that
  // matches no level - a value edited on disk - restarts the cycle at the lowest.
  const index = STEALTH_OPACITY_LEVELS.findIndex(
    (level) => Math.abs(_stealthOpacity - level) <= 0.05
  );
  _stealthOpacity = STEALTH_OPACITY_LEVELS[(index + 1) % STEALTH_OPACITY_LEVELS.length];
  configStore.setStealthOpacity(_stealthOpacity);
  applySurfaceVisibility();
}

import { BrowserWindow } from 'electron';

import { ZOOM_MAX_FACTOR, ZOOM_MIN_FACTOR } from '../consts.js';
import { configStore } from '../store/config.store.js';

const TITLEBAR_HEIGHT_PX = 36; // h-9
const TRAFFIC_LIGHT_SIZE_PX = 12; // macOS native button diameter
const TRAFFIC_LIGHT_X = 7;

let win: BrowserWindow | null = null;

// Not read back from the window: Chromium keeps a zoom per URL, and a `file://` URL includes the route,
// so on any other screen it answers with that screen's own and the next step starts from there.
let current = 1;

export function setWindowReference(window: BrowserWindow) {
  win = window;

  const applySaved = () => {
    try {
      const saved = configStore.getZoomFactor();
      console.log('[zoom.service] applying stored zoom factor:', saved);
      if (saved && !isNaN(saved)) {
        const clamped = clamp(saved);
        win!.webContents.setZoomFactor(clamped);
        current = clamped;
        repositionTrafficLights(clamped);
      }
    } catch (e) {
      console.warn('zoom.service:apply saved zoom failed', e);
    }
  };

  // immediate attempt in case content already exists
  applySaved();

  // also reapply after each load event; renderer pages may reset zoom
  try {
    win.webContents.on('did-finish-load', () => {
      applySaved();
      notifyChange(getZoomFactor());
    });
    // The new route's own zoom would otherwise come back at the next resize, under an unchanged label.
    win.webContents.on('did-navigate-in-page', () => win!.webContents.setZoomFactor(current));
  } catch (e) {
    console.warn('zoom.service:failed to attach load listeners', e);
  }

  // send initial zoom factor so UI can display correct percentage
  try {
    notifyChange(getZoomFactor());
  } catch (e) {
    console.warn('zoom.service:initial notify failed', e);
  }
}

function clamp(value: number): number {
  if (value < ZOOM_MIN_FACTOR) return ZOOM_MIN_FACTOR;
  if (value > ZOOM_MAX_FACTOR) return ZOOM_MAX_FACTOR;
  return value;
}

export function getZoomFactor(): number {
  return current;
}

export function setZoomFactor(factor: number): void {
  if (!win || win.isDestroyed()) return;
  const clamped = clamp(factor);
  try {
    win.webContents.setZoomFactor(clamped);
    current = clamped;
    repositionTrafficLights(clamped);
    notifyChange(clamped);
    // persist new value
    try {
      configStore.saveZoomFactor(clamped);
    } catch (e) {
      console.warn('zoom.service:saveZoomFactor failed', e);
    }
  } catch (e) {
    console.warn('zoom.service:setZoomFactor failed', e);
  }
}

export function adjustZoom(delta: number): void {
  setZoomFactor(current + delta);
}

export function resetZoom(): void {
  setZoomFactor(1);
}

function repositionTrafficLights(factor: number): void {
  if (process.platform !== 'darwin' || !win || win.isDestroyed()) return;
  try {
    const y = Math.round((TITLEBAR_HEIGHT_PX * factor - TRAFFIC_LIGHT_SIZE_PX) / 2);
    win.setWindowButtonPosition({ x: TRAFFIC_LIGHT_X, y });
  } catch (e) {
    console.warn('zoom.service:setTrafficLightPosition failed', e);
  }
}

function notifyChange(factor: number): void {
  if (!win || win.isDestroyed()) return;
  try {
    // send percent to renderer
    win.webContents.send('zoom:level-changed', Math.round(factor * 100));
  } catch (e) {
    console.warn('zoom.service:notifyChange failed', e);
  }
}

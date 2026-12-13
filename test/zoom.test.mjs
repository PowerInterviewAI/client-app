/**
 * The zoom level follows the user from screen to screen.
 *
 * Chromium keeps a zoom per URL, and in a packaged build (`file://`) the URL includes the route. Read
 * back from the window, a level set on the home screen was 100% on the live one: the label was wrong
 * and the next step went from there, so zooming in made everything smaller.
 */
import { createChecker, loadMain } from './helpers.mjs';

export async function run() {
  const { check, failures } = createChecker('zoom');
  const zoom = await loadMain('services/zoom.service.js');
  const { configStore } = await loadMain('store/config.store.js');
  const before = configStore.getZoomFactor();

  let applied = 1;
  let shown = 0;
  const on = {};
  zoom.setWindowReference({
    isDestroyed: () => false,
    webContents: {
      on: (event, listener) => (on[event] = listener),
      send: (_channel, percent) => (shown = percent),
      setZoomFactor: (factor) => (applied = factor),
      // What another route's URL answers.
      getZoomFactor: () => 1,
    },
  });

  try {
    zoom.setZoomFactor(1.3);
    check(
      'the level set on one screen is the one reported on the next',
      zoom.getZoomFactor() === 1.3
    );
    applied = 1;
    on['did-navigate-in-page']?.();
    check('and it is put on the next screen itself, not only reported', applied === 1.3);
    zoom.adjustZoom(0.1);
    check('a step in goes up from it', Math.abs(applied - 1.4) < 1e-9 && shown === 140);
    zoom.resetZoom();
    check('reset is 100%', applied === 1 && zoom.getZoomFactor() === 1);
  } finally {
    zoom.setZoomFactor(before || 1);
  }

  return failures;
}

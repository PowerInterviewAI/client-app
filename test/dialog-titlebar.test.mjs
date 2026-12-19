/**
 * Dialogs cover the app below the titlebar, never the titlebar itself, so the window can still be
 * moved, minimized and closed with one open. Source-level, in the shape of
 * `screen-capture-notice.test.mjs`: renderer code with no runtime harness here.
 *
 * Three things hold it up, and each fails silently on its own. The portal container is the area
 * under the titlebar, not `<main>`. The window buttons opt back in to pointer events, which a
 * modal Radix dialog turns off on the whole page. And a press on the titlebar is not a click
 * outside, which would dismiss the dialog, and with it a start, to minimize the window.
 */
import { codeOnly, createChecker, readSource } from './helpers.mjs';

export async function run() {
  const { check, failures } = createChecker('dialog-titlebar');
  const read = (path) => codeOnly(readSource(new URL(path, import.meta.url)));

  const frame = read('../src/renderer/components/custom/main-frame.tsx');
  check(
    'dialogs portal into the area under the titlebar',
    /<Titlebar \/>\s*<div ref=\{bodyRef\} className="relative /.test(frame) &&
      !frame.includes('<main ref=')
  );

  const titlebar = read('../src/renderer/components/custom/titlebar.tsx');
  check(
    'minimize, maximize and close take clicks while a dialog is open',
    ['handleMinimize', 'handleMaximize', 'handleClose'].every((handler) =>
      new RegExp(`onClick=\\{${handler}\\}[\\s\\S]{0,200}?pointer-events-auto`).test(titlebar)
    )
  );

  const dialog = read('../src/renderer/components/ui/dialog.tsx');
  check(
    'a press on the titlebar does not dismiss the dialog',
    dialog.includes("closest('#titlebar')") &&
      /if \(fromTitlebar\(event\)\) \{\s*event\.preventDefault\(\);\s*return;\s*\}\s*onInteractOutside\?\.\(event\);/.test(
        dialog
      )
  );

  return failures;
}

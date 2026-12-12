export interface ReadingPlace {
  block: Element;
  /** How far into the block the view starts, and how wide the block was. */
  into: number;
  width: number;
  /** The line at that point, by its first character: exact however the block wraps afterwards. */
  line: { node: Node; offset: number; top: number } | null;
}

const BLOCKS = 'li, p, pre, tr, h1, h2, h3, h4, [dir]';
const SCAN_STEP_PX = 8;

function lineTop(node: Node, offset: number): number | null {
  const length = node.nodeValue?.length ?? 0;
  if (!node.isConnected || length === 0) return null;
  const range = document.createRange();
  const start = Math.min(offset, length - 1);
  range.setStart(node, start);
  range.setEnd(node, start + 1);
  const box = range.getBoundingClientRect();
  return box.height > 0 ? box.top : null;
}

/** What is being read: the first line in view, passing over a heading pinned above it. */
export function readingPlaceOf(container: HTMLElement): ReadingPlace | null {
  const view = container.getBoundingClientRect();
  let pinned: { block: Element; y: number } | null = null;
  let found: { block: Element; y: number } | null = null;
  // The first rows can fall in the gap between two blocks.
  for (let y = view.top + 4; y < view.bottom && !found; y += SCAN_STEP_PX) {
    const block = document.elementFromPoint(view.left + view.width / 2, y)?.closest(BLOCKS);
    if (!block || !container.contains(block)) continue;
    if (block.closest('.sticky')) pinned ??= { block, y };
    else found = { block, y };
  }
  const at = found ?? pinned;
  if (!at) return null;

  const box = at.block.getBoundingClientRect();
  const caret = document.caretRangeFromPoint(box.left + 2, at.y);
  const node = caret?.startContainer;
  const offset = caret?.startOffset ?? 0;
  const top = node && at.block.contains(node) ? lineTop(node, offset) : null;
  return {
    block: at.block,
    into: view.top - box.top,
    width: box.width,
    line: node && top !== null ? { node, offset, top: top - view.top } : null,
  };
}

/** How far that line is now from where it was in the view. Null when it is no longer there. */
export function driftFrom(container: HTMLElement, place: ReadingPlace | null): number | null {
  if (!place?.block.isConnected) return null;
  const viewTop = container.getBoundingClientRect().top;
  const top = place.line && lineTop(place.line.node, place.line.offset);
  if (place.line && top != null) return top - viewTop - place.line.top;
  const box = place.block.getBoundingClientRect();
  // By the change in width, not the share of its height: a block still being written has grown since.
  const into = place.into > 0 ? (place.into * place.width) / box.width : place.into;
  return box.top + into - viewTop;
}

/**
 * Keeps a reader on the line they are reading when a change of width or zoom rewraps the list. The
 * browser's own scroll anchoring lets go of it there.
 */
export class PlaceKeeper {
  private place: ReadingPlace | null = null;
  private width = 0;
  private restoredTop = -1;

  /** On every scroll. */
  note(container: HTMLElement): void {
    if (this.width === 0) this.width = container.clientWidth;
    // Once the width has changed, another line is at the top.
    if (container.clientWidth !== this.width) return;
    // Put there by `resized`: the line noted before it is still the one to go back to.
    if (Math.abs(container.scrollTop - this.restoredTop) < 1) return;
    this.restoredTop = -1;
    this.place = readingPlaceOf(container);
  }

  /** On every resize. `keep` is false where the panel holds a position of its own. */
  resized(container: HTMLElement, keep: boolean): void {
    const rewrapped = this.width > 0 && container.clientWidth !== this.width;
    this.width = container.clientWidth;
    if (!keep) this.restoredTop = -1;
    if (!rewrapped || !keep) return;
    const drift = driftFrom(container, this.place);
    if (drift === null) return;
    if (Math.abs(drift) > 1) container.scrollTop += drift;
    this.restoredTop = container.scrollTop;
  }
}

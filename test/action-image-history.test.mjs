/**
 * A triggered suggestion carries the session's earlier captures along with its own: at most six new
 * ones per trigger, at most twelve images in all, this trigger's own always kept, the newest
 * earlier ones filling the rest. The service wires these two functions in; the source checks at
 * the end pin that wiring, since the service itself needs a running window to exercise.
 */
import { readFileSync } from 'node:fs';
import { createChecker, loadMain } from './helpers.mjs';

export async function run() {
  const { check, failures } = createChecker('action-image-history');
  const { selectActionImages, appendActionHistory } = await loadMain('utils/action-images.js');
  const { ACTION_SUGGESTION_MAX_CAPTURES, ACTION_SUGGESTION_MAX_IMAGES } =
    await loadMain('consts.js');

  check('six new captures per trigger', ACTION_SUGGESTION_MAX_CAPTURES === 6);
  check('twelve images per request in all', ACTION_SUGGESTION_MAX_IMAGES === 12);

  const names = (prefix, n) => Array.from({ length: n }, (_, i) => `${prefix}${i + 1}.png`);

  // First trigger: nothing earlier to carry.
  let r = selectActionImages(names('a', 4), []);
  check(
    'first trigger sends only its own captures',
    r.image_names.length === 4 && r.previous_image_names.length === 0
  );

  // Second trigger: its two captures plus the four earlier ones.
  let history = appendActionHistory([], names('a', 4));
  r = selectActionImages(names('b', 2), history);
  check('earlier captures ride along', r.previous_image_names.join() === names('a', 4).join());
  check('own captures stay in image_names', r.image_names.join() === names('b', 2).join());

  // A full trigger after a long history: six own, the six newest earlier ones.
  history = appendActionHistory(appendActionHistory(history, names('b', 2)), names('c', 6));
  check('history is capped at twelve', history.length === 12);
  r = selectActionImages(names('d', 6), history);
  check('six own captures', r.image_names.length === 6);
  check('six earlier, the newest', r.previous_image_names.join() === names('c', 6).join());
  check(
    'never more than twelve in all',
    r.image_names.length + r.previous_image_names.length <= 12
  );

  // More than six pending (should never happen, the capture is refused) still sends six.
  r = selectActionImages(names('e', 8), []);
  check('a trigger never sends more than six of its own', r.image_names.length === 6);

  // An image is never sent twice in one request.
  r = selectActionImages(['x.png'], ['x.png', 'y.png']);
  check('no duplicate between own and earlier', r.previous_image_names.join() === 'y.png');

  // Wiring in the service.
  const src = readFileSync(
    new URL('../src/main/services/suggestion-action.service.ts', import.meta.url),
    'utf-8'
  );
  check(
    'the request is built from selectActionImages',
    /\.\.\.selectActionImages\(this\.uploadedImageNames, this\.sentImageNames\)/.test(src)
  );
  check(
    'what was sent joins the history',
    /this\.sentImageNames = appendActionHistory\(this\.sentImageNames, payload\.image_names\)/.test(
      src
    )
  );
  const clearBody = src.slice(
    src.indexOf('async clearImages()'),
    src.indexOf('async captureScreenshot()')
  );
  check('Clear empties the history too', /this\.sentImageNames = \[\]/.test(clearBody));
  const sessionClear = src.slice(
    src.indexOf('async clear(): Promise<void>'),
    src.indexOf('async stop()')
  );
  check('a new session starts with no history', /this\.sentImageNames = \[\]/.test(sessionClear));

  return failures;
}

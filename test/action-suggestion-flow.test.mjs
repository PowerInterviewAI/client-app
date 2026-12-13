/**
 * The triggered suggestion, driven through the real service with the screen grab and the network
 * stubbed. Each of these was a way to lose an answer mid-interview:
 *
 * - capture then trigger, pressed quickly, was refused because the screenshot was still going up;
 * - nothing could be captured while an answer was being written;
 * - a failed capture still asked, without the screenshot;
 * - a failed answer took its screenshots with it;
 * - a late upload or a cancelled answer wrote into the session that replaced its own.
 */
import { createChecker, loadMain } from './helpers.mjs';

export async function run() {
  const { check, failures } = createChecker('action-suggestion-flow');

  const { appStateService } = await loadMain('services/app-state.service.js');
  const { transcriptService } = await loadMain('services/transcript.service.js');
  const { liveSuggestionService } = await loadMain('services/suggestion-live.service.js');
  const { pushNotificationService } = await loadMain('services/push-notification.service.js');
  const { actionSuggestionService: service } = await loadMain(
    'services/suggestion-action.service.js'
  );
  const { ApiRequestError } = await loadMain('api/client.js');
  const { configStore } = await loadMain('store/config.store.js');

  const settle = () => new Promise((resolve) => setTimeout(resolve, 10));
  const toasts = [];
  const realPush = pushNotificationService.pushNotification;
  pushNotificationService.pushNotification = (n) => toasts.push(n);

  const grabs = [];
  const uploads = [];
  const requests = [];
  const realGrab = service.captureScreenshotAsGrayscale;
  const realApi = service.llmApi;
  const realLiveApi = liveSuggestionService.llmApi;
  service.captureScreenshotAsGrayscale = () =>
    new Promise((resolve, reject) =>
      grabs.push({ ok: () => resolve(new Uint8Array([1])), fail: () => reject(new Error('x')) })
    );
  service.llmApi = {
    uploadImage: (_data, timeoutMs) =>
      new Promise((resolve) =>
        uploads.push({
          timeoutMs,
          ok: (name) => resolve({ status: 200, data: name }),
          fail: () => resolve({ status: 0, error: { code: 'x', message: 'x' } }),
        })
      ),
    generateActionSuggestionStream: (body, signal) =>
      new Promise((resolve, reject) => {
        const request = { body, signal };
        signal.addEventListener('abort', () => reject(signal.reason));
        request.fail = reject;
        request.open = () => {
          let controller;
          resolve(new ReadableStream({ start: (c) => (controller = c) }));
          signal.addEventListener('abort', () => controller.error(signal.reason));
          request.write = async (text) => {
            controller.enqueue(new TextEncoder().encode(text));
            await settle();
          };
          request.end = async () => {
            controller.close();
            await settle();
          };
          request.drop = async () => {
            controller.error(new TypeError('terminated'));
            await settle();
          };
        };
        requests.push(request);
      }),
  };
  liveSuggestionService.llmApi = { generateLiveSuggestions: () => new Promise(() => {}) };

  const all = () => appStateService.getState().actionSuggestions;
  const isTray = (s) => s.state === 'idle' || s.state === 'uploading';
  const tray = () => all().find(isTray);
  const answers = () => all().filter((s) => !isTray(s));
  const reset = async () => {
    await service.clear();
    transcriptService.clear();
    for (const list of [toasts, grabs, uploads, requests]) list.length = 0;
    appStateService.updateState({ runningState: 'running', mockInterview: null });
    await settle();
  };
  const capture = async (name) => {
    void service.captureScreenshot();
    grabs.at(-1).ok();
    await settle();
    uploads.at(-1).ok(name);
    await settle();
  };
  const trigger = async () => {
    void service.startGenerateSuggestion();
    await settle();
  };

  try {
    await transcriptService.start();

    await reset();
    await trigger();
    check('nothing to answer is said, not asked', requests.length === 0 && toasts.length === 1);

    // Pressed in quick succession.
    await reset();
    void service.captureScreenshot();
    check('a capture shows at once', tray()?.state === 'uploading');
    await trigger();
    check('a trigger waits for the screenshot', requests.length === 0 && toasts.length === 0);
    await trigger();
    grabs[0].ok();
    await settle();
    uploads[0].ok('a.png');
    await settle();
    check(
      'then asks once, with it',
      requests.length === 1 && requests[0].body.image_names.join() === 'a.png'
    );
    check('and the tray is empty', !tray() && toasts.length === 0);

    // Several pages, uploaded out of order.
    await reset();
    void service.captureScreenshot();
    void service.captureScreenshot();
    check('one grab at a time', grabs.length === 1 && toasts.length === 1);
    grabs[0].ok();
    await settle();
    void service.captureScreenshot();
    grabs[1].ok();
    await settle();
    uploads[1].ok('b.png');
    await settle();
    check('the next page does not wait for the last to upload', tray()?.image_urls.length === 2);
    uploads[0].ok('a.png');
    await settle();
    await trigger();
    check(
      'pages go in the order they were taken',
      requests[0].body.image_names.join() === 'a.png,b.png'
    );

    // A capture that fails.
    await reset();
    void service.captureAndTrigger();
    grabs[0].ok();
    await settle();
    uploads[0].fail();
    await settle();
    check(
      'a failed capture is reported and not asked about',
      requests.length === 0 && toasts.length === 1 && all().length === 0
    );
    void service.captureAndTrigger();
    grabs[1].fail();
    await settle();
    check('and the next one is not blocked by it', grabs.length === 2 && toasts.length === 2);

    // While an answer is being written.
    await reset();
    await capture('a.png');
    await trigger();
    requests[0].open();
    await requests[0].write('Use a');
    void service.captureScreenshot();
    grabs.at(-1).ok();
    await settle();
    await requests[0].write(' hash map.');
    check('the next page can be captured during an answer', tray()?.image_urls.length === 1);
    check('which goes on', answers()[0].answer === 'Use a hash map.');
    uploads.at(-1).ok('b.png');
    await settle();
    await trigger();
    check('asking about it replaces that answer', requests.length === 2);
    check('whose text stays', answers()[0].state === 'stopped' && answers()[0].answer !== '');
    check(
      'with the earlier capture along',
      requests[1].body.image_names.join() === 'b.png' &&
        requests[1].body.previous_image_names.join() === 'a.png'
    );
    toasts.length = 0;
    await trigger();
    check(
      'asking again about the same thing does not restart it',
      requests.length === 2 && !requests[1].signal.aborted && toasts.length === 1
    );
    await transcriptService.ingest('ch_0', 'final', 'What is its complexity?');
    await transcriptService.ingest('ch_0', 'final', 'Okay.');
    await trigger();
    check('a new question does', requests.length === 3 && requests[1].signal.aborted);
    check(
      'it heads the card, not the filler after it',
      answers().at(-1).last_question.startsWith('What is its complexity?')
    );
    check('the one replaced before any text leaves no card', answers().length === 2);
    check('and hands its capture on', requests[2].body.image_names.join() === 'b.png');

    // A question still being asked.
    await reset();
    await transcriptService.ingest('ch_0', 'final', 'What is its complexity?');
    await trigger();
    await transcriptService.ingest('ch_0', 'partial', 'Okay');
    await trigger();
    check('a filler still arriving restarts nothing', requests.length === 1);
    await transcriptService.ingest('ch_0', 'partial', 'Okay and how would you test');
    await trigger();
    check('a question still arriving is a new one', requests.length === 2);
    check('and heads the card', answers().at(-1)?.last_question.includes('how would you test'));

    // Asked about before its final.
    await reset();
    await transcriptService.ingest('ch_0', 'partial', 'how would you test it');
    await trigger();
    await transcriptService.ingest('ch_0', 'final', 'How would you test it?');
    await trigger();
    check('its final is the same question', requests.length === 1 && toasts.length === 1);
    await transcriptService.ingest('ch_0', 'partial', 'the');
    await trigger();
    check('a word that may be a cough restarts nothing', requests.length === 1);
    await reset();
    await capture('a.png');
    await transcriptService.ingest('ch_0', 'partial', 'how would you test');
    await trigger();
    requests[0].open();
    await requests[0].write('Use a');
    await requests[0].drop();
    await transcriptService.ingest('ch_0', 'final', 'How would you test it?');
    await trigger();
    check(
      'and the rest of it is still about the screenshot',
      requests[1].body.image_names.join() === 'a.png'
    );

    // The final is written differently, and joins the question before it.
    for (const [heard, said] of [
      ['how would you test it with ten thousand users', 'How would you test it with 10,000 users?'],
      ['um how would you test it', 'How would you test it?'],
      ['iyi bir test nasıl yazılır', 'İyi bir test nasıl yazılır?'],
    ]) {
      await reset();
      await transcriptService.ingest('ch_0', 'final', 'What is its complexity?');
      await transcriptService.ingest('ch_0', 'partial', heard);
      await trigger();
      await transcriptService.ingest('ch_0', 'final', said);
      await trigger();
      check(`the same question: ${said}`, requests.length === 1 && toasts.length === 1);
    }
    await reset();
    await transcriptService.ingest('ch_0', 'partial', 'what is your');
    await trigger();
    await transcriptService.ingest('ch_0', 'final', 'What is your experience with Kafka?');
    await trigger();
    check('one asked about too early can be asked again whole', requests.length === 2);

    await reset();
    const long =
      'We have a service that takes ten thousand requests a second and it falls over at peak';
    await transcriptService.ingest('ch_0', 'partial', long);
    await trigger();
    await transcriptService.ingest('ch_0', 'final', `${long}. How would you fix it?`);
    await trigger();
    check('so can one whose question came at the end', requests.length === 2);
    await reset();
    await transcriptService.ingest('ch_0', 'partial', 'how would you test it');
    await trigger();
    const realDate = Date.now;
    Date.now = () => realDate() + 5000;
    await transcriptService.ingest('ch_0', 'final', 'How would you test it?');
    await trigger();
    Date.now = realDate;
    check('a final held up by a stall is the same question', requests.length === 1);

    // An upload that hangs.
    const realSetTimeout = globalThis.setTimeout;
    const giveUp = async () => {
      const caps = [];
      globalThis.setTimeout = (fn, ms, ...rest) =>
        ms > 29_000 && ms <= 30_000 ? (caps.push(fn), 0) : realSetTimeout(fn, ms, ...rest);
      await trigger();
      globalThis.setTimeout = realSetTimeout;
      caps[0]();
      await settle();
    };
    await reset();
    await capture('a.png');
    void service.captureScreenshot();
    grabs.at(-1).ok();
    await settle();
    await giveUp();
    check('does not hold back the rest', requests[0]?.body.image_names.join() === 'a.png');
    check('and is given up on, with a word', !tray() && toasts.length === 1);
    requests[0].fail(new ApiRequestError('slow down', 429));
    await settle();
    await trigger();
    check(
      'so asking again has the same screenshots',
      requests[1]?.body.image_names.join() === 'a.png'
    );
    await transcriptService.ingest('ch_0', 'final', 'What is its complexity?');
    await trigger();
    check('and a new question can be asked', requests.length === 3);
    await reset();
    void service.captureScreenshot();
    grabs.at(-1).ok();
    await settle();
    await giveUp();
    check('nor keep the key dead', requests.length === 0 && toasts.length === 1);
    const now = Date.now;
    Date.now = () => now() + 31_000;
    await trigger();
    check('nor ask without it', requests.length === 0 && toasts.length === 2);
    await transcriptService.ingest('ch_0', 'final', 'What is its complexity?');
    await trigger();
    check('but a new question is asked at once', requests.length === 1);
    void service.captureAndTrigger();
    check('and another screenshot can be taken', grabs.length === 2);
    grabs[1].ok();
    await settle();
    uploads[1].ok('b.png');
    await settle();
    check(
      'which does not wait for the one that hangs',
      requests[1]?.body.image_names.join() === 'b.png'
    );
    uploads[0].ok('a.png');
    await settle();
    void service.captureAndTrigger();
    check('and landing late, it is not taken for the screen now', grabs.length === 3);
    grabs[2].ok();
    await settle();
    uploads[2].ok('c.png');
    await settle();
    check('which is asked about alone', requests.at(-1).body.image_names.at(-1) === 'c.png');
    Date.now = now;

    await reset();
    void service.captureScreenshot();
    grabs[0].ok();
    await settle();
    Date.now = () => now() + 31_000;
    await trigger();
    await transcriptService.ingest('ch_0', 'partial', 'and the thing you would test is');
    await trigger();
    check('and is not asked half-heard', requests.length === 0);
    await transcriptService.ingest('ch_0', 'final', 'And how would you test it?');
    await trigger();
    check('a question pressed for too early is asked once it is whole', requests.length === 1);
    Date.now = now;

    // Asked during the wait, and a new screenshot that fails while the old one hangs.
    await reset();
    void service.captureScreenshot();
    grabs[0].ok();
    await settle();
    let cap;
    globalThis.setTimeout = (fn, ms, ...rest) =>
      ms > 29_000 && ms <= 30_000 ? ((cap = fn), 0) : realSetTimeout(fn, ms, ...rest);
    await trigger();
    globalThis.setTimeout = realSetTimeout;
    await transcriptService.ingest('ch_0', 'final', 'What is its complexity?');
    Date.now = () => now() + 31_000;
    cap();
    await settle();
    check('the wait ends with a word about the screenshot', requests.length === 0);
    void service.captureAndTrigger();
    grabs[1].ok();
    await settle();
    uploads[1].fail();
    await settle();
    check('a capture that fails is not asked about, with one hanging', requests.length === 0);
    await trigger();
    check('a question asked during the wait can be', requests.length === 1);
    Date.now = now;

    await reset();
    for (let i = 0; i < 6; i++) {
      void service.captureScreenshot();
      grabs[i].ok();
      await settle();
    }
    Date.now = () => now() + 31_000;
    void service.captureAndTrigger();
    check('six that hang do not stop a new one', grabs.length === 7 && toasts.length === 1);
    grabs[6].ok();
    await settle();
    Date.now = now;
    await reset();
    void service.captureScreenshot();
    grabs[0].ok();
    await settle();
    Date.now = () => now() + 31_000;
    await trigger();
    await transcriptService.ingest('ch_0', 'final', 'Take your time with this one.');
    await trigger();
    check('a remark does not give it up', requests.length === 0 && Boolean(tray()));
    configStore.updateConfig({ language: 'ru' });
    await transcriptService.ingest('ch_0', 'final', 'Расскажите, как вы это решали.');
    await trigger();
    check('nor the first question asked', requests.length === 1);
    configStore.updateConfig({ language: 'en' });
    Date.now = now;

    // A request the classifier is not sure of, with the screenshot still hanging.
    await reset();
    void service.captureScreenshot();
    grabs[0].ok();
    await settle();
    Date.now = () => now() + 31_000;
    await trigger();
    await transcriptService.ingest('ch_0', 'final', 'Implement LRU cache.');
    await trigger();
    const warned = requests.length === 0;
    await trigger();
    check('pressing again for the same words asks about them', warned && requests.length === 1);
    Date.now = now;

    await reset();
    void service.captureScreenshot();
    grabs[0].ok();
    await settle();
    Date.now = () => now() + 31_000;
    await trigger();
    await transcriptService.ingest('ch_0', 'final', 'Okay.');
    await trigger();
    await trigger();
    check('but not for a filler', requests.length === 0 && Boolean(tray()));
    Date.now = now;

    // Held up by a stall before the key was pressed.
    await reset();
    await transcriptService.ingest('ch_0', 'partial', 'how would you test');
    Date.now = () => now() + 6000;
    await transcriptService.ingest('ch_0', 'partial', 'how would you test a payment');
    await trigger();
    Date.now = () => now() + 7000;
    await transcriptService.ingest('ch_0', 'final', 'How would you test a payment?');
    await trigger();
    Date.now = now;
    check('one that stalled before it was asked about is the same', requests.length === 1);

    await reset();
    void service.captureScreenshot();
    await transcriptService.ingest('ch_0', 'final', 'How would you solve this?');
    grabs[0].ok();
    await settle();
    Date.now = () => now() + 31_000;
    await trigger();
    Date.now = now;
    check(
      'a question about the screenshot is not asked without it',
      requests.length === 0 && toasts.length === 1
    );
    await reset();
    void service.captureScreenshot();
    grabs.at(-1).ok();
    await settle();
    uploads[0].ok('a.png');
    await settle();
    await trigger();
    check(
      'one only slow can still be asked about',
      requests[0]?.body.image_names.join() === 'a.png'
    );

    // Failures.
    await reset();
    await capture('a.png');
    await trigger();
    requests[0].fail(new ApiRequestError('busy', 503));
    await settle();
    check('a server error is tried once more', requests.length === 2);
    requests[1].fail(new ApiRequestError('busy', 503));
    await settle();
    check('and only once', requests.length === 2 && answers()[0].state === 'error');
    await trigger();
    check(
      'asking again has the same screenshot',
      requests[2].body.image_names.join() === 'a.png' &&
        requests[2].body.previous_image_names.length === 0
    );
    check('and takes the failed card away', answers().length === 1);
    requests[2].open();
    await requests[2].write('Use a hash map.');
    await requests[2].drop();
    check(
      'a connection lost part-way keeps the text',
      answers()[0].state === 'error' && answers()[0].answer === 'Use a hash map.'
    );
    check('and says so in words', !/terminated/.test(answers()[0].error));
    await trigger();
    check(
      'asking again is about the same screenshot',
      requests[3].body.image_names.join() === 'a.png'
    );
    check('and the text that arrived stays', answers()[0].answer === 'Use a hash map.');
    requests[3].fail(new ApiRequestError('slow down', 429));
    await settle();
    check('a rate limit is not retried', requests.length === 4);
    await service.clearImages();
    check('clear takes a failure with no text away', answers().length === 1);

    await reset();
    await capture('a.png');
    await trigger();
    requests[0].open();
    await requests[0].write('Use a');
    await requests[0].drop();
    await capture('b.png');
    await trigger();
    const cutAnswer = async () => {
      await reset();
      await capture('a.png');
      await trigger();
      requests[0].open();
      await requests[0].write('Use a');
    };
    check(
      'a new screenshot after a cut answer is the question',
      requests[1].body.image_names.join() === 'b.png' &&
        requests[1].body.previous_image_names.join() === 'a.png'
    );
    await cutAnswer();
    await requests[0].drop();
    await transcriptService.ingest('ch_0', 'final', 'How do you handle conflict?');
    await trigger();
    check(
      'and so is a new question, with the old screenshot marked as answered',
      requests[1].body.image_names.length === 0 &&
        requests[1].body.previous_image_names.join() === 'a.png'
    );
    await reset();
    await transcriptService.ingest('ch_0', 'final', 'Can you solve this one?');
    await capture('a.png');
    await trigger();
    requests[0].open();
    await requests[0].write('Use a');
    await requests[0].drop();
    await transcriptService.ingest('ch_0', 'final', 'You can use any language you like.');
    await trigger();
    check(
      'words added to the same question are still about the screenshot',
      requests[1].body.image_names.join() === 'a.png'
    );
    await cutAnswer();
    await service.clearImages();
    await requests[0].drop();
    await transcriptService.ingest('ch_0', 'final', 'How do you handle conflict?');
    await trigger();
    check(
      'a cleared screenshot does not come back when its answer is cut',
      requests[1].body.image_names.length === 0 &&
        requests[1].body.previous_image_names.length === 0
    );

    // Clear, stop and a new session.
    await reset();
    await capture('a.png');
    void service.captureScreenshot();
    grabs.at(-1).ok();
    await settle();
    await service.clearImages();
    uploads.at(-1).ok('b.png');
    await settle();
    check('clear drops a screenshot still going up', !tray());
    check('a slow upload is given more than a minute', uploads.at(-1).timeoutMs > 60_000);

    // A screenshot cleared while going up is nothing to wait for.
    await reset();
    await transcriptService.ingest('ch_0', 'final', 'What is its complexity?');
    void service.captureScreenshot();
    grabs[0].ok();
    await settle();
    await trigger();
    await service.clearImages();
    await trigger();
    check('after a clear, a trigger asks at once', requests.length === 1);
    uploads[0].ok('a.png');
    await settle();
    check('and only once', requests.length === 1 && !requests[0].body.image_names.length);

    await reset();
    await capture('a.png');
    await trigger();
    requests[0].open();
    await requests[0].write('Use');
    await service.clear();
    await settle();
    check('a cancelled answer does not write into a cleared session', all().length === 0);

    await reset();
    void service.captureScreenshot();
    await trigger();
    await service.stop();
    appStateService.updateState({ runningState: 'idle' });
    grabs[0].ok();
    await settle();
    uploads[0].ok('a.png');
    await settle();
    check('stopping drops what was waiting', requests.length === 0 && all().length === 0);
  } finally {
    await service.clear();
    await transcriptService.stop();
    transcriptService.clear();
    pushNotificationService.pushNotification = realPush;
    service.captureScreenshotAsGrayscale = realGrab;
    service.llmApi = realApi;
    liveSuggestionService.llmApi = realLiveApi;
    appStateService.updateState({ runningState: 'idle' });
  }

  return failures;
}

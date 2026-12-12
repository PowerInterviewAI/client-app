/**
 * Action suggestions are blocked during a mock interview today only as a side effect of mock mode
 * never setting `RunningState.Running` - all three entry points below gate on that first. That is
 * emergent, not designed: the day mock interview reuses `RunningState` for its own purposes (a
 * genuinely tempting refactor, since it would reuse the surface-hiding machinery), the four global
 * hotkeys that reach these methods go live during practice with nothing failing anywhere.
 *
 * So this drives `runningState` to `Running` *and* a mock session active at the same time - the
 * future state the explicit guard exists to catch - rather than only the ordinary Idle case,
 * which would pass on the emergent behaviour alone and prove nothing about the guard.
 */
import { createChecker, loadMain } from './helpers.mjs';

export async function run() {
  const { check, failures } = createChecker('mock-action-suggestion-block');

  const { appStateService } = await loadMain('services/app-state.service.js');
  const { actionSuggestionService } = await loadMain('services/suggestion-action.service.js');

  const activeMockSession = {
    state: 'listening',
    setup: { role: 'Engineer', seniority: 'mid', difficulty: 'standard', question_count: 3 },
    currentQuestion: null,
    questionNumber: 1,
    answers: [],
    currentAnswerText: '',
    report: null,
    reportError: null,
    error: null,
  };

  // The adversarial case: RunningState forced to Running, as if mock mode had been changed to set
  // it. If the explicit guard were ever removed, these three would go on to their old
  // `runningState !== Running` check, find it satisfied, and proceed - taking a screenshot,
  // billing a suggestion, mid-practice-session.
  appStateService.updateState({ runningState: 'running', mockInterview: activeMockSession });

  // What would happen without the guard, counted.
  let grabs = 0;
  let requests = 0;
  const realGrab = actionSuggestionService.captureScreenshotAsGrayscale;
  const realApi = actionSuggestionService.llmApi;
  actionSuggestionService.captureScreenshotAsGrayscale = async () => {
    grabs += 1;
    return new Uint8Array([1]);
  };
  actionSuggestionService.llmApi = {
    uploadImage: async () => ({ status: 200, data: 'shot' }),
    generateActionSuggestionStream: async () => {
      requests += 1;
      return new ReadableStream({ start: (c) => c.close() });
    },
  };
  const settle = () => new Promise((resolve) => setTimeout(resolve, 10));
  const before = actionSuggestionService.getSuggestions().length;

  await actionSuggestionService.captureScreenshot();
  await settle();
  check(
    'captureScreenshot takes no screenshot during a mock interview',
    grabs === 0 && actionSuggestionService.getSuggestions().length === before
  );
  check(
    'and does not report having uploaded anything',
    actionSuggestionService.hasCaptures() === false
  );

  await actionSuggestionService.startGenerateSuggestion();
  await settle();
  check('startGenerateSuggestion asks for nothing during a mock interview', requests === 0);

  // The same calls do go through in a live interview, or the checks above prove nothing.
  appStateService.updateState({ mockInterview: null });
  await actionSuggestionService.captureScreenshot();
  await settle();
  check('a live interview does capture', grabs === 1 && actionSuggestionService.hasCaptures());
  appStateService.updateState({ mockInterview: activeMockSession });
  await actionSuggestionService.clearImages();
  check(
    'clearImages clears nothing during a mock interview',
    actionSuggestionService.hasCaptures() === true
  );
  appStateService.updateState({ mockInterview: null });
  await actionSuggestionService.clear();

  // Once the mock session ends, the ordinary RunningState gate takes back over - these are not
  // permanently disabled by having run once during a mock session.
  appStateService.updateState({ runningState: 'idle', mockInterview: null });
  await actionSuggestionService.captureScreenshot();
  check(
    'after the mock session ends, the ordinary Idle refusal still works',
    grabs === 1 && actionSuggestionService.getSuggestions().length === before
  );
  actionSuggestionService.captureScreenshotAsGrayscale = realGrab;
  actionSuggestionService.llmApi = realApi;

  return failures;
}

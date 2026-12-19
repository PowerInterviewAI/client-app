/**
 * English, and the shape every other locale is checked against.
 *
 * `Translation` below is `typeof en`, so a locale file is an object literal assigned to that
 * type: a key Russian is missing, or one it spells differently, is a build error rather than a
 * string that renders as a key at runtime. That is the whole reason this is a typed object
 * instead of i18next - for a handful of locales with no lazy loading and no namespacing, a runtime
 * lookup buys nothing and costs a silent fallback on the one screen nobody checked.
 *
 * Strings that take a value are functions rather than templates with placeholders, which keeps
 * them type-checked by their callers and lets a locale put the value where its own grammar
 * needs it - including Russian's three plural forms, which no `{{count}}` can express.
 *
 * Grouped by the surface that renders them, and `common` holds only words that genuinely mean
 * the same thing everywhere. A button that happens to read "Close" on two screens is two keys
 * if the two could ever want different words.
 */
export const en = {
  common: {
    cancel: 'Cancel',
    close: 'Close',
    back: 'Back',
    continue: 'Continue',
    finish: 'Finish',
    retry: 'Retry',
    view: 'View',
    loading: 'Loading…',
    /**
     * A label with its keyboard shortcut after it, which is the shape most of the control bar's
     * tooltips take. A locale that wanted a different separator changes it here once.
     */
    withCombo: (label: string, combo: string) => `${label} (${combo})`,
  },

  uiLanguageField: {
    label: 'App language',
    description: 'Buttons, menus and messages. Separate from the interview language.',
  },

  onboarding: {
    /** Over the progress bar on a first run, where the wizard is compulsory. */
    firstRunEyebrow: (appName: string) => `Set up ${appName}`,
    /** The same screen re-opened from Configuration, where it is neither first nor compulsory. */
    guideEyebrow: 'Setup guide',
    progress: (current: number, total: number, label: string) =>
      `Step ${current} of ${total} · ${label}`,

    steps: {
      uiLanguage: {
        label: 'App language',
        title: 'Which language should the app be in?',
        description: 'Pick the one you read most easily. The rest of setup follows it.',
      },
      profile: {
        label: 'Profile',
        title: 'Tell us who you are',
        description:
          'Suggestions are written from your experience. Optional: without it, answers stay general.',
      },
      context: {
        label: 'Job context',
        title: 'What are you interviewing for?',
        description: 'Optional. Paste the job description for answers tailored to the role.',
      },
      language: {
        label: 'Language',
        title: 'Pick your interview language',
      },
      microphone: {
        label: 'Microphone',
        title: 'Choose your microphone',
        description: 'Pick the microphone you will speak into and test it.',
      },
      mode: {
        label: 'Suggestions',
        title: 'How should suggestions read?',
      },
      mockHints: {
        label: 'Mock interview',
        title: 'Live suggestions in a mock interview?',
      },
      zoom: {
        label: 'Size',
        title: 'Is this comfortable to read?',
      },
    },

    blocked: {
      accountUnreachable:
        'Your account could not be reached, so nothing typed here can be saved yet.',
    },

    loadingAccount: 'Loading your account…',
    accountUnreachable:
      'Could not reach your account. Nothing typed here can be saved until it comes back.',

    skip: 'Skip for now',
    skipTooltip: 'You can run setup again later from Configuration',

    allSet: 'You are all set',
    profileNotSavedOnSkip: 'Setup skipped, but your profile was not saved. Try again from Account.',
    completionNotRecorded: 'Setup skipped, but we could not record that. It may be offered again.',
    saveProfileFailed: 'Failed to save your profile',
    finishFailed: 'Could not save your setup. Check your connection and try again.',
  },

  configuration: {
    title: 'Configuration',
    sections: {
      general: 'General',
      interview: 'Interview',
      display: 'Display',
      window: 'Window & privacy',
      help: 'Help',
    },
    setupGuide: {
      title: 'Setup guide',
      description: 'Walk through everything on this page, and your profile, one step at a time.',
      action: 'Run setup',
    },
    logs: {
      title: 'Logs',
      description:
        "The app's log file, for a support request. It holds what happened, never what was said.",
      action: 'Open folder',
      failed: 'Could not open the log folder.',
    },
    hotkeys: {
      title: 'Keyboard shortcuts',
      description: 'Everything you can reach without touching the app during an interview.',
    },
  },

  auth: {
    fields: {
      email: 'Email',
      password: 'Password',
      username: 'Username',
      confirmPassword: 'Confirm Password',
      newPassword: 'New password',
      confirmNewPassword: 'Confirm new password',
      verificationCode: 'Verification code',
      resetCode: 'Reset code',
    },

    signIn: {
      title: 'Sign in',
      description: (appName: string) => `Use your account to access ${appName}`,
      submit: 'Sign in',
      submitting: 'Signing in…',
      rememberMe: 'Remember me',
      noAccount: 'Don’t have an account? Create one',
      forgotPassword: 'Forgot your password?',
    },

    signup: {
      title: 'Create account',
      description: (appName: string) => `Register a new account for ${appName}`,
      sendCode: 'Send code',
      sending: 'Sending…',
      haveAccount: 'Already have an account? Sign in',
      /**
       * Conditional on purpose. The backend answers the same whether or not the address already
       * has an account, so a flat "we sent you a code" is wrong half the time - and saying which
       * happened would put the account enumeration back over the top of the fix.
       */
      codeNotice: (email: string) =>
        `If ${email} does not already have an account, we sent a verification code to it. Paste the code below. If it does, we sent a note explaining how to sign in instead. Nothing after a minute? Check your spam or junk folder.`,
      verify: 'Verify',
      verifying: 'Verifying…',
      changeEmail: 'Change email',
      resendCode: 'Resend code',
      requestResent: 'Request sent again.',
      resendFailed: 'Failed to resend.',
      create: 'Create account',
      creating: 'Creating…',
      sendCodeFailed: 'Failed to send verification code. Please try again.',
      invalidCode: 'Invalid or expired verification code.',
      succeeded: 'Account created. Please sign in.',
      failed: 'Signup failed. Please try again.',
    },

    reset: {
      title: 'Reset password',
      description: (appName: string) => `Set a new password for your ${appName} account`,
      sendResetCode: 'Send reset code',
      sending: 'Sending…',
      backToSignIn: 'Back to sign in',
      codeNotice: (email: string) =>
        `If an account exists for ${email}, we sent a reset code to it. Paste the code below. It can only be used once, and the email says when it expires. Nothing after a minute? Check your spam or junk folder.`,
      verify: 'Verify',
      verifying: 'Verifying…',
      changeEmail: 'Change email',
      resendCode: 'Resend code',
      codeResent: 'Reset code resent.',
      resendFailed: 'Could not resend the reset code.',
      signsYouOut: 'Setting a new password signs you out on every device.',
      setNewPassword: 'Set new password',
      saving: 'Saving…',
      done: 'Password reset',
      startOver: 'Start over',
      sendFailed: 'Could not send a reset code. Please try again.',
      verifyFailed: 'Could not verify the reset code.',
      succeeded: 'Password reset. Please sign in with your new password.',
      /** Retrying the same code cannot work, so this sends them for a new one. */
      failed: 'Password reset failed. The code may have expired - request a new one.',
    },

    passwordsDoNotMatch: 'Passwords do not match',
    nameRequired: 'Enter your name.',

    passwordHint: 'At least 8 characters.',

    passwordTooLong: 'That password is too long. Use fewer characters.',

    /** A shape the backend can never accept, caught before the request (`isMalformedEmail`). */
    invalidEmail: 'Enter a valid email address.',

    /**
     * Fallbacks for a failure the backend did not describe. Anything it does send is passed
     * through untranslated - the client cannot translate a string it did not write.
     */
    errors: {
      sendCodeFailed: 'Failed to send verification code',
      invalidCode: 'Invalid or expired verification code',
      loginFailed: 'Login failed',
      signupFailed: 'Signup failed',
      logoutFailed: 'Logout failed',
      sendResetCodeFailed: 'Failed to send password reset code',
      invalidResetCode: 'Invalid or expired reset code',
      resetFailed: 'Password reset failed',
    },
  },

  home: {
    welcome: (firstName: string) => `Welcome back, ${firstName}`,
    welcomeAnonymous: 'Welcome back',
    subtitle: 'Practise against an AI interviewer, or get live help during a real call.',

    mock: {
      title: 'Start mock interview',
      ready: 'The AI asks, you answer out loud, and you get a scored report at the end.',
      unsupported: 'Not available on this server yet. Update the app, or try again later.',
      liveRunning: 'Stop the live assistant first - the two cannot share your microphone.',
      unaffordable: 'Not enough free time left. Subscribe to keep practising.',
    },

    live: {
      title: 'Start live assistant',
      resumeTitle: 'Back to your interview',
      ready: 'Transcribes your real interview and suggests answers as it happens.',
      running: 'Your live assistant is already running.',
      mockRunning: 'Finish the mock interview first - the two cannot share your microphone.',
      unaffordable: 'Not enough free time left. Subscribe to keep interviewing.',
    },

    planLabel: 'Plan',
    planUnavailable: 'Unavailable',
    subscribe: 'Subscription',

    signOutFailed: 'Failed to sign out',
  },

  account: {
    title: 'Account',
    signedInAs: 'Signed in as',
    web: {
      title: 'Password and billing',
      body: 'Change your password and see your payments in your account on the website. It opens in your browser, where you confirm your account to continue.',
      changePassword: 'Change password',
      manage: 'Open account',
    },
    loadFailed: 'Could not load your saved details. Reconnect before editing.',
    save: 'Save Changes',
    saving: 'Saving…',
    saved: 'Account details saved',
    saveFailed: 'Failed to save your account details',
  },

  profileFields: {
    fullName: 'Full name',
    fullNamePlaceholder: 'The name you go by in the interview',
    fullNameFallback: (name: string) => `Optional - leave empty to go by ${name}`,
    profile: 'Profile',
    profileKinds: 'CV, resume, LinkedIn, etc.',
    profilePlaceholder:
      'Paste your CV/resume, LinkedIn profile, or a short bio. Suggestions are written from this, so more detail means answers that sound like you.',
    context: 'Context',
    contextKinds: 'job description, conversation history, cover letter, etc.',
    contextPlaceholder:
      'Paste the job description, the role requirements, or anything else about the interview you are preparing for.',
    limitReached: (max: number) =>
      `Character limit reached (${max.toLocaleString()}). Extra text was not added.`,
    charactersLeft: (remaining: number) => `${remaining.toLocaleString()} characters left`,
  },

  microphoneField: {
    label: 'Microphone',
    noDevices: 'No microphone was detected. Connect one and it will appear here.',
    selectPlaceholder: 'Select a microphone',
    lookingPlaceholder: 'Looking for microphones…',
    test: 'Test',
    stopTest: 'Stop test',
    openFailed:
      'Could not open this microphone. Check it is connected and that no other app is using it.',
    notConnected: (deviceName: string) =>
      `“${deviceName}” is not connected any more. Pick another microphone.`,
    saySomething: 'Say something - the bar should move while you speak.',
    runningHint: 'The interview is using this microphone. Testing is available once it stops.',
    testHint:
      'Test it before your interview - a silent microphone looks exactly like a quiet room.',
  },

  micLevelMeter: {
    label: 'Microphone input level',
    hearing: 'Hearing you',
    silent: 'Silent',
  },

  startSteps: {
    stepOf: (current: number, total: number) => `Step ${current} of ${total}`,
  },

  micCheck: {
    title: 'Microphone check',
    description: 'Read the sentence aloud. The interview starts as soon as we hear you.',
    descriptionAnySentence:
      'Say a sentence or two aloud. The interview starts as soon as we hear you.',
    microphone: 'Microphone',
    systemDefault: 'System default',
    readAloud: 'Read aloud',
    getReady: 'One moment, getting ready…',
    readNow: 'Go ahead, read it aloud now',
    heardLabel: 'Heard:',
    checkMic: 'Your microphone picks up your voice',
    checkLanguage: (language: string) => `Your words come through in ${language}`,
    wordsDontMatch: (language: string) =>
      `We hear words, but not the sentence. Is ${language} the language you will speak?`,
    passedDoubt: (language: string) =>
      `We heard you, but not the sentence. Is ${language} the language you will speak?`,
    changeLanguage: 'Change language',
    startInterview: 'Start interview',
    change: 'Change',
    sayAnything: (language: string) => `Say anything in ${language}, a short introduction works.`,
    passed: 'We can hear you',
    noSound: 'No sound is reaching the app from this microphone.',
    noWords:
      'We hear sound but no words yet. Speak a little closer, and check the interview language.',
    timedOut: 'No words came through. Check the microphone and the language, then try again.',
    failed: 'The microphone check could not start.',
    unreachable: 'Could not reach the server. Check your internet connection, then try again.',
    tryAgain: 'Try again',
    starting: 'Starting…',
    skip: 'Start without check',
    startAnyway: 'Start anyway',
    skipWarning:
      'We have not heard you yet. If this is the wrong microphone, the app will not hear your answers either.',
    skipWarningNoWords:
      'We hear sound but no words yet. If this is the wrong microphone, the app will not hear your answers either.',
    fix: {
      title: 'How to fix it',
      pickOther:
        'Pick another microphone above, usually the one named after your headset, and watch the bar move as you speak.',
      unmute: 'Check that your headset or microphone is not muted by a switch or button.',
      systemWindows:
        'In Windows sound settings, check the input device and that its volume is not at zero.',
      systemMac:
        'In macOS Sound settings, choose the input device and check that its level moves as you speak.',
      systemOther:
        'In your system sound settings, check the input device and that its volume is not at zero.',
      replug: 'Unplug and replug a USB or Bluetooth headset, then pick it again.',
      openSettings: 'Open sound settings',
    },
  },

  micUnheard: {
    title: 'We have not heard you for a while',
    hintNoSound:
      'Your microphone is not picking up any sound. If you have been answering, check it is not muted, or choose another one.',
    hintNoWords:
      'Your microphone picks up sound but no words. If you have been answering, speak closer, or choose another microphone.',
    stealthHint: (combo: string) => `Press ${combo} to leave stealth mode and change it.`,
    change: 'Change microphone',
  },

  suggestionModeField: {
    label: 'Suggestion style',
    hintOnly: 'Hint-only',
    hintOnlyDescription: 'A headline and keywords to read at a glance. Recommended.',
    fullSentences: 'Full sentences',
    fullSentencesDescription: 'The full answer, written out as you would say it.',
    switchHint: (combo: string) => `Switchable mid-interview from the control bar or ${combo}.`,
  },

  zoomField: {
    label: 'Interface size',
    smaller: 'Smaller',
    larger: 'Larger',
    reset: 'Reset',
    description: (combo: string) => `Scales the whole app. Also on ${combo}.`,
  },

  hideTaskbarField: {
    label: 'Hide taskbar icon during live interviews',
    description:
      'Keeps the window on top (on macOS, the Dock icon is hidden too). It cannot be minimized - relaunch the app if it gets lost.',
  },
  hideFromCaptureField: {
    label: 'Hide window from screen capture',
    description:
      'Keeps screen shares and recordings from seeing the app window, in stealth mode too.',
  },
  liveOpacityField: {
    label: 'Live interview opacity',
    description: (combo: string) =>
      `How see-through the window is while a live interview runs. Stealth mode keeps its own level, cycled with ${combo}.`,
    lower: 'Less opaque',
    higher: 'More opaque',
    current: (value: string) => `Live interview opacity: ${value}`,
  },
  mockHintsField: {
    label: 'Show live suggestions in mock interviews',
    description: "Shows the assistant's answer beside each mock question, to compare with yours.",
  },

  languageField: {
    label: 'Interview language',
    /** Shown inside each item for a language Deepgram's Flux TTS cannot speak. */
    textOnly: 'text only',
    reconnectFailed:
      'Suggestions switched language, but transcription is still reconnecting. Stop and start the assistant if it does not come back.',
    description: 'What is transcribed, and what your suggestions come back in.',
    noVoiceNotice:
      'The interviewer will write its questions instead of speaking them. You still answer out loud, and the scoring is the same.',
  },

  hotkeys: {
    dialogTitle: 'Keyboard Shortcuts',
    dialogDescription: 'Everything you can reach without touching the app during an interview.',

    groups: {
      general: 'General',
      window: 'Window Management',
      panels: 'Scroll Panels',
      triggered: 'Triggered Suggestions',
    },

    /**
     * Keyed by the `Hotkey` enum. The combos stay in `lib/hotkeys.ts`, which is where the
     * platform decides between `Ctrl+Shift+` and `⌃⌥` - a key name is notation rather
     * than prose and does not translate.
     */
    keys: {
      StopAll: {
        title: 'Stop All',
        description:
          'Stop the assistant and leave stealth mode. In a mock interview, asks before ending it.',
      },
      ToggleStealth: {
        title: 'Toggle Stealth',
        description:
          'Make the window a click-through overlay with no taskbar button during a live interview. The same keys bring it back.',
      },
      StealthOpacity: {
        title: 'Stealth Opacity',
        description: 'Cycle the window opacity in stealth mode',
      },
      ToggleSuggestionMode: {
        title: 'Hint-only / Full-sentence',
        description:
          'Switch suggestions between hint-only - a headline plus keyword bullets you can read at a glance - and full sentences. Works in stealth mode too.',
      },
      PlaceWin: {
        title: 'Place Window',
        description: 'Place window in a specific corner, side, or center',
      },
      MoveWin: { title: 'Move Window', description: 'Move window in the specified direction' },
      ResizeWin: {
        title: 'Resize Window',
        description: 'Resize window in the specified direction',
      },
      ZoomInOutReset: {
        title: 'Zoom In/Out/Reset',
        description: 'Adjust or reset UI zoom level',
      },
      ScrollLiveSuggestionPanel: {
        title: 'Scroll Live Panel',
        description: 'Scroll Down/Up/End in the live suggestions panel',
      },
      ScrollActionSuggestionPanel: {
        title: 'Scroll Triggered Panel',
        description: 'Scroll Down/Up/End in the triggered suggestions panel',
      },
      Capture: {
        title: 'Capture Screen',
        description: 'Take a screenshot for triggered suggestions',
      },
      ClearCaptures: { title: 'Clear Captures', description: 'Clear captured screenshots' },
      TriggerWithoutCaptures: {
        title: 'Ask for a Suggestion',
        description: 'Answer the waiting captures, or the conversation if there are none',
      },
      TriggerWithCaptures: {
        title: 'Trigger with Captures',
        description:
          'Generate suggestion referencing screen captures. If no captures exist, attempts to take one before generating.',
      },
    },
  },

  inputPassword: {
    show: 'Show password',
    hide: 'Hide password',
  },

  titlebar: {
    openCommandPalette: 'Open command palette',
    searchActions: 'Search actions',
    unavailableDuringInterview: 'Unavailable during an interview',
    menu: 'Menu',
    minimize: 'Minimize',
    maximize: 'Maximize',
    close: 'Close',
  },

  titlebarMenu: {
    home: 'Home',
    account: 'Account',
    configuration: 'Configuration',
    documentation: 'Documentation',
    language: 'App language',
    lightMode: 'Light mode',
    darkMode: 'Dark mode',
    theme: 'Theme',
    systemMode: 'Match system',
    signOut: 'Sign out',
  },

  commandPalette: {
    title: 'Command Palette',
    description: 'Search for an action, page, or setting.',
    searchPlaceholder: 'Search actions…',
    empty: 'No matching action.',
    groups: {
      goTo: 'Go to',
      session: 'Session',
      app: 'App',
    },
    home: 'Home',
    account: 'Account',
    configuration: 'Configuration',
    subscribe: 'Subscription',
    startMock: 'Start mock interview',
    startLive: 'Start live assistant',
    switchToFullSentence: 'Switch to full-sentence mode',
    switchToHintOnly: 'Switch to hint-only mode',
    documentation: 'Documentation',
    hotkeys: 'Keyboard Shortcuts',
    switchToLight: 'Switch to Light Mode',
    switchToDark: 'Switch to Dark Mode',
    signOut: 'Sign Out',
  },

  controlPanel: {
    stop: 'Stop',
    stopTooltip: 'Stop the assistant',
    stopRunningHint: 'Ends the session, offers to save it, and returns home',
    stopIdleHint: 'Nothing is running - start an interview from the home screen',
    stopTransientHint: 'Available once the session is running',

    /** Why a start was refused, named after the thing that is missing. */
    checks: {
      configUnavailable:
        'Could not load your saved configuration. Reconnecting - try again in a moment.',
      deviceNotFound: (deviceName: string) => `Audio input device "${deviceName}" is not found`,
    },
    startFailed: 'Failed to start assistant',

    /** The live connection and microphone indicator on the control bar. */
    signal: {
      listening: 'Listening',
      reconnecting: 'Reconnecting…',
      micLost: 'Microphone lost - recovering…',
      systemLost: 'Call audio lost - recovering…',
      bothLost: 'Audio lost - recovering…',
      mic: 'Your microphone',
      system: 'Interviewer (call audio)',
      inputConnected: 'connected',
      inputReconnecting: 'reconnecting…',
      inputLost: 'no audio - recovering…',
      reconnectingHint: 'Transcription connection dropped - reconnecting automatically',
      lostHint: 'Another app may have taken the microphone or speakers.',
      unheard: 'Not hearing you',
      unheardHint:
        'No words from your microphone for a while. If you have been speaking, choose another microphone.',
      meterHint:
        'The bars move when each input picks up sound. If yours stay still while you talk, choose another microphone.',
    },
  },

  audioGroup: {
    options: 'Audio options',
    optionsSwapFailed: 'Audio options - could not switch microphone, still using the previous one',
    optionsDeviceNotFound: 'Audio options - the selected microphone was not found',
    optionsUnheard: 'Audio options - no words heard from the microphone for a while',
    dialogTitle: 'Audio Options',
    dialogDescription: 'Choose the microphone you speak into.',
    microphone: 'Microphone',
    selectPlaceholder: 'Select microphone',
    switching: 'Switching microphone…',
    swapFailed: (deviceName: string) =>
      `Could not switch to ${deviceName}. This interview is still using the previous microphone. Stop and start the assistant to use it.`,
    unheard:
      'No words have come through from this microphone for a while. If you have been speaking, pick another one.',
    takesEffectImmediately: 'Takes effect immediately. Transcription keeps running.',
  },

  languageGroup: {
    current: (languageName: string) => `Interview language: ${languageName}`,
    currentHalfApplied: (languageName: string) =>
      `Interview language: ${languageName} - transcription did not switch`,
    tooltip: (nativeName: string) => `Interview Language: ${nativeName}`,
    reconnecting: 'Reconnecting transcription…',
    suggestionsOnly: 'Suggestions only - transcription is still reconnecting',
    speechAndSuggestions: 'Speech recognition and suggestions',
    menuLabel: 'Interview language',
    halfApplied:
      'Suggestions moved, transcription did not. It is still retrying - stop and start the assistant if it does not come back.',
    willReconnect: 'Transcription reconnects; the current sentence may be cut short.',
  },

  languageSearch: {
    placeholder: 'Search languages…',
    empty: 'No language matches.',
  },

  suggestionMode: {
    hintOnlyBadge: 'Hint-only',
    fullSentencesBadge: 'Full sentences',
    hintOnlyMode: 'Hint-only mode',
    fullSentenceMode: 'Full-sentence mode',
    hintOnlySummary: 'Headline + keyword bullets',
    fullSentenceSummary: 'Answers written out in full',
    ariaHintOnly: 'Suggestion mode: hint-only. Switch to full sentences',
    ariaFullSentence: 'Suggestion mode: full sentences. Switch to hint-only',
  },

  toolsGroup: {
    enterStealth: 'Enter stealth mode',
    stealthMode: 'Stealth Mode',
    stealthUnavailable:
      'Available once the live interview is running - there is nothing to hide from yet.',
    stealthAvailable:
      'Makes the window a click-through overlay with no taskbar button. The same shortcut brings it back.',
    captureScreenshot: 'Capture screenshot',
    captureScreenshotTooltip: 'Capture Screenshot',
    captureFailed: 'Failed to capture screenshot',
    clearCaptures: 'Clear captured screenshots',
    clearCapturesTooltip: 'Clear Captures',
    clearCapturesFailed: 'Failed to clear captures',
    generateSuggestion: 'Generate triggered suggestion',
    generateSuggestionTooltip: 'Ask for a Suggestion',
    generateSuggestionFailed: 'Failed to generate suggestion',
  },

  statusPanel: {
    showHotkeys: 'Show Hotkeys',
    showHotkeysLabel: 'Show keyboard shortcuts',
  },

  runningIndicator: {
    idle: 'Idle',
    starting: 'Starting',
    running: 'Running',
    stopping: 'Stopping',
  },

  zoomControl: {
    reset: 'Reset zoom',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
  },

  creditsDisplay: {
    freePlan: 'Free',
    /** The model tier, shown instead of the backend's exact model name. */
    freeModel: 'Lite model',
    sotaModel: 'Max model',
    /** The plan an active subscription was bought as; `other` when the backend did not say. */
    planNames: {
      monthly: 'Monthly',
      quarterly: 'Quarterly',
      yearly: 'Annual',
      other: 'Subscribed',
    },
    date: (ms: number) =>
      new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    /** In the user's own time zone, so it needs no zone label. */
    dateTime: (ms: number) =>
      new Date(ms).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }),
    unlimitedUntil: (date: string) => `Unlimited until ${date}`,
    endsIn: (days: number) => `Ends in ${days} ${days === 1 ? 'day' : 'days'}`,
    freeLeft: (availableTime: string) => `${availableTime} free`,
    duration: (hours: number, minutes: number) => {
      const parts: string[] = [];
      if (hours) parts.push(`${hours} hour${hours > 1 ? 's' : ''}`);
      if (minutes) parts.push(`${minutes} min${minutes > 1 ? 's' : ''}`);
      return parts.join(' ') || '0 mins';
    },
    lessThanAMinute: 'Less than 1 min',
    noFreeTimeLeft: 'No free time left',
  },

  panels: {
    autoScroll: 'Auto-scroll',
    enableAutoScroll: 'Enable auto-scroll',
    scrollToBottom: 'Scroll to bottom',
    goToNewest: 'Go to the newest suggestion',

    interviewer: 'Interviewer',
    suggestedAnswer: 'Suggested answer',

    liveSuggestions: 'Live Suggestions',
    hintAfterQuestion: 'The suggestion appears after the question.',
    noSuggestions: 'No suggestions yet',
    idleNoGeneration: 'Idle - no generation yet',

    triggeredSuggestions: 'Triggered Suggestions',
    noTriggeredSuggestions: 'No triggered suggestions yet',
    suggestionCanceled: 'Suggestion canceled',
    sendingCapture: 'Sending screenshot…',
    captureReady: (combo: string) => `Press ${combo} to get an answer`,
    askAgain: (combo: string) => `Press ${combo} to ask again`,

    mockInterview: 'Mock Interview',
    questionProgress: (current: number, total: number) => `Question ${current} of ${total}`,
    preparingFirstQuestion: 'Preparing your first question…',
    /** Fallback for the candidate's own name in the speaker column before the account loads. */
    you: 'You',
    followUp: 'Follow-up',
    skipped: 'Skipped',
    noAnswer: 'No answer',
  },

  saveHistory: {
    saveAsWord: 'Save as Word',
    saveAsMarkdown: 'Save as Markdown',
    formatHintLive: 'Word to share or print, Markdown to keep as plain text.',
    formatHintMock: 'Word to share or print, Markdown to keep alongside your notes.',
    exportFailed: 'Failed to export interview',

    /**
     * One entry per reason, and the action is named on the button that goes through with it:
     * "Discard" alone is the same word for four different losses.
     */
    live: {
      start: {
        title: 'Save this interview before starting a new one?',
        body: 'The transcript and suggestions will be lost.',
        discard: 'Start without saving',
      },
      close: {
        title: 'Save this interview before closing?',
        body: 'The transcript and suggestions will be lost.',
        discard: 'Close without saving',
      },
      update: {
        title: 'Save this interview before installing the update?',
        body: 'The app restarts and the transcript and suggestions will be lost.',
        discard: 'Install without saving',
      },
      signout: {
        title: 'Save this interview before signing out?',
        body: 'The transcript and suggestions will be lost.',
        discard: 'Sign out without saving',
      },
      'web-account': {
        title: 'Save this interview before opening your account?',
        body: 'Changing your password on the website signs this app out, and the transcript and suggestions would be lost.',
        discard: 'Open without saving',
      },
      stop: {
        title: 'Save this interview?',
        body: 'The interview has ended. Its transcript and suggestions are not saved anywhere yet.',
        discard: 'Discard and go home',
      },
      'mock-done': {
        title: 'Save your report before you finish?',
        body: 'Your score, feedback and answers will be lost.',
        discard: 'Finish without saving',
      },
      'mock-again': {
        title: 'Save this report before the next round?',
        body: 'This score, feedback and your answers will be replaced.',
        discard: 'Practise again without saving',
      },
    },

    /** What the same reasons say when the thing at risk is a mock report. */
    mock: {
      start: {
        title: 'Save your mock interview report first?',
        body: 'This report and your answers will be lost.',
        discard: 'Start without saving',
      },
      close: {
        title: 'Save your mock interview report before closing?',
        body: 'This report and your answers will be lost.',
        discard: 'Close without saving',
      },
      update: {
        title: 'Save your mock interview report before installing the update?',
        body: 'The app restarts and this report and your answers will be lost.',
        discard: 'Install without saving',
      },
      signout: {
        title: 'Save your mock interview report before signing out?',
        body: 'This report and your answers will be lost.',
        discard: 'Sign out without saving',
      },
      'web-account': {
        title: 'Save your mock interview report before opening your account?',
        body: 'Changing your password on the website signs this app out, and this report and your answers would be lost.',
        discard: 'Open without saving',
      },
      stop: {
        title: 'Save your mock interview report?',
        body: 'The interview has ended. This report is not saved anywhere yet.',
        discard: 'Discard and go home',
      },
    },
  },

  screenCapture: {
    hide: 'Hide window',
    capturableLabel: 'Visible to capture',
    capturableHint:
      'Screen shares and recordings can see this window. Turn on "Hide window from screen capture" in Configuration to hide it.',
    limitedLabel: 'Capture limited',
    limitedHint:
      'Hidden from most capture, but on macOS newer recorders and some meeting apps can still see this window.',
    protectedLabel: 'Invisible to capture',
    protectedHint: 'Screen shares and recordings cannot see this window.',
    capturableTitle: 'Screen shares can see this window',
    capturableDescription:
      'Anyone watching your share or recording sees the app, in stealth mode too.',
    limitedTitle: 'Hiding is limited on macOS',
    limitedDescription: 'Newer recorders and some meeting apps on macOS still see it.',
    hideIcon: 'Hide icon',
    taskbarVisibleTitle: 'Your taskbar shows the app icon',
    dockVisibleTitle: 'Your Dock shows the app icon',
    iconVisibleDescription: 'A full-screen share shows it. Hiding it also keeps the window on top.',
    taskbarHiddenTitle: 'Taskbar icon hidden',
    dockHiddenTitle: 'Dock icon hidden',
    iconHiddenDescription: 'Hidden while the interview runs; the window stays on top.',
    iconVisibleHint: 'A full-screen share shows it. Stealth mode hides it.',
  },

  contextReminder: {
    title: 'No interview context set',
    description:
      'Suggestions will be written from your profile alone, without knowing the role you are interviewing for.',
    descriptionNoProfile:
      'Suggestions will be general, without your CV or the role you are interviewing for.',
    noProfile:
      'No CV on your account, so answers stay general and invent nothing about you. Add it for answers about your own experience.',
    hint: 'Add the job description, notes from earlier rounds, a cover letter, or anything else about this interview for answers tailored to it.',
    edit: 'Add context',
    proceed: 'Start anyway',
    setTitle: 'Is your context up to date?',
    setDescription:
      'Suggestions and mock questions are tailored to the context saved on your account. If it still describes an earlier interview, they will be for the wrong role.',
    review: 'Review context',
    confirm: 'It is up to date',
    notSet: 'Not set',
  },

  permissionGate: {
    title: 'Permissions Required',
    microphone: 'Microphone',
    micChecking: 'Checking…',
    micGranted: 'Access granted',
    micBlocked: 'Enable in System Settings, then click Check Again',
    micRequired: 'Required to capture your voice',
    grantAccess: 'Grant Access',
    openSettings: 'Open Settings',
    screenRecording: 'Screen Recording',
    screenChecking: 'Checking…',
    screenNeedsRelaunch: 'Granted - restart the app to apply before starting',
    screenGranted: 'Access granted',
    screenNotDetermined: 'Will be requested when recording starts',
    screenBlocked: 'Enable in System Settings, then restart the app to apply',
    systemAudio: 'System Audio',
    systemAudioRequired: 'Needed to hear the interviewer. Plays a short, quiet tone.',
    systemAudioChecking: 'Listening for the tone… If macOS asks, allow access.',
    systemAudioNotHeard:
      'The tone was not heard. Enable it in System Settings, then click Check Again. You can start without it, but the interviewer may not be heard.',
    restartApp: 'Restart App',
    checking: 'Checking…',
    checkAgain: 'Check Again',
    start: 'Start',
  },

  exportToast: {
    exported: (format: string) => `Interview exported as ${format}`,
    markdown: 'Markdown',
    word: 'Word',
    openFileLabel: 'Open the exported file',
    openFile: 'Open file',
    showInFolderLabel: 'Show the exported file in its folder',
    showInFolder: 'Show in folder',
    dismiss: 'Dismiss',
  },

  notices: {
    connecting: 'Connecting to server…',
    starting: 'Starting…',
    stopping: 'Stopping…',
    dismiss: 'Dismiss',
  },

  updateNotification: {
    available: (version: string) => `Required update: v${version}`,
    availableDescription:
      'This update is required. It downloads in the background, and until it is installed some features may not work.',
    downloading: (percent: string) => `Downloading update… ${percent}%`,
    downloadProgress: (transferredMb: string, totalMb: string) =>
      `${transferredMb} MB / ${totalMb} MB`,
    downloaded: (version: string) => `Required update ready: v${version}`,
    downloadedDescriptionMac:
      'Install it now: open the installer and drag the app into Applications. Until you do, some features may not work.',
    downloadedDescription: 'Restart now to install it. Until you do, some features may not work.',
    openInstaller: 'Open Installer',
    restartNow: 'Restart Now',
  },

  mock: {
    setup: {
      title: 'Mock interview',
      description: 'The AI asks, you answer out loud. Nothing is saved unless you export it.',
      start: 'Start mock interview',
      starting: 'Starting…',
      seniority: 'Seniority',
      seniorityOptions: {
        junior: 'Junior',
        mid: 'Mid-level',
        senior: 'Senior',
        staff: 'Staff+',
      },
      questions: 'Questions',
      /** `about 8 minutes` is the shape; the count drives the plural in both columns. */
      questionOption: (count: number, minutes: number) => `${count} questions, ~${minutes} min`,
      difficulty: 'Difficulty',
      difficultyOptions: {
        easy: {
          label: 'Warm-up',
          description: 'Straightforward questions, one clear ask each.',
        },
        standard: {
          label: 'Standard',
          description: 'What an ordinary interviewer would actually ask.',
        },
        hard: {
          label: 'Hard',
          description: 'Probing questions on trade-offs and edge cases.',
        },
      },
      languageDescription:
        'What the interviewer asks in, what is transcribed, and what your feedback comes back in.',
      /** An estimate, not a limit: a free session spends free time by the minute for as long as it takes. */
      estimate: (minutes: number) => `Usually about ${minutes} minutes.`,
      unlimited: 'Unlimited with your subscription.',
      covers: (minutes: number) =>
        `Your free time covers about ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`,
      endsEarly: 'The session ends when your free time runs out, and you still get your report.',
    },

    session: {
      heading: 'Mock interview session',
      starting: 'Starting…',
      generating: 'Thinking of the next question…',
      evaluating: 'Thinking…',
      scoring: 'Scoring the interview…',
      stopping: 'Ending the interview…',
      speaking: 'Interviewer is speaking. Your mic is off while the question plays.',
      /**
       * Says what the gate actually does. It holds the transcript as well as the clock, so a
       * candidate who starts talking before pressing it would watch their answer go nowhere.
       */
      readThenReady: 'Read the question. Your answer is recorded from when you are ready.',
      listening: 'Listening…',
      ready: "I'm ready",
      doneAnswering: 'Done answering',
      doneAnsweringTooltip: 'Submit your answer and move on',
      toggleHints: 'Toggle live suggestions',
      hintsOn: 'Live Suggestions: On',
      hintsOff: 'Live Suggestions: Off',
      hintsOnHint: 'Shows what the live assistant would answer',
      hintsOffHint: 'Practise without suggestions',
      endInterview: 'End interview',
      /** `done` is the label of the button that ends an answer. */
      howTo: (done: string) =>
        `Answer out loud, as you would in the room. Press “${done}” when you finish. A long pause sends your answer too.`,
      /** The seconds left follow both of these, so each ends where a number fits. */
      pausing: 'Go on, or your answer is sent in',
      nothingHeard: 'Nothing heard - check your microphone. Skipping in',
      notHearing: 'Connection lost - reconnecting. What you say now may not be heard.',
      microphoneLost: 'Your microphone stopped. Check that it is connected.',
      endTitle: 'End the interview?',
      endScored:
        'Your answers so far will be scored now. You cannot come back to the remaining questions.',
      endEmpty: 'You have not answered anything yet, so there will be no report.',
      endWhileScoring:
        'Your report is still being written. Ending now keeps your answers but leaves them without a score.',
      keepGoing: 'Keep going',
      startFailed: 'Failed to start the mock interview',
      startingPage: 'Starting mock interview…',
    },

    report: {
      heading: 'Mock interview report',
      verdictExcellent: 'Excellent',
      verdictStrong: 'Strong',
      verdictDeveloping: 'Developing',
      verdictNeedsWork: 'Needs work',
      scoreFailed: (reason: string) =>
        `The overall score could not be produced (${reason}). Your answers are still shown below and can still be exported.`,
      scoreAgain: 'Score again',
      scoring: 'Scoring…',
      overallScore: 'Overall score',
      strengths: 'Strengths',
      gaps: 'Gaps',
      nothingNoted: 'Nothing specific noted.',
      perQuestion: 'Per-question breakdown',
      yourAnswer: 'Your answer',
      noAnswerRecorded: '(no answer recorded)',
      score: 'Score',
      strongerAnswer: 'Stronger answer',
      saveAsWord: 'Save as Word',
      saveAsMarkdown: 'Save as Markdown',
      exportFailed: 'Failed to export the report',
      practiseAgain: 'Practise again',
      done: 'Done',
    },
  },

  mainRoute: {
    redirectingToLogin: 'Redirecting to login…',
    authenticating: 'Authenticating…',
    awaitingFirstQuestion: {
      title: 'Listening for the first question…',
      starting: 'Starting your interview…',
      description:
        'Suggestions appear here as soon as the interviewer asks something. Shortcuts that help mid-interview:',
      interviewerUnheard:
        'We can hear you, but not the interviewer yet. Make sure the call is playing through this computer.',
    },
  },

  documentation: {
    intro: (appName: string) =>
      `${appName} is an AI-powered assistant that enhances your interview experience with real-time suggestions, on-screen code recommendations.`,
    docsLead: 'For full documentation, visit ',
    docsLinkText: (domain: string) => `${domain}/docs`,
    docsTrailing: '. Press Cmd/Ctrl+K anywhere in the app to search for an action.',

    lostWindow: {
      title: 'Lost the window?',
      body: (appName: string) =>
        `In stealth mode ${appName} leaves the taskbar and the macOS Dock so it is not visible when you share your screen, which also means a minimized window has no button to click. Just launch ${appName} again: it does not start a second copy, it brings this window back. Outside stealth mode the usual taskbar button and Dock icon are there, unless you turned on "Hide taskbar icon during live interviews".`,
    },

    language: {
      title: 'Interviewing in another language',
      oneSetting:
        "One setting covers the whole session: which speech model transcribes the call, what language suggestions are written in, and the language of the exported report. Set it from the language button on the control bar, from the configuration page, or in the mock interview's setup dialog - they all change the same thing.",
      supported: (count: number) => `${count} languages are supported:`,
      midInterview:
        'You can change it mid-interview. Suggestions follow immediately, from the next answer onward. Speech recognition takes a moment longer: it reconnects, so the sentence being spoken at that instant may be cut short in the transcript.',
      textOnly:
        'In a mock interview, a language marked “text only” in the setup dialog has no voice available: the interviewer writes its questions instead of speaking them. You still answer out loud and the scoring is unchanged.',
      /**
       * The app's own chrome is a second, separate setting, and this is the only place that
       * says so in full - the two are routinely different for the same user.
       */
      appLanguageTitle: 'The app is in its own language',
      appLanguageBody:
        'The language above is the interview. The language the app itself is written in - its buttons, headings and messages - is a separate setting on the configuration page, and it is also the first thing the first-run setup asks. Neither is guessed from the other: a Russian speaker interviewing in English wants an English transcript and a Russian app.',
    },

    microphone: {
      title: 'Changing microphone mid-interview',
      body: 'The microphone button on the control bar stays available while an interview is running. If your headset dies, is unplugged, or was the wrong device to begin with, pick another one there rather than stopping the assistant - stopping it clears the transcript and the suggestions with it.',
      immediate:
        'The change takes effect immediately and transcription keeps running, so nothing is cut short. If the device you pick cannot be opened - unplugged, or in use by another app - the interview carries on using the previous one and the app says so.',
    },

    suggestionStyle: {
      title: 'Hint-only vs. full-sentence suggestions',
      body: 'Hint-only is the default: each suggestion arrives as a one-line headline plus keyword bullets, so you can take it in at a glance and keep talking. Full-sentence writes the answer out the way it would be spoken - more to read, less to improvise.',
      switching: (combo: string) =>
        `Switch between them on the control bar, on the configuration page, or with ${combo}, which works in stealth mode too. Suggestions already on screen keep the style they were generated in; only the next one changes.`,
    },

    settings: {
      title: 'Where your settings live',
      accountLabel: 'Account',
      accountBody:
        ' holds who you are - the name you go by, the profile or CV your suggestions are written from, and the job context you are interviewing against. Your password, plan and payments are in your account on the website, which it opens for you.',
      configurationLabel: 'Configuration',
      configurationBody:
        ' holds how the interview runs - the app language, your microphone (with a test), the interview language, and the suggestion style. Nothing there needs saving; each change takes effect as you make it.',
      both: 'Both are in the navigation bar on the left and in the Cmd/Ctrl+K palette. A new install is walked through all of it once on first launch.',
    },

    hotkeys: 'Hotkeys',
  },

  payment: {
    title: 'Subscription',
    historyLink: 'Payment history',

    buy: {
      extend: 'Extend',
      opening: 'Opening…',
      checkoutOnWeb: 'Checkout opens in your browser, where you confirm your account to continue.',
      openFailed: 'Could not open your browser.',
      features: {
        unlimited: 'Unlimited live and mock interviews',
        model: 'Our most capable AI model',
        noRenewal: 'Prepaid - no auto-renewal',
      },
      currentPlan: 'Your plan',
      subscribedUntil: (plan: string, date: string) => `${plan}, until ${date}`,
      daysLeft: (days: number) => `${days} ${days === 1 ? 'day' : 'days'} left`,
      freePlan: 'Free plan',
      freeLeft: (duration: string) => `${duration} of interviews left on the Lite model.`,
      freeUsedUp: 'No free time left. Subscribe to keep interviewing.',
      duration: (hours: number, minutes: number) => {
        const parts: string[] = [];
        if (hours) parts.push(`${hours} hour${hours === 1 ? '' : 's'}`);
        if (minutes) parts.push(`${minutes} minute${minutes === 1 ? '' : 's'}`);
        return parts.join(' ') || '0 minutes';
      },
      loadingPlans: 'Loading plans…',
      mostPopular: 'Most popular',
      planDescriptions: {
        monthly: 'Unlimited interviews on the Max model for one month',
        quarterly: 'Unlimited interviews on the Max model for three months',
        yearly: 'Unlimited interviews on the Max model for a year',
      },
      perMonth: ' / month',
      billedAs: (price: number, months: number) =>
        `$${price} paid once, for ${months} ${months === 1 ? 'month' : 'months'}`,
      save: (percent: number) => `Save ${percent}%`,
      prepaid: 'Paid once in crypto. A pass never renews on its own.',
      refundPrompt: 'Need a refund?',
      refundContact: 'Contact support',
      extends: 'Your subscription is active: a new pass adds its time after the current end date.',
      buy: 'Choose',
    },

    errors: {
      getPlans: 'Failed to get plans',
    },
  },

  settingsToasts: {
    saveMicrophoneFailed: 'Failed to save the selected microphone',
    microphoneSwapFailed: 'Saved, but the interview is still using the previous microphone',
    microphoneSwapFailedHint: 'Check the device is connected, then stop and start the assistant.',
    saveLanguageFailed: 'Failed to save interview language',
    languageHalfApplied: 'Suggestions switched language; transcription is still reconnecting',
    languageHalfAppliedHint:
      'It keeps retrying. Stop and start the assistant if it does not come back.',
    saveSuggestionModeFailed: 'Failed to save the suggestion mode',
    saveMockHintsFailed: 'Failed to save live suggestions setting',
    saveHideTaskbarFailed: 'Could not save the taskbar setting. Please try again.',
    saveAllowScreenCaptureFailed: 'Could not save the screen capture setting. Please try again.',
    saveLiveOpacityFailed: 'Could not save the live interview opacity. Please try again.',
    saveUiLanguageFailed: 'Failed to save the app language',
  },

  assistant: {
    cannotReachServer: 'Could not reach the server. Check your connection and try again.',
    microphoneUnavailable:
      'Could not open the microphone. Check that it is connected, allowed, and not in use by another app.',
    mockRunning: 'Stop the mock interview before starting a live session.',
    stoppedUncleanly: 'The assistant stopped, but not everything shut down cleanly',
    stoppedUncleanlyHint: 'Restart the app if transcription or suggestions keep arriving.',
    startFailed: 'Failed to start assistant',
    stopFailed: 'Failed to stop the assistant',
    screenCaptureTimedOut: 'Screen capture timed out. Please try again.',
  },

  /** The one start rule live and mock share: subscribed, or at least a minute of free time. */
  creditGate: {
    tooLow: 'Not enough free time to start',
    outOfCredits: 'Out of free time - the session has ended',
    outOfCreditsHint: 'Subscribe for unlimited interviews.',
    replaced: 'Interview ended - a new one started on this account',
    replacedHint: 'An account can run one interview at a time.',
    lowBalance: (minutes: number) =>
      `About ${minutes} ${minutes === 1 ? 'minute' : 'minutes'} of free time left`,
    lowBalanceHint: 'The session ends when your free time runs out.',
    tooLowHint:
      'A session needs at least a minute. Subscribe for unlimited interviews on the Max model.',
    subscribe: 'See plans',
  },

  /** Toasts for a subscription about to end, or just ended; see `useSubscriptionExpiryWarning`. */
  subscriptionExpiry: {
    endingSoon: (days: number) =>
      `Your subscription ends in ${days} ${days === 1 ? 'day' : 'days'}`,
    endingSoonHint:
      'Buy another pass to keep interviews unlimited. Its time is added after the current end date.',
    ended: 'Your subscription has ended',
    endedHint: 'Interviews now use your free time on the Lite model.',
  },

  trialNotice: {
    /**
     * Split into lead / emphasis / tail rather than one sentence with a `<strong>` in it,
     * because where the emphasised words sit in the sentence is a property of the language:
     * English puts "free tier" before the noun it qualifies and Russian puts its equivalent
     * after it, so the tail is what absorbs the difference.
     */
    freeTierLead: 'Free plan: 15 minutes of interviews, every feature, on the ',
    freeTier: 'Lite',
    freeTierTail: ' model.',
    sotaLead: 'Subscribe for unlimited interviews on the ',
    sota: 'Max',
    sotaTail: ' model.',
  },
};

export type Translation = typeof en;

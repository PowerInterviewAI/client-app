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
        description: 'Suggestions are written from your experience, so this is required.',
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
        description:
          'Pick the microphone you will speak into and test it. Use headphones - on speakers the app can stop answering.',
      },
      mode: {
        label: 'Suggestions',
        title: 'How should suggestions read?',
      },
      mockHints: {
        label: 'Mock interview',
        title: 'Hints in a mock interview?',
      },
      zoom: {
        label: 'Size',
        title: 'Is this comfortable to read?',
      },
      transcript: {
        label: 'Transcript',
        title: 'Show a live transcript?',
      },
    },

    blocked: {
      accountUnreachable:
        'Your account could not be reached, so nothing typed here can be saved yet.',
      needName: 'Add your full name to continue.',
      needProfile: 'Add your profile to continue.',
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
      noAccount: 'Don’t have account? Create a new one.',
      forgotPassword: 'Forgot your password?',
    },

    signup: {
      title: 'Create account',
      description: (appName: string) => `Register a new account for ${appName}`,
      sendCode: 'Send code',
      sending: 'Sending…',
      haveAccount: 'Already have account? Just login',
      /**
       * Conditional on purpose. The backend answers the same whether or not the address already
       * has an account, so a flat "we sent you a code" is wrong half the time - and saying which
       * happened would put the account enumeration back over the top of the fix.
       */
      codeNotice: (email: string) =>
        `If ${email} does not already have an account, we sent a verification code to it. Paste the code below. If it does, we sent a note explaining how to sign in instead.`,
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
      succeeded: 'Signup successful! Please login.',
      failed: 'Signup failed. Please try again.',
    },

    reset: {
      title: 'Reset password',
      description: (appName: string) => `Set a new password for your ${appName} account`,
      sendResetCode: 'Send reset code',
      sending: 'Sending…',
      backToSignIn: 'Back to sign in',
      codeNotice: (email: string) =>
        `If an account exists for ${email}, we sent a reset code to it. Paste the code below. It can only be used once, and the email says when it expires.`,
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
      changePasswordFailed: 'Change password failed',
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
    password: {
      title: 'Password',
      description: 'Change your account password',
      action: 'Change Password',
      codeSent: (email: string) => `We sent a reset code to ${email}. Paste it below.`,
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

  transcriptPanelField: {
    label: 'Show the transcript panel',
    description: (combo: string) => `Live transcript under your suggestions. Toggle with ${combo}.`,
  },

  hideTaskbarField: {
    label: 'Hide taskbar icon during live interviews',
    description:
      'Keeps the window on top (on macOS, the Dock icon is hidden too). It cannot be minimized - relaunch the app if it gets lost.',
  },
  allowScreenCaptureField: {
    label: 'Allow screen capture',
    description:
      'Lets screen shares and recordings see the app window. Applies in stealth mode too.',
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
    label: 'Show hints in mock interviews',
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

  changePassword: {
    title: 'Change Password',
    description: 'Enter your current password and choose a new one.',
    current: 'Current Password',
    currentPlaceholder: 'Enter current password',
    next: 'New Password',
    nextPlaceholder: 'Enter new password',
    confirm: 'Confirm New Password',
    confirmPlaceholder: 'Confirm new password',
    submit: 'Change Password',
    submitting: 'Changing…',
    mismatch: 'The new passwords do not match.',
    succeeded: 'Password changed successfully',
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
      StopAll: { title: 'Stop All', description: 'Stop assistant and exit stealth mode' },
      ToggleStealth: {
        title: 'Toggle Stealth',
        description:
          'Make the window a click-through overlay with no taskbar button during a live interview. The same keys bring it back.',
      },
      StealthOpacity: {
        title: 'Stealth Opacity',
        description: 'Cycle the window opacity in stealth mode',
      },
      ToggleTranscript: {
        title: 'Toggle Transcription',
        description: 'Show or hide the transcription dock - works in stealth mode too',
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
        title: 'Trigger without Captures',
        description: 'Generate suggestion without captures',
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
    hideTranscript: 'Hide Transcript',
    showTranscript: 'Show Transcript',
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
      nameMissing: 'Full name is not set',
      profileMissing: 'Profile data is not set',
      noMicrophone: 'No microphone was detected. Connect one and try again.',
      deviceNotFound: (deviceName: string) => `Audio input device "${deviceName}" is not found`,
    },
    startFailed: 'Failed to start assistant',

    /** The live connection and microphone indicator on the control bar. */
    signal: {
      listening: 'Listening',
      reconnecting: 'Reconnecting…',
      listeningHint: 'Microphone and transcription are connected',
      reconnectingHint: 'Transcription connection dropped - reconnecting automatically',
      audioLost: 'Audio lost - recovering…',
      audioLostHint:
        'No audio is reaching transcription - getting it back automatically. Another app may have taken the microphone or speakers.',
    },
  },

  audioGroup: {
    options: 'Audio options',
    optionsSwapFailed: 'Audio options - could not switch microphone, still using the previous one',
    optionsDeviceNotFound: 'Audio options - the selected microphone was not found',
    dialogTitle: 'Audio Options',
    dialogDescription: 'Select physical microphone that you use.',
    microphone: 'Microphone',
    selectPlaceholder: 'Select microphone',
    switching: 'Switching microphone…',
    swapFailed: (deviceName: string) =>
      `Could not switch to ${deviceName}. This interview is still using the previous microphone. Stop and start the assistant to use it.`,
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
    hideTranscription: 'Hide Transcription',
    showTranscription: 'Show Transcription',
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
    generateSuggestionTooltip: 'Generate Suggestion',
    generateSuggestionFailed: 'Failed to generate suggestion',
    clear: 'Clear',
    clearInterview: 'Clear the interview',
    clearFailed: 'Failed to clear',
    exportInterview: 'Export Interview',
    exportTheInterview: 'Export the interview',
    nothingToExport: 'There is nothing to export yet',
    nothingToExportDescription:
      'Run an interview first, then export the transcript and suggestions.',
    exportFailed: 'Failed to export interview',
    exportDocx: 'Word Document (.docx)',
    exportMarkdown: 'Markdown (.md)',
  },

  statusPanel: {
    transcript: 'Transcript',
    transcriptionShown: (combo: string) => `Transcription: Shown (${combo})`,
    transcriptionHidden: (combo: string) => `Transcription: Hidden (${combo})`,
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
    freeModel: 'Free model',
    sotaModel: 'SOTA model',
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
    scrollToTop: 'Scroll to top',

    transcription: 'Transcription',
    noTranscripts: 'No transcripts yet',
    interviewer: 'Interviewer',

    liveSuggestions: 'Live Suggestions',
    noSuggestions: 'No suggestions yet',
    idleNoGeneration: 'Idle - no generation yet',

    triggeredSuggestions: 'Triggered Suggestions',
    noTriggeredSuggestions: 'No action suggestions yet',
    suggestionCanceled: 'Suggestion canceled',

    mockInterview: 'Mock Interview',
    questionProgress: (current: number, total: number) => `Question ${current} of ${total}`,
    preparingFirstQuestion: 'Preparing your first question…',
    /** Fallback for the candidate's own name in the speaker column before the account loads. */
    you: 'You',
    followUp: 'Follow-up',
    skipped: 'Skipped',
    noAnswer: 'No answer',

    resizeTranscript: 'Resize transcription panel',
    resizeHint: 'Drag to resize, double-click to reset',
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
      clear: {
        title: 'Save this interview before clearing?',
        body: 'The transcript and suggestions will be lost.',
        discard: 'Clear without saving',
      },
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
      clear: {
        title: 'Save your mock interview report first?',
        body: 'This report and your answers will be lost.',
        discard: 'Clear without saving',
      },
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
      stop: {
        title: 'Save your mock interview report?',
        body: 'The interview has ended. This report is not saved anywhere yet.',
        discard: 'Discard and go home',
      },
    },
  },

  screenCapture: {
    capturableLabel: 'Visible to capture',
    capturableHint:
      'Screen shares and recordings can see this window. Turn off "Allow screen capture" in Configuration to hide it.',
    limitedLabel: 'Capture limited',
    limitedHint:
      'Hidden from most capture, but on macOS newer recorders and some meeting apps can still see this window.',
    protectedLabel: 'Invisible to capture',
    protectedHint: 'Screen shares and recordings cannot see this window.',
    capturableTitle: 'Screen shares can see this window',
    capturableDescription:
      'Screen capture is allowed, so anyone watching your screen share or recording will see the app - in stealth mode too.',
    limitedTitle: 'Hiding is limited on macOS',
    limitedDescription:
      'The window is protected from capture, but macOS lets newer recorders and some meeting apps capture it anyway. Assume a shared screen may show it.',
    startAnyway: 'Start anyway',
    hideAndStart: 'Hide and start',
    start: 'Start',
  },

  headphoneNotice: {
    title: 'Headphones are required',
    description:
      "Put them on before you start. The interviewer's voice must reach your ears only - never your speakers.",
    liveSpeakers: 'On speakers, your microphone hears the interviewer as well as you do.',
    /** The failure is the quiet one, so it is named rather than left as "quality issues". */
    liveConsequence:
      'The app then reads their question as something you said, and stops answering it - with no error to tell you why.',
    mockSpeakers:
      'On speakers, the question you just heard can echo into the start of your answer.',
    mockConsequence:
      'Your mic is muted while the interviewer speaks, but room reverb after it stops can still slip in as stray words.',
    proceed: 'My headphones are on',
  },

  contextReminder: {
    title: 'No interview context set',
    description:
      'Suggestions will be written from your profile alone, without knowing the role you are interviewing for.',
    hint: 'Add the job description, notes from earlier rounds, a cover letter, or anything else about this interview for answers tailored to it.',
    edit: 'Add context',
    proceed: 'Start anyway',
    setTitle: 'Is your context up to date?',
    setDescription:
      'Suggestions are tailored to the context saved on your account. If it still describes an earlier interview, answers will be written for the wrong role.',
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
    available: (version: string) => `Update Available: v${version}`,
    availableDescription: 'Download will start automatically in the background.',
    downloading: (percent: string) => `Downloading update… ${percent}%`,
    downloadProgress: (transferredMb: string, totalMb: string) =>
      `${transferredMb} MB / ${totalMb} MB`,
    downloaded: (version: string) => `Update Downloaded: v${version}`,
    downloadedDescriptionMac: 'Click to open the installer, then drag it into Applications.',
    downloadedDescription: 'Click to restart and install the update.',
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
      questionOption: (count: number, minutes: number) =>
        `${count} questions, about ${minutes} minutes`,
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
      hintsOffHint: 'Practise without a hint',
      endInterview: 'End interview',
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
    transcriptionHidden: 'Transcription is hidden',
    awaitingFirstQuestion: {
      title: 'Listening for the first question…',
      description:
        'Suggestions appear here as soon as the interviewer asks something. Shortcuts that help mid-interview:',
    },
  },

  documentation: {
    intro: (appName: string) =>
      `${appName} is an AI-powered assistant that enhances your interview experience with real-time suggestions, on-screen code recommendations.`,
    docsLead: 'For full documentation, visit ',
    docsLinkText: 'powerinterviewai.com/docs',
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
        ' holds who you are - the name you go by, the profile or CV your suggestions are written from, the job context you are interviewing against, and your password.',
      configurationLabel: 'Configuration',
      configurationBody:
        ' holds how the interview runs - the app language, your microphone (with a test), the interview language, the suggestion style, and whether the transcript panel is docked. Nothing there needs saving; each change takes effect as you make it.',
      both: 'Both are on the home screen, in the titlebar menu, and in the Cmd/Ctrl+K palette. A new install is walked through all of it once on first launch.',
    },

    hotkeys: 'Hotkeys',
  },

  payment: {
    title: 'Subscription',
    tabs: {
      buy: 'Plans',
      history: 'History',
      status: 'Status',
    },

    buy: {
      features: {
        unlimited: 'Unlimited live and mock interviews',
        model: 'Our most capable AI model',
        noRenewal: 'Prepaid - no auto-renewal',
      },
      currentPlan: 'Your plan',
      subscribedUntil: (plan: string, date: string) => `${plan}, until ${date}`,
      daysLeft: (days: number) => `${days} ${days === 1 ? 'day' : 'days'} left`,
      freePlan: 'Free plan',
      freeLeft: (duration: string) => `${duration} of interviews left on the free model.`,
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
        monthly: 'Unlimited interviews on the SOTA model for one month',
        quarterly: 'Unlimited interviews on the SOTA model for three months',
        yearly: 'Unlimited interviews on the SOTA model for a year',
      },
      perMonth: ' / month',
      billedAs: (price: number, months: number) =>
        `$${price} paid once, for ${months} ${months === 1 ? 'month' : 'months'}`,
      save: (percent: number) => `Save ${percent}%`,
      prepaid: 'Paid once in crypto. A pass never renews on its own.',
      refundPrompt: 'Need a refund?',
      refundContact: 'Contact support',
      extends: 'Your subscription is active: a new pass adds its time after the current end date.',
      selected: 'Selected',
      buy: 'Choose',
      detailsTitle: 'Payment Details',
      detailsLead: 'Complete your purchase of the ',
      detailsFor: ' plan for ',
      currencyLabel: 'Payment Currency',
      currencyPlaceholder: 'Select a currency',
      currencySearchPlaceholder: 'Search currency…',
      noCurrency: 'No currency found',
      createPayment: 'Create Payment',
      creatingPayment: 'Creating Payment…',
    },

    history: {
      loading: 'Loading payment history…',
      loadFailed: 'Failed to load payment history',
      emptyTitle: 'No Payment History',
      emptyBody: 'You have not made any payments yet. Subscribe to get started.',
      subscribe: 'See plans',
      refreshing: 'Refreshing…',
      remainder: 'Remaining balance',
      /** What an order bought: days of subscription, or credits on an order from before subscriptions. */
      grant: (months: number, days: number, credits: number) =>
        months > 0
          ? `${months} ${months === 1 ? 'month' : 'months'}`
          : days > 0
            ? `${days.toLocaleString()} ${days === 1 ? 'day' : 'days'}`
            : credits > 0
              ? `${credits.toLocaleString()} credits`
              : '-',
      columns: {
        created: 'Created',
        paymentId: 'Payment ID',
        purchase: 'Purchase',
        amount: 'Amount',
        status: 'Status',
        action: 'Action',
      },
      notAvailable: 'N/A',
      view: 'View',
    },

    status: {
      title: 'Check Payment Status',
      description: 'Enter a payment ID to check its current status',
      idPlaceholder: 'Enter payment ID',
      check: 'Check Status',
      checking: 'Checking…',
      notFound: 'Payment not found',
      fetchFailed: 'Failed to fetch payment status',
      order: (orderId: string) => `Order #${orderId}`,
      refreshing: 'Refreshing…',
      amountToPay: 'Amount to Pay',
      priceUsd: 'Price (USD)',
      actuallyPaid: 'Actually Paid',
      paymentMethods: 'Payment Methods',
      qrTab: 'QR Code',
      addressTab: 'Address',
      downloadQr: 'Download QR Code',
      qrSaved: 'QR code saved',
      scanWithWallet: 'Scan with your wallet app',
      qrIncludes: (amount: string) => `QR code includes address and amount (${amount})`,
      paymentAddress: 'Payment Address',
      amountToSend: 'Amount to Send',
      sendExactly: 'Send exactly this amount to the address above.',
      successTitle: 'Payment Successful!',
      successBody: 'Your subscription has been applied to your account.',
      expiredTitle: 'Payment Expired',
      failedTitle: 'Payment Failed',
      expiredBody: 'This payment has expired. Please create a new payment.',
      failedBody: 'The payment could not be processed. Please try again.',
      refundedTitle: 'Payment Refunded',
      refundedBody: 'This payment was refunded. Contact support if you have any questions.',
      receivedTitle: 'Payment Received',
      receivedBody:
        'Your payment is being confirmed on the network. No further payment is needed, and your subscription is applied automatically.',
      partialTitle: 'Partial Payment Received',
      partialBody:
        'We are preparing a new address for the remaining balance. It will appear here and arrive by email. Do not send more to the previous address.',
      created: 'Created:',
      updated: 'Updated:',
      addressCopied: 'Payment address copied to clipboard',
      amountCopied: 'Amount copied to clipboard',
      currencyCopied: 'Currency copied to clipboard',
    },

    /** Mirrors the backend's `PaymentStatus`; `default` covers a status this build does not know. */
    statusLabels: {
      waiting: 'Waiting',
      confirming: 'Confirming',
      confirmed: 'Confirmed',
      sending: 'Sending',
      partiallyPaid: 'Partially Paid',
      finished: 'Finished',
      failed: 'Failed',
      refunded: 'Refunded',
      expired: 'Expired',
    },

    errors: {
      getPlans: 'Failed to get plans',
      getCurrencies: 'Failed to get currencies',
      createPayment: 'Failed to create payment',
      getStatus: 'Failed to get payment status',
      getHistory: 'Failed to get payment history',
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
    saveTranscriptPanelFailed: 'Failed to save transcription panel setting',
    saveMockHintsFailed: 'Failed to save live suggestions setting',
    saveHideTaskbarFailed: 'Could not save the taskbar setting. Please try again.',
    saveAllowScreenCaptureFailed: 'Could not save the screen capture setting. Please try again.',
    saveLiveOpacityFailed: 'Could not save the live interview opacity. Please try again.',
    saveUiLanguageFailed: 'Failed to save the app language',
  },

  assistant: {
    mockRunning: 'Stop the mock interview before starting a live session.',
    stoppedUncleanly: 'The assistant stopped, but not everything shut down cleanly',
    stoppedUncleanlyHint: 'Restart the app if transcription or suggestions keep arriving.',
    startFailed: 'Failed to start assistant',
    stopFailed: 'Failed to stop the assistant',
    screenCaptureTimedOut: 'Screen capture timed out. Please try again.',
  },

  mockStartChecks: {
    deviceNotFound: (deviceName: string) =>
      `Audio input device "${deviceName}" is not found. Choose a different one from the main screen's audio settings.`,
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
      'A session needs at least a minute. Subscribe for unlimited interviews on the SOTA model.',
    subscribe: 'See plans',
  },

  /** Toasts for a subscription about to end, or just ended; see `useSubscriptionExpiryWarning`. */
  subscriptionExpiry: {
    endingSoon: (days: number) =>
      `Your subscription ends in ${days} ${days === 1 ? 'day' : 'days'}`,
    endingSoonHint:
      'Buy another pass to keep interviews unlimited. Its time is added after the current end date.',
    ended: 'Your subscription has ended',
    endedHint: 'Interviews now use your free time on the free model.',
  },

  trialNotice: {
    /**
     * Split into lead / emphasis / tail rather than one sentence with a `<strong>` in it,
     * because where the emphasised words sit in the sentence is a property of the language:
     * English puts "free tier" before the noun it qualifies and Russian puts its equivalent
     * after it, so the tail is what absorbs the difference.
     */
    freeTierLead: 'Free plan: 1 hour of interviews with the ',
    freeTier: 'free tier',
    freeTierTail: ' model.',
    sotaLead: 'Subscribe for unlimited interviews on the ',
    sota: 'SOTA',
    sotaTail: ' model.',
  },
};

export type Translation = typeof en;

/**
 * German.
 *
 * Typed as `Translation`, so a missing or misspelled key is a build error. Dashes are hyphens, as
 * in every locale here, and the register is "du", which most German consumer software now uses.
 * German runs long; the two fixed-width slots `ui-language.test.mjs` checks are the ones to
 * watch when editing.
 */
import type { Translation } from './en';

const n = (count: number, one: string, other: string) => (count === 1 ? one : other);

export const de: Translation = {
  common: {
    cancel: 'Abbrechen',
    close: 'Schließen',
    back: 'Zurück',
    continue: 'Weiter',
    finish: 'Fertig',
    retry: 'Erneut versuchen',
    view: 'Ansehen',
    loading: 'Wird geladen…',
    withCombo: (label: string, combo: string) => `${label} (${combo})`,
  },

  uiLanguageField: {
    label: 'App-Sprache',
    description: 'Schaltflächen, Menüs und Meldungen. Unabhängig von der Interviewsprache.',
  },

  onboarding: {
    firstRunEyebrow: (appName: string) => `${appName} einrichten`,
    guideEyebrow: 'Einrichtungsassistent',
    progress: (current: number, total: number, label: string) =>
      `Schritt ${current} von ${total} · ${label}`,

    steps: {
      uiLanguage: {
        label: 'App-Sprache',
        title: 'In welcher Sprache soll die App sein?',
        description: 'Wähle die, die du am leichtesten liest. Der Rest der Einrichtung folgt ihr.',
      },
      profile: {
        label: 'Profil',
        title: 'Erzähl uns, wer du bist',
        description:
          'Vorschläge entstehen aus deiner Erfahrung. Optional: Ohne sie bleiben die Antworten allgemein.',
      },
      context: {
        label: 'Stellenkontext',
        title: 'Für welche Stelle ist das Interview?',
        description:
          'Optional. Füge die Stellenbeschreibung ein, damit die Antworten zur Rolle passen.',
      },
      language: {
        label: 'Sprache',
        title: 'Wähle deine Interviewsprache',
      },
      microphone: {
        label: 'Mikrofon',
        title: 'Wähle dein Mikrofon',
        description: 'Wähle das Mikrofon, in das du sprichst, und teste es.',
      },
      mode: {
        label: 'Vorschläge',
        title: 'Wie sollen Vorschläge aussehen?',
      },
      mockHints: {
        label: 'Probeinterview',
        title: 'Live-Vorschläge im Probeinterview?',
      },
      zoom: {
        label: 'Größe',
        title: 'Lässt sich das gut lesen?',
      },
    },

    blocked: {
      accountUnreachable:
        'Dein Konto ist nicht erreichbar, daher kann hier noch nichts gespeichert werden.',
    },

    loadingAccount: 'Dein Konto wird geladen…',
    accountUnreachable:
      'Dein Konto ist nicht erreichbar. Was du hier eingibst, kann erst gespeichert werden, wenn es wieder da ist.',

    skip: 'Vorerst überspringen',
    skipTooltip: 'Du kannst die Einrichtung später in den Einstellungen erneut starten',

    allSet: 'Alles bereit',
    profileNotSavedOnSkip:
      'Einrichtung übersprungen, aber dein Profil wurde nicht gespeichert. Versuche es auf der Kontoseite erneut.',
    completionNotRecorded:
      'Einrichtung übersprungen, aber das konnten wir nicht speichern. Sie wird eventuell erneut angeboten.',
    saveProfileFailed: 'Dein Profil konnte nicht gespeichert werden',
    finishFailed:
      'Deine Einrichtung konnte nicht gespeichert werden. Prüfe deine Verbindung und versuche es erneut.',
  },

  configuration: {
    title: 'Einstellungen',
    sections: {
      general: 'Allgemein',
      interview: 'Interviews',
      display: 'Anzeige',
      window: 'Fenster & Datenschutz',
      help: 'Hilfe',
    },
    setupGuide: {
      title: 'Einrichtungsassistent',
      description: 'Geh alles auf dieser Seite und dein Profil Schritt für Schritt durch.',
      action: 'Einrichtung starten',
    },
    logs: {
      title: 'Protokolle',
      description:
        'Die Protokolldatei der App, für eine Supportanfrage. Sie enthält, was passiert ist, nie was gesagt wurde.',
      action: 'Ordner öffnen',
      failed: 'Der Protokollordner konnte nicht geöffnet werden.',
    },
    hotkeys: {
      title: 'Tastenkürzel',
      description: 'Alles, was du im Interview erreichst, ohne die App anzufassen.',
    },
  },

  auth: {
    fields: {
      email: 'E-Mail',
      password: 'Passwort',
      username: 'Benutzername',
      confirmPassword: 'Passwort bestätigen',
      newPassword: 'Neues Passwort',
      confirmNewPassword: 'Neues Passwort bestätigen',
      verificationCode: 'Bestätigungscode',
      resetCode: 'Code zum Zurücksetzen',
    },

    signIn: {
      title: 'Anmelden',
      description: (appName: string) => `Melde dich mit deinem Konto bei ${appName} an`,
      submit: 'Anmelden',
      submitting: 'Anmeldung läuft…',
      rememberMe: 'Angemeldet bleiben',
      noAccount: 'Noch kein Konto? Jetzt erstellen',
      forgotPassword: 'Passwort vergessen?',
    },

    signup: {
      title: 'Konto erstellen',
      description: (appName: string) => `Registriere ein neues Konto für ${appName}`,
      sendCode: 'Code senden',
      sending: 'Wird gesendet…',
      haveAccount: 'Schon ein Konto? Jetzt anmelden',
      codeNotice: (email: string) =>
        `Falls ${email} noch kein Konto hat, haben wir einen Bestätigungscode dorthin geschickt. Füge ihn unten ein. Falls doch, haben wir stattdessen eine Anleitung zur Anmeldung geschickt. Nach einer Minute noch nichts da? Sieh im Spam- oder Junk-Ordner nach.`,
      verify: 'Bestätigen',
      verifying: 'Wird bestätigt…',
      changeEmail: 'E-Mail ändern',
      resendCode: 'Code erneut senden',
      requestResent: 'Anfrage erneut gesendet.',
      resendFailed: 'Erneutes Senden fehlgeschlagen.',
      create: 'Konto erstellen',
      creating: 'Wird erstellt…',
      sendCodeFailed: 'Bestätigungscode konnte nicht gesendet werden. Bitte versuche es erneut.',
      invalidCode: 'Ungültiger oder abgelaufener Bestätigungscode.',
      succeeded: 'Konto erstellt. Bitte melde dich an.',
      failed: 'Registrierung fehlgeschlagen. Bitte versuche es erneut.',
    },

    reset: {
      title: 'Passwort zurücksetzen',
      description: (appName: string) => `Lege ein neues Passwort für dein ${appName}-Konto fest`,
      sendResetCode: 'Code senden',
      sending: 'Wird gesendet…',
      backToSignIn: 'Zurück zur Anmeldung',
      codeNotice: (email: string) =>
        `Falls es ein Konto für ${email} gibt, haben wir einen Code zum Zurücksetzen dorthin geschickt. Füge ihn unten ein. Er gilt nur einmal, und in der E-Mail steht, wann er abläuft. Nach einer Minute noch nichts da? Sieh im Spam- oder Junk-Ordner nach.`,
      verify: 'Bestätigen',
      verifying: 'Wird bestätigt…',
      changeEmail: 'E-Mail ändern',
      resendCode: 'Code erneut senden',
      codeResent: 'Code erneut gesendet.',
      resendFailed: 'Der Code konnte nicht erneut gesendet werden.',
      signsYouOut: 'Ein neues Passwort meldet dich auf allen Geräten ab.',
      setNewPassword: 'Neues Passwort festlegen',
      saving: 'Wird gespeichert…',
      done: 'Passwort zurückgesetzt',
      startOver: 'Von vorn beginnen',
      sendFailed: 'Der Code konnte nicht gesendet werden. Bitte versuche es erneut.',
      verifyFailed: 'Der Code konnte nicht bestätigt werden.',
      succeeded: 'Passwort zurückgesetzt. Bitte melde dich mit dem neuen Passwort an.',
      failed:
        'Zurücksetzen fehlgeschlagen. Der Code ist vielleicht abgelaufen - fordere einen neuen an.',
    },

    passwordsDoNotMatch: 'Die Passwörter stimmen nicht überein',
    nameRequired: 'Gib deinen Namen ein.',

    passwordHint: 'Mindestens 8 Zeichen.',

    passwordTooLong: 'Dieses Passwort ist zu lang. Verwende weniger Zeichen.',

    invalidEmail: 'Gib eine gültige E-Mail-Adresse ein.',

    errors: {
      sendCodeFailed: 'Bestätigungscode konnte nicht gesendet werden',
      invalidCode: 'Ungültiger oder abgelaufener Bestätigungscode',
      loginFailed: 'Anmeldung fehlgeschlagen',
      signupFailed: 'Registrierung fehlgeschlagen',
      logoutFailed: 'Abmeldung fehlgeschlagen',
      sendResetCodeFailed: 'Code zum Zurücksetzen konnte nicht gesendet werden',
      invalidResetCode: 'Ungültiger oder abgelaufener Code zum Zurücksetzen',
      resetFailed: 'Zurücksetzen des Passworts fehlgeschlagen',
    },
  },

  home: {
    welcome: (firstName: string) => `Willkommen zurück, ${firstName}`,
    welcomeAnonymous: 'Willkommen zurück',
    subtitle: 'Übe mit einem KI-Interviewer oder hol dir Live-Hilfe in einem echten Gespräch.',

    mock: {
      title: 'Probeinterview starten',
      ready: 'Die KI fragt, du antwortest laut und bekommst am Ende einen bewerteten Bericht.',
      unsupported:
        'Auf diesem Server noch nicht verfügbar. Aktualisiere die App oder versuche es später.',
      liveRunning:
        'Beende zuerst den Live-Assistenten - beide können sich das Mikrofon nicht teilen.',
      unaffordable: 'Nicht genug Gratiszeit übrig. Mit einem Abonnement übst du weiter.',
    },

    live: {
      title: 'Live-Assistent starten',
      resumeTitle: 'Zurück zu deinem Interview',
      ready: 'Transkribiert dein echtes Interview und schlägt dabei Antworten vor.',
      running: 'Dein Live-Assistent läuft bereits.',
      mockRunning:
        'Beende zuerst das Probeinterview - beide können sich das Mikrofon nicht teilen.',
      unaffordable: 'Nicht genug Gratiszeit übrig. Mit einem Abonnement geht es weiter.',
    },

    planLabel: 'Tarif',
    planUnavailable: 'Nicht verfügbar',
    subscribe: 'Abonnement',

    signOutFailed: 'Abmeldung fehlgeschlagen',
  },

  account: {
    title: 'Konto',
    signedInAs: 'Angemeldet als',
    web: {
      title: 'Passwort und Zahlungen',
      body: 'Passwort ändern und Zahlungen ansehen kannst du in deinem Konto auf der Website. Sie öffnet sich in deinem Browser, wo du dein Konto bestätigst.',
      changePassword: 'Passwort ändern',
      manage: 'Konto öffnen',
    },
    loadFailed:
      'Deine gespeicherten Daten konnten nicht geladen werden. Verbinde dich neu, bevor du sie bearbeitest.',
    save: 'Änderungen speichern',
    saving: 'Wird gespeichert…',
    saved: 'Kontodaten gespeichert',
    saveFailed: 'Kontodaten konnten nicht gespeichert werden',
  },

  profileFields: {
    fullName: 'Vollständiger Name',
    fullNamePlaceholder: 'Der Name, unter dem du im Interview auftrittst',
    fullNameFallback: (name: string) => `Optional - leer lassen, um als ${name} aufzutreten`,
    profile: 'Profil',
    profileKinds: 'Lebenslauf, LinkedIn-Profil usw.',
    profilePlaceholder:
      'Füge deinen Lebenslauf, dein LinkedIn-Profil oder eine kurze Vorstellung ein. Die Vorschläge entstehen daraus - je mehr Details, desto mehr klingen die Antworten nach dir.',
    context: 'Kontext',
    contextKinds: 'Stellenbeschreibung, Gesprächsverlauf, Anschreiben usw.',
    contextPlaceholder:
      'Füge die Stellenbeschreibung, die Anforderungen der Rolle oder alles andere zum Interview ein, auf das du dich vorbereitest.',
    limitReached: (max: number) =>
      `Zeichenlimit erreicht (${max.toLocaleString('de-DE')}). Weiterer Text wurde nicht übernommen.`,
    charactersLeft: (remaining: number) => `Noch ${remaining.toLocaleString('de-DE')} Zeichen`,
  },

  microphoneField: {
    label: 'Mikrofon',
    noDevices: 'Kein Mikrofon erkannt. Schließe eines an, dann erscheint es hier.',
    selectPlaceholder: 'Mikrofon auswählen',
    lookingPlaceholder: 'Mikrofone werden gesucht…',
    test: 'Testen',
    stopTest: 'Test beenden',
    openFailed:
      'Dieses Mikrofon konnte nicht geöffnet werden. Prüfe, ob es angeschlossen ist und keine andere App es nutzt.',
    notConnected: (deviceName: string) =>
      `„${deviceName}“ ist nicht mehr angeschlossen. Wähle ein anderes Mikrofon.`,
    saySomething: 'Sag etwas - der Balken sollte sich beim Sprechen bewegen.',
    runningHint: 'Das Interview nutzt dieses Mikrofon. Testen ist möglich, sobald es beendet ist.',
    testHint:
      'Teste es vor dem Interview - ein stummes Mikrofon sieht genauso aus wie ein ruhiger Raum.',
  },

  micLevelMeter: {
    label: 'Eingangspegel des Mikrofons',
    hearing: 'Wir hören dich',
    silent: 'Stille',
  },

  startSteps: {
    stepOf: (current: number, total: number) => `Schritt ${current} von ${total}`,
  },

  micCheck: {
    title: 'Mikrofontest',
    description: 'Lies den Satz laut vor. Das Interview beginnt, sobald wir dich hören.',
    descriptionAnySentence:
      'Sag ein, zwei Sätze laut. Das Interview beginnt, sobald wir dich hören.',
    microphone: 'Mikrofon',
    systemDefault: 'Systemstandard',
    readAloud: 'Laut vorlesen',
    getReady: 'Einen Moment, wird vorbereitet…',
    readNow: 'Jetzt laut vorlesen',
    heardLabel: 'Erkannt:',
    checkMic: 'Dein Mikrofon nimmt deine Stimme auf',
    checkLanguage: (language: string) => `Deine Wörter werden auf ${language} erkannt`,
    wordsDontMatch: (language: string) =>
      `Wir hören Wörter, aber nicht den Satz. Sprichst du im Interview ${language}?`,
    passedDoubt: (language: string) =>
      `Wir hören dich, aber nicht den Satz. Sprichst du im Interview ${language}?`,
    changeLanguage: 'Sprache ändern',
    startInterview: 'Interview starten',
    change: 'Ändern',
    sayAnything: (language: string) =>
      `Sag etwas auf ${language}, zum Beispiel eine kurze Vorstellung.`,
    passed: 'Wir hören dich',
    noSound: 'Von diesem Mikrofon kommt kein Ton an.',
    noWords:
      'Wir hören Ton, aber noch keine Wörter. Sprich etwas näher am Mikrofon und prüfe die Interviewsprache.',
    timedOut: 'Es kamen keine Wörter an. Prüfe Mikrofon und Sprache und versuche es erneut.',
    failed: 'Der Mikrofontest konnte nicht starten.',
    unreachable:
      'Der Server ist nicht erreichbar. Prüfe deine Internetverbindung und versuche es dann erneut.',
    tryAgain: 'Erneut versuchen',
    starting: 'Wird gestartet…',
    skip: 'Ohne Test starten',
    startAnyway: 'Trotzdem starten',
    skipWarning:
      'Wir haben dich noch nicht gehört. Ist es das falsche Mikrofon, hört die App deine Antworten auch nicht.',
    skipWarningNoWords:
      'Wir hören Ton, aber noch keine Wörter. Ist es das falsche Mikrofon, hört die App deine Antworten auch nicht.',
    fix: {
      title: 'So behebst du es',
      pickOther:
        'Wähle oben ein anderes Mikrofon, meist das mit dem Namen deines Headsets, und achte darauf, ob sich der Balken beim Sprechen bewegt.',
      unmute: 'Prüfe, ob dein Headset oder Mikrofon per Schalter oder Taste stummgeschaltet ist.',
      systemWindows:
        'Prüfe in den Windows-Soundeinstellungen, ob das richtige Eingabegerät gewählt ist und seine Lautstärke über null liegt.',
      systemMac:
        'Wähle in den macOS-Toneinstellungen das Eingabegerät und prüfe, ob sich der Pegel beim Sprechen bewegt.',
      systemOther:
        'Prüfe in den Soundeinstellungen deines Systems, ob das richtige Eingabegerät gewählt ist und seine Lautstärke über null liegt.',
      replug: 'Stecke ein USB- oder Bluetooth-Headset aus und wieder ein und wähle es dann erneut.',
      openSettings: 'Soundeinstellungen öffnen',
    },
  },

  micUnheard: {
    title: 'Wir haben dich eine Weile nicht gehört',
    hintNoSound:
      'Dein Mikrofon nimmt keinen Ton auf. Wenn du geantwortet hast, prüfe, ob es stummgeschaltet ist, oder wähle ein anderes.',
    hintNoWords:
      'Dein Mikrofon nimmt Ton auf, aber keine Wörter. Wenn du geantwortet hast, sprich näher am Mikrofon oder wähle ein anderes.',
    stealthHint: (combo: string) =>
      `Drücke ${combo}, um den Tarnmodus zu verlassen und es zu wechseln.`,
    change: 'Mikrofon wechseln',
  },

  suggestionModeField: {
    label: 'Stil der Vorschläge',
    hintOnly: 'Stichpunkte',
    hintOnlyDescription: 'Eine Überschrift und Stichworte zum schnellen Erfassen. Empfohlen.',
    fullSentences: 'Ganze Sätze',
    fullSentencesDescription:
      'Die vollständige Antwort, so ausformuliert, wie du sie sagen würdest.',
    switchHint: (combo: string) =>
      `Im Interview über die Steuerleiste oder mit ${combo} umschaltbar.`,
  },

  zoomField: {
    label: 'Größe der Oberfläche',
    smaller: 'Kleiner',
    larger: 'Größer',
    reset: 'Zurücksetzen',
    description: (combo: string) => `Skaliert die ganze App. Auch mit ${combo}.`,
  },

  hideTaskbarField: {
    label: 'Taskleistensymbol während Live-Interviews ausblenden',
    description:
      'Hält das Fenster im Vordergrund (unter macOS verschwindet auch das Dock-Symbol). Es lässt sich nicht minimieren - starte die App neu, falls es verloren geht.',
  },
  hideFromCaptureField: {
    label: 'Fenster vor Bildschirmaufnahmen verbergen',
    description:
      'Bildschirmfreigaben und Aufnahmen sehen das App-Fenster nicht. Gilt auch im Tarnmodus.',
  },
  liveOpacityField: {
    label: 'Deckkraft im Live-Interview',
    description: (combo: string) =>
      `Wie durchsichtig das Fenster während eines Live-Interviews ist. Der Tarnmodus hat eine eigene Stufe, umschaltbar mit ${combo}.`,
    lower: 'Durchsichtiger',
    higher: 'Deckender',
    current: (value: string) => `Deckkraft im Live-Interview: ${value}`,
  },
  mockHintsField: {
    label: 'Live-Vorschläge in Probeinterviews anzeigen',
    description: 'Zeigt die Antwort des Assistenten neben jeder Frage, zum Vergleich mit deiner.',
  },

  languageField: {
    label: 'Interviewsprache',
    textOnly: 'nur Text',
    reconnectFailed:
      'Die Vorschläge haben die Sprache gewechselt, die Transkription verbindet sich aber noch neu. Beende und starte den Assistenten neu, falls sie sich nicht wieder verbindet.',
    description: 'Was transkribiert wird und in welcher Sprache deine Vorschläge kommen.',
    noVoiceNotice:
      'Der Interviewer schreibt seine Fragen, statt sie zu sprechen. Du antwortest weiterhin laut, und die Bewertung bleibt gleich.',
  },

  hotkeys: {
    dialogTitle: 'Tastenkürzel',
    dialogDescription: 'Alles, was du im Interview erreichst, ohne die App anzufassen.',

    groups: {
      general: 'Allgemein',
      window: 'Fensterverwaltung',
      panels: 'Bereiche scrollen',
      triggered: 'Vorschläge auf Abruf',
    },

    keys: {
      StopAll: {
        title: 'Alles stoppen',
        description:
          'Stoppt den Assistenten und beendet den Tarnmodus. Im Probeinterview kommt vorher eine Rückfrage.',
      },
      ToggleStealth: {
        title: 'Tarnmodus umschalten',
        description:
          'Macht das Fenster während eines Live-Interviews zu einem durchklickbaren Overlay ohne Taskleistensymbol. Dieselben Tasten holen es zurück.',
      },
      StealthOpacity: {
        title: 'Deckkraft im Tarnmodus',
        description: 'Wechselt die Deckkraft des Fensters im Tarnmodus',
      },
      ToggleSuggestionMode: {
        title: 'Stichpunkte / Ganze Sätze',
        description:
          'Wechselt die Vorschläge zwischen Stichpunkten (eine Überschrift mit Stichworten zum schnellen Erfassen) und ganzen Sätzen. Auch im Tarnmodus.',
      },
      PlaceWin: {
        title: 'Fenster platzieren',
        description: 'Setzt das Fenster in eine Ecke, an eine Seite oder in die Mitte',
      },
      MoveWin: {
        title: 'Fenster verschieben',
        description: 'Verschiebt das Fenster in die gewählte Richtung',
      },
      ResizeWin: {
        title: 'Fenstergröße ändern',
        description: 'Ändert die Fenstergröße in die gewählte Richtung',
      },
      ZoomInOutReset: {
        title: 'Vergrößern/Verkleinern/Zurücksetzen',
        description: 'Passt den Zoom der Oberfläche an oder setzt ihn zurück',
      },
      ScrollLiveSuggestionPanel: {
        title: 'Live-Bereich scrollen',
        description: 'Scrollt im Bereich der Live-Vorschläge nach unten, oben oder ans Ende',
      },
      ScrollActionSuggestionPanel: {
        title: 'Abruf-Bereich scrollen',
        description: 'Scrollt im Bereich der Vorschläge auf Abruf nach unten, oben oder ans Ende',
      },
      Capture: {
        title: 'Screenshot erstellen',
        description: 'Erstellt einen Screenshot für Vorschläge auf Abruf',
      },
      ClearCaptures: {
        title: 'Screenshots löschen',
        description: 'Löscht die erstellten Screenshots',
      },
      TriggerWithoutCaptures: {
        title: 'Vorschlag abrufen',
        description:
          'Antwortet auf die wartenden Screenshots oder, wenn keine da sind, auf das Gespräch',
      },
      TriggerWithCaptures: {
        title: 'Mit Screenshots abrufen',
        description:
          'Erzeugt einen Vorschlag anhand der Screenshots. Gibt es keine, wird vorher einer erstellt.',
      },
    },
  },

  inputPassword: {
    show: 'Passwort anzeigen',
    hide: 'Passwort verbergen',
  },

  titlebar: {
    openCommandPalette: 'Befehlspalette öffnen',
    searchActions: 'Aktionen suchen',
    unavailableDuringInterview: 'Während eines Interviews nicht verfügbar',
    menu: 'Menü',
    minimize: 'Minimieren',
    maximize: 'Maximieren',
    close: 'Schließen',
  },

  titlebarMenu: {
    home: 'Startseite',
    account: 'Konto',
    configuration: 'Einstellungen',
    documentation: 'Dokumentation',
    language: 'App-Sprache',
    lightMode: 'Heller Modus',
    darkMode: 'Dunkler Modus',
    theme: 'Erscheinungsbild',
    systemMode: 'Systemeinstellung',
    signOut: 'Abmelden',
  },

  commandPalette: {
    title: 'Befehlspalette',
    description: 'Suche nach einer Aktion, Seite oder Einstellung.',
    searchPlaceholder: 'Aktionen suchen…',
    empty: 'Keine passende Aktion.',
    groups: {
      goTo: 'Gehe zu',
      session: 'Sitzung',
      app: 'Anwendung',
    },
    home: 'Startseite',
    account: 'Konto',
    configuration: 'Einstellungen',
    subscribe: 'Abonnement',
    startMock: 'Probeinterview starten',
    startLive: 'Live-Assistent starten',
    switchToFullSentence: 'Zu ganzen Sätzen wechseln',
    switchToHintOnly: 'Zu Stichpunkten wechseln',
    documentation: 'Dokumentation',
    hotkeys: 'Tastenkürzel',
    switchToLight: 'Zum hellen Modus wechseln',
    switchToDark: 'Zum dunklen Modus wechseln',
    signOut: 'Abmelden',
  },

  controlPanel: {
    stop: 'Stopp',
    stopTooltip: 'Assistenten stoppen',
    stopRunningHint: 'Beendet die Sitzung, bietet das Speichern an und kehrt zur Startseite zurück',
    stopIdleHint: 'Nichts läuft - starte ein Interview auf der Startseite',
    stopTransientHint: 'Verfügbar, sobald die Sitzung läuft',

    checks: {
      configUnavailable:
        'Deine gespeicherten Einstellungen konnten nicht geladen werden. Verbindung wird neu aufgebaut - versuche es gleich noch einmal.',
      deviceNotFound: (deviceName: string) => `Audio-Eingabegerät „${deviceName}“ nicht gefunden`,
    },
    startFailed: 'Assistent konnte nicht gestartet werden',

    /** The live connection and microphone indicator on the control bar. */
    signal: {
      listening: 'Hört zu',
      reconnecting: 'Verbindet neu…',
      micLost: 'Mikrofon verloren - wird wiederhergestellt…',
      systemLost: 'Gesprächsaudio verloren - wird wiederhergestellt…',
      bothLost: 'Audio verloren - wird wiederhergestellt…',
      mic: 'Dein Mikrofon',
      system: 'Interviewer (Gesprächsaudio)',
      inputConnected: 'verbunden',
      inputReconnecting: 'verbindet neu…',
      inputLost: 'kein Audio - wird wiederhergestellt…',
      reconnectingHint:
        'Transkriptionsverbindung unterbrochen - wird automatisch wiederhergestellt',
      lostHint: 'Eine andere App hat möglicherweise Mikrofon oder Lautsprecher übernommen.',
      unheard: 'Hört dich nicht',
      unheardHint:
        'Seit einer Weile keine Wörter von deinem Mikrofon. Wenn du gesprochen hast, wähle ein anderes Mikrofon.',
      meterHint:
        'Die Balken bewegen sich, wenn ein Eingang Ton empfängt. Bleiben deine still, während du sprichst, wähle ein anderes Mikrofon.',
    },
  },

  audioGroup: {
    options: 'Audio-Optionen',
    optionsSwapFailed:
      'Audio-Optionen - Mikrofonwechsel fehlgeschlagen, das bisherige wird weiter genutzt',
    optionsDeviceNotFound: 'Audio-Optionen - das gewählte Mikrofon wurde nicht gefunden',
    optionsUnheard: 'Audio-Optionen - seit einer Weile keine Wörter vom Mikrofon',
    dialogTitle: 'Audio-Optionen',
    dialogDescription: 'Wähle das Mikrofon, in das du sprichst.',
    microphone: 'Mikrofon',
    selectPlaceholder: 'Mikrofon auswählen',
    switching: 'Mikrofon wird gewechselt…',
    swapFailed: (deviceName: string) =>
      `Wechsel zu ${deviceName} fehlgeschlagen. Dieses Interview nutzt weiter das bisherige Mikrofon. Beende und starte den Assistenten neu, um es zu verwenden.`,
    unheard:
      'Von diesem Mikrofon kommen seit einer Weile keine Wörter an. Wenn du gesprochen hast, wähle ein anderes.',
    takesEffectImmediately: 'Wirkt sofort. Die Transkription läuft weiter.',
  },

  languageGroup: {
    current: (languageName: string) => `Interviewsprache: ${languageName}`,
    currentHalfApplied: (languageName: string) =>
      `Interviewsprache: ${languageName} - die Transkription hat nicht gewechselt`,
    tooltip: (nativeName: string) => `Interviewsprache: ${nativeName}`,
    reconnecting: 'Transkription verbindet sich neu…',
    suggestionsOnly: 'Nur Vorschläge - die Transkription verbindet sich noch neu',
    speechAndSuggestions: 'Spracherkennung und Vorschläge',
    menuLabel: 'Interviewsprache',
    halfApplied:
      'Die Vorschläge haben gewechselt, die Transkription nicht. Sie versucht es weiter - beende und starte den Assistenten neu, falls sie sich nicht wieder verbindet.',
    willReconnect:
      'Die Transkription verbindet sich neu; der aktuelle Satz kann abgeschnitten werden.',
  },

  languageSearch: {
    placeholder: 'Sprachen suchen…',
    empty: 'Keine passende Sprache.',
  },

  suggestionMode: {
    hintOnlyBadge: 'Stichpunkte',
    fullSentencesBadge: 'Ganze Sätze',
    hintOnlyMode: 'Modus: Stichpunkte',
    fullSentenceMode: 'Modus: Ganze Sätze',
    hintOnlySummary: 'Überschrift + Stichworte',
    fullSentenceSummary: 'Vollständig ausformulierte Antworten',
    ariaHintOnly: 'Vorschlagsmodus: Stichpunkte. Zu ganzen Sätzen wechseln',
    ariaFullSentence: 'Vorschlagsmodus: Ganze Sätze. Zu Stichpunkten wechseln',
  },

  toolsGroup: {
    enterStealth: 'Tarnmodus aktivieren',
    stealthMode: 'Tarnmodus',
    stealthUnavailable:
      'Verfügbar, sobald das Live-Interview läuft - noch gibt es nichts zu verbergen.',
    stealthAvailable:
      'Macht das Fenster zu einem durchklickbaren Overlay ohne Taskleistensymbol. Dasselbe Kürzel holt es zurück.',
    captureScreenshot: 'Screenshot erstellen',
    captureScreenshotTooltip: 'Screenshot erstellen',
    captureFailed: 'Screenshot konnte nicht erstellt werden',
    clearCaptures: 'Erstellte Screenshots löschen',
    clearCapturesTooltip: 'Screenshots löschen',
    clearCapturesFailed: 'Screenshots konnten nicht gelöscht werden',
    generateSuggestion: 'Vorschlag auf Abruf erzeugen',
    generateSuggestionTooltip: 'Vorschlag abrufen',
    generateSuggestionFailed: 'Vorschlag konnte nicht erzeugt werden',
  },

  statusPanel: {
    showHotkeys: 'Kürzel anzeigen',
    showHotkeysLabel: 'Tastenkürzel anzeigen',
  },

  runningIndicator: {
    idle: 'Bereit',
    starting: 'Startet',
    running: 'Läuft',
    stopping: 'Stoppt',
  },

  zoomControl: {
    reset: 'Zoom zurücksetzen',
    zoomIn: 'Vergrößern',
    zoomOut: 'Verkleinern',
  },

  creditsDisplay: {
    freePlan: 'Gratis',
    /** The model tier, shown instead of the backend's exact model name. */
    freeModel: 'Lite-Modell',
    sotaModel: 'Max-Modell',
    planNames: {
      monthly: 'Monatlich',
      quarterly: 'Vierteljährlich',
      yearly: 'Jährlich',
      other: 'Abonniert',
    },
    date: (ms: number) => new Date(ms).toLocaleDateString('de-DE'),
    dateTime: (ms: number) =>
      `${new Date(ms).toLocaleDateString('de-DE')}, ${new Date(ms).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}`,
    unlimitedUntil: (date: string) => `Unbegrenzt bis ${date}`,
    endsIn: (days: number) => `Endet in ${days} ${n(days, 'Tag', 'Tagen')}`,
    freeLeft: (availableTime: string) => `${availableTime} gratis`,
    duration: (hours: number, minutes: number) => {
      const parts: string[] = [];
      if (hours) parts.push(`${hours} Std.`);
      if (minutes) parts.push(`${minutes} Min.`);
      return parts.join(' ') || '0 Min.';
    },
    lessThanAMinute: 'Unter 1 Min.',
    noFreeTimeLeft: 'Keine Gratiszeit mehr',
  },

  panels: {
    autoScroll: 'Automatisch scrollen',
    enableAutoScroll: 'Automatisches Scrollen aktivieren',
    scrollToBottom: 'Nach unten scrollen',
    goToNewest: 'Zum neuesten Vorschlag',

    interviewer: 'Interviewer',
    suggestedAnswer: 'Antwortvorschlag',

    liveSuggestions: 'Live-Vorschläge',
    hintAfterQuestion: 'Der Vorschlag erscheint nach der Frage.',
    noSuggestions: 'Noch keine Vorschläge',
    idleNoGeneration: 'Bereit - noch nichts erzeugt',

    triggeredSuggestions: 'Vorschläge auf Abruf',
    noTriggeredSuggestions: 'Noch keine Vorschläge auf Abruf',
    suggestionCanceled: 'Vorschlag abgebrochen',
    sendingCapture: 'Screenshot wird gesendet…',
    captureReady: (combo: string) => `Drücke ${combo} für eine Antwort`,
    askAgain: (combo: string) => `Drücke ${combo}, um erneut zu fragen`,

    mockInterview: 'Probeinterview',
    questionProgress: (current: number, total: number) => `Frage ${current} von ${total}`,
    preparingFirstQuestion: 'Deine erste Frage wird vorbereitet…',
    you: 'Du',
    followUp: 'Nachfrage',
    skipped: 'Übersprungen',
    noAnswer: 'Keine Antwort',
  },

  saveHistory: {
    saveAsWord: 'Als Word speichern',
    saveAsMarkdown: 'Als Markdown speichern',
    formatHintLive: 'Word zum Teilen oder Drucken, Markdown zum Aufbewahren als reiner Text.',
    formatHintMock: 'Word zum Teilen oder Drucken, Markdown zum Ablegen bei deinen Notizen.',
    exportFailed: 'Interview konnte nicht exportiert werden',

    live: {
      start: {
        title: 'Interview speichern, bevor ein neues beginnt?',
        body: 'Transkript und Vorschläge gehen verloren.',
        discard: 'Ohne Speichern starten',
      },
      close: {
        title: 'Interview vor dem Schließen speichern?',
        body: 'Transkript und Vorschläge gehen verloren.',
        discard: 'Ohne Speichern schließen',
      },
      update: {
        title: 'Interview vor der Installation des Updates speichern?',
        body: 'Die App startet neu, und Transkript und Vorschläge gehen verloren.',
        discard: 'Ohne Speichern installieren',
      },
      signout: {
        title: 'Interview vor dem Abmelden speichern?',
        body: 'Transkript und Vorschläge gehen verloren.',
        discard: 'Ohne Speichern abmelden',
      },
      'web-account': {
        title: 'Dieses Interview speichern, bevor du dein Konto öffnest?',
        body: 'Wenn du dein Passwort auf der Website änderst, wirst du in dieser App abgemeldet, und Transkript und Vorschläge gehen verloren.',
        discard: 'Ohne Speichern öffnen',
      },
      stop: {
        title: 'Dieses Interview speichern?',
        body: 'Das Interview ist beendet. Transkript und Vorschläge sind noch nirgends gespeichert.',
        discard: 'Verwerfen und zur Startseite',
      },
      'mock-done': {
        title: 'Bericht vor dem Abschließen speichern?',
        body: 'Deine Bewertung, das Feedback und deine Antworten gehen verloren.',
        discard: 'Ohne Speichern abschließen',
      },
      'mock-again': {
        title: 'Diesen Bericht vor der nächsten Runde speichern?',
        body: 'Diese Bewertung, das Feedback und deine Antworten werden ersetzt.',
        discard: 'Ohne Speichern erneut üben',
      },
    },

    mock: {
      start: {
        title: 'Zuerst den Bericht des Probeinterviews speichern?',
        body: 'Dieser Bericht und deine Antworten gehen verloren.',
        discard: 'Ohne Speichern starten',
      },
      close: {
        title: 'Bericht des Probeinterviews vor dem Schließen speichern?',
        body: 'Dieser Bericht und deine Antworten gehen verloren.',
        discard: 'Ohne Speichern schließen',
      },
      update: {
        title: 'Bericht des Probeinterviews vor der Installation des Updates speichern?',
        body: 'Die App startet neu, und dieser Bericht und deine Antworten gehen verloren.',
        discard: 'Ohne Speichern installieren',
      },
      signout: {
        title: 'Bericht des Probeinterviews vor dem Abmelden speichern?',
        body: 'Dieser Bericht und deine Antworten gehen verloren.',
        discard: 'Ohne Speichern abmelden',
      },
      'web-account': {
        title: 'Bericht des Probeinterviews speichern, bevor du dein Konto öffnest?',
        body: 'Wenn du dein Passwort auf der Website änderst, wirst du in dieser App abgemeldet, und dieser Bericht und deine Antworten gehen verloren.',
        discard: 'Ohne Speichern öffnen',
      },
      stop: {
        title: 'Bericht des Probeinterviews speichern?',
        body: 'Das Interview ist beendet. Dieser Bericht ist noch nirgends gespeichert.',
        discard: 'Verwerfen und zur Startseite',
      },
    },
  },

  screenCapture: {
    hide: 'Fenster ausblenden',
    capturableLabel: 'Für Aufnahmen sichtbar',
    capturableHint:
      'Bildschirmfreigaben und Aufnahmen sehen dieses Fenster. Aktiviere „Fenster vor Bildschirmaufnahmen verbergen“ in den Einstellungen, um es zu verbergen.',
    limitedLabel: 'Schutz begrenzt',
    limitedHint:
      'Vor den meisten Aufnahmen verborgen, aber unter macOS können neuere Aufnahmeprogramme und manche Meeting-Apps dieses Fenster trotzdem sehen.',
    protectedLabel: 'Für Aufnahmen unsichtbar',
    protectedHint: 'Bildschirmfreigaben und Aufnahmen können dieses Fenster nicht sehen.',
    capturableTitle: 'Bildschirmfreigaben sehen dieses Fenster',
    capturableDescription:
      'Wer deine Freigabe oder Aufnahme sieht, sieht die App, auch im Tarnmodus.',
    limitedTitle: 'Verbergen ist unter macOS nur eingeschränkt möglich',
    limitedDescription:
      'Neuere Aufnahmeprogramme und manche Meeting-Apps unter macOS sehen es trotzdem.',
    hideIcon: 'Symbol ausblenden',
    taskbarVisibleTitle: 'Deine Taskleiste zeigt das App-Symbol',
    dockVisibleTitle: 'Dein Dock zeigt das App-Symbol',
    iconVisibleDescription:
      'Eine Vollbildfreigabe zeigt es. Beim Ausblenden bleibt das Fenster im Vordergrund.',
    taskbarHiddenTitle: 'Taskleistensymbol ausgeblendet',
    dockHiddenTitle: 'Dock-Symbol ausgeblendet',
    iconHiddenDescription:
      'Während des Interviews ausgeblendet; das Fenster bleibt im Vordergrund.',
    iconVisibleHint: 'Eine Vollbildfreigabe zeigt es. Der Tarnmodus blendet es aus.',
  },

  contextReminder: {
    title: 'Kein Interviewkontext hinterlegt',
    description:
      'Vorschläge entstehen dann nur aus deinem Profil, ohne die Stelle zu kennen, für die du dich bewirbst.',
    descriptionNoProfile:
      'Die Vorschläge bleiben allgemein, ohne deinen Lebenslauf und ohne die Rolle, für die du dich bewirbst.',
    noProfile:
      'Kein Lebenslauf in deinem Konto, daher bleiben die Antworten allgemein und erfinden nichts über dich. Füge ihn hinzu, um Antworten zu deiner eigenen Erfahrung zu bekommen.',
    hint: 'Füge die Stellenbeschreibung, Notizen aus früheren Runden, ein Anschreiben oder andere Infos zu diesem Interview hinzu, damit die Antworten darauf zugeschnitten sind.',
    edit: 'Kontext hinzufügen',
    proceed: 'Trotzdem starten',
    setTitle: 'Ist dein Kontext aktuell?',
    setDescription:
      'Vorschläge und Fragen im Probeinterview richten sich nach dem Kontext in deinem Konto. Beschreibt er noch ein früheres Interview, passen sie zur falschen Stelle.',
    review: 'Kontext prüfen',
    confirm: 'Er ist aktuell',
    notSet: 'Nicht hinterlegt',
  },

  permissionGate: {
    title: 'Berechtigungen erforderlich',
    microphone: 'Mikrofon',
    micChecking: 'Wird geprüft…',
    micGranted: 'Zugriff erlaubt',
    micBlocked: 'In den Systemeinstellungen erlauben, dann auf „Erneut prüfen“ klicken',
    micRequired: 'Nötig, um deine Stimme aufzunehmen',
    grantAccess: 'Zugriff erlauben',
    openSettings: 'Einstellungen öffnen',
    screenRecording: 'Bildschirmaufnahme',
    screenChecking: 'Wird geprüft…',
    screenNeedsRelaunch: 'Erlaubt - starte die App neu, bevor du beginnst',
    screenGranted: 'Zugriff erlaubt',
    screenNotDetermined: 'Wird beim Start der Aufnahme angefragt',
    screenBlocked: 'In den Systemeinstellungen erlauben, dann die App neu starten',
    systemAudio: 'Systemaudio',
    systemAudioRequired: 'Nötig, um den Interviewer zu hören. Spielt einen kurzen, leisen Ton ab.',
    systemAudioChecking: 'Ton wird geprüft… Wenn macOS fragt, erlaube den Zugriff.',
    systemAudioNotHeard:
      'Der Ton war nicht zu hören. In den Systemeinstellungen erlauben, dann auf „Erneut prüfen“ klicken. Du kannst trotzdem starten, aber der Interviewer ist dann vielleicht nicht zu hören.',
    restartApp: 'App neu starten',
    checking: 'Wird geprüft…',
    checkAgain: 'Erneut prüfen',
    start: 'Starten',
  },

  exportToast: {
    exported: (format: string) => `Interview als ${format} exportiert`,
    markdown: 'Markdown',
    word: 'Word',
    openFileLabel: 'Exportierte Datei öffnen',
    openFile: 'Datei öffnen',
    showInFolderLabel: 'Exportierte Datei im Ordner anzeigen',
    showInFolder: 'Im Ordner anzeigen',
    dismiss: 'Schließen',
  },

  notices: {
    connecting: 'Verbindung zum Server wird hergestellt…',
    starting: 'Wird gestartet…',
    stopping: 'Wird gestoppt…',
    dismiss: 'Schließen',
  },

  updateNotification: {
    available: (version: string) => `Erforderliches Update: v${version}`,
    availableDescription:
      'Dieses Update ist erforderlich. Es wird im Hintergrund geladen, und bis es installiert ist, sind manche Funktionen möglicherweise nicht verfügbar.',
    downloading: (percent: string) => `Update wird geladen… ${percent} %`,
    downloadProgress: (transferredMb: string, totalMb: string) =>
      `${transferredMb} MB / ${totalMb} MB`,
    downloaded: (version: string) => `Erforderliches Update bereit: v${version}`,
    downloadedDescriptionMac:
      'Installiere es jetzt: Öffne das Installationsprogramm und zieh die App in den Ordner „Programme“. Bis dahin sind manche Funktionen möglicherweise nicht verfügbar.',
    downloadedDescription:
      'Starte jetzt neu, um es zu installieren. Bis dahin sind manche Funktionen möglicherweise nicht verfügbar.',
    openInstaller: 'Installationsprogramm öffnen',
    restartNow: 'Jetzt neu starten',
  },

  mock: {
    setup: {
      title: 'Probeinterview',
      description:
        'Die KI fragt, du antwortest laut. Nichts wird gespeichert, außer du exportierst es.',
      start: 'Probeinterview starten',
      starting: 'Wird gestartet…',
      seniority: 'Erfahrungsstufe',
      seniorityOptions: {
        junior: 'Junior',
        mid: 'Mid-Level',
        senior: 'Senior',
        staff: 'Staff+',
      },
      questions: 'Fragen',
      questionOption: (count: number, minutes: number) =>
        `${count} ${n(count, 'Frage', 'Fragen')}, ~${minutes} Min.`,
      difficulty: 'Schwierigkeit',
      difficultyOptions: {
        easy: {
          label: 'Aufwärmen',
          description: 'Klare Fragen mit jeweils einer eindeutigen Aufgabe.',
        },
        standard: {
          label: 'Normal',
          description: 'Was ein gewöhnlicher Interviewer tatsächlich fragen würde.',
        },
        hard: {
          label: 'Schwer',
          description: 'Bohrende Fragen zu Abwägungen und Grenzfällen.',
        },
      },
      languageDescription:
        'In welcher Sprache der Interviewer fragt, was transkribiert wird und in welcher Sprache dein Feedback kommt.',
      estimate: (minutes: number) =>
        `Dauert meist etwa ${minutes} ${n(minutes, 'Minute', 'Minuten')}.`,
      unlimited: 'Unbegrenzt mit deinem Abonnement.',
      covers: (minutes: number) =>
        `Deine Gratiszeit reicht für etwa ${minutes} ${n(minutes, 'Minute', 'Minuten')}.`,
      endsEarly:
        'Die Sitzung endet, wenn deine Gratiszeit aufgebraucht ist - deinen Bericht bekommst du trotzdem.',
    },

    session: {
      heading: 'Probeinterview-Sitzung',
      starting: 'Wird gestartet…',
      generating: 'Die nächste Frage wird vorbereitet…',
      evaluating: 'Denkt nach…',
      scoring: 'Das Interview wird bewertet…',
      stopping: 'Das Interview wird beendet…',
      speaking: 'Der Interviewer spricht. Dein Mikrofon ist aus, solange die Frage läuft.',
      readThenReady:
        'Lies die Frage. Deine Antwort wird ab dem Moment aufgenommen, in dem du bereit bist.',
      listening: 'Hört zu…',
      ready: 'Ich bin bereit',
      doneAnswering: 'Antwort fertig',
      doneAnsweringTooltip: 'Antwort abschicken und weiter',
      toggleHints: 'Live-Vorschläge ein- oder ausschalten',
      hintsOn: 'Live-Vorschläge: an',
      hintsOff: 'Live-Vorschläge: aus',
      hintsOnHint: 'Zeigt, was der Live-Assistent antworten würde',
      hintsOffHint: 'Ohne Vorschläge üben',
      endInterview: 'Interview beenden',
      howTo: (done: string) =>
        `Antworte laut, wie im echten Gespräch. Drücke „${done}“, wenn du fertig bist. Auch eine lange Pause schickt deine Antwort ab.`,
      pausing: 'Sprich weiter - automatisches Absenden in',
      nothingHeard: 'Nichts zu hören - prüfe dein Mikrofon. Überspringen in',
      notHearing:
        'Verbindung verloren - wird wiederhergestellt. Was du jetzt sagst, geht vielleicht verloren.',
      microphoneLost: 'Dein Mikrofon liefert nichts mehr. Prüfe, ob es angeschlossen ist.',
      endTitle: 'Interview beenden?',
      endScored:
        'Deine bisherigen Antworten werden jetzt bewertet. Zu den restlichen Fragen kannst du nicht zurück.',
      endEmpty: 'Du hast noch nichts beantwortet, deshalb gibt es keinen Bericht.',
      endWhileScoring:
        'Dein Bericht wird noch geschrieben. Wenn du jetzt beendest, bleiben deine Antworten erhalten, aber ohne Bewertung.',
      keepGoing: 'Weitermachen',
      startFailed: 'Probeinterview konnte nicht gestartet werden',
      startingPage: 'Probeinterview wird gestartet…',
    },

    report: {
      heading: 'Bericht zum Probeinterview',
      verdictExcellent: 'Ausgezeichnet',
      verdictStrong: 'Stark',
      verdictDeveloping: 'Ausbaufähig',
      verdictNeedsWork: 'Braucht Übung',
      scoreFailed: (reason: string) =>
        `Die Gesamtbewertung konnte nicht erstellt werden (${reason}). Deine Antworten stehen weiterhin unten und lassen sich exportieren.`,
      scoreAgain: 'Erneut bewerten',
      scoring: 'Wird bewertet…',
      overallScore: 'Gesamtbewertung',
      strengths: 'Stärken',
      gaps: 'Lücken',
      nothingNoted: 'Nichts Besonderes vermerkt.',
      perQuestion: 'Aufschlüsselung pro Frage',
      yourAnswer: 'Deine Antwort',
      noAnswerRecorded: '(keine Antwort aufgenommen)',
      score: 'Bewertung',
      strongerAnswer: 'Stärkere Antwort',
      saveAsWord: 'Als Word speichern',
      saveAsMarkdown: 'Als Markdown speichern',
      exportFailed: 'Bericht konnte nicht exportiert werden',
      practiseAgain: 'Nochmal üben',
      done: 'Fertig',
    },
  },

  mainRoute: {
    redirectingToLogin: 'Weiterleitung zur Anmeldung…',
    authenticating: 'Anmeldung wird geprüft…',
    awaitingFirstQuestion: {
      title: 'Warten auf die erste Frage…',
      starting: 'Dein Interview wird gestartet…',
      description:
        'Vorschläge erscheinen hier, sobald der Interviewer etwas fragt. Hilfreiche Tastenkürzel während des Gesprächs:',
      interviewerUnheard:
        'Wir hören dich, aber den Interviewer noch nicht. Stell sicher, dass der Anruf über diesen Computer läuft.',
    },
  },

  documentation: {
    intro: (appName: string) =>
      `${appName} ist ein KI-Assistent, der deine Interviews mit Vorschlägen in Echtzeit und Code-Empfehlungen zum Bildschirminhalt unterstützt.`,
    docsLead: 'Die vollständige Dokumentation findest du unter ',
    docsLinkText: (domain: string) => `${domain}/docs`,
    docsTrailing: '. Drücke überall in der App Cmd/Ctrl+K, um nach einer Aktion zu suchen.',

    lostWindow: {
      title: 'Fenster verloren?',
      body: (appName: string) =>
        `Im Tarnmodus verlässt ${appName} die Taskleiste und das macOS-Dock, damit es beim Teilen des Bildschirms nicht sichtbar ist - ein minimiertes Fenster hat dann also keine Schaltfläche zum Anklicken. Starte ${appName} einfach erneut: Es öffnet keine zweite Kopie, sondern holt dieses Fenster zurück. Außerhalb des Tarnmodus sind die übliche Taskleisten-Schaltfläche und das Dock-Symbol da, außer du hast „Taskleistensymbol während Live-Interviews ausblenden“ eingeschaltet.`,
    },

    language: {
      title: 'Interviews in einer anderen Sprache',
      oneSetting:
        'Eine einzige Einstellung gilt für die ganze Sitzung: welches Sprachmodell das Gespräch transkribiert, in welcher Sprache die Vorschläge geschrieben werden und die Sprache des exportierten Berichts. Stell sie über die Sprach-Schaltfläche in der Steuerleiste, auf der Einstellungsseite oder im Einrichtungsdialog des Probeinterviews ein - alle ändern dasselbe.',
      supported: (count: number) => `${count} Sprachen werden unterstützt:`,
      midInterview:
        'Du kannst sie mitten im Interview ändern. Die Vorschläge folgen sofort, ab der nächsten Antwort. Die Spracherkennung braucht etwas länger: Sie verbindet sich neu, daher kann der gerade gesprochene Satz im Transkript abgeschnitten sein.',
      textOnly:
        'Im Probeinterview hat eine im Einrichtungsdialog mit „nur Text“ markierte Sprache keine Stimme: Der Interviewer schreibt seine Fragen, statt sie zu sprechen. Du antwortest weiterhin laut, und die Bewertung bleibt gleich.',
      appLanguageTitle: 'Die App hat ihre eigene Sprache',
      appLanguageBody:
        'Die Sprache oben ist die des Interviews. Die Sprache, in der die App selbst geschrieben ist - Schaltflächen, Überschriften und Meldungen -, ist eine eigene Einstellung auf der Einstellungsseite und auch die erste Frage der Ersteinrichtung. Keine wird aus der anderen abgeleitet: Wer Russisch spricht und auf Englisch interviewt wird, will ein englisches Transkript und eine russische App.',
    },

    microphone: {
      title: 'Mikrofon im Interview wechseln',
      body: 'Die Mikrofon-Schaltfläche in der Steuerleiste bleibt während des Interviews verfügbar. Wenn dein Headset ausfällt, abgezogen wird oder von Anfang an das falsche Gerät war, wähle dort ein anderes, statt den Assistenten zu stoppen - Stoppen löscht auch das Transkript und die Vorschläge.',
      immediate:
        'Der Wechsel wirkt sofort und die Transkription läuft weiter, es wird also nichts abgeschnitten. Lässt sich das gewählte Gerät nicht öffnen - abgezogen oder von einer anderen App belegt -, läuft das Interview mit dem bisherigen weiter, und die App sagt dir Bescheid.',
    },

    suggestionStyle: {
      title: 'Stichpunkte oder ganze Sätze',
      body: 'Stichpunkte sind die Voreinstellung: Jeder Vorschlag kommt als einzeilige Überschrift mit Stichworten, damit du ihn auf einen Blick erfasst und weitersprichst. Ganze Sätze schreiben die Antwort so aus, wie man sie sagen würde - mehr zu lesen, weniger zu improvisieren.',
      switching: (combo: string) =>
        `Umschalten kannst du in der Steuerleiste, auf der Einstellungsseite oder mit ${combo} - das funktioniert auch im Tarnmodus. Vorschläge, die schon auf dem Bildschirm sind, behalten ihren Stil; nur der nächste ändert sich.`,
    },

    settings: {
      title: 'Wo deine Einstellungen liegen',
      accountLabel: 'Konto',
      accountBody:
        ' enthält, wer du bist - den Namen, unter dem du auftrittst, das Profil oder den Lebenslauf, aus dem die Vorschläge entstehen, und den Stellenkontext deines Interviews. Passwort, Tarif und Zahlungen findest du in deinem Konto auf der Website, das du von dort aus öffnen kannst.',
      configurationLabel: 'Einstellungen',
      configurationBody:
        ' enthalten, wie das Interview läuft - die App-Sprache, dein Mikrofon (mit Test), die Interviewsprache und den Stil der Vorschläge. Speichern ist nicht nötig; jede Änderung wirkt sofort.',
      both: 'Beides erreichst du über die Navigationsleiste links und die Cmd/Ctrl+K-Palette. Eine neue Installation führt beim ersten Start einmal durch alles.',
    },

    hotkeys: 'Tastenkürzel',
  },

  payment: {
    title: 'Abonnement',
    historyLink: 'Zahlungsverlauf',

    buy: {
      extend: 'Verlängern',
      opening: 'Wird geöffnet…',
      checkoutOnWeb: 'Der Kauf öffnet sich in deinem Browser, wo du dein Konto bestätigst.',
      openFailed: 'Der Browser konnte nicht geöffnet werden.',
      features: {
        unlimited: 'Unbegrenzte Live- und Probeinterviews',
        model: 'Unser leistungsstärkstes KI-Modell',
        noRenewal: 'Vorausbezahlt - keine automatische Verlängerung',
      },
      currentPlan: 'Dein Tarif',
      subscribedUntil: (plan: string, date: string) => `${plan}, bis ${date}`,
      daysLeft: (days: number) => `Noch ${days} ${n(days, 'Tag', 'Tage')}`,
      freePlan: 'Gratis-Tarif',
      freeLeft: (duration: string) => `${duration} Interviewzeit mit dem Lite-Modell übrig.`,
      freeUsedUp: 'Keine Gratiszeit mehr. Mit einem Abonnement geht es weiter.',
      duration: (hours: number, minutes: number) => {
        const parts: string[] = [];
        if (hours) parts.push(`${hours} ${n(hours, 'Stunde', 'Stunden')}`);
        if (minutes) parts.push(`${minutes} ${n(minutes, 'Minute', 'Minuten')}`);
        return parts.join(' ') || '0 Minuten';
      },
      loadingPlans: 'Tarife werden geladen…',
      mostPopular: 'Am beliebtesten',
      planDescriptions: {
        monthly: 'Unbegrenzte Interviews mit dem Max-Modell für einen Monat',
        quarterly: 'Unbegrenzte Interviews mit dem Max-Modell für drei Monate',
        yearly: 'Unbegrenzte Interviews mit dem Max-Modell für ein Jahr',
      },
      perMonth: ' / Monat',
      billedAs: (price: number, months: number) =>
        `$${price} einmalig, für ${months} ${n(months, 'Monat', 'Monate')}`,
      save: (percent: number) => `${percent} % sparen`,
      prepaid: 'Einmalig in Krypto bezahlt. Ein Pass verlängert sich nie von selbst.',
      refundPrompt: 'Erstattung nötig?',
      refundContact: 'Support kontaktieren',
      extends:
        'Dein Abonnement ist aktiv: Ein neuer Pass hängt seine Laufzeit an das aktuelle Enddatum an.',
      buy: 'Wählen',
    },

    errors: {
      getPlans: 'Tarife konnten nicht abgerufen werden',
    },
  },

  settingsToasts: {
    saveMicrophoneFailed: 'Das gewählte Mikrofon konnte nicht gespeichert werden',
    microphoneSwapFailed: 'Gespeichert, aber das Interview nutzt weiter das bisherige Mikrofon',
    microphoneSwapFailedHint:
      'Prüfe, ob das Gerät angeschlossen ist, dann beende und starte den Assistenten neu.',
    saveLanguageFailed: 'Die Interviewsprache konnte nicht gespeichert werden',
    languageHalfApplied:
      'Die Vorschläge haben die Sprache gewechselt; die Transkription verbindet sich noch neu',
    languageHalfAppliedHint:
      'Sie versucht es weiter. Beende und starte den Assistenten neu, falls sie sich nicht wieder verbindet.',
    saveSuggestionModeFailed: 'Der Vorschlagsmodus konnte nicht gespeichert werden',
    saveMockHintsFailed: 'Die Einstellung der Live-Vorschläge konnte nicht gespeichert werden',
    saveHideTaskbarFailed:
      'Die Taskleisten-Einstellung konnte nicht gespeichert werden. Bitte versuche es erneut.',
    saveAllowScreenCaptureFailed:
      'Die Einstellung zur Bildschirmaufnahme konnte nicht gespeichert werden. Bitte versuche es erneut.',
    saveLiveOpacityFailed:
      'Die Deckkraft im Live-Interview konnte nicht gespeichert werden. Bitte versuche es erneut.',
    saveUiLanguageFailed: 'Die App-Sprache konnte nicht gespeichert werden',
  },

  assistant: {
    cannotReachServer: 'Server nicht erreichbar. Prüfe deine Verbindung und versuche es erneut.',
    microphoneUnavailable:
      'Das Mikrofon lässt sich nicht öffnen. Prüfe, ob es angeschlossen und erlaubt ist und von keiner anderen App genutzt wird.',
    mockRunning: 'Beende das Probeinterview, bevor du eine Live-Sitzung startest.',
    stoppedUncleanly: 'Der Assistent wurde gestoppt, aber nicht alles wurde sauber beendet',
    stoppedUncleanlyHint:
      'Starte die App neu, falls weiter Transkripte oder Vorschläge eintreffen.',
    startFailed: 'Assistent konnte nicht gestartet werden',
    stopFailed: 'Assistent konnte nicht gestoppt werden',
    screenCaptureTimedOut:
      'Die Bildschirmaufnahme hat zu lange gedauert. Bitte versuche es erneut.',
  },

  creditGate: {
    tooLow: 'Nicht genug Gratiszeit zum Starten',
    outOfCredits: 'Gratiszeit aufgebraucht - die Sitzung wurde beendet',
    outOfCreditsHint: 'Mit einem Abonnement sind Interviews unbegrenzt.',
    replaced: 'Interview beendet - auf diesem Konto wurde ein neues gestartet',
    replacedHint: 'Pro Konto läuft immer nur ein Interview.',
    lowBalance: (minutes: number) =>
      `Noch etwa ${minutes} ${n(minutes, 'Minute', 'Minuten')} Gratiszeit`,
    lowBalanceHint: 'Die Sitzung endet, wenn deine Gratiszeit aufgebraucht ist.',
    tooLowHint:
      'Eine Sitzung braucht mindestens eine Minute. Mit einem Abonnement sind Interviews mit dem Max-Modell unbegrenzt.',
    subscribe: 'Tarife ansehen',
  },

  subscriptionExpiry: {
    endingSoon: (days: number) => `Dein Abonnement endet in ${days} ${n(days, 'Tag', 'Tagen')}`,
    endingSoonHint:
      'Kauf einen weiteren Pass, damit die Interviews unbegrenzt bleiben. Seine Laufzeit wird an das aktuelle Enddatum angehängt.',
    ended: 'Dein Abonnement ist abgelaufen',
    endedHint: 'Interviews nutzen jetzt deine Gratiszeit mit dem Lite-Modell.',
  },

  trialNotice: {
    freeTierLead: 'Gratis-Tarif: 15 Minuten Interviews mit allen Funktionen und dem ',
    freeTier: 'Lite',
    freeTierTail: '-Modell.',
    sotaLead: 'Mit einem Abonnement: unbegrenzte Interviews mit dem ',
    sota: 'Max',
    sotaTail: '-Modell.',
  },
};

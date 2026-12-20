/**
 * French.
 *
 * Typed as `Translation`, so a missing or misspelled key is a build error. Dashes are hyphens, as
 * in every locale here, and the register is "vous", which French software uses by default.
 * Apostrophes are the typographic ’, which is correct French typography and keeps every string
 * single-quoted - and therefore visible to the untranslated-copy check.
 */
import type { Translation } from './en';

const n = (count: number, one: string, other: string) => (count <= 1 ? one : other);

export const fr: Translation = {
  common: {
    cancel: 'Annuler',
    close: 'Fermer',
    back: 'Retour',
    continue: 'Continuer',
    finish: 'Terminer',
    retry: 'Réessayer',
    view: 'Voir',
    loading: 'Chargement…',
    withCombo: (label: string, combo: string) => `${label} (${combo})`,
  },

  uiLanguageField: {
    label: 'Langue de l’application',
    description: 'Boutons, menus et messages. Indépendante de la langue de l’entretien.',
  },

  onboarding: {
    firstRunEyebrow: (appName: string) => `Configurer ${appName}`,
    guideEyebrow: 'Guide de configuration',
    progress: (current: number, total: number, label: string) =>
      `Étape ${current} sur ${total} · ${label}`,

    steps: {
      uiLanguage: {
        label: 'Langue de l’application',
        title: 'Dans quelle langue afficher l’application ?',
        description:
          'Choisissez celle que vous lisez le plus facilement. La suite de la configuration s’affichera dans cette langue.',
      },
      profile: {
        label: 'Profil',
        title: 'Présentez-vous',
        description:
          'Les suggestions s’appuient sur votre parcours. Facultatif : sans profil, les réponses restent générales.',
      },
      context: {
        label: 'Contexte du poste',
        title: 'Pour quel poste passez-vous un entretien ?',
        description: 'Facultatif. Collez l’offre d’emploi pour des réponses adaptées au poste.',
      },
      language: {
        label: 'Langue',
        title: 'Choisissez la langue de l’entretien',
      },
      microphone: {
        label: 'Micro',
        title: 'Choisissez votre micro',
        description: 'Choisissez le micro dans lequel vous allez parler et testez-le.',
      },
      mode: {
        label: 'Suggestions',
        title: 'Sous quelle forme afficher les suggestions ?',
      },
      mockHints: {
        label: 'Entretien d’entraînement',
        title: 'Des suggestions en direct pendant un entretien d’entraînement ?',
      },
      zoom: {
        label: 'Taille',
        title: 'Est-ce confortable à lire ?',
      },
    },

    blocked: {
      accountUnreachable:
        'Votre compte est inaccessible : rien de ce que vous saisissez ici ne peut encore être enregistré.',
    },

    loadingAccount: 'Chargement de votre compte…',
    accountUnreachable:
      'Votre compte est inaccessible. Rien de ce que vous saisissez ici ne pourra être enregistré tant que la connexion ne sera pas rétablie.',

    skip: 'Passer pour l’instant',
    skipTooltip: 'Vous pourrez relancer la configuration plus tard depuis les Réglages',

    allSet: 'Tout est prêt',
    profileNotSavedOnSkip:
      'Configuration ignorée, mais votre profil n’a pas été enregistré. Réessayez depuis la page Compte.',
    completionNotRecorded:
      'Configuration ignorée, mais ce choix n’a pas pu être enregistré. Elle pourra vous être proposée à nouveau.',
    saveProfileFailed: 'Impossible d’enregistrer votre profil',
    finishFailed:
      'Impossible d’enregistrer votre configuration. Vérifiez votre connexion et réessayez.',
  },

  configuration: {
    title: 'Réglages',
    sections: {
      general: 'Général',
      interview: 'Entretien',
      display: 'Affichage',
      window: 'Fenêtre et confidentialité',
      help: 'Aide',
    },
    setupGuide: {
      title: 'Guide de configuration',
      description:
        'Passez en revue, étape par étape, les réglages de cette page ainsi que votre profil.',
      action: 'Lancer la configuration',
    },
    logs: {
      title: 'Journaux',
      description:
        'Le fichier journal de l’application, pour une demande d’assistance. Il contient ce qui s’est passé, jamais ce qui a été dit.',
      action: 'Ouvrir le dossier',
      failed: 'Impossible d’ouvrir le dossier des journaux.',
    },
    hotkeys: {
      title: 'Raccourcis clavier',
      description: 'Tout ce que vous pouvez faire sans toucher l’application pendant un entretien.',
    },
  },

  auth: {
    fields: {
      email: 'Adresse e-mail',
      password: 'Mot de passe',
      username: 'Nom d’utilisateur',
      confirmPassword: 'Confirmer le mot de passe',
      newPassword: 'Nouveau mot de passe',
      confirmNewPassword: 'Confirmer le nouveau mot de passe',
      verificationCode: 'Code de vérification',
      resetCode: 'Code de réinitialisation',
    },

    signIn: {
      title: 'Connexion',
      description: (appName: string) => `Utilisez votre compte pour accéder à ${appName}`,
      submit: 'Se connecter',
      submitting: 'Connexion…',
      rememberMe: 'Se souvenir de moi',
      noAccount: 'Pas de compte ? Créez-en un',
      forgotPassword: 'Mot de passe oublié ?',
    },

    signup: {
      title: 'Créer un compte',
      description: (appName: string) => `Créez un nouveau compte ${appName}`,
      sendCode: 'Envoyer le code',
      sending: 'Envoi…',
      haveAccount: 'Déjà un compte ? Connectez-vous',
      codeNotice: (email: string) =>
        `Si ${email} n’a pas encore de compte, nous y avons envoyé un code de vérification. Collez-le ci-dessous. Si cette adresse a déjà un compte, nous y avons envoyé un message expliquant comment vous connecter. Rien après une minute ? Vérifiez votre dossier de courrier indésirable (spam).`,
      verify: 'Vérifier',
      verifying: 'Vérification…',
      changeEmail: 'Changer d’adresse',
      resendCode: 'Renvoyer le code',
      requestResent: 'Demande renvoyée.',
      resendFailed: 'Échec du renvoi.',
      create: 'Créer le compte',
      creating: 'Création…',
      sendCodeFailed: 'Impossible d’envoyer le code de vérification. Veuillez réessayer.',
      invalidCode: 'Code de vérification invalide ou expiré.',
      succeeded: 'Compte créé. Connectez-vous.',
      failed: 'Échec de l’inscription. Veuillez réessayer.',
    },

    reset: {
      title: 'Réinitialiser le mot de passe',
      description: (appName: string) =>
        `Définissez un nouveau mot de passe pour votre compte ${appName}`,
      sendResetCode: 'Envoyer le code',
      sending: 'Envoi…',
      backToSignIn: 'Retour à la connexion',
      codeNotice: (email: string) =>
        `Si un compte existe pour ${email}, nous y avons envoyé un code de réinitialisation. Collez-le ci-dessous. Il n’est utilisable qu’une fois, et l’e-mail indique quand il expire. Rien après une minute ? Vérifiez votre dossier de courrier indésirable (spam).`,
      verify: 'Vérifier',
      verifying: 'Vérification…',
      changeEmail: 'Changer d’adresse',
      resendCode: 'Renvoyer le code',
      codeResent: 'Code renvoyé.',
      resendFailed: 'Impossible de renvoyer le code.',
      signsYouOut: 'Définir un nouveau mot de passe vous déconnecte sur tous vos appareils.',
      setNewPassword: 'Définir le nouveau mot de passe',
      saving: 'Enregistrement…',
      done: 'Mot de passe réinitialisé',
      startOver: 'Recommencer',
      sendFailed: 'Impossible d’envoyer le code. Veuillez réessayer.',
      verifyFailed: 'Impossible de vérifier le code.',
      succeeded: 'Mot de passe réinitialisé. Connectez-vous avec votre nouveau mot de passe.',
      failed: 'Échec de la réinitialisation. Le code a peut-être expiré : demandez-en un nouveau.',
    },

    passwordsDoNotMatch: 'Les mots de passe ne correspondent pas',
    nameRequired: 'Saisissez votre nom.',

    passwordHint: 'Au moins 8 caractères.',

    passwordTooLong: 'Ce mot de passe est trop long. Utilisez moins de caractères.',

    invalidEmail: 'Saisissez une adresse e-mail valide.',

    errors: {
      sendCodeFailed: 'Impossible d’envoyer le code de vérification',
      invalidCode: 'Code de vérification invalide ou expiré',
      loginFailed: 'Échec de la connexion',
      signupFailed: 'Échec de l’inscription',
      logoutFailed: 'Échec de la déconnexion',
      sendResetCodeFailed: 'Impossible d’envoyer le code de réinitialisation',
      invalidResetCode: 'Code de réinitialisation invalide ou expiré',
      resetFailed: 'Échec de la réinitialisation du mot de passe',
    },
  },

  home: {
    welcome: (firstName: string) => `Ravi de vous revoir, ${firstName}`,
    welcomeAnonymous: 'Ravi de vous revoir',
    subtitle:
      'Entraînez-vous face à un recruteur IA, ou recevez de l’aide en direct pendant un vrai appel.',

    mock: {
      title: 'Démarrer un entretien d’entraînement',
      ready:
        'L’IA pose les questions, vous répondez à voix haute, et vous recevez un rapport noté à la fin.',
      unsupported:
        'Pas encore disponible sur ce serveur. Mettez l’application à jour ou réessayez plus tard.',
      liveRunning:
        'Arrêtez d’abord l’assistant en direct : les deux ne peuvent pas partager votre micro.',
      unaffordable:
        'Il ne vous reste pas assez de temps gratuit. Abonnez-vous pour continuer à vous entraîner.',
    },

    live: {
      title: 'Démarrer l’assistant en direct',
      resumeTitle: 'Revenir à votre entretien',
      ready: 'Transcrit votre entretien réel et suggère des réponses au fil de la conversation.',
      running: 'Votre assistant en direct est déjà lancé.',
      mockRunning:
        'Terminez d’abord l’entretien d’entraînement : les deux ne peuvent pas partager votre micro.',
      unaffordable:
        'Il ne vous reste pas assez de temps gratuit. Abonnez-vous pour continuer vos entretiens.',
    },

    planLabel: 'Formule',
    planUnavailable: 'Indisponible',
    subscribe: 'Abonnement',

    signOutFailed: 'Échec de la déconnexion',
  },

  account: {
    title: 'Compte',
    signedInAs: 'Connecté en tant que',
    web: {
      title: 'Mot de passe et paiements',
      body: 'Changez votre mot de passe et consultez vos paiements dans votre compte sur le site. Il s’ouvre dans votre navigateur, où il vous suffit de confirmer votre compte pour continuer.',
      changePassword: 'Changer le mot de passe',
      manage: 'Ouvrir le compte',
    },
    loadFailed:
      'Impossible de charger vos informations enregistrées. Rétablissez la connexion avant de modifier quoi que ce soit.',
    save: 'Enregistrer les modifications',
    saving: 'Enregistrement…',
    saved: 'Informations du compte enregistrées',
    saveFailed: 'Impossible d’enregistrer les informations du compte',
  },

  profileFields: {
    fullName: 'Nom complet',
    fullNamePlaceholder: 'Le nom sous lequel vous vous présentez en entretien',
    fullNameFallback: (name: string) => `Facultatif : laissez vide pour utiliser ${name}`,
    profile: 'Profil',
    profileKinds: 'CV, profil LinkedIn, etc.',
    profilePlaceholder:
      'Collez votre CV, votre profil LinkedIn ou une courte biographie. Les suggestions s’en inspirent : plus il y a de détails, plus les réponses vous ressemblent.',
    context: 'Contexte',
    contextKinds: 'offre d’emploi, historique des échanges, lettre de motivation, etc.',
    contextPlaceholder:
      'Collez l’offre d’emploi, les exigences du poste ou toute autre information sur l’entretien que vous préparez.',
    limitReached: (max: number) =>
      `Limite de caractères atteinte (${max.toLocaleString('fr-FR')}). Le texte en trop n’a pas été ajouté.`,
    charactersLeft: (remaining: number) =>
      `${remaining.toLocaleString('fr-FR')} ${n(remaining, 'caractère restant', 'caractères restants')}`,
  },

  microphoneField: {
    label: 'Micro',
    noDevices: 'Aucun micro détecté. Branchez-en un et il apparaîtra ici.',
    selectPlaceholder: 'Choisir un micro',
    lookingPlaceholder: 'Recherche de micros…',
    test: 'Tester',
    stopTest: 'Arrêter le test',
    openFailed:
      'Impossible d’ouvrir ce micro. Vérifiez qu’il est branché et qu’aucune autre application ne l’utilise.',
    notConnected: (deviceName: string) =>
      `« ${deviceName} » n’est plus connecté. Choisissez un autre micro.`,
    saySomething: 'Dites quelque chose : la barre doit bouger pendant que vous parlez.',
    runningHint: 'L’entretien utilise ce micro. Le test sera possible une fois qu’il sera terminé.',
    testHint:
      'Testez-le avant l’entretien : un micro muet ne se distingue pas d’une pièce silencieuse.',
  },

  micLevelMeter: {
    label: 'Niveau d’entrée du micro',
    hearing: 'Voix captée',
    silent: 'Silence',
  },

  startSteps: {
    stepOf: (current: number, total: number) => `Étape ${current} sur ${total}`,
  },

  micCheck: {
    title: 'Test du micro',
    description: 'Lisez la phrase à voix haute. L’entretien commence dès que nous vous entendons.',
    descriptionAnySentence:
      'Dites une ou deux phrases à voix haute. L’entretien commence dès que nous vous entendons.',
    microphone: 'Micro',
    systemDefault: 'Par défaut du système',
    readAloud: 'À lire à voix haute',
    getReady: 'Un instant, préparation en cours…',
    readNow: 'Allez-y, lisez-la à voix haute',
    heardLabel: 'Entendu :',
    checkMic: 'Votre micro capte votre voix',
    checkLanguage: (language: string) =>
      `Vos paroles sont reconnues dans la langue choisie (${language})`,
    wordsDontMatch: (language: string) =>
      `Nous entendons des mots, mais pas la phrase. La langue choisie (${language}) est-elle bien celle que vous allez parler ?`,
    passedDoubt: (language: string) =>
      `Nous vous entendons, mais pas la phrase. La langue choisie (${language}) est-elle bien celle que vous allez parler ?`,
    changeLanguage: 'Changer de langue',
    startInterview: 'Commencer l’entretien',
    change: 'Modifier',
    sayAnything: (language: string) =>
      `Dites quelque chose dans la langue choisie (${language}), par exemple une courte présentation.`,
    passed: 'Nous vous entendons',
    noSound: 'Aucun son ne parvient à l’application depuis ce micro.',
    noWords:
      'Nous entendons du son, mais pas encore de mots. Rapprochez-vous un peu et vérifiez la langue de l’entretien.',
    timedOut: 'Aucun mot n’a été capté. Vérifiez le micro et la langue, puis réessayez.',
    failed: 'Le test du micro n’a pas pu démarrer.',
    unreachable:
      'Impossible de joindre le serveur. Vérifiez votre connexion internet, puis réessayez.',
    tryAgain: 'Réessayer',
    starting: 'Démarrage…',
    skip: 'Démarrer sans test',
    startAnyway: 'Démarrer quand même',
    skipWarning:
      'Nous n’avons encore rien entendu. Si ce n’est pas le bon micro, l’application n’entendra pas non plus vos réponses.',
    skipWarningNoWords:
      'Nous entendons du son, mais pas encore de mots. Si ce n’est pas le bon micro, l’application n’entendra pas non plus vos réponses.',
    fix: {
      title: 'Comment résoudre le problème',
      pickOther:
        'Choisissez un autre micro ci-dessus, généralement celui qui porte le nom de votre casque, et regardez si la barre bouge quand vous parlez.',
      unmute:
        'Vérifiez que votre casque ou votre micro n’est pas coupé par un interrupteur ou un bouton.',
      systemWindows:
        'Dans les paramètres de son de Windows, vérifiez le périphérique d’entrée et assurez-vous que son volume n’est pas à zéro.',
      systemMac:
        'Dans les réglages Son de macOS, choisissez le périphérique d’entrée et vérifiez que son niveau bouge quand vous parlez.',
      systemOther:
        'Dans les paramètres de son du système, vérifiez le périphérique d’entrée et assurez-vous que son volume n’est pas à zéro.',
      replug:
        'Débranchez et rebranchez votre casque USB ou Bluetooth, puis sélectionnez-le à nouveau.',
      openSettings: 'Ouvrir les paramètres de son',
    },
  },

  micUnheard: {
    title: 'Nous ne vous entendons plus depuis un moment',
    hintNoSound:
      'Votre micro ne capte aucun son. Si vous avez répondu, vérifiez qu’il n’est pas coupé, ou choisissez-en un autre.',
    hintNoWords:
      'Votre micro capte du son mais aucun mot. Si vous avez répondu, rapprochez-vous du micro ou choisissez-en un autre.',
    stealthHint: (combo: string) =>
      `Appuyez sur ${combo} pour quitter le mode furtif et changer de micro.`,
    change: 'Changer de micro',
  },

  suggestionModeField: {
    label: 'Style des suggestions',
    hintOnly: 'Indices seulement',
    hintOnlyDescription: 'Un titre et des mots-clés à lire d’un coup d’œil. Recommandé.',
    fullSentences: 'Phrases complètes',
    fullSentencesDescription: 'La réponse complète, rédigée comme vous la diriez.',
    switchHint: (combo: string) =>
      `Modifiable en cours d’entretien depuis la barre de contrôle ou avec ${combo}.`,
  },

  zoomField: {
    label: 'Taille de l’interface',
    smaller: 'Plus petit',
    larger: 'Plus grand',
    reset: 'Réinitialiser',
    description: (combo: string) =>
      `Agrandit ou réduit toute l’application. Également avec ${combo}.`,
  },

  hideTaskbarField: {
    label: 'Masquer l’icône de la barre des tâches pendant les entretiens en direct',
    description:
      'Garde la fenêtre au premier plan (sur macOS, l’icône du Dock est aussi masquée). Elle ne peut pas être réduite : relancez l’application si vous la perdez.',
  },
  hideFromCaptureField: {
    label: 'Masquer la fenêtre lors des captures d’écran',
    description:
      'Les partages d’écran et les enregistrements ne voient pas la fenêtre de l’application. S’applique aussi en mode furtif.',
  },
  liveOpacityField: {
    label: 'Opacité pendant les entretiens en direct',
    description: (combo: string) =>
      `Le degré de transparence de la fenêtre pendant un entretien en direct. Le mode furtif garde son propre niveau, réglable avec ${combo}.`,
    lower: 'Plus transparente',
    higher: 'Plus opaque',
    current: (value: string) => `Opacité pendant l’entretien en direct : ${value}`,
  },
  mockHintsField: {
    label: 'Afficher les suggestions en direct pendant les entretiens d’entraînement',
    description:
      'Affiche la réponse de l’assistant à côté de chaque question, pour la comparer à la vôtre.',
  },

  languageField: {
    label: 'Langue de l’entretien',
    textOnly: 'texte seul',
    reconnectFailed:
      'Les suggestions ont changé de langue, mais la transcription se reconnecte encore. Arrêtez puis relancez l’assistant si elle ne se rétablit pas.',
    description: 'La langue de la transcription et celle de vos suggestions.',
    noVoiceNotice:
      'Le recruteur écrira ses questions au lieu de les prononcer. Vous répondez toujours à voix haute, et la notation reste la même.',
  },

  hotkeys: {
    dialogTitle: 'Raccourcis clavier',
    dialogDescription:
      'Tout ce que vous pouvez faire sans toucher l’application pendant un entretien.',

    groups: {
      general: 'Général',
      window: 'Gestion de la fenêtre',
      panels: 'Défilement des panneaux',
      triggered: 'Suggestions à la demande',
    },

    keys: {
      StopAll: {
        title: 'Tout arrêter',
        description:
          'Arrête l’assistant et quitte le mode furtif. Pendant un entretien d’entraînement, demande avant d’y mettre fin.',
      },
      ToggleStealth: {
        title: 'Mode furtif',
        description:
          'Pendant un entretien en direct, transforme la fenêtre en calque traversable par les clics, sans bouton dans la barre des tâches. Les mêmes touches la font revenir.',
      },
      StealthOpacity: {
        title: 'Opacité en mode furtif',
        description: 'Alterne entre les niveaux d’opacité de la fenêtre en mode furtif',
      },
      ToggleSuggestionMode: {
        title: 'Indices / Phrases complètes',
        description:
          'Bascule les suggestions entre indices seulement (un titre et des mots-clés à lire d’un coup d’œil) et phrases complètes. Fonctionne aussi en mode furtif.',
      },
      PlaceWin: {
        title: 'Placer la fenêtre',
        description: 'Place la fenêtre dans un coin, sur un bord ou au centre',
      },
      MoveWin: {
        title: 'Déplacer la fenêtre',
        description: 'Déplace la fenêtre dans la direction indiquée',
      },
      ResizeWin: {
        title: 'Redimensionner la fenêtre',
        description: 'Redimensionne la fenêtre dans la direction indiquée',
      },
      ZoomInOutReset: {
        title: 'Zoom avant / arrière / par défaut',
        description: 'Ajuste ou réinitialise le zoom de l’interface',
      },
      ScrollLiveSuggestionPanel: {
        title: 'Faire défiler le panneau en direct',
        description: 'Descend, monte ou va à la fin du panneau des suggestions en direct',
      },
      ScrollActionSuggestionPanel: {
        title: 'Faire défiler le panneau à la demande',
        description: 'Descend, monte ou va à la fin du panneau des suggestions à la demande',
      },
      Capture: {
        title: 'Capturer l’écran',
        description: 'Prend une capture d’écran pour les suggestions à la demande',
      },
      ClearCaptures: { title: 'Effacer les captures', description: 'Efface les captures d’écran' },
      TriggerWithoutCaptures: {
        title: 'Demander une suggestion',
        description: 'Répond aux captures en attente ou, à défaut, à la conversation',
      },
      TriggerWithCaptures: {
        title: 'Demander avec captures',
        description:
          'Génère une suggestion à partir des captures d’écran. S’il n’y en a aucune, tente d’en prendre une avant.',
      },
    },
  },

  inputPassword: {
    show: 'Afficher le mot de passe',
    hide: 'Masquer le mot de passe',
  },

  titlebar: {
    openCommandPalette: 'Ouvrir la palette de commandes',
    searchActions: 'Rechercher des actions',
    unavailableDuringInterview: 'Indisponible pendant un entretien',
    menu: 'Menu principal',
    minimize: 'Réduire',
    maximize: 'Agrandir',
    close: 'Fermer',
  },

  titlebarMenu: {
    home: 'Accueil',
    account: 'Compte',
    configuration: 'Réglages',
    documentation: 'Aide',
    language: 'Langue de l’application',
    lightMode: 'Mode clair',
    darkMode: 'Mode sombre',
    theme: 'Thème',
    systemMode: 'Selon le système',
    signOut: 'Se déconnecter',
  },

  commandPalette: {
    title: 'Palette de commandes',
    description: 'Recherchez une action, une page ou un réglage.',
    searchPlaceholder: 'Rechercher des actions…',
    empty: 'Aucune action correspondante.',
    groups: {
      goTo: 'Aller à',
      session: 'Séance',
      app: 'Application',
    },
    home: 'Accueil',
    account: 'Compte',
    configuration: 'Réglages',
    subscribe: 'Abonnement',
    startMock: 'Démarrer un entretien d’entraînement',
    startLive: 'Démarrer l’assistant en direct',
    switchToFullSentence: 'Passer aux phrases complètes',
    switchToHintOnly: 'Passer aux indices seulement',
    documentation: 'Aide',
    hotkeys: 'Raccourcis clavier',
    switchToLight: 'Passer en mode clair',
    switchToDark: 'Passer en mode sombre',
    signOut: 'Se déconnecter',
  },

  controlPanel: {
    stop: 'Arrêter',
    stopTooltip: 'Arrêter l’assistant',
    stopRunningHint: 'Termine la séance, propose de l’enregistrer et revient à l’accueil',
    stopIdleHint: 'Rien n’est en cours : lancez un entretien depuis l’accueil',
    stopTransientHint: 'Disponible une fois la séance lancée',

    checks: {
      configUnavailable:
        'Impossible de charger vos réglages enregistrés. Reconnexion en cours, réessayez dans un instant.',
      deviceNotFound: (deviceName: string) =>
        `Périphérique d’entrée audio « ${deviceName} » introuvable`,
    },
    startFailed: 'Impossible de démarrer l’assistant',

    /** The live connection and microphone indicator on the control bar. */
    signal: {
      listening: 'À l’écoute',
      reconnecting: 'Reconnexion…',
      micLost: 'Micro perdu, reprise en cours…',
      systemLost: 'Son de l’appel perdu, reprise en cours…',
      bothLost: 'Son perdu, reprise en cours…',
      mic: 'Votre micro',
      system: 'Recruteur (son de l’appel)',
      inputConnected: 'connecté',
      inputReconnecting: 'reconnexion…',
      inputLost: 'aucun son - reprise en cours…',
      reconnectingHint: 'Connexion à la transcription perdue, reconnexion automatique',
      lostHint: 'Une autre application a peut-être pris le micro ou les haut-parleurs.',
      unheard: 'Aucune voix captée',
      unheardHint:
        'Aucun mot de votre micro depuis un moment. Si vous avez parlé, choisissez un autre micro.',
      meterHint:
        'Les barres bougent quand chaque entrée capte du son. Si les vôtres restent immobiles pendant que vous parlez, choisissez un autre micro.',
    },
  },

  audioGroup: {
    options: 'Options audio',
    optionsSwapFailed: 'Options audio : impossible de changer de micro, le précédent reste utilisé',
    optionsDeviceNotFound: 'Options audio : le micro choisi est introuvable',
    optionsUnheard: 'Options audio : aucun mot capté par le micro depuis un moment',
    dialogTitle: 'Options audio',
    dialogDescription: 'Choisissez le micro dans lequel vous parlez.',
    microphone: 'Micro',
    selectPlaceholder: 'Choisir un micro',
    switching: 'Changement de micro…',
    swapFailed: (deviceName: string) =>
      `Impossible de passer à ${deviceName}. Cet entretien utilise toujours le micro précédent. Arrêtez puis relancez l’assistant pour l’utiliser.`,
    unheard:
      'Aucun mot n’arrive de ce micro depuis un moment. Si vous avez parlé, choisissez-en un autre.',
    takesEffectImmediately: 'S’applique immédiatement. La transcription continue.',
  },

  languageGroup: {
    current: (languageName: string) => `Langue de l’entretien : ${languageName}`,
    currentHalfApplied: (languageName: string) =>
      `Langue de l’entretien : ${languageName} (la transcription n’a pas changé)`,
    tooltip: (nativeName: string) => `Langue de l’entretien : ${nativeName}`,
    reconnecting: 'Reconnexion de la transcription…',
    suggestionsOnly: 'Suggestions seulement : la transcription se reconnecte encore',
    speechAndSuggestions: 'Reconnaissance vocale et suggestions',
    menuLabel: 'Langue de l’entretien',
    halfApplied:
      'Les suggestions ont changé de langue, mais pas la transcription. Elle réessaie : arrêtez puis relancez l’assistant si elle ne se rétablit pas.',
    willReconnect: 'La transcription se reconnecte ; la phrase en cours peut être coupée.',
  },

  languageSearch: {
    placeholder: 'Rechercher une langue…',
    empty: 'Aucune langue correspondante.',
  },

  suggestionMode: {
    hintOnlyBadge: 'Indices',
    fullSentencesBadge: 'Phrases complètes',
    hintOnlyMode: 'Mode indices seulement',
    fullSentenceMode: 'Mode phrases complètes',
    hintOnlySummary: 'Titre + mots-clés',
    fullSentenceSummary: 'Réponses entièrement rédigées',
    ariaHintOnly: 'Mode de suggestion : indices seulement. Passer aux phrases complètes',
    ariaFullSentence: 'Mode de suggestion : phrases complètes. Passer aux indices seulement',
  },

  toolsGroup: {
    enterStealth: 'Passer en mode furtif',
    stealthMode: 'Mode furtif',
    stealthUnavailable:
      'Disponible une fois l’entretien en direct lancé : il n’y a encore rien à masquer.',
    stealthAvailable:
      'Transforme la fenêtre en calque traversable par les clics, sans bouton dans la barre des tâches. Le même raccourci la fait revenir.',
    captureScreenshot: 'Prendre une capture d’écran',
    captureScreenshotTooltip: 'Capture d’écran',
    captureFailed: 'Impossible de prendre la capture d’écran',
    clearCaptures: 'Effacer les captures d’écran',
    clearCapturesTooltip: 'Effacer les captures',
    clearCapturesFailed: 'Impossible d’effacer les captures',
    generateSuggestion: 'Générer une suggestion à la demande',
    generateSuggestionTooltip: 'Demander une suggestion',
    generateSuggestionFailed: 'Impossible de générer la suggestion',
  },

  statusPanel: {
    showHotkeys: 'Raccourcis',
    showHotkeysLabel: 'Afficher les raccourcis clavier',
  },

  runningIndicator: {
    idle: 'Inactif',
    starting: 'Démarrage',
    running: 'En cours',
    stopping: 'Arrêt',
  },

  zoomControl: {
    reset: 'Réinitialiser le zoom',
    zoomIn: 'Zoom avant',
    zoomOut: 'Zoom arrière',
  },

  creditsDisplay: {
    freePlan: 'Gratuit',
    /** The model tier, shown instead of the backend's exact model name. */
    freeModel: 'Modèle Lite',
    sotaModel: 'Modèle Max',
    planNames: {
      monthly: 'Mensuel',
      quarterly: 'Trimestriel',
      yearly: 'Annuel',
      other: 'Abonné',
    },
    date: (ms: number) => new Date(ms).toLocaleDateString('fr-FR'),
    dateTime: (ms: number) =>
      `${new Date(ms).toLocaleDateString('fr-FR')}, ${new Date(ms).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}`,
    unlimitedUntil: (date: string) => `Illimité jusqu’au ${date}`,
    endsIn: (days: number) => `Se termine dans ${days} ${n(days, 'jour', 'jours')}`,
    freeLeft: (availableTime: string) => `${availableTime} de temps gratuit`,
    duration: (hours: number, minutes: number) => {
      const parts: string[] = [];
      if (hours) parts.push(`${hours} h`);
      if (minutes) parts.push(`${minutes} min`);
      return parts.join(' ') || '0 min';
    },
    lessThanAMinute: 'Moins d’1 min',
    noFreeTimeLeft: 'Plus de temps gratuit',
  },

  panels: {
    autoScroll: 'Défilement auto',
    enableAutoScroll: 'Activer le défilement automatique',
    scrollToBottom: 'Aller en bas',
    goToNewest: 'Aller à la suggestion la plus récente',

    interviewer: 'Recruteur',
    suggestedAnswer: 'Réponse suggérée',

    liveSuggestions: 'Suggestions en direct',
    hintAfterQuestion: 'La suggestion apparaît après la question.',
    noSuggestions: 'Aucune suggestion pour l’instant',
    idleNoGeneration: 'Inactif : aucune suggestion générée pour l’instant',

    triggeredSuggestions: 'Suggestions à la demande',
    noTriggeredSuggestions: 'Aucune suggestion à la demande pour l’instant',
    suggestionCanceled: 'Suggestion annulée',
    sendingCapture: 'Envoi de la capture…',
    captureReady: (combo: string) => `Appuyez sur ${combo} pour obtenir une réponse`,
    askAgain: (combo: string) => `Appuyez sur ${combo} pour demander à nouveau`,

    mockInterview: 'Entretien d’entraînement',
    questionProgress: (current: number, total: number) => `Question ${current} sur ${total}`,
    preparingFirstQuestion: 'Préparation de votre première question…',
    you: 'Vous',
    followUp: 'Relance',
    skipped: 'Question passée',
    noAnswer: 'Sans réponse',
  },

  saveHistory: {
    saveAsWord: 'Enregistrer en Word',
    saveAsMarkdown: 'Enregistrer en Markdown',
    formatHintLive: 'Word pour partager ou imprimer, Markdown pour garder en texte brut.',
    formatHintMock: 'Word pour partager ou imprimer, Markdown pour garder avec vos notes.',
    exportFailed: 'Impossible d’exporter l’entretien',

    live: {
      start: {
        title: 'Enregistrer cet entretien avant d’en commencer un autre ?',
        body: 'La transcription et les suggestions seront perdues.',
        discard: 'Commencer sans enregistrer',
      },
      close: {
        title: 'Enregistrer cet entretien avant de fermer ?',
        body: 'La transcription et les suggestions seront perdues.',
        discard: 'Fermer sans enregistrer',
      },
      update: {
        title: 'Enregistrer cet entretien avant d’installer la mise à jour ?',
        body: 'L’application redémarre, et la transcription et les suggestions seront perdues.',
        discard: 'Installer sans enregistrer',
      },
      signout: {
        title: 'Enregistrer cet entretien avant de vous déconnecter ?',
        body: 'La transcription et les suggestions seront perdues.',
        discard: 'Se déconnecter sans enregistrer',
      },
      'web-account': {
        title: 'Enregistrer cet entretien avant d’ouvrir votre compte ?',
        body: 'Changer votre mot de passe sur le site déconnecte cette application, et la transcription et les suggestions seraient perdues.',
        discard: 'Ouvrir sans enregistrer',
      },
      stop: {
        title: 'Enregistrer cet entretien ?',
        body: 'L’entretien est terminé. Sa transcription et ses suggestions ne sont encore enregistrées nulle part.',
        discard: 'Abandonner et revenir à l’accueil',
      },
      'mock-done': {
        title: 'Enregistrer votre rapport avant de terminer ?',
        body: 'Votre note, les commentaires et vos réponses seront perdus.',
        discard: 'Terminer sans enregistrer',
      },
      'mock-again': {
        title: 'Enregistrer ce rapport avant de recommencer ?',
        body: 'Cette note, les commentaires et vos réponses seront remplacés.',
        discard: 'Recommencer sans enregistrer',
      },
    },

    mock: {
      start: {
        title: 'Enregistrer d’abord le rapport de l’entretien d’entraînement ?',
        body: 'Ce rapport et vos réponses seront perdus.',
        discard: 'Commencer sans enregistrer',
      },
      close: {
        title: 'Enregistrer le rapport de l’entretien d’entraînement avant de fermer ?',
        body: 'Ce rapport et vos réponses seront perdus.',
        discard: 'Fermer sans enregistrer',
      },
      update: {
        title:
          'Enregistrer le rapport de l’entretien d’entraînement avant d’installer la mise à jour ?',
        body: 'L’application redémarre, et ce rapport et vos réponses seront perdus.',
        discard: 'Installer sans enregistrer',
      },
      signout: {
        title: 'Enregistrer le rapport de l’entretien d’entraînement avant de vous déconnecter ?',
        body: 'Ce rapport et vos réponses seront perdus.',
        discard: 'Se déconnecter sans enregistrer',
      },
      'web-account': {
        title: 'Enregistrer le rapport de l’entretien d’entraînement avant d’ouvrir votre compte ?',
        body: 'Changer votre mot de passe sur le site déconnecte cette application, et ce rapport et vos réponses seraient perdus.',
        discard: 'Ouvrir sans enregistrer',
      },
      stop: {
        title: 'Enregistrer le rapport de l’entretien d’entraînement ?',
        body: 'L’entretien est terminé. Ce rapport n’est encore enregistré nulle part.',
        discard: 'Abandonner et revenir à l’accueil',
      },
    },
  },

  screenCapture: {
    hide: 'Masquer la fenêtre',
    capturableLabel: 'Visible en capture',
    capturableHint:
      'Les partages d’écran et les enregistrements voient cette fenêtre. Activez « Masquer la fenêtre lors des captures d’écran » dans les Réglages pour la masquer.',
    limitedLabel: 'Protection limitée',
    limitedHint:
      'Masquée de la plupart des captures, mais sur macOS les enregistreurs récents et certaines applications de réunion peuvent encore la voir.',
    protectedLabel: 'Invisible en capture',
    protectedHint: 'Les partages d’écran et les enregistrements ne voient pas cette fenêtre.',
    capturableTitle: 'Les partages d’écran voient cette fenêtre',
    capturableDescription:
      'Quiconque regarde votre partage ou enregistrement voit l’application, même en mode furtif.',
    limitedTitle: 'Le masquage est limité sur macOS',
    limitedDescription:
      'Sur macOS, des enregistreurs récents et certaines applications de réunion la voient quand même.',
    hideIcon: 'Masquer l’icône',
    taskbarVisibleTitle: 'Votre barre des tâches affiche l’icône de l’application',
    dockVisibleTitle: 'Votre Dock affiche l’icône de l’application',
    iconVisibleDescription:
      'Elle apparaît lors d’un partage en plein écran. La masquer garde aussi la fenêtre au premier plan.',
    taskbarHiddenTitle: 'Icône de la barre des tâches masquée',
    dockHiddenTitle: 'Icône du Dock masquée',
    iconHiddenDescription: 'Masquée pendant l’entretien ; la fenêtre reste au premier plan.',
    iconVisibleHint: 'Elle apparaît lors d’un partage en plein écran. Le mode furtif la masque.',
  },

  contextReminder: {
    title: 'Aucun contexte d’entretien',
    description:
      'Les suggestions seront rédigées à partir de votre profil seul, sans connaître le poste visé.',
    descriptionNoProfile: 'Les suggestions resteront générales, sans votre CV ni le poste visé.',
    noProfile:
      'Aucun CV sur votre compte : les réponses restent générales et n’inventent rien sur vous. Ajoutez-le pour des réponses sur votre propre expérience.',
    hint: 'Ajoutez l’offre d’emploi, des notes des tours précédents, une lettre de motivation ou tout autre élément sur cet entretien pour des réponses adaptées.',
    edit: 'Ajouter un contexte',
    proceed: 'Démarrer quand même',
    setTitle: 'Votre contexte est-il à jour ?',
    setDescription:
      'Les suggestions et les questions d’entraînement s’appuient sur le contexte enregistré dans votre compte. S’il décrit encore un entretien précédent, elles viseront le mauvais poste.',
    review: 'Vérifier le contexte',
    confirm: 'Il est à jour',
    notSet: 'Non renseigné',
  },

  permissionGate: {
    title: 'Autorisations requises',
    microphone: 'Micro',
    micChecking: 'Vérification…',
    micGranted: 'Accès autorisé',
    micBlocked: 'Activez l’accès dans Réglages Système, puis cliquez sur Vérifier à nouveau',
    micRequired: 'Nécessaire pour capter votre voix',
    grantAccess: 'Autoriser l’accès',
    openSettings: 'Ouvrir Réglages Système',
    screenRecording: 'Enregistrement de l’écran',
    screenChecking: 'Vérification…',
    screenNeedsRelaunch: 'Autorisé : redémarrez l’application pour l’appliquer avant de commencer',
    screenGranted: 'Accès autorisé',
    screenNotDetermined: 'L’accès sera demandé au début de l’enregistrement',
    screenBlocked:
      'Activez l’accès dans Réglages Système, puis redémarrez l’application pour l’appliquer',
    systemAudio: 'Audio du système',
    systemAudioRequired: 'Nécessaire pour entendre le recruteur. Émet un son bref et discret.',
    systemAudioChecking: 'Détection du son… Si macOS le demande, autorisez l’accès.',
    systemAudioNotHeard:
      'Le son n’a pas été détecté. Activez l’accès dans Réglages Système, puis cliquez sur Vérifier à nouveau. Vous pouvez commencer quand même, mais le recruteur ne sera peut-être pas entendu.',
    restartApp: 'Redémarrer l’application',
    checking: 'Vérification…',
    checkAgain: 'Vérifier à nouveau',
    start: 'Commencer',
  },

  exportToast: {
    exported: (format: string) => `Entretien exporté au format ${format}`,
    markdown: 'Markdown',
    word: 'Word',
    openFileLabel: 'Ouvrir le fichier exporté',
    openFile: 'Ouvrir le fichier',
    showInFolderLabel: 'Afficher le fichier exporté dans son dossier',
    showInFolder: 'Afficher dans le dossier',
    dismiss: 'Ignorer',
  },

  notices: {
    connecting: 'Connexion au serveur…',
    starting: 'Démarrage…',
    stopping: 'Arrêt…',
    dismiss: 'Ignorer',
  },

  updateNotification: {
    available: (version: string) => `Mise à jour obligatoire : v${version}`,
    availableDescription:
      'Cette mise à jour est obligatoire. Elle se télécharge en arrière-plan et, tant qu’elle n’est pas installée, certaines fonctionnalités risquent de ne pas fonctionner.',
    downloading: (percent: string) => `Téléchargement de la mise à jour… ${percent} %`,
    downloadProgress: (transferredMb: string, totalMb: string) =>
      `${transferredMb} Mo / ${totalMb} Mo`,
    downloaded: (version: string) => `Mise à jour obligatoire prête : v${version}`,
    downloadedDescriptionMac:
      'Installez-la maintenant : ouvrez le programme d’installation et faites glisser l’application dans Applications. D’ici là, certaines fonctionnalités risquent de ne pas fonctionner.',
    downloadedDescription:
      'Redémarrez maintenant pour l’installer. D’ici là, certaines fonctionnalités risquent de ne pas fonctionner.',
    openInstaller: 'Ouvrir le programme d’installation',
    restartNow: 'Redémarrer maintenant',
  },

  mock: {
    setup: {
      title: 'Entretien d’entraînement',
      description:
        'L’IA pose les questions, vous répondez à voix haute. Rien n’est enregistré sauf si vous l’exportez.',
      start: 'Démarrer l’entretien d’entraînement',
      starting: 'Démarrage…',
      seniority: 'Niveau',
      seniorityOptions: {
        junior: 'Junior',
        mid: 'Confirmé',
        senior: 'Senior',
        staff: 'Staff+',
      },
      questions: 'Nombre de questions',
      questionOption: (count: number, minutes: number) =>
        `${count} ${n(count, 'question', 'questions')}, ~${minutes} min`,
      difficulty: 'Difficulté',
      difficultyOptions: {
        easy: {
          label: 'Échauffement',
          description: 'Questions simples, chacune avec une seule demande claire.',
        },
        standard: {
          label: 'Standard',
          description: 'Les questions que poserait vraiment un recruteur ordinaire.',
        },
        hard: {
          label: 'Difficile',
          description: 'Questions poussées sur les compromis et les cas limites.',
        },
      },
      languageDescription:
        'La langue des questions du recruteur, de la transcription et de vos commentaires.',
      estimate: (minutes: number) =>
        `En général, environ ${minutes} ${n(minutes, 'minute', 'minutes')}.`,
      unlimited: 'Illimité avec votre abonnement.',
      covers: (minutes: number) =>
        `Votre temps gratuit couvre environ ${minutes} ${n(minutes, 'minute', 'minutes')}.`,
      endsEarly:
        'La séance s’arrête quand votre temps gratuit est épuisé, et vous recevez quand même votre rapport.',
    },

    session: {
      heading: 'Séance d’entretien d’entraînement',
      starting: 'Démarrage…',
      generating: 'Préparation de la question suivante…',
      evaluating: 'Réflexion…',
      scoring: 'Notation de l’entretien…',
      stopping: 'Fin de l’entretien…',
      speaking: 'Le recruteur parle. Votre micro est coupé pendant la question.',
      readThenReady:
        'Lisez la question. L’enregistrement de votre réponse commence quand vous appuyez sur « Je commence ».',
      listening: 'À l’écoute…',
      ready: 'Je commence',
      doneAnswering: 'J’ai terminé',
      doneAnsweringTooltip: 'Envoyer votre réponse et passer à la suite',
      toggleHints: 'Activer ou désactiver les suggestions en direct',
      hintsOn: 'Suggestions en direct : activées',
      hintsOff: 'Suggestions en direct : désactivées',
      hintsOnHint: 'Affiche ce que répondrait l’assistant en direct',
      hintsOffHint: 'S’entraîner sans suggestions',
      endInterview: 'Terminer l’entretien',
      howTo: (done: string) =>
        `Répondez à voix haute, comme dans un vrai entretien. Appuyez sur « ${done} » quand vous avez fini. Une longue pause envoie aussi votre réponse.`,
      pausing: 'Continuez, sinon votre réponse sera envoyée dans',
      nothingHeard: 'Rien entendu : vérifiez votre micro. Question suivante dans',
      notHearing:
        'Connexion perdue, reconnexion en cours. Ce que vous dites maintenant risque de ne pas être entendu.',
      microphoneLost: 'Votre micro ne répond plus. Vérifiez qu’il est bien branché.',
      endTitle: 'Terminer l’entretien ?',
      endScored:
        'Les réponses déjà données seront notées maintenant. Vous ne pourrez pas revenir aux questions restantes.',
      endEmpty: 'Vous n’avez encore répondu à aucune question, il n’y aura donc pas de rapport.',
      endWhileScoring:
        'Votre rapport est encore en cours de rédaction. Si vous terminez maintenant, vos réponses sont conservées mais sans note.',
      keepGoing: 'Continuer',
      startFailed: 'Impossible de démarrer l’entretien d’entraînement',
      startingPage: 'Démarrage de l’entretien d’entraînement…',
    },

    report: {
      heading: 'Rapport de l’entretien d’entraînement',
      verdictExcellent: 'Excellent',
      verdictStrong: 'Solide',
      verdictDeveloping: 'En progrès',
      verdictNeedsWork: 'À travailler',
      scoreFailed: (reason: string) =>
        `La note globale n’a pas pu être calculée (${reason}). Vos réponses restent affichées ci-dessous et peuvent toujours être exportées.`,
      scoreAgain: 'Noter à nouveau',
      scoring: 'Notation…',
      overallScore: 'Note globale',
      strengths: 'Points forts',
      gaps: 'Points à améliorer',
      nothingNoted: 'Rien de particulier à signaler.',
      perQuestion: 'Détail par question',
      yourAnswer: 'Votre réponse',
      noAnswerRecorded: '(aucune réponse enregistrée)',
      score: 'Note',
      strongerAnswer: 'Réponse plus solide',
      saveAsWord: 'Enregistrer en Word',
      saveAsMarkdown: 'Enregistrer en Markdown',
      exportFailed: 'Impossible d’exporter le rapport',
      practiseAgain: 'Recommencer',
      done: 'Terminé',
    },
  },

  mainRoute: {
    redirectingToLogin: 'Redirection vers la connexion…',
    authenticating: 'Authentification…',
    awaitingFirstQuestion: {
      title: 'En attente de la première question…',
      starting: 'Démarrage de votre entretien…',
      description:
        'Les suggestions s’affichent ici dès que le recruteur pose une question. Raccourcis utiles pendant l’entretien :',
      interviewerUnheard:
        'Nous vous entendons, mais pas encore le recruteur. Vérifiez que le son de l’appel sort bien de cet ordinateur.',
    },
  },

  documentation: {
    intro: (appName: string) =>
      `${appName} est un assistant IA qui améliore vos entretiens grâce à des suggestions en temps réel et à des recommandations de code à partir de l’écran.`,
    docsLead: 'Pour la documentation complète, rendez-vous sur ',
    docsLinkText: (domain: string) => `${domain}/docs`,
    docsTrailing:
      '. Appuyez sur Cmd/Ctrl+K n’importe où dans l’application pour rechercher une action.',

    lostWindow: {
      title: 'Fenêtre perdue ?',
      body: (appName: string) =>
        `En mode furtif, ${appName} quitte la barre des tâches et le Dock de macOS pour rester invisible lorsque vous partagez votre écran, ce qui signifie aussi qu’une fenêtre réduite n’a aucun bouton sur lequel cliquer. Relancez simplement ${appName} : au lieu d’ouvrir une deuxième instance, il fait réapparaître cette fenêtre. Hors du mode furtif, le bouton de la barre des tâches et l’icône du Dock sont là comme d’habitude, sauf si vous avez activé « Masquer l’icône de la barre des tâches pendant les entretiens en direct ».`,
    },

    language: {
      title: 'Passer un entretien dans une autre langue',
      oneSetting:
        'Un seul réglage couvre toute la séance : le modèle vocal qui transcrit l’appel, la langue des suggestions et celle du rapport exporté. Réglez-le avec le bouton de langue de la barre de contrôle, sur la page Réglages ou dans la fenêtre de configuration de l’entretien d’entraînement : tous trois modifient le même réglage.',
      supported: (count: number) =>
        `${count} ${n(count, 'langue est prise', 'langues sont prises')} en charge :`,
      midInterview:
        'Vous pouvez la changer en cours d’entretien. Les suggestions suivent immédiatement, dès la réponse suivante. La reconnaissance vocale met un peu plus de temps : elle se reconnecte, donc la phrase prononcée à cet instant peut être coupée dans la transcription.',
      textOnly:
        'Dans un entretien d’entraînement, une langue marquée « texte seul » dans la fenêtre de configuration n’a pas de voix disponible : le recruteur écrit ses questions au lieu de les prononcer. Vous répondez toujours à voix haute et la notation ne change pas.',
      appLanguageTitle: 'L’application a sa propre langue',
      appLanguageBody:
        'La langue ci-dessus est celle de l’entretien. La langue dans laquelle l’application elle-même est écrite (ses boutons, titres et messages) est un réglage distinct sur la page Réglages, et c’est aussi la première question de la configuration initiale. Aucune n’est déduite de l’autre : une personne russophone qui passe un entretien en anglais veut une transcription en anglais et une application en russe.',
    },

    microphone: {
      title: 'Changer de micro en cours d’entretien',
      body: 'Le bouton du micro dans la barre de contrôle reste disponible pendant l’entretien. Si votre casque n’a plus de batterie, est débranché ou n’était pas le bon appareil, choisissez-en un autre ici plutôt que d’arrêter l’assistant : l’arrêter efface aussi la transcription et les suggestions.',
      immediate:
        'Le changement s’applique immédiatement et la transcription continue, donc rien n’est coupé. Si l’appareil choisi ne peut pas être ouvert (débranché ou utilisé par une autre application), l’entretien continue avec le précédent et l’application vous le signale.',
    },

    suggestionStyle: {
      title: 'Indices seulement ou phrases complètes',
      body: '« Indices seulement » est le mode par défaut : chaque suggestion arrive sous forme d’un titre d’une ligne et de mots-clés, pour la saisir d’un coup d’œil et continuer à parler. « Phrases complètes » rédige la réponse comme on la dirait : plus à lire, moins à improviser.',
      switching: (combo: string) =>
        `Passez de l’un à l’autre dans la barre de contrôle, sur la page Réglages ou avec ${combo}, qui fonctionne aussi en mode furtif. Les suggestions déjà à l’écran gardent leur style ; seule la suivante change.`,
    },

    settings: {
      title: 'Où se trouvent vos réglages',
      accountLabel: 'Compte',
      accountBody:
        ' décrit qui vous êtes : le nom que vous utilisez, le profil ou CV dont s’inspirent vos suggestions et le contexte du poste visé. Votre mot de passe, votre formule et vos paiements se gèrent dans votre compte sur le site, que cette page ouvre pour vous.',
      configurationLabel: 'Réglages',
      configurationBody:
        ' définit le déroulement de l’entretien : la langue de l’application, votre micro (avec un test), la langue de l’entretien et le style des suggestions. Rien n’est à enregistrer ; chaque modification s’applique aussitôt.',
      both: 'Les deux sont accessibles depuis la barre de navigation à gauche et la palette Cmd/Ctrl+K. Après une nouvelle installation, la configuration initiale vous les fait parcourir une fois au premier lancement.',
    },

    hotkeys: 'Raccourcis',
  },

  payment: {
    title: 'Abonnement',
    historyLink: 'Historique des paiements',

    buy: {
      extend: 'Prolonger',
      opening: 'Ouverture…',
      checkoutOnWeb:
        'Le paiement s’ouvre dans votre navigateur, où il vous suffit de confirmer votre compte pour continuer.',
      openFailed: 'Impossible d’ouvrir le navigateur.',
      features: {
        unlimited: 'Entretiens en direct et d’entraînement illimités',
        model: 'Notre modèle d’IA le plus performant',
        noRenewal: 'Prépayé, sans renouvellement automatique',
      },
      currentPlan: 'Votre formule',
      subscribedUntil: (plan: string, date: string) => `${plan}, jusqu’au ${date}`,
      daysLeft: (days: number) => `${days} ${n(days, 'jour restant', 'jours restants')}`,
      freePlan: 'Formule gratuite',
      freeLeft: (duration: string) =>
        `Temps d’entretien restant avec le modèle Lite : ${String(duration).charAt(0).toLowerCase()}${String(duration).slice(1)}.`,
      freeUsedUp: 'Plus de temps gratuit. Abonnez-vous pour continuer vos entretiens.',
      duration: (hours: number, minutes: number) => {
        const parts: string[] = [];
        if (hours) parts.push(`${hours} ${n(hours, 'heure', 'heures')}`);
        if (minutes) parts.push(`${minutes} ${n(minutes, 'minute', 'minutes')}`);
        return parts.join(' ') || '0 minute';
      },
      loadingPlans: 'Chargement des formules…',
      mostPopular: 'La plus populaire',
      planDescriptions: {
        monthly: 'Entretiens illimités avec le modèle Max pendant un mois',
        quarterly: 'Entretiens illimités avec le modèle Max pendant trois mois',
        yearly: 'Entretiens illimités avec le modèle Max pendant un an',
      },
      perMonth: ' / mois',
      billedAs: (price: number, months: number) =>
        `${price} $ payés en une fois, pour ${months} mois`,
      save: (percent: number) => `Économisez ${percent} %`,
      prepaid: 'Payé en une fois, en crypto. Un pass ne se renouvelle jamais automatiquement.',
      refundPrompt: 'Besoin d’un remboursement ?',
      refundContact: 'Contacter le support',
      extends:
        'Votre abonnement est actif : un nouveau pass ajoute sa durée après la date de fin actuelle.',
      buy: 'Choisir',
    },

    errors: {
      getPlans: 'Impossible d’obtenir les formules',
    },
  },

  settingsToasts: {
    saveMicrophoneFailed: 'Impossible d’enregistrer le micro choisi',
    microphoneSwapFailed: 'Enregistré, mais l’entretien utilise toujours le micro précédent',
    microphoneSwapFailedHint:
      'Vérifiez que l’appareil est branché, puis arrêtez et relancez l’assistant.',
    saveLanguageFailed: 'Impossible d’enregistrer la langue de l’entretien',
    languageHalfApplied:
      'Les suggestions ont changé de langue ; la transcription se reconnecte encore',
    languageHalfAppliedHint:
      'Elle continue d’essayer. Arrêtez puis relancez l’assistant si elle ne se rétablit pas.',
    saveSuggestionModeFailed: 'Impossible d’enregistrer le mode de suggestion',
    saveMockHintsFailed: 'Impossible d’enregistrer le réglage des suggestions en direct',
    saveHideTaskbarFailed:
      'Impossible d’enregistrer le réglage de la barre des tâches. Veuillez réessayer.',
    saveAllowScreenCaptureFailed:
      'Impossible d’enregistrer le réglage de capture d’écran. Veuillez réessayer.',
    saveLiveOpacityFailed:
      'Impossible d’enregistrer l’opacité de l’entretien en direct. Veuillez réessayer.',
    saveUiLanguageFailed: 'Impossible d’enregistrer la langue de l’application',
  },

  assistant: {
    cannotReachServer: 'Impossible de joindre le serveur. Vérifiez votre connexion et réessayez.',
    microphoneUnavailable:
      'Impossible d’ouvrir le micro. Vérifiez qu’il est branché, autorisé et qu’aucune autre application ne l’utilise.',
    mockRunning: 'Arrêtez l’entretien d’entraînement avant de lancer l’assistant en direct.',
    stoppedUncleanly: 'L’assistant s’est arrêté, mais tout ne s’est pas fermé proprement',
    stoppedUncleanlyHint:
      'Redémarrez l’application si des transcriptions ou des suggestions continuent d’arriver.',
    startFailed: 'Impossible de démarrer l’assistant',
    stopFailed: 'Impossible d’arrêter l’assistant',
    screenCaptureTimedOut: 'La capture d’écran a pris trop de temps. Veuillez réessayer.',
  },

  creditGate: {
    tooLow: 'Pas assez de temps gratuit pour commencer',
    outOfCredits: 'Temps gratuit épuisé : la séance est terminée',
    outOfCreditsHint: 'Abonnez-vous pour des entretiens illimités.',
    replaced: 'Entretien terminé : un autre a démarré sur ce compte',
    replacedHint: 'Un compte ne peut mener qu’un entretien à la fois.',
    lowBalance: (minutes: number) =>
      `Il reste environ ${minutes} ${n(minutes, 'minute', 'minutes')} de temps gratuit`,
    lowBalanceHint: 'La séance s’arrête quand votre temps gratuit est épuisé.',
    tooLowHint:
      'Une séance nécessite au moins une minute. Abonnez-vous pour des entretiens illimités avec le modèle Max.',
    subscribe: 'Voir les formules',
  },

  subscriptionExpiry: {
    endingSoon: (days: number) =>
      `Votre abonnement se termine dans ${days} ${n(days, 'jour', 'jours')}`,
    endingSoonHint:
      'Achetez un autre pass pour garder des entretiens illimités. Sa durée s’ajoute après la date de fin actuelle.',
    ended: 'Votre abonnement est terminé',
    endedHint: 'Les entretiens utilisent désormais votre temps gratuit avec le modèle Lite.',
  },

  trialNotice: {
    freeTierLead:
      'Formule gratuite : 15 minutes d’entretiens, toutes les fonctionnalités incluses, avec le modèle ',
    freeTier: 'Lite',
    freeTierTail: '.',
    sotaLead: 'Abonnez-vous pour des entretiens illimités avec le modèle ',
    sota: 'Max',
    sotaTail: '.',
  },
};

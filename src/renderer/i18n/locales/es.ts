/**
 * Spanish (neutral, for Spain and Latin America alike).
 *
 * Typed as `Translation`, so a missing or misspelled key is a build error. Dashes are hyphens, as
 * in every locale here, and the register is the informal "tú" most Spanish-language software uses.
 */
import type { Translation } from './en';

const n = (count: number, one: string, other: string) => (count === 1 ? one : other);

export const es: Translation = {
  common: {
    cancel: 'Cancelar',
    close: 'Cerrar',
    back: 'Atrás',
    continue: 'Continuar',
    finish: 'Terminar',
    retry: 'Reintentar',
    view: 'Ver',
    loading: 'Cargando…',
    withCombo: (label: string, combo: string) => `${label} (${combo})`,
  },

  uiLanguageField: {
    label: 'Idioma de la aplicación',
    description: 'Botones, menús y mensajes. Independiente del idioma de la entrevista.',
  },

  onboarding: {
    firstRunEyebrow: (appName: string) => `Configura ${appName}`,
    guideEyebrow: 'Guía de configuración',
    progress: (current: number, total: number, label: string) =>
      `Paso ${current} de ${total} · ${label}`,

    steps: {
      uiLanguage: {
        label: 'Idioma de la aplicación',
        title: '¿En qué idioma quieres la aplicación?',
        description:
          'Elige el que leas con más facilidad. El resto de la configuración lo seguirá.',
      },
      profile: {
        label: 'Perfil',
        title: 'Cuéntanos quién eres',
        description:
          'Las sugerencias se basan en tu experiencia. Opcional: sin ella, las respuestas son generales.',
      },
      context: {
        label: 'Contexto del puesto',
        title: '¿Para qué puesto es la entrevista?',
        description: 'Opcional. Pega la descripción del puesto para respuestas adaptadas al rol.',
      },
      language: {
        label: 'Idioma',
        title: 'Elige el idioma de la entrevista',
      },
      microphone: {
        label: 'Micrófono',
        title: 'Elige tu micrófono',
        description: 'Elige el micrófono por el que vas a hablar y pruébalo.',
      },
      mode: {
        label: 'Sugerencias',
        title: '¿Cómo quieres leer las sugerencias?',
      },
      mockHints: {
        label: 'Entrevista de práctica',
        title: '¿Sugerencias en directo en una entrevista de práctica?',
      },
      zoom: {
        label: 'Tamaño',
        title: '¿Se lee con comodidad?',
      },
    },

    blocked: {
      accountUnreachable:
        'No se pudo acceder a tu cuenta, así que todavía no se puede guardar nada de lo que escribas aquí.',
    },

    loadingAccount: 'Cargando tu cuenta…',
    accountUnreachable:
      'No se pudo acceder a tu cuenta. Nada de lo que escribas aquí se podrá guardar hasta que se recupere la conexión.',

    skip: 'Omitir por ahora',
    skipTooltip: 'Puedes repetir este proceso más tarde desde Configuración',

    allSet: 'Todo listo',
    profileNotSavedOnSkip:
      'Configuración omitida, pero tu perfil no se guardó. Inténtalo de nuevo desde Cuenta.',
    completionNotRecorded:
      'Configuración omitida, pero no pudimos registrarlo. Puede que se te vuelva a proponer.',
    saveProfileFailed: 'No se pudo guardar tu perfil',
    finishFailed: 'No se pudo guardar la configuración. Revisa tu conexión e inténtalo de nuevo.',
  },

  configuration: {
    title: 'Configuración',
    sections: {
      general: 'General',
      interview: 'Entrevista',
      display: 'Pantalla',
      window: 'Ventana y privacidad',
      help: 'Ayuda',
    },
    setupGuide: {
      title: 'Guía de configuración',
      description: 'Recorre todo lo de esta página, y tu perfil, paso a paso.',
      action: 'Iniciar configuración',
    },
    logs: {
      title: 'Registros',
      description:
        'El archivo de registro de la aplicación, para una solicitud de soporte. Guarda lo que pasó, nunca lo que se dijo.',
      action: 'Abrir carpeta',
      failed: 'No se pudo abrir la carpeta de registros.',
    },
    hotkeys: {
      title: 'Atajos de teclado',
      description: 'Todo lo que puedes hacer sin tocar la aplicación durante una entrevista.',
    },
  },

  auth: {
    fields: {
      email: 'Correo electrónico',
      password: 'Contraseña',
      username: 'Nombre de usuario',
      confirmPassword: 'Confirmar contraseña',
      newPassword: 'Nueva contraseña',
      confirmNewPassword: 'Confirmar nueva contraseña',
      verificationCode: 'Código de verificación',
      resetCode: 'Código de restablecimiento',
    },

    signIn: {
      title: 'Iniciar sesión',
      description: (appName: string) => `Usa tu cuenta para acceder a ${appName}`,
      submit: 'Iniciar sesión',
      submitting: 'Iniciando sesión…',
      rememberMe: 'Recordarme',
      noAccount: '¿No tienes cuenta? Crea una',
      forgotPassword: '¿Olvidaste tu contraseña?',
    },

    signup: {
      title: 'Crear cuenta',
      description: (appName: string) => `Registra una cuenta nueva en ${appName}`,
      sendCode: 'Enviar código',
      sending: 'Enviando…',
      haveAccount: '¿Ya tienes cuenta? Inicia sesión',
      codeNotice: (email: string) =>
        `Si ${email} todavía no tiene cuenta, enviamos un código de verificación a esa dirección. Pégalo abajo. Si ya la tiene, enviamos un mensaje que explica cómo iniciar sesión. ¿No llega en un minuto? Revisa la carpeta de spam o de correo no deseado.`,
      verify: 'Verificar',
      verifying: 'Verificando…',
      changeEmail: 'Cambiar correo',
      resendCode: 'Reenviar código',
      requestResent: 'Solicitud enviada de nuevo.',
      resendFailed: 'No se pudo reenviar.',
      create: 'Crear cuenta',
      creating: 'Creando…',
      sendCodeFailed: 'No se pudo enviar el código de verificación. Inténtalo de nuevo.',
      invalidCode: 'Código de verificación no válido o caducado.',
      succeeded: 'Cuenta creada. Inicia sesión.',
      failed: 'No se pudo completar el registro. Inténtalo de nuevo.',
    },

    reset: {
      title: 'Restablecer contraseña',
      description: (appName: string) =>
        `Establece una nueva contraseña para tu cuenta de ${appName}`,
      sendResetCode: 'Enviar código',
      sending: 'Enviando…',
      backToSignIn: 'Volver al inicio de sesión',
      codeNotice: (email: string) =>
        `Si existe una cuenta para ${email}, enviamos un código de restablecimiento a esa dirección. Pégalo abajo. Solo se puede usar una vez, y el correo indica cuándo caduca. ¿No llega en un minuto? Revisa la carpeta de spam o de correo no deseado.`,
      verify: 'Verificar',
      verifying: 'Verificando…',
      changeEmail: 'Cambiar correo',
      resendCode: 'Reenviar código',
      codeResent: 'Código reenviado.',
      resendFailed: 'No se pudo reenviar el código.',
      signsYouOut:
        'Al establecer una nueva contraseña, se cerrará tu sesión en todos los dispositivos.',
      setNewPassword: 'Guardar nueva contraseña',
      saving: 'Guardando…',
      done: 'Contraseña restablecida',
      startOver: 'Empezar de nuevo',
      sendFailed: 'No se pudo enviar el código. Inténtalo de nuevo.',
      verifyFailed: 'No se pudo verificar el código.',
      succeeded: 'Contraseña restablecida. Inicia sesión con la nueva contraseña.',
      failed:
        'No se pudo restablecer la contraseña. El código puede haber caducado: pide uno nuevo.',
    },

    passwordsDoNotMatch: 'Las contraseñas no coinciden',
    nameRequired: 'Escribe tu nombre.',

    passwordHint: 'Al menos 8 caracteres.',

    passwordTooLong: 'La contraseña es demasiado larga. Usa menos caracteres.',

    invalidEmail: 'Escribe un correo electrónico válido.',

    errors: {
      sendCodeFailed: 'No se pudo enviar el código de verificación',
      invalidCode: 'Código de verificación no válido o caducado',
      loginFailed: 'No se pudo iniciar sesión',
      signupFailed: 'No se pudo completar el registro',
      logoutFailed: 'No se pudo cerrar sesión',
      sendResetCodeFailed: 'No se pudo enviar el código de restablecimiento',
      invalidResetCode: 'Código de restablecimiento no válido o caducado',
      resetFailed: 'No se pudo restablecer la contraseña',
    },
  },

  home: {
    welcome: (firstName: string) => `Hola de nuevo, ${firstName}`,
    welcomeAnonymous: 'Hola de nuevo',
    subtitle:
      'Practica con un entrevistador de IA o recibe ayuda en directo durante una llamada real.',

    mock: {
      title: 'Iniciar entrevista de práctica',
      ready:
        'La IA pregunta, tú respondes en voz alta y al final recibes un informe con puntuación.',
      unsupported:
        'Aún no está disponible en este servidor. Actualiza la aplicación o vuelve a intentarlo más tarde.',
      liveRunning:
        'Detén primero el asistente en directo: los dos no pueden usar el micrófono a la vez.',
      unaffordable: 'No te queda suficiente tiempo gratis. Suscríbete para seguir practicando.',
    },

    live: {
      title: 'Iniciar asistente en directo',
      resumeTitle: 'Volver a tu entrevista',
      ready: 'Transcribe tu entrevista real y sugiere respuestas en el momento.',
      running: 'Tu asistente en directo ya está en marcha.',
      mockRunning:
        'Termina primero la entrevista de práctica: los dos no pueden usar el micrófono a la vez.',
      unaffordable:
        'No te queda suficiente tiempo gratis. Suscríbete para seguir con tus entrevistas.',
    },

    planLabel: 'Plan',
    planUnavailable: 'No disponible',
    subscribe: 'Suscripción',

    signOutFailed: 'No se pudo cerrar sesión',
  },

  account: {
    title: 'Cuenta',
    signedInAs: 'Sesión iniciada como',
    web: {
      title: 'Contraseña y pagos',
      body: 'Cambia tu contraseña y consulta tus pagos en tu cuenta del sitio web. Se abre en tu navegador, donde confirmas tu cuenta para continuar.',
      changePassword: 'Cambiar contraseña',
      manage: 'Abrir cuenta',
    },
    loadFailed: 'No se pudieron cargar tus datos guardados. Vuelve a conectarte antes de editar.',
    save: 'Guardar cambios',
    saving: 'Guardando…',
    saved: 'Datos de la cuenta guardados',
    saveFailed: 'No se pudieron guardar los datos de la cuenta',
  },

  profileFields: {
    fullName: 'Nombre completo',
    fullNamePlaceholder: 'El nombre que usas en la entrevista',
    fullNameFallback: (name: string) => `Opcional: si lo dejas vacío, se usará ${name}`,
    profile: 'Perfil',
    profileKinds: 'CV, perfil de LinkedIn, etc.',
    profilePlaceholder:
      'Pega tu CV, tu perfil de LinkedIn o una breve biografía. Las sugerencias se escriben a partir de esto, así que cuanto más detalle, más se parecerán a ti.',
    context: 'Contexto',
    contextKinds: 'descripción del puesto, conversaciones previas, carta de presentación, etc.',
    contextPlaceholder:
      'Pega la descripción del puesto, los requisitos del rol o cualquier otra cosa sobre la entrevista que preparas.',
    limitReached: (max: number) =>
      `Límite de caracteres alcanzado (${max.toLocaleString('es-ES')}). El texto sobrante no se añadió.`,
    charactersLeft: (remaining: number) =>
      `${n(remaining, 'Queda', 'Quedan')} ${remaining.toLocaleString('es-ES')} ${n(remaining, 'carácter', 'caracteres')}`,
  },

  microphoneField: {
    label: 'Micrófono',
    noDevices: 'No se detectó ningún micrófono. Conecta uno y aparecerá aquí.',
    selectPlaceholder: 'Selecciona un micrófono',
    lookingPlaceholder: 'Buscando micrófonos…',
    test: 'Probar',
    stopTest: 'Detener prueba',
    openFailed:
      'No se pudo abrir este micrófono. Comprueba que está conectado y que ninguna otra aplicación lo usa.',
    notConnected: (deviceName: string) =>
      `«${deviceName}» ya no está conectado. Elige otro micrófono.`,
    saySomething: 'Di algo: la barra debería moverse mientras hablas.',
    runningHint: 'La entrevista está usando este micrófono. Podrás probarlo cuando termine.',
    testHint:
      'Pruébalo antes de la entrevista: un micrófono que no capta nada no se distingue de una sala en silencio.',
  },

  micLevelMeter: {
    label: 'Nivel de entrada del micrófono',
    hearing: 'Te oímos',
    silent: 'Silencio',
  },

  startSteps: {
    stepOf: (current: number, total: number) => `Paso ${current} de ${total}`,
  },

  micCheck: {
    title: 'Prueba del micrófono',
    description: 'Lee la frase en voz alta. La entrevista empieza en cuanto te oigamos.',
    descriptionAnySentence:
      'Di una o dos frases en voz alta. La entrevista empieza en cuanto te oigamos.',
    microphone: 'Micrófono',
    systemDefault: 'Predeterminado del sistema',
    readAloud: 'Lee en voz alta',
    getReady: 'Un momento, preparando…',
    readNow: 'Adelante, léela en voz alta',
    heardLabel: 'Hemos oído:',
    checkMic: 'Tu micrófono capta tu voz',
    checkLanguage: (language: string) => `Tus palabras se reconocen en ${language}`,
    wordsDontMatch: (language: string) =>
      `Oímos palabras, pero no la frase. ¿Vas a hablar en ${language}?`,
    passedDoubt: (language: string) => `Te oímos, pero no la frase. ¿Vas a hablar en ${language}?`,
    changeLanguage: 'Cambiar idioma',
    startInterview: 'Empezar la entrevista',
    change: 'Cambiar',
    sayAnything: (language: string) =>
      `Di algo en ${language}, por ejemplo una breve presentación.`,
    passed: 'Te oímos',
    noSound: 'No llega ningún sonido de este micrófono a la aplicación.',
    noWords:
      'Oímos sonido, pero todavía no palabras. Habla un poco más cerca y comprueba el idioma de la entrevista.',
    timedOut: 'No llegó ninguna palabra. Revisa el micrófono y el idioma, y vuelve a intentarlo.',
    failed: 'No se pudo iniciar la prueba del micrófono.',
    unreachable:
      'No se pudo conectar con el servidor. Revisa tu conexión a internet y vuelve a intentarlo.',
    tryAgain: 'Reintentar',
    starting: 'Iniciando…',
    skip: 'Empezar sin prueba',
    startAnyway: 'Empezar de todos modos',
    skipWarning:
      'Aún no te hemos oído. Si es el micrófono equivocado, la aplicación tampoco oirá tus respuestas.',
    skipWarningNoWords:
      'Oímos sonido, pero todavía no palabras. Si es el micrófono equivocado, la aplicación tampoco oirá tus respuestas.',
    fix: {
      title: 'Cómo solucionarlo',
      pickOther:
        'Elige otro micrófono arriba, normalmente el que lleva el nombre de tus auriculares, y comprueba que la barra se mueve al hablar.',
      unmute:
        'Comprueba que tus auriculares o tu micrófono no estén silenciados con un interruptor o botón.',
      systemWindows:
        'En la configuración de sonido de Windows, revisa el dispositivo de entrada y que su volumen no esté a cero.',
      systemMac:
        'En los ajustes de Sonido de macOS, elige el dispositivo de entrada y comprueba que su nivel se mueve al hablar.',
      systemOther:
        'En la configuración de sonido del sistema, revisa el dispositivo de entrada y que su volumen no esté a cero.',
      replug: 'Desconecta y vuelve a conectar los auriculares USB o Bluetooth y elígelos de nuevo.',
      openSettings: 'Abrir configuración de sonido',
    },
  },

  micUnheard: {
    title: 'Hace un rato que no te oímos',
    hintNoSound:
      'Tu micrófono no capta ningún sonido. Si has estado respondiendo, comprueba que no esté silenciado o elige otro.',
    hintNoWords:
      'Tu micrófono capta sonido pero no palabras. Si has estado respondiendo, habla más cerca o elige otro micrófono.',
    stealthHint: (combo: string) => `Pulsa ${combo} para salir del modo sigiloso y cambiarlo.`,
    change: 'Cambiar micrófono',
  },

  suggestionModeField: {
    label: 'Estilo de las sugerencias',
    hintOnly: 'Solo pistas',
    hintOnlyDescription: 'Un titular y palabras clave para leer de un vistazo. Recomendado.',
    fullSentences: 'Frases completas',
    fullSentencesDescription: 'La respuesta completa, escrita tal como la dirías.',
    switchHint: (combo: string) =>
      `Se puede cambiar durante la entrevista desde la barra de control o con ${combo}.`,
  },

  zoomField: {
    label: 'Tamaño de la interfaz',
    smaller: 'Más pequeño',
    larger: 'Más grande',
    reset: 'Restablecer',
    description: (combo: string) => `Cambia el tamaño de toda la aplicación. También con ${combo}.`,
  },

  hideTaskbarField: {
    label: 'Ocultar el icono de la barra de tareas durante las entrevistas en directo',
    description:
      'Mantiene la ventana por encima de todo (en macOS también se oculta el icono del Dock). No se puede minimizar: si la pierdes, vuelve a abrir la aplicación.',
  },
  hideFromCaptureField: {
    label: 'Ocultar la ventana en capturas de pantalla',
    description:
      'Al compartir pantalla o grabar no se ve la ventana de la aplicación. También en modo sigiloso.',
  },
  liveOpacityField: {
    label: 'Opacidad en la entrevista en directo',
    description: (combo: string) =>
      `Cuánto se transparenta la ventana durante una entrevista en directo. El modo sigiloso tiene su propio nivel, que se cambia con ${combo}.`,
    lower: 'Más transparente',
    higher: 'Más opaca',
    current: (value: string) => `Opacidad en la entrevista en directo: ${value}`,
  },
  mockHintsField: {
    label: 'Mostrar sugerencias en directo en las entrevistas de práctica',
    description:
      'Muestra la respuesta del asistente junto a cada pregunta, para compararla con la tuya.',
  },

  languageField: {
    label: 'Idioma de la entrevista',
    textOnly: 'solo texto',
    reconnectFailed:
      'Las sugerencias cambiaron de idioma, pero la transcripción sigue reconectándose. Detén el asistente y vuelve a iniciarlo si no se recupera.',
    description: 'El idioma que se transcribe y en el que llegan tus sugerencias.',
    noVoiceNotice:
      'El entrevistador escribirá sus preguntas en lugar de decirlas. Tú sigues respondiendo en voz alta y la puntuación es la misma.',
  },

  hotkeys: {
    dialogTitle: 'Atajos de teclado',
    dialogDescription: 'Todo lo que puedes hacer sin tocar la aplicación durante una entrevista.',

    groups: {
      general: 'General',
      window: 'Gestión de ventanas',
      panels: 'Desplazar paneles',
      triggered: 'Sugerencias a petición',
    },

    keys: {
      StopAll: {
        title: 'Detener todo',
        description:
          'Detiene el asistente y sale del modo sigiloso. En una entrevista de práctica, pregunta antes de terminarla.',
      },
      ToggleStealth: {
        title: 'Modo sigiloso',
        description:
          'Durante una entrevista en directo, convierte la ventana en una capa que deja pasar los clics, sin botón en la barra de tareas. Las mismas teclas la vuelven a mostrar.',
      },
      StealthOpacity: {
        title: 'Opacidad en modo sigiloso',
        description: 'Cambia la opacidad de la ventana en modo sigiloso',
      },
      ToggleSuggestionMode: {
        title: 'Solo pistas / Frases completas',
        description:
          'Alterna las sugerencias entre solo pistas (un titular y palabras clave para leer de un vistazo) y frases completas. También en modo sigiloso.',
      },
      PlaceWin: {
        title: 'Colocar ventana',
        description: 'Coloca la ventana en una esquina, un lado o el centro',
      },
      MoveWin: { title: 'Mover ventana', description: 'Mueve la ventana en la dirección indicada' },
      ResizeWin: {
        title: 'Redimensionar ventana',
        description: 'Cambia el tamaño de la ventana en la dirección indicada',
      },
      ZoomInOutReset: {
        title: 'Ampliar/Reducir/Restablecer',
        description: 'Ajusta o restablece el zoom de la interfaz',
      },
      ScrollLiveSuggestionPanel: {
        title: 'Desplazar panel en directo',
        description:
          'Desplaza hacia abajo, hacia arriba o hasta el final el panel de sugerencias en directo',
      },
      ScrollActionSuggestionPanel: {
        title: 'Desplazar panel a petición',
        description:
          'Desplaza hacia abajo, hacia arriba o hasta el final el panel de sugerencias a petición',
      },
      Capture: {
        title: 'Capturar pantalla',
        description: 'Hace una captura para las sugerencias a petición',
      },
      ClearCaptures: { title: 'Borrar capturas', description: 'Borra las capturas de pantalla' },
      TriggerWithoutCaptures: {
        title: 'Pedir una sugerencia',
        description: 'Responde a las capturas pendientes o, si no hay, a la conversación',
      },
      TriggerWithCaptures: {
        title: 'Pedir con capturas',
        description:
          'Genera una sugerencia a partir de las capturas de pantalla. Si no hay ninguna, intenta hacer una antes.',
      },
    },
  },

  inputPassword: {
    show: 'Mostrar contraseña',
    hide: 'Ocultar contraseña',
  },

  titlebar: {
    openCommandPalette: 'Abrir la paleta de comandos',
    searchActions: 'Buscar acciones',
    unavailableDuringInterview: 'No disponible durante una entrevista',
    menu: 'Menú',
    minimize: 'Minimizar',
    maximize: 'Maximizar',
    close: 'Cerrar',
  },

  titlebarMenu: {
    home: 'Inicio',
    account: 'Cuenta',
    configuration: 'Configuración',
    documentation: 'Documentación',
    language: 'Idioma de la aplicación',
    lightMode: 'Modo claro',
    darkMode: 'Modo oscuro',
    theme: 'Tema',
    systemMode: 'Según el sistema',
    signOut: 'Cerrar sesión',
  },

  commandPalette: {
    title: 'Paleta de comandos',
    description: 'Busca una acción, una página o un ajuste.',
    searchPlaceholder: 'Buscar acciones…',
    empty: 'Ninguna acción coincide.',
    groups: {
      goTo: 'Ir a',
      session: 'Sesión',
      app: 'Aplicación',
    },
    home: 'Inicio',
    account: 'Cuenta',
    configuration: 'Configuración',
    subscribe: 'Suscripción',
    startMock: 'Iniciar entrevista de práctica',
    startLive: 'Iniciar asistente en directo',
    switchToFullSentence: 'Cambiar a frases completas',
    switchToHintOnly: 'Cambiar a solo pistas',
    documentation: 'Documentación',
    hotkeys: 'Atajos de teclado',
    switchToLight: 'Cambiar a modo claro',
    switchToDark: 'Cambiar a modo oscuro',
    signOut: 'Cerrar sesión',
  },

  controlPanel: {
    stop: 'Detener',
    stopTooltip: 'Detener el asistente',
    stopRunningHint: 'Termina la sesión, ofrece guardarla y vuelve al inicio',
    stopIdleHint: 'No hay nada en marcha: inicia una entrevista desde la pantalla de inicio',
    stopTransientHint: 'Disponible cuando la sesión esté en marcha',

    checks: {
      configUnavailable:
        'No se pudo cargar tu configuración guardada. Reconectando: inténtalo de nuevo en un momento.',
      deviceNotFound: (deviceName: string) =>
        `No se encuentra el dispositivo de entrada de audio «${deviceName}»`,
    },
    startFailed: 'No se pudo iniciar el asistente',

    /** The live connection and microphone indicator on the control bar. */
    signal: {
      listening: 'Escuchando',
      reconnecting: 'Reconectando…',
      micLost: 'Micrófono perdido: recuperando…',
      systemLost: 'Audio de la llamada perdido: recuperando…',
      bothLost: 'Audio perdido: recuperando…',
      mic: 'Tu micrófono',
      system: 'Entrevistador (audio de la llamada)',
      inputConnected: 'conectado',
      inputReconnecting: 'reconectando…',
      inputLost: 'sin audio: recuperando…',
      reconnectingHint: 'Se cortó la conexión de la transcripción: reconectando automáticamente',
      lostHint: 'Puede que otra aplicación esté usando el micrófono o los altavoces.',
      unheard: 'No te oímos',
      unheardHint:
        'Hace un rato que no llegan palabras de tu micrófono. Si has estado hablando, elige otro micrófono.',
      meterHint:
        'Las barras se mueven cuando cada entrada capta sonido. Si las tuyas no se mueven mientras hablas, elige otro micrófono.',
    },
  },

  audioGroup: {
    options: 'Opciones de audio',
    optionsSwapFailed:
      'Opciones de audio: no se pudo cambiar de micrófono, se sigue usando el anterior',
    optionsDeviceNotFound: 'Opciones de audio: no se encontró el micrófono seleccionado',
    optionsUnheard: 'Opciones de audio: hace un rato que no llegan palabras del micrófono',
    dialogTitle: 'Opciones de audio',
    dialogDescription: 'Elige el micrófono por el que hablas.',
    microphone: 'Micrófono',
    selectPlaceholder: 'Selecciona un micrófono',
    switching: 'Cambiando de micrófono…',
    swapFailed: (deviceName: string) =>
      `No se pudo cambiar a ${deviceName}. Esta entrevista sigue usando el micrófono anterior. Detén el asistente y vuelve a iniciarlo para usarlo.`,
    unheard:
      'Hace un rato que no llegan palabras de este micrófono. Si has estado hablando, elige otro.',
    takesEffectImmediately: 'Se aplica al instante. La transcripción sigue funcionando.',
  },

  languageGroup: {
    current: (languageName: string) => `Idioma de la entrevista: ${languageName}`,
    currentHalfApplied: (languageName: string) =>
      `Idioma de la entrevista: ${languageName} (la transcripción no cambió)`,
    tooltip: (nativeName: string) => `Idioma de la entrevista: ${nativeName}`,
    reconnecting: 'Reconectando la transcripción…',
    suggestionsOnly: 'Solo sugerencias: la transcripción sigue reconectándose',
    speechAndSuggestions: 'Reconocimiento de voz y sugerencias',
    menuLabel: 'Idioma de la entrevista',
    halfApplied:
      'Las sugerencias cambiaron, la transcripción no. Sigue reintentando: detén el asistente y vuelve a iniciarlo si no se recupera.',
    willReconnect: 'La transcripción se reconecta; la frase en curso puede quedar cortada.',
  },

  languageSearch: {
    placeholder: 'Buscar idiomas…',
    empty: 'Ningún idioma coincide.',
  },

  suggestionMode: {
    hintOnlyBadge: 'Solo pistas',
    fullSentencesBadge: 'Frases completas',
    hintOnlyMode: 'Modo solo pistas',
    fullSentenceMode: 'Modo frases completas',
    hintOnlySummary: 'Titular + palabras clave',
    fullSentenceSummary: 'Respuestas escritas por completo',
    ariaHintOnly: 'Modo de sugerencias: solo pistas. Cambiar a frases completas',
    ariaFullSentence: 'Modo de sugerencias: frases completas. Cambiar a solo pistas',
  },

  toolsGroup: {
    enterStealth: 'Entrar en modo sigiloso',
    stealthMode: 'Modo sigiloso',
    stealthUnavailable:
      'Disponible cuando la entrevista en directo esté en marcha: todavía no hay nada que ocultar.',
    stealthAvailable:
      'Convierte la ventana en una capa que deja pasar los clics, sin botón en la barra de tareas. El mismo atajo la vuelve a mostrar.',
    captureScreenshot: 'Hacer captura de pantalla',
    captureScreenshotTooltip: 'Capturar pantalla',
    captureFailed: 'No se pudo hacer la captura de pantalla',
    clearCaptures: 'Borrar las capturas de pantalla',
    clearCapturesTooltip: 'Borrar capturas',
    clearCapturesFailed: 'No se pudieron borrar las capturas',
    generateSuggestion: 'Generar sugerencia a petición',
    generateSuggestionTooltip: 'Pedir una sugerencia',
    generateSuggestionFailed: 'No se pudo generar la sugerencia',
  },

  statusPanel: {
    showHotkeys: 'Ver atajos',
    showHotkeysLabel: 'Ver los atajos de teclado',
  },

  runningIndicator: {
    idle: 'Inactivo',
    starting: 'Iniciando',
    running: 'Activo',
    stopping: 'Deteniendo',
  },

  zoomControl: {
    reset: 'Restablecer zoom',
    zoomIn: 'Ampliar',
    zoomOut: 'Reducir',
  },

  creditsDisplay: {
    freePlan: 'Gratis',
    /** The model tier, shown instead of the backend's exact model name. */
    freeModel: 'Modelo Lite',
    sotaModel: 'Modelo Max',
    planNames: {
      monthly: 'Mensual',
      quarterly: 'Trimestral',
      yearly: 'Anual',
      other: 'Suscrito',
    },
    date: (ms: number) => new Date(ms).toLocaleDateString('es-ES'),
    dateTime: (ms: number) =>
      `${new Date(ms).toLocaleDateString('es-ES')}, ${new Date(ms).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}`,
    unlimitedUntil: (date: string) => `Ilimitado hasta el ${date}`,
    endsIn: (days: number) => `Termina en ${days} ${n(days, 'día', 'días')}`,
    freeLeft: (availableTime: string) => `${availableTime} gratis`,
    duration: (hours: number, minutes: number) => {
      const parts: string[] = [];
      if (hours) parts.push(`${hours} ${n(hours, 'hora', 'horas')}`);
      if (minutes) parts.push(`${minutes} min`);
      return parts.join(' ') || '0 min';
    },
    lessThanAMinute: 'Menos de 1 min',
    noFreeTimeLeft: 'Sin tiempo gratis',
  },

  panels: {
    autoScroll: 'Desplazamiento automático',
    enableAutoScroll: 'Activar el desplazamiento automático',
    scrollToBottom: 'Ir al final',
    goToNewest: 'Ir a la sugerencia más reciente',

    interviewer: 'Entrevistador',
    suggestedAnswer: 'Respuesta sugerida',

    liveSuggestions: 'Sugerencias en directo',
    hintAfterQuestion: 'La sugerencia aparece después de la pregunta.',
    noSuggestions: 'Aún no hay sugerencias',
    idleNoGeneration: 'Inactivo: todavía no se ha generado nada',

    triggeredSuggestions: 'Sugerencias a petición',
    noTriggeredSuggestions: 'Aún no hay sugerencias a petición',
    suggestionCanceled: 'Sugerencia cancelada',
    sendingCapture: 'Enviando captura…',
    captureReady: (combo: string) => `Pulsa ${combo} para obtener una respuesta`,
    askAgain: (combo: string) => `Pulsa ${combo} para volver a preguntar`,

    mockInterview: 'Entrevista de práctica',
    questionProgress: (current: number, total: number) => `Pregunta ${current} de ${total}`,
    preparingFirstQuestion: 'Preparando tu primera pregunta…',
    you: 'Tú',
    followUp: 'Repregunta',
    skipped: 'Omitida',
    noAnswer: 'Sin respuesta',
  },

  saveHistory: {
    saveAsWord: 'Guardar como Word',
    saveAsMarkdown: 'Guardar como Markdown',
    formatHintLive: 'Word para compartir o imprimir, Markdown para conservar como texto plano.',
    formatHintMock: 'Word para compartir o imprimir, Markdown para guardar junto a tus notas.',
    exportFailed: 'No se pudo exportar la entrevista',

    live: {
      start: {
        title: '¿Guardar esta entrevista antes de empezar otra?',
        body: 'Se perderán la transcripción y las sugerencias.',
        discard: 'Empezar sin guardar',
      },
      close: {
        title: '¿Guardar esta entrevista antes de cerrar?',
        body: 'Se perderán la transcripción y las sugerencias.',
        discard: 'Cerrar sin guardar',
      },
      update: {
        title: '¿Guardar esta entrevista antes de instalar la actualización?',
        body: 'La aplicación se reinicia y se perderán la transcripción y las sugerencias.',
        discard: 'Instalar sin guardar',
      },
      signout: {
        title: '¿Guardar esta entrevista antes de cerrar sesión?',
        body: 'Se perderán la transcripción y las sugerencias.',
        discard: 'Cerrar sesión sin guardar',
      },
      'web-account': {
        title: '¿Guardar esta entrevista antes de abrir tu cuenta?',
        body: 'Si cambias tu contraseña en el sitio web, se cerrará la sesión de esta aplicación y se perderán la transcripción y las sugerencias.',
        discard: 'Abrir sin guardar',
      },
      stop: {
        title: '¿Guardar esta entrevista?',
        body: 'La entrevista ha terminado. Su transcripción y sus sugerencias aún no están guardadas en ninguna parte.',
        discard: 'Descartar e ir al inicio',
      },
      'mock-done': {
        title: '¿Guardar tu informe antes de terminar?',
        body: 'Se perderán tu puntuación, los comentarios y tus respuestas.',
        discard: 'Terminar sin guardar',
      },
      'mock-again': {
        title: '¿Guardar este informe antes de la siguiente ronda?',
        body: 'Esta puntuación, los comentarios y tus respuestas se sustituirán.',
        discard: 'Practicar de nuevo sin guardar',
      },
    },

    mock: {
      start: {
        title: '¿Guardar primero el informe de la entrevista de práctica?',
        body: 'Se perderán este informe y tus respuestas.',
        discard: 'Empezar sin guardar',
      },
      close: {
        title: '¿Guardar el informe de la entrevista de práctica antes de cerrar?',
        body: 'Se perderán este informe y tus respuestas.',
        discard: 'Cerrar sin guardar',
      },
      update: {
        title:
          '¿Guardar el informe de la entrevista de práctica antes de instalar la actualización?',
        body: 'La aplicación se reinicia y se perderán este informe y tus respuestas.',
        discard: 'Instalar sin guardar',
      },
      signout: {
        title: '¿Guardar el informe de la entrevista de práctica antes de cerrar sesión?',
        body: 'Se perderán este informe y tus respuestas.',
        discard: 'Cerrar sesión sin guardar',
      },
      'web-account': {
        title: '¿Guardar el informe de la entrevista de práctica antes de abrir tu cuenta?',
        body: 'Si cambias tu contraseña en el sitio web, se cerrará la sesión de esta aplicación y se perderán este informe y tus respuestas.',
        discard: 'Abrir sin guardar',
      },
      stop: {
        title: '¿Guardar el informe de la entrevista de práctica?',
        body: 'La entrevista ha terminado. Este informe aún no está guardado en ninguna parte.',
        discard: 'Descartar e ir al inicio',
      },
    },
  },

  screenCapture: {
    hide: 'Ocultar ventana',
    capturableLabel: 'Visible en capturas',
    capturableHint:
      'Al compartir pantalla o grabar se ve esta ventana. Activa «Ocultar la ventana en capturas de pantalla» en Configuración para ocultarla.',
    limitedLabel: 'Protección limitada',
    limitedHint:
      'Oculta en la mayoría de las capturas, pero en macOS las grabadoras más recientes y algunas aplicaciones de reuniones aún pueden verla.',
    protectedLabel: 'Invisible en capturas',
    protectedHint: 'Al compartir pantalla o grabar no se ve esta ventana.',
    capturableTitle: 'Al compartir pantalla se ve esta ventana',
    capturableDescription:
      'Quien vea lo que compartes o grabas ve la aplicación, también en modo sigiloso.',
    limitedTitle: 'En macOS la ocultación es limitada',
    limitedDescription:
      'En macOS, las grabadoras recientes y algunas aplicaciones de reuniones aún pueden ver la ventana.',
    hideIcon: 'Ocultar icono',
    taskbarVisibleTitle: 'Tu barra de tareas muestra el icono de la aplicación',
    dockVisibleTitle: 'Tu Dock muestra el icono de la aplicación',
    iconVisibleDescription:
      'Se ve al compartir la pantalla completa. Al ocultarlo, la ventana se mantiene siempre encima.',
    taskbarHiddenTitle: 'Icono de la barra de tareas oculto',
    dockHiddenTitle: 'Icono del Dock oculto',
    iconHiddenDescription: 'Oculto durante la entrevista; la ventana se mantiene siempre encima.',
    iconVisibleHint: 'Se ve al compartir la pantalla completa. El modo sigiloso lo oculta.',
  },

  contextReminder: {
    title: 'No has añadido contexto de la entrevista',
    description:
      'Las sugerencias se basarán solo en tu perfil, sin conocer el puesto al que aspiras.',
    descriptionNoProfile: 'Las sugerencias serán generales, sin tu CV ni el puesto al que aspiras.',
    noProfile:
      'No hay CV en tu cuenta, así que las respuestas serán generales y no inventarán nada sobre ti. Añádelo para obtener respuestas sobre tu propia experiencia.',
    hint: 'Añade la descripción del puesto, notas de rondas anteriores, una carta de presentación o cualquier otro dato de esta entrevista para recibir respuestas adaptadas.',
    edit: 'Añadir contexto',
    proceed: 'Empezar igualmente',
    setTitle: '¿Tu contexto está actualizado?',
    setDescription:
      'Las sugerencias y las preguntas de práctica se adaptan al contexto guardado en tu cuenta. Si aún describe una entrevista anterior, apuntarán al puesto equivocado.',
    review: 'Revisar contexto',
    confirm: 'Está actualizado',
    notSet: 'Sin definir',
  },

  permissionGate: {
    title: 'Permisos necesarios',
    microphone: 'Micrófono',
    micChecking: 'Comprobando…',
    micGranted: 'Acceso concedido',
    micBlocked: 'Actívalo en Ajustes del Sistema y pulsa «Comprobar de nuevo»',
    micRequired: 'Necesario para captar tu voz',
    grantAccess: 'Conceder acceso',
    openSettings: 'Abrir Ajustes',
    screenRecording: 'Grabación de pantalla',
    screenChecking: 'Comprobando…',
    screenNeedsRelaunch: 'Concedido: reinicia la aplicación antes de empezar para que surta efecto',
    screenGranted: 'Acceso concedido',
    screenNotDetermined: 'Se pedirá cuando empiece la grabación',
    screenBlocked: 'Actívalo en Ajustes del Sistema y reinicia la aplicación para que surta efecto',
    systemAudio: 'Audio del sistema',
    systemAudioRequired: 'Necesario para oír al entrevistador. Reproduce un tono breve y suave.',
    systemAudioChecking: 'Escuchando el tono… Si macOS lo pide, permite el acceso.',
    systemAudioNotHeard:
      'No se ha oído el tono. Actívalo en Ajustes del Sistema y pulsa «Comprobar de nuevo». Puedes empezar igualmente, pero quizá no se oiga al entrevistador.',
    restartApp: 'Reiniciar aplicación',
    checking: 'Comprobando…',
    checkAgain: 'Comprobar de nuevo',
    start: 'Empezar',
  },

  exportToast: {
    exported: (format: string) => `Entrevista exportada como ${format}`,
    markdown: 'Markdown',
    word: 'Word',
    openFileLabel: 'Abrir el archivo exportado',
    openFile: 'Abrir archivo',
    showInFolderLabel: 'Mostrar el archivo exportado en su carpeta',
    showInFolder: 'Mostrar en la carpeta',
    dismiss: 'Cerrar',
  },

  notices: {
    connecting: 'Conectando con el servidor…',
    starting: 'Iniciando…',
    stopping: 'Deteniendo…',
    dismiss: 'Cerrar',
  },

  updateNotification: {
    available: (version: string) => `Actualización obligatoria: v${version}`,
    availableDescription:
      'Esta actualización es obligatoria. Se descarga en segundo plano y, hasta que se instale, puede que algunas funciones fallen.',
    downloading: (percent: string) => `Descargando actualización… ${percent}%`,
    downloadProgress: (transferredMb: string, totalMb: string) =>
      `${transferredMb} MB / ${totalMb} MB`,
    downloaded: (version: string) => `Actualización obligatoria lista: v${version}`,
    downloadedDescriptionMac:
      'Instálala ahora: abre el instalador y arrastra la aplicación a Aplicaciones. Hasta entonces, puede que algunas funciones fallen.',
    downloadedDescription:
      'Reinicia ahora para instalarla. Hasta entonces, puede que algunas funciones fallen.',
    openInstaller: 'Abrir instalador',
    restartNow: 'Reiniciar ahora',
  },

  mock: {
    setup: {
      title: 'Entrevista de práctica',
      description:
        'La IA pregunta y tú respondes en voz alta. No se guarda nada salvo que lo exportes.',
      start: 'Iniciar entrevista de práctica',
      starting: 'Iniciando…',
      seniority: 'Nivel',
      seniorityOptions: {
        junior: 'Junior',
        mid: 'Intermedio',
        senior: 'Senior',
        staff: 'Staff+',
      },
      questions: 'Preguntas',
      questionOption: (count: number, minutes: number) =>
        `${count} ${n(count, 'pregunta', 'preguntas')}, ~${minutes} min`,
      difficulty: 'Dificultad',
      difficultyOptions: {
        easy: {
          label: 'Calentamiento',
          description: 'Preguntas sencillas, cada una con una sola cosa clara que responder.',
        },
        standard: {
          label: 'Estándar',
          description: 'Lo que de verdad preguntaría un entrevistador típico.',
        },
        hard: {
          label: 'Difícil',
          description: 'Preguntas incisivas sobre pros y contras, y casos límite.',
        },
      },
      languageDescription:
        'El idioma en el que pregunta el entrevistador, el que se transcribe y en el que recibes los comentarios.',
      estimate: (minutes: number) =>
        `Suele durar ${n(minutes, 'alrededor de', 'unos')} ${minutes} ${n(minutes, 'minuto', 'minutos')}.`,
      unlimited: 'Ilimitado con tu suscripción.',
      covers: (minutes: number) =>
        `Tu tiempo gratis cubre ${n(minutes, 'alrededor de', 'unos')} ${minutes} ${n(minutes, 'minuto', 'minutos')}.`,
      endsEarly:
        'La sesión termina cuando se acaba tu tiempo gratis, y aun así recibes tu informe.',
    },

    session: {
      heading: 'Sesión de entrevista de práctica',
      starting: 'Iniciando…',
      generating: 'Pensando la siguiente pregunta…',
      evaluating: 'Pensando…',
      scoring: 'Puntuando la entrevista…',
      stopping: 'Terminando la entrevista…',
      speaking: 'Habla el entrevistador. Tu micrófono está apagado mientras suena la pregunta.',
      readThenReady:
        'Lee la pregunta. Tu respuesta se graba desde el momento en que pulses «Empezar a responder».',
      listening: 'Escuchando…',
      ready: 'Empezar a responder',
      doneAnswering: 'He terminado',
      doneAnsweringTooltip: 'Envía tu respuesta y pasa a la siguiente',
      toggleHints: 'Activar o desactivar las sugerencias en directo',
      hintsOn: 'Sugerencias en directo: activadas',
      hintsOff: 'Sugerencias en directo: desactivadas',
      hintsOnHint: 'Muestra lo que respondería el asistente en directo',
      hintsOffHint: 'Practica sin sugerencias',
      endInterview: 'Terminar entrevista',
      howTo: (done: string) =>
        `Responde en voz alta, como en una entrevista real. Pulsa «${done}» cuando termines. Una pausa larga también envía tu respuesta.`,
      pausing: 'Sigue hablando o tu respuesta se enviará en',
      nothingHeard: 'No se oye nada: revisa tu micrófono. Se omitirá en',
      notHearing: 'Conexión perdida: reconectando. Puede que no se oiga lo que digas ahora.',
      microphoneLost: 'Tu micrófono ha dejado de funcionar. Comprueba que esté conectado.',
      endTitle: '¿Terminar la entrevista?',
      endScored:
        'Se puntuarán ahora las respuestas que has dado. No podrás volver a las preguntas restantes.',
      endEmpty: 'Aún no has respondido nada, así que no habrá informe.',
      endWhileScoring:
        'Tu informe aún se está escribiendo. Si terminas ahora, conservas tus respuestas pero sin puntuación.',
      keepGoing: 'Seguir',
      startFailed: 'No se pudo iniciar la entrevista de práctica',
      startingPage: 'Iniciando la entrevista de práctica…',
    },

    report: {
      heading: 'Informe de la entrevista de práctica',
      verdictExcellent: 'Excelente',
      verdictStrong: 'Sólida',
      verdictDeveloping: 'En desarrollo',
      verdictNeedsWork: 'Necesita mejorar',
      scoreFailed: (reason: string) =>
        `No se pudo obtener la puntuación global (${reason}). Tus respuestas siguen abajo y se pueden exportar.`,
      scoreAgain: 'Volver a puntuar',
      scoring: 'Puntuando…',
      overallScore: 'Puntuación global',
      strengths: 'Fortalezas',
      gaps: 'Áreas de mejora',
      nothingNoted: 'Nada concreto que destacar.',
      perQuestion: 'Desglose por pregunta',
      yourAnswer: 'Tu respuesta',
      noAnswerRecorded: '(no se registró ninguna respuesta)',
      score: 'Puntuación',
      strongerAnswer: 'Respuesta más sólida',
      saveAsWord: 'Guardar como Word',
      saveAsMarkdown: 'Guardar como Markdown',
      exportFailed: 'No se pudo exportar el informe',
      practiseAgain: 'Practicar de nuevo',
      done: 'Listo',
    },
  },

  mainRoute: {
    redirectingToLogin: 'Redirigiendo al inicio de sesión…',
    authenticating: 'Autenticando…',
    awaitingFirstQuestion: {
      title: 'Esperando la primera pregunta…',
      starting: 'Iniciando tu entrevista…',
      description:
        'Las sugerencias aparecen aquí en cuanto el entrevistador pregunta algo. Atajos útiles durante la entrevista:',
      interviewerUnheard:
        'Te oímos a ti, pero todavía no al entrevistador. Comprueba que la llamada se oye en este equipo.',
    },
  },

  documentation: {
    intro: (appName: string) =>
      `${appName} es un asistente con IA que mejora tus entrevistas con sugerencias en tiempo real y recomendaciones de código a partir de la pantalla.`,
    docsLead: 'Para la documentación completa, visita ',
    docsLinkText: (domain: string) => `${domain}/docs`,
    docsTrailing: '. Pulsa Cmd/Ctrl+K en cualquier parte de la aplicación para buscar una acción.',

    lostWindow: {
      title: '¿Has perdido la ventana?',
      body: (appName: string) =>
        `En modo sigiloso ${appName} sale de la barra de tareas y del Dock de macOS para no verse al compartir pantalla, lo que también significa que una ventana minimizada no tiene botón en el que hacer clic. Abre ${appName} de nuevo: no se inicia una segunda copia, sino que vuelve a aparecer esta ventana. Fuera del modo sigiloso tienes el botón de la barra de tareas y el icono del Dock de siempre, salvo que hayas activado «Ocultar el icono de la barra de tareas durante las entrevistas en directo».`,
    },

    language: {
      title: 'Entrevistas en otro idioma',
      oneSetting:
        'Un único ajuste cubre toda la sesión: qué modelo de voz transcribe la llamada, en qué idioma se escriben las sugerencias y el idioma del informe exportado. Cámbialo con el botón de idioma de la barra de control, en la página de configuración o en la ventana de inicio de la entrevista de práctica: todos cambian lo mismo.',
      supported: (count: number) =>
        `Hay ${count} ${n(count, 'idioma disponible', 'idiomas disponibles')}:`,
      midInterview:
        'Puedes cambiarlo durante la entrevista. Las sugerencias cambian de inmediato, desde la siguiente respuesta. El reconocimiento de voz tarda un poco más: se reconecta, así que la frase que se esté diciendo en ese momento puede quedar cortada en la transcripción.',
      textOnly:
        'En una entrevista de práctica, un idioma marcado como «solo texto» en la ventana de inicio no tiene voz disponible: el entrevistador escribe sus preguntas en lugar de decirlas. Tú sigues respondiendo en voz alta y la puntuación no cambia.',
      appLanguageTitle: 'La aplicación tiene su propio idioma',
      appLanguageBody:
        'El idioma de arriba es el de la entrevista. El idioma en que está escrita la aplicación (sus botones, títulos y mensajes) es un ajuste aparte en la página de configuración, y también es lo primero que pregunta la configuración inicial. Ninguno se deduce del otro: alguien que habla ruso y hace la entrevista en inglés quiere la transcripción en inglés y la aplicación en ruso.',
    },

    microphone: {
      title: 'Cambiar de micrófono durante la entrevista',
      body: 'El botón del micrófono de la barra de control sigue disponible durante la entrevista. Si tus auriculares se quedan sin batería, se desconectan o no eran el dispositivo correcto, elige otro allí en lugar de detener el asistente: detenerlo borra también la transcripción y las sugerencias.',
      immediate:
        'El cambio se aplica al instante y la transcripción sigue funcionando, así que no se corta nada. Si el dispositivo elegido no se puede abrir (desconectado o en uso por otra aplicación), la entrevista sigue con el anterior y la aplicación te lo indica.',
    },

    suggestionStyle: {
      title: 'Sugerencias con solo pistas o con frases completas',
      body: 'Solo pistas es el modo predeterminado: cada sugerencia llega como un titular de una línea con palabras clave, para captarla de un vistazo y seguir hablando. Frases completas escribe la respuesta tal como se diría: hay más que leer y menos que improvisar.',
      switching: (combo: string) =>
        `Alterna entre los dos en la barra de control, en la página de configuración o con ${combo}, que también funciona en modo sigiloso. Las sugerencias que ya están en pantalla conservan su estilo; solo cambia la siguiente.`,
    },

    settings: {
      title: 'Dónde están tus ajustes',
      accountLabel: 'Cuenta',
      accountBody:
        ' guarda quién eres: el nombre que usas, el perfil o CV del que salen tus sugerencias y el contexto del puesto al que te presentas. Tu contraseña, tu plan y tus pagos están en tu cuenta del sitio web, que se abre desde aquí.',
      configurationLabel: 'Configuración',
      configurationBody:
        ' guarda cómo funciona la entrevista: el idioma de la aplicación, tu micrófono (con prueba), el idioma de la entrevista y el estilo de las sugerencias. No hay que guardar nada; cada cambio se aplica al momento.',
      both: 'Ambas están en la barra de navegación de la izquierda y en la paleta de Cmd/Ctrl+K. En una instalación nueva, el primer inicio te guía por todo ello una vez.',
    },

    hotkeys: 'Atajos',
  },

  payment: {
    title: 'Suscripción',
    historyLink: 'Historial de pagos',

    buy: {
      extend: 'Ampliar',
      opening: 'Abriendo…',
      checkoutOnWeb: 'El pago se abre en tu navegador, donde confirmas tu cuenta para continuar.',
      openFailed: 'No se pudo abrir el navegador.',
      features: {
        unlimited: 'Entrevistas en directo y de práctica ilimitadas',
        model: 'Nuestro modelo de IA más capaz',
        noRenewal: 'Prepago, sin renovación automática',
      },
      currentPlan: 'Tu plan',
      subscribedUntil: (plan: string, date: string) => `${plan}, hasta el ${date}`,
      daysLeft: (days: number) => `${n(days, 'Queda', 'Quedan')} ${days} ${n(days, 'día', 'días')}`,
      freePlan: 'Plan gratuito',
      freeLeft: (duration: string) =>
        `Tiempo de entrevista restante con el modelo Lite: ${String(duration).charAt(0).toLowerCase()}${String(duration).slice(1)}.`,
      freeUsedUp: 'No te queda tiempo gratis. Suscríbete para seguir con tus entrevistas.',
      duration: (hours: number, minutes: number) => {
        const parts: string[] = [];
        if (hours) parts.push(`${hours} ${n(hours, 'hora', 'horas')}`);
        if (minutes) parts.push(`${minutes} ${n(minutes, 'minuto', 'minutos')}`);
        return parts.join(' ') || '0 minutos';
      },
      loadingPlans: 'Cargando planes…',
      mostPopular: 'El más popular',
      planDescriptions: {
        monthly: 'Entrevistas ilimitadas con el modelo Max durante un mes',
        quarterly: 'Entrevistas ilimitadas con el modelo Max durante tres meses',
        yearly: 'Entrevistas ilimitadas con el modelo Max durante un año',
      },
      perMonth: ' / mes',
      billedAs: (price: number, months: number) =>
        `$${price} en un solo pago, por ${months} ${n(months, 'mes', 'meses')}`,
      save: (percent: number) => `Ahorra un ${percent}%`,
      prepaid: 'Pago único en criptomonedas. El pase nunca se renueva automáticamente.',
      refundPrompt: '¿Necesitas un reembolso?',
      refundContact: 'Escribe a soporte',
      extends:
        'Tu suscripción está activa: un pase nuevo añade su tiempo después de la fecha de fin actual.',
      buy: 'Elegir',
    },

    errors: {
      getPlans: 'No se pudieron obtener los planes',
    },
  },

  settingsToasts: {
    saveMicrophoneFailed: 'No se pudo guardar el micrófono seleccionado',
    microphoneSwapFailed: 'Guardado, pero la entrevista sigue usando el micrófono anterior',
    microphoneSwapFailedHint:
      'Comprueba que el dispositivo está conectado y luego detén el asistente y vuelve a iniciarlo.',
    saveLanguageFailed: 'No se pudo guardar el idioma de la entrevista',
    languageHalfApplied:
      'Las sugerencias cambiaron de idioma; la transcripción sigue reconectándose',
    languageHalfAppliedHint:
      'Sigue reintentando. Detén el asistente y vuelve a iniciarlo si no se recupera.',
    saveSuggestionModeFailed: 'No se pudo guardar el modo de sugerencias',
    saveMockHintsFailed: 'No se pudo guardar el ajuste de sugerencias en directo',
    saveHideTaskbarFailed:
      'No se pudo guardar el ajuste de la barra de tareas. Inténtalo de nuevo.',
    saveAllowScreenCaptureFailed:
      'No se pudo guardar el ajuste de captura de pantalla. Inténtalo de nuevo.',
    saveLiveOpacityFailed:
      'No se pudo guardar la opacidad de la entrevista en directo. Inténtalo de nuevo.',
    saveUiLanguageFailed: 'No se pudo guardar el idioma de la aplicación',
  },

  assistant: {
    cannotReachServer:
      'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.',
    microphoneUnavailable:
      'No se pudo abrir el micrófono. Comprueba que está conectado, que la aplicación tiene permiso para usarlo y que ninguna otra lo está usando.',
    mockRunning: 'Detén la entrevista de práctica antes de iniciar una sesión en directo.',
    stoppedUncleanly: 'El asistente se detuvo, pero no todo se cerró correctamente',
    stoppedUncleanlyHint:
      'Reinicia la aplicación si siguen llegando transcripciones o sugerencias.',
    startFailed: 'No se pudo iniciar el asistente',
    stopFailed: 'No se pudo detener el asistente',
    screenCaptureTimedOut: 'La captura de pantalla tardó demasiado. Inténtalo de nuevo.',
  },

  creditGate: {
    tooLow: 'No tienes suficiente tiempo gratis para empezar',
    outOfCredits: 'Sin tiempo gratis: la sesión ha terminado',
    outOfCreditsHint: 'Suscríbete para tener entrevistas ilimitadas.',
    replaced: 'Entrevista terminada: se inició otra en esta cuenta',
    replacedHint: 'Una cuenta solo puede tener una entrevista a la vez.',
    lowBalance: (minutes: number) =>
      `Te ${n(minutes, 'queda alrededor de', 'quedan unos')} ${minutes} ${n(minutes, 'minuto', 'minutos')} de tiempo gratis`,
    lowBalanceHint: 'La sesión termina cuando se acaba tu tiempo gratis.',
    tooLowHint:
      'Una sesión necesita al menos un minuto. Suscríbete para tener entrevistas ilimitadas con el modelo Max.',
    subscribe: 'Ver planes',
  },

  subscriptionExpiry: {
    endingSoon: (days: number) => `Tu suscripción termina en ${days} ${n(days, 'día', 'días')}`,
    endingSoonHint:
      'Compra otro pase para seguir con entrevistas ilimitadas. Su tiempo se añade después de la fecha de fin actual.',
    ended: 'Tu suscripción ha terminado',
    endedHint: 'Ahora las entrevistas usan tu tiempo gratis con el modelo Lite.',
  },

  trialNotice: {
    freeTierLead:
      'Plan gratuito: 15 minutos de entrevistas, con todas las funciones, usando el modelo ',
    freeTier: 'Lite',
    freeTierTail: '.',
    sotaLead: 'Suscríbete para tener entrevistas ilimitadas con el modelo ',
    sota: 'Max',
    sotaTail: '.',
  },
};

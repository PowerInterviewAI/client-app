/**
 * Russian.
 *
 * Typed as `Translation`, so this file cannot drift from `en.ts`: a key that is missing is a
 * build error, and so is one that is spelled differently.
 *
 * Two things about the copy itself. Dashes are hyphens rather than the «—» Russian typography
 * would normally use, because this repository's writing rules forbid generating em-dashes and
 * the English source uses hyphens in the same positions. And the register matches the English:
 * direct, second-person formal, and no more words than the English string uses - Russian runs
 * roughly 15% longer than English for the same sentence, and these strings sit in a window whose
 * minimum width is 840px.
 */
import type { Translation } from './en';

/**
 * Russian has three plural forms and which one a number takes is not a property of the number
 * alone, so it cannot be expressed as a `{{count}}` placeholder: 1 балл, 2 балла, 5 баллов, and
 * 11 балл**ов** again despite ending in 1.
 *
 * Exported for the locale's own use only. Callers pass a number and get a finished string.
 */
export function plural(n: number, one: string, few: string, many: string): string {
  const mod100 = Math.abs(n) % 100;
  const mod10 = mod100 % 10;
  if (mod100 >= 11 && mod100 <= 14) return many;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}

export const ru: Translation = {
  common: {
    cancel: 'Отмена',
    close: 'Закрыть',
    back: 'Назад',
    continue: 'Далее',
    finish: 'Готово',
    retry: 'Повторить',
    view: 'Открыть',
    loading: 'Загрузка…',
    withCombo: (label: string, combo: string) => `${label} (${combo})`,
  },

  uiLanguageField: {
    label: 'Язык приложения',
    description: 'Кнопки, меню и сообщения. Не зависит от языка собеседования.',
  },

  onboarding: {
    firstRunEyebrow: (appName: string) => `Настройка ${appName}`,
    guideEyebrow: 'Мастер настройки',
    progress: (current: number, total: number, label: string) =>
      `Шаг ${current} из ${total} · ${label}`,

    steps: {
      uiLanguage: {
        label: 'Язык приложения',
        title: 'На каком языке показывать приложение?',
        description: 'Выберите тот, на котором вам удобнее читать. Дальше настройка пойдёт на нём.',
      },
      profile: {
        label: 'Профиль',
        title: 'Расскажите о себе',
        description:
          'Подсказки строятся на вашем опыте. Необязательно: без него ответы будут общими.',
      },
      context: {
        label: 'О вакансии',
        title: 'На какую позицию вы проходите собеседование?',
        description: 'Необязательно. Вставьте описание вакансии, чтобы ответы учитывали роль.',
      },
      language: {
        label: 'Язык',
        title: 'Выберите язык собеседования',
      },
      microphone: {
        label: 'Микрофон',
        title: 'Выберите микрофон',
        description: 'Выберите микрофон, в который будете говорить, и проверьте его.',
      },
      mode: {
        label: 'Подсказки',
        title: 'Какими должны быть подсказки?',
      },
      mockHints: {
        label: 'Пробное собеседование',
        title: 'Показывать живые подсказки в пробном собеседовании?',
      },
      zoom: {
        label: 'Размер',
        title: 'Так читать удобно?',
      },
    },

    blocked: {
      accountUnreachable:
        'Не удалось загрузить учётную запись, поэтому введённое здесь пока нельзя сохранить.',
    },

    loadingAccount: 'Загружаем вашу учётную запись…',
    accountUnreachable:
      'Не удалось загрузить учётную запись. Введённое здесь нельзя сохранить, пока связь не восстановится.',

    skip: 'Пропустить',
    skipTooltip: 'Вернуться к настройке можно позже в разделе «Настройки»',

    allSet: 'Всё готово',
    profileNotSavedOnSkip:
      'Настройка пропущена, но профиль не сохранён. Попробуйте ещё раз в разделе «Учётная запись».',
    completionNotRecorded:
      'Настройка пропущена, но отметить это не удалось. Возможно, её предложат снова.',
    saveProfileFailed: 'Не удалось сохранить профиль',
    finishFailed: 'Не удалось сохранить настройки. Проверьте подключение и попробуйте снова.',
  },

  configuration: {
    title: 'Настройки',
    sections: {
      general: 'Общие',
      interview: 'Собеседование',
      display: 'Отображение',
      window: 'Окно и приватность',
      help: 'Справка',
    },
    setupGuide: {
      title: 'Мастер настройки',
      description: 'Пошагово настройте всё на этой странице, а также профиль.',
      action: 'Пройти настройку',
    },
    logs: {
      title: 'Журнал',
      description:
        'Файл журнала приложения для обращения в поддержку. В нём записано, что происходило, но никогда - что говорилось.',
      action: 'Открыть папку',
      failed: 'Не удалось открыть папку журнала.',
    },
    hotkeys: {
      title: 'Горячие клавиши',
      description: 'Всё, чем можно управлять, не прикасаясь к приложению во время собеседования.',
    },
  },

  auth: {
    fields: {
      email: 'Эл. почта',
      password: 'Пароль',
      username: 'Имя пользователя',
      confirmPassword: 'Подтвердите пароль',
      newPassword: 'Новый пароль',
      confirmNewPassword: 'Подтвердите новый пароль',
      verificationCode: 'Код подтверждения',
      resetCode: 'Код сброса',
    },

    signIn: {
      title: 'Вход',
      description: (appName: string) => `Войдите, чтобы пользоваться ${appName}`,
      submit: 'Войти',
      submitting: 'Входим…',
      rememberMe: 'Запомнить меня',
      noAccount: 'Нет учётной записи? Создайте её',
      forgotPassword: 'Забыли пароль?',
    },

    signup: {
      title: 'Создание учётной записи',
      description: (appName: string) => `Создайте учётную запись ${appName}`,
      sendCode: 'Отправить код',
      sending: 'Отправляем…',
      haveAccount: 'Уже есть учётная запись? Войдите',
      codeNotice: (email: string) =>
        `Если у адреса ${email} ещё нет учётной записи, мы отправили на него код подтверждения - вставьте код ниже. Если учётная запись уже есть, мы отправили письмо о том, как войти. Письма нет через минуту? Проверьте папку «Спам».`,
      verify: 'Подтвердить',
      verifying: 'Проверяем…',
      changeEmail: 'Изменить адрес',
      resendCode: 'Отправить код ещё раз',
      requestResent: 'Запрос отправлен повторно.',
      resendFailed: 'Не удалось отправить повторно.',
      create: 'Создать учётную запись',
      creating: 'Создаём…',
      sendCodeFailed: 'Не удалось отправить код подтверждения. Попробуйте ещё раз.',
      invalidCode: 'Код подтверждения неверен или истёк.',
      succeeded: 'Учётная запись создана. Теперь войдите.',
      failed: 'Не удалось создать учётную запись. Попробуйте ещё раз.',
    },

    reset: {
      title: 'Сброс пароля',
      description: (appName: string) => `Задайте новый пароль для учётной записи ${appName}`,
      sendResetCode: 'Отправить код сброса',
      sending: 'Отправляем…',
      backToSignIn: 'Вернуться к входу',
      codeNotice: (email: string) =>
        `Если для адреса ${email} есть учётная запись, мы отправили на него код сброса - вставьте код ниже. Код действует один раз, а срок его действия указан в письме. Письма нет через минуту? Проверьте папку «Спам».`,
      verify: 'Подтвердить',
      verifying: 'Проверяем…',
      changeEmail: 'Изменить адрес',
      resendCode: 'Отправить код ещё раз',
      codeResent: 'Код сброса отправлен повторно.',
      resendFailed: 'Не удалось повторно отправить код сброса.',
      signsYouOut: 'После смены пароля вы выйдете из приложения на всех устройствах.',
      setNewPassword: 'Задать новый пароль',
      saving: 'Сохраняем…',
      done: 'Пароль изменён',
      startOver: 'Начать заново',
      sendFailed: 'Не удалось отправить код сброса. Попробуйте ещё раз.',
      verifyFailed: 'Не удалось проверить код сброса.',
      succeeded: 'Пароль изменён. Войдите с новым паролем.',
      failed: 'Не удалось изменить пароль. Возможно, код истёк - запросите новый.',
    },

    passwordsDoNotMatch: 'Пароли не совпадают',
    nameRequired: 'Введите имя.',

    passwordHint: 'Не менее 8 символов.',

    passwordTooLong: 'Пароль слишком длинный. Сократите его.',

    invalidEmail: 'Введите корректный адрес электронной почты.',

    errors: {
      sendCodeFailed: 'Не удалось отправить код подтверждения',
      invalidCode: 'Код подтверждения неверен или истёк',
      loginFailed: 'Не удалось войти',
      signupFailed: 'Не удалось создать учётную запись',
      logoutFailed: 'Не удалось выйти',
      sendResetCodeFailed: 'Не удалось отправить код сброса пароля',
      invalidResetCode: 'Код сброса неверен или истёк',
      resetFailed: 'Не удалось изменить пароль',
    },
  },

  home: {
    welcome: (firstName: string) => `С возвращением, ${firstName}`,
    welcomeAnonymous: 'С возвращением',
    subtitle:
      'Потренируйтесь с ИИ-интервьюером или получите подсказки прямо во время настоящего звонка.',

    mock: {
      title: 'Начать пробное собеседование',
      ready: 'ИИ задаёт вопросы, вы отвечаете вслух, а в конце получаете отчёт с оценкой.',
      unsupported: 'Пока недоступно на этом сервере. Обновите приложение или попробуйте позже.',
      liveRunning:
        'Сначала остановите живого ассистента - они не могут одновременно работать с микрофоном.',
      unaffordable:
        'Недостаточно бесплатного времени. Оформите подписку, чтобы продолжить практику.',
    },

    live: {
      title: 'Запустить живого ассистента',
      resumeTitle: 'Вернуться к собеседованию',
      ready: 'Расшифровывает настоящее собеседование и подсказывает ответы по ходу разговора.',
      running: 'Ассистент уже работает.',
      mockRunning:
        'Сначала завершите пробное собеседование - они не могут одновременно работать с микрофоном.',
      unaffordable:
        'Недостаточно бесплатного времени. Оформите подписку, чтобы продолжить собеседования.',
    },

    planLabel: 'Тариф',
    planUnavailable: 'Нет данных',
    subscribe: 'Подписка',

    signOutFailed: 'Не удалось выйти',
  },

  account: {
    title: 'Учётная запись',
    signedInAs: 'Вы вошли как',
    web: {
      title: 'Пароль и оплата',
      body: 'Сменить пароль и посмотреть платежи можно в учётной записи на сайте. Она откроется в браузере, где нужно подтвердить вход.',
      changePassword: 'Сменить пароль',
      manage: 'Открыть учётную запись',
    },
    loadFailed:
      'Не удалось загрузить сохранённые данные. Восстановите соединение, прежде чем вносить изменения.',
    save: 'Сохранить',
    saving: 'Сохраняем…',
    saved: 'Данные учётной записи сохранены',
    saveFailed: 'Не удалось сохранить данные учётной записи',
  },

  profileFields: {
    fullName: 'Полное имя',
    fullNamePlaceholder: 'Как к вам обращаться на собеседовании',
    fullNameFallback: (name: string) =>
      `Необязательно - оставьте пустым, чтобы использовать имя ${name}`,
    profile: 'Профиль',
    profileKinds: 'резюме, профиль LinkedIn и т. п.',
    profilePlaceholder:
      'Вставьте резюме, профиль LinkedIn или короткую биографию. На этом строятся подсказки: чем подробнее, тем больше ответы похожи на ваши собственные.',
    context: 'Контекст',
    contextKinds: 'описание вакансии, история переписки, сопроводительное письмо и т. п.',
    contextPlaceholder:
      'Вставьте описание вакансии, требования к роли или что-то ещё о собеседовании, к которому вы готовитесь.',
    limitReached: (max: number) =>
      `Достигнут лимит символов (${max.toLocaleString('ru-RU')}). Лишний текст не добавлен.`,
    // Three plural forms, which is the whole reason these strings are functions and not
    // templates with a `{{count}}` in them: 1 символ, 2 символа, 5 символов, 11 символов.
    //
    // The verb agrees with the numeral too: "Остался 1 символ", "Осталось 2 символа", so it goes
    // through `plural` as well as the noun.
    charactersLeft: (remaining: number) =>
      `${plural(remaining, 'Остался', 'Осталось', 'Осталось')} ${remaining.toLocaleString('ru-RU')} ${plural(remaining, 'символ', 'символа', 'символов')}`,
  },

  microphoneField: {
    label: 'Микрофон',
    noDevices: 'Микрофон не найден. Подключите его, и он появится здесь.',
    selectPlaceholder: 'Выберите микрофон',
    lookingPlaceholder: 'Ищем микрофоны…',
    test: 'Проверить',
    stopTest: 'Остановить',
    openFailed:
      'Не удалось открыть этот микрофон. Проверьте, что он подключён и не занят другим приложением.',
    notConnected: (deviceName: string) =>
      `«${deviceName}» больше не подключён. Выберите другой микрофон.`,
    saySomething: 'Скажите что-нибудь - полоска должна двигаться, пока вы говорите.',
    runningHint: 'Этот микрофон занят собеседованием. Проверить его можно после остановки.',
    testHint:
      'Проверьте микрофон до собеседования - неработающий микрофон не отличить от тихой комнаты.',
  },

  micLevelMeter: {
    label: 'Уровень сигнала микрофона',
    hearing: 'Вас слышно',
    silent: 'Тишина',
  },

  startSteps: {
    stepOf: (current: number, total: number) => `Шаг ${current} из ${total}`,
  },

  micCheck: {
    title: 'Проверка микрофона',
    description: 'Прочитайте фразу вслух. Собеседование начнётся, как только мы вас услышим.',
    descriptionAnySentence:
      'Скажите вслух одну-две фразы. Собеседование начнётся, как только мы вас услышим.',
    microphone: 'Микрофон',
    systemDefault: 'По умолчанию в системе',
    readAloud: 'Прочитайте вслух',
    getReady: 'Секунду, готовимся…',
    readNow: 'Теперь прочитайте вслух',
    heardLabel: 'Услышали:',
    checkMic: 'Микрофон слышит ваш голос',
    checkLanguage: (language: string) => `Слова распознаются, язык: ${language}`,
    wordsDontMatch: (language: string) =>
      `Мы слышим слова, но не ту фразу. Язык собеседования: ${language}. Вы будете говорить на нём?`,
    passedDoubt: (language: string) =>
      `Мы вас слышим, но не узнаём фразу. Язык собеседования: ${language}. Вы будете говорить на нём?`,
    changeLanguage: 'Сменить язык',
    startInterview: 'Начать собеседование',
    change: 'Изменить',
    sayAnything: (language: string) =>
      `Язык: ${language}. Скажите что-нибудь, например коротко представьтесь.`,
    passed: 'Вас слышно',
    noSound: 'С этого микрофона не поступает звук.',
    noWords:
      'Звук есть, но слов пока нет. Говорите чуть ближе к микрофону и проверьте язык собеседования.',
    timedOut: 'Слова не распознаны. Проверьте микрофон и язык и попробуйте ещё раз.',
    failed: 'Не удалось запустить проверку микрофона.',
    unreachable:
      'Не удалось связаться с сервером. Проверьте подключение к интернету и попробуйте снова.',
    tryAgain: 'Попробовать снова',
    starting: 'Запуск…',
    skip: 'Начать без проверки',
    startAnyway: 'Всё равно начать',
    skipWarning:
      'Мы вас пока не услышали. Если микрофон выбран неверно, приложение не услышит и ваших ответов.',
    skipWarningNoWords:
      'Звук есть, но слов пока нет. Если микрофон выбран неверно, приложение не услышит и ваших ответов.',
    fix: {
      title: 'Как это исправить',
      pickOther:
        'Выберите выше другой микрофон (обычно он называется так же, как ваша гарнитура) и проследите, двигается ли полоска, когда вы говорите.',
      unmute:
        'Проверьте, не выключен ли звук на гарнитуре или микрофоне переключателем или кнопкой.',
      systemWindows:
        'В параметрах звука Windows проверьте устройство ввода и убедитесь, что его громкость не на нуле.',
      systemMac:
        'В настройках звука macOS выберите устройство ввода и проверьте, что уровень двигается, когда вы говорите.',
      systemOther:
        'В настройках звука системы проверьте устройство ввода и убедитесь, что его громкость не на нуле.',
      replug:
        'Отключите и снова подключите USB- или Bluetooth-гарнитуру, затем выберите её заново.',
      openSettings: 'Открыть настройки звука',
    },
  },

  micUnheard: {
    title: 'Мы давно вас не слышим',
    hintNoSound:
      'Микрофон не улавливает звук. Если вы отвечали, проверьте, не выключен ли он, или выберите другой.',
    hintNoWords:
      'Микрофон улавливает звук, но не слова. Если вы отвечали, говорите ближе к микрофону или выберите другой.',
    stealthHint: (combo: string) =>
      `Нажмите ${combo}, чтобы выйти из скрытого режима и сменить микрофон.`,
    change: 'Сменить микрофон',
  },

  suggestionModeField: {
    label: 'Вид подсказок',
    hintOnly: 'Краткие подсказки',
    hintOnlyDescription: 'Заголовок и ключевые слова, понятные с одного взгляда. Рекомендуется.',
    fullSentences: 'Полные фразы',
    fullSentencesDescription: 'Полный ответ, записанный так, как его можно произнести.',
    switchHint: (combo: string) =>
      `Можно переключать прямо во время собеседования: на панели управления или сочетанием ${combo}.`,
  },

  zoomField: {
    label: 'Размер интерфейса',
    smaller: 'Меньше',
    larger: 'Больше',
    reset: 'Сбросить',
    description: (combo: string) => `Меняет масштаб всего приложения. Сочетание клавиш: ${combo}.`,
  },

  hideTaskbarField: {
    label: 'Скрывать значок на панели задач во время настоящего собеседования',
    description:
      'Держит окно поверх остальных (на macOS также скрывает значок в Dock). Свернуть окно нельзя - если оно потерялось, запустите приложение снова.',
  },
  hideFromCaptureField: {
    label: 'Скрывать окно от захвата экрана',
    description:
      'Окно приложения не будет видно при демонстрации экрана и в записях. Действует и в скрытом режиме.',
  },
  liveOpacityField: {
    label: 'Непрозрачность во время собеседования',
    description: (combo: string) =>
      `Насколько окно просвечивает во время настоящего собеседования. У скрытого режима свой уровень, он переключается сочетанием ${combo}.`,
    lower: 'Прозрачнее',
    higher: 'Плотнее',
    current: (value: string) => `Непрозрачность во время собеседования: ${value}`,
  },
  mockHintsField: {
    label: 'Показывать живые подсказки в пробных собеседованиях',
    description:
      'Показывает ответ ассистента рядом с каждым пробным вопросом, чтобы сравнить со своим.',
  },

  languageField: {
    label: 'Язык собеседования',
    textOnly: 'только текст',
    reconnectFailed:
      'Подсказки переключились на новый язык, но распознавание всё ещё переподключается. Если оно не вернётся, остановите и запустите ассистента заново.',
    description: 'Что распознаётся и на каком языке приходят подсказки.',
    noVoiceNotice:
      'Интервьюер будет писать вопросы, а не произносить их. Отвечать всё равно нужно вслух, и оценка не меняется.',
  },

  hotkeys: {
    dialogTitle: 'Горячие клавиши',
    dialogDescription:
      'Всё, чем можно управлять, не прикасаясь к приложению во время собеседования.',

    groups: {
      general: 'Основное',
      window: 'Управление окном',
      panels: 'Прокрутка панелей',
      triggered: 'Подсказки по запросу',
    },

    keys: {
      StopAll: {
        title: 'Остановить всё',
        description:
          'Остановить ассистента и выйти из скрытого режима. Пробное собеседование завершится только после подтверждения.',
      },
      ToggleStealth: {
        title: 'Скрытый режим',
        description:
          'Во время настоящего собеседования окно пропускает клики насквозь и пропадает с панели задач. Те же клавиши возвращают его.',
      },
      StealthOpacity: {
        title: 'Непрозрачность в скрытом режиме',
        description: 'Переключить непрозрачность окна в скрытом режиме',
      },
      ToggleSuggestionMode: {
        title: 'Краткие подсказки / полные фразы',
        description:
          'Переключить подсказки между краткими - заголовок и ключевые слова, которые читаются одним взглядом - и полными фразами. Работает и в скрытом режиме.',
      },
      PlaceWin: {
        title: 'Разместить окно',
        description: 'Поставить окно в угол, к краю или по центру',
      },
      MoveWin: {
        title: 'Переместить окно',
        description: 'Переместить окно в выбранную сторону',
      },
      ResizeWin: {
        title: 'Изменить размер окна',
        description: 'Изменить размер окна в выбранную сторону',
      },
      ZoomInOutReset: {
        title: 'Масштаб: больше, меньше, сброс',
        description: 'Изменить или сбросить масштаб интерфейса',
      },
      ScrollLiveSuggestionPanel: {
        title: 'Прокрутка живых подсказок',
        description: 'Прокрутить панель живых подсказок вниз, вверх или в конец',
      },
      ScrollActionSuggestionPanel: {
        title: 'Прокрутка подсказок по запросу',
        description: 'Прокрутить панель подсказок по запросу вниз, вверх или в конец',
      },
      Capture: {
        title: 'Снимок экрана',
        description: 'Сделать снимок экрана для подсказок по запросу',
      },
      ClearCaptures: { title: 'Очистить снимки', description: 'Удалить сделанные снимки экрана' },
      TriggerWithoutCaptures: {
        title: 'Запросить подсказку',
        description: 'Ответить по сделанным снимкам, а если их нет - по разговору',
      },
      TriggerWithCaptures: {
        title: 'Подсказка со снимками',
        description:
          'Создать подсказку с учётом снимков экрана. Если снимков нет, сначала будет сделан снимок.',
      },
    },
  },

  inputPassword: {
    show: 'Показать пароль',
    hide: 'Скрыть пароль',
  },

  titlebar: {
    openCommandPalette: 'Открыть палитру команд',
    searchActions: 'Поиск действий',
    unavailableDuringInterview: 'Недоступно во время собеседования',
    menu: 'Меню',
    minimize: 'Свернуть',
    maximize: 'Развернуть',
    close: 'Закрыть',
  },

  titlebarMenu: {
    home: 'Главная',
    account: 'Учётная запись',
    configuration: 'Настройки',
    documentation: 'Документация',
    language: 'Язык приложения',
    lightMode: 'Светлая тема',
    darkMode: 'Тёмная тема',
    theme: 'Тема',
    systemMode: 'Как в системе',
    signOut: 'Выйти',
  },

  commandPalette: {
    title: 'Палитра команд',
    description: 'Найдите действие, страницу или настройку.',
    searchPlaceholder: 'Поиск действий…',
    empty: 'Ничего не найдено.',
    groups: {
      goTo: 'Перейти',
      session: 'Сессия',
      app: 'Приложение',
    },
    home: 'Главная',
    account: 'Учётная запись',
    configuration: 'Настройки',
    subscribe: 'Подписка',
    startMock: 'Начать пробное собеседование',
    startLive: 'Запустить живого ассистента',
    switchToFullSentence: 'Переключиться на полные фразы',
    switchToHintOnly: 'Переключиться на краткие подсказки',
    documentation: 'Документация',
    hotkeys: 'Горячие клавиши',
    switchToLight: 'Светлая тема',
    switchToDark: 'Тёмная тема',
    signOut: 'Выйти',
  },

  controlPanel: {
    stop: 'Стоп',
    stopTooltip: 'Остановить ассистента',
    stopRunningHint: 'Завершает сессию, предлагает её сохранить и возвращает на главную',
    stopIdleHint: 'Ничего не запущено - начните собеседование с главного экрана',
    stopTransientHint: 'Будет доступно, когда сессия запустится',

    checks: {
      configUnavailable:
        'Не удалось загрузить сохранённые настройки. Переподключаемся - попробуйте чуть позже.',
      deviceNotFound: (deviceName: string) => `Микрофон «${deviceName}» не найден`,
    },
    startFailed: 'Не удалось запустить ассистента',

    /** The live connection and microphone indicator on the control bar. */
    signal: {
      listening: 'Слушает',
      reconnecting: 'Переподключение…',
      micLost: 'Нет звука с микрофона - восстанавливаем…',
      systemLost: 'Нет звука звонка - восстанавливаем…',
      bothLost: 'Нет звука - восстанавливаем…',
      mic: 'Ваш микрофон',
      system: 'Интервьюер (звук звонка)',
      inputConnected: 'подключено',
      inputReconnecting: 'переподключение…',
      inputLost: 'нет звука - восстанавливаем…',
      reconnectingHint: 'Соединение распознавания прервано - переподключаемся автоматически',
      lostHint: 'Возможно, микрофон или динамики заняло другое приложение.',
      unheard: 'Вас не слышно',
      unheardHint:
        'С микрофона давно не приходит ни слова. Если вы говорили, выберите другой микрофон.',
      meterHint:
        'Полоски двигаются, когда на вход поступает звук. Если ваши стоят на месте, пока вы говорите, выберите другой микрофон.',
    },
  },

  audioGroup: {
    options: 'Настройки звука',
    optionsSwapFailed: 'Настройки звука - не удалось сменить микрофон, используется предыдущий',
    optionsDeviceNotFound: 'Настройки звука - выбранный микрофон не найден',
    optionsUnheard: 'Настройки звука - с микрофона давно не приходит ни слова',
    dialogTitle: 'Настройки звука',
    dialogDescription: 'Выберите микрофон, в который вы говорите.',
    microphone: 'Микрофон',
    selectPlaceholder: 'Выберите микрофон',
    switching: 'Меняем микрофон…',
    swapFailed: (deviceName: string) =>
      `Не удалось переключиться на «${deviceName}». Это собеседование продолжается на предыдущем микрофоне. Чтобы использовать новый, остановите и запустите ассистента.`,
    unheard: 'С этого микрофона давно не приходит ни слова. Если вы говорили, выберите другой.',
    takesEffectImmediately: 'Применяется сразу. Распознавание продолжает работать.',
  },

  languageGroup: {
    current: (languageName: string) => `Язык собеседования: ${languageName}`,
    currentHalfApplied: (languageName: string) =>
      `Язык собеседования: ${languageName} - распознавание не переключилось`,
    tooltip: (nativeName: string) => `Язык собеседования: ${nativeName}`,
    reconnecting: 'Переподключаем распознавание…',
    suggestionsOnly: 'Переключились только подсказки - распознавание ещё переподключается',
    speechAndSuggestions: 'Распознавание речи и подсказки',
    menuLabel: 'Язык собеседования',
    halfApplied:
      'Подсказки переключились, а распознавание - нет. Попытки продолжаются; если распознавание не вернётся, остановите и запустите ассистента.',
    willReconnect: 'Распознавание переподключится; текущая фраза может оборваться.',
  },

  languageSearch: {
    placeholder: 'Поиск языка…',
    empty: 'Язык не найден.',
  },

  suggestionMode: {
    // The one place the short form is kept rather than the mode's full name: this is a pill on
    // the stealth-mode status row, beside the credits readout and the connection badge.
    hintOnlyBadge: 'Кратко',
    fullSentencesBadge: 'Полные фразы',
    hintOnlyMode: 'Краткие подсказки',
    fullSentenceMode: 'Полные фразы',
    hintOnlySummary: 'Заголовок и ключевые слова',
    fullSentenceSummary: 'Ответы, записанные целиком',
    ariaHintOnly: 'Вид подсказок: кратко. Переключить на полные фразы',
    ariaFullSentence: 'Вид подсказок: полные фразы. Переключить на краткие',
  },

  toolsGroup: {
    enterStealth: 'Включить скрытый режим',
    stealthMode: 'Скрытый режим',
    stealthUnavailable: 'Будет доступно во время настоящего собеседования - пока скрывать нечего.',
    stealthAvailable:
      'Окно пропускает клики насквозь и пропадает с панели задач. Те же клавиши возвращают его.',
    captureScreenshot: 'Сделать снимок экрана',
    captureScreenshotTooltip: 'Снимок экрана',
    captureFailed: 'Не удалось сделать снимок экрана',
    clearCaptures: 'Удалить сделанные снимки экрана',
    clearCapturesTooltip: 'Очистить снимки',
    clearCapturesFailed: 'Не удалось очистить снимки',
    generateSuggestion: 'Создать подсказку по запросу',
    generateSuggestionTooltip: 'Запросить подсказку',
    generateSuggestionFailed: 'Не удалось создать подсказку',
  },

  statusPanel: {
    showHotkeys: 'Горячие клавиши',
    showHotkeysLabel: 'Показать горячие клавиши',
  },

  runningIndicator: {
    idle: 'Ожидание',
    starting: 'Запуск',
    running: 'Работает',
    stopping: 'Остановка',
  },

  zoomControl: {
    reset: 'Сбросить масштаб',
    zoomIn: 'Увеличить',
    zoomOut: 'Уменьшить',
  },

  creditsDisplay: {
    freePlan: 'Бесплатно',
    /** The model tier, shown instead of the backend's exact model name. */
    freeModel: 'Модель Lite',
    sotaModel: 'Модель Max',
    planNames: {
      monthly: 'Месячный',
      quarterly: 'Квартальный',
      yearly: 'Годовой',
      other: 'Подписка',
    },
    // The numeric form ("30.10.2026"), which needs no format options: those are English words to
    // the check that every string here is translated.
    date: (ms: number) => new Date(ms).toLocaleDateString('ru-RU'),
    dateTime: (ms: number) =>
      `${new Date(ms).toLocaleDateString('ru-RU')}, ${new Date(ms).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}`,
    unlimitedUntil: (date: string) => `Без ограничений до ${date}`,
    endsIn: (days: number) => `Закончится через ${days} ${plural(days, 'день', 'дня', 'дней')}`,
    freeLeft: (availableTime: string) => `${availableTime} бесплатно`,
    duration: (hours: number, minutes: number) => {
      const parts: string[] = [];
      if (hours) parts.push(`${hours} ${plural(hours, 'час', 'часа', 'часов')}`);
      if (minutes) parts.push(`${minutes} ${plural(minutes, 'минута', 'минуты', 'минут')}`);
      return parts.join(' ') || '0 минут';
    },
    lessThanAMinute: 'Меньше минуты',
    noFreeTimeLeft: 'Бесплатное время закончилось',
  },

  panels: {
    autoScroll: 'Автопрокрутка',
    enableAutoScroll: 'Включить автопрокрутку',
    scrollToBottom: 'Прокрутить вниз',
    goToNewest: 'К последней подсказке',

    interviewer: 'Интервьюер',
    suggestedAnswer: 'Предлагаемый ответ',

    liveSuggestions: 'Живые подсказки',
    hintAfterQuestion: 'Подсказка появится после вопроса.',
    noSuggestions: 'Подсказок пока нет',
    idleNoGeneration: 'Ожидание - подсказок ещё не было',

    triggeredSuggestions: 'Подсказки по запросу',
    noTriggeredSuggestions: 'Подсказок по запросу пока нет',
    suggestionCanceled: 'Подсказка отменена',
    sendingCapture: 'Отправка снимка…',
    captureReady: (combo: string) => `Нажмите ${combo}, чтобы получить ответ`,
    askAgain: (combo: string) => `Нажмите ${combo}, чтобы спросить ещё раз`,

    mockInterview: 'Пробное собеседование',
    questionProgress: (current: number, total: number) => `Вопрос ${current} из ${total}`,
    preparingFirstQuestion: 'Готовим первый вопрос…',
    you: 'Вы',
    followUp: 'Уточнение',
    skipped: 'Пропущено',
    noAnswer: 'Без ответа',
  },

  saveHistory: {
    saveAsWord: 'Сохранить в Word',
    saveAsMarkdown: 'Сохранить в Markdown',
    formatHintLive:
      'Word - чтобы поделиться или распечатать, Markdown - чтобы хранить как обычный текст.',
    formatHintMock:
      'Word - чтобы поделиться или распечатать, Markdown - чтобы хранить рядом с заметками.',
    exportFailed: 'Не удалось экспортировать собеседование',

    live: {
      start: {
        title: 'Сохранить это собеседование перед началом нового?',
        body: 'Расшифровка и подсказки будут потеряны.',
        discard: 'Начать без сохранения',
      },
      close: {
        title: 'Сохранить это собеседование перед закрытием?',
        body: 'Расшифровка и подсказки будут потеряны.',
        discard: 'Закрыть без сохранения',
      },
      update: {
        title: 'Сохранить это собеседование перед установкой обновления?',
        body: 'Приложение перезапустится, расшифровка и подсказки будут потеряны.',
        discard: 'Установить без сохранения',
      },
      signout: {
        title: 'Сохранить это собеседование перед выходом?',
        body: 'Расшифровка и подсказки будут потеряны.',
        discard: 'Выйти без сохранения',
      },
      'web-account': {
        title: 'Сохранить это собеседование перед открытием учётной записи?',
        body: 'Если сменить пароль на сайте, приложение выйдет из учётной записи, а расшифровка и подсказки будут потеряны.',
        discard: 'Открыть без сохранения',
      },
      stop: {
        title: 'Сохранить это собеседование?',
        body: 'Собеседование завершено. Расшифровка и подсказки пока нигде не сохранены.',
        discard: 'Удалить и выйти на главную',
      },
      'mock-done': {
        title: 'Сохранить отчёт перед завершением?',
        body: 'Оценка, разбор и ваши ответы будут потеряны.',
        discard: 'Завершить без сохранения',
      },
      'mock-again': {
        title: 'Сохранить этот отчёт перед следующей попыткой?',
        body: 'Эта оценка, разбор и ваши ответы будут заменены.',
        discard: 'Тренироваться без сохранения',
      },
    },

    mock: {
      start: {
        title: 'Сначала сохранить отчёт о пробном собеседовании?',
        body: 'Этот отчёт и ваши ответы будут потеряны.',
        discard: 'Начать без сохранения',
      },
      close: {
        title: 'Сохранить отчёт о пробном собеседовании перед закрытием?',
        body: 'Этот отчёт и ваши ответы будут потеряны.',
        discard: 'Закрыть без сохранения',
      },
      update: {
        title: 'Сохранить отчёт о пробном собеседовании перед установкой обновления?',
        body: 'Приложение перезапустится, отчёт и ваши ответы будут потеряны.',
        discard: 'Установить без сохранения',
      },
      signout: {
        title: 'Сохранить отчёт о пробном собеседовании перед выходом?',
        body: 'Этот отчёт и ваши ответы будут потеряны.',
        discard: 'Выйти без сохранения',
      },
      'web-account': {
        title: 'Сохранить отчёт о пробном собеседовании перед открытием учётной записи?',
        body: 'Если сменить пароль на сайте, приложение выйдет из учётной записи, а этот отчёт и ваши ответы будут потеряны.',
        discard: 'Открыть без сохранения',
      },
      stop: {
        title: 'Сохранить отчёт о пробном собеседовании?',
        body: 'Собеседование завершено. Этот отчёт пока нигде не сохранён.',
        discard: 'Удалить и выйти на главную',
      },
    },
  },

  screenCapture: {
    hide: 'Скрыть окно',
    capturableLabel: 'Видно в записи',
    capturableHint:
      'Это окно видно при демонстрации экрана и в записях. Включите «Скрывать окно от захвата экрана» в настройках, чтобы скрыть его.',
    limitedLabel: 'Защита ограничена',
    limitedHint:
      'Скрыто от большинства способов записи, но в macOS новые программы записи и некоторые приложения для встреч всё равно видят это окно.',
    protectedLabel: 'Не видно в записи',
    protectedHint: 'Это окно не видно при демонстрации экрана и в записях.',
    capturableTitle: 'Это окно видно при демонстрации экрана',
    capturableDescription:
      'Все, кто смотрит вашу демонстрацию или запись, видят приложение, даже в скрытом режиме.',
    limitedTitle: 'В macOS скрытие ограничено',
    limitedDescription:
      'В macOS новые программы записи и некоторые приложения для встреч всё равно видят это окно.',
    hideIcon: 'Скрыть значок',
    taskbarVisibleTitle: 'На панели задач виден значок приложения',
    dockVisibleTitle: 'В Dock виден значок приложения',
    iconVisibleDescription:
      'Его видно при демонстрации всего экрана. Если его скрыть, окно также будет поверх остальных.',
    taskbarHiddenTitle: 'Значок на панели задач скрыт',
    dockHiddenTitle: 'Значок в Dock скрыт',
    iconHiddenDescription: 'Скрыт во время собеседования; окно остаётся поверх остальных.',
    iconVisibleHint: 'Его видно при демонстрации всего экрана. Скрытый режим его убирает.',
  },

  contextReminder: {
    title: 'Контекст собеседования не задан',
    description:
      'Подсказки будут строиться только по вашему профилю, без учёта вакансии, на которую вы проходите собеседование.',
    descriptionNoProfile:
      'Подсказки будут общими: без учёта вашего резюме и вакансии, на которую вы претендуете.',
    noProfile:
      'В учётной записи нет резюме, поэтому ответы будут общими и ничего не станут выдумывать о вас. Добавьте его, чтобы ответы опирались на ваш собственный опыт.',
    hint: 'Добавьте описание вакансии, заметки с прошлых этапов, сопроводительное письмо или что-то ещё об этом собеседовании, чтобы ответы были точнее.',
    edit: 'Добавить контекст',
    proceed: 'Всё равно начать',
    setTitle: 'Контекст актуален?',
    setDescription:
      'Подсказки и вопросы пробного собеседования опираются на контекст, сохранённый в учётной записи. Если он описывает прошлое собеседование, они будут рассчитаны на другую вакансию.',
    review: 'Проверить контекст',
    confirm: 'Он актуален',
    notSet: 'Не задано',
  },

  permissionGate: {
    title: 'Нужны разрешения',
    microphone: 'Микрофон',
    micChecking: 'Проверяем…',
    micGranted: 'Доступ разрешён',
    micBlocked: 'Разрешите доступ в системных настройках и нажмите «Проверить снова»',
    micRequired: 'Нужен, чтобы записывать ваш голос',
    grantAccess: 'Разрешить доступ',
    openSettings: 'Открыть настройки',
    screenRecording: 'Запись экрана',
    screenChecking: 'Проверяем…',
    screenNeedsRelaunch:
      'Разрешено - перезапустите приложение перед началом, чтобы изменение вступило в силу',
    screenGranted: 'Доступ разрешён',
    screenNotDetermined: 'Будет запрошено при начале записи',
    screenBlocked: 'Разрешите доступ в системных настройках и перезапустите приложение',
    systemAudio: 'Системный звук',
    systemAudioRequired: 'Нужен, чтобы слышать интервьюера. Прозвучит короткий тихий сигнал.',
    systemAudioChecking: 'Ждём сигнал… Если macOS спросит, разрешите доступ.',
    systemAudioNotHeard:
      'Сигнал не услышан. Разрешите доступ в системных настройках и нажмите «Проверить снова». Можно начать и так, но интервьюера, возможно, не будет слышно.',
    restartApp: 'Перезапустить',
    checking: 'Проверяем…',
    checkAgain: 'Проверить снова',
    start: 'Начать',
  },

  exportToast: {
    exported: (format: string) => `Собеседование экспортировано в ${format}`,
    markdown: 'Markdown',
    word: 'Word',
    openFileLabel: 'Открыть экспортированный файл',
    openFile: 'Открыть файл',
    showInFolderLabel: 'Показать файл в папке',
    showInFolder: 'Показать в папке',
    dismiss: 'Закрыть',
  },

  notices: {
    connecting: 'Подключаемся к серверу…',
    starting: 'Запускаем…',
    stopping: 'Останавливаем…',
    dismiss: 'Закрыть',
  },

  updateNotification: {
    available: (version: string) => `Обязательное обновление: v${version}`,
    availableDescription:
      'Это обновление обязательно. Оно загружается в фоне, и пока оно не установлено, некоторые функции могут не работать.',
    downloading: (percent: string) => `Загружаем обновление… ${percent}%`,
    downloadProgress: (transferredMb: string, totalMb: string) =>
      `${transferredMb} МБ из ${totalMb} МБ`,
    downloaded: (version: string) => `Обязательное обновление готово: v${version}`,
    downloadedDescriptionMac:
      'Установите его сейчас: откройте установщик и перетащите приложение в «Программы». До этого некоторые функции могут не работать.',
    downloadedDescription:
      'Перезапустите приложение, чтобы установить его. До этого некоторые функции могут не работать.',
    openInstaller: 'Открыть установщик',
    restartNow: 'Перезапустить',
  },

  mock: {
    setup: {
      title: 'Пробное собеседование',
      description:
        'ИИ задаёт вопросы, вы отвечаете вслух. Сохраняется только то, что вы экспортируете.',
      start: 'Начать пробное собеседование',
      starting: 'Запускаем…',
      seniority: 'Уровень',
      seniorityOptions: {
        junior: 'Junior',
        mid: 'Middle',
        senior: 'Senior',
        staff: 'Staff+',
      },
      questions: 'Вопросы',
      questionOption: (count: number, minutes: number) =>
        `${count} ${plural(count, 'вопрос', 'вопроса', 'вопросов')}, ~${minutes} мин`,
      difficulty: 'Сложность',
      difficultyOptions: {
        easy: {
          label: 'Разминка',
          description: 'Простые вопросы, в каждом - одна чёткая задача.',
        },
        standard: {
          label: 'Обычная',
          description: 'То, о чём на самом деле спросил бы обычный интервьюер.',
        },
        hard: {
          label: 'Сложная',
          description: 'Дотошные вопросы о компромиссах и граничных случаях.',
        },
      },
      languageDescription:
        'На каком языке спрашивает интервьюер, что распознаётся и на каком языке приходит разбор.',
      estimate: (minutes: number) =>
        `Обычно около ${minutes} ${plural(minutes, 'минуты', 'минут', 'минут')}.`,
      unlimited: 'С подпиской - без ограничений.',
      covers: (minutes: number) =>
        `Бесплатного времени хватит примерно на ${minutes} ${plural(minutes, 'минуту', 'минуты', 'минут')}.`,
      endsEarly:
        'Когда бесплатное время закончится, собеседование завершится, а отчёт вы всё равно получите.',
    },

    session: {
      heading: 'Пробное собеседование',
      starting: 'Запускаем…',
      generating: 'Придумываем следующий вопрос…',
      evaluating: 'Думаем…',
      scoring: 'Оцениваем собеседование…',
      stopping: 'Завершаем собеседование…',
      speaking: 'Интервьюер говорит. Ваш микрофон выключен, пока звучит вопрос.',
      readThenReady: 'Прочитайте вопрос. Ответ записывается с того момента, как вы будете готовы.',
      listening: 'Слушаем…',
      ready: 'Начать ответ',
      doneAnswering: 'Закончить ответ',
      doneAnsweringTooltip: 'Отправить ответ и перейти дальше',
      toggleHints: 'Переключить живые подсказки',
      hintsOn: 'Живые подсказки: вкл.',
      hintsOff: 'Живые подсказки: выкл.',
      hintsOnHint: 'Показывает, как ответил бы живой ассистент',
      hintsOffHint: 'Тренироваться без подсказок',
      endInterview: 'Завершить собеседование',
      howTo: (done: string) =>
        `Отвечайте вслух, как на настоящем собеседовании. Закончив, нажмите «${done}». Долгая пауза тоже отправит ответ.`,
      pausing: 'Продолжайте, иначе ответ будет отправлен через',
      nothingHeard: 'Ничего не слышно, проверьте микрофон. Пропуск через',
      notHearing: 'Соединение потеряно - переподключаемся. Сказанное сейчас может не записаться.',
      microphoneLost: 'Микрофон перестал работать. Проверьте, подключён ли он.',
      endTitle: 'Завершить собеседование?',
      endScored:
        'Ответы, которые вы уже дали, сейчас будут оценены. Вернуться к остальным вопросам не получится.',
      endEmpty: 'Вы ещё ни на что не ответили, поэтому отчёта не будет.',
      endWhileScoring:
        'Отчёт ещё составляется. Если завершить сейчас, ответы сохранятся, но останутся без оценки.',
      keepGoing: 'Продолжить',
      startFailed: 'Не удалось начать пробное собеседование',
      startingPage: 'Начинаем пробное собеседование…',
    },

    report: {
      heading: 'Отчёт о пробном собеседовании',
      verdictExcellent: 'Отлично',
      verdictStrong: 'Хорошо',
      verdictDeveloping: 'Есть над чем работать',
      verdictNeedsWork: 'Нужна подготовка',
      scoreFailed: (reason: string) =>
        `Не удалось получить общую оценку (${reason}). Ваши ответы по-прежнему показаны ниже, и их можно экспортировать.`,
      scoreAgain: 'Оценить снова',
      scoring: 'Оцениваем…',
      overallScore: 'Общая оценка',
      strengths: 'Сильные стороны',
      gaps: 'Пробелы',
      nothingNoted: 'Ничего конкретного не отмечено.',
      perQuestion: 'Разбор по вопросам',
      yourAnswer: 'Ваш ответ',
      noAnswerRecorded: '(ответ не записан)',
      score: 'Оценка',
      strongerAnswer: 'Улучшенный ответ',
      saveAsWord: 'Сохранить в Word',
      saveAsMarkdown: 'Сохранить в Markdown',
      exportFailed: 'Не удалось экспортировать отчёт',
      practiseAgain: 'Тренироваться снова',
      done: 'Готово',
    },
  },

  mainRoute: {
    redirectingToLogin: 'Переходим к входу…',
    authenticating: 'Проверяем вход…',
    awaitingFirstQuestion: {
      title: 'Ждём первый вопрос…',
      starting: 'Запускаем собеседование…',
      description:
        'Подсказки появятся здесь, как только интервьюер что-нибудь спросит. Полезные сочетания клавиш во время собеседования:',
      interviewerUnheard:
        'Вас слышно, а интервьюера пока нет. Убедитесь, что звук звонка идёт через этот компьютер.',
    },
  },

  documentation: {
    intro: (appName: string) =>
      `${appName} - это ИИ-ассистент, который помогает на собеседовании: подсказывает ответы в реальном времени и предлагает решения прямо на экране.`,
    docsLead: 'Полная документация: ',
    docsLinkText: (domain: string) => `${domain}/docs`,
    docsTrailing: '. Нажмите Cmd/Ctrl+K в любом месте приложения, чтобы найти нужное действие.',

    lostWindow: {
      title: 'Потеряли окно?',
      body: (appName: string) =>
        `В скрытом режиме ${appName} исчезает с панели задач и из Dock на macOS, чтобы его не было видно при демонстрации экрана, - а значит, у свёрнутого окна нет кнопки, на которую можно нажать. Просто запустите ${appName} ещё раз: вторая копия не откроется, вернётся это же окно. Вне скрытого режима кнопка на панели задач и значок в Dock на месте, если вы не включили настройку «Скрывать значок на панели задач во время настоящего собеседования».`,
    },

    language: {
      title: 'Собеседование на другом языке',
      oneSetting:
        'Одна настройка охватывает всю сессию: какая модель распознаёт речь, на каком языке пишутся подсказки и на каком языке будет экспортированный отчёт. Её можно задать кнопкой языка на панели управления, на странице настроек или в окне настройки пробного собеседования - всё это меняет одно и то же.',
      supported: (count: number) => `Поддерживаемые языки (${count}):`,
      midInterview:
        'Язык можно сменить во время собеседования. Подсказки переключаются сразу, начиная со следующего ответа. Распознаванию нужно чуть больше времени: оно переподключается, поэтому фраза, которая звучит в этот момент, может оборваться в расшифровке.',
      textOnly:
        'В пробном собеседовании для языка, помеченного в окне настройки как «только текст», нет озвучки: интервьюер будет писать вопросы, а не произносить их. Отвечать всё равно нужно вслух, и оценка не меняется.',
      appLanguageTitle: 'У приложения свой язык',
      appLanguageBody:
        'Язык выше - это язык собеседования. Язык самого приложения - его кнопок, заголовков и сообщений - настраивается отдельно на странице настроек, и именно о нём мастер настройки спрашивает первым делом. Ни один из них не выводится из другого: тому, кто говорит по-русски, но проходит собеседование по-английски, нужна английская расшифровка и русское приложение.',
    },

    microphone: {
      title: 'Смена микрофона во время собеседования',
      body: 'Кнопка микрофона на панели управления остаётся доступной во время собеседования. Если гарнитура разрядилась, её отключили или она была выбрана по ошибке, выберите там другое устройство, а не останавливайте ассистента - при остановке пропадут и расшифровка, и подсказки.',
      immediate:
        'Изменение применяется сразу, распознавание продолжает работать, поэтому ничего не обрывается. Если выбранное устройство не удаётся открыть - оно отключено или занято другим приложением - собеседование продолжается на предыдущем, и приложение об этом сообщает.',
    },

    suggestionStyle: {
      title: 'Краткие подсказки или полные фразы',
      body: 'По умолчанию - краткие: каждая подсказка приходит как заголовок в одну строку и ключевые слова, чтобы её можно было уловить одним взглядом и продолжать говорить. В режиме полных фраз ответ написан так, как его произносят: читать больше, придумывать меньше.',
      switching: (combo: string) =>
        `Переключить можно на панели управления, на странице настроек или сочетанием ${combo} - это работает и в скрытом режиме. Подсказки, которые уже на экране, сохраняют тот вид, в котором были созданы; меняется только следующая.`,
    },

    settings: {
      title: 'Где находятся настройки',
      accountLabel: 'Учётная запись',
      accountBody:
        ' хранит сведения о вас: как к вам обращаться, профиль или резюме, на основе которого пишутся подсказки, и описание вакансии, к которой вы готовитесь. Пароль, тариф и платежи находятся в вашей учётной записи на сайте, которая открывается отсюда.',
      configurationLabel: 'Настройки',
      configurationBody:
        ' определяют, как проходит собеседование: язык приложения, микрофон (с проверкой), язык собеседования и вид подсказок. Ничего сохранять не нужно - каждое изменение применяется сразу.',
      both: 'И то, и другое есть на панели навигации слева и в палитре Cmd/Ctrl+K. При первом запуске приложение один раз проводит через всё это.',
    },

    hotkeys: 'Горячие клавиши',
  },

  payment: {
    title: 'Подписка',
    historyLink: 'История платежей',

    buy: {
      extend: 'Продлить',
      opening: 'Открываем…',
      checkoutOnWeb: 'Оплата откроется в браузере, где нужно подтвердить вход.',
      openFailed: 'Не удалось открыть браузер.',
      features: {
        unlimited: 'Безлимитные живые и пробные собеседования',
        model: 'Наша самая мощная модель ИИ',
        noRenewal: 'Предоплата - без автопродления',
      },
      currentPlan: 'Ваш тариф',
      subscribedUntil: (plan: string, date: string) => `${plan}, до ${date}`,
      daysLeft: (days: number) =>
        `${plural(days, 'Остался', 'Осталось', 'Осталось')} ${days} ${plural(days, 'день', 'дня', 'дней')}`,
      freePlan: 'Бесплатный тариф',
      // Also handed `creditsDisplay.lessThanAMinute` ("Меньше минуты"), so the value follows a
      // colon in the nominative, lowercased because it is no longer the start of a sentence.
      freeLeft: (duration: string) =>
        `Осталось бесплатного времени на модели Lite: ${String(duration).charAt(0).toLowerCase()}${String(duration).slice(1)}.`,
      freeUsedUp: 'Бесплатное время закончилось. Оформите подписку, чтобы продолжить.',
      duration: (hours: number, minutes: number) => {
        const parts: string[] = [];
        if (hours) parts.push(`${hours} ${plural(hours, 'час', 'часа', 'часов')}`);
        if (minutes) parts.push(`${minutes} ${plural(minutes, 'минута', 'минуты', 'минут')}`);
        return parts.join(' ') || '0 минут';
      },
      loadingPlans: 'Загружаем тарифы…',
      mostPopular: 'Популярный выбор',
      planDescriptions: {
        monthly: 'Собеседования без ограничений на модели Max на месяц',
        quarterly: 'Собеседования без ограничений на модели Max на три месяца',
        yearly: 'Собеседования без ограничений на модели Max на год',
      },
      perMonth: ' / месяц',
      billedAs: (price: number, months: number) =>
        `$${price} одним платежом за ${months} ${plural(months, 'месяц', 'месяца', 'месяцев')}`,
      save: (percent: number) => `Экономия ${percent}%`,
      prepaid: 'Оплата один раз в криптовалюте. Подписка не продлевается сама.',
      refundPrompt: 'Нужен возврат?',
      refundContact: 'Напишите в поддержку',
      extends: 'Подписка активна: новый срок начнётся после окончания текущего.',
      buy: 'Выбрать',
    },

    errors: {
      getPlans: 'Не удалось получить тарифы',
    },
  },

  settingsToasts: {
    saveMicrophoneFailed: 'Не удалось сохранить выбранный микрофон',
    microphoneSwapFailed: 'Сохранено, но собеседование продолжается на предыдущем микрофоне',
    microphoneSwapFailedHint:
      'Проверьте, что устройство подключено, затем остановите и запустите ассистента.',
    saveLanguageFailed: 'Не удалось сохранить язык собеседования',
    languageHalfApplied:
      'Подсказки переключились на новый язык; распознавание ещё переподключается',
    languageHalfAppliedHint:
      'Попытки продолжаются. Если оно не вернётся, остановите и запустите ассистента.',
    saveSuggestionModeFailed: 'Не удалось сохранить вид подсказок',
    saveMockHintsFailed: 'Не удалось сохранить настройку живых подсказок',
    saveHideTaskbarFailed: 'Не удалось сохранить настройку панели задач. Попробуйте ещё раз.',
    saveAllowScreenCaptureFailed:
      'Не удалось сохранить настройку захвата экрана. Попробуйте ещё раз.',
    saveLiveOpacityFailed:
      'Не удалось сохранить непрозрачность для собеседования. Попробуйте ещё раз.',
    saveUiLanguageFailed: 'Не удалось сохранить язык приложения',
  },

  assistant: {
    cannotReachServer: 'Не удалось связаться с сервером. Проверьте подключение и попробуйте снова.',
    microphoneUnavailable:
      'Не удалось открыть микрофон. Проверьте, что он подключён, разрешён и не занят другим приложением.',
    mockRunning: 'Завершите пробное собеседование, прежде чем запускать живого ассистента.',
    stoppedUncleanly: 'Ассистент остановлен, но не всё завершилось корректно',
    stoppedUncleanlyHint:
      'Если расшифровка или подсказки продолжают приходить, перезапустите приложение.',
    startFailed: 'Не удалось запустить ассистента',
    stopFailed: 'Не удалось остановить ассистента',
    screenCaptureTimedOut: 'Время ожидания снимка экрана истекло. Попробуйте снова.',
  },

  creditGate: {
    tooLow: 'Недостаточно бесплатного времени, чтобы начать',
    outOfCredits: 'Бесплатное время закончилось - сессия завершена',
    outOfCreditsHint: 'Оформите подписку, чтобы проходить собеседования без ограничений.',
    replaced: 'Собеседование завершено - в этой учётной записи начато новое',
    replacedHint: 'В одной учётной записи одновременно может идти только одно собеседование.',
    lowBalance: (minutes: number) =>
      `Бесплатного времени осталось примерно на ${minutes} ${plural(minutes, 'минуту', 'минуты', 'минут')}`,
    lowBalanceHint: 'Когда бесплатное время закончится, сессия завершится.',
    tooLowHint:
      'Для сессии нужна хотя бы минута. Оформите подписку, чтобы проходить собеседования без ограничений на модели Max.',
    subscribe: 'Тарифы',
  },

  subscriptionExpiry: {
    endingSoon: (days: number) =>
      `Подписка закончится через ${days} ${plural(days, 'день', 'дня', 'дней')}`,
    endingSoonHint:
      'Продлите подписку, чтобы собеседования оставались без ограничений. Новый срок начнётся после окончания текущего.',
    ended: 'Подписка закончилась',
    endedHint: 'Собеседования снова расходуют бесплатное время на модели Lite.',
  },

  trialNotice: {
    freeTierLead: 'Бесплатный тариф: 15 минут собеседований со всеми функциями на модели ',
    freeTier: 'Lite',
    freeTierTail: '.',
    sotaLead: 'С подпиской - собеседования без ограничений на модели ',
    sota: 'Max',
    sotaTail: '.',
  },
};

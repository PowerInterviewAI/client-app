/**
 * Japanese.
 *
 * Typed as `Translation`, so a missing or misspelled key is a build error. Dashes are hyphens, as
 * in every locale here. The register is the polite です/ます form Japanese software uses, with
 * plain noun phrases for buttons and labels. Japanese has no plural forms.
 */
import type { Translation } from './en';

export const ja: Translation = {
  common: {
    cancel: 'キャンセル',
    close: '閉じる',
    back: '戻る',
    continue: '続ける',
    finish: '完了',
    retry: '再試行',
    view: '表示',
    loading: '読み込み中…',
    withCombo: (label: string, combo: string) => `${label}（${combo}）`,
  },

  uiLanguageField: {
    label: 'アプリの言語',
    description: 'ボタン、メニュー、メッセージの言語です。面接の言語とは別に設定します。',
  },

  onboarding: {
    firstRunEyebrow: (appName: string) => `${appName} のセットアップ`,
    guideEyebrow: 'セットアップガイド',
    progress: (current: number, total: number, label: string) =>
      `ステップ ${current}/${total} · ${label}`,

    steps: {
      uiLanguage: {
        label: 'アプリの言語',
        title: 'アプリをどの言語で表示しますか？',
        description:
          'いちばん読みやすい言語を選んでください。以降のセットアップもその言語で進みます。',
      },
      profile: {
        label: 'プロフィール',
        title: 'あなたについて教えてください',
        description:
          '提案はあなたの経験をもとに作成されます。任意です。入力しない場合、回答は一般的な内容になります。',
      },
      context: {
        label: '求人情報',
        title: 'どのポジションの面接ですか？',
        description: '任意です。求人票を貼り付けると、そのポジションに合わせた回答になります。',
      },
      language: {
        label: '言語',
        title: '面接の言語を選択',
      },
      microphone: {
        label: 'マイク',
        title: 'マイクを選択',
        description: '話すときに使うマイクを選んでテストしてください。',
      },
      mode: {
        label: '提案',
        title: '提案をどの形式で表示しますか？',
      },
      mockHints: {
        label: '模擬面接',
        title: '模擬面接でライブ提案を表示しますか？',
      },
      zoom: {
        label: 'サイズ',
        title: '読みやすい大きさですか？',
      },
    },

    blocked: {
      accountUnreachable: 'アカウントに接続できないため、ここに入力した内容はまだ保存できません。',
    },

    loadingAccount: 'アカウントを読み込んでいます…',
    accountUnreachable:
      'アカウントに接続できません。接続が戻るまで、ここに入力した内容は保存できません。',

    skip: '今はスキップ',
    skipTooltip: 'セットアップは後で設定画面からもう一度実行できます',

    allSet: '準備完了です',
    profileNotSavedOnSkip:
      'セットアップをスキップしましたが、プロフィールは保存されていません。アカウント画面から再度お試しください。',
    completionNotRecorded:
      'セットアップをスキップしましたが、その状態を記録できませんでした。セットアップがもう一度表示される場合があります。',
    saveProfileFailed: 'プロフィールを保存できませんでした',
    finishFailed: 'セットアップを保存できませんでした。接続を確認してもう一度お試しください。',
  },

  configuration: {
    title: '設定',
    sections: {
      general: '一般',
      interview: '面接',
      display: '表示',
      window: 'ウィンドウとプライバシー',
      help: 'ヘルプ',
    },
    setupGuide: {
      title: 'セットアップガイド',
      description: 'このページの設定とプロフィールを、1 ステップずつ確認します。',
      action: 'セットアップを開始',
    },
    logs: {
      title: 'ログ',
      description:
        'サポートに問い合わせる際に使う、アプリのログファイルです。動作の記録だけで、話した内容は含まれません。',
      action: 'フォルダーを開く',
      failed: 'ログフォルダーを開けませんでした。',
    },
    hotkeys: {
      title: 'キーボードショートカット',
      description: '面接中にアプリに触れずに使える操作の一覧です。',
    },
  },

  auth: {
    fields: {
      email: 'メールアドレス',
      password: 'パスワード',
      username: 'ユーザー名',
      confirmPassword: 'パスワード（確認）',
      newPassword: '新しいパスワード',
      confirmNewPassword: '新しいパスワード（確認）',
      verificationCode: '確認コード',
      resetCode: 'リセットコード',
    },

    signIn: {
      title: 'ログイン',
      description: (appName: string) => `アカウントで ${appName} にログインします`,
      submit: 'ログイン',
      submitting: 'ログイン中…',
      rememberMe: 'ログイン状態を保持',
      noAccount: 'アカウントをお持ちでない方は新規作成',
      forgotPassword: 'パスワードをお忘れですか？',
    },

    signup: {
      title: 'アカウント作成',
      description: (appName: string) => `${appName} の新しいアカウントを登録します`,
      sendCode: 'コードを送信',
      sending: '送信中…',
      haveAccount: 'すでにアカウントをお持ちの方はログイン',
      codeNotice: (email: string) =>
        `${email} にまだアカウントがない場合は、確認コードを送信しました。下に貼り付けてください。すでにアカウントがある場合は、ログイン方法を説明するメールを送信しました。1 分たっても届かない場合は、迷惑メールフォルダーを確認してください。`,
      verify: '確認',
      verifying: '確認中…',
      changeEmail: 'メールアドレスを変更',
      resendCode: 'コードを再送信',
      requestResent: 'もう一度送信しました。',
      resendFailed: '再送信に失敗しました。',
      create: 'アカウントを作成',
      creating: '作成中…',
      sendCodeFailed: '確認コードを送信できませんでした。もう一度お試しください。',
      invalidCode: '確認コードが無効か、有効期限が切れています。',
      succeeded: '登録が完了しました。ログインしてください。',
      failed: '登録に失敗しました。もう一度お試しください。',
    },

    reset: {
      title: 'パスワードの再設定',
      description: (appName: string) => `${appName} アカウントの新しいパスワードを設定します`,
      sendResetCode: 'リセットコードを送信',
      sending: '送信中…',
      backToSignIn: 'ログインに戻る',
      codeNotice: (email: string) =>
        `${email} のアカウントが存在する場合は、リセットコードを送信しました。下に貼り付けてください。コードは 1 回のみ使用でき、有効期限はメールに記載されています。1 分たっても届かない場合は、迷惑メールフォルダーを確認してください。`,
      verify: '確認',
      verifying: '確認中…',
      changeEmail: 'メールアドレスを変更',
      resendCode: 'コードを再送信',
      codeResent: 'リセットコードを再送信しました。',
      resendFailed: 'リセットコードを再送信できませんでした。',
      signsYouOut: '新しいパスワードを設定すると、すべてのデバイスからログアウトします。',
      setNewPassword: '新しいパスワードを設定',
      saving: '保存中…',
      done: 'パスワードを再設定しました',
      startOver: '最初からやり直す',
      sendFailed: 'リセットコードを送信できませんでした。もう一度お試しください。',
      verifyFailed: 'リセットコードを確認できませんでした。',
      succeeded: 'パスワードを再設定しました。新しいパスワードでログインしてください。',
      failed:
        'パスワードの再設定に失敗しました。コードの有効期限が切れている可能性があります。新しいコードをリクエストしてください。',
    },

    passwordsDoNotMatch: 'パスワードが一致しません',
    nameRequired: '名前を入力してください。',

    passwordHint: '8 文字以上で入力してください。',

    passwordTooLong: 'パスワードが長すぎます。文字数を減らしてください。',

    invalidEmail: '有効なメールアドレスを入力してください。',

    errors: {
      sendCodeFailed: '確認コードを送信できませんでした',
      invalidCode: '確認コードが無効か、有効期限が切れています',
      loginFailed: 'ログインに失敗しました',
      signupFailed: '登録に失敗しました',
      logoutFailed: 'ログアウトに失敗しました',
      sendResetCodeFailed: 'リセットコードを送信できませんでした',
      invalidResetCode: 'リセットコードが無効か、有効期限が切れています',
      resetFailed: 'パスワードの再設定に失敗しました',
    },
  },

  home: {
    welcome: (firstName: string) => `おかえりなさい、${firstName} さん`,
    welcomeAnonymous: 'おかえりなさい',
    subtitle:
      'AI 面接官を相手に練習したり、本番の面接中にリアルタイムでサポートを受けたりできます。',

    mock: {
      title: '模擬面接を開始',
      ready: 'AI が質問し、あなたが声に出して答えます。最後にスコア付きのレポートを確認できます。',
      unsupported:
        'このサーバーではまだ利用できません。アプリを更新するか、後でもう一度お試しください。',
      liveRunning: 'マイクは同時に使えないため、先にライブアシスタントを停止してください。',
      unaffordable: '無料時間が足りません。練習を続けるにはサブスクリプションに登録してください。',
    },

    live: {
      title: 'ライブアシスタントを開始',
      resumeTitle: '面接に戻る',
      ready: '本番の面接を文字起こしし、その場で回答を提案します。',
      running: 'ライブアシスタントはすでに実行中です。',
      mockRunning: 'マイクは同時に使えないため、先に模擬面接を終了してください。',
      unaffordable: '無料時間が足りません。面接を続けるにはサブスクリプションに登録してください。',
    },

    planLabel: 'プラン',
    planUnavailable: '取得できません',
    subscribe: 'サブスクリプション',

    signOutFailed: 'ログアウトに失敗しました',
  },

  account: {
    title: 'アカウント',
    signedInAs: 'ログイン中のアカウント',
    web: {
      title: 'パスワードとお支払い',
      body: 'パスワードの変更やお支払いの確認は、ウェブサイトのアカウントで行います。ブラウザで開くので、アカウントを確認してから続けてください。',
      changePassword: 'パスワードを変更',
      manage: 'アカウントを開く',
    },
    loadFailed: '保存済みの情報を読み込めませんでした。編集する前に再接続してください。',
    save: '変更を保存',
    saving: '保存中…',
    saved: 'アカウント情報を保存しました',
    saveFailed: 'アカウント情報を保存できませんでした',
  },

  profileFields: {
    fullName: 'フルネーム',
    fullNamePlaceholder: '面接で名乗る名前',
    fullNameFallback: (name: string) => `任意。空欄の場合は「${name}」が使われます`,
    profile: 'プロフィール',
    profileKinds: '履歴書、職務経歴書、LinkedIn など',
    profilePlaceholder:
      '履歴書・職務経歴書、LinkedIn のプロフィール、または簡単な自己紹介を貼り付けてください。提案はこれをもとに作成されるので、詳しいほどあなたらしい回答になります。',
    context: '背景情報',
    contextKinds: '求人票、これまでのやり取り、カバーレターなど',
    contextPlaceholder:
      '求人票、ポジションの要件など、準備中の面接に関する情報を貼り付けてください。',
    limitReached: (max: number) =>
      `文字数の上限（${max.toLocaleString('ja-JP')} 文字）に達しました。超えた分は追加されていません。`,
    charactersLeft: (remaining: number) => `残り ${remaining.toLocaleString('ja-JP')} 文字`,
  },

  microphoneField: {
    label: 'マイク',
    noDevices: 'マイクが見つかりません。接続するとここに表示されます。',
    selectPlaceholder: 'マイクを選択',
    lookingPlaceholder: 'マイクを探しています…',
    test: 'テスト',
    stopTest: 'テストを停止',
    openFailed:
      'このマイクを開けませんでした。接続されているか、ほかのアプリが使用していないか確認してください。',
    notConnected: (deviceName: string) =>
      `「${deviceName}」は接続されていません。別のマイクを選んでください。`,
    saySomething: '何か話してみてください。話している間にバーが動けば正常です。',
    runningHint: '面接でこのマイクを使用中です。終了後にテストできます。',
    testHint:
      '面接の前にテストしてください。マイクが音を拾っていなくても、画面上は静かな部屋とまったく区別がつきません。',
  },

  micLevelMeter: {
    label: 'マイクの入力レベル',
    hearing: '音声を検出中',
    silent: '無音',
  },

  startSteps: {
    stepOf: (current: number, total: number) => `ステップ ${current}/${total}`,
  },

  micCheck: {
    title: 'マイクチェック',
    description: '文を声に出して読んでください。声が聞こえたら面接が始まります。',
    descriptionAnySentence: '一、二文を声に出して話してください。声が聞こえたら面接が始まります。',
    microphone: 'マイク',
    systemDefault: 'システムの既定',
    readAloud: '声に出して読む',
    getReady: '準備しています…',
    readNow: 'どうぞ、声に出して読んでください',
    heardLabel: '認識された言葉：',
    checkMic: 'マイクが声を拾っている',
    checkLanguage: (language: string) => `「${language}」で言葉が認識される`,
    wordsDontMatch: (language: string) =>
      `言葉は聞こえますが、文と一致しません。面接で話す言語は「${language}」で合っていますか？`,
    passedDoubt: (language: string) =>
      `声は聞こえましたが、文と一致しませんでした。面接で話す言語は「${language}」で合っていますか？`,
    changeLanguage: '言語を変更',
    startInterview: '面接を開始',
    change: '変更',
    sayAnything: (language: string) =>
      `「${language}」で何か話してください。短い自己紹介でも構いません。`,
    passed: '声が聞こえています',
    noSound: 'このマイクから音が届いていません。',
    noWords:
      '音は届いていますが、まだ言葉が認識されていません。もう少しマイクに近づいて話し、面接の言語を確認してください。',
    timedOut: '言葉を認識できませんでした。マイクと言語を確認して、もう一度お試しください。',
    failed: 'マイクチェックを開始できませんでした。',
    unreachable:
      'サーバーに接続できませんでした。インターネット接続を確認してから、もう一度お試しください。',
    tryAgain: 'もう一度試す',
    starting: '開始しています…',
    skip: 'チェックせずに開始',
    startAnyway: 'このまま開始',
    skipWarning:
      'まだ声が聞こえていません。選んだマイクが間違っていると、面接中の回答も聞き取れません。',
    skipWarningNoWords:
      '音は聞こえていますが、まだ言葉として認識されていません。選んだマイクが間違っていると、面接中の回答も聞き取れません。',
    fix: {
      title: '解決方法',
      pickOther:
        '上で別のマイクを選んでください。通常はヘッドセットの名前が付いたものです。話したときにバーが動くか確認してください。',
      unmute: 'ヘッドセットやマイクがスイッチやボタンでミュートになっていないか確認してください。',
      systemWindows:
        'Windows のサウンド設定で入力デバイスを確認し、音量がゼロになっていないか確認してください。',
      systemMac:
        'macOS のサウンド設定で入力デバイスを選び、話したときにレベルが動くか確認してください。',
      systemOther:
        'システムのサウンド設定で入力デバイスを確認し、音量がゼロになっていないか確認してください。',
      replug: 'USB または Bluetooth のヘッドセットを抜き差ししてから、もう一度選んでください。',
      openSettings: 'サウンド設定を開く',
    },
  },

  micUnheard: {
    title: 'しばらく声が聞こえていません',
    hintNoSound:
      'マイクが音を拾っていません。回答していた場合は、ミュートになっていないか確認するか、別のマイクを選んでください。',
    hintNoWords:
      'マイクは音を拾っていますが、言葉として認識されていません。回答していた場合は、マイクに近づいて話すか、別のマイクを選んでください。',
    stealthHint: (combo: string) =>
      `${combo} でステルスモードを終了してから、マイクを変更してください。`,
    change: 'マイクを変更',
  },

  suggestionModeField: {
    label: '提案のスタイル',
    hintOnly: 'ヒントのみ',
    hintOnlyDescription: '見出しとキーワードだけなので、ひと目で読めます。おすすめです。',
    fullSentences: '全文',
    fullSentencesDescription: 'そのまま話せる形で書き出した回答です。',
    switchHint: (combo: string) => `面接中もコントロールバーまたは ${combo} で切り替えられます。`,
  },

  zoomField: {
    label: '画面の大きさ',
    smaller: '小さく',
    larger: '大きく',
    reset: 'リセット',
    description: (combo: string) => `アプリ全体を拡大・縮小します。${combo} でも操作できます。`,
  },

  hideTaskbarField: {
    label: 'ライブ面接中はタスクバーのアイコンを隠す',
    description:
      'ウィンドウを常に最前面に表示します（macOS では Dock のアイコンも隠れます）。最小化はできません。見失ったらアプリをもう一度起動してください。',
  },
  hideFromCaptureField: {
    label: '画面キャプチャからウィンドウを隠す',
    description:
      '画面共有や録画にアプリのウィンドウが映らないようにします。ステルスモードでも同じです。',
  },
  liveOpacityField: {
    label: 'ライブ面接中の不透明度',
    description: (combo: string) =>
      `ライブ面接中のウィンドウの透け具合です。ステルスモードでは別の設定を使い、${combo} で切り替えます。`,
    lower: 'より透明に',
    higher: 'より不透明に',
    current: (value: string) => `ライブ面接中の不透明度：${value}`,
  },
  mockHintsField: {
    label: '模擬面接でライブ提案を表示',
    description: '各質問の横にアシスタントの回答を表示し、自分の回答と比べられます。',
  },

  languageField: {
    label: '面接の言語',
    textOnly: 'テキストのみ',
    reconnectFailed:
      '提案の言語は切り替わりましたが、文字起こしはまだ再接続中です。復旧しない場合は、アシスタントを停止してもう一度開始してください。',
    description: '文字起こしと提案に使う言語です。',
    noVoiceNotice:
      '面接官は質問を読み上げずに文字で表示します。回答は引き続き声に出して行い、採点方法は変わりません。',
  },

  hotkeys: {
    dialogTitle: 'キーボードショートカット',
    dialogDescription: '面接中にアプリに触れずに使える操作の一覧です。',

    groups: {
      general: '全般',
      window: 'ウィンドウ管理',
      panels: 'パネルのスクロール',
      triggered: 'オンデマンド提案',
    },

    keys: {
      StopAll: {
        title: 'すべて停止',
        description:
          'アシスタントを停止し、ステルスモードを終了します。模擬面接では、終了する前に確認します。',
      },
      ToggleStealth: {
        title: 'ステルスモードの切り替え',
        description:
          'ライブ面接中にウィンドウを、クリックを透過するオーバーレイにし、タスクバーから隠します。同じキーで元に戻ります。',
      },
      StealthOpacity: {
        title: 'ステルスモードの不透明度',
        description: 'ステルスモードでウィンドウの不透明度を切り替えます。',
      },
      ToggleSuggestionMode: {
        title: 'ヒントのみ / 全文',
        description:
          '提案の表示を、ヒントのみ（ひと目で読める見出しとキーワード）と全文で切り替えます。ステルスモードでも使えます。',
      },
      PlaceWin: {
        title: 'ウィンドウの配置',
        description: 'ウィンドウを角、端、または中央に配置します。',
      },
      MoveWin: { title: 'ウィンドウの移動', description: '指定した方向にウィンドウを移動します。' },
      ResizeWin: {
        title: 'ウィンドウのサイズ変更',
        description: '指定した方向にウィンドウのサイズを変更します。',
      },
      ZoomInOutReset: {
        title: '拡大/縮小/リセット',
        description: '画面の拡大率を調整またはリセットします。',
      },
      ScrollLiveSuggestionPanel: {
        title: 'ライブパネルのスクロール',
        description: 'ライブ提案パネルを下・上・末尾へスクロールします。',
      },
      ScrollActionSuggestionPanel: {
        title: 'オンデマンドパネルのスクロール',
        description: 'オンデマンド提案パネルを下・上・末尾へスクロールします。',
      },
      Capture: {
        title: '画面をキャプチャ',
        description: 'オンデマンド提案用にスクリーンショットを撮ります。',
      },
      ClearCaptures: {
        title: 'キャプチャを消去',
        description: '撮影したスクリーンショットを消去します。',
      },
      TriggerWithoutCaptures: {
        title: '提案をリクエスト',
        description:
          '撮影済みのキャプチャをもとに回答を作成します。キャプチャがない場合は会話の内容から作成します。',
      },
      TriggerWithCaptures: {
        title: 'キャプチャ付きで生成',
        description:
          'スクリーンショットを参照して提案を生成します。キャプチャがない場合は、先に 1 枚撮影してから生成します。',
      },
    },
  },

  inputPassword: {
    show: 'パスワードを表示',
    hide: 'パスワードを隠す',
  },

  titlebar: {
    openCommandPalette: 'コマンドパレットを開く',
    searchActions: '操作を検索',
    unavailableDuringInterview: '面接中は使用できません',
    menu: 'メニュー',
    minimize: '最小化',
    maximize: '最大化',
    close: '閉じる',
  },

  titlebarMenu: {
    home: 'ホーム',
    account: 'アカウント',
    configuration: '設定',
    documentation: 'ヘルプ',
    language: 'アプリの言語',
    lightMode: 'ライトモード',
    darkMode: 'ダークモード',
    theme: 'テーマ',
    systemMode: 'システムに合わせる',
    signOut: 'ログアウト',
  },

  commandPalette: {
    title: 'コマンドパレット',
    description: '操作、ページ、設定を検索します。',
    searchPlaceholder: '操作を検索…',
    empty: '一致する操作はありません。',
    groups: {
      goTo: '移動',
      session: 'セッション',
      app: 'アプリ',
    },
    home: 'ホーム',
    account: 'アカウント',
    configuration: '設定',
    subscribe: 'サブスクリプション',
    startMock: '模擬面接を開始',
    startLive: 'ライブアシスタントを開始',
    switchToFullSentence: '全文モードに切り替え',
    switchToHintOnly: 'ヒントのみモードに切り替え',
    documentation: 'ヘルプ',
    hotkeys: 'キーボードショートカット',
    switchToLight: 'ライトモードに切り替え',
    switchToDark: 'ダークモードに切り替え',
    signOut: 'ログアウト',
  },

  controlPanel: {
    stop: '停止',
    stopTooltip: 'アシスタントを停止',
    stopRunningHint: 'セッションを終了し、保存するか確認してからホームに戻ります',
    stopIdleHint: '何も実行されていません。ホーム画面から面接を開始してください',
    stopTransientHint: 'セッションの実行中に使用できます',

    checks: {
      configUnavailable:
        '保存済みの設定を読み込めませんでした。再接続中です。少し待ってからもう一度お試しください。',
      deviceNotFound: (deviceName: string) => `音声入力デバイス「${deviceName}」が見つかりません`,
    },
    startFailed: 'アシスタントを開始できませんでした',

    /** The live connection and microphone indicator on the control bar. */
    signal: {
      listening: '聞き取り中',
      reconnecting: '再接続中…',
      micLost: 'マイクの音声が途切れました - 復旧中…',
      systemLost: '通話の音声が途切れました - 復旧中…',
      bothLost: '音声が途切れました - 復旧中…',
      mic: 'あなたのマイク',
      system: '面接官（通話音声）',
      inputConnected: '接続済み',
      inputReconnecting: '再接続中…',
      inputLost: '音声なし - 復旧中…',
      reconnectingHint: '文字起こしの接続が切れたため、自動で再接続しています',
      lostHint: '別のアプリがマイクまたはスピーカーを使用している可能性があります。',
      unheard: '声が聞こえません',
      unheardHint:
        'しばらくマイクから言葉が届いていません。話していた場合は、別のマイクを選んでください。',
      meterHint:
        '各入力が音を拾うとバーが動きます。話しているのに自分のバーが動かない場合は、別のマイクを選んでください。',
    },
  },

  audioGroup: {
    options: 'オーディオ設定',
    optionsSwapFailed: 'オーディオ設定：マイクを切り替えられず、以前のマイクを使用中です',
    optionsDeviceNotFound: 'オーディオ設定：選択したマイクが見つかりません',
    optionsUnheard: 'オーディオ設定：しばらくマイクから言葉が届いていません',
    dialogTitle: 'オーディオ設定',
    dialogDescription: '話すときに使うマイクを選択してください。',
    microphone: 'マイク',
    selectPlaceholder: 'マイクを選択',
    switching: 'マイクを切り替えています…',
    swapFailed: (deviceName: string) =>
      `「${deviceName}」に切り替えられませんでした。この面接では以前のマイクを使い続けています。切り替えるには、アシスタントを停止してもう一度開始してください。`,
    unheard:
      'このマイクからしばらく言葉が届いていません。話していた場合は、別のマイクを選んでください。',
    takesEffectImmediately: 'すぐに反映されます。文字起こしは止まりません。',
  },

  languageGroup: {
    current: (languageName: string) => `面接の言語：${languageName}`,
    currentHalfApplied: (languageName: string) =>
      `面接の言語：${languageName}（文字起こしは切り替わっていません）`,
    tooltip: (nativeName: string) => `面接の言語：${nativeName}`,
    reconnecting: '文字起こしを再接続しています…',
    suggestionsOnly: '提案のみ（文字起こしはまだ再接続中です）',
    speechAndSuggestions: '音声認識と提案',
    menuLabel: '面接の言語',
    halfApplied:
      '提案は切り替わりましたが、文字起こしは切り替わっていません。再試行中です。復旧しない場合は、アシスタントを停止してもう一度開始してください。',
    willReconnect: '文字起こしが再接続されるため、話している途中の文が途切れることがあります。',
  },

  languageSearch: {
    placeholder: '言語を検索…',
    empty: '一致する言語はありません。',
  },

  suggestionMode: {
    hintOnlyBadge: 'ヒントのみ',
    fullSentencesBadge: '全文',
    hintOnlyMode: 'ヒントのみモード',
    fullSentenceMode: '全文モード',
    hintOnlySummary: '見出し + キーワード',
    fullSentenceSummary: '文章で書き出した回答',
    ariaHintOnly: '提案モード：ヒントのみ。全文に切り替え',
    ariaFullSentence: '提案モード：全文。ヒントのみに切り替え',
  },

  toolsGroup: {
    enterStealth: 'ステルスモードを開始',
    stealthMode: 'ステルスモード',
    stealthUnavailable: 'ライブ面接の実行中に使用できます。今はまだ隠すものがありません。',
    stealthAvailable:
      'ウィンドウを、クリックを透過するオーバーレイにし、タスクバーから隠します。同じショートカットで元に戻ります。',
    captureScreenshot: 'スクリーンショットを撮る',
    captureScreenshotTooltip: '画面をキャプチャ',
    captureFailed: 'スクリーンショットを撮れませんでした',
    clearCaptures: '撮影したスクリーンショットを消去',
    clearCapturesTooltip: 'キャプチャを消去',
    clearCapturesFailed: 'キャプチャを消去できませんでした',
    generateSuggestion: 'オンデマンド提案を生成',
    generateSuggestionTooltip: '提案をリクエスト',
    generateSuggestionFailed: '提案を生成できませんでした',
  },

  statusPanel: {
    showHotkeys: 'ショートカット',
    showHotkeysLabel: 'キーボードショートカットを表示',
  },

  runningIndicator: {
    idle: '待機中',
    starting: '開始中',
    running: '実行中',
    stopping: '停止中',
  },

  zoomControl: {
    reset: '拡大率をリセット',
    zoomIn: '拡大',
    zoomOut: '縮小',
  },

  creditsDisplay: {
    freePlan: '無料',
    /** The model tier, shown instead of the backend's exact model name. */
    freeModel: 'Lite モデル',
    sotaModel: 'Max モデル',
    planNames: {
      monthly: '月額',
      quarterly: '3 か月',
      yearly: '年額',
      other: '登録済み',
    },
    date: (ms: number) => new Date(ms).toLocaleDateString('ja-JP'),
    dateTime: (ms: number) =>
      `${new Date(ms).toLocaleDateString('ja-JP')} ${new Date(ms).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}`,
    unlimitedUntil: (date: string) => `${date} まで無制限`,
    endsIn: (days: number) => `あと ${days} 日で終了`,
    freeLeft: (availableTime: string) => `無料 ${availableTime}`,
    duration: (hours: number, minutes: number) => {
      const parts: string[] = [];
      if (hours) parts.push(`${hours} 時間`);
      if (minutes) parts.push(`${minutes} 分`);
      return parts.join(' ') || '0 分';
    },
    lessThanAMinute: '1 分未満',
    noFreeTimeLeft: '無料時間はありません',
  },

  panels: {
    autoScroll: '自動スクロール',
    enableAutoScroll: '自動スクロールを有効にする',
    scrollToBottom: '一番下へスクロール',
    goToNewest: '最新の提案へ移動',

    interviewer: '面接官',
    suggestedAnswer: '回答案',

    liveSuggestions: 'ライブ提案',
    hintAfterQuestion: '提案は質問のあとに表示されます。',
    noSuggestions: '提案はまだありません',
    idleNoGeneration: '待機中 - まだ生成されていません',

    triggeredSuggestions: 'オンデマンド提案',
    noTriggeredSuggestions: 'オンデマンド提案はまだありません',
    suggestionCanceled: '提案をキャンセルしました',
    sendingCapture: 'スクリーンショットを送信中…',
    captureReady: (combo: string) => `${combo} で回答を作成`,
    askAgain: (combo: string) => `${combo} でもう一度リクエスト`,

    mockInterview: '模擬面接',
    questionProgress: (current: number, total: number) => `質問 ${current}/${total}`,
    preparingFirstQuestion: '最初の質問を準備しています…',
    you: 'あなた',
    followUp: '追加質問',
    skipped: 'スキップ済み',
    noAnswer: '回答なし',
  },

  saveHistory: {
    saveAsWord: 'Word で保存',
    saveAsMarkdown: 'Markdown で保存',
    formatHintLive: '共有や印刷には Word、プレーンテキストで残すなら Markdown。',
    formatHintMock: '共有や印刷には Word、メモと一緒に残すなら Markdown。',
    exportFailed: '面接をエクスポートできませんでした',

    live: {
      start: {
        title: '新しい面接を始める前にこの面接を保存しますか？',
        body: '文字起こしと提案は失われます。',
        discard: '保存せずに開始',
      },
      close: {
        title: '閉じる前にこの面接を保存しますか？',
        body: '文字起こしと提案は失われます。',
        discard: '保存せずに閉じる',
      },
      update: {
        title: 'アップデートをインストールする前にこの面接を保存しますか？',
        body: 'アプリが再起動し、文字起こしと提案は失われます。',
        discard: '保存せずにインストール',
      },
      signout: {
        title: 'ログアウトする前にこの面接を保存しますか？',
        body: '文字起こしと提案は失われます。',
        discard: '保存せずにログアウト',
      },
      'web-account': {
        title: 'アカウントを開く前にこの面接を保存しますか？',
        body: 'ウェブサイトでパスワードを変更するとこのアプリはログアウトされ、文字起こしと提案は失われます。',
        discard: '保存せずに開く',
      },
      stop: {
        title: 'この面接を保存しますか？',
        body: '面接は終了しました。文字起こしと提案はまだどこにも保存されていません。',
        discard: '破棄してホームへ',
      },
      'mock-done': {
        title: '終了する前にレポートを保存しますか？',
        body: 'スコア、フィードバック、回答は失われます。',
        discard: '保存せずに終了',
      },
      'mock-again': {
        title: '次のラウンドの前にこのレポートを保存しますか？',
        body: '今回のスコア、フィードバック、回答は置き換えられます。',
        discard: '保存せずにもう一度練習',
      },
    },

    mock: {
      start: {
        title: '先に模擬面接のレポートを保存しますか？',
        body: 'このレポートと回答は失われます。',
        discard: '保存せずに開始',
      },
      close: {
        title: '閉じる前に模擬面接のレポートを保存しますか？',
        body: 'このレポートと回答は失われます。',
        discard: '保存せずに閉じる',
      },
      update: {
        title: 'アップデートをインストールする前に模擬面接のレポートを保存しますか？',
        body: 'アプリが再起動し、このレポートと回答は失われます。',
        discard: '保存せずにインストール',
      },
      signout: {
        title: 'ログアウトする前に模擬面接のレポートを保存しますか？',
        body: 'このレポートと回答は失われます。',
        discard: '保存せずにログアウト',
      },
      'web-account': {
        title: 'アカウントを開く前に模擬面接のレポートを保存しますか？',
        body: 'ウェブサイトでパスワードを変更するとこのアプリはログアウトされ、このレポートと回答は失われます。',
        discard: '保存せずに開く',
      },
      stop: {
        title: '模擬面接のレポートを保存しますか？',
        body: '面接は終了しました。このレポートはまだどこにも保存されていません。',
        discard: '破棄してホームへ',
      },
    },
  },

  screenCapture: {
    hide: 'ウィンドウを隠す',
    capturableLabel: 'キャプチャに映ります',
    capturableHint:
      '画面共有や録画にこのウィンドウが映ります。隠すには設定で「画面キャプチャからウィンドウを隠す」をオンにしてください。',
    limitedLabel: '保護は限定的',
    limitedHint:
      'ほとんどのキャプチャからは隠れますが、macOS では新しい録画アプリや一部の会議アプリにこのウィンドウが映ることがあります。',
    protectedLabel: 'キャプチャに映りません',
    protectedHint: '画面共有や録画にこのウィンドウは映りません。',
    capturableTitle: '画面共有にこのウィンドウが映ります',
    capturableDescription:
      '画面共有や録画を見ている人にアプリが見えます。ステルスモードでも同様です。',
    limitedTitle: 'macOS では隠す機能が限定的です',
    limitedDescription: 'macOS では、新しい録画アプリや一部の会議アプリには映ります。',
    hideIcon: 'アイコンを隠す',
    taskbarVisibleTitle: 'タスクバーにアプリのアイコンが表示されています',
    dockVisibleTitle: 'Dock にアプリのアイコンが表示されています',
    iconVisibleDescription:
      '画面全体の共有で映ります。非表示にするとウィンドウは最前面に固定されます。',
    taskbarHiddenTitle: 'タスクバーのアイコンは非表示です',
    dockHiddenTitle: 'Dock のアイコンは非表示です',
    iconHiddenDescription: '面接中は非表示で、ウィンドウは最前面に表示されます。',
    iconVisibleHint: '画面全体の共有では映ります。ステルスモードで非表示になります。',
  },

  contextReminder: {
    title: '面接の背景情報が未設定です',
    description: '応募する職種の情報がないため、提案はプロフィールだけをもとに作成されます。',
    descriptionNoProfile: '履歴書も応募職種の情報もないため、提案は一般的な内容になります。',
    noProfile:
      'アカウントに履歴書がないため、回答は一般的な内容になり、あなたの経歴を勝手に作ることもありません。ご自身の経験に沿った回答が必要な場合は、履歴書を追加してください。',
    hint: '求人票、これまでの面接のメモ、カバーレターなど、この面接に関する情報を追加すると、より的確な回答になります。',
    edit: '背景情報を追加',
    proceed: 'このまま開始',
    setTitle: '背景情報は最新ですか？',
    setDescription:
      '提案と模擬面接の質問は、アカウントに保存された背景情報に合わせて作成されます。以前の面接の内容のままだと、違う職種向けの内容になってしまいます。',
    review: '背景情報を確認',
    confirm: '最新です',
    notSet: '未設定',
  },

  permissionGate: {
    title: '権限が必要です',
    microphone: 'マイク',
    micChecking: '確認中…',
    micGranted: '許可されています',
    micBlocked: 'システム設定で許可してから「再確認」をクリックしてください',
    micRequired: '音声の取得に必要です',
    grantAccess: 'アクセスを許可',
    openSettings: '設定を開く',
    screenRecording: '画面収録',
    screenChecking: '確認中…',
    screenNeedsRelaunch: '許可されました。開始する前にアプリを再起動して反映してください',
    screenGranted: '許可されています',
    screenNotDetermined: '収録の開始時に許可を求められます',
    screenBlocked: 'システム設定で許可してから、アプリを再起動して反映してください',
    systemAudio: 'システム音声',
    systemAudioRequired: '面接官の声を聞き取るために必要です。短く小さな音を再生します。',
    systemAudioChecking:
      'テスト音を確認しています… macOS からアクセスを求められたら、許可してください。',
    systemAudioNotHeard:
      'テスト音を検出できませんでした。システム設定で許可してから「再確認」をクリックしてください。このまま開始できますが、面接官の声を聞き取れない場合があります。',
    restartApp: 'アプリを再起動',
    checking: '確認中…',
    checkAgain: '再確認',
    start: '開始',
  },

  exportToast: {
    exported: (format: string) => `面接を ${format} 形式でエクスポートしました`,
    markdown: 'Markdown',
    word: 'Word',
    openFileLabel: 'エクスポートしたファイルを開く',
    openFile: 'ファイルを開く',
    showInFolderLabel: 'エクスポートしたファイルをフォルダーで表示',
    showInFolder: 'フォルダーで表示',
    dismiss: '閉じる',
  },

  notices: {
    connecting: 'サーバーに接続しています…',
    starting: '開始しています…',
    stopping: '停止しています…',
    dismiss: '閉じる',
  },

  updateNotification: {
    available: (version: string) => `必須アップデート：v${version}`,
    availableDescription:
      'このアップデートは必須です。バックグラウンドでダウンロードされ、インストールが完了するまで一部の機能が動作しない場合があります。',
    downloading: (percent: string) => `アップデートをダウンロード中… ${percent}%`,
    downloadProgress: (transferredMb: string, totalMb: string) =>
      `${transferredMb} MB / ${totalMb} MB`,
    downloaded: (version: string) => `必須アップデートの準備完了：v${version}`,
    downloadedDescriptionMac:
      '今すぐインストールしてください。インストーラーを開き、アプリを「アプリケーション」にドラッグします。それまでは一部の機能が動作しない場合があります。',
    downloadedDescription:
      '今すぐ再起動してインストールしてください。それまでは一部の機能が動作しない場合があります。',
    openInstaller: 'インストーラーを開く',
    restartNow: '今すぐ再起動',
  },

  mock: {
    setup: {
      title: '模擬面接',
      description:
        'AI が質問し、あなたが声に出して答えます。エクスポートしない限り何も保存されません。',
      start: '模擬面接を開始',
      starting: '開始しています…',
      seniority: 'レベル',
      seniorityOptions: {
        junior: 'ジュニア',
        mid: 'ミドル',
        senior: 'シニア',
        staff: 'スタッフ級以上',
      },
      questions: '質問数',
      questionOption: (count: number, minutes: number) => `${count} 問、約 ${minutes} 分`,
      difficulty: '難易度',
      difficultyOptions: {
        easy: {
          label: 'ウォームアップ',
          description: '問われることが一つだけの、わかりやすい質問です。',
        },
        standard: {
          label: '標準',
          description: '一般的な面接官が実際にする質問です。',
        },
        hard: {
          label: '難しい',
          description: 'トレードオフや例外的なケースを深く掘り下げる質問です。',
        },
      },
      languageDescription: '面接官が質問する言語、文字起こしの言語、フィードバックの言語です。',
      estimate: (minutes: number) => `通常は約 ${minutes} 分です。`,
      unlimited: 'サブスクリプションで無制限です。',
      covers: (minutes: number) => `無料時間で約 ${minutes} 分利用できます。`,
      endsEarly: '無料時間がなくなるとセッションは終了しますが、レポートは受け取れます。',
    },

    session: {
      heading: '模擬面接セッション',
      starting: '開始しています…',
      generating: '次の質問を考えています…',
      evaluating: '考えています…',
      scoring: '面接を採点しています…',
      stopping: '面接を終了しています…',
      speaking: '面接官が話しています。質問の再生中はマイクがオフです。',
      readThenReady: '質問を読んでください。準備ができた時点から回答を記録します。',
      listening: '聞いています…',
      ready: '準備できました',
      doneAnswering: '回答終了',
      doneAnsweringTooltip: '回答を送信して次へ進みます',
      toggleHints: 'ライブ提案の切り替え',
      hintsOn: 'ライブ提案：オン',
      hintsOff: 'ライブ提案：オフ',
      hintsOnHint: 'ライブアシスタントならどう答えるかを表示します',
      hintsOffHint: '提案なしで練習',
      endInterview: '面接を終了',
      howTo: (done: string) =>
        `本番と同じように声に出して答えてください。終わったら「${done}」を押します。長く黙っていても回答は送信されます。`,
      pausing: '話を続けないと送信されます。残り秒数：',
      nothingHeard: '声が聞こえません。マイクを確認してください。スキップまで：',
      notHearing: '接続が切れたため再接続しています。今話した内容は認識されない可能性があります。',
      microphoneLost: 'マイクからの入力が止まりました。接続を確認してください。',
      endTitle: '面接を終了しますか？',
      endScored: 'ここまでの回答がすぐに採点されます。残りの質問には戻れません。',
      endEmpty: 'まだ何も回答していないため、レポートは作成されません。',
      endWhileScoring: 'レポートはまだ作成中です。今終了すると、回答は残りますが採点されません。',
      keepGoing: '続ける',
      startFailed: '模擬面接を開始できませんでした',
      startingPage: '模擬面接を開始しています…',
    },

    report: {
      heading: '模擬面接レポート',
      verdictExcellent: '優秀',
      verdictStrong: '良好',
      verdictDeveloping: '発展途上',
      verdictNeedsWork: '要改善',
      scoreFailed: (reason: string) =>
        `総合スコアを算出できませんでした（${reason}）。回答は下に表示されており、エクスポートも可能です。`,
      scoreAgain: 'もう一度採点',
      scoring: '採点中…',
      overallScore: '総合スコア',
      strengths: '強み',
      gaps: '改善点',
      nothingNoted: '特に指摘はありません。',
      perQuestion: '質問ごとの詳細',
      yourAnswer: 'あなたの回答',
      noAnswerRecorded: '（回答の記録なし）',
      score: 'スコア',
      strongerAnswer: 'より良い回答',
      saveAsWord: 'Word で保存',
      saveAsMarkdown: 'Markdown で保存',
      exportFailed: 'レポートをエクスポートできませんでした',
      practiseAgain: 'もう一度練習',
      done: '完了',
    },
  },

  mainRoute: {
    redirectingToLogin: 'ログイン画面に移動しています…',
    authenticating: '認証しています…',
    awaitingFirstQuestion: {
      title: '最初の質問を待っています…',
      starting: '面接を開始しています…',
      description:
        '面接官が質問するとすぐにここに提案が表示されます。面接中に便利なショートカット：',
      interviewerUnheard:
        'あなたの声は聞こえていますが、面接官の声がまだ聞こえません。通話の音声がこのパソコンから出ているか確認してください。',
    },
  },

  documentation: {
    intro: (appName: string) =>
      `${appName} は、リアルタイムの提案と画面内容にもとづくコードの提案で面接をサポートする AI アシスタントです。`,
    docsLead: '詳しいドキュメントは ',
    docsLinkText: (domain: string) => `${domain}/docs`,
    docsTrailing: ' をご覧ください。アプリ内のどこでも Cmd/Ctrl+K を押すと操作を検索できます。',

    lostWindow: {
      title: 'ウィンドウを見失いましたか？',
      body: (appName: string) =>
        `ステルスモードでは、画面共有中に見えないよう ${appName} がタスクバーと macOS の Dock から消えます。そのため、最小化したウィンドウにはクリックできるボタンがありません。その場合は ${appName} をもう一度起動してください。2 つ目が起動するのではなく、このウィンドウが再表示されます。ステルスモード以外では、「ライブ面接中はタスクバーのアイコンを隠す」をオンにしていない限り、通常どおりタスクバーのボタンと Dock のアイコンが表示されます。`,
    },

    language: {
      title: '別の言語で面接する',
      oneSetting:
        'ひとつの設定でセッション全体が決まります。通話を文字起こしする音声モデル、提案の言語、エクスポートするレポートの言語です。コントロールバーの言語ボタン、設定画面、模擬面接の設定ダイアログのどこからでも変更でき、どれも同じ設定を変更します。',
      supported: (count: number) => `${count} 言語に対応しています：`,
      midInterview:
        '面接中でも変更できます。提案は次の回答からすぐに切り替わります。音声認識は再接続するため少し時間がかかり、その瞬間に話している文は文字起こしで途切れることがあります。',
      textOnly:
        '模擬面接では、設定ダイアログで「テキストのみ」と表示された言語には音声がありません。その場合、面接官は質問を読み上げずに文字で表示します。回答は引き続き声に出して行い、採点は変わりません。',
      appLanguageTitle: 'アプリには独自の言語設定があります',
      appLanguageBody:
        '上の言語は面接の言語です。アプリ自体の表示言語（ボタン、見出し、メッセージ）は設定画面にある別の設定で、初回セットアップで最初に尋ねる項目でもあります。一方からもう一方が推測されることはありません。たとえば、ロシア語を話す人が英語で面接を受けるなら、文字起こしは英語、アプリはロシア語が適しています。',
    },

    microphone: {
      title: '面接中にマイクを変更する',
      body: '面接中もコントロールバーのマイクボタンは使用できます。ヘッドセットの電池が切れたり、外れたり、最初から違うデバイスだったりした場合は、アシスタントを停止せずにそこで別のマイクを選んでください。停止すると、文字起こしと提案も消えてしまいます。',
      immediate:
        '変更はすぐに反映され、文字起こしも止まらないので、何も途切れません。選んだデバイスを開けない場合（外れている、ほかのアプリが使用中など）は、以前のマイクのまま面接が続き、アプリがそのことを知らせます。',
    },

    suggestionStyle: {
      title: 'ヒントのみと全文',
      body: '既定はヒントのみです。各提案は 1 行の見出しとキーワードで届くので、ひと目で把握して話し続けられます。全文は回答を話す言葉どおりに書き出します。読む量は増えますが、その場で考える部分は減ります。',
      switching: (combo: string) =>
        `コントロールバー、設定画面、または ${combo} で切り替えられます。${combo} はステルスモードでも使えます。すでに表示されている提案は生成時のスタイルのままで、次の提案から変わります。`,
    },

    settings: {
      title: '設定の場所',
      accountLabel: 'アカウント',
      accountBody:
        'には、あなた自身の情報（面接で名乗る名前、提案のもとになるプロフィールや履歴書、応募するポジションの背景情報）が入っています。パスワード、プラン、お支払いはウェブサイトのアカウントで管理し、ここから開けます。',
      configurationLabel: '設定',
      configurationBody:
        'には、面接の進め方（アプリの言語、マイクとそのテスト、面接の言語、提案のスタイル）が入っています。保存の操作は不要で、変更はすぐに反映されます。',
      both: 'どちらも左のナビゲーションバーと Cmd/Ctrl+K パレットから開けます。新しくインストールした場合は、初回起動時にひととおり案内されます。',
    },

    hotkeys: 'ショートカット',
  },

  payment: {
    title: 'サブスクリプション',
    historyLink: 'お支払い履歴',

    buy: {
      extend: '延長',
      opening: '開いています…',
      checkoutOnWeb: '購入手続きはブラウザで開きます。アカウントを確認してから続けてください。',
      openFailed: 'ブラウザを開けませんでした。',
      features: {
        unlimited: 'ライブ面接と模擬面接が無制限',
        model: '最も高性能な AI モデル',
        noRenewal: 'プリペイド（自動更新なし）',
      },
      currentPlan: '現在のプラン',
      subscribedUntil: (plan: string, date: string) => `${plan}（${date} まで）`,
      daysLeft: (days: number) => `残り ${days} 日`,
      freePlan: '無料プラン',
      freeLeft: (duration: string) => `Lite モデルでの面接は残り ${duration} です。`,
      freeUsedUp:
        '無料時間を使い切りました。面接を続けるにはサブスクリプションに登録してください。',
      duration: (hours: number, minutes: number) => {
        const parts: string[] = [];
        if (hours) parts.push(`${hours} 時間`);
        if (minutes) parts.push(`${minutes} 分`);
        return parts.join(' ') || '0 分';
      },
      loadingPlans: 'プランを読み込んでいます…',
      mostPopular: '一番人気',
      planDescriptions: {
        monthly: 'Max モデルで 1 か月間面接し放題',
        quarterly: 'Max モデルで 3 か月間面接し放題',
        yearly: 'Max モデルで 1 年間面接し放題',
      },
      perMonth: ' / 月',
      billedAs: (price: number, months: number) => `$${price} を一括払い（${months} か月分）`,
      save: (percent: number) => `${percent}% お得`,
      prepaid: '暗号資産で一括払い。パスが自動更新されることはありません。',
      refundPrompt: '返金をご希望ですか？',
      refundContact: 'サポートに連絡',
      extends:
        'サブスクリプションは有効です。新しいパスの期間は、現在の終了日のあとに追加されます。',
      buy: '選択',
    },

    errors: {
      getPlans: 'プランを取得できませんでした',
    },
  },

  settingsToasts: {
    saveMicrophoneFailed: '選択したマイクを保存できませんでした',
    microphoneSwapFailed: '保存しましたが、面接では以前のマイクを使用中です',
    microphoneSwapFailedHint:
      'デバイスが接続されているか確認し、アシスタントを停止してもう一度開始してください。',
    saveLanguageFailed: '面接の言語を保存できませんでした',
    languageHalfApplied: '提案の言語は切り替わりました。文字起こしはまだ再接続中です',
    languageHalfAppliedHint:
      '再試行を続けています。復旧しない場合は、アシスタントを停止してもう一度開始してください。',
    saveSuggestionModeFailed: '提案モードを保存できませんでした',
    saveMockHintsFailed: 'ライブ提案の設定を保存できませんでした',
    saveHideTaskbarFailed: 'タスクバーの設定を保存できませんでした。もう一度お試しください。',
    saveAllowScreenCaptureFailed:
      '画面キャプチャの設定を保存できませんでした。もう一度お試しください。',
    saveLiveOpacityFailed: 'ライブ面接中の不透明度を保存できませんでした。もう一度お試しください。',
    saveUiLanguageFailed: 'アプリの言語を保存できませんでした',
  },

  assistant: {
    cannotReachServer: 'サーバーに接続できません。接続を確認してもう一度お試しください。',
    microphoneUnavailable:
      'マイクを開けませんでした。接続と許可を確認し、ほかのアプリが使用していないか確かめてください。',
    mockRunning: 'ライブアシスタントを開始する前に模擬面接を終了してください。',
    stoppedUncleanly: 'アシスタントは停止しましたが、一部が正常に終了しませんでした',
    stoppedUncleanlyHint: '文字起こしや提案が届き続ける場合は、アプリを再起動してください。',
    startFailed: 'アシスタントを開始できませんでした',
    stopFailed: 'アシスタントを停止できませんでした',
    screenCaptureTimedOut: '画面キャプチャがタイムアウトしました。もう一度お試しください。',
  },

  creditGate: {
    tooLow: '開始するための無料時間が足りません',
    outOfCredits: '無料時間を使い切ったため、セッションを終了しました',
    outOfCreditsHint: 'サブスクリプションに登録すると面接し放題です。',
    replaced: 'このアカウントで新しい面接が開始されたため、この面接は終了しました',
    replacedHint: '1 つのアカウントで同時に行える面接は 1 つだけです。',
    lowBalance: (minutes: number) => `無料時間は残り約 ${minutes} 分です`,
    lowBalanceHint: '無料時間がなくなるとセッションは終了します。',
    tooLowHint:
      'セッションには 1 分以上必要です。サブスクリプションに登録すると Max モデルで面接し放題です。',
    subscribe: 'プランを見る',
  },

  subscriptionExpiry: {
    endingSoon: (days: number) => `サブスクリプションはあと ${days} 日で終了します`,
    endingSoonHint:
      '引き続き面接し放題で使うには、新しいパスを購入してください。期間は現在の終了日のあとに追加されます。',
    ended: 'サブスクリプションが終了しました',
    endedHint: '今後の面接は、Lite モデルで無料時間を使用します。',
  },

  trialNotice: {
    freeTierLead: '無料プラン：',
    freeTier: 'Lite',
    freeTierTail: ' モデルで 15 分の面接（全機能付き）。',
    sotaLead: 'サブスクリプションに登録すると、',
    sota: 'Max',
    sotaTail: ' モデルで面接し放題。',
  },
};

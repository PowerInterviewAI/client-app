/**
 * Korean.
 *
 * Typed as `Translation`, so a missing or misspelled key is a build error. Dashes are hyphens, as
 * in every locale here. The register is the polite 합니다/하세요 style Korean software uses, with
 * plain noun phrases for buttons and labels. Korean does not inflect nouns for number.
 */
import type { Translation } from './en';

export const ko: Translation = {
  common: {
    cancel: '취소',
    close: '닫기',
    back: '뒤로',
    continue: '계속',
    finish: '완료',
    retry: '다시 시도',
    view: '보기',
    loading: '불러오는 중…',
    withCombo: (label: string, combo: string) => `${label} (${combo})`,
  },

  uiLanguageField: {
    label: '앱 언어',
    description: '버튼, 메뉴, 메시지의 언어입니다. 면접 언어와는 따로 설정합니다.',
  },

  onboarding: {
    firstRunEyebrow: (appName: string) => `${appName} 시작하기`,
    guideEyebrow: '설정 가이드',
    progress: (current: number, total: number, label: string) =>
      `${total}단계 중 ${current}단계 · ${label}`,

    steps: {
      uiLanguage: {
        label: '앱 언어',
        title: '앱을 어떤 언어로 사용하시겠어요?',
        description:
          '가장 편하게 읽을 수 있는 언어를 고르세요. 나머지 설정도 이 언어로 진행됩니다.',
      },
      profile: {
        label: '프로필',
        title: '자기소개를 해 주세요',
        description:
          '제안은 회원님의 경력을 바탕으로 작성됩니다. 선택 사항이며, 입력하지 않으면 답변이 일반적인 내용으로 작성됩니다.',
      },
      context: {
        label: '채용 정보',
        title: '어떤 직무의 면접인가요?',
        description:
          '선택 사항입니다. 채용 공고를 붙여 넣으면 해당 직무에 맞춘 답변을 받을 수 있습니다.',
      },
      language: {
        label: '언어',
        title: '면접 언어 선택',
      },
      microphone: {
        label: '마이크',
        title: '마이크 선택',
        description: '말할 때 사용할 마이크를 고르고 테스트하세요.',
      },
      mode: {
        label: '제안',
        title: '제안을 어떤 형식으로 볼까요?',
      },
      mockHints: {
        label: '모의 면접',
        title: '모의 면접에서 실시간 제안을 볼까요?',
      },
      zoom: {
        label: '크기',
        title: '읽기 편한가요?',
      },
    },

    blocked: {
      accountUnreachable: '계정에 연결할 수 없어 여기에 입력한 내용은 아직 저장할 수 없습니다.',
    },

    loadingAccount: '계정을 불러오는 중…',
    accountUnreachable:
      '계정에 연결할 수 없습니다. 연결이 돌아올 때까지 여기에 입력한 내용은 저장되지 않습니다.',

    skip: '지금은 건너뛰기',
    skipTooltip: '나중에 설정 화면의 “설정 가이드”에서 다시 진행할 수 있습니다',

    allSet: '모든 준비가 끝났습니다',
    profileNotSavedOnSkip:
      '초기 설정을 건너뛰었지만 프로필은 저장되지 않았습니다. 계정 화면에서 다시 시도하세요.',
    completionNotRecorded:
      '초기 설정을 건너뛴 것을 기록하지 못했습니다. 다음에 다시 안내될 수 있습니다.',
    saveProfileFailed: '프로필을 저장하지 못했습니다',
    finishFailed: '설정을 저장하지 못했습니다. 연결을 확인하고 다시 시도하세요.',
  },

  configuration: {
    title: '설정',
    sections: {
      general: '일반',
      interview: '면접',
      display: '표시',
      window: '창 및 개인정보 보호',
      help: '도움말',
    },
    setupGuide: {
      title: '설정 가이드',
      description: '이 페이지의 모든 항목과 프로필을 한 단계씩 살펴봅니다.',
      action: '가이드 시작',
    },
    logs: {
      title: '로그',
      description:
        '지원 요청 시 첨부하는 앱 로그 파일입니다. 앱의 동작만 기록하며, 대화 내용은 절대 기록하지 않습니다.',
      action: '폴더 열기',
      failed: '로그 폴더를 열 수 없습니다.',
    },
    hotkeys: {
      title: '키보드 단축키',
      description: '면접 중 앱을 건드리지 않고 사용할 수 있는 모든 기능입니다.',
    },
  },

  auth: {
    fields: {
      email: '이메일',
      password: '비밀번호',
      username: '사용자 이름',
      confirmPassword: '비밀번호 확인',
      newPassword: '새 비밀번호',
      confirmNewPassword: '새 비밀번호 확인',
      verificationCode: '인증 코드',
      resetCode: '재설정 코드',
    },

    signIn: {
      title: '로그인',
      description: (appName: string) => `계정으로 ${appName}에 로그인하세요`,
      submit: '로그인',
      submitting: '로그인 중…',
      rememberMe: '로그인 상태 유지',
      noAccount: '계정이 없으신가요? 계정 만들기',
      forgotPassword: '비밀번호를 잊으셨나요?',
    },

    signup: {
      title: '계정 만들기',
      description: (appName: string) => `${appName} 계정을 새로 만드세요`,
      sendCode: '코드 보내기',
      sending: '보내는 중…',
      haveAccount: '이미 계정이 있으신가요? 로그인',
      codeNotice: (email: string) =>
        `${email}에 아직 계정이 없다면 인증 코드를 보냈습니다. 아래에 붙여 넣으세요. 이미 계정이 있다면 로그인 방법을 안내하는 메일을 보냈습니다. 1분이 지나도 오지 않으면 스팸함을 확인해 주세요.`,
      verify: '인증',
      verifying: '인증 중…',
      changeEmail: '이메일 변경',
      resendCode: '코드 다시 보내기',
      requestResent: '요청을 다시 보냈습니다.',
      resendFailed: '다시 보내지 못했습니다.',
      create: '계정 만들기',
      creating: '만드는 중…',
      sendCodeFailed: '인증 코드를 보내지 못했습니다. 다시 시도하세요.',
      invalidCode: '인증 코드가 올바르지 않거나 만료되었습니다.',
      succeeded: '계정을 만들었습니다. 로그인하세요.',
      failed: '가입하지 못했습니다. 다시 시도하세요.',
    },

    reset: {
      title: '비밀번호 재설정',
      description: (appName: string) => `${appName} 계정의 새 비밀번호를 설정하세요`,
      sendResetCode: '재설정 코드 보내기',
      sending: '보내는 중…',
      backToSignIn: '로그인으로 돌아가기',
      codeNotice: (email: string) =>
        `${email} 계정이 있다면 재설정 코드를 보냈습니다. 아래에 붙여 넣으세요. 코드는 한 번만 사용할 수 있으며, 만료 시간은 메일에 적혀 있습니다. 1분이 지나도 오지 않으면 스팸함을 확인해 주세요.`,
      verify: '인증',
      verifying: '인증 중…',
      changeEmail: '이메일 변경',
      resendCode: '코드 다시 보내기',
      codeResent: '재설정 코드를 다시 보냈습니다.',
      resendFailed: '재설정 코드를 다시 보내지 못했습니다.',
      signsYouOut: '새 비밀번호를 설정하면 모든 기기에서 로그아웃됩니다.',
      setNewPassword: '새 비밀번호 설정',
      saving: '저장 중…',
      done: '비밀번호 재설정 완료',
      startOver: '처음부터 다시',
      sendFailed: '재설정 코드를 보내지 못했습니다. 다시 시도하세요.',
      verifyFailed: '재설정 코드를 확인하지 못했습니다.',
      succeeded: '비밀번호를 재설정했습니다. 새 비밀번호로 로그인하세요.',
      failed:
        '비밀번호를 재설정하지 못했습니다. 코드가 만료되었을 수 있습니다 - 새 코드를 요청하세요.',
    },

    passwordsDoNotMatch: '비밀번호가 일치하지 않습니다',
    nameRequired: '이름을 입력하세요.',

    passwordHint: '8자 이상 입력하세요.',

    passwordTooLong: '비밀번호가 너무 깁니다. 더 짧게 입력해 주세요.',

    invalidEmail: '올바른 이메일 주소를 입력해 주세요.',

    errors: {
      sendCodeFailed: '인증 코드를 보내지 못했습니다',
      invalidCode: '인증 코드가 올바르지 않거나 만료되었습니다',
      loginFailed: '로그인하지 못했습니다',
      signupFailed: '가입하지 못했습니다',
      logoutFailed: '로그아웃하지 못했습니다',
      sendResetCodeFailed: '비밀번호 재설정 코드를 보내지 못했습니다',
      invalidResetCode: '재설정 코드가 올바르지 않거나 만료되었습니다',
      resetFailed: '비밀번호를 재설정하지 못했습니다',
    },
  },

  home: {
    welcome: (firstName: string) => `${firstName}님, 다시 오신 것을 환영합니다`,
    welcomeAnonymous: '다시 오신 것을 환영합니다',
    subtitle: 'AI 면접관과 연습하거나, 실제 통화 중에 실시간으로 도움을 받으세요.',

    mock: {
      title: '모의 면접 시작',
      ready: 'AI가 질문하면 소리 내어 답하고, 마지막에 점수가 담긴 리포트를 받습니다.',
      unsupported:
        '이 서버에서는 아직 사용할 수 없습니다. 앱을 업데이트하거나 나중에 다시 시도하세요.',
      liveRunning: '먼저 실시간 어시스턴트를 중지하세요 - 두 기능은 마이크를 함께 쓸 수 없습니다.',
      unaffordable: '무료 시간이 부족합니다. 계속 연습하려면 구독하세요.',
    },

    live: {
      title: '실시간 어시스턴트 시작',
      resumeTitle: '면접으로 돌아가기',
      ready: '실제 면접 내용을 실시간으로 받아 적고 답변을 제안합니다.',
      running: '실시간 어시스턴트가 이미 실행 중입니다.',
      mockRunning: '먼저 모의 면접을 끝내세요 - 두 기능은 마이크를 함께 쓸 수 없습니다.',
      unaffordable: '무료 시간이 부족합니다. 계속 면접을 보려면 구독하세요.',
    },

    planLabel: '요금제',
    planUnavailable: '확인할 수 없음',
    subscribe: '구독',

    signOutFailed: '로그아웃하지 못했습니다',
  },

  account: {
    title: '계정',
    signedInAs: '로그인 계정',
    web: {
      title: '비밀번호 및 결제',
      body: '비밀번호 변경과 결제 내역 확인은 웹사이트의 계정에서 할 수 있습니다. 브라우저에서 열리며, 그곳에서 계정을 확인한 뒤 계속합니다.',
      changePassword: '비밀번호 변경',
      manage: '계정 열기',
    },
    loadFailed: '저장된 정보를 불러오지 못했습니다. 수정하기 전에 다시 연결하세요.',
    save: '변경 사항 저장',
    saving: '저장 중…',
    saved: '계정 정보를 저장했습니다',
    saveFailed: '계정 정보를 저장하지 못했습니다',
  },

  profileFields: {
    fullName: '이름',
    fullNamePlaceholder: '면접에서 사용하는 이름',
    fullNameFallback: (name: string) => `선택 사항 - 비워 두면 “${name}” 이름을 사용합니다`,
    profile: '프로필',
    profileKinds: '이력서, 경력기술서, LinkedIn 등',
    profilePlaceholder:
      '이력서, LinkedIn 프로필 또는 짧은 자기소개를 붙여 넣으세요. 제안은 이 내용을 바탕으로 작성되므로 자세할수록 회원님다운 답변이 나옵니다.',
    context: '배경 정보',
    contextKinds: '채용 공고, 이전 대화 내용, 자기소개서 등',
    contextPlaceholder: '채용 공고, 직무 요건 등 준비 중인 면접에 관한 내용을 붙여 넣으세요.',
    limitReached: (max: number) =>
      `글자 수 제한(${max.toLocaleString('ko-KR')}자)에 도달했습니다. 초과한 내용은 추가되지 않았습니다.`,
    charactersLeft: (remaining: number) => `${remaining.toLocaleString('ko-KR')}자 남음`,
  },

  microphoneField: {
    label: '마이크',
    noDevices: '마이크가 감지되지 않았습니다. 연결하면 여기에 표시됩니다.',
    selectPlaceholder: '마이크 선택',
    lookingPlaceholder: '마이크를 찾는 중…',
    test: '테스트',
    stopTest: '테스트 중지',
    openFailed:
      '이 마이크를 열 수 없습니다. 연결되어 있는지, 다른 앱이 사용 중이지 않은지 확인하세요.',
    notConnected: (deviceName: string) =>
      `“${deviceName}” 마이크의 연결이 끊어졌습니다. 다른 마이크를 고르세요.`,
    saySomething: '말해 보세요 - 말하는 동안 막대가 움직여야 합니다.',
    runningHint: '면접에서 이 마이크를 사용 중입니다. 면접이 끝나면 테스트할 수 있습니다.',
    testHint:
      '면접 전에 테스트하세요 - 소리를 받지 못하는 마이크는 겉보기에 조용한 방과 구별되지 않습니다.',
  },

  micLevelMeter: {
    label: '마이크 입력 레벨',
    hearing: '소리 감지 중',
    silent: '무음',
  },

  startSteps: {
    stepOf: (current: number, total: number) => `${total}단계 중 ${current}단계`,
  },

  micCheck: {
    title: '마이크 확인',
    description: '문장을 소리 내어 읽어 주세요. 목소리가 들리면 바로 면접이 시작됩니다.',
    descriptionAnySentence:
      '한두 문장을 소리 내어 말해 주세요. 목소리가 들리면 바로 면접이 시작됩니다.',
    microphone: '마이크',
    systemDefault: '시스템 기본값',
    readAloud: '소리 내어 읽기',
    getReady: '잠시만요, 준비 중입니다…',
    readNow: '이제 소리 내어 읽어 주세요',
    heardLabel: '인식된 말:',
    checkMic: '마이크에 목소리가 들어옴',
    checkLanguage: (language: string) => `${language} 음성이 인식됨`,
    wordsDontMatch: (language: string) =>
      `말은 들리지만 문장과 일치하지 않습니다. 면접에서 쓸 언어가 ${language}인가요?`,
    passedDoubt: (language: string) =>
      `목소리는 들렸지만 문장과 일치하지 않았습니다. 면접에서 쓸 언어가 ${language}인가요?`,
    changeLanguage: '언어 변경',
    startInterview: '면접 시작',
    change: '변경',
    sayAnything: (language: string) =>
      `면접 언어(${language})로 아무 말이나 해 주세요. 짧은 자기소개도 좋습니다.`,
    passed: '목소리가 잘 들립니다',
    noSound: '이 마이크에서 소리가 들어오지 않습니다.',
    noWords:
      '소리는 들리지만 아직 단어가 인식되지 않습니다. 조금 더 가까이에서 말하고 면접 언어를 확인해 주세요.',
    timedOut: '단어가 인식되지 않았습니다. 마이크와 언어를 확인한 뒤 다시 시도해 주세요.',
    failed: '마이크 확인을 시작할 수 없습니다.',
    unreachable: '서버에 연결할 수 없습니다. 인터넷 연결을 확인한 후 다시 시도하세요.',
    tryAgain: '다시 시도',
    starting: '시작하는 중…',
    skip: '확인 없이 시작',
    startAnyway: '그래도 시작',
    skipWarning:
      '아직 목소리가 들리지 않았습니다. 마이크가 잘못 선택되었다면 앱에서도 답변이 들리지 않습니다.',
    skipWarningNoWords:
      '소리는 들리지만 아직 단어가 인식되지 않았습니다. 마이크가 잘못 선택되었다면 앱에서도 답변이 들리지 않습니다.',
    fix: {
      title: '해결 방법',
      pickOther:
        '위에서 다른 마이크를 선택하세요. 보통 헤드셋 이름이 붙은 마이크입니다. 말할 때 막대가 움직이는지 확인하세요.',
      unmute: '헤드셋이나 마이크가 스위치나 버튼으로 음소거되어 있지 않은지 확인하세요.',
      systemWindows:
        'Windows 소리 설정에서 입력 장치를 확인하고, 볼륨이 0으로 되어 있지 않은지 살펴보세요.',
      systemMac: 'macOS 사운드 설정에서 입력 장치를 선택하고 말할 때 레벨이 움직이는지 확인하세요.',
      systemOther:
        '시스템 소리 설정에서 입력 장치를 확인하고, 볼륨이 0으로 되어 있지 않은지 살펴보세요.',
      replug: 'USB 또는 블루투스 헤드셋을 뽑았다가 다시 연결한 다음 다시 선택하세요.',
      openSettings: '소리 설정 열기',
    },
  },

  micUnheard: {
    title: '한동안 목소리가 들리지 않았습니다',
    hintNoSound:
      '마이크에 소리가 들어오지 않습니다. 답변하고 있었다면 음소거되어 있지 않은지 확인하거나 다른 마이크를 선택하세요.',
    hintNoWords:
      '마이크에 소리는 들어오지만 말소리가 인식되지 않습니다. 답변하고 있었다면 마이크에 더 가까이 말하거나 다른 마이크를 선택하세요.',
    stealthHint: (combo: string) => `${combo} 키로 스텔스 모드를 끄고 마이크를 바꾸세요.`,
    change: '마이크 변경',
  },

  suggestionModeField: {
    label: '제안 스타일',
    hintOnly: '힌트형',
    hintOnlyDescription: '한눈에 읽히는 제목과 키워드입니다. 권장 설정입니다.',
    fullSentences: '문장형',
    fullSentencesDescription: '실제로 말하듯 문장으로 다 쓴 답변입니다.',
    switchHint: (combo: string) => `면접 중에도 컨트롤 바나 ${combo} 키로 바꿀 수 있습니다.`,
  },

  zoomField: {
    label: '화면 크기',
    smaller: '작게',
    larger: '크게',
    reset: '초기화',
    description: (combo: string) =>
      `앱 전체의 크기를 조절합니다. ${combo} 키로도 조절할 수 있습니다.`,
  },

  hideTaskbarField: {
    label: '실시간 면접 중 작업 표시줄 아이콘 숨기기',
    description:
      '창을 항상 맨 위에 둡니다(macOS에서는 Dock 아이콘도 숨겨집니다). 최소화할 수 없습니다 - 창을 잃어버리면 앱을 다시 실행하세요.',
  },
  hideFromCaptureField: {
    label: '화면 캡처에서 창 숨기기',
    description: '화면 공유와 녹화에서 앱 창이 보이지 않도록 합니다. 스텔스 모드에도 적용됩니다.',
  },
  liveOpacityField: {
    label: '실시간 면접 불투명도',
    description: (combo: string) =>
      `실시간 면접 중 창이 비쳐 보이는 정도입니다. 스텔스 모드는 불투명도를 따로 쓰며 ${combo} 키로 단계를 바꿉니다.`,
    lower: '더 투명하게',
    higher: '더 불투명하게',
    current: (value: string) => `실시간 면접 불투명도: ${value}`,
  },
  mockHintsField: {
    label: '모의 면접에서 실시간 제안 표시',
    description: '각 질문 옆에 어시스턴트의 답변을 보여 주어 내 답변과 비교할 수 있습니다.',
  },

  languageField: {
    label: '면접 언어',
    textOnly: '텍스트만',
    reconnectFailed:
      '제안 언어는 바뀌었지만 음성 인식은 아직 다시 연결하는 중입니다. 계속 연결되지 않으면 어시스턴트를 중지했다가 다시 시작하세요.',
    description: '음성을 인식하는 언어이자 제안이 작성되는 언어입니다.',
    noVoiceNotice:
      '면접관이 질문을 읽어 주는 대신 글로 보여 줍니다. 답변은 여전히 소리 내어 하며 채점 방식은 같습니다.',
  },

  hotkeys: {
    dialogTitle: '키보드 단축키',
    dialogDescription: '면접 중 앱을 건드리지 않고 사용할 수 있는 모든 기능입니다.',

    groups: {
      general: '일반',
      window: '창 관리',
      panels: '패널 스크롤',
      triggered: '요청형 제안',
    },

    keys: {
      StopAll: {
        title: '모두 중지',
        description:
          '어시스턴트를 중지하고 스텔스 모드를 종료합니다. 모의 면접에서는 종료하기 전에 확인합니다.',
      },
      ToggleStealth: {
        title: '스텔스 모드 켜기/끄기',
        description:
          '실시간 면접 중 창을 클릭이 통과하는 오버레이로 바꾸고 작업 표시줄에서 숨깁니다. 같은 키를 누르면 다시 나타납니다.',
      },
      StealthOpacity: {
        title: '스텔스 모드 불투명도',
        description: '스텔스 모드의 창 불투명도를 단계별로 바꿉니다',
      },
      ToggleSuggestionMode: {
        title: '힌트형 / 문장형',
        description:
          '제안을 힌트형(한눈에 읽는 제목과 키워드)과 문장형 사이에서 전환합니다. 스텔스 모드에서도 작동합니다.',
      },
      PlaceWin: {
        title: '창 배치',
        description: '창을 모서리, 가장자리 또는 가운데에 배치합니다',
      },
      MoveWin: { title: '창 이동', description: '지정한 방향으로 창을 이동합니다' },
      ResizeWin: {
        title: '창 크기 조절',
        description: '지정한 방향으로 창 크기를 조절합니다',
      },
      ZoomInOutReset: {
        title: '확대/축소/초기화',
        description: '화면 배율을 조절하거나 초기화합니다',
      },
      ScrollLiveSuggestionPanel: {
        title: '실시간 패널 스크롤',
        description: '실시간 제안 패널을 아래, 위 또는 끝으로 스크롤합니다',
      },
      ScrollActionSuggestionPanel: {
        title: '요청형 패널 스크롤',
        description: '요청형 제안 패널을 아래, 위 또는 끝으로 스크롤합니다',
      },
      Capture: {
        title: '화면 캡처',
        description: '요청형 제안에 사용할 스크린샷을 찍습니다',
      },
      ClearCaptures: { title: '캡처 지우기', description: '찍은 스크린샷을 지웁니다' },
      TriggerWithoutCaptures: {
        title: '제안 요청',
        description: '대기 중인 캡처에 답하고, 없으면 대화에 답합니다',
      },
      TriggerWithCaptures: {
        title: '캡처 포함 제안 생성',
        description: '스크린샷을 참고해 제안을 생성합니다. 캡처가 없으면 먼저 한 장 찍습니다.',
      },
    },
  },

  inputPassword: {
    show: '비밀번호 표시',
    hide: '비밀번호 숨기기',
  },

  titlebar: {
    openCommandPalette: '명령 팔레트 열기',
    searchActions: '작업 검색',
    unavailableDuringInterview: '면접 중에는 사용할 수 없습니다',
    menu: '메뉴',
    minimize: '최소화',
    maximize: '최대화',
    close: '닫기',
  },

  titlebarMenu: {
    home: '홈',
    account: '계정',
    configuration: '설정',
    documentation: '도움말',
    language: '앱 언어',
    lightMode: '라이트 모드',
    darkMode: '다크 모드',
    theme: '테마',
    systemMode: '시스템 설정 따르기',
    signOut: '로그아웃',
  },

  commandPalette: {
    title: '명령 팔레트',
    description: '작업, 페이지 또는 설정을 검색하세요.',
    searchPlaceholder: '작업 검색…',
    empty: '일치하는 작업이 없습니다.',
    groups: {
      goTo: '이동',
      session: '세션',
      app: '앱',
    },
    home: '홈',
    account: '계정',
    configuration: '설정',
    subscribe: '구독',
    startMock: '모의 면접 시작',
    startLive: '실시간 어시스턴트 시작',
    switchToFullSentence: '문장형으로 전환',
    switchToHintOnly: '힌트형으로 전환',
    documentation: '도움말',
    hotkeys: '키보드 단축키',
    switchToLight: '라이트 모드로 전환',
    switchToDark: '다크 모드로 전환',
    signOut: '로그아웃',
  },

  controlPanel: {
    stop: '중지',
    stopTooltip: '어시스턴트 중지',
    stopRunningHint: '세션을 끝내고 저장 여부를 물은 뒤 홈으로 돌아갑니다',
    stopIdleHint: '실행 중인 세션이 없습니다 - 홈 화면에서 면접을 시작하세요',
    stopTransientHint: '세션이 실행되면 사용할 수 있습니다',

    checks: {
      configUnavailable:
        '저장된 설정을 불러오지 못했습니다. 다시 연결하는 중입니다 - 잠시 후 다시 시도하세요.',
      deviceNotFound: (deviceName: string) => `“${deviceName}” 오디오 입력 장치를 찾을 수 없습니다`,
    },
    startFailed: '어시스턴트를 시작하지 못했습니다',

    /** The live connection and microphone indicator on the control bar. */
    signal: {
      listening: '듣는 중',
      reconnecting: '다시 연결 중…',
      micLost: '마이크 끊김 - 복구 중…',
      systemLost: '통화 오디오 끊김 - 복구 중…',
      bothLost: '오디오 끊김 - 복구 중…',
      mic: '내 마이크',
      system: '면접관(통화 오디오)',
      inputConnected: '연결됨',
      inputReconnecting: '다시 연결 중…',
      inputLost: '오디오 없음 - 복구 중…',
      reconnectingHint: '음성 인식 연결이 끊어졌습니다 - 자동으로 다시 연결하는 중',
      lostHint: '다른 앱이 마이크나 스피커를 사용하고 있을 수 있습니다.',
      unheard: '목소리가 들리지 않음',
      unheardHint:
        '한동안 마이크에서 말소리가 인식되지 않았습니다. 말하고 있었다면 다른 마이크를 선택하세요.',
      meterHint:
        '각 입력이 소리를 받으면 막대가 움직입니다. 말하는 동안 내 막대가 움직이지 않으면 다른 마이크를 선택하세요.',
    },
  },

  audioGroup: {
    options: '오디오 옵션',
    optionsSwapFailed: '오디오 옵션 - 마이크를 바꾸지 못해 이전 마이크를 계속 사용합니다',
    optionsDeviceNotFound: '오디오 옵션 - 선택한 마이크를 찾을 수 없습니다',
    optionsUnheard: '오디오 옵션 - 한동안 마이크에서 말소리가 인식되지 않음',
    dialogTitle: '오디오 옵션',
    dialogDescription: '말할 때 사용하는 마이크를 선택하세요.',
    microphone: '마이크',
    selectPlaceholder: '마이크 선택',
    switching: '마이크를 바꾸는 중…',
    swapFailed: (deviceName: string) =>
      `“${deviceName}” 마이크로 바꾸지 못했습니다. 이 면접은 이전 마이크를 계속 사용합니다. 새 마이크를 쓰려면 어시스턴트를 중지했다가 다시 시작하세요.`,
    unheard:
      '이 마이크에서 한동안 말소리가 인식되지 않았습니다. 말하고 있었다면 다른 마이크를 선택하세요.',
    takesEffectImmediately: '바로 적용됩니다. 음성 인식은 계속 진행됩니다.',
  },

  languageGroup: {
    current: (languageName: string) => `면접 언어: ${languageName}`,
    currentHalfApplied: (languageName: string) =>
      `면접 언어: ${languageName} - 음성 인식은 전환되지 않음`,
    tooltip: (nativeName: string) => `면접 언어: ${nativeName}`,
    reconnecting: '음성 인식을 다시 연결하는 중…',
    suggestionsOnly: '제안만 전환됨 - 음성 인식은 아직 다시 연결하는 중',
    speechAndSuggestions: '음성 인식 및 제안',
    menuLabel: '면접 언어',
    halfApplied:
      '제안은 바뀌었지만 음성 인식은 바뀌지 않았습니다. 계속 재시도하는 중입니다 - 계속 연결되지 않으면 어시스턴트를 중지했다가 다시 시작하세요.',
    willReconnect: '음성 인식이 다시 연결되므로 말하던 문장이 잘릴 수 있습니다.',
  },

  languageSearch: {
    placeholder: '언어 검색…',
    empty: '일치하는 언어가 없습니다.',
  },

  suggestionMode: {
    hintOnlyBadge: '힌트형',
    fullSentencesBadge: '문장형',
    hintOnlyMode: '힌트형 모드',
    fullSentenceMode: '문장형 모드',
    hintOnlySummary: '제목 + 키워드',
    fullSentenceSummary: '문장으로 다 쓴 답변',
    ariaHintOnly: '제안 모드: 힌트형. 문장형으로 전환',
    ariaFullSentence: '제안 모드: 문장형. 힌트형으로 전환',
  },

  toolsGroup: {
    enterStealth: '스텔스 모드 시작',
    stealthMode: '스텔스 모드',
    stealthUnavailable: '실시간 면접이 실행되면 사용할 수 있습니다 - 아직은 숨길 것이 없습니다.',
    stealthAvailable:
      '창을 클릭이 통과하는 오버레이로 바꾸고 작업 표시줄에서 숨깁니다. 같은 단축키를 누르면 다시 나타납니다.',
    captureScreenshot: '스크린샷 찍기',
    captureScreenshotTooltip: '화면 캡처',
    captureFailed: '스크린샷을 찍지 못했습니다',
    clearCaptures: '찍은 스크린샷 지우기',
    clearCapturesTooltip: '캡처 지우기',
    clearCapturesFailed: '캡처를 지우지 못했습니다',
    generateSuggestion: '요청형 제안 생성',
    generateSuggestionTooltip: '제안 요청',
    generateSuggestionFailed: '제안을 생성하지 못했습니다',
  },

  statusPanel: {
    showHotkeys: '단축키 보기',
    showHotkeysLabel: '키보드 단축키 보기',
  },

  runningIndicator: {
    idle: '대기',
    starting: '시작 중',
    running: '실행 중',
    stopping: '중지 중',
  },

  zoomControl: {
    reset: '배율 초기화',
    zoomIn: '확대',
    zoomOut: '축소',
  },

  creditsDisplay: {
    freePlan: '무료',
    /** The model tier, shown instead of the backend's exact model name. */
    freeModel: 'Lite 모델',
    sotaModel: 'Max 모델',
    planNames: {
      monthly: '월간',
      quarterly: '3개월',
      yearly: '연간',
      other: '구독 중',
    },
    date: (ms: number) => new Date(ms).toLocaleDateString('ko-KR'),
    dateTime: (ms: number) =>
      `${new Date(ms).toLocaleDateString('ko-KR')} ${new Date(ms).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}`,
    unlimitedUntil: (date: string) => `${date}까지 무제한`,
    endsIn: (days: number) => `${days}일 후 종료`,
    freeLeft: (availableTime: string) => `무료 ${availableTime} 남음`,
    duration: (hours: number, minutes: number) => {
      const parts: string[] = [];
      if (hours) parts.push(`${hours}시간`);
      if (minutes) parts.push(`${minutes}분`);
      return parts.join(' ') || '0분';
    },
    lessThanAMinute: '1분 미만',
    noFreeTimeLeft: '무료 시간 없음',
  },

  panels: {
    autoScroll: '자동 스크롤',
    enableAutoScroll: '자동 스크롤 켜기',
    scrollToBottom: '맨 아래로 스크롤',
    goToNewest: '최신 제안으로 이동',

    interviewer: '면접관',
    suggestedAnswer: '추천 답변',

    liveSuggestions: '실시간 제안',
    hintAfterQuestion: '제안은 질문이 끝난 뒤에 표시됩니다.',
    noSuggestions: '아직 제안이 없습니다',
    idleNoGeneration: '대기 중 - 아직 생성된 내용이 없습니다',

    triggeredSuggestions: '요청형 제안',
    noTriggeredSuggestions: '아직 요청형 제안이 없습니다',
    suggestionCanceled: '제안이 취소되었습니다',
    sendingCapture: '스크린샷 전송 중…',
    captureReady: (combo: string) => `${combo} 키를 누르면 답변을 받습니다`,
    askAgain: (combo: string) => `${combo} 키를 누르면 다시 요청합니다`,

    mockInterview: '모의 면접',
    questionProgress: (current: number, total: number) => `질문 ${current}/${total}`,
    preparingFirstQuestion: '첫 질문을 준비하는 중…',
    you: '나',
    followUp: '꼬리 질문',
    skipped: '건너뜀',
    noAnswer: '답변 없음',
  },

  saveHistory: {
    saveAsWord: 'Word로 저장',
    saveAsMarkdown: 'Markdown으로 저장',
    formatHintLive: '공유하거나 인쇄하려면 Word를, 일반 텍스트로 보관하려면 Markdown을 선택하세요.',
    formatHintMock: '공유하거나 인쇄하려면 Word를, 메모와 함께 보관하려면 Markdown을 선택하세요.',
    exportFailed: '면접을 내보내지 못했습니다',

    live: {
      start: {
        title: '새 면접을 시작하기 전에 이 면접을 저장할까요?',
        body: '대화 기록과 제안이 사라집니다.',
        discard: '저장하지 않고 시작',
      },
      close: {
        title: '닫기 전에 이 면접을 저장할까요?',
        body: '대화 기록과 제안이 사라집니다.',
        discard: '저장하지 않고 닫기',
      },
      update: {
        title: '업데이트를 설치하기 전에 이 면접을 저장할까요?',
        body: '앱이 다시 시작되며 대화 기록과 제안이 사라집니다.',
        discard: '저장하지 않고 설치',
      },
      signout: {
        title: '로그아웃하기 전에 이 면접을 저장할까요?',
        body: '대화 기록과 제안이 사라집니다.',
        discard: '저장하지 않고 로그아웃',
      },
      'web-account': {
        title: '계정을 열기 전에 이 면접을 저장할까요?',
        body: '웹사이트에서 비밀번호를 변경하면 이 앱에서 로그아웃되어 대화 기록과 제안이 사라집니다.',
        discard: '저장하지 않고 열기',
      },
      stop: {
        title: '이 면접을 저장할까요?',
        body: '면접이 끝났습니다. 대화 기록과 제안은 아직 어디에도 저장되지 않았습니다.',
        discard: '버리고 홈으로',
      },
      'mock-done': {
        title: '끝내기 전에 리포트를 저장할까요?',
        body: '점수, 피드백, 답변이 사라집니다.',
        discard: '저장하지 않고 끝내기',
      },
      'mock-again': {
        title: '다음 라운드 전에 이 리포트를 저장할까요?',
        body: '이번 점수, 피드백, 답변이 새 결과로 바뀝니다.',
        discard: '저장하지 않고 다시 연습',
      },
    },

    mock: {
      start: {
        title: '모의 면접 리포트를 먼저 저장할까요?',
        body: '이 리포트와 답변이 사라집니다.',
        discard: '저장하지 않고 시작',
      },
      close: {
        title: '닫기 전에 모의 면접 리포트를 저장할까요?',
        body: '이 리포트와 답변이 사라집니다.',
        discard: '저장하지 않고 닫기',
      },
      update: {
        title: '업데이트를 설치하기 전에 모의 면접 리포트를 저장할까요?',
        body: '앱이 다시 시작되며 이 리포트와 답변이 사라집니다.',
        discard: '저장하지 않고 설치',
      },
      signout: {
        title: '로그아웃하기 전에 모의 면접 리포트를 저장할까요?',
        body: '이 리포트와 답변이 사라집니다.',
        discard: '저장하지 않고 로그아웃',
      },
      'web-account': {
        title: '계정을 열기 전에 모의 면접 리포트를 저장할까요?',
        body: '웹사이트에서 비밀번호를 변경하면 이 앱에서 로그아웃되어 이 리포트와 답변이 사라집니다.',
        discard: '저장하지 않고 열기',
      },
      stop: {
        title: '모의 면접 리포트를 저장할까요?',
        body: '면접이 끝났습니다. 이 리포트는 아직 어디에도 저장되지 않았습니다.',
        discard: '버리고 홈으로',
      },
    },
  },

  screenCapture: {
    hide: '창 숨기기',
    capturableLabel: '캡처에 보임',
    capturableHint:
      '화면 공유와 녹화에서 이 창이 보입니다. 숨기려면 설정에서 “화면 캡처에서 창 숨기기”를 켜세요.',
    limitedLabel: '캡처에 일부 보임',
    limitedHint:
      '대부분의 캡처에서는 숨겨지지만, macOS에서는 최신 녹화 앱과 일부 회의 앱에서 이 창이 보일 수 있습니다.',
    protectedLabel: '캡처에 안 보임',
    protectedHint: '화면 공유와 녹화에서 이 창이 보이지 않습니다.',
    capturableTitle: '화면 공유에서 이 창이 보입니다',
    capturableDescription:
      '화면 공유나 녹화를 보는 사람에게 앱이 보입니다. 스텔스 모드에서도 마찬가지입니다.',
    limitedTitle: 'macOS에서는 숨기기가 제한됩니다',
    limitedDescription: 'macOS에서는 최신 녹화 앱과 일부 회의 앱에 여전히 보입니다.',
    hideIcon: '아이콘 숨기기',
    taskbarVisibleTitle: '작업 표시줄에 앱 아이콘이 보입니다',
    dockVisibleTitle: 'Dock에 앱 아이콘이 보입니다',
    iconVisibleDescription: '전체 화면 공유에서 보입니다. 숨기면 창이 맨 위에 고정됩니다.',
    taskbarHiddenTitle: '작업 표시줄 아이콘 숨김',
    dockHiddenTitle: 'Dock 아이콘 숨김',
    iconHiddenDescription: '면접 중에는 숨겨지고, 창은 맨 위에 유지됩니다.',
    iconVisibleHint: '전체 화면 공유에서는 보입니다. 스텔스 모드에서는 숨겨집니다.',
  },

  contextReminder: {
    title: '면접 배경 정보가 설정되지 않았습니다',
    description: '지원하는 직무를 모른 채 프로필만으로 제안이 작성됩니다.',
    descriptionNoProfile: '이력서와 지원 직무 정보가 없어 제안이 일반적인 내용으로 작성됩니다.',
    noProfile:
      '계정에 이력서가 없어 답변은 일반적인 내용으로 작성되며 회원님에 관한 내용을 지어내지 않습니다. 본인 경험에 맞는 답변을 받으려면 추가하세요.',
    hint: '채용 공고, 이전 면접 메모, 자기소개서 등 이번 면접에 관한 정보를 추가하면 더 잘 맞는 답변을 받을 수 있습니다.',
    edit: '배경 정보 추가',
    proceed: '그래도 시작',
    setTitle: '배경 정보가 최신인가요?',
    setDescription:
      '제안과 모의 면접 질문은 계정에 저장된 배경 정보에 맞춰 작성됩니다. 아직 이전 면접 내용이 들어 있다면 엉뚱한 직무에 맞춰집니다.',
    review: '배경 정보 확인',
    confirm: '최신입니다',
    notSet: '설정 안 됨',
  },

  permissionGate: {
    title: '권한이 필요합니다',
    microphone: '마이크',
    micChecking: '확인 중…',
    micGranted: '허용됨',
    micBlocked: '시스템 설정에서 허용한 뒤 “다시 확인”을 클릭하세요',
    micRequired: '목소리를 인식하는 데 필요합니다',
    grantAccess: '접근 허용',
    openSettings: '설정 열기',
    screenRecording: '화면 기록',
    screenChecking: '확인 중…',
    screenNeedsRelaunch: '허용됨 - 시작하기 전에 앱을 다시 시작해 적용하세요',
    screenGranted: '허용됨',
    screenNotDetermined: '시작할 때 권한을 요청합니다',
    screenBlocked: '시스템 설정에서 허용한 뒤 앱을 다시 시작해 적용하세요',
    systemAudio: '시스템 오디오',
    systemAudioRequired: '면접관의 목소리를 듣는 데 필요합니다. 짧고 작은 소리를 재생합니다.',
    systemAudioChecking: '테스트 소리를 듣는 중… macOS에서 물으면 접근을 허용하세요.',
    systemAudioNotHeard:
      '테스트 소리가 들리지 않았습니다. 시스템 설정에서 허용한 뒤 “다시 확인”을 클릭하세요. 그대로 시작할 수 있지만 면접관의 목소리가 들리지 않을 수 있습니다.',
    restartApp: '앱 다시 시작',
    checking: '확인 중…',
    checkAgain: '다시 확인',
    start: '시작',
  },

  exportToast: {
    exported: (format: string) => `면접을 ${format} 형식으로 내보냈습니다`,
    markdown: 'Markdown',
    word: 'Word',
    openFileLabel: '내보낸 파일 열기',
    openFile: '파일 열기',
    showInFolderLabel: '내보낸 파일을 폴더에서 보기',
    showInFolder: '폴더에서 보기',
    dismiss: '닫기',
  },

  notices: {
    connecting: '서버에 연결하는 중…',
    starting: '시작하는 중…',
    stopping: '중지하는 중…',
    dismiss: '닫기',
  },

  updateNotification: {
    available: (version: string) => `필수 업데이트: v${version}`,
    availableDescription:
      '이 업데이트는 필수입니다. 백그라운드에서 다운로드되며, 설치가 끝날 때까지 일부 기능이 작동하지 않을 수 있습니다.',
    downloading: (percent: string) => `업데이트 다운로드 중… ${percent}%`,
    downloadProgress: (transferredMb: string, totalMb: string) =>
      `${transferredMb} MB / ${totalMb} MB`,
    downloaded: (version: string) => `필수 업데이트 준비 완료: v${version}`,
    downloadedDescriptionMac:
      '지금 설치하세요. 설치 프로그램을 열고 앱을 응용 프로그램 폴더로 드래그하세요. 그 전까지는 일부 기능이 작동하지 않을 수 있습니다.',
    downloadedDescription:
      '지금 다시 시작해 설치하세요. 그 전까지는 일부 기능이 작동하지 않을 수 있습니다.',
    openInstaller: '설치 프로그램 열기',
    restartNow: '지금 다시 시작',
  },

  mock: {
    setup: {
      title: '모의 면접',
      description:
        'AI가 질문하고 회원님은 소리 내어 답합니다. 내보내지 않으면 아무것도 저장되지 않습니다.',
      start: '모의 면접 시작',
      starting: '시작하는 중…',
      seniority: '경력 수준',
      seniorityOptions: {
        junior: '주니어',
        mid: '미들',
        senior: '시니어',
        staff: '스태프 이상',
      },
      questions: '질문 수',
      questionOption: (count: number, minutes: number) => `질문 ${count}개, 약 ${minutes}분`,
      difficulty: '난이도',
      difficultyOptions: {
        easy: {
          label: '워밍업',
          description: '묻는 내용이 하나로 분명한 쉬운 질문입니다.',
        },
        standard: {
          label: '표준',
          description: '일반적인 면접관이 실제로 할 만한 질문입니다.',
        },
        hard: {
          label: '어려움',
          description: '트레이드오프와 예외 상황을 깊게 파고드는 질문입니다.',
        },
      },
      languageDescription: '면접관이 질문하고, 음성을 인식하고, 피드백을 작성하는 언어입니다.',
      estimate: (minutes: number) => `보통 약 ${minutes}분 걸립니다.`,
      unlimited: '구독 중이므로 시간 제한이 없습니다.',
      covers: (minutes: number) => `무료 시간으로 약 ${minutes}분을 사용할 수 있습니다.`,
      endsEarly: '무료 시간이 다 되면 세션이 끝나지만, 리포트는 그대로 받을 수 있습니다.',
    },

    session: {
      heading: '모의 면접 세션',
      starting: '시작하는 중…',
      generating: '다음 질문을 생각하는 중…',
      evaluating: '생각하는 중…',
      scoring: '면접을 채점하는 중…',
      stopping: '면접을 끝내는 중…',
      speaking: '면접관이 말하는 중입니다. 질문이 재생되는 동안 마이크가 꺼집니다.',
      readThenReady: '질문을 읽으세요. “준비 완료”를 누른 시점부터 답변이 녹음됩니다.',
      listening: '듣는 중…',
      ready: '준비 완료',
      doneAnswering: '답변 완료',
      doneAnsweringTooltip: '답변을 제출하고 다음으로 넘어갑니다',
      toggleHints: '실시간 제안 켜기/끄기',
      hintsOn: '실시간 제안: 켜짐',
      hintsOff: '실시간 제안: 꺼짐',
      hintsOnHint: '실시간 어시스턴트라면 어떻게 답할지 보여 줍니다',
      hintsOffHint: '제안 없이 연습',
      endInterview: '면접 끝내기',
      howTo: (done: string) =>
        `실제 면접처럼 소리 내어 답하세요. 다 말했으면 “${done}” 버튼을 누르세요. 오래 멈춰도 답변이 전송됩니다.`,
      pausing: '계속 말하지 않으면 답변이 전송됩니다. 남은 시간(초):',
      nothingHeard: '들리는 소리가 없습니다. 마이크를 확인하세요. 건너뛰기까지(초):',
      notHearing: '연결이 끊겨 다시 연결하는 중입니다. 지금 하는 말은 들리지 않을 수 있습니다.',
      microphoneLost: '마이크 입력이 끊겼습니다. 연결되어 있는지 확인하세요.',
      endTitle: '면접을 끝낼까요?',
      endScored: '지금까지의 답변이 바로 채점됩니다. 남은 질문으로 돌아갈 수 없습니다.',
      endEmpty: '아직 답변한 내용이 없어 리포트가 만들어지지 않습니다.',
      endWhileScoring:
        '리포트를 아직 작성하는 중입니다. 지금 끝내면 답변은 남지만 점수는 없습니다.',
      keepGoing: '계속하기',
      startFailed: '모의 면접을 시작하지 못했습니다',
      startingPage: '모의 면접을 시작하는 중…',
    },

    report: {
      heading: '모의 면접 리포트',
      verdictExcellent: '매우 우수',
      verdictStrong: '우수',
      verdictDeveloping: '발전 중',
      verdictNeedsWork: '보완 필요',
      scoreFailed: (reason: string) =>
        `종합 점수를 산출하지 못했습니다(${reason}). 답변은 아래에 그대로 있으며 내보낼 수도 있습니다.`,
      scoreAgain: '다시 채점',
      scoring: '채점 중…',
      overallScore: '종합 점수',
      strengths: '강점',
      gaps: '보완점',
      nothingNoted: '특별히 언급할 내용이 없습니다.',
      perQuestion: '질문별 세부 내용',
      yourAnswer: '내 답변',
      noAnswerRecorded: '(기록된 답변 없음)',
      score: '점수',
      strongerAnswer: '더 나은 답변',
      saveAsWord: 'Word로 저장',
      saveAsMarkdown: 'Markdown으로 저장',
      exportFailed: '리포트를 내보내지 못했습니다',
      practiseAgain: '다시 연습',
      done: '완료',
    },
  },

  mainRoute: {
    redirectingToLogin: '로그인 화면으로 이동하는 중…',
    authenticating: '인증하는 중…',
    awaitingFirstQuestion: {
      title: '첫 질문을 기다리는 중…',
      starting: '면접을 시작하는 중…',
      description: '면접관이 질문하면 바로 여기에 제안이 표시됩니다. 면접 중 유용한 단축키:',
      interviewerUnheard:
        '회원님의 목소리는 들리지만 면접관의 목소리는 아직 들리지 않습니다. 통화 소리가 이 컴퓨터에서 나오는지 확인하세요.',
    },
  },

  documentation: {
    intro: (appName: string) =>
      `실시간 제안과 화면 내용을 바탕으로 한 코드 추천으로 면접을 돕는 AI 어시스턴트, ${appName}입니다.`,
    docsLead: '전체 문서는 ',
    docsLinkText: (domain: string) => `${domain}/docs`,
    docsTrailing: '에서 볼 수 있습니다. 앱 어디서든 Cmd/Ctrl+K를 누르면 작업을 검색할 수 있습니다.',

    lostWindow: {
      title: '창을 잃어버렸나요?',
      body: (appName: string) =>
        `스텔스 모드에서는 화면 공유 중에 보이지 않도록 작업 표시줄과 macOS Dock에서 ${appName} 아이콘이 사라집니다. 그래서 최소화된 창에는 클릭할 버튼이 없습니다. ${appName} 앱을 다시 실행하기만 하면 됩니다. 두 번째 창이 열리는 것이 아니라 이 창이 돌아옵니다. 스텔스 모드가 아닐 때는 “실시간 면접 중 작업 표시줄 아이콘 숨기기”를 켜지 않은 한 평소처럼 작업 표시줄 버튼과 Dock 아이콘이 있습니다.`,
    },

    language: {
      title: '다른 언어로 면접 보기',
      oneSetting:
        '하나의 설정이 세션 전체에 적용됩니다. 통화 내용을 인식하는 음성 모델, 제안이 작성되는 언어, 내보내는 리포트의 언어가 모두 이 설정을 따릅니다. 컨트롤 바의 언어 버튼, 설정 페이지, 모의 면접 설정 창 어디에서 바꿔도 같은 설정이 바뀝니다.',
      supported: (count: number) => `지원 언어 ${count}개:`,
      midInterview:
        '면접 중에도 바꿀 수 있습니다. 제안은 다음 답변부터 바로 바뀝니다. 음성 인식은 다시 연결되느라 조금 더 걸리므로, 그 순간 말하던 문장은 대화 기록에서 잘릴 수 있습니다.',
      textOnly:
        '모의 면접에서 설정 창에 “텍스트만”으로 표시된 언어는 음성이 없습니다. 면접관이 질문을 읽어 주는 대신 글로 보여 줍니다. 답변은 여전히 소리 내어 하며 채점은 달라지지 않습니다.',
      appLanguageTitle: '앱에는 별도의 언어가 있습니다',
      appLanguageBody:
        '위의 언어는 면접 언어입니다. 버튼, 제목, 메시지 등 앱 자체의 언어는 설정 페이지의 별도 항목이며, 처음 실행할 때 초기 설정에서 가장 먼저 묻는 항목이기도 합니다. 두 설정은 서로 연동되지 않습니다. 영어로 면접을 보는 한국어 사용자라면 대화 기록은 영어로, 앱은 한국어로 보고 싶을 것이기 때문입니다.',
    },

    microphone: {
      title: '면접 중 마이크 바꾸기',
      body: '면접이 진행되는 동안에도 컨트롤 바의 마이크 버튼을 쓸 수 있습니다. 헤드셋 배터리가 떨어졌거나, 연결이 빠졌거나, 처음부터 잘못된 장치였다면 어시스턴트를 중지하지 말고 거기서 다른 장치를 고르세요 - 중지하면 대화 기록과 제안도 함께 지워집니다.',
      immediate:
        '변경은 바로 적용되고 음성 인식도 계속되므로 끊기는 부분이 없습니다. 고른 장치를 열 수 없으면 - 연결이 빠졌거나 다른 앱이 사용 중이면 - 이전 장치로 면접이 계속되며 앱이 알려 줍니다.',
    },

    suggestionStyle: {
      title: '힌트형 vs 문장형',
      body: '기본값은 힌트형입니다. 각 제안이 한 줄 제목과 키워드로 표시되어 한눈에 파악하고 계속 말할 수 있습니다. 문장형은 실제로 말하듯 답변을 문장으로 다 써 줍니다 - 읽을 것은 많아지고 즉흥으로 말할 것은 줄어듭니다.',
      switching: (combo: string) =>
        `컨트롤 바, 설정 페이지 또는 ${combo} 키로 전환할 수 있으며, 이 단축키는 스텔스 모드에서도 작동합니다. 이미 화면에 있는 제안은 생성될 때의 스타일을 유지하고, 다음 제안부터 바뀝니다.`,
    },

    settings: {
      title: '설정이 있는 곳',
      accountLabel: '계정',
      accountBody:
        '에는 회원님에 관한 정보가 있습니다 - 사용하는 이름, 제안의 바탕이 되는 프로필이나 이력서, 면접 보는 직무의 배경 정보. 비밀번호, 요금제, 결제 내역은 웹사이트의 계정에 있으며 여기에서 열 수 있습니다.',
      configurationLabel: '설정',
      configurationBody:
        '에는 면접 진행 방식이 있습니다 - 앱 언어, 마이크(테스트 포함), 면접 언어, 제안 스타일. 따로 저장할 필요 없이 바꾸는 즉시 적용됩니다.',
      both: '두 화면 모두 왼쪽 탐색 막대와 Cmd/Ctrl+K 팔레트에서 열 수 있습니다. 새로 설치하면 처음 실행할 때 한 번 전체를 안내합니다.',
    },

    hotkeys: '단축키',
  },

  payment: {
    title: '구독',
    historyLink: '결제 내역',

    buy: {
      extend: '연장하기',
      opening: '여는 중…',
      checkoutOnWeb: '결제는 브라우저에서 열리며, 그곳에서 계정을 확인한 뒤 계속합니다.',
      openFailed: '브라우저를 열 수 없습니다.',
      features: {
        unlimited: '실시간 및 모의 면접 무제한',
        model: '가장 성능이 뛰어난 AI 모델',
        noRenewal: '선불 - 자동 갱신 없음',
      },
      currentPlan: '내 요금제',
      subscribedUntil: (plan: string, date: string) => `${plan}, ${date}까지`,
      daysLeft: (days: number) => `${days}일 남음`,
      freePlan: '무료 요금제',
      freeLeft: (duration: string) => `Lite 모델로 면접할 수 있는 시간이 ${duration} 남았습니다.`,
      freeUsedUp: '무료 시간을 모두 썼습니다. 계속 면접을 보려면 구독하세요.',
      duration: (hours: number, minutes: number) => {
        const parts: string[] = [];
        if (hours) parts.push(`${hours}시간`);
        if (minutes) parts.push(`${minutes}분`);
        return parts.join(' ') || '0분';
      },
      loadingPlans: '요금제를 불러오는 중…',
      mostPopular: '인기',
      planDescriptions: {
        monthly: 'Max 모델로 1개월간 무제한 면접',
        quarterly: 'Max 모델로 3개월간 무제한 면접',
        yearly: 'Max 모델로 1년간 무제한 면접',
      },
      perMonth: ' / 월',
      billedAs: (price: number, months: number) => `$${price} 일시불, ${months}개월 이용`,
      save: (percent: number) => `${percent}% 할인`,
      prepaid: '암호화폐로 한 번 결제합니다. 이용권은 자동으로 갱신되지 않습니다.',
      refundPrompt: '환불이 필요하신가요?',
      refundContact: '지원팀에 문의',
      extends: '새 이용권을 구매하면 현재 종료일 다음부터 기간이 추가됩니다.',
      buy: '선택',
    },

    errors: {
      getPlans: '요금제를 가져오지 못했습니다',
    },
  },

  settingsToasts: {
    saveMicrophoneFailed: '선택한 마이크를 저장하지 못했습니다',
    microphoneSwapFailed: '저장했지만 면접은 이전 마이크를 계속 사용 중입니다',
    microphoneSwapFailedHint:
      '장치가 연결되어 있는지 확인한 뒤 어시스턴트를 중지했다가 다시 시작하세요.',
    saveLanguageFailed: '면접 언어를 저장하지 못했습니다',
    languageHalfApplied: '제안 언어는 바뀌었고, 음성 인식은 아직 다시 연결하는 중입니다',
    languageHalfAppliedHint:
      '계속 재시도합니다. 계속 연결되지 않으면 어시스턴트를 중지했다가 다시 시작하세요.',
    saveSuggestionModeFailed: '제안 모드를 저장하지 못했습니다',
    saveMockHintsFailed: '실시간 제안 설정을 저장하지 못했습니다',
    saveHideTaskbarFailed: '작업 표시줄 설정을 저장하지 못했습니다. 다시 시도하세요.',
    saveAllowScreenCaptureFailed: '화면 캡처 설정을 저장하지 못했습니다. 다시 시도하세요.',
    saveLiveOpacityFailed: '실시간 면접 불투명도를 저장하지 못했습니다. 다시 시도하세요.',
    saveUiLanguageFailed: '앱 언어를 저장하지 못했습니다',
  },

  assistant: {
    cannotReachServer: '서버에 연결할 수 없습니다. 연결을 확인하고 다시 시도하세요.',
    microphoneUnavailable:
      '마이크를 열 수 없습니다. 연결되어 있는지, 권한이 허용되어 있는지, 다른 앱이 사용 중이지 않은지 확인하세요.',
    mockRunning: '실시간 세션을 시작하기 전에 모의 면접을 중지하세요.',
    stoppedUncleanly: '어시스턴트가 중지되었지만 일부가 정상적으로 종료되지 않았습니다',
    stoppedUncleanlyHint: '음성 인식 결과나 제안이 계속 들어오면 앱을 다시 시작하세요.',
    startFailed: '어시스턴트를 시작하지 못했습니다',
    stopFailed: '어시스턴트를 중지하지 못했습니다',
    screenCaptureTimedOut: '화면 캡처 시간이 초과되었습니다. 다시 시도하세요.',
  },

  creditGate: {
    tooLow: '시작할 무료 시간이 부족합니다',
    outOfCredits: '무료 시간을 모두 썼습니다 - 세션이 끝났습니다',
    outOfCreditsHint: '구독하면 무제한으로 면접을 볼 수 있습니다.',
    replaced: '면접이 끝났습니다 - 이 계정에서 새 면접이 시작되었습니다',
    replacedHint: '한 계정에서는 한 번에 하나의 면접만 진행할 수 있습니다.',
    lowBalance: (minutes: number) => `무료 시간이 약 ${minutes}분 남았습니다`,
    lowBalanceHint: '무료 시간이 다 되면 세션이 끝납니다.',
    tooLowHint: '세션에는 최소 1분이 필요합니다. 구독하면 Max 모델로 무제한 면접을 볼 수 있습니다.',
    subscribe: '요금제 보기',
  },

  subscriptionExpiry: {
    endingSoon: (days: number) => `구독이 ${days}일 후에 끝납니다`,
    endingSoonHint:
      '무제한 면접을 이어 가려면 이용권을 하나 더 구매하세요. 기간은 현재 종료일 이후에 추가됩니다.',
    ended: '구독이 끝났습니다',
    endedHint: '이제 면접은 남은 무료 시간 동안 Lite 모델로 진행됩니다.',
  },

  trialNotice: {
    freeTierLead: '무료 요금제: ',
    freeTier: 'Lite',
    freeTierTail: ' 모델로 모든 기능을 15분간 이용.',
    sotaLead: '구독 시 ',
    sota: 'Max',
    sotaTail: ' 모델로 무제한 면접.',
  },
};

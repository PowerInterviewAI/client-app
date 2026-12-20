/**
 * Portuguese, written as Brazilian Portuguese - the larger market by far, and the one the
 * marketing site targets.
 *
 * Typed as `Translation`, so a missing or misspelled key is a build error. Dashes are hyphens, as
 * in every locale here, and the register is the "você" Brazilian software uses.
 */
import type { Translation } from './en';

const n = (count: number, one: string, other: string) => (count === 1 ? one : other);

export const pt: Translation = {
  common: {
    cancel: 'Cancelar',
    close: 'Fechar',
    back: 'Voltar',
    continue: 'Continuar',
    finish: 'Concluir',
    retry: 'Tentar de novo',
    view: 'Ver',
    loading: 'Carregando…',
    withCombo: (label: string, combo: string) => `${label} (${combo})`,
  },

  uiLanguageField: {
    label: 'Idioma do app',
    description: 'Botões, menus e mensagens. Separado do idioma da entrevista.',
  },

  onboarding: {
    firstRunEyebrow: (appName: string) => `Configure o ${appName}`,
    guideEyebrow: 'Guia de configuração',
    progress: (current: number, total: number, label: string) =>
      `Etapa ${current} de ${total} · ${label}`,

    steps: {
      uiLanguage: {
        label: 'Idioma do app',
        title: 'Em que idioma você quer o app?',
        description:
          'Escolha o que você lê com mais facilidade. O restante da configuração usa esse idioma.',
      },
      profile: {
        label: 'Perfil',
        title: 'Conte um pouco sobre você',
        description:
          'As sugestões são escritas a partir da sua experiência. É opcional: sem perfil, as respostas ficam genéricas.',
      },
      context: {
        label: 'Contexto da vaga',
        title: 'Para qual vaga é a entrevista?',
        description:
          'Opcional. Cole a descrição da vaga e receba respostas sob medida para o cargo.',
      },
      language: {
        label: 'Idioma',
        title: 'Escolha o idioma da entrevista',
      },
      microphone: {
        label: 'Microfone',
        title: 'Escolha seu microfone',
        description: 'Escolha o microfone que você vai usar e teste-o.',
      },
      mode: {
        label: 'Sugestões',
        title: 'Como as sugestões devem aparecer?',
      },
      mockHints: {
        label: 'Entrevista simulada',
        title: 'Sugestões ao vivo numa entrevista simulada?',
      },
      zoom: {
        label: 'Tamanho',
        title: 'Está confortável de ler?',
      },
    },

    blocked: {
      accountUnreachable:
        'Não foi possível acessar sua conta, então nada digitado aqui pode ser salvo ainda.',
    },

    loadingAccount: 'Carregando sua conta…',
    accountUnreachable:
      'Não foi possível acessar sua conta. Nada digitado aqui pode ser salvo até ela voltar.',

    skip: 'Pular por enquanto',
    skipTooltip: 'Você pode refazer a configuração depois, em Configurações',

    allSet: 'Tudo pronto',
    profileNotSavedOnSkip:
      'Configuração pulada, mas seu perfil não foi salvo. Tente de novo em Conta.',
    completionNotRecorded:
      'Configuração pulada, mas não conseguimos registrar isso. Ela pode ser oferecida de novo.',
    saveProfileFailed: 'Não foi possível salvar seu perfil',
    finishFailed: 'Não foi possível salvar a configuração. Verifique sua conexão e tente de novo.',
  },

  configuration: {
    title: 'Configurações',
    sections: {
      general: 'Geral',
      interview: 'Entrevista',
      display: 'Exibição',
      window: 'Janela e privacidade',
      help: 'Ajuda',
    },
    setupGuide: {
      title: 'Guia de configuração',
      description: 'Revise tudo o que há nesta página, e também seu perfil, uma etapa de cada vez.',
      action: 'Iniciar configuração',
    },
    logs: {
      title: 'Registros',
      description:
        'O arquivo de registro do app, para um pedido de suporte. Ele guarda o que aconteceu, nunca o que foi dito.',
      action: 'Abrir pasta',
      failed: 'Não foi possível abrir a pasta de registros.',
    },
    hotkeys: {
      title: 'Atalhos de teclado',
      description: 'Tudo o que você pode fazer sem tocar no app durante uma entrevista.',
    },
  },

  auth: {
    fields: {
      email: 'E-mail',
      password: 'Senha',
      username: 'Nome de usuário',
      confirmPassword: 'Confirmar senha',
      newPassword: 'Nova senha',
      confirmNewPassword: 'Confirmar nova senha',
      verificationCode: 'Código de verificação',
      resetCode: 'Código de redefinição',
    },

    signIn: {
      title: 'Entrar',
      description: (appName: string) => `Use sua conta para acessar o ${appName}`,
      submit: 'Entrar',
      submitting: 'Entrando…',
      rememberMe: 'Lembrar de mim',
      noAccount: 'Não tem uma conta? Crie uma',
      forgotPassword: 'Esqueceu sua senha?',
    },

    signup: {
      title: 'Criar conta',
      description: (appName: string) => `Crie uma conta no ${appName}`,
      sendCode: 'Enviar código',
      sending: 'Enviando…',
      haveAccount: 'Já tem uma conta? Entre',
      codeNotice: (email: string) =>
        `Se ${email} ainda não tem conta, enviamos um código de verificação para esse endereço. Cole o código abaixo. Se já tem, enviamos uma mensagem explicando como entrar. Não chegou nada em um minuto? Confira a pasta de spam ou lixo eletrônico.`,
      verify: 'Verificar',
      verifying: 'Verificando…',
      changeEmail: 'Trocar e-mail',
      resendCode: 'Reenviar código',
      requestResent: 'Solicitação reenviada.',
      resendFailed: 'Não foi possível reenviar.',
      create: 'Criar conta',
      creating: 'Criando…',
      sendCodeFailed: 'Não foi possível enviar o código de verificação. Tente de novo.',
      invalidCode: 'Código de verificação inválido ou expirado.',
      succeeded: 'Conta criada. Faça login.',
      failed: 'Não foi possível concluir o cadastro. Tente de novo.',
    },

    reset: {
      title: 'Redefinir senha',
      description: (appName: string) => `Defina uma nova senha para sua conta do ${appName}`,
      sendResetCode: 'Enviar código',
      sending: 'Enviando…',
      backToSignIn: 'Voltar para o login',
      codeNotice: (email: string) =>
        `Se existe uma conta para ${email}, enviamos um código de redefinição para esse endereço. Cole o código abaixo. Ele só pode ser usado uma vez, e o e-mail informa quando expira. Não chegou nada em um minuto? Confira a pasta de spam ou lixo eletrônico.`,
      verify: 'Verificar',
      verifying: 'Verificando…',
      changeEmail: 'Trocar e-mail',
      resendCode: 'Reenviar código',
      codeResent: 'Código reenviado.',
      resendFailed: 'Não foi possível reenviar o código.',
      signsYouOut: 'Definir uma nova senha encerra sua sessão em todos os dispositivos.',
      setNewPassword: 'Definir nova senha',
      saving: 'Salvando…',
      done: 'Senha redefinida',
      startOver: 'Recomeçar',
      sendFailed: 'Não foi possível enviar o código. Tente de novo.',
      verifyFailed: 'Não foi possível verificar o código.',
      succeeded: 'Senha redefinida. Entre com a nova senha.',
      failed: 'Não foi possível redefinir a senha. O código pode ter expirado: peça um novo.',
    },

    passwordsDoNotMatch: 'As senhas não coincidem',
    nameRequired: 'Digite seu nome.',

    passwordHint: 'Pelo menos 8 caracteres.',

    passwordTooLong: 'Essa senha é longa demais. Use menos caracteres.',

    invalidEmail: 'Digite um e-mail válido.',

    errors: {
      sendCodeFailed: 'Não foi possível enviar o código de verificação',
      invalidCode: 'Código de verificação inválido ou expirado',
      loginFailed: 'Não foi possível entrar',
      signupFailed: 'Não foi possível concluir o cadastro',
      logoutFailed: 'Não foi possível sair',
      sendResetCodeFailed: 'Não foi possível enviar o código de redefinição',
      invalidResetCode: 'Código de redefinição inválido ou expirado',
      resetFailed: 'Não foi possível redefinir a senha',
    },
  },

  home: {
    welcome: (firstName: string) => `Que bom ver você de novo, ${firstName}`,
    welcomeAnonymous: 'Que bom ver você de novo',
    subtitle: 'Treine com um entrevistador de IA ou receba ajuda ao vivo durante uma chamada real.',

    mock: {
      title: 'Iniciar entrevista simulada',
      ready: 'A IA pergunta, você responde em voz alta e recebe um relatório com nota no final.',
      unsupported: 'Ainda não está disponível neste servidor. Atualize o app ou tente mais tarde.',
      liveRunning:
        'Pare o assistente ao vivo primeiro: os dois não podem usar o microfone ao mesmo tempo.',
      unaffordable: 'Não sobrou tempo grátis suficiente. Assine para continuar treinando.',
    },

    live: {
      title: 'Iniciar assistente ao vivo',
      resumeTitle: 'Voltar para a sua entrevista',
      ready: 'Transcreve sua entrevista real e sugere respostas enquanto ela acontece.',
      running: 'Seu assistente ao vivo já está em execução.',
      mockRunning:
        'Termine a entrevista simulada primeiro: os dois não podem usar o microfone ao mesmo tempo.',
      unaffordable: 'Não sobrou tempo grátis suficiente. Assine para continuar suas entrevistas.',
    },

    planLabel: 'Plano',
    planUnavailable: 'Indisponível',
    subscribe: 'Assinatura',

    signOutFailed: 'Não foi possível sair',
  },

  account: {
    title: 'Conta',
    signedInAs: 'Conectado como',
    web: {
      title: 'Senha e pagamentos',
      body: 'Troque sua senha e veja seus pagamentos na sua conta no site, que abre no navegador. Lá, você confirma sua conta para continuar.',
      changePassword: 'Alterar senha',
      manage: 'Abrir conta',
    },
    loadFailed: 'Não foi possível carregar seus dados salvos. Reconecte antes de editar.',
    save: 'Salvar alterações',
    saving: 'Salvando…',
    saved: 'Dados da conta salvos',
    saveFailed: 'Não foi possível salvar os dados da conta',
  },

  profileFields: {
    fullName: 'Nome completo',
    fullNamePlaceholder: 'O nome que você usa na entrevista',
    fullNameFallback: (name: string) => `Opcional - deixe em branco para usar ${name}`,
    profile: 'Perfil',
    profileKinds: 'currículo, LinkedIn etc.',
    profilePlaceholder:
      'Cole seu currículo, seu perfil do LinkedIn ou uma breve biografia. As sugestões são escritas a partir disso, então quanto mais detalhes, mais as respostas soam como você.',
    context: 'Contexto',
    contextKinds: 'descrição da vaga, histórico de conversas, carta de apresentação etc.',
    contextPlaceholder:
      'Cole a descrição da vaga, os requisitos do cargo ou qualquer outra coisa sobre a entrevista para a qual você está se preparando.',
    limitReached: (max: number) =>
      `Limite de caracteres atingido (${max.toLocaleString('pt-BR')}). O texto excedente não foi adicionado.`,
    charactersLeft: (remaining: number) =>
      `${n(remaining, 'Resta', 'Restam')} ${remaining.toLocaleString('pt-BR')} ${n(remaining, 'caractere', 'caracteres')}`,
  },

  microphoneField: {
    label: 'Microfone',
    noDevices: 'Nenhum microfone detectado. Conecte um e ele aparecerá aqui.',
    selectPlaceholder: 'Selecione um microfone',
    lookingPlaceholder: 'Procurando microfones…',
    test: 'Testar',
    stopTest: 'Parar teste',
    openFailed:
      'Não foi possível abrir este microfone. Verifique se ele está conectado e se nenhum outro app o está usando.',
    notConnected: (deviceName: string) =>
      `“${deviceName}” não está mais conectado. Escolha outro microfone.`,
    saySomething: 'Fale algo: a barra deve se mexer enquanto você fala.',
    runningHint:
      'A entrevista está usando este microfone. O teste fica disponível quando ela parar.',
    testHint:
      'Teste antes da entrevista: um microfone que não capta nada parece igual a uma sala em silêncio.',
  },

  micLevelMeter: {
    label: 'Nível de entrada do microfone',
    hearing: 'Ouvindo você',
    silent: 'Silêncio',
  },

  startSteps: {
    stepOf: (current: number, total: number) => `Etapa ${current} de ${total}`,
  },

  micCheck: {
    title: 'Teste do microfone',
    description: 'Leia a frase em voz alta. A entrevista começa assim que ouvirmos você.',
    descriptionAnySentence:
      'Diga uma ou duas frases em voz alta. A entrevista começa assim que ouvirmos você.',
    microphone: 'Microfone',
    systemDefault: 'Padrão do sistema',
    readAloud: 'Leia em voz alta',
    getReady: 'Um momento, preparando…',
    readNow: 'Pode ler em voz alta agora',
    heardLabel: 'Ouvimos:',
    checkMic: 'Seu microfone capta sua voz',
    checkLanguage: (language: string) => `Suas palavras são reconhecidas em ${language}`,
    wordsDontMatch: (language: string) =>
      `Ouvimos palavras, mas não a frase. Você vai falar em ${language}?`,
    passedDoubt: (language: string) =>
      `Ouvimos você, mas não a frase. Você vai falar em ${language}?`,
    changeLanguage: 'Mudar idioma',
    startInterview: 'Começar a entrevista',
    change: 'Alterar',
    sayAnything: (language: string) =>
      `Diga algo em ${language}, por exemplo uma breve apresentação.`,
    passed: 'Estamos ouvindo você',
    noSound: 'Nenhum som chega deste microfone.',
    noWords:
      'Ouvimos som, mas ainda nenhuma palavra. Fale um pouco mais perto e confira o idioma da entrevista.',
    timedOut: 'Nenhuma palavra chegou. Confira o microfone e o idioma e tente de novo.',
    failed: 'Não foi possível iniciar o teste do microfone.',
    unreachable:
      'Não foi possível conectar ao servidor. Verifique sua conexão com a internet e tente de novo.',
    tryAgain: 'Tentar de novo',
    starting: 'Iniciando…',
    skip: 'Começar sem teste',
    startAnyway: 'Começar mesmo assim',
    skipWarning:
      'Ainda não ouvimos você. Se for o microfone errado, o app também não vai ouvir suas respostas.',
    skipWarningNoWords:
      'Ouvimos som, mas ainda nenhuma palavra. Se for o microfone errado, o app também não vai ouvir suas respostas.',
    fix: {
      title: 'Como resolver',
      pickOther:
        'Escolha outro microfone acima, geralmente o que tem o nome do seu headset, e veja se a barra se mexe quando você fala.',
      unmute: 'Verifique se o headset ou o microfone não foi silenciado por um botão ou chave.',
      systemWindows:
        'Nas configurações de som do Windows, verifique o dispositivo de entrada e se o volume dele não está em zero.',
      systemMac:
        'Nos Ajustes de Som do macOS, escolha o dispositivo de entrada e veja se o nível se mexe quando você fala.',
      systemOther:
        'Nas configurações de som do sistema, verifique o dispositivo de entrada e se o volume dele não está em zero.',
      replug: 'Desconecte e reconecte o headset USB ou Bluetooth e escolha-o de novo.',
      openSettings: 'Abrir configurações de som',
    },
  },

  micUnheard: {
    title: 'Faz um tempo que não ouvimos você',
    hintNoSound:
      'Seu microfone não está captando nenhum som. Se você estava respondendo, verifique se ele não está silenciado ou escolha outro.',
    hintNoWords:
      'Seu microfone capta som, mas nenhuma palavra. Se você estava respondendo, fale mais perto ou escolha outro microfone.',
    stealthHint: (combo: string) => `Pressione ${combo} para sair do modo furtivo e trocá-lo.`,
    change: 'Trocar microfone',
  },

  suggestionModeField: {
    label: 'Estilo das sugestões',
    hintOnly: 'Só dicas',
    hintOnlyDescription: 'Um título e palavras-chave para ler de relance. Recomendado.',
    fullSentences: 'Frases completas',
    fullSentencesDescription: 'A resposta completa, escrita como você a diria.',
    switchHint: (combo: string) =>
      `Pode ser trocado durante a entrevista pela barra de controle ou com ${combo}.`,
  },

  zoomField: {
    label: 'Tamanho da interface',
    smaller: 'Menor',
    larger: 'Maior',
    reset: 'Redefinir',
    description: (combo: string) => `Ajusta a escala do app inteiro. Também com ${combo}.`,
  },

  hideTaskbarField: {
    label: 'Ocultar o ícone da barra de tarefas durante entrevistas ao vivo',
    description:
      'Mantém a janela por cima de tudo (no macOS, o ícone do Dock também some). Ela não pode ser minimizada: abra o app de novo se ela sumir.',
  },
  hideFromCaptureField: {
    label: 'Ocultar a janela nas capturas de tela',
    description:
      'Compartilhamentos de tela e gravações não veem a janela do app. Vale também no modo furtivo.',
  },
  liveOpacityField: {
    label: 'Opacidade na entrevista ao vivo',
    description: (combo: string) =>
      `O quanto a janela fica transparente durante uma entrevista ao vivo. O modo furtivo tem seu próprio nível, alternado com ${combo}.`,
    lower: 'Mais transparente',
    higher: 'Mais opaca',
    current: (value: string) => `Opacidade na entrevista ao vivo: ${value}`,
  },
  mockHintsField: {
    label: 'Mostrar sugestões ao vivo nas entrevistas simuladas',
    description:
      'Mostra a resposta do assistente ao lado de cada pergunta, para comparar com a sua.',
  },

  languageField: {
    label: 'Idioma da entrevista',
    textOnly: 'só texto',
    reconnectFailed:
      'As sugestões mudaram de idioma, mas a transcrição ainda está reconectando. Pare e inicie o assistente se ela não voltar.',
    description: 'O idioma da transcrição e das suas sugestões.',
    noVoiceNotice:
      'O entrevistador vai escrever as perguntas em vez de falar. Você continua respondendo em voz alta, e a nota é a mesma.',
  },

  hotkeys: {
    dialogTitle: 'Atalhos de teclado',
    dialogDescription: 'Tudo o que você pode fazer sem tocar no app durante uma entrevista.',

    groups: {
      general: 'Geral',
      window: 'Gerenciar janela',
      panels: 'Rolar painéis',
      triggered: 'Sugestões sob demanda',
    },

    keys: {
      StopAll: {
        title: 'Parar tudo',
        description:
          'Para o assistente e sai do modo furtivo. Numa entrevista simulada, pergunta antes de encerrar.',
      },
      ToggleStealth: {
        title: 'Modo furtivo',
        description:
          'Durante uma entrevista ao vivo, transforma a janela numa sobreposição que deixa passar cliques, sem botão na barra de tarefas. As mesmas teclas a trazem de volta.',
      },
      StealthOpacity: {
        title: 'Opacidade no modo furtivo',
        description: 'Alterna a opacidade da janela no modo furtivo',
      },
      ToggleSuggestionMode: {
        title: 'Só dicas / Frases completas',
        description:
          'Alterna as sugestões entre só dicas (um título com palavras-chave para ler de relance) e frases completas. Funciona também no modo furtivo.',
      },
      PlaceWin: {
        title: 'Posicionar janela',
        description: 'Coloca a janela num canto, num lado ou no centro',
      },
      MoveWin: { title: 'Mover janela', description: 'Move a janela na direção indicada' },
      ResizeWin: {
        title: 'Redimensionar janela',
        description: 'Redimensiona a janela na direção indicada',
      },
      ZoomInOutReset: {
        title: 'Aumentar/Diminuir/Redefinir zoom',
        description: 'Ajusta ou redefine o zoom da interface',
      },
      ScrollLiveSuggestionPanel: {
        title: 'Rolar painel ao vivo',
        description: 'Rola para baixo, para cima ou até o fim no painel de sugestões ao vivo',
      },
      ScrollActionSuggestionPanel: {
        title: 'Rolar painel sob demanda',
        description: 'Rola para baixo, para cima ou até o fim no painel de sugestões sob demanda',
      },
      Capture: {
        title: 'Capturar tela',
        description: 'Tira uma captura de tela para as sugestões sob demanda',
      },
      ClearCaptures: { title: 'Limpar capturas', description: 'Limpa as capturas de tela' },
      TriggerWithoutCaptures: {
        title: 'Pedir uma sugestão',
        description: 'Responde às capturas pendentes ou, se não houver, à conversa',
      },
      TriggerWithCaptures: {
        title: 'Pedir sugestão com capturas',
        description:
          'Gera uma sugestão com base nas capturas de tela. Se não houver nenhuma, tenta tirar uma antes.',
      },
    },
  },

  inputPassword: {
    show: 'Mostrar senha',
    hide: 'Ocultar senha',
  },

  titlebar: {
    openCommandPalette: 'Abrir a paleta de comandos',
    searchActions: 'Buscar ações',
    unavailableDuringInterview: 'Indisponível durante uma entrevista',
    menu: 'Menu do app',
    minimize: 'Minimizar',
    maximize: 'Maximizar',
    close: 'Fechar',
  },

  titlebarMenu: {
    home: 'Início',
    account: 'Conta',
    configuration: 'Configurações',
    documentation: 'Documentação',
    language: 'Idioma do app',
    lightMode: 'Modo claro',
    darkMode: 'Modo escuro',
    theme: 'Tema',
    systemMode: 'Seguir o sistema',
    signOut: 'Sair',
  },

  commandPalette: {
    title: 'Paleta de comandos',
    description: 'Busque uma ação, uma página ou uma configuração.',
    searchPlaceholder: 'Buscar ações…',
    empty: 'Nenhuma ação encontrada.',
    groups: {
      goTo: 'Ir para',
      session: 'Sessão',
      app: 'Aplicativo',
    },
    home: 'Início',
    account: 'Conta',
    configuration: 'Configurações',
    subscribe: 'Assinatura',
    startMock: 'Iniciar entrevista simulada',
    startLive: 'Iniciar assistente ao vivo',
    switchToFullSentence: 'Mudar para frases completas',
    switchToHintOnly: 'Mudar para só dicas',
    documentation: 'Documentação',
    hotkeys: 'Atalhos de teclado',
    switchToLight: 'Mudar para o modo claro',
    switchToDark: 'Mudar para o modo escuro',
    signOut: 'Sair',
  },

  controlPanel: {
    stop: 'Parar',
    stopTooltip: 'Parar o assistente',
    stopRunningHint: 'Encerra a sessão, pergunta se você quer salvá-la e volta ao início',
    stopIdleHint: 'Nada em execução: inicie uma entrevista na tela inicial',
    stopTransientHint: 'Disponível quando a sessão estiver em execução',

    checks: {
      configUnavailable:
        'Não foi possível carregar sua configuração salva. Reconectando: tente de novo em instantes.',
      deviceNotFound: (deviceName: string) =>
        `O dispositivo de entrada de áudio "${deviceName}" não foi encontrado`,
    },
    startFailed: 'Não foi possível iniciar o assistente',

    /** The live connection and microphone indicator on the control bar. */
    signal: {
      listening: 'Ouvindo',
      reconnecting: 'Reconectando…',
      micLost: 'Sem sinal do microfone - recuperando…',
      systemLost: 'Sem áudio da chamada - recuperando…',
      bothLost: 'Sem áudio - recuperando…',
      mic: 'Seu microfone',
      system: 'Entrevistador (áudio da chamada)',
      inputConnected: 'conectado',
      inputReconnecting: 'reconectando…',
      inputLost: 'sem áudio - recuperando…',
      reconnectingHint: 'A conexão da transcrição caiu - reconectando automaticamente',
      lostHint: 'Outro aplicativo pode ter assumido o microfone ou os alto-falantes.',
      unheard: 'Não estamos ouvindo você',
      unheardHint:
        'Faz um tempo que nenhuma palavra chega do seu microfone. Se você estava falando, escolha outro microfone.',
      meterHint:
        'As barras se movem quando cada entrada capta som. Se as suas ficarem paradas enquanto você fala, escolha outro microfone.',
    },
  },

  audioGroup: {
    options: 'Opções de áudio',
    optionsSwapFailed:
      'Opções de áudio: não foi possível trocar o microfone, o anterior continua em uso',
    optionsDeviceNotFound: 'Opções de áudio: o microfone selecionado não foi encontrado',
    optionsUnheard: 'Opções de áudio: nenhuma palavra do microfone há algum tempo',
    dialogTitle: 'Opções de áudio',
    dialogDescription: 'Escolha o microfone que você usa para falar.',
    microphone: 'Microfone',
    selectPlaceholder: 'Selecione um microfone',
    switching: 'Trocando de microfone…',
    swapFailed: (deviceName: string) =>
      `Não foi possível trocar para ${deviceName}. Esta entrevista continua usando o microfone anterior. Pare e inicie o assistente para usá-lo.`,
    unheard:
      'Faz um tempo que nenhuma palavra chega deste microfone. Se você estava falando, escolha outro.',
    takesEffectImmediately: 'Vale na hora. A transcrição continua funcionando.',
  },

  languageGroup: {
    current: (languageName: string) => `Idioma da entrevista: ${languageName}`,
    currentHalfApplied: (languageName: string) =>
      `Idioma da entrevista: ${languageName} - a transcrição não mudou`,
    tooltip: (nativeName: string) => `Idioma da entrevista: ${nativeName}`,
    reconnecting: 'Reconectando a transcrição…',
    suggestionsOnly: 'Só as sugestões: a transcrição ainda está reconectando',
    speechAndSuggestions: 'Reconhecimento de fala e sugestões',
    menuLabel: 'Idioma da entrevista',
    halfApplied:
      'As sugestões mudaram, a transcrição não. Ela continua tentando: pare e inicie o assistente se não voltar.',
    willReconnect: 'A transcrição reconecta; a frase atual pode ser cortada.',
  },

  languageSearch: {
    placeholder: 'Buscar idiomas…',
    empty: 'Nenhum idioma encontrado.',
  },

  suggestionMode: {
    hintOnlyBadge: 'Só dicas',
    fullSentencesBadge: 'Frases completas',
    hintOnlyMode: 'Modo só dicas',
    fullSentenceMode: 'Modo frases completas',
    hintOnlySummary: 'Título + palavras-chave',
    fullSentenceSummary: 'Respostas escritas por inteiro',
    ariaHintOnly: 'Modo de sugestão: só dicas. Mudar para frases completas',
    ariaFullSentence: 'Modo de sugestão: frases completas. Mudar para só dicas',
  },

  toolsGroup: {
    enterStealth: 'Entrar no modo furtivo',
    stealthMode: 'Modo furtivo',
    stealthUnavailable:
      'Disponível quando a entrevista ao vivo estiver em execução: ainda não há nada a esconder.',
    stealthAvailable:
      'Transforma a janela numa sobreposição que deixa passar cliques, sem botão na barra de tarefas. O mesmo atalho a traz de volta.',
    captureScreenshot: 'Tirar captura de tela',
    captureScreenshotTooltip: 'Capturar tela',
    captureFailed: 'Não foi possível tirar a captura de tela',
    clearCaptures: 'Limpar as capturas de tela',
    clearCapturesTooltip: 'Limpar capturas',
    clearCapturesFailed: 'Não foi possível limpar as capturas',
    generateSuggestion: 'Gerar sugestão sob demanda',
    generateSuggestionTooltip: 'Pedir uma sugestão',
    generateSuggestionFailed: 'Não foi possível gerar a sugestão',
  },

  statusPanel: {
    showHotkeys: 'Ver atalhos',
    showHotkeysLabel: 'Ver os atalhos de teclado',
  },

  runningIndicator: {
    idle: 'Parado',
    starting: 'Iniciando',
    running: 'Ativo',
    stopping: 'Parando',
  },

  zoomControl: {
    reset: 'Redefinir zoom',
    zoomIn: 'Aumentar zoom',
    zoomOut: 'Diminuir zoom',
  },

  creditsDisplay: {
    freePlan: 'Grátis',
    /** The model tier, shown instead of the backend's exact model name. */
    freeModel: 'Modelo Lite',
    sotaModel: 'Modelo Max',
    planNames: {
      monthly: 'Mensal',
      quarterly: 'Trimestral',
      yearly: 'Anual',
      other: 'Assinante',
    },
    date: (ms: number) => new Date(ms).toLocaleDateString('pt-BR'),
    dateTime: (ms: number) =>
      `${new Date(ms).toLocaleDateString('pt-BR')}, ${new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}`,
    unlimitedUntil: (date: string) => `Ilimitado até ${date}`,
    endsIn: (days: number) => `Termina em ${days} ${n(days, 'dia', 'dias')}`,
    freeLeft: (availableTime: string) => `${availableTime} grátis`,
    duration: (hours: number, minutes: number) => {
      const parts: string[] = [];
      if (hours) parts.push(`${hours} h`);
      if (minutes) parts.push(`${minutes} min`);
      return parts.join(' ') || '0 min';
    },
    lessThanAMinute: 'Menos de 1 min',
    noFreeTimeLeft: 'Sem tempo grátis',
  },

  panels: {
    autoScroll: 'Rolagem automática',
    enableAutoScroll: 'Ativar a rolagem automática',
    scrollToBottom: 'Ir para o fim',
    goToNewest: 'Ir para a sugestão mais recente',

    interviewer: 'Entrevistador',
    suggestedAnswer: 'Resposta sugerida',

    liveSuggestions: 'Sugestões ao vivo',
    hintAfterQuestion: 'A sugestão aparece depois da pergunta.',
    noSuggestions: 'Ainda não há sugestões',
    idleNoGeneration: 'Parado: nada gerado ainda',

    triggeredSuggestions: 'Sugestões sob demanda',
    noTriggeredSuggestions: 'Ainda não há sugestões sob demanda',
    suggestionCanceled: 'Sugestão cancelada',
    sendingCapture: 'Enviando captura…',
    captureReady: (combo: string) => `Pressione ${combo} para obter uma resposta`,
    askAgain: (combo: string) => `Pressione ${combo} para perguntar de novo`,

    mockInterview: 'Entrevista simulada',
    questionProgress: (current: number, total: number) => `Pergunta ${current} de ${total}`,
    preparingFirstQuestion: 'Preparando sua primeira pergunta…',
    you: 'Você',
    followUp: 'Pergunta complementar',
    skipped: 'Pulada',
    noAnswer: 'Sem resposta',
  },

  saveHistory: {
    saveAsWord: 'Salvar como Word',
    saveAsMarkdown: 'Salvar como Markdown',
    formatHintLive: 'Word para compartilhar ou imprimir, Markdown para guardar como texto simples.',
    formatHintMock:
      'Word para compartilhar ou imprimir, Markdown para guardar junto com suas notas.',
    exportFailed: 'Não foi possível exportar a entrevista',

    live: {
      start: {
        title: 'Salvar esta entrevista antes de começar outra?',
        body: 'A transcrição e as sugestões serão perdidas.',
        discard: 'Começar sem salvar',
      },
      close: {
        title: 'Salvar esta entrevista antes de fechar?',
        body: 'A transcrição e as sugestões serão perdidas.',
        discard: 'Fechar sem salvar',
      },
      update: {
        title: 'Salvar esta entrevista antes de instalar a atualização?',
        body: 'O app reinicia, e a transcrição e as sugestões serão perdidas.',
        discard: 'Instalar sem salvar',
      },
      signout: {
        title: 'Salvar esta entrevista antes de sair?',
        body: 'A transcrição e as sugestões serão perdidas.',
        discard: 'Sair sem salvar',
      },
      'web-account': {
        title: 'Salvar esta entrevista antes de abrir sua conta?',
        body: 'Trocar a senha no site encerra a sessão neste app, e a transcrição e as sugestões seriam perdidas.',
        discard: 'Abrir sem salvar',
      },
      stop: {
        title: 'Salvar esta entrevista?',
        body: 'A entrevista terminou. A transcrição e as sugestões ainda não foram salvas em lugar nenhum.',
        discard: 'Descartar e voltar ao início',
      },
      'mock-done': {
        title: 'Salvar seu relatório antes de concluir?',
        body: 'Sua nota, o feedback e suas respostas serão perdidos.',
        discard: 'Concluir sem salvar',
      },
      'mock-again': {
        title: 'Salvar este relatório antes da próxima rodada?',
        body: 'Esta nota, o feedback e suas respostas serão substituídos.',
        discard: 'Treinar de novo sem salvar',
      },
    },

    mock: {
      start: {
        title: 'Salvar primeiro o relatório da entrevista simulada?',
        body: 'Este relatório e suas respostas serão perdidos.',
        discard: 'Começar sem salvar',
      },
      close: {
        title: 'Salvar o relatório da entrevista simulada antes de fechar?',
        body: 'Este relatório e suas respostas serão perdidos.',
        discard: 'Fechar sem salvar',
      },
      update: {
        title: 'Salvar o relatório da entrevista simulada antes de instalar a atualização?',
        body: 'O app reinicia, e este relatório e suas respostas serão perdidos.',
        discard: 'Instalar sem salvar',
      },
      signout: {
        title: 'Salvar o relatório da entrevista simulada antes de sair?',
        body: 'Este relatório e suas respostas serão perdidos.',
        discard: 'Sair sem salvar',
      },
      'web-account': {
        title: 'Salvar o relatório da entrevista simulada antes de abrir sua conta?',
        body: 'Trocar a senha no site encerra a sessão neste app, e este relatório e suas respostas seriam perdidos.',
        discard: 'Abrir sem salvar',
      },
      stop: {
        title: 'Salvar o relatório da entrevista simulada?',
        body: 'A entrevista terminou. Este relatório ainda não foi salvo em lugar nenhum.',
        discard: 'Descartar e voltar ao início',
      },
    },
  },

  screenCapture: {
    hide: 'Ocultar janela',
    capturableLabel: 'Visível na captura',
    capturableHint:
      'Compartilhamentos de tela e gravações veem esta janela. Ative "Ocultar a janela nas capturas de tela" em Configurações para escondê-la.',
    limitedLabel: 'Proteção limitada',
    limitedHint:
      'Escondida da maioria das capturas, mas no macOS gravadores mais novos e alguns apps de reunião ainda podem vê-la.',
    protectedLabel: 'Invisível na captura',
    protectedHint: 'Compartilhamentos de tela e gravações não veem esta janela.',
    capturableTitle: 'Compartilhamentos de tela veem esta janela',
    capturableDescription:
      'Quem vir seu compartilhamento ou gravação vê o app, inclusive no modo furtivo.',
    limitedTitle: 'Ocultação limitada no macOS',
    limitedDescription: 'No macOS, gravadores recentes e alguns apps de reunião ainda a veem.',
    hideIcon: 'Ocultar ícone',
    taskbarVisibleTitle: 'Sua barra de tarefas mostra o ícone do app',
    dockVisibleTitle: 'Seu Dock mostra o ícone do app',
    iconVisibleDescription:
      'Compartilhar a tela inteira mostra o ícone. Ocultá-lo também mantém a janela por cima.',
    taskbarHiddenTitle: 'Ícone da barra de tarefas oculto',
    dockHiddenTitle: 'Ícone do Dock oculto',
    iconHiddenDescription: 'Oculto durante a entrevista; a janela fica por cima.',
    iconVisibleHint: 'Compartilhar a tela inteira mostra o ícone. O modo furtivo o oculta.',
  },

  contextReminder: {
    title: 'Nenhum contexto de entrevista definido',
    description:
      'As sugestões serão escritas só a partir do seu perfil, sem saber a vaga para a qual você está concorrendo.',
    descriptionNoProfile:
      'As sugestões serão gerais, sem o seu currículo e sem a vaga para a qual você está concorrendo.',
    noProfile:
      'Não há currículo na sua conta, então as respostas ficam gerais e não inventam nada sobre você. Adicione-o para receber respostas sobre a sua própria experiência.',
    hint: 'Adicione a descrição da vaga, anotações de etapas anteriores, uma carta de apresentação ou qualquer outra informação sobre esta entrevista para respostas sob medida.',
    edit: 'Adicionar contexto',
    proceed: 'Começar mesmo assim',
    setTitle: 'Seu contexto está atualizado?',
    setDescription:
      'As sugestões e as perguntas simuladas seguem o contexto salvo na sua conta. Se ele ainda descreve uma entrevista anterior, elas vão se basear na vaga errada.',
    review: 'Revisar contexto',
    confirm: 'Está atualizado',
    notSet: 'Não definido',
  },

  permissionGate: {
    title: 'Permissões necessárias',
    microphone: 'Microfone',
    micChecking: 'Verificando…',
    micGranted: 'Acesso concedido',
    micBlocked: 'Ative em Ajustes do Sistema e clique em Verificar de novo',
    micRequired: 'Necessário para captar sua voz',
    grantAccess: 'Conceder acesso',
    openSettings: 'Abrir Ajustes',
    screenRecording: 'Gravação de tela',
    screenChecking: 'Verificando…',
    screenNeedsRelaunch: 'Concedido: reinicie o app para aplicar antes de começar',
    screenGranted: 'Acesso concedido',
    screenNotDetermined: 'Será pedido quando a gravação começar',
    screenBlocked: 'Ative em Ajustes do Sistema e reinicie o app para aplicar',
    systemAudio: 'Áudio do sistema',
    systemAudioRequired: 'Necessário para ouvir o entrevistador. Toca um som curto e baixo.',
    systemAudioChecking: 'Aguardando o som de teste… Se o macOS pedir, permita o acesso.',
    systemAudioNotHeard:
      'O som não foi ouvido. Ative em Ajustes do Sistema e clique em Verificar de novo. Você pode começar mesmo assim, mas talvez o entrevistador não seja ouvido.',
    restartApp: 'Reiniciar app',
    checking: 'Verificando…',
    checkAgain: 'Verificar de novo',
    start: 'Começar',
  },

  exportToast: {
    exported: (format: string) => `Entrevista exportada como ${format}`,
    markdown: 'Markdown',
    word: 'Word',
    openFileLabel: 'Abrir o arquivo exportado',
    openFile: 'Abrir arquivo',
    showInFolderLabel: 'Mostrar o arquivo exportado na pasta',
    showInFolder: 'Mostrar na pasta',
    dismiss: 'Dispensar',
  },

  notices: {
    connecting: 'Conectando ao servidor…',
    starting: 'Iniciando…',
    stopping: 'Parando…',
    dismiss: 'Dispensar',
  },

  updateNotification: {
    available: (version: string) => `Atualização obrigatória: v${version}`,
    availableDescription:
      'Esta atualização é obrigatória. Ela é baixada em segundo plano e, até ser instalada, alguns recursos podem não funcionar.',
    downloading: (percent: string) => `Baixando atualização… ${percent}%`,
    downloadProgress: (transferredMb: string, totalMb: string) =>
      `${transferredMb} MB / ${totalMb} MB`,
    downloaded: (version: string) => `Atualização obrigatória pronta: v${version}`,
    downloadedDescriptionMac:
      'Instale agora: abra o instalador e arraste o app para Aplicativos. Até lá, alguns recursos podem não funcionar.',
    downloadedDescription:
      'Reinicie agora para instalar. Até lá, alguns recursos podem não funcionar.',
    openInstaller: 'Abrir instalador',
    restartNow: 'Reiniciar agora',
  },

  mock: {
    setup: {
      title: 'Entrevista simulada',
      description:
        'A IA pergunta, você responde em voz alta. Nada é salvo, a menos que você exporte.',
      start: 'Iniciar entrevista simulada',
      starting: 'Iniciando…',
      seniority: 'Senioridade',
      seniorityOptions: {
        junior: 'Júnior',
        mid: 'Pleno',
        senior: 'Sênior',
        staff: 'Staff+',
      },
      questions: 'Perguntas',
      questionOption: (count: number, minutes: number) =>
        `${count} ${n(count, 'pergunta', 'perguntas')}, ~${minutes} min`,
      difficulty: 'Dificuldade',
      difficultyOptions: {
        easy: {
          label: 'Aquecimento',
          description: 'Perguntas diretas, cada uma com um único pedido claro.',
        },
        standard: {
          label: 'Padrão',
          description: 'O que um entrevistador comum perguntaria de verdade.',
        },
        hard: {
          label: 'Difícil',
          description: 'Perguntas incisivas sobre trade-offs e casos-limite.',
        },
      },
      languageDescription:
        'O idioma em que o entrevistador pergunta, em que tudo é transcrito e em que seu feedback chega.',
      estimate: (minutes: number) => `Normalmente leva cerca de ${minutes} min.`,
      unlimited: 'Ilimitado com a sua assinatura.',
      covers: (minutes: number) =>
        `Seu tempo grátis cobre cerca de ${minutes} ${n(minutes, 'minuto', 'minutos')}.`,
      endsEarly: 'A sessão termina quando seu tempo grátis acaba, e você ainda recebe o relatório.',
    },

    session: {
      heading: 'Sessão de entrevista simulada',
      starting: 'Iniciando…',
      generating: 'Pensando na próxima pergunta…',
      evaluating: 'Pensando…',
      scoring: 'Avaliando a entrevista…',
      stopping: 'Encerrando a entrevista…',
      speaking:
        'O entrevistador está falando. Seu microfone fica desligado enquanto a pergunta toca.',
      readThenReady:
        'Leia a pergunta. Sua resposta só começa a ser gravada quando você pressionar “Começar a responder”.',
      listening: 'Ouvindo…',
      ready: 'Começar a responder',
      doneAnswering: 'Terminei',
      doneAnsweringTooltip: 'Envie sua resposta e siga em frente',
      toggleHints: 'Ativar ou desativar as sugestões ao vivo',
      hintsOn: 'Sugestões ao vivo: ativadas',
      hintsOff: 'Sugestões ao vivo: desativadas',
      hintsOnHint: 'Mostra o que o assistente ao vivo responderia',
      hintsOffHint: 'Treine sem sugestões',
      endInterview: 'Encerrar entrevista',
      howTo: (done: string) =>
        `Responda em voz alta, como numa entrevista real. Pressione “${done}” quando terminar. Uma pausa longa também envia sua resposta.`,
      pausing: 'Continue falando ou sua resposta será enviada em',
      nothingHeard: 'Não ouvimos nada. Verifique seu microfone. A pergunta será pulada em',
      notHearing: 'Conexão perdida - reconectando. O que você disser agora pode não ser ouvido.',
      microphoneLost: 'Seu microfone parou de funcionar. Verifique se ele está conectado.',
      endTitle: 'Encerrar a entrevista?',
      endScored:
        'Suas respostas até aqui serão avaliadas agora. Não será possível voltar às perguntas restantes.',
      endEmpty: 'Você ainda não respondeu nada, então não haverá relatório.',
      endWhileScoring:
        'Seu relatório ainda está sendo escrito. Se encerrar agora, suas respostas ficam salvas aqui, mas sem nota.',
      keepGoing: 'Continuar',
      startFailed: 'Não foi possível iniciar a entrevista simulada',
      startingPage: 'Iniciando a entrevista simulada…',
    },

    report: {
      heading: 'Relatório da entrevista simulada',
      verdictExcellent: 'Excelente',
      verdictStrong: 'Muito bom',
      verdictDeveloping: 'Em desenvolvimento',
      verdictNeedsWork: 'Precisa melhorar',
      scoreFailed: (reason: string) =>
        `Não foi possível gerar a nota geral (${reason}). Suas respostas continuam abaixo e ainda podem ser exportadas.`,
      scoreAgain: 'Avaliar de novo',
      scoring: 'Avaliando…',
      overallScore: 'Nota geral',
      strengths: 'Pontos fortes',
      gaps: 'Pontos a melhorar',
      nothingNoted: 'Nada específico a destacar.',
      perQuestion: 'Detalhes por pergunta',
      yourAnswer: 'Sua resposta',
      noAnswerRecorded: '(nenhuma resposta gravada)',
      score: 'Nota',
      strongerAnswer: 'Resposta melhor',
      saveAsWord: 'Salvar como Word',
      saveAsMarkdown: 'Salvar como Markdown',
      exportFailed: 'Não foi possível exportar o relatório',
      practiseAgain: 'Treinar de novo',
      done: 'Concluir',
    },
  },

  mainRoute: {
    redirectingToLogin: 'Redirecionando para o login…',
    authenticating: 'Autenticando…',
    awaitingFirstQuestion: {
      title: 'Aguardando a primeira pergunta…',
      starting: 'Iniciando sua entrevista…',
      description:
        'As sugestões aparecem aqui assim que o entrevistador perguntar algo. Atalhos úteis durante a entrevista:',
      interviewerUnheard:
        'Estamos ouvindo você, mas ainda não o entrevistador. Verifique se o som da chamada está saindo neste computador.',
    },
  },

  documentation: {
    intro: (appName: string) =>
      `O ${appName} é um assistente com IA que melhora suas entrevistas com sugestões em tempo real e recomendações de código a partir da tela.`,
    docsLead: 'Para a documentação completa, acesse ',
    docsLinkText: (domain: string) => `${domain}/docs`,
    docsTrailing: '. Pressione Cmd/Ctrl+K em qualquer lugar do app para buscar uma ação.',

    lostWindow: {
      title: 'Perdeu a janela?',
      body: (appName: string) =>
        `No modo furtivo, o ${appName} sai da barra de tarefas e do Dock do macOS para não aparecer quando você compartilha a tela, o que também significa que uma janela minimizada não tem botão para clicar. Basta abrir o ${appName} de novo: ele não abre uma segunda cópia, e sim traz esta janela de volta. Fora do modo furtivo, o botão da barra de tarefas e o ícone do Dock continuam lá, a menos que você tenha ativado "Ocultar o ícone da barra de tarefas durante entrevistas ao vivo".`,
    },

    language: {
      title: 'Entrevistas em outro idioma',
      oneSetting:
        'Uma única configuração vale para a sessão toda: qual modelo de fala transcreve a chamada, em que idioma as sugestões são escritas e o idioma do relatório exportado. Altere-a pelo botão de idioma da barra de controle, na página de configurações ou na janela de configuração da entrevista simulada: todos mudam a mesma coisa.',
      supported: (count: number) => `${count} idiomas disponíveis:`,
      midInterview:
        'Você pode mudar durante a entrevista. As sugestões seguem na hora, a partir da próxima resposta. O reconhecimento de fala demora um pouco mais: ele reconecta, então a frase dita naquele instante pode sair cortada na transcrição.',
      textOnly:
        'Numa entrevista simulada, um idioma marcado como “só texto” na janela de configuração não tem voz disponível: o entrevistador escreve as perguntas em vez de falar. Você continua respondendo em voz alta, e a nota não muda.',
      appLanguageTitle: 'O app tem o próprio idioma',
      appLanguageBody:
        'O idioma acima é o da entrevista. O idioma em que o próprio app está escrito (botões, títulos e mensagens) é uma configuração separada na página de configurações, e é também a primeira pergunta da configuração inicial. Um não é deduzido do outro: quem fala russo e faz entrevista em inglês quer a transcrição em inglês e o app em russo.',
    },

    microphone: {
      title: 'Trocar de microfone durante a entrevista',
      body: 'O botão do microfone na barra de controle continua disponível durante a entrevista. Se o headset descarregar, for desconectado ou já for o dispositivo errado desde o início, escolha outro ali em vez de parar o assistente: parar apaga também a transcrição e as sugestões.',
      immediate:
        'A troca vale na hora e a transcrição continua, então nada é cortado. Se o dispositivo escolhido não puder ser aberto (desconectado ou em uso por outro app), a entrevista continua com o anterior e o app avisa.',
    },

    suggestionStyle: {
      title: 'Sugestões só com dicas ou com frases completas',
      body: 'O modo Só dicas é o padrão: cada sugestão chega como um título de uma linha com palavras-chave, para você captar de relance e continuar falando. O modo Frases completas escreve a resposta como ela seria dita: mais para ler, menos para improvisar.',
      switching: (combo: string) =>
        `Alterne entre os dois na barra de controle, na página de configurações ou com ${combo}, que também funciona no modo furtivo. As sugestões que já estão na tela mantêm o estilo em que foram geradas; só a próxima muda.`,
    },

    settings: {
      title: 'Onde ficam suas configurações',
      accountLabel: 'Conta',
      accountBody:
        ' guarda quem você é: o nome que você usa, o perfil ou currículo de onde saem as sugestões e o contexto da vaga. Sua senha, seu plano e seus pagamentos ficam na sua conta no site, que você acessa a partir dela.',
      configurationLabel: 'Configurações',
      configurationBody:
        ' guarda como a entrevista funciona: o idioma do app, seu microfone (com teste), o idioma da entrevista e o estilo das sugestões. Nada precisa ser salvo; cada mudança vale na hora.',
      both: 'As duas estão na barra de navegação à esquerda e na paleta Cmd/Ctrl+K. Na primeira vez que você abre o app, a configuração inicial passa por tudo isso.',
    },

    hotkeys: 'Atalhos',
  },

  payment: {
    title: 'Assinatura',
    historyLink: 'Histórico de pagamentos',

    buy: {
      extend: 'Estender',
      opening: 'Abrindo…',
      checkoutOnWeb: 'O pagamento abre no navegador, onde você confirma sua conta para continuar.',
      openFailed: 'Não foi possível abrir o navegador.',
      features: {
        unlimited: 'Entrevistas ao vivo e simuladas ilimitadas',
        model: 'Nosso modelo de IA mais avançado',
        noRenewal: 'Pré-pago - sem renovação automática',
      },
      currentPlan: 'Seu plano',
      subscribedUntil: (plan: string, date: string) => `${plan}, até ${date}`,
      daysLeft: (days: number) => `${n(days, 'Resta', 'Restam')} ${days} ${n(days, 'dia', 'dias')}`,
      freePlan: 'Plano grátis',
      freeLeft: (duration: string) => `${duration} de entrevistas restantes no modelo Lite.`,
      freeUsedUp: 'Seu tempo grátis acabou. Assine para continuar suas entrevistas.',
      duration: (hours: number, minutes: number) => {
        const parts: string[] = [];
        if (hours) parts.push(`${hours} ${n(hours, 'hora', 'horas')}`);
        if (minutes) parts.push(`${minutes} ${n(minutes, 'minuto', 'minutos')}`);
        return parts.join(' e ') || '0 minutos';
      },
      loadingPlans: 'Carregando planos…',
      mostPopular: 'Mais popular',
      planDescriptions: {
        monthly: 'Entrevistas ilimitadas no modelo Max por um mês',
        quarterly: 'Entrevistas ilimitadas no modelo Max por três meses',
        yearly: 'Entrevistas ilimitadas no modelo Max por um ano',
      },
      perMonth: ' / mês',
      billedAs: (price: number, months: number) =>
        `US$ ${price} pagos uma vez, por ${months} ${n(months, 'mês', 'meses')}`,
      save: (percent: number) => `Economize ${percent}%`,
      prepaid: 'Pagamento único em criptomoeda. Um passe nunca se renova sozinho.',
      refundPrompt: 'Precisa de reembolso?',
      refundContact: 'Fale com o suporte',
      extends:
        'Sua assinatura está ativa: o tempo de um novo passe é somado a partir da data de término atual.',
      buy: 'Escolher',
    },

    errors: {
      getPlans: 'Não foi possível obter os planos',
    },
  },

  settingsToasts: {
    saveMicrophoneFailed: 'Não foi possível salvar o microfone selecionado',
    microphoneSwapFailed: 'Salvo, mas a entrevista continua usando o microfone anterior',
    microphoneSwapFailedHint:
      'Verifique se o dispositivo está conectado e depois pare e inicie o assistente.',
    saveLanguageFailed: 'Não foi possível salvar o idioma da entrevista',
    languageHalfApplied: 'As sugestões mudaram de idioma; a transcrição ainda está reconectando',
    languageHalfAppliedHint: 'Ela continua tentando. Pare e inicie o assistente se não voltar.',
    saveSuggestionModeFailed: 'Não foi possível salvar o modo de sugestão',
    saveMockHintsFailed: 'Não foi possível salvar a configuração de sugestões ao vivo',
    saveHideTaskbarFailed:
      'Não foi possível salvar a configuração da barra de tarefas. Tente de novo.',
    saveAllowScreenCaptureFailed:
      'Não foi possível salvar a configuração de captura de tela. Tente de novo.',
    saveLiveOpacityFailed:
      'Não foi possível salvar a opacidade da entrevista ao vivo. Tente de novo.',
    saveUiLanguageFailed: 'Não foi possível salvar o idioma do app',
  },

  assistant: {
    cannotReachServer:
      'Não foi possível acessar o servidor. Verifique sua conexão e tente de novo.',
    microphoneUnavailable:
      'Não foi possível abrir o microfone. Verifique se ele está conectado, se o acesso foi permitido e se nenhum outro app o está usando.',
    mockRunning: 'Pare a entrevista simulada antes de iniciar uma sessão ao vivo.',
    stoppedUncleanly: 'O assistente parou, mas nem tudo foi encerrado corretamente',
    stoppedUncleanlyHint: 'Reinicie o app se transcrições ou sugestões continuarem chegando.',
    startFailed: 'Não foi possível iniciar o assistente',
    stopFailed: 'Não foi possível parar o assistente',
    screenCaptureTimedOut: 'A captura de tela demorou demais. Tente de novo.',
  },

  creditGate: {
    tooLow: 'Tempo grátis insuficiente para começar',
    outOfCredits: 'Seu tempo grátis acabou: a sessão terminou',
    outOfCreditsHint: 'Assine para ter entrevistas ilimitadas.',
    replaced: 'Entrevista encerrada: outra começou nesta conta',
    replacedHint: 'Cada conta só pode ter uma entrevista em andamento por vez.',
    lowBalance: (minutes: number) =>
      `${n(minutes, 'Resta', 'Restam')} cerca de ${minutes} ${n(minutes, 'minuto', 'minutos')} de tempo grátis`,
    lowBalanceHint: 'A sessão termina quando seu tempo grátis acaba.',
    tooLowHint:
      'Uma sessão precisa de pelo menos um minuto. Assine para ter entrevistas ilimitadas no modelo Max.',
    subscribe: 'Ver planos',
  },

  subscriptionExpiry: {
    endingSoon: (days: number) => `Sua assinatura termina em ${days} ${n(days, 'dia', 'dias')}`,
    endingSoonHint:
      'Compre outro passe para manter as entrevistas ilimitadas. O tempo dele é somado a partir da data de término atual.',
    ended: 'Sua assinatura terminou',
    endedHint: 'Agora as entrevistas usam seu tempo grátis no modelo Lite.',
  },

  trialNotice: {
    freeTierLead: 'Plano grátis: 15 minutos de entrevistas com todos os recursos no modelo ',
    freeTier: 'Lite',
    freeTierTail: '.',
    sotaLead: 'Assine para ter entrevistas ilimitadas no modelo ',
    sota: 'Max',
    sotaTail: '.',
  },
};

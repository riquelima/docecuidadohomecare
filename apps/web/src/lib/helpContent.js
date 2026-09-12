/**
 * helpContent.js — Fonte única de conteúdo de ajuda contextual.
 *
 * ─────────────────────────────────────────────────────────────────
 * SCHEMA DE CADA ENTRADA (HelpEntry)
 * ─────────────────────────────────────────────────────────────────
 *
 * Cada entrada é indexada pelo pathname da rota ('/dashboard', etc.)
 *
 * {
 *   title:           string           — nome da tela
 *   icon:            string           — nome do ícone Lucide
 *   description:     string           — resumo (1-2 frases)
 *
 *   // Todas as seções aceitam: string | HelpItem
 *   whenToUse:       HelpContent[]    — quando acessar esta tela
 *   howToUse:        HelpContent[]    — como operar passo a passo
 *   recommendedFlow: HelpContent[]    — sequência ideal de uso
 *   dependencies:    HelpContent[]    — pré-requisitos e módulos necessários
 *   moduleImpacts:   HelpContent[]    — o que é afetado ao usar esta tela
 *   commonErrors:    HelpContent[]    — erros frequentes e como evitá-los
 *   bestPractices:   HelpContent[]    — dicas para usar bem o módulo
 *
 *   _meta: {                          — metadados para expansão futura
 *     relatedPaths?: string[]         — rotas relacionadas (para links internos)
 *     docsUrl?:      string           — URL de documentação externa
 *     videoUrl?:     string           — URL de tutorial em vídeo
 *   }
 * }
 *
 * ─────────────────────────────────────────────────────────────────
 * SCHEMA HelpContent (item de conteúdo)
 * ─────────────────────────────────────────────────────────────────
 *
 * Forma simples (retrocompatível):
 *   "Texto simples da dica"
 *
 * Forma rica (objeto):
 *   { type: 'text',    content: '...' }         — texto simples
 *   { type: 'warning', content: '...' }         — aviso crítico (vermelho)
 *   { type: 'tip',     content: '...' }         — dica positiva (verde)
 *   { type: 'link',    label: '...', href: '/' }— link interno ou externo
 *   { type: 'video',   url: '...', title: '...' }  — (futuro, renderiza placeholder)
 *   { type: 'image',   url: '...', alt: '...' }    — (futuro, renderiza placeholder)
 *
 * ─────────────────────────────────────────────────────────────────
 * PARA ADICIONAR UMA NOVA PÁGINA:
 *   1. Adicionar entrada com a chave = pathname da rota
 *   2. Preencher os campos obrigatórios: title, icon, description
 *   3. Preencher ao menos whenToUse, howToUse e commonErrors
 *   4. Seções vazias ou ausentes são ignoradas silenciosamente
 * ─────────────────────────────────────────────────────────────────
 */

const HELP_CONTENT = {

  // ══════════════════════════════════════════════════════════════════
  // GERENCIAL
  // ══════════════════════════════════════════════════════════════════

  '/dashboard': {
    title: 'Dashboard',
    icon: 'LayoutDashboard',
    description: 'Visão consolidada da operação em tempo real: pacientes ativos, escalas do dia, alertas pendentes e indicadores financeiros do período.',
    whenToUse: [
      'No início do dia para checar o status geral da operação.',
      'Quando precisar de uma visão rápida do volume de atendimentos.',
      'Para identificar alertas críticos sem navegar módulo a módulo.',
      'Antes de tomar decisões operacionais ou financeiras do dia.',
    ],
    howToUse: [
      'Os cards de resumo exibem totais do período selecionado.',
      'Alertas em vermelho exigem ação imediata.',
      'Clique em qualquer card para navegar direto ao módulo correspondente.',
      { type: 'tip', content: 'Use o Dashboard como ponto de partida diário — ele direciona você para onde há mais urgência.' },
    ],
    recommendedFlow: [
      'Abrir o Dashboard ao entrar no sistema.',
      'Verificar alertas críticos (vermelho) primeiro.',
      'Checar escalas do dia para confirmar cobertura.',
      'Revisar indicadores financeiros do mês.',
    ],
    dependencies: [
      'Não possui pré-requisitos — disponível imediatamente após o login.',
      { type: 'tip', content: 'Quanto mais módulos estiverem preenchidos, mais rico será o Dashboard.' },
    ],
    moduleImpacts: [
      'Apenas leitura — não modifica nenhum dado do sistema.',
      'Reflete em tempo real os dados de Pacientes, Escala, Alertas e Financeiro.',
    ],
    commonErrors: [
      { type: 'warning', content: 'Dados parecem desatualizados: recarregue a página — o Dashboard não atualiza automaticamente em tempo real.' },
      'Card exibindo zero: pode indicar que não há dados cadastrados para o período selecionado.',
    ],
    bestPractices: [
      { type: 'tip', content: 'Comece o dia abrindo o Dashboard antes de qualquer outro módulo.' },
      'Verifique os alertas vermelho diariamente — problemas não resolvidos se acumulam.',
      'Exporte relatórios mensais a partir dos dados consolidados no Dashboard.',
    ],
    _meta: {
      relatedPaths: ['/alertas', '/escala', '/relatorios'],
    },
  },

  '/alertas': {
    title: 'Alertas',
    icon: 'Bell',
    description: 'Central de notificações automáticas do sistema: documentos vencidos, escalas sem cobertura, pagamentos pendentes e eventos operacionais críticos.',
    whenToUse: [
      'Verificar todos os dias ao começar o trabalho.',
      'Quando o Dashboard indicar alertas críticos pendentes.',
      'Após cadastrar profissionais ou criar escalas — para confirmar que não há pendências.',
    ],
    howToUse: [
      'Alertas são gerados automaticamente pelo sistema — não é necessário criar manualmente.',
      'Marque como "Resolvido" somente após tomar a ação necessária.',
      'Filtre por tipo (documento, escala, financeiro) para priorizar.',
      { type: 'warning', content: 'Marcar como resolvido sem agir no problema é perigoso — o sistema pode parar de alertar sobre aquele item.' },
    ],
    recommendedFlow: [
      'Checar alertas no início do expediente.',
      'Priorizar os críticos (vermelho) antes dos avisos (amarelo).',
      'Navegar até o módulo indicado pelo alerta para resolver a causa raiz.',
      'Retornar a Alertas e marcar como resolvido somente após agir.',
    ],
    dependencies: [
      'Os alertas são gerados automaticamente pelos módulos: Profissionais, Pacientes, Escala e Financeiro.',
      'Nenhuma configuração manual é necessária para receber alertas.',
    ],
    moduleImpacts: [
      'Não modifica dados de nenhum módulo — apenas notifica.',
      'Alimentado automaticamente por: Profissionais (docs vencidos), Escala (sem cobertura), Financeiro (pagamentos atrasados), Pacientes (docs vencidos).',
    ],
    commonErrors: [
      { type: 'warning', content: 'Ignorar alertas amarelos: podem se tornar críticos em poucos dias se não forem tratados.' },
      'Resolver o alerta sem ir ao módulo correto: o alerta some mas o problema permanece.',
    ],
    bestPractices: [
      { type: 'tip', content: 'Reserve 5 minutos no início de cada dia para verificar e tratar os alertas pendentes.' },
      'Trate primeiro os alertas de documentos vencidos — podem bloquear atendimentos.',
      'Alertas de escala sem cobertura devem ser resolvidos no mesmo dia.',
    ],
    _meta: {
      relatedPaths: ['/dashboard', '/cuidadoras', '/escala'],
    },
  },

  '/relatorios': {
    title: 'Relatórios',
    icon: 'FileText',
    description: 'Geração de relatórios operacionais e financeiros: atendimentos realizados, pagamentos, recebimentos e indicadores de desempenho por período.',
    whenToUse: [
      'Para prestação de contas a clientes ou gestores.',
      'No fechamento mensal para análise de desempenho.',
      'Para exportar dados para a contabilidade ou auditoria.',
      'Antes de reuniões de gestão para ter os números em mãos.',
    ],
    howToUse: [
      'Selecione o tipo de relatório e defina o período.',
      'Aplique filtros por paciente, profissional ou centro de custo.',
      'Exporte em PDF ou Excel conforme necessidade.',
      { type: 'tip', content: 'Use filtros combinados (período + profissional + paciente) para relatórios precisos de auditoria.' },
    ],
    recommendedFlow: [
      'Fechar o período: confirmar atendimentos, pagamentos e recebimentos.',
      'Acessar Relatórios e selecionar o tipo desejado.',
      'Definir período e filtros.',
      'Gerar, revisar e exportar.',
    ],
    dependencies: [
      'Os dados dos relatórios vêm de todos os módulos — quanto mais completo o preenchimento, mais preciso o relatório.',
      { type: 'warning', content: 'Gerar relatório com período em aberto (atendimentos não confirmados) produz dados incompletos.' },
      'Para relatórios financeiros, confirme que Recebimentos e Pagamentos do período estão lançados.',
    ],
    moduleImpacts: [
      'Apenas leitura — não modifica nenhum dado.',
      'Reflete o estado consolidado de todos os módulos no período selecionado.',
    ],
    commonErrors: [
      'Relatório vazio: verificar se o período selecionado tem dados lançados.',
      { type: 'warning', content: 'Dados divergentes com a contabilidade: confirmar que todos os registros foram fechados antes de exportar.' },
    ],
    bestPractices: [
      { type: 'tip', content: 'Feche sempre o mês (confirme escalas e financeiro) antes de gerar relatórios oficiais.' },
      'Exporte e arquive os relatórios mensais em pasta organizada por competência.',
      'Relatórios para clientes devem ser gerados após conciliar os recebimentos.',
    ],
    _meta: {
      relatedPaths: ['/fluxo-caixa', '/recebimentos', '/pagamentos'],
    },
  },

  '/historico': {
    title: 'Histórico',
    icon: 'History',
    description: 'Visão histórica da atividade dos profissionais: plantões realizados, pagamentos efetuados e movimentação financeira ao longo do tempo.',
    whenToUse: [
      'Para consultar o histórico completo de um profissional.',
      'Para verificar pagamentos de períodos anteriores.',
      'Para auditar inconsistências no financeiro.',
      'Antes de negociar reajuste salarial com um profissional.',
    ],
    howToUse: [
      'Filtre por profissional e defina o período de análise.',
      'Visualize plantões realizados e valores pagos lado a lado.',
      'Compare com recibos emitidos para validação.',
    ],
    recommendedFlow: [
      'Selecionar o profissional desejado.',
      'Definir o período de consulta.',
      'Comparar os plantões com os valores pagos.',
      'Exportar se necessário para referência ou auditoria.',
    ],
    dependencies: [
      'Requer que Pagamentos e Escala do período tenham sido registrados.',
      'Profissional deve estar cadastrado no módulo Profissionais.',
    ],
    moduleImpacts: [
      'Apenas leitura — não modifica dados.',
      'Reflete Pagamentos e Escala do período consultado.',
    ],
    commonErrors: [
      'Período sem registros: confirmar se o profissional estava ativo no período consultado.',
      { type: 'warning', content: 'Histórico divergindo do recibo: verificar se houve adiantamentos que não foram registrados antes do fechamento.' },
    ],
    bestPractices: [
      { type: 'tip', content: 'Use o Histórico como base antes de qualquer negociação salarial — evita divergências.' },
      'Consulte o histórico antes de abrir reclamações de pagamento com um profissional.',
    ],
    _meta: {
      relatedPaths: ['/pagamentos', '/adiantamentos', '/cuidadoras'],
    },
  },

  // ══════════════════════════════════════════════════════════════════
  // OPERACIONAL
  // ══════════════════════════════════════════════════════════════════

  '/pacientes': {
    title: 'Pacientes',
    icon: 'UserCheck',
    description: 'Cadastro e gestão dos pacientes atendidos: dados pessoais, contatos, endereço, tipo de atendimento e vínculos com profissionais e contratos.',
    whenToUse: [
      'Para cadastrar um novo paciente.',
      'Para atualizar informações de contato ou endereço.',
      'Para consultar o histórico de atendimento de um paciente.',
      'Para verificar qual profissional está alocado a cada paciente.',
    ],
    howToUse: [
      'Use o botão "Novo Paciente" para cadastrar.',
      'Pesquise por nome ou CPF na barra de busca.',
      'Clique no paciente para abrir o perfil completo.',
      { type: 'tip', content: 'Preencha todos os campos de contato do responsável — são essenciais para comunicação em emergências.' },
    ],
    recommendedFlow: [
      'Cadastrar com dados pessoais e contato do responsável.',
      'Associar ao contrato (via Propostas ou manualmente).',
      'Gerar o PAD.',
      'Criar a Escala de atendimento.',
    ],
    dependencies: [
      'Não possui pré-requisitos para o cadastro inicial.',
      { type: 'tip', content: 'Para gerar escala automaticamente, o paciente precisa ter contrato e PAD ativos.' },
    ],
    moduleImpacts: [
      'Escala: usa dados do paciente para gerar e exibir atendimentos.',
      'Recebimentos: cada cobrança é vinculada a um paciente ativo.',
      'PAD: depende do cadastro e do contrato do paciente.',
      'Alertas: documentos vencidos do paciente geram alertas automáticos.',
    ],
    commonErrors: [
      { type: 'warning', content: 'Paciente sem contrato ativo: a geração automática de escala não funcionará.' },
      'CPF duplicado: o sistema bloqueia o cadastro — verifique se o paciente já existe com outro nome.',
      'Endereço incompleto: pode impedir o cadastro do contrato em algumas configurações.',
    ],
    bestPractices: [
      { type: 'tip', content: 'Mantenha sempre atualizado o contato do responsável legal — é o primeiro a ser acionado em emergências.' },
      'Registre o diagnóstico e as restrições médicas no campo de observações.',
      'Revise os dados do paciente a cada renovação de contrato.',
    ],
    _meta: {
      relatedPaths: ['/propostas', '/plano-assistencial', '/escala'],
    },
  },

  '/cuidadoras': {
    title: 'Profissionais',
    icon: 'Users',
    description: 'Cadastro e gestão dos profissionais de cuidado: dados pessoais, documentação, configuração de pagamento, tipo de vínculo e disponibilidade.',
    whenToUse: [
      'Para cadastrar um novo profissional.',
      'Para atualizar dados bancários ou de contato.',
      'Para configurar o modelo de pagamento (valor fixo, por plantão, por hora).',
      'Para verificar ou renovar documentação vencida.',
    ],
    howToUse: [
      'Use "Novo Profissional" para cadastrar.',
      'Configure o pagamento na aba de dados financeiros dentro do cadastro.',
      'Gerencie documentos na aba "Documentos" do profissional.',
      { type: 'warning', content: 'O status "Ativo/Inativo" controla se o profissional aparece para seleção na Escala. Profissionais inativos não aparecem.' },
    ],
    recommendedFlow: [
      'Cadastrar com dados pessoais completos.',
      'Adicionar documentação obrigatória (RG, CPF, CTPS, etc.).',
      'Configurar o modelo e valor de pagamento.',
      'Ativar o profissional e vinculá-lo via Escala.',
    ],
    dependencies: [
      'Não possui pré-requisitos para o cadastro inicial.',
      'Para calcular pagamentos, a configuração de remuneração deve estar preenchida.',
      { type: 'link', label: 'Configurar remuneração em Configuração (Financeiro)', href: '/financeiro-config' },
    ],
    moduleImpacts: [
      'Escala: profissional ativo aparece como opção de alocação.',
      'Pagamentos: calculado com base na configuração de remuneração do profissional.',
      'Adiantamentos: vinculados ao profissional e descontados no pagamento.',
      'Alertas: documentos vencidos geram alertas automáticos.',
      'Histórico: todo o histórico de plantões e pagamentos fica vinculado ao cadastro.',
    ],
    commonErrors: [
      { type: 'warning', content: 'Sem configuração de pagamento: o cálculo financeiro retorna zero para este profissional.' },
      'Documentos vencidos: geram alertas automáticos e podem bloquear novos vínculos.',
      'Profissional inativo: não aparece nas opções de seleção na Escala.',
    ],
    bestPractices: [
      { type: 'tip', content: 'Configure o valor de pagamento logo no cadastro — evita inconsistências nos primeiros pagamentos.' },
      'Mantenha os documentos sempre atualizados para evitar alertas desnecessários.',
      'Registre observações de perfil (especialidades, restrições) para facilitar alocações futuras.',
    ],
    _meta: {
      relatedPaths: ['/escala', '/pagamentos', '/adiantamentos', '/historico'],
    },
  },

  '/escala': {
    title: 'Escala',
    icon: 'Calendar',
    description: 'Gestão dos atendimentos diários: visualização, criação e edição de plantões por profissional, paciente e turno. Central operacional do sistema.',
    whenToUse: [
      'Para visualizar a escala da semana ou do mês.',
      'Para criar ou editar atendimentos manualmente.',
      'Para gerenciar coberturas, substituições e ausências.',
      'Para confirmar ou registrar plantões realizados.',
    ],
    howToUse: [
      'Navegue entre semanas e meses usando as setas.',
      'Clique em um slot vazio para criar um novo atendimento.',
      // ACAD-CONT-002 (28/08/2026): dizia "…ou registrar ocorrências". Não existe
      // formulário de ocorrência em tela alguma, e a aba Timeline do paciente não
      // recebe eventos de nenhum fluxo. Esta linha de ajuda era uma das fontes que
      // levaram o material de treinamento a ensinar um fluxo inexistente — ajuda
      // que promete o que o produto não faz custa o dia de quem procura o botão.
      'Clique em um atendimento existente para editar os turnos, os profissionais e as observações.',
      { type: 'tip', content: 'Use o gerador automático por PAD no início de cada mês para economizar tempo.' },
    ],
    recommendedFlow: [
      'Gerar a escala automática pelo PAD no início do mês.',
      'Revisar e ajustar manualmente os atendimentos conforme necessário.',
      'Confirmar atendimentos realizados ao final de cada dia ou semana.',
      'Exportar para uso no fechamento financeiro.',
    ],
    dependencies: [
      { type: 'warning', content: 'Para geração automática: o paciente precisa ter PAD ativo com itens configurados.' },
      'Profissionais devem estar com status "Ativo" para aparecer na seleção.',
      'Pacientes devem ter contrato vigente para que o atendimento gere cobrança.',
      { type: 'link', label: 'Configurar PAD', href: '/plano-assistencial' },
    ],
    moduleImpacts: [
      'Financeiro (Pagamentos): os atendimentos confirmados são a base de cálculo dos pagamentos.',
      'Financeiro (Recebimentos): atendimentos geram cobranças vinculadas ao contrato do paciente.',
      'Alertas: ausências e falta de cobertura geram alertas automáticos.',
      'Histórico: todos os plantões realizados ficam registrados no histórico dos profissionais.',
    ],
    commonErrors: [
      { type: 'warning', content: 'Plantão duplicado: mesmo profissional + paciente + turno + data já existente gera duplicidade financeira.' },
      'Paciente sem contrato ativo: atendimento criado sem vínculo financeiro — não gerará cobrança.',
      'Confirmar atendimento antes de realizá-lo: distorce os dados de produtividade e financeiro.',
    ],
    bestPractices: [
      { type: 'tip', content: 'Confirme os atendimentos do dia anterior sempre pela manhã — mantém o financeiro atualizado.' },
      'Use a geração automática + ajustes pontuais, evite criar tudo manualmente.',
      // ACAD-CONT-002: mesma razão da linha acima. O registro possível hoje é a
      // observação no próprio atendimento — e, para o fato que precisa de
      // formalização, o documento "Registro de Intercorrência".
      'Anote faltas, atrasos e substituições nas observações do atendimento, no mesmo dia em que ocorrem.',
    ],
    _meta: {
      relatedPaths: ['/plano-assistencial', '/pacientes', '/cuidadoras', '/pagamentos'],
    },
  },

  // ══════════════════════════════════════════════════════════════════
  // COMERCIAL
  // ══════════════════════════════════════════════════════════════════

  '/leads': {
    title: 'Leads',
    icon: 'Users2',
    description: 'Porta de entrada oficial da Jornada Comercial: registro e qualificação de potenciais clientes, antes da criação de uma Proposta.',
    whenToUse: [
      'Ao receber um novo contato/interessado em contratar atendimento.',
      'Para acompanhar a temperatura e o estágio de qualificação de cada contato.',
      'Antes de avançar para Estudo Comercial e Proposta.',
    ],
    howToUse: [
      'Cadastre o Lead com origem, dados de contato e temperatura.',
      'Avance o status conforme a qualificação evolui (Novo → Contato Inicial → Estudo Comercial...).',
      { type: 'tip', content: 'Use o Kanban para visualizar rapidamente em que etapa do funil cada Lead está.' },
    ],
    recommendedFlow: [
      'Criar o Lead com os dados iniciais do contato.',
      'Qualificar (Contato Inicial → Estudo Comercial).',
      'Gerar a Proposta Rascunho a partir do Lead qualificado.',
      'Acompanhar até a Conversão em Contrato.',
    ],
    dependencies: [
      'Não possui pré-requisitos externos — é o ponto de entrada do fluxo comercial.',
    ],
    moduleImpacts: [
      'Propostas: geradas a partir de um Lead em Estudo Comercial.',
      'Contratos: resultado final da jornada, após aprovação da Proposta.',
    ],
    commonErrors: [
      'Avançar o status sem preencher dados mínimos de contato: dificulta o acompanhamento comercial.',
      'Duplicar Leads do mesmo contato: use a busca antes de cadastrar um novo.',
    ],
    bestPractices: [
      'Mantenha a temperatura do Lead atualizada — ajuda a priorizar follow-ups.',
      'Registre a origem correta para medir a eficácia dos canais de captação.',
    ],
    _meta: {
      relatedPaths: ['/propostas', '/contratos'],
    },
  },

  '/propostas': {
    title: 'Propostas',
    icon: 'ClipboardList',
    description: 'Gestão do funil comercial: criação de propostas de atendimento, definição de modalidades e valores negociados, e conversão automática em paciente ativo.',
    whenToUse: [
      'Quando um novo cliente solicitar atendimento.',
      'Para registrar o tipo de cuidado e os valores acordados.',
      'Para converter um cliente prospectado em paciente ativo.',
    ],
    howToUse: [
      'Crie uma proposta com os dados do cliente e o tipo de atendimento.',
      'Adicione os itens (modalidade, turno, valor).',
      { type: 'tip', content: 'Ao usar "Converter", o sistema cria automaticamente Paciente, Contrato e PAD — poupando tempo de cadastro manual.' },
    ],
    recommendedFlow: [
      'Criar proposta → preencher dados do cliente.',
      'Adicionar itens da proposta (modalidade + valor).',
      'Aguardar aprovação interna.',
      'Converter → Paciente + Contrato + PAD são criados automaticamente.',
      'Acessar Escala para gerar os primeiros atendimentos.',
    ],
    dependencies: [
      'Não possui pré-requisitos externos — é o ponto de entrada do fluxo comercial.',
      'Para propostas com modalidade personalizada, ter em mãos o detalhamento dos turnos e dias da semana.',
    ],
    moduleImpacts: [
      'Pacientes: criado automaticamente na conversão.',
      'Contratos: gerado com os valores definidos na proposta.',
      'PAD: criado com a modalidade e frequência da proposta.',
      'Configuração (Financeiro): as regras de faturamento são vinculadas ao contrato gerado.',
    ],
    commonErrors: [
      { type: 'warning', content: 'Proposta sem itens: não pode ser convertida. Adicione ao menos um item antes de converter.' },
      'Tipo "Personalizado" sem definir turnos específicos: gera ambiguidade na geração automática de escala.',
      'Tentar converter uma proposta já convertida: o sistema bloqueia a operação.',
    ],
    bestPractices: [
      { type: 'tip', content: 'Preencha todos os detalhes da modalidade antes de converter — o PAD gerado será mais preciso.' },
      'Use o status da proposta (rascunho, enviado, aprovado, convertido) para rastrear o funil comercial.',
      'Registre o valor real negociado, não o tabelado — o contrato usará esse valor.',
    ],
    _meta: {
      relatedPaths: ['/plano-assistencial', '/pacientes', '/escala'],
    },
  },

  '/contratos': {
    title: 'Contratos',
    icon: 'FileSignature',
    description: 'Contratos gerados a partir de Propostas aprovadas e convertidas — controla o status (Rascunho → Enviado → Assinado → Vigente) e ativa Cliente + Paciente + PAD ao entrar em vigência.',
    whenToUse: [
      'Após a conversão de uma Proposta aprovada.',
      'Para acompanhar e avançar o status de um contrato até a vigência.',
      'Para consultar contratos já vigentes de um paciente/cliente.',
    ],
    howToUse: [
      'Avance o status manualmente (Rascunho → Enviado → Assinado) conforme o andamento da assinatura.',
      { type: 'warning', content: 'A transição para "Vigente" não é um simples avanço de status: ela cria Cliente, Paciente e PAD automaticamente — confirme antes de ativar.' },
    ],
    recommendedFlow: [
      'Proposta aprovada → Converter em Contrato (Rascunho).',
      'Enviar ao cliente para assinatura.',
      'Marcar como Assinado ao receber de volta.',
      'Ativar (Vigente) — gera Cliente + Paciente + PAD automaticamente.',
    ],
    dependencies: [
      'Requer uma Proposta aprovada e convertida — não é possível criar um Contrato diretamente nesta tela.',
    ],
    moduleImpacts: [
      'Pacientes: criado na ativação do contrato (status Vigente).',
      'PAD: criado junto com o paciente na ativação.',
      'Leads: o Lead de origem é congelado somente quando o contrato entra em vigência.',
    ],
    commonErrors: [
      { type: 'warning', content: 'Tentar ativar (Vigente) um contrato sem revisar os dados: a ativação cria registros reais de Cliente/Paciente/PAD, não é reversível com um simples "desfazer".' },
    ],
    bestPractices: [
      'Confira vigência e valores antes de marcar como Assinado.',
      'Use o filtro de Paciente/Vigência para localizar contratos específicos rapidamente.',
    ],
    _meta: {
      relatedPaths: ['/propostas', '/pacientes', '/plano-assistencial'],
    },
  },

  '/plano-assistencial': {
    title: 'PAD',
    icon: 'ClipboardPlus',
    description: 'Define o plano de cuidado individualizado por paciente: modalidades de atendimento, frequência, turnos e profissionais envolvidos. Base para geração automática de escala.',
    whenToUse: [
      'Após converter uma proposta em paciente ativo.',
      'Para ajustar o plano de cuidado de um paciente existente.',
      'Antes de gerar escalas automáticas para um período.',
    ],
    howToUse: [
      'Selecione o paciente e o contrato vigente.',
      'Adicione itens ao plano: modalidade, turno e frequência.',
      'Configure "Frequência Personalizada" com dias da semana específicos quando necessário.',
      { type: 'tip', content: 'Use "Gerar Escala por Plano" para criar atendimentos automaticamente para o período desejado — muito mais rápido que criar manualmente.' },
    ],
    recommendedFlow: [
      'Plano é criado automaticamente na conversão da proposta — revisar o que foi gerado.',
      'Ajustar itens conforme necessidade clínica real do paciente.',
      'Definir frequência e dias da semana para cada modalidade.',
      'Gerar escala para o mês corrente.',
    ],
    dependencies: [
      { type: 'warning', content: 'Requer paciente cadastrado com contrato vigente — sem contrato não é possível criar ou gerar escala pelo plano.' },
      'Modalidade "Personalizado" exige que os dias_semana sejam preenchidos antes de gerar escala.',
    ],
    moduleImpacts: [
      'Escala: base para geração automática de atendimentos.',
      'Atendimentos: criados com a origem "plano_assistencial" para rastreabilidade.',
      'Contratos: o plano é versionado por contrato — alterações no contrato geram nova versão do plano.',
    ],
    commonErrors: [
      { type: 'warning', content: 'Modalidade "Personalizado" sem dias_semana preenchidos: a escala não será gerada para esses itens.' },
      'Plano sem contrato associado: não é possível gerar escala.',
      'Versão de plano desatualizada: verifique se há uma versão mais recente vinculada ao contrato vigente.',
    ],
    bestPractices: [
      { type: 'tip', content: 'Revise o plano gerado automaticamente na conversão — frequência e turnos podem precisar de ajuste fino.' },
      'Documente observações clínicas relevantes nos campos de cada item do plano.',
      'Ao renovar contrato, revise e atualize o PAD.',
    ],
    _meta: {
      relatedPaths: ['/propostas', '/pacientes', '/escala'],
    },
  },

  // ══════════════════════════════════════════════════════════════════
  // FINANCEIRO
  // ══════════════════════════════════════════════════════════════════

  '/recebimentos': {
    title: 'Recebimentos',
    icon: 'TrendingUp',
    description: 'Gestão das receitas da empresa: controle do que foi faturado e efetivamente recebido por paciente, com status e histórico de pagamentos dos clientes.',
    whenToUse: [
      'Para registrar pagamentos recebidos dos clientes.',
      'Para identificar inadimplentes e acionar cobrança.',
      'No fechamento mensal para conciliar receitas.',
    ],
    howToUse: [
      'Filtre por paciente, periodo ou status (pendente / recebido / atrasado).',
      'Clique no recebimento e marque como "Recebido" apos confirmar o pagamento.',
      { type: 'tip', content: 'Use "Exportar" para gerar planilha para a contabilidade com todos os recebimentos do periodo.' },
    ],
    recommendedFlow: [
      'Verificar recebimentos pendentes no inicio do mes.',
      'Confirmar os pagamentos recebidos conforme chegam.',
      'Identificar inadimplentes para acionar cobranca.',
      'Conciliar com o Fluxo de Caixa ao fechar o periodo.',
    ],
    dependencies: [
      'Requer pacientes com contratos ativos - os recebimentos sao gerados automaticamente com base nos contratos.',
      { type: 'link', label: 'Configurar regras de faturamento em Configuração (Financeiro)', href: '/financeiro-config' },
    ],
    moduleImpacts: [
      'Fluxo de Caixa: recebimentos alimentam o lado positivo do fluxo.',
      'Competencias: receitas sao alocadas por competencia mensal.',
      'Relatorios: compoem a receita bruta do periodo.',
    ],
    commonErrors: [
      { type: 'warning', content: 'Recebimento duplicado: verificar historico antes de marcar um novo pagamento - evita inconsistencia financeira.' },
      'Valor divergente: conferir se o contrato foi atualizado apos reajuste.',
    ],
    bestPractices: [
      { type: 'tip', content: 'Confirme os recebimentos semanalmente - facilita a gestao do fluxo de caixa e identificacao de inadimplentes.' },
      'Concilie os recebimentos com o extrato bancario antes de fechar o mes.',
    ],
    _meta: {
      relatedPaths: ['/fluxo-caixa', '/financeiro-config', '/relatorios'],
    },
  },

  '/pagamentos': {
    title: 'Pagamentos',
    icon: 'CreditCard',
    description: 'Controle de pagamentos aos profissionais: calculo automatico baseado na escala realizada, historico por periodo e status de pagamento.',
    whenToUse: [
      'No fechamento quinzenal ou mensal para pagar os profissionais.',
      'Para consultar o historico de pagamento de um profissional especifico.',
    ],
    howToUse: [
      'Selecione o periodo e filtre por profissional se necessario.',
      'O sistema calcula automaticamente com base na escala confirmada.',
      { type: 'warning', content: 'Revise os adiantamentos antes de confirmar o pagamento - eles sao descontados automaticamente do total.' },
      'Registre a data do pagamento efetivo apos realizar a transferencia.',
    ],
    recommendedFlow: [
      'Confirmar todos os atendimentos da escala do periodo.',
      'Verificar adiantamentos pendentes.',
      'Selecionar o periodo em Pagamentos.',
      'Revisar plantoes, conferir descontos e confirmar.',
      'Registrar a data do pagamento realizado.',
    ],
    dependencies: [
      { type: 'warning', content: 'Os atendimentos da escala precisam estar confirmados antes de fechar o pagamento.' },
      'A configuracao de remuneracao do profissional deve estar preenchida.',
      { type: 'link', label: 'Verificar adiantamentos pendentes', href: '/adiantamentos' },
    ],
    moduleImpacts: [
      'Adiantamentos: descontados automaticamente no calculo do pagamento.',
      'Fluxo de Caixa: pagamentos reduzem o saldo disponivel.',
      'Historico: o pagamento confirmado compoem o historico do profissional.',
    ],
    commonErrors: [
      { type: 'warning', content: 'Fechar pagamento sem confirmar a escala: o calculo ficara incompleto.' },
      'Configuracao de pagamento ausente: o sistema calcula como zero para esse profissional.',
    ],
    bestPractices: [
      { type: 'tip', content: 'Sempre confira adiantamentos antes de finalizar o pagamento - evita pagamentos a maior.' },
      'Feche os pagamentos em dia fixo todo mes para manter previsibilidade financeira.',
    ],
    _meta: {
      relatedPaths: ['/adiantamentos', '/escala', '/historico', '/fluxo-caixa'],
    },
  },

  '/adiantamentos': {
    title: 'Adiantamentos',
    icon: 'Wallet',
    description: 'Registro e controle de adiantamentos concedidos aos profissionais, com desconto automatico no proximo fechamento de pagamento.',
    whenToUse: [
      'Quando um profissional solicitar adiantamento de salario.',
      'Para registrar vales ou pagamentos parciais antecipados.',
    ],
    howToUse: [
      'Crie um registro de adiantamento informando o valor, data e profissional.',
      'O sistema desconta automaticamente o valor no proximo fechamento de pagamento.',
      { type: 'tip', content: 'Consulte o historico de adiantamentos de um profissional antes de aprovar um novo.' },
    ],
    recommendedFlow: [
      'Registrar o adiantamento no momento da concessao.',
      'Comunicar ao profissional o desconto no proximo pagamento.',
      'Verificar o desconto no proximo fechamento.',
    ],
    dependencies: [
      'O profissional deve estar cadastrado e ativo no sistema.',
      'Para desconto automatico: o adiantamento deve ser registrado antes de fechar o pagamento.',
    ],
    moduleImpacts: [
      'Pagamentos: o valor do adiantamento e descontado automaticamente no fechamento seguinte.',
      'Fluxo de Caixa: registrado como saida financeira no momento da concessao.',
    ],
    commonErrors: [
      { type: 'warning', content: 'Adiantamento sem vinculo ao profissional correto: nao sera descontado automaticamente.' },
      'Valor superior ao pagamento do periodo: gera saldo negativo - tratar manualmente no proximo ciclo.',
    ],
    bestPractices: [
      { type: 'tip', content: 'Registre o adiantamento imediatamente quando concedido - evita esquecer o desconto no fechamento.' },
      'Mantenha um limite maximo de adiantamento por profissional para controle financeiro.',
    ],
    _meta: {
      relatedPaths: ['/pagamentos', '/cuidadoras', '/fluxo-caixa'],
    },
  },

  '/despesas': {
    title: 'Despesas',
    icon: 'Receipt',
    description: 'Registro de despesas operacionais da empresa: aluguel, materiais, servicos contratados, despesas fixas e variaveis.',
    whenToUse: [
      'Para lancar despesas fixas mensais (aluguel, internet, etc.).',
      'Para registrar compras ou servicos contratados pontualmente.',
      'No fechamento mensal para apurar os custos operacionais.',
    ],
    howToUse: [
      'Crie uma despesa informando categoria, valor e data de competencia.',
      'Marque como "Recorrente" para lancamento automatico todo mes.',
      { type: 'tip', content: 'Vincule cada despesa a um Centro de Custo para analise de rentabilidade segmentada por area.' },
    ],
    recommendedFlow: [
      'Lancar despesas no momento em que ocorrem.',
      'Categorizar corretamente para nao distorcer relatorios.',
      'Marcar como recorrente as despesas fixas mensais.',
      'Revisar todas as despesas ao final do mes.',
    ],
    dependencies: [
      'Centros de Custo devem estar configurados para categorizacao avancada.',
      'Nao ha pre-requisito obrigatorio para o lancamento basico.',
    ],
    moduleImpacts: [
      'Fluxo de Caixa: despesas reduzem o saldo disponivel.',
      'Relatorios: compoem o resultado operacional.',
    ],
    commonErrors: [
      { type: 'warning', content: 'Despesa sem categoria: dificulta analise e distorce relatorios por tipo de custo.' },
      'Despesa recorrente lancada em duplicidade: verificar se o lancamento automatico ja foi feito.',
    ],
    bestPractices: [
      { type: 'tip', content: 'Categorize rigorosamente todas as despesas - a qualidade dos relatorios depende disso.' },
      'Use a funcionalidade "Recorrente" para despesas fixas - evita esquecimentos mensais.',
    ],
    _meta: {
      relatedPaths: ['/fluxo-caixa', '/relatorios'],
    },
  },

  '/fluxo-caixa': {
    title: 'Fluxo de Caixa',
    icon: 'BarChart3',
    description: 'Visao consolidada das entradas e saidas financeiras: posicao atual do caixa, resultado do periodo e projecao futura.',
    whenToUse: [
      'Para verificar a saude financeira do periodo.',
      'Para projetar capacidade de pagamento nos proximos dias.',
      'Antes de tomar decisoes de investimento ou novas contratacoes.',
    ],
    howToUse: [
      'Selecione o periodo de analise (semana, mes, trimestre).',
      'Visualize entradas (Recebimentos) versus saidas (Pagamentos + Despesas).',
      { type: 'tip', content: 'Identifique periodos de deficit projetado para planejar cobranças com antecedencia.' },
    ],
    recommendedFlow: [
      'Verificar semanalmente para antecipar problemas de liquidez.',
      'Apos confirmar recebimentos e pagamentos da semana, revisar o saldo.',
      'Fechar mensalmente apos confirmar todos os modulos financeiros.',
    ],
    dependencies: [
      { type: 'warning', content: 'O Fluxo de Caixa so e confíavel se Recebimentos, Pagamentos, Adiantamentos e Despesas estiverem fechados para o periodo.' },
      'Nenhuma entrada direta - consolida automaticamente os outros modulos financeiros.',
    ],
    moduleImpacts: [
      'Apenas leitura - consolida Recebimentos, Pagamentos, Adiantamentos e Despesas.',
      'Nao modifica dados de nenhum modulo.',
    ],
    commonErrors: [
      { type: 'warning', content: 'Fluxo negativo inesperado: verificar se ha despesas nao categorizadas ou pagamentos nao registrados.' },
      'Projecao incorreta: confirmar que todos os recebimentos do periodo foram lancados.',
    ],
    bestPractices: [
      { type: 'tip', content: 'Feche o mes financeiro antes de usar o Fluxo de Caixa como base de decisao.' },
      'Use o Fluxo de Caixa para planejar datas de pagamento com base nos recebimentos esperados.',
    ],
    _meta: {
      relatedPaths: ['/recebimentos', '/pagamentos', '/despesas', '/adiantamentos'],
    },
  },

  '/financeiro-config': {
    title: 'Configuração',
    icon: 'Landmark',
    description: 'Configuracao das regras de faturamento e pagamento: base de calculo, ciclo de cobranca dos clientes e modelo de remuneracao dos profissionais.',
    whenToUse: [
      'Ao criar um novo contrato que requer regra de faturamento especifica.',
      'Para alterar o ciclo de cobranca de um cliente existente.',
      'Para definir como o sistema calcula os pagamentos a profissionais.',
    ],
    howToUse: [
      'Configure a base de calculo: valor fixo, por plantao, por hora ou por diaria.',
      'Defina o ciclo: mensal, quinzenal, semanal ou por plantao.',
      { type: 'warning', content: 'Para profissionais, configure separadamente a base e o ciclo de pagamento - os campos sao independentes dos clientes.' },
    ],
    recommendedFlow: [
      'Configurar junto a criacao do contrato (faturamento de cliente).',
      'Configurar junto ao cadastro do profissional (pagamento).',
      'Revisar apos reajustes negociados.',
    ],
    dependencies: [
      'Para faturamento de cliente: o paciente e o contrato devem existir.',
      { type: 'warning', content: 'Esta configuracao e a base de todos os calculos financeiros - erros aqui se propagam para Recebimentos e Pagamentos.' },
    ],
    moduleImpacts: [
      'Pagamentos (profissionais): base de todo o calculo de remuneracao.',
      'Recebimentos (clientes): regra de faturamento gerada a partir desta configuracao.',
    ],
    commonErrors: [
      { type: 'warning', content: 'Base de calculo incorreta: todos os pagamentos e faturamentos serao calculados com o valor errado.' },
      'Sem configuracao: o sistema usa zero como padrao - nenhum calculo financeiro sera feito.',
    ],
    bestPractices: [
      { type: 'tip', content: 'Configure este modulo antes de criar os primeiros contratos - evita retrabalho.' },
      'Apos reajuste, atualize a configuracao antes do proximo fechamento financeiro.',
    ],
    _meta: {
      relatedPaths: ['/recebimentos', '/pagamentos', '/propostas'],
    },
  },

  // ══════════════════════════════════════════════════════════════════
  // ADMINISTRACAO
  // ══════════════════════════════════════════════════════════════════

  '/configuracoes': {
    title: 'Configuracoes',
    icon: 'Settings',
    description: 'Personalizacao visual do sistema: tema da sidebar, cor de destaque e preferencias de exibicao.',
    whenToUse: [
      'Para ajustar o visual do sistema a identidade da empresa.',
      'Para alternar entre tema claro, escuro ou colorido.',
    ],
    howToUse: [
      'Escolha o estilo da sidebar: branco, escuro ou colorido.',
      'Se colorido, selecione a cor no seletor de cores.',
      { type: 'tip', content: 'O sistema ajusta automaticamente o contraste do texto (WCAG AA) - qualquer cor pode ser usada com seguranca.' },
    ],
    recommendedFlow: [
      'Configurar uma vez durante a implantacao com as cores da empresa.',
      'Ajustar conforme feedback dos usuarios.',
    ],
    dependencies: [
      'Nenhum pre-requisito.',
      'Apenas usuarios com perfil admin tem acesso a esta tela.',
    ],
    moduleImpacts: [
      'Apenas visual - nao afeta dados, regras de negocio ou permissoes.',
    ],
    commonErrors: [
      'Cor muito clara no modo colorido: o sistema ajusta o contraste automaticamente.',
    ],
    bestPractices: [
      { type: 'tip', content: 'Use a cor principal da identidade visual da empresa para reforcar o branding interno.' },
      'O tema escuro e recomendado para uso em ambientes com baixa luminosidade.',
    ],
    _meta: {
      relatedPaths: ['/usuarios'],
    },
  },

  '/usuarios': {
    title: 'Usuarios',
    icon: 'UserCog',
    description: 'Gestao dos usuarios do sistema: criacao de contas, atribuicao de perfis de acesso e controle de permissoes.',
    whenToUse: [
      'Para criar acesso ao sistema para um novo colaborador.',
      'Para ajustar o nivel de acesso de um usuario existente.',
      'Para desativar o acesso de colaboradores que sairam da empresa.',
    ],
    howToUse: [
      'Crie o usuario informando e-mail e senha temporaria.',
      'Atribua o perfil: admin, gerencial ou operacional.',
      { type: 'tip', content: 'O usuario recebe acesso imediatamente - comunique as credenciais de forma segura.' },
    ],
    recommendedFlow: [
      'Criar o usuario com o perfil minimo necessario.',
      'Comunicar as credenciais por canal seguro.',
      'O usuario faz login e altera a senha na primeira entrada.',
      'Revisar o perfil apos 30 dias de uso.',
    ],
    dependencies: [
      'Apenas usuarios com perfil admin tem acesso a esta tela.',
      'O e-mail nao pode estar cadastrado em outro usuario ativo.',
    ],
    moduleImpacts: [
      'Perfil admin: acesso total a todos os modulos.',
      'Perfil gerencial: acesso a todos os modulos exceto Administracao.',
      'Perfil operacional: acesso apenas a Escala, Pacientes, Profissionais, Dashboard e Alertas.',
    ],
    commonErrors: [
      { type: 'warning', content: 'Perfil admin para usuarios operacionais: risco de acesso indevido a dados financeiros e configuracoes sensiveis.' },
      'E-mail ja cadastrado: verificar se o usuario ja existe como inativo.',
    ],
    bestPractices: [
      { type: 'tip', content: 'Aplique o principio do menor privilegio: conceda apenas o perfil minimo necessario.' },
      'Desative imediatamente usuarios de colaboradores que sairam da empresa.',
    ],
    _meta: {
      relatedPaths: ['/configuracoes'],
    },
  },

  // ── /pendencias ───
  '/pendencias': {
    title: 'Pendencias Operacionais',
    description: 'Central de gestao de problemas operacionais. Transforma as inconsistencias identificadas pela Saude do Sistema em itens acionaveis, priorizados e rastraveis pela equipe.',
    whenToUse: [
      'Sempre que a Saude do Sistema encontrar inconsistencias — clique em "Gerar Pendencias" para importa-las.',
      'Quando a equipe identificar um problema operacional que nao aparece na auditoria automatica.',
      'No inicio da semana como rotina de triagem operacional.',
      { type: 'tip', content: 'Execute a Saude do Sistema primeiro, depois acesse Pendencias para gerar os itens automaticamente.' },
    ],
    howToUse: [
      'Clique em "Gerar Pendencias" para importar inconsistencias da Saude do Sistema (deduplicado — nao cria duplicatas).',
      'Filtre por severidade, categoria ou status para focar no que e mais urgente.',
      'Clique nos cards de severidade (Critica/Alta/Media/Baixa) para filtrar rapidamente.',
      'Clique em qualquer linha da tabela para abrir os detalhes e o workflow de status.',
      'Use os botoes de acao rapida na tabela para iniciar ou resolver sem abrir o modal.',
      'Atribua um Responsavel em cada pendencia para rastreabilidade.',
    ],
    recommendedFlow: [
      'Acessar Saude do Sistema para obter findings atualizados.',
      'Voltar para Pendencias e clicar em "Gerar Pendencias".',
      'Filtrar por Criticas e atribuir responsavel imediato.',
      'Mover para "Em andamento" ao iniciar a correcao.',
      'Corrigir no modulo indicado pelo botao "Ir ao modulo".',
      'Retornar e marcar como "Resolvida" com uma observacao.',
      'Re-executar Saude do Sistema para confirmar que a inconsistencia foi sanada.',
    ],
    dependencies: [
      'Depende da Saude do Sistema para geracao automatica de pendencias.',
      'Depende da colecao pendencias_operacionais no PocketBase (migration 1781700000).',
      { type: 'warning', content: 'Se o botao "Gerar Pendencias" nao funcionar, verifique se a migration foi executada e o PocketBase esta rodando.' },
      { type: 'tip', content: 'Pendencias manuais podem ser criadas com "Nova Pendencia" para problemas que a auditoria automatica nao detecta.' },
    ],
    moduleImpacts: [
      'Cada pendencia tem um botao "Ir ao modulo" que leva diretamente ao modulo de correcao.',
      'Resolver uma pendencia aqui nao corrige o dado — a correcao deve ser feita no modulo correspondente.',
      'Apos corrigir, rode a Saude do Sistema novamente para confirmar que a inconsistencia sumiu.',
      'O Dashboard exibe um card compacto com contagem ativa de pendencias criticas/altas.',
    ],
    commonErrors: [
      '"Gerar Pendencias" nao cria nada: pode significar que todas as inconsistencias ja tem pendencias abertas ou que nao ha inconsistencias. Verifique a Saude do Sistema primeiro.',
      'Pendencia aparece como resolvida mas o problema persiste: a resolucao aqui e gerencial — o dado ainda precisa ser corrigido no modulo correspondente.',
    ],
    bestPractices: [
      { type: 'tip', content: 'Meta semanal: zero pendencias criticas abertas antes do fechamento de cada semana.' },
      'Sempre preencha o campo Responsavel ao iniciar uma pendencia em andamento.',
      'Use observacoes para documentar o que foi feito — o historico e imutavel e serve como auditoria.',
      'Pendencias ignoradas devem ter uma justificativa clara na observacao.',
      { type: 'tip', content: 'Configure uma rotina: toda segunda-feira, execute "Gerar Pendencias" e priorize as criticas antes de iniciar a semana operacional.' },
    ],
    _meta: {
      relatedPaths: ['/saude-sistema', '/propostas', '/pacientes', '/plano-assistencial', '/financeiro-config'],
    },
  },

  '/saude-sistema': {
    title: 'Saude do Sistema',
    description: 'Auditoria automatica de integridade operacional. Identifica inconsistencias na cadeia Proposta → Contrato → Plano → Escala → Financeiro antes que causem problemas reais.',
    whenToUse: [
      'Apos importar ou migrar dados para verificar integridade.',
      'Antes de fechar o mes para garantir que nao ha gaps no faturamento.',
      'Quando o financeiro reportar valores estranhos ou recebimentos zerados.',
      'Ao receber reclamacoes de escala nao gerada corretamente.',
      { type: 'tip', content: 'Execute a auditoria semanalmente como rotina de qualidade operacional.' },
    ],
    howToUse: [
      'A pagina executa a verificacao automaticamente ao abrir.',
      'Clique em "Re-verificar" para rodar novamente apos correcoes.',
      'Cada card de finding mostra severidade, descricao e quantidade de registros afetados.',
      'Clique no finding para expandir a lista de registros especificos.',
      'Use o botao "Corrigir" para ir diretamente ao modulo responsavel pela correcao.',
    ],
    recommendedFlow: [
      'Acessar Saude do Sistema.',
      'Aguardar a verificacao automatica (3 a 10 segundos dependendo do volume).',
      'Resolver os criticos primeiro (vermelhos) — indicam falhas que bloqueiam operacao.',
      'Depois os altos (laranja) — indicam dados incompletos que afetam faturamento.',
      'Por ultimo os medios e baixos — melhorias de qualidade de dados.',
      'Reexecutar para confirmar que as correcoes foram aplicadas.',
    ],
    dependencies: [
      'Requer pelo menos um Paciente ativo para detectar pacientes sem contrato.',
      'Requer Contratos cadastrados para verificar configuracoes de faturamento.',
      'Requer Cuidadoras ativas para verificar configuracoes de pagamento.',
      { type: 'warning', content: 'Esta pagina e somente leitura — ela nao altera nenhum dado. Toda correcao deve ser feita no modulo responsavel.' },
    ],
    moduleImpacts: [
      'Todos os modulos do sistema sao impactados pela qualidade dos dados auditados aqui.',
      'Falhas criticas em Operacional bloqueiam a geracao automatica de escala.',
      'Falhas em Financeiro impedem a geracao correta de recebimentos e pagamentos.',
      'Falhas Comerciais indicam propostas aprovadas que nunca viraram contratos.',
    ],
    commonErrors: [
      '"Proposta convertida sem contrato": ocorre quando o processo de conversao falhou parcialmente. Solucao: abrir a proposta e reconverter ou criar o contrato manualmente.',
      '"Plano vigente sem itens": plano foi ativado antes de adicionar os itens. Solucao: editar o plano e adicionar os itens de cuidado.',
      '"Contrato sem config de faturamento": contrato foi criado mas a Configuração nao foi preenchida. Solucao: acessar Financeiro → Configuração.',
    ],
    bestPractices: [
      { type: 'tip', content: 'Zero problemas criticos deve ser o objetivo antes de qualquer fechamento de mes.' },
      'Crie uma rotina de verificacao semanal para manter a base de dados limpa.',
      'Corrija os findings da categoria Comercial primeiro — eles impactam toda a cadeia downstream.',
      { type: 'tip', content: 'Futuramente esta pagina tera verificacoes de RH, Documentos, Compliance e IA. Adicione novos checks em systemHealthService.js.' },
    ],
    _meta: {
      relatedPaths: ['/propostas', '/pacientes', '/plano-assistencial', '/financeiro-config', '/cuidadoras'],
    },
  },

  // ── /eventos-assistenciais ───────────────────────────────────────────────────
  // TASK-HML-007+ (2026-07-07): consolidado com a antiga rota /agenda-eventos
  // em uma única página com abas (Prescrições / Agenda) — mesma tela, mesmos
  // componentes, sem mudança de dados. Ver comentário em EventosAssistenciaisPage.jsx.
  '/eventos-assistenciais': {
    title: 'Reabilitação',
    description: 'Prescricoes de atendimento especializado (aba Prescrições) e as sessões agendadas a partir delas (aba Agenda): fisioterapia, nutricao, fonoaudiologia, psicologia, terapia ocupacional e supervisao de enfermagem.',
    whenToUse: [
      'Para registrar que um paciente precisa de atendimento especializado com frequencia definida (aba Prescrições).',
      'Ao receber indicacao medica de fisioterapia, nutricao ou outra especialidade.',
      'Para agendar, confirmar realizacao, registrar faltas ou cancelar sessoes individuais (aba Agenda).',
      { type: 'tip', content: 'Crie a prescrição na aba Prescrições primeiro, depois agende as sessões na aba Agenda.' },
    ],
    howToUse: [
      'Aba Prescrições: clique em "Novo Evento" e preencha paciente, tipo, titulo e frequencia.',
      'Vincule ao Contrato e ao PAD para rastreabilidade completa.',
      'Informe o profissional e o valor por sessao para controle financeiro.',
      'Clique no icone de Calendario na linha da prescrição para ir direto a aba Agenda, já filtrada por ela.',
      'Aba Agenda: clique em "Agendar Sessão", selecione a prescrição e informe data/hora.',
      'Na linha da sessão: marque como Realizada, registre Falta ou Cancele.',
      { type: 'tip', content: 'Use os filtros de Tipo e Status em cada aba para localizar rapidamente.' },
    ],
    recommendedFlow: [
      'Receber indicacao medica de atendimento especializado.',
      'Aba Prescrições → Novo Evento → vincular ao paciente, contrato e plano vigente.',
      'Definir frequencia (ex: 2x por semana) e valor por sessao.',
      'Aba Agenda → agendar as sessoes concretas.',
      'Acompanhar realizacao e faltas na aba Agenda.',
    ],
    dependencies: [
      'Requer pelo menos um Paciente cadastrado.',
      'Para vinculacao completa: Contrato e PAD vigentes.',
      { type: 'warning', content: 'A exclusao de uma prescrição remove tambem todas as sessoes agendadas vinculadas a ela (cascade delete).' },
    ],
    moduleImpacts: [
      'Cada prescrição (aba Prescrições) gera sessoes que sao gerenciadas na aba Agenda.',
      'Financeiro: o valor por sessao e usado no controle de cobrancas.',
      'Saude do Sistema: futuramente verificara prescrições sem sessoes agendadas.',
    ],
    commonErrors: [
      'Prescrição criada sem frequencia: o sistema aceita, mas e recomendavel preencher para controle operacional.',
      'Excluir prescrição em vez de Suspender: prefira Suspender para manter o historico de sessoes.',
      { type: 'warning', content: 'Alterar o valor por sessao nao atualiza retroativamente sessoes ja agendadas — apenas novas sessoes usarao o novo valor.' },
    ],
    bestPractices: [
      { type: 'tip', content: 'Use o campo Descricao para registrar objetivos clinicos (ex: "Reabilitacao pos-AVC, foco em MMII").' },
      'Sempre vincule ao PAD vigente para rastreabilidade.',
      'Prefira Suspender em vez de Cancelar quando o atendimento for temporariamente interrompido.',
      'Registre a evolucao clinica no campo Observacoes da sessão ao marcar Realizado.',
    ],
    _meta: {
      relatedPaths: ['/plano-assistencial', '/pacientes', '/contratos'],
    },
  },

  // ── /gestao-documentos (Modelos) ────────────────────────────────────────────
  '/gestao-documentos': {
    title: 'Modelos',
    icon: 'FilePlus2',
    description: 'Studio de documentos: crie e gerencie templates com placeholders automáticos, gere documentos vinculados a pacientes e contratos, e organize anexos clínicos e administrativos.',
    whenToUse: [
      'Para criar ou editar modelos de contratos, propostas, planos assistenciais e outros documentos da empresa.',
      'Ao precisar gerar um documento preenchido automaticamente com dados de um paciente ou profissional.',
      'Para arquivar documentos recebidos (exames, autorizações, termos) vinculados a pacientes ou contratos.',
      { type: 'tip', content: 'Crie primeiro os Templates (aba Templates) e depois gere os documentos (aba Gerar Documento).' },
    ],
    howToUse: [
      'Aba Templates: clique em "+ Novo Template", dê um nome, selecione a biblioteca (Comercial, Contratual etc.) e escreva o conteúdo usando placeholders {{NAMESPACE.CAMPO}}.',
      'Use {{PACIENTE.NOME}}, {{CONTRATO.NUMERO}}, {{EMPRESA.RAZAO_SOCIAL}} e outros — o painel lateral lista todos disponíveis.',
      'Aba Gerar Documento: selecione o template, vincule ao paciente/profissional/contrato e clique em Gerar.',
      'Aba Documentos Gerados: visualize, aprove ou exporte os documentos gerados anteriormente.',
      'Aba Anexos: envie arquivos externos (PDF, imagem) vinculados a pacientes ou contratos.',
      { type: 'tip', content: 'Use o botão "Preview" no editor de template para visualizar o documento com dados de exemplo antes de salvar.' },
    ],
    recommendedFlow: [
      'Criar o template com o conteúdo e placeholders corretos.',
      'Publicar o template (alterar status de Rascunho para Publicado).',
      'Aba Gerar Documento → selecionar template → vincular ao contexto → gerar.',
      'Revisar o documento gerado na aba Documentos Gerados.',
      'Exportar em PDF ou DOCX conforme necessário.',
    ],
    dependencies: [
      'Para gerar documentos com dados reais: cadastro de Pacientes, Contratos e Profissionais.',
      { type: 'tip', content: 'Templates podem ser criados e testados com dados de exemplo mesmo sem registros reais cadastrados.' },
    ],
    moduleImpacts: [
      'Aba Templates: alterações em templates não afetam documentos já gerados (são snapshots imutáveis).',
      'Documentos gerados ficam vinculados ao paciente e ao contrato selecionados no momento da geração.',
      'Anexos: arquivos enviados ficam armazenados no PocketBase e acessíveis pelo histórico do paciente.',
    ],
    commonErrors: [
      'Placeholder não reconhecido: verifique o formato {{NAMESPACE.CAMPO}} — letras maiúsculas, ponto separando namespace e campo, sem espaços.',
      'Template sem conteúdo: o sistema bloqueia a geração se o conteúdo do template estiver vazio.',
      { type: 'warning', content: 'Excluir um template com documentos gerados vinculados pode falhar — prefira desativar (Rascunho) em vez de excluir.' },
      'Dados não preenchidos no documento gerado: o placeholder existe no template mas não há dado cadastrado para aquele campo naquele registro.',
    ],
    bestPractices: [
      { type: 'tip', content: 'Use a biblioteca correta (ex: Contratual para contratos, Assistencial para PADs) — facilita a busca e organização futura.' },
      'Mantenha nomes de templates descritivos: "Contrato Particular v2" é melhor que "Contrato".',
      'Publique o template apenas depois de testar o preview com dados de exemplo.',
      'Ao atualizar um template, o sistema cria automaticamente uma nova versão — o histórico fica sempre disponível.',
    ],
    _meta: {
      relatedPaths: ['/pacientes', '/contratos', '/propostas', '/plano-assistencial'],
    },
  },

};

export default HELP_CONTENT;

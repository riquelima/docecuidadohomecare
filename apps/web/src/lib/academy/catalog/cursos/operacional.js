/**
 * operacional.js — Trilha 03 (Operação). Perfil executor: coordenacao.
 * ============================================================================
 * ACADEMIA-001. Conteúdo derivado do material auditado
 * `docs/treinamento/trilhas/operacional/TRAIN-OPS.md` (TRAIN-OPS · 1.0.0 ·
 * 21/08/2026), do eixo `docs/treinamento/jornadas/operacional-fim-a-fim.md` que
 * ele declara e dos exercícios `docs/treinamento/exercicios/EX-OPS.md`.
 * Nenhuma funcionalidade aqui é presumida.
 *
 * Ressalvas ativas de certificação (GL-002 · 21/08/2026) aparecem como blocos
 * ALERTA, sempre com a consequência real e o contorno oficial — nunca como
 * problema resolvido: GL002-OPS-001 (24h em duas casas), GL002-OPS-002
 * (escalar inativo), GL002-OPS-003 (atendimento após alta/óbito),
 * GL002-ALT-001..004 (Central de Alertas), OPS-005 (24x48 não gera),
 * OPS-006 (exportação Excel ignora o período), CRM-006 (troca de responsável
 * financeiro sem histórico).
 *
 * Ressalvas de CONTEÚDO apuradas em reprodução de tela (28/08/2026), também em
 * blocos ALERTA: ACAD-CONT-001 (a substituição de profissional é um UPDATE direto,
 * sem timeline e sem auditoria — e, com o turno vazio, grava vínculo `titular`) e
 * ACAD-CONT-002 (não existe formulário de ocorrência; a aba Timeline do paciente
 * nunca recebe eventos).
 *
 * REGRA DE OURO da trilha: 1 plantão = Cuidadora + Data + Turno.
 *
 * Convenção de IDs (estáveis, nunca renomeados):
 *   curso.<area>.<slug>   ·   mod.<area>.<slug>   ·   aula.<area>.<slug>
 */

import { curso, modulo, aula, NIVEL, TIPO_BLOCO as T } from '../schema.js';

/* ─────────────────────────────────────────────────────────────────────────────
 * TRAIN-OPS-01 — Pacientes
 * ────────────────────────────────────────────────────────────────────────── */
const cursoPacientes = curso({
  id: 'curso.ops.pacientes',
  codigo: 'TRAIN-OPS-01',
  titulo: 'Pacientes: cadastro e dados que dirigem a operação',
  objetivo: 'Manter o cadastro do paciente com os campos que dirigem escala e faturamento, sem duplicar o que a Ativação do Contrato já cria.',
  perfis: ['coordenacao', 'enfermagem', 'admin'],
  nivel: NIVEL.BASICO,
  ordem: 1,
  avaliacaoId: 'aval.ops',
  exerciciosObrigatorios: ['ex.ops.01'],
  modulos: [
    modulo({
      id: 'mod.ops.cadastro_paciente',
      titulo: 'Cadastro do paciente',
      descricao: 'A entrada oficial, o formulário e os campos que a operação inteira consome.',
      aulas: [
        aula({
          id: 'aula.ops.entrada_paciente',
          titulo: 'De onde vem o paciente: a entrada oficial',
          objetivo: 'Decidir corretamente entre esperar a Ativação do Contrato e cadastrar o paciente direto.',
          duracaoMin: 5,
          features: ['operacao.pacientes'],
          videoCodigo: 'VIDEO-OPS-001',
          screenshots: ['SCR-OPS-001_pacientes_lista.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'A entrada oficial de um paciente é a Ativação do Contrato, na trilha Comercial. É ela que cria o registro certo — paciente já ligado ao cliente, ao contrato e à regra de faturamento, sem redigitação.' },
            { tipo: T.TEXTO, texto: 'O cadastro direto em Assistência → Pacientes existe e é legítimo, mas para outro uso: paciente que já tem contrato assinado fora do sistema, correções e registros administrativos.' },
            // ACAD-CONT-004 (28/08/2026): rótulo conferido em tela. O botão
            // "Novo Paciente" NÃO abre o cadastro de paciente — abre o modal
            // "Novo Estudo Comercial" (PacientesPage.jsx → EstudoComercialFormModal).
            // O cadastro direto é "Cadastrar Paciente Existente", que nenhuma aula
            // nomeava. O aluno precisa saber disso antes de clicar.
            { tipo: T.ALERTA, texto: 'Atenção ao rótulo dos botões desta tela — eles não fazem o que o nome sugere. O botão Novo Paciente abre o modal "Novo Estudo Comercial", que começa a jornada comercial (o próprio modal avisa: "o cadastro de Paciente só é criado depois do fluxo oficial: Estudo Comercial → Proposta → Conversão"). Quem quer cadastrar um paciente agora clica em Cadastrar Paciente Existente, o botão ao lado de Importar via Excel — é ele que abre o modal "Novo Paciente". Consequência real de errar: você preenche um Estudo Comercial achando que cadastrou o paciente, e a lista continua sem ele.' },
            { tipo: T.TABELA, colunas: ['Botão em Assistência → Pacientes', 'O que ele abre', 'Quando usar'], linhas: [
              ['Novo Paciente', 'Modal "Novo Estudo Comercial" (botão final: Criar Estudo Comercial)', 'Caso novo que ainda vai passar pelo funil comercial'],
              ['Cadastrar Paciente Existente', 'Modal "Novo Paciente" (botão final: Cadastrar Paciente)', 'Paciente com contrato assinado fora do sistema, correção ou registro administrativo'],
              ['Importar via Excel', 'Assistente de importação em lote', 'Carga inicial de base vinda de outro sistema'],
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-OPS-001_pacientes_lista.png', legenda: 'Assistência → Pacientes: a lista de onde se cadastra, edita e localiza o paciente.' },
            { tipo: T.NAO_FAZER, texto: 'Não cadastre aqui um paciente cujo contrato ainda está em andamento no comercial para "adiantar" a operação. A Ativação criará o registro certo e você terá dois pacientes — duas escalas, dois caminhos de faturamento e uma duplicidade cara de desfazer.' },
            { tipo: T.DICA, texto: 'Antes de criar qualquer paciente, procure o nome na Busca Global (Ctrl+K), como ensina a trilha de Onboarding. É a checagem de cinco segundos que evita a duplicidade.' },
          ],
        }),
        aula({
          id: 'aula.ops.cadastro_paciente',
          titulo: 'Cadastrar e editar paciente (GUIA-OPS-001)',
          objetivo: 'Executar o cadastro completo do paciente e confirmar o registro na lista pela busca por nome.',
          duracaoMin: 7,
          features: ['operacao.pacientes'],
          videoCodigo: 'VIDEO-OPS-001',
          screenshots: ['SCR-OPS-002_paciente_form.png'],
          exercicioId: 'ex.ops.01',
          conteudo: [
            // ACAD-CONT-004 (28/08/2026): o passo 1 dizia "clique em Novo Paciente".
            // Esse botão abre o Estudo Comercial. Rótulos e abas conferidos em tela.
            { tipo: T.PASSOS, itens: [
              'Abra Assistência → Pacientes e clique em Cadastrar Paciente Existente — e não em Novo Paciente, que abre o Estudo Comercial (para editar, use o lápis da linha).',
              'Na aba Dados do modal "Novo Paciente", preencha Nome Completo * (o único obrigatório) e o restante da identificação: CPF, Telefone, E-mail, Sexo, Data de Nascimento, Status, endereço.',
              'Vá à aba Escala Cliente e capriche nos dois campos que dirigem tudo: Tipo de Atendimento Contratado (a modalidade) e a Grade Semanal de Atendimento (o turno de cada dia — Diurno, Noturno, 24h ou Folga).',
              'Na aba Financeiro, informe a forma de cobrança e o responsável financeiro; registre diagnóstico e observações na aba Dados.',
              'Clique em Cadastrar Paciente e confirme o resultado na lista, buscando pelo nome.',
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-OPS-002_paciente_form.png', legenda: 'Formulário do paciente: o cadastro que alimenta a geração de escala e a apuração financeira.' },
            { tipo: T.DICA, texto: 'Salvar não é confirmar. A confirmação é localizar o paciente na lista pela busca — é ali que você descobre, por exemplo, que criou um segundo registro para quem já existia.' },
          ],
        }),
        aula({
          id: 'aula.ops.dados_criticos_paciente',
          titulo: 'Modalidade, dias da semana e responsável financeiro',
          objetivo: 'Reconhecer os campos de maior impacto do cadastro e o efeito em cascata de preenchê-los errado.',
          duracaoMin: 7,
          features: ['operacao.pacientes', 'operacao.escala'],
          videoCodigo: 'VIDEO-OPS-001',
          conteudo: [
            { tipo: T.TEXTO, texto: 'Nem todo campo do cadastro pesa igual. Modalidade (tipo de atendimento) e dias da semana são os que a geração de escala usa como grade e os que o financeiro apura — por isso o guia manda caprichar neles.' },
            // ACAD-CONT-004: rótulos exatos da aba Escala Cliente, conferidos em tela.
            { tipo: T.TABELA, colunas: ['Campo (rótulo em tela)', 'Onde fica', 'O que ele dirige'], linhas: [
              ['Tipo de Atendimento Contratado', 'Aba Escala Cliente', 'A grade usada para gerar os atendimentos do período e a base do faturamento'],
              ['Grade Semanal de Atendimento', 'Aba Escala Cliente', 'O turno de cada dia (Diurno, Noturno, 24h ou Folga) — é o que o gerador materializa'],
              ['Status', 'Aba Dados', 'Se o paciente pode receber escala nova. Só há dois valores: Ativo e Inativo'],
              ['Responsável financeiro', 'Aba Financeiro', 'Quem responde pela cobrança do caso'],
            ] },
            { tipo: T.TEXTO, texto: 'Consequência prática: modalidade errada não fica contida no cadastro. Ela vira escala errada e faturamento errado, o mês inteiro, em cascata — e a correção depois passa pelo financeiro, não mais pela operação.' },
            { tipo: T.ALERTA, texto: 'Ressalva conhecida CRM-006: trocar o responsável financeiro do paciente não guarda histórico — o valor anterior é sobrescrito e não sobra registro de quem respondia antes nem desde quando. Contorno oficial: ao trocar, registre em observações quem era o responsável anterior, quem passa a ser e a data da troca.' },
            { tipo: T.NAO_FAZER, texto: 'Não corrija modalidade "no meio do mês" sem avisar o financeiro. O período já materializado não se reescreve sozinho: os atendimentos existentes continuam como estão.' },
          ],
        }),
      ],
    }),
  ],
});

/* ─────────────────────────────────────────────────────────────────────────────
 * TRAIN-OPS-02 — Workspace do Paciente
 * ────────────────────────────────────────────────────────────────────────── */
const cursoWorkspace = curso({
  id: 'curso.ops.workspace',
  codigo: 'TRAIN-OPS-02',
  titulo: 'Workspace do Paciente',
  // ACAD-CONT-002 (28/08/2026): o objetivo prometia "registrar ocorrências na
  // Timeline" — não existe formulário de ocorrência em tela alguma e a Timeline
  // do paciente nunca recebe eventos. O curso passa a prometer o que entrega.
  objetivo: 'Usar o Workspace como prontuário operacional: ler KPIs e alertas do caso, navegar as 7 abas e saber o que cada uma entrega hoje — inclusive a Timeline.',
  perfis: ['coordenacao', 'enfermagem', 'admin'],
  nivel: NIVEL.BASICO,
  ordem: 2,
  avaliacaoId: 'aval.ops',
  exerciciosObrigatorios: ['ex.ops.01'],
  modulos: [
    modulo({
      id: 'mod.ops.workspace',
      titulo: 'O prontuário operacional',
      descricao: 'Tudo o que se sabe de um paciente, em uma tela só.',
      aulas: [
        aula({
          id: 'aula.ops.workspace_anatomia',
          titulo: 'Cabeçalho: KPIs, ações rápidas e alertas do paciente',
          objetivo: 'Ler a situação do caso em trinta segundos e acionar o atalho certo a partir do cabeçalho.',
          duracaoMin: 7,
          features: ['operacao.workspace_paciente'],
          videoCodigo: 'VIDEO-OPS-002',
          screenshots: ['SCR-OPS-003_workspace_resumo.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'O Workspace é o prontuário operacional do paciente. Você chega nele clicando no paciente na lista de Assistência → Pacientes.' },
            { tipo: T.TABELA, colunas: ['Elemento do cabeçalho', 'O que traz'], linhas: [
              ['KPIs', 'Receita do mês, margem, próxima supervisão, próximo faturamento e escala de hoje'],
              ['Ações rápidas', 'Editar · Configurar Atendimento · Nova Ocorrência · Gerar Documento'],
              ['Alertas do paciente', 'O que falta no próprio caso (por exemplo, "falta escala padrão/plano assistencial"), com o atalho Concluir configuração'],
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-OPS-003_workspace_resumo.png', legenda: 'Workspace do Paciente: KPIs no cabeçalho, ações rápidas e o painel de alertas do caso.' },
            { tipo: T.DICA, texto: 'Trate o painel de alertas do paciente como a lista de configurações que faltam no caso: o atalho Concluir configuração leva direto ao que precisa ser preenchido, em vez de você procurar tela por tela. Ele é a parte mais útil do cabeçalho — e independe da aba Resumo.' },
          ],
        }),
        aula({
          id: 'aula.ops.workspace_abas',
          titulo: 'As 7 abas e o uso diário',
          objetivo: 'Navegar o caso começando pelo Resumo e escolher a aba certa para cada assunto.',
          duracaoMin: 6,
          features: ['operacao.workspace_paciente'],
          videoCodigo: 'VIDEO-OPS-002',
          conteudo: [
            { tipo: T.TEXTO, texto: 'O Workspace tem 7 abas: Resumo, Assistencial, Operacional, Comercial, Financeiro, Documentos e Timeline.' },
            { tipo: T.CITACAO, texto: 'Uso diário recomendado: abriu um caso? Workspace primeiro — leia o cabeçalho, depois vá direto à aba do assunto.' },
            { tipo: T.TEXTO, texto: 'Uma das sete abas não entrega o que o nome promete, e é melhor saber antes: a Timeline nunca recebe eventos do paciente — nenhum fluxo do sistema a alimenta hoje. As outras seis funcionam; o Resumo abre com a escala vigente, o plano assistencial vigente e os últimos atendimentos.' },
            { tipo: T.TABELA, colunas: ['Pergunta sobre o caso', 'Onde responder'], linhas: [
              ['Como está o caso agora? (receita, margem, próxima supervisão, escala de hoje)', 'Cabeçalho do Workspace — fora das abas, carrega sempre'],
              ['O que falta configurar neste paciente?', 'Painel Alertas + atalho Concluir configuração'],
              ['Qual o PAD e o que está prescrito?', 'Aba Assistencial'],
              ['Como está a escala e a cobertura dele?', 'Aba Operacional (ou a Escala, para o período)'],
              ['Contrato, proposta e cenário', 'Aba Comercial'],
              ['Faturamento e recebimentos do caso', 'Aba Financeiro'],
              ['Documentos e anexos do paciente', 'Aba Documentos'],
            ] },
            { tipo: T.DICA, texto: 'Antes de abrir a Escala para entender uma dúvida sobre um caso, abra o Workspace. A Escala responde sobre o período; o Workspace responde sobre o paciente.' },
            { tipo: T.NAO_FAZER, texto: 'Não conclua que "não houve nada" no caso porque a aba Timeline está vazia. Ela está vazia para todos os pacientes, sempre — nenhum fluxo do sistema registra evento de paciente nela. O que aconteceu está nas outras abas e nos documentos gerados.' },
          ],
        }),
        // ACAD-CONT-002 (28/08/2026): aula reescrita. A versão anterior mandava
        // preencher e salvar um formulário de ocorrência que não existe em tela
        // alguma (não há collection `ocorrencias`) e conferir o resultado numa
        // Timeline que nunca recebe eventos — `timeline_events` com
        // entity_type='paciente' não é escrito por nenhum ponto do sistema, como
        // o próprio código declara em pages/pacienteWorkspace/timelineNav.js.
        // O botão "Nova Ocorrência" é um atalho de navegação para /eventos-assistenciais.
        aula({
          id: 'aula.ops.ocorrencias_timeline',
          titulo: 'Nova Ocorrência e Timeline: o que cada uma faz hoje',
          objetivo: 'Reconhecer que Nova Ocorrência é um atalho de navegação e deixar o rastro do fato pelo caminho que o sistema realmente grava.',
          duracaoMin: 6,
          features: ['operacao.workspace_paciente'],
          videoCodigo: 'VIDEO-OPS-002',
          screenshots: ['SCR-OPS-004_workspace_timeline.png'],
          exercicioId: 'ex.ops.01',
          conteudo: [
            { tipo: T.TEXTO, texto: 'A barra de ações do Workspace tem o botão Nova Ocorrência. Ele não abre formulário: é um atalho de navegação que leva à tela de Reabilitação. Não existe formulário de ocorrência do paciente em nenhuma tela do sistema.' },
            { tipo: T.ALERTA, texto: 'Ressalva conhecida ACAD-CONT-002: a aba Timeline do Workspace existe, mas hoje nunca recebe eventos — nenhum ponto do sistema grava a timeline do paciente. Consequência real: quem trata a Timeline como o lugar onde o fato fica registrado sai da tela achando que registrou, e o fato não ficou em lugar nenhum. Contorno oficial: usar um dos dois caminhos abaixo, que gravam de verdade.' },
            { tipo: T.PASSOS, itens: [
              'Fato que precisa virar documento do caso: no Workspace, use Gerar Documento e escolha o modelo "Registro de Intercorrência". O documento fica vinculado ao paciente e versionado na Central de Documentos.',
              'Fato ligado a um plantão específico: abra o atendimento na Escala e escreva nas observações do dia — é o campo que fica junto do turno em que o fato aconteceu.',
              'Prescrição recorrente de reabilitação (fisioterapia, fonoaudiologia, nutrição e afins): siga o atalho até Reabilitação e registre lá, como ensina a trilha Assistencial.',
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-OPS-004_workspace_timeline.png', legenda: 'Aba Timeline do Workspace: a aba existe, mas não recebe eventos do paciente — ela não serve como comprovante de que o fato foi registrado.' },
            { tipo: T.NAO_FAZER, texto: 'Não deixe combinações com a família, intercorrências e decisões da coordenação apenas no WhatsApp ou na memória da equipe. O que não está no sistema não aconteceu — e, como a Timeline do paciente não guarda nada hoje, o rastro que se sustenta é o documento gerado ou a observação no atendimento.' },
            { tipo: T.NAO_FAZER, texto: 'Não conclua que "não houve nada com este paciente" porque a Timeline está vazia. Ela está vazia para todos os pacientes, o tempo inteiro: vazio ali não é informação sobre o caso.' },
          ],
        }),
      ],
    }),
  ],
});

/* ─────────────────────────────────────────────────────────────────────────────
 * TRAIN-OPS-03 — Profissionais na operação
 * ────────────────────────────────────────────────────────────────────────── */
const cursoProfissionais = curso({
  id: 'curso.ops.profissionais',
  codigo: 'TRAIN-OPS-03',
  titulo: 'Profissionais na operação',
  objetivo: 'Conferir status e classificação da profissional antes de escalar e usar a agenda individual para decidir alocações.',
  perfis: ['coordenacao', 'admin'],
  nivel: NIVEL.BASICO,
  ordem: 3,
  avaliacaoId: 'aval.ops',
  modulos: [
    modulo({
      id: 'mod.ops.profissionais',
      titulo: 'Quem executa o plantão',
      descricao: 'O recorte operacional do cadastro de profissionais — o ciclo completo é da trilha RH.',
      aulas: [
        aula({
          id: 'aula.ops.profissionais_operacao',
          titulo: 'O que a operação precisa saber do profissional',
          objetivo: 'Verificar status e classificação antes de escalar, sabendo que o sistema não bloqueia profissional inativo.',
          duracaoMin: 7,
          features: ['operacao.profissionais'],
          screenshots: ['SCR-OPS-005_profissionais_lista.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'A tela Assistência → Profissionais é o cadastro de quem executa os plantões. O cadastro completo e o ciclo de vida do profissional são assunto da trilha RH; para a operação importam três coisas.' },
            // ACAD-CONT-010 (28/08/2026): rótulos conferidos no modal "Novo Profissional".
            // O campo da classificação chama-se "Classificação na Escala"; e o cadastro
            // não salva sem "Valor Plantão (R$) *" (CuidadoraFormModal.jsx:473).
            { tipo: T.TABELA, colunas: ['O que olhar (rótulo em tela)', 'Por que importa'], linhas: [
              ['Status *', 'Só escale profissionais ativos — a conferência é sua'],
              ['Profissão * e Classificação na Escala', 'Diurno, Noturno, Folguista ou Plantonista: define para que turno a pessoa entra'],
              ['Valor Plantão (R$) *', 'É obrigatório e bloqueia o salvamento — sem ele o cadastro nem é criado'],
              ['Agenda individual', 'Escala → visão Por Profissional mostra tudo o que a pessoa já tem no período'],
            ] },
            { tipo: T.TEXTO, texto: 'Quatro campos bloqueiam o salvamento do cadastro: Nome Completo *, Profissão *, Tipo de Contrato * e Valor Plantão (R$) *. Se faltar qualquer um, o sistema recusa com "Preencha todos os campos obrigatórios." e nada é gravado. O Status * também aparece marcado, mas já nasce preenchido com Ativo, então nunca é ele que barra.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-OPS-005_profissionais_lista.png', legenda: 'Lista de Profissionais: o status é a primeira informação a conferir antes de escalar.' },
            { tipo: T.ALERTA, texto: 'Ressalva conhecida GL002-OPS-002: o sistema aceita escalar profissional com status inativo — não há bloqueio no servidor, e o problema só aparece depois, como pendência ("profissional inativo em atendimento futuro"). Consequência real: plantão programado para quem não pode trabalhar, descoberto no dia. Contorno oficial: conferir o status antes de escalar e tratar a pendência assim que ela surgir.' },
            { tipo: T.NAO_FAZER, texto: 'Não escale profissional inativa "porque ela volta semana que vem". Enquanto o status for inativo, a checagem é humana e a responsabilidade é de quem escala.' },
          ],
        }),
        aula({
          id: 'aula.ops.agenda_profissional',
          titulo: 'Agenda individual: a visão Por Profissional',
          objetivo: 'Conferir a carga real de uma profissional no período antes de prometer qualquer alocação.',
          duracaoMin: 5,
          features: ['operacao.profissionais', 'operacao.escala'],
          screenshots: ['SCR-OPS-009_escala_por_profissional.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'A agenda individual não fica no cadastro: ela é a visão Por Profissional da Escala. É ali que se enxerga tudo o que a pessoa já tem no período, somando todos os pacientes.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-OPS-009_escala_por_profissional.png', legenda: 'Escala, visão Por Profissional: a agenda individual da cuidadora no período.' },
            { tipo: T.DICA, texto: 'Abra a visão Por Profissional antes de prometer uma alocação. Ela responde à pergunta que o cadastro não responde: esta pessoa já está escalada neste dia e neste turno?' },
          ],
        }),
      ],
    }),
  ],
});

/* ─────────────────────────────────────────────────────────────────────────────
 * TRAIN-OPS-04 — Escala: visões, geração e edição (módulo crítico)
 * ────────────────────────────────────────────────────────────────────────── */
const cursoEscala = curso({
  id: 'curso.ops.escala',
  codigo: 'TRAIN-OPS-04',
  titulo: 'Escala: visões, geração e edição',
  objetivo: 'Contar plantões pela regra de ouro, ler as quatro visões da Escala e gerar ou editar o período sem duplicar, sem conflito e com as checagens humanas obrigatórias.',
  perfis: ['coordenacao', 'admin'],
  nivel: NIVEL.INTERMEDIARIO,
  ordem: 4,
  avaliacaoId: 'aval.ops',
  exerciciosObrigatorios: ['ex.ops.02'],
  modulos: [
    modulo({
      id: 'mod.ops.escala_leitura',
      titulo: 'Ler a Escala',
      descricao: 'A unidade de contagem, os KPIs do período e as quatro visões.',
      aulas: [
        aula({
          id: 'aula.ops.regra_do_plantao',
          titulo: 'A regra de ouro do plantão',
          objetivo: 'Contar plantões corretamente e distinguir plantão de registro de atendimento.',
          duracaoMin: 6,
          features: ['operacao.escala'],
          videoCodigo: 'VIDEO-OPS-003',
          conteudo: [
            { tipo: T.CITACAO, texto: '1 plantão = Cuidadora + Data + Turno. Um mesmo plantão pode atender vários pacientes e continua sendo 1 plantão. Nunca conte registros de paciente como plantões.' },
            { tipo: T.TEXTO, texto: 'Esta é a unidade real de trabalho e de pagamento em toda a empresa. O registro que você vê na Escala chama-se atendimento e é outra coisa: 1 paciente em 1 dia, com até dois turnos (diurno ☀ e noturno 🌙).' },
            { tipo: T.TEXTO, texto: 'Exemplo que resolve a confusão: se a mesma cuidadora atende três pacientes no mesmo dia e no mesmo turno, isso é 1 plantão dela — e três registros de atendimento. Quem conta pelos registros encontra três.' },
            { tipo: T.NAO_FAZER, texto: 'Nunca conte plantões pela quantidade de registros de pacientes, por disponibilidade ou por lançamentos repetidos. Contar por registro infla o número, distorce o custo do período e leva a pagamento errado da equipe — todo o cálculo financeiro parte do plantão real (Cuidadora + Data + Turno).' },
            { tipo: T.DICA, texto: 'O topo da Escala mostra plantões programados ao lado de total de atendimentos: são grandezas diferentes, e essa é exatamente a distinção da regra de ouro. Quando dois números divergirem numa reunião, a primeira pergunta é: isto está contado por plantão ou por registro de paciente?' },
          ],
        }),
        aula({
          id: 'aula.ops.escala_kpis',
          titulo: 'KPIs e períodos da tela Escala',
          objetivo: 'Interpretar os indicadores do topo e escolher o período de análise adequado à pergunta.',
          duracaoMin: 6,
          features: ['operacao.escala'],
          videoCodigo: 'VIDEO-OPS-003',
          screenshots: ['SCR-OPS-006_escala_tabela.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'A tela Assistência → Escala abre com os KPIs do período selecionado. Eles respondem "o período está de pé?" antes de você olhar qualquer linha.' },
            // ACAD-CONT-020 (28/08/2026): rótulos conferidos em tela. São dez KPIs,
            // não oito — a lista anterior omitia `Pacientes Cobertos` e `Pacientes
            // Sem Cobertura`, e escrevia "% cobertura", "Total de atendimentos",
            // "Profissionais escalados", "Horas" e "Plantões programados" com nomes
            // que não são os da tela.
            { tipo: T.TABELA, colunas: ['KPI do topo (rótulo em tela)', 'Leitura'], linhas: [
              ['Turnos previstos', 'O que o período exige'],
              ['Turnos cobertos', 'O que já tem profissional definida'],
              ['Turnos descobertos', 'O buraco a resolver — trabalho da visão Cobertura'],
              ['Cobertura', 'A relação percentual entre previstos e cobertos'],
              ['Total de Atendimentos', 'Registros de paciente por dia no período'],
              ['Profissionais Escalados', 'Quantas pessoas sustentam o período'],
              ['Pacientes Cobertos', 'Quantos pacientes estão com todos os turnos esperados atendidos'],
              ['Pacientes Sem Cobertura', 'Quantos pacientes têm turno esperado sem profissional'],
              ['Horas Programadas', 'O volume de horas do período'],
              ['Plantões Programados', 'Plantões do período, na unidade Cuidadora + Data + Turno'],
            ] },
            { tipo: T.DICA, texto: 'Os KPIs vêm com a linha "Calculado para <data> a <data>", logo abaixo. Leia-a antes de citar qualquer número: sem período definido, a tela calcula sobre o mês atual — e é fácil apresentar como "do trimestre" um número que é do mês.' },
            { tipo: T.TEXTO, texto: 'Os períodos disponíveis são Dia, Mês, Ano, 60, 90, 120 dias e personalizado. Use o que corresponde à pergunta: o dia para a operação de hoje, o mês para a rotina de planejamento, as janelas de 60/90/120 para enxergar o horizonte de contratação e férias.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-OPS-006_escala_tabela.png', legenda: 'Escala, visão Lista: KPIs do período no topo e uma linha por atendimento.' },
          ],
        }),
        aula({
          id: 'aula.ops.escala_visoes',
          titulo: 'As quatro visões da Escala',
          objetivo: 'Escolher a visão certa para cada pergunta operacional, em vez de procurar tudo em uma só.',
          duracaoMin: 8,
          features: ['operacao.escala', 'operacao.cobertura'],
          videoCodigo: 'VIDEO-OPS-003',
          screenshots: ['SCR-OPS-006_escala_tabela.png', 'SCR-OPS-007_escala_calendario.png', 'SCR-OPS-008_escala_cobertura.png', 'SCR-OPS-009_escala_por_profissional.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'A mesma escala é apresentada em quatro visões. Não são estilos de exibição: cada uma responde a uma pergunta diferente.' },
            { tipo: T.TABELA, colunas: ['Visão', 'Responde', 'O que mostra'], linhas: [
              ['Lista', 'O que está programado?', 'Uma linha por atendimento: Data · Paciente · Diurno · Noturno · Cobertura · Status'],
              ['Calendário', 'Como o período do paciente se distribui?', 'Calendário centrado no paciente, com ☀ e 🌙; clicar no dia abre todos os pacientes daquele dia com as observações'],
              ['Cobertura', 'Onde estão os buracos?', 'Os turnos descobertos do período'],
              ['Por Profissional', 'O que esta pessoa já tem?', 'A agenda individual da profissional'],
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-OPS-007_escala_calendario.png', legenda: 'Visão Calendário: o período do paciente com os turnos diurno e noturno marcados.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-OPS-008_escala_cobertura.png', legenda: 'Visão Cobertura: onde estão os turnos descobertos do período.' },
            { tipo: T.DICA, texto: 'Guarde o par: Cobertura para achar o buraco, Por Profissional para escolher quem o tapa. Inverter a ordem faz você prometer alocação sem saber se a pessoa está livre.' },
          ],
        }),
      ],
    }),
    modulo({
      id: 'mod.ops.escala_geracao',
      titulo: 'Gerar e editar o período',
      descricao: 'Materializar o período e fazer os lançamentos pontuais do dia a dia.',
      aulas: [
        aula({
          id: 'aula.ops.gerar_escala',
          titulo: 'Gerar a escala do período (GUIA-OPS-003)',
          objetivo: 'Materializar os atendimentos do período no modo correto e conferir o resultado na visão Cobertura.',
          duracaoMin: 9,
          nivel: NIVEL.INTERMEDIARIO,
          features: ['operacao.escala'],
          videoCodigo: 'VIDEO-OPS-004',
          screenshots: ['SCR-OPS-010_gerar_escala_modal.png'],
          exercicioId: 'ex.ops.02',
          conteudo: [
            { tipo: T.TEXTO, texto: 'Gerar a escala é materializar os atendimentos do período — tipicamente o mês seguinte — a partir da configuração que o paciente já tem.' },
            // ACAD-CONT-011 (28/08/2026): o passo 2 falava em "modo: grade padrão,
            // alocações ou a partir do PAD". O campo chama-se "Origem da Escala" e as
            // três opções têm outros nomes; o Select de Paciente aceita um por vez.
            { tipo: T.PASSOS, itens: [
              'Na tela Escala, clique em Gerar Escala.',
              'Escolha o Paciente — um por vez: o modal não gera para vários de uma só passada.',
              'Escolha a Origem da Escala entre as três opções: Pelo PAD (modalidades), Pelas Alocações (profissional × paciente) ou Pela Escala Padrão do paciente. O texto abaixo do campo explica o que cada uma usa.',
              'Defina o Período e confira Data de Início e Data de Fim (a data de fim só é editável no período personalizado).',
              'Clique em Gerar Escala e leia o resultado: quantos atendimentos foram gerados, quantos dias foram pulados e a lista de conflitos, se houver.',
              'Confira o resultado na visão Cobertura.',
            ] },
            { tipo: T.TABELA, colunas: ['Origem da Escala', 'O que ela usa', 'Quando escolher'], linhas: [
              ['Pelo PAD (modalidades)', 'A versão vigente do PAD; gera os atendimentos das modalidades SEM atribuir profissional', 'Quando a alocação vai ser decidida depois pela coordenação'],
              ['Pelas Alocações (profissional × paciente)', 'As alocações ativas do paciente — define quem trabalha em cada turno e o valor', 'Quando o paciente já tem equipe fixa definida'],
              ['Pela Escala Padrão do paciente', 'A Escala Padrão configurada no cadastro do paciente', 'O modo anterior, para casos já configurados por esse caminho'],
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-OPS-010_gerar_escala_modal.png', legenda: 'Modal Gerar Escala: Paciente, Origem da Escala, Período e as duas datas.' },
            { tipo: T.NAO_FAZER, texto: 'Não escolha a origem no automático. Pelo PAD (modalidades) gera turnos SEM profissional — o período nasce inteiro descoberto, de propósito. Quem esperava a escala pronta e não olha a visão Cobertura depois descobre isso na véspera do primeiro plantão.' },
            { tipo: T.TEXTO, texto: 'O gerador é seguro em dois pontos, e isso muda a forma de trabalhar: ele pula o que já existe (rodar de novo não duplica o período) e bloqueia conflito de profissional — a mesma pessoa no mesmo dia e turno é recusada, inclusive no servidor.' },
            { tipo: T.ALERTA, texto: 'Ressalva conhecida OPS-005: a variante 24x48 do catálogo não gera atendimentos. Você aciona a geração, o sistema não acusa erro e o período simplesmente não aparece — o paciente fica sem escala sem que ninguém seja avisado. Contorno oficial: usar 24 horas ou 24x24 até a correção.' },
            { tipo: T.ALERTA, texto: 'Ressalva conhecida OPS-006: a exportação para Excel ignora o filtro de período — o arquivo sai com mais do que você está vendo na tela. Contorno oficial: conferir o intervalo de datas dentro do próprio arquivo antes de enviá-lo a alguém.' },
            { tipo: T.NAO_FAZER, texto: 'Não use a variante 24x48 do catálogo enquanto a ressalva estiver aberta, e não conclua que "a escala do mês sumiu" sem antes checar qual modo foi usado na geração.' },
          ],
        }),
        aula({
          id: 'aula.ops.atendimento_manual',
          titulo: 'Atendimento manual e as três checagens humanas (GUIA-OPS-004)',
          objetivo: 'Criar ou editar um atendimento pontual executando as três checagens que o sistema não faz por você.',
          duracaoMin: 10,
          nivel: NIVEL.INTERMEDIARIO,
          features: ['operacao.escala'],
          videoCodigo: 'VIDEO-OPS-004',
          screenshots: ['SCR-OPS-011_atendimento_modal.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'Fora da geração em lote, o dia a dia pede lançamentos pontuais: um plantão extra, uma troca combinada, uma correção. É o modal do atendimento.' },
            // ACAD-CONT-012 (28/08/2026): o passo 4 mandava "definir o vínculo do
            // turno: titular ou substituta". Esse campo NÃO existe no modal
            // "Adicionar Atendimento" — conferido em tela: Data *, Paciente *, os
            // blocos ☀️ Diurno e 🌙 Noturno (cada um com Profissional e Observações
            // próprios) e o resumo Faturamento/Custo/Lucro. O rótulo "Substituta"
            // só aparece quando o MESMO modal é aberto pelo ⟳ da célula do turno
            // (AtendimentoFormModal.jsx:450) — é o caminho da aula de substituição.
            { tipo: T.PASSOS, itens: [
              'Clique em Adicionar Atendimento (para editar, use o lápis da linha).',
              'Informe Data * e Paciente *.',
              'No bloco ☀️ Diurno, escolha a Profissional e escreva as Observações daquele turno; repita no bloco 🌙 Noturno, se o dia tiver os dois.',
              'Confira o resumo de Faturamento, Custo e Lucro que o modal calcula sozinho.',
              'Clique em Salvar Atendimento.',
            ] },
            { tipo: T.TEXTO, texto: 'Duas coisas que a tela não oferece e vale saber antes de procurar: não há campo para declarar o vínculo do turno (titular ou substituta) neste modal, e as Observações são por turno, não do dia — o que você escrever no bloco Diurno não aparece no Noturno.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-OPS-011_atendimento_modal.png', legenda: 'Modal Adicionar Atendimento: Data, Paciente, os blocos ☀️ Diurno e 🌙 Noturno com profissional e observações próprios, e o resumo financeiro.' },
            { tipo: T.TEXTO, texto: 'Conflito de agenda é recusado com mensagem clara ("já está escalada..."). Essa é a checagem que o sistema faz por você — as outras três, não.' },
            { tipo: T.ALERTA, texto: 'Três situações o sistema aceita e não deveria, e por isso são checagens humanas obrigatórias antes de salvar: (1) profissional inativa (GL002-OPS-002); (2) paciente em alta ou óbito recebendo novo lançamento manual (GL002-OPS-003); (3) a mesma pessoa em turno diurno numa casa e noturno noutra, 24 horas em duas casas (GL002-OPS-001). Nenhuma delas é bloqueada no servidor: o registro é salvo e só vira problema no dia.' },
            { tipo: T.NAO_FAZER, texto: 'Não salve um atendimento manual sem responder às três perguntas, em voz alta: a profissional está ativa? o paciente está ativo? não estou criando 24 horas em duas casas?' },
            { tipo: T.TEXTO, texto: 'Atendimento de competência fechada: os campos financeiros são bloqueados pelo servidor. Não é defeito — é proposital. A correção passa pelo financeiro, por competência de ajuste ou por reabertura auditada.' },
            { tipo: T.NAO_FAZER, texto: 'Não tente contornar o bloqueio de competência fechada por outro caminho, nem apague e recrie o atendimento para "liberar" os campos. O valor congelado é o que já foi cobrado e pago; alterá-lo por fora quebra a conciliação do período.' },
          ],
        }),
      ],
    }),
  ],
});

/* ─────────────────────────────────────────────────────────────────────────────
 * TRAIN-OPS-05 — Cobertura e substituição (módulo crítico)
 * ────────────────────────────────────────────────────────────────────────── */
const cursoCobertura = curso({
  id: 'curso.ops.cobertura',
  codigo: 'TRAIN-OPS-05',
  titulo: 'Cobertura e substituição',
  // ACAD-CONT-001 (28/08/2026): o objetivo prometia "fluxo oficial, com rastro na
  // timeline e reflexo financeiro correto". Não existe fluxo de solicitação de
  // cobertura em tela: o que existe é a substituição manual no atendimento, um
  // UPDATE direto que não escreve timeline nem auditoria.
  objetivo: 'Encontrar plantões descobertos na visão Cobertura e registrar a substituição no próprio atendimento, sabendo quais checagens são suas e que rastro esse registro não deixa.',
  perfis: ['coordenacao', 'admin'],
  nivel: NIVEL.INTERMEDIARIO,
  ordem: 5,
  avaliacaoId: 'aval.ops',
  exerciciosObrigatorios: ['ex.ops.03'],
  modulos: [
    modulo({
      id: 'mod.ops.cobertura',
      titulo: 'Quando alguém falta',
      descricao: 'Achar o buraco antes do dia e resolvê-lo dentro do sistema.',
      aulas: [
        aula({
          id: 'aula.ops.rotina_cobertura',
          titulo: 'A visão Cobertura como fonte da verdade',
          objetivo: 'Instalar a rotina diária que encontra os turnos descobertos antes que virem falta no dia.',
          duracaoMin: 6,
          nivel: NIVEL.INTERMEDIARIO,
          features: ['operacao.cobertura', 'operacao.escala'],
          videoCodigo: 'VIDEO-OPS-005',
          screenshots: ['SCR-OPS-008_escala_cobertura.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'A pergunta "quem está descoberto amanhã?" tem uma única resposta confiável no sistema: a visão Cobertura da Escala, aberta todos os dias.' },
            { tipo: T.ALERTA, texto: 'Ressalva conhecida GL002-ALT-001: o alerta de escala sem cobertura só dispara quando o registro está com os DOIS turnos vazios. Um plantão descoberto isolado (só o noturno, por exemplo) nunca gera alerta, e um paciente ativo sem nenhum atendimento também não. Consequência real: falso negativo — sino silencioso não significa período coberto. Contorno oficial: rotina diária na visão Cobertura, sem depender do alerta.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-OPS-008_escala_cobertura.png', legenda: 'Visão Cobertura: os turnos descobertos do período, que é a lista de trabalho do dia.' },
            { tipo: T.TEXTO, texto: 'A cobertura de cada atendimento é classificada em Completa (todos os turnos esperados cobertos), Parcial e Sem cobertura. É essa classificação que aparece na coluna Cobertura da visão Lista.' },
            { tipo: T.NAO_FAZER, texto: 'Não use o sino de alertas como radar de cobertura. Ele é apoio; a fonte da verdade operacional é a visão Cobertura, conferida diariamente.' },
          ],
        }),
        // ACAD-CONT-001 (28/08/2026): aula reescrita do zero. A versão anterior
        // ensinava um botão "Solicitar Cobertura", um ranking de candidatas por
        // score e um modo automático/assistido configurável — nada disso tem
        // ponto de entrada na UI (`confirmarSubstituicao()` está sem consumidor).
        // O que existe é a substituição manual na célula do turno, na visão Lista.
        // A DICA sobre "automático ou assistido é configuração da empresa" foi
        // removida: não há tela onde essa configuração exista.
        aula({
          id: 'aula.ops.solicitar_cobertura',
          titulo: 'Substituir profissional em plantão descoberto',
          objetivo: 'Registrar a substituição no atendimento pela visão Lista, fazendo as checagens que o sistema não faz e sabendo o que o registro guarda e o que não guarda.',
          duracaoMin: 9,
          nivel: NIVEL.INTERMEDIARIO,
          features: ['operacao.cobertura'],
          videoCodigo: 'VIDEO-OPS-005',
          exercicioId: 'ex.ops.03',
          conteudo: [
            { tipo: T.CITACAO, texto: 'Toda substituição termina dentro do atendimento: enquanto não estiver salva no turno, para o sistema ela não aconteceu.' },
            { tipo: T.TEXTO, texto: 'A substituição tem duas telas, com papéis diferentes: a visão Cobertura mostra onde está o problema e a visão Lista é onde ele se resolve. Não há botão para pedir cobertura, nem lista de candidatas sugeridas pelo sistema.' },
            { tipo: T.PASSOS, itens: [
              'Abra a Escala na visão Cobertura. Ela classifica cada paciente em Coberto, Parcialmente Coberto, Sem Cobertura ou Sem Configuração; os quatro contadores funcionam como filtro da tabela (Paciente | Cobertura | Turnos Cobertos / Esperados no Mês). É uma visão de leitura: não tem botão de ação e as linhas não são clicáveis.',
              'Troque para a visão Lista e localize a data e o turno do plantão. Na célula do turno há um botão só de ícone (⟳), com o tooltip "Substituir diurno" — ou "Atribuir diurno", quando o turno está vazio.',
              'Clique nesse botão. Abre o modal "🔄 Substituir Profissional(is)", com Data *, Paciente *, o bloco ☀️ Diurno (que mostra "Titular — <nome> · Custo cadastrado: R$ …" e o campo Substituta), o bloco 🌙 Noturno igual, os valores de Faturamento/Custo/Lucro e os botões Cancelar e Salvar Atendimento.',
              'Escolha a pessoa no campo Substituta. O Select lista, em ordem alfabética, todas as profissionais ativas: sem score, sem ordenação por adequação e sem filtro de disponibilidade. Conferir status, agenda e turno é trabalho seu, antes de escolher.',
              'Clique em Salvar Atendimento. Conflito real de agenda é recusado pelo servidor no salvamento — essa é a única checagem automática deste caminho.',
            ] },
            { tipo: T.ALERTA, texto: 'Ressalva conhecida ACAD-CONT-001: a substituição feita por esta tela é um UPDATE direto no atendimento. Ela não gera evento de timeline nem registro de auditoria — workflow_id, origem_execucao, executado_por e executado_em ficam vazios. Consequência real: depois de salvo, o sistema mostra o resultado, mas não quem trocou, quando nem por quê; em uma conferência do mês não há como reconstituir a decisão. Contorno oficial: registrar a justificativa fora do campo — nas observações do atendimento ou em documento do caso — porque o sistema não a guarda.' },
            { tipo: T.ALERTA, texto: 'Armadilha do turno vazio (ACAD-CONT-001): se o turno já estava vazio quando você atribuiu alguém, o registro é gravado com vínculo titular, não substituicao. Consequência real: o sistema não registra sequer que houve substituição — para quem ler o atendimento depois, aquela profissional sempre foi a titular do plantão. Contorno oficial: confira o vínculo gravado depois de salvar e não use esse campo como prova de que houve, ou não houve, troca.' },
            { tipo: T.TEXTO, texto: 'O que o registro entrega de fato: o atendimento passa a apontar para quem trabalhou, e é sobre esse dado que o financeiro apura o plantão. É por isso que a substituição precisa estar salva antes do fechamento da competência.' },
            { tipo: T.NAO_FAZER, texto: 'Não tente resolver a falta pela visão Cobertura. Ela só classifica e conta: não tem botão de ação e as linhas não são clicáveis. Quem procura ali o caminho da substituição perde tempo e conclui que o sistema não permite — a substituição está na visão Lista, na célula do turno.' },
            { tipo: T.NAO_FAZER, texto: 'Não escolha no campo Substituta como se a lista já estivesse filtrada. A ordem é alfabética e todas as profissionais ativas aparecem, inclusive quem já está escalada em outro paciente naquele dia. Escolher sem conferir antes é escolher no escuro.' },
            { tipo: T.NAO_FAZER, texto: 'Não resolva a falta por telefone e pare por aí. Enquanto o atendimento não estiver salvo com a substituta no turno, o financeiro apura o plantão para a titular que não trabalhou.' },
            { tipo: T.DICA, texto: 'Antes de abrir o modal, confira a candidata na visão Por Profissional da Escala: é ela que responde se a pessoa já tem plantão naquele dia. O campo Substituta não faz essa checagem por você.' },
          ],
        }),
      ],
    }),
  ],
});

/* ─────────────────────────────────────────────────────────────────────────────
 * TRAIN-OPS-06 — Eventos de vida e cancelamentos
 * ────────────────────────────────────────────────────────────────────────── */
// ACAD-CONT-006 + ACAD-CONT-007 (28/08/2026): curso reescrito. O título e o
// objetivo prometiam duas coisas que não existem em tela:
//   · "cancelar e encerrar atendimentos pelos botões próprios" — não há botão
//     Cancelar nem Encerrar em tela alguma. CANCELAMENTO_ATENDIMENTO e
//     ENCERRAMENTO_ATENDIMENTO estão no workflowRegistry sem nenhum acionador
//     na UI; as ações de linha reais são ⟳, ✏️ e 🗑️ (Excluir atendimento).
//   · "operar alta, óbito, suspensão, internação e reativação" — nenhum dos
//     cinco eventos de vida tem ponto de entrada. O Select `Status` do paciente
//     (PacienteFormModal.jsx:269) só oferece Ativo/Inativo, o que torna o
//     WFE_STATUS_MAP (:873) inalcançável; INTERNACAO/REATIVACAO nem mapeamento
//     têm. O que existe é `Inativar paciente`, no menu "Mais ações" do Workspace.
// O curso passa a ensinar o encerramento real e as consequências de o produto
// não oferecer os workflows. Ver TRAIN-AUD-002 §7.
const cursoEventosVida = curso({
  id: 'curso.ops.eventos_vida',
  codigo: 'TRAIN-OPS-06',
  titulo: 'Encerrar o acompanhamento: o que o sistema faz e o que ele não faz',
  objetivo: 'Encerrar o acompanhamento de um paciente com o único caminho que existe em tela (Inativar paciente), saber o que ele deixa em aberto e conduzir por processo o que o sistema não conduz por workflow.',
  perfis: ['coordenacao', 'admin'],
  nivel: NIVEL.INTERMEDIARIO,
  ordem: 6,
  avaliacaoId: 'aval.ops',
  exerciciosObrigatorios: ['ex.ops.04'],
  modulos: [
    modulo({
      id: 'mod.ops.ciclo_atendimento',
      titulo: 'Fim de linha do atendimento e do paciente',
      descricao: 'O que a tela oferece hoje para encerrar um atendimento e um acompanhamento — e o que sobra por conta da coordenação.',
      aulas: [
        // ACAD-CONT-007 (28/08/2026): aula reescrita do zero. A versão anterior
        // mandava "usar os botões Cancelar e Encerrar" e proibia apagar. Conferido
        // em tela: esses botões não existem em lugar nenhum — na visão Lista as
        // ações de linha são ⟳ (Substituir/Atribuir <turno>), ✏️ (editar) e 🗑️
        // (Excluir atendimento, com o aviso "Esta ação não pode ser desfeita."),
        // mais "Excluir N registros" em massa. Os workflows CANCELAMENTO_ATENDIMENTO
        // e ENCERRAMENTO_ATENDIMENTO existem no registry e nenhum ponto da UI os
        // aciona. Ensinar a recusar a exclusão sem oferecer alternativa deixaria o
        // aluno sem saída — a aula passa a ensinar a saída que existe.
        aula({
          id: 'aula.ops.cancelar_encerrar',
          titulo: 'Tirar um atendimento da escala: o que a tela oferece hoje',
          objetivo: 'Usar corretamente a única ação destrutiva disponível na Escala e registrar por fora o rastro que o sistema não guarda.',
          duracaoMin: 7,
          nivel: NIVEL.INTERMEDIARIO,
          features: ['operacao.escala', 'operacao.eventos_vida'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'Um plantão programado que não vai acontecer — a família cancelou, o paciente foi internado, o dia caiu — precisa sair da escala. A pergunta prática é: com que ação?' },
            { tipo: T.ALERTA, texto: 'Ressalva conhecida ACAD-CONT-007: não existem os botões Cancelar e Encerrar. Os workflows correspondentes estão implementados e registrados no sistema, mas nenhuma tela os aciona — não há como executá-los. Consequência real: o único caminho oferecido ao usuário para tirar um atendimento da escala é justamente o que destrói o registro, e essa exclusão não deixa timeline, não guarda motivo e não pode ser desfeita. Contorno oficial: excluir só depois de registrar o motivo por escrito, pelos caminhos da tabela abaixo.' },
            { tipo: T.TABELA, colunas: ['Ação de linha na visão Lista', 'Ícone', 'O que ela faz'], linhas: [
              ['Substituir / Atribuir <turno>', '⟳ (na célula do turno)', 'Abre o modal de substituição — é a ação para trocar quem trabalha, não para tirar o plantão'],
              ['Editar', '✏️', 'Reabre o modal do atendimento para corrigir data, paciente, profissional e observações'],
              ['Excluir atendimento', '🗑️', 'Apaga o registro. O diálogo avisa: "Esta ação não pode ser desfeita." Não há status cancelado, não há timeline e não há motivo gravado'],
            ] },
            { tipo: T.TEXTO, texto: 'Existe ainda a exclusão em massa (Excluir N registros), a partir das caixas de seleção da tabela. Vale a mesma regra, multiplicada: nada do que sai por ali deixa rastro.' },
            { tipo: T.PASSOS, itens: [
              'Antes de excluir, escreva o motivo nas Observações do turno (pelo ✏️) e salve — é o único lugar do próprio registro onde o motivo cabe.',
              'Se o plantão pesa no fechamento do período, avise o financeiro ANTES: depois de excluído, não há como reconstituir o que existia.',
              'Confira se a competência do período já está fechada. Estando fechada, não exclua: a correção passa por competência de ajuste ou reabertura auditada, com o financeiro.',
              'Só então use o 🗑️ da linha e confirme.',
              'Registre a decisão fora do atendimento — documento do caso ou o canal formal da coordenação —, porque o sistema não guarda quem excluiu, quando nem por quê.',
            ] },
            { tipo: T.NAO_FAZER, texto: 'Não use a exclusão como rotina de fechamento do dia — "apagar o que não aconteceu" — sem o registro do motivo. Uma escala em que os plantões não realizados simplesmente somem não permite responder, no mês seguinte, quantas faltas houve, de quem e por quê: os dados não ficaram em lugar nenhum.' },
            { tipo: T.NAO_FAZER, texto: 'Não procure um botão Cancelar ou Encerrar no modal do atendimento nem na visão Lista, e não conclua que o seu perfil não tem permissão. Eles não existem para ninguém — é lacuna de produto declarada, não bloqueio de acesso.' },
            { tipo: T.DICA, texto: 'Quando o plantão foi realizado e está apenas concluído, não é caso de excluir nada: o registro fica como está, e o que "fecha" o período é o fechamento da competência, no financeiro. Excluir atendimento realizado é apagar a base do pagamento da profissional.' },
          ],
        }),
        // ACAD-CONT-006 (28/08/2026): aula reescrita do zero. A versão anterior
        // mandava "acionar o evento correspondente: internação, suspensão, alta,
        // óbito ou reativação" no Workspace — nenhum desses eventos tem ponto de
        // entrada em tela. Conferido: o menu "Mais ações" do Workspace tem um
        // único item (`Inativar paciente`), e o Select `Status` do formulário do
        // paciente só oferece Ativo e Inativo. Os cinco workflows existem e estão
        // testados, mas são inalcançáveis pela UI. Ensinar a "acionar o evento"
        // manda o aluno procurar um botão que não existe — e, pior, faz a
        // coordenação supor que os atendimentos futuros foram cancelados.
        aula({
          id: 'aula.ops.eventos_vida_paciente',
          titulo: 'Inativar paciente: o que ele faz, o que ele não faz e o que fica com você',
          objetivo: 'Encerrar o acompanhamento pelo único caminho que existe em tela e executar por processo o cancelamento da escala futura, que o sistema não faz.',
          duracaoMin: 9,
          nivel: NIVEL.INTERMEDIARIO,
          features: ['operacao.eventos_vida', 'operacao.workspace_paciente'],
          exercicioId: 'ex.ops.04',
          conteudo: [
            { tipo: T.TEXTO, texto: 'Quando um caso termina — alta, óbito, internação prolongada, suspensão combinada com a família —, o paciente precisa parar de aparecer como ativo. O sistema tem exatamente uma ação para isso, e ela faz menos do que o nome sugere.' },
            { tipo: T.PASSOS, itens: [
              'Abra o Workspace do paciente e clique no botão ⋮ (Mais ações), à direita da barra de ações.',
              'Escolha o único item do menu: Inativar paciente.',
              'Leia o diálogo "Inativar Paciente" — ele avisa que a pessoa deixará de aparecer como ativa e que o histórico é mantido — e confirme em Inativar.',
              'Abra a Escala, filtre por esse paciente e verifique os atendimentos futuros: eles continuam lá. Trate cada um manualmente, como ensina a aula anterior.',
              'Abra a visão Cobertura para redistribuir a equipe que ficou livre.',
              'Registre por escrito o motivo real do encerramento (alta, óbito, internação, suspensão) — o sistema grava apenas "inativo", sem distinguir entre eles.',
            ] },
            { tipo: T.ALERTA, texto: 'Ressalva conhecida ACAD-CONT-006: não existem os eventos de vida do paciente na interface. Alta, Óbito, Suspensão, Internação e Reativação são workflows implementados e testados, mas nenhuma tela os aciona: o Select Status do cadastro só oferece Ativo e Inativo, e o menu Mais ações do Workspace tem um item só. Consequência real, e é a mais grave desta trilha: Inativar paciente NÃO cancela os atendimentos futuros. Quem inativa achando que executou uma alta deixa a escala do mês inteiro de pé — profissionais alocadas, turnos contados na cobertura e plantões que vão para a apuração financeira de um caso encerrado. Contorno oficial: depois de inativar, limpar a escala futura do paciente é tarefa manual da coordenação, atendimento por atendimento.' },
            { tipo: T.TABELA, colunas: ['O que o material antigo prometia', 'O que Inativar paciente realmente faz'], linhas: [
              ['Workflow dedicado por tipo de evento (alta, óbito, suspensão, internação, reativação)', 'Uma única ação, sem tipo: grava status = inativo, e nada mais'],
              ['Cancelamento automático dos atendimentos futuros', 'Nada é cancelado — a escala futura permanece exatamente como estava'],
              ['Registro do evento na timeline do paciente', 'Nenhum registro: não há workflow, não há timeline e não fica o motivo'],
              ['Reativação como evento próprio', 'Reabrir o cadastro e voltar o Status para Ativo — é uma edição comum, sem rastro'],
            ] },
            { tipo: T.TEXTO, texto: 'A consequência prática para a coordenação é uma mudança de rotina, não um detalhe: inativar é o primeiro passo, nunca o último. Enquanto os atendimentos futuros não forem tratados um a um, o paciente encerrado continua consumindo equipe na escala e continua entrando na apuração do período.' },
            { tipo: T.ALERTA, texto: 'Ressalva conhecida GL002-OPS-003: o servidor não bloqueia a criação de atendimento futuro para paciente encerrado. Como não há sequer status de alta ou óbito para o sistema reconhecer, a recusa é inteiramente humana: quem escala precisa conferir o status do paciente antes de lançar. Contorno oficial: conferir Status na lista de Pacientes (o filtro de status resolve em segundos) antes de qualquer lançamento manual.' },
            { tipo: T.NAO_FAZER, texto: 'Não inative um paciente e considere o caso encerrado. Sem a limpeza manual da escala futura, o encerramento existe só no cadastro: a operação continua programada e o financeiro continua apurando.' },
            { tipo: T.NAO_FAZER, texto: 'Não procure Alta, Óbito, Suspensão, Internação ou Reativação no Workspace, no menu Mais ações ou no Select Status — e não peça ao administrador que "libere" essas opções para o seu perfil. Elas não existem em tela para nenhum perfil: é lacuna de produto declarada na Matriz Mestra (§7), não questão de permissão.' },
            { tipo: T.NAO_FAZER, texto: 'Não use a exclusão do paciente para encerrar um caso. Inativar preserva o histórico de plantões, documentos e faturamento; excluir destrói a base sobre a qual o período já foi cobrado e pago.' },
            { tipo: T.TEXTO, texto: 'Encerramento do contrato é outro assunto e fica na trilha Comercial (GUIA-COM-009): o financeiro fecha a competência pro-rata. Encerrar o acompanhamento do paciente e encerrar o contrato são coisas distintas e não se substituem — e, como o paciente não tem workflow de encerramento, o contrato é hoje o único dos dois lados com ciclo formal.' },
          ],
        }),
      ],
    }),
  ],
});

/* ─────────────────────────────────────────────────────────────────────────────
 * TRAIN-OPS-07 — Pendências e Alertas (+ fechamento da trilha)
 * ────────────────────────────────────────────────────────────────────────── */
const cursoPendenciasAlertas = curso({
  id: 'curso.ops.pendencias_alertas',
  codigo: 'TRAIN-OPS-07',
  titulo: 'Pendências e Alertas',
  objetivo: 'Rodar a rotina de pendências e ler a Central de Alertas com as expectativas corretas, distinguindo apoio de fonte da verdade.',
  perfis: ['coordenacao', 'admin'],
  nivel: NIVEL.INTERMEDIARIO,
  ordem: 7,
  avaliacaoId: 'aval.ops',
  exerciciosObrigatorios: ['ex.ops.05'],
  modulos: [
    modulo({
      id: 'mod.ops.vigilancia',
      titulo: 'Rotina de vigilância',
      descricao: 'As duas ferramentas de acompanhamento e o que se pode esperar de cada uma.',
      aulas: [
        aula({
          id: 'aula.ops.pendencias',
          titulo: 'Rotina de Pendências (GUIA-OPS-007)',
          objetivo: 'Gerar e tratar pendências como a fila diária de qualidade de dados da operação.',
          duracaoMin: 6,
          nivel: NIVEL.INTERMEDIARIO,
          features: ['operacao.pendencias'],
          videoCodigo: 'VIDEO-OPS-006',
          screenshots: ['SCR-OPS-012_pendencias.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'Pendências é um motor que detecta problemas de dados e de operação. Ele é idempotente: rodar de novo não duplica nada — por isso pode ser acionado à vontade.' },
            { tipo: T.PASSOS, itens: [
              'Abra Administração → Pendências.',
              'Clique em Gerar Pendências.',
              'Trate cada item da lista — é a sua fila de qualidade de dados.',
              'Repita a rotina diariamente.',
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-OPS-012_pendencias.png', legenda: 'Tela de Pendências: motor idempotente e sem duplicatas, gerado sob demanda.' },
            { tipo: T.TABELA, colunas: ['Exemplo de pendência', 'O que ela indica'], linhas: [
              ['Recebimento com valor zero', 'Lançamento financeiro sem valor — precisa de correção antes da cobrança'],
              ['Profissional inativo em atendimento futuro', 'Alguém foi escalado com status inativo: é a rede que pega o que o sistema não bloqueia'],
            ] },
            { tipo: T.DICA, texto: 'Pendências é confiável e não duplica. O erro comum não é gerar demais — é nunca gerar e descobrir o problema pelo cliente.' },
          ],
        }),
        aula({
          id: 'aula.ops.alertas',
          titulo: 'Ler a Central de Alertas do jeito certo (GUIA-OPS-009)',
          objetivo: 'Usar os alertas como apoio, conhecendo as limitações ativas e sabendo onde está a fonte da verdade.',
          duracaoMin: 10,
          nivel: NIVEL.INTERMEDIARIO,
          features: ['operacao.alertas'],
          videoCodigo: 'VIDEO-OPS-006',
          screenshots: ['SCR-OPS-013_alertas.png'],
          exercicioId: 'ex.ops.05',
          conteudo: [
            // ACAD-CONT-013 (28/08/2026): a lista anterior trazia "despesa recorrente"
            // como sexta origem. Conferido em tela: o filtro "Tipo de Alerta" oferece
            // seis tipos, e despesa recorrente não é um deles — o sexto é Conflito de
            // Profissional. Ver o ALERTA abaixo para o que acontece com despesa.
            { tipo: T.TEXTO, texto: 'A Central de Alertas (Gerencial → Alertas) reúne avisos automáticos. O filtro Tipo de Alerta lista exatamente seis tipos, e são esses os alertas que a tela sabe classificar.' },
            { tipo: T.TABELA, colunas: ['Tipo de Alerta (rótulo em tela)', 'O que o dispara'], linhas: [
              ['Pagamento Profissional', 'Pagamento a profissional em aberto'],
              ['Recebimento Cliente', 'Recebimento de cliente vencido'],
              ['Adiantamento', 'Adiantamento lançado para uma profissional'],
              ['Margem Baixa', 'Margem do caso abaixo do limite'],
              ['Escala Sem Cobertura', 'Registro de atendimento com os DOIS turnos vazios'],
              ['Conflito de Profissional', 'Mesma profissional escalada em conflito'],
            ] },
            { tipo: T.TEXTO, texto: 'Os cards de contador no topo são sete: os seis tipos acima mais Documentos dos Profissionais — um card que existe na tela e nunca sai de zero, porque nada no sistema gera esse tipo de alerta hoje. Zero ali não é informação sobre a documentação da equipe.' },
            { tipo: T.ALERTA, texto: 'Ressalva conhecida ACAD-CONT-008: existe um alerta de despesa recorrente no servidor, mas ele não tem como nascer nem como aparecer. Não nasce porque o formulário de Despesas não expõe o campo de recorrência; e, se nascesse, a Central não o classificaria — não há rótulo, filtro nem card para ele, e a linha sairia marcada como "Desconhecido". Consequência real: não espere aviso automático de despesa fixa; o controle das despesas que se repetem é seu, por fora do sistema.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-OPS-013_alertas.png', legenda: 'Central de Alertas: avisos automáticos, úteis como apoio à rotina.' },
            { tipo: T.ALERTA, texto: 'Ressalva conhecida GL002-ALT-003: nenhum alerta se resolve sozinho quando a causa é resolvida. Um recebimento já pago continua alertando indefinidamente. Contorno oficial: higienizar o alerta na própria Central ao tratar a causa, senão a lista vira ruído.' },
            { tipo: T.ALERTA, texto: 'Ressalva conhecida GL002-ALT-002: recebimento sem data de vencimento nasce marcado como "vencido". Combinada com a geração financeira, ela faz recebimentos recém-criados aparecerem como inadimplência. Contorno oficial: completar a data de vencimento ao gerar o financeiro.' },
            { tipo: T.ALERTA, texto: 'Ressalva conhecida GL002-ALT-004: os contadores por tipo erram acima de 500 alertas ativos — os cards são calculados sobre uma lista truncada em 500 registros, sem qualquer aviso de truncamento. Consequência real: números da Central subestimam a realidade em volume alto. Contorno oficial: acima desse volume, não use os cards como medida; trabalhe pelas listas e pelas fontes de verdade.' },
            { tipo: T.ALERTA, texto: 'Ressalva conhecida GL002-ALT-001: o alerta de escala sem cobertura só nasce quando o registro tem os DOIS turnos vazios — plantão descoberto isolado não alerta, e paciente ativo sem nenhum atendimento também não. Contorno oficial: visão Cobertura, diariamente.' },
            { tipo: T.TEXTO, texto: 'O sino do topo satura em "9+": o número exato só aparece na tela Alertas.' },
            { tipo: T.CITACAO, texto: 'Alertas são apoio. As fontes de verdade operacionais são Escala → Cobertura e Pendências.' },
            { tipo: T.NAO_FAZER, texto: 'Não trate a ausência de alerta como prova de que está tudo certo, e não leve os contadores da Central para uma reunião como número oficial. Alerta silencioso pode ser falso negativo conhecido.' },
          ],
        }),
      ],
    }),
    modulo({
      id: 'mod.ops.fechamento',
      titulo: 'Fechamento da trilha',
      descricao: 'A lista consolidada do que não se faz na operação.',
      aulas: [
        aula({
          id: 'aula.ops.nao_fazer_consolidado',
          titulo: 'O que NÃO fazer na operação',
          objetivo: 'Revisar em uma página as sete recusas que sustentam a qualidade da operação.',
          duracaoMin: 7,
          nivel: NIVEL.INTERMEDIARIO,
          features: ['operacao.escala', 'operacao.cobertura', 'operacao.pendencias'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'Fechamento da trilha. Esta lista consolida o que o sistema, hoje, não bloqueia por você — é a parte da operação que depende de disciplina humana.' },
            // ACAD-CONT-006/007 (28/08/2026): o item 7 mandava usar "os botões
            // próprios" Cancelar/Encerrar, que não existem. Trocado pela recusa
            // que faz sentido no produto real, e acrescido do item 8 (inativar
            // não cancela escala futura).
            { tipo: T.NAO_FAZER, texto: '1. Contar plantões por registros de pacientes. 2. Escalar profissional inativa ou paciente encerrado — o sistema não bloqueia tudo. 3. Resolver falta fora do fluxo de Cobertura. 4. Usar a variante 24x48 do catálogo, que não gera atendimentos — use 24 horas ou 24x24. 5. Editar valores de atendimento de competência fechada — a correção é via financeiro. 6. Depender do sino e dos alertas para a cobertura diária. 7. Excluir atendimento sem antes registrar o motivo e avisar o financeiro — não há Cancelar nem Encerrar, e a exclusão não deixa rastro nenhum. 8. Inativar um paciente e parar por aí: a escala futura dele continua de pé e a limpeza é manual.' },
            { tipo: T.CITACAO, texto: '1 plantão = Cuidadora + Data + Turno.' },
            { tipo: T.DICA, texto: 'Se você guardar uma única frase desta trilha, guarde a regra de ouro: é dela que saem a contagem do período, o custo da operação e o pagamento da equipe.' },
          ],
        }),
      ],
    }),
  ],
});

export const CURSOS_OPERACIONAL = Object.freeze([
  cursoPacientes,
  cursoWorkspace,
  cursoProfissionais,
  cursoEscala,
  cursoCobertura,
  cursoEventosVida,
  cursoPendenciasAlertas,
]);

export default CURSOS_OPERACIONAL;

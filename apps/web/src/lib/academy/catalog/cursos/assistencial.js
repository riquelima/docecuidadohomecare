/**
 * assistencial.js — Trilha Assistencial (TRAIN-ASS), perfis enfermagem/coordenacao/admin.
 * ============================================================================
 * ACADEMIA-001. Conteúdo derivado do material auditado
 * (`docs/treinamento/trilhas/assistencial/TRAIN-ASS.md`, v1.0.0 · 21/08/2026),
 * que por sua vez saiu da auditoria TRAIN-AUD-001/002 — nenhuma funcionalidade
 * aqui é presumida. Nomes de tela e de aba são os da UI real.
 *
 * Um curso por módulo auditado (TRAIN-ASS-01/02). A nota de cobertura da tela de
 * Reabilitação (fora do escopo exercitado pela certificação GL-002) vira bloco
 * ALERTA: o material não esconde a limitação nem finge que já foi resolvida.
 *
 * Pré-requisitos do material: Trilha 00 (Onboarding) e TRAIN-OPS-01/02 como
 * leitura (Pacientes e Workspace do Paciente).
 *
 * Convenção de IDs (estáveis, nunca renomeados):
 *   curso.<area>.<slug>   ·   mod.<area>.<slug>   ·   aula.<area>.<slug>
 */

import { curso, modulo, aula, NIVEL, TIPO_BLOCO as T } from '../schema.js';

const PERFIS_ASS = ['enfermagem', 'coordenacao', 'admin'];

// ─────────────────────────────────────────────────────────────────────────────
// TRAIN-ASS-01 — PAD (Plano Assistencial)
// ─────────────────────────────────────────────────────────────────────────────
const cursoPad = curso({
  id: 'curso.ass.pad',
  codigo: 'TRAIN-ASS-01',
  titulo: 'PAD — Plano Assistencial',
  objetivo: 'Manter o plano de cuidado do paciente sempre vigente, evoluindo por versões e nunca editando a versão em vigor.',
  perfis: PERFIS_ASS,
  nivel: NIVEL.INTERMEDIARIO,
  ordem: 1,
  avaliacaoId: 'aval.ass',
  exerciciosObrigatorios: ['ex.ass.01'],
  modulos: [
    modulo({
      id: 'mod.ass.pad',
      titulo: 'O PAD e seu ciclo de versões',
      descricao: 'Como o plano nasce, como evolui e o que a substituição dispara no contrato.',
      aulas: [
        aula({
          id: 'aula.ass.pad_conceito',
          titulo: 'O que é o PAD e como ele nasce',
          objetivo: 'Entender que o PAD nasce na Ativação do Contrato, evolui por versões com vigência única e é a ponte para a escala.',
          duracaoMin: 5,
          features: ['assistencial.pad'],
          videoCodigo: 'VIDEO-ASS-001',
          screenshots: ['SCR-ASS-001_pad.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'O PAD é o plano de cuidado formal do paciente, em Assistência → PAD. Ele não é criado à mão: nasce automaticamente na Ativação do Contrato.' },
            { tipo: T.CITACAO, texto: 'O PAD evolui por versões com vigência única: rascunho → vigente → substituído/encerrado.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-ASS-001_pad.png', legenda: 'Tela do Plano Assistencial (PAD), com a versão vigente do paciente.' },
            { tipo: T.TEXTO, texto: 'O PAD vigente pode gerar escala — é o modo "a partir do PAD" na tela Escala. Por isso o plano não é documento de arquivo: é a ponte entre o assistencial e o operacional.' },
          ],
        }),
        aula({
          id: 'aula.ass.pad_versao',
          titulo: 'Elaborar e ativar uma versão do PAD',
          objetivo: 'Criar e ativar uma nova versão do plano preservando o histórico, sem editar a versão vigente por cima.',
          duracaoMin: 8,
          features: ['assistencial.pad', 'operacao.workspace_paciente'],
          videoCodigo: 'VIDEO-ASS-001',
          screenshots: ['SCR-ASS-001_pad.png', 'SCR-OPS-003_workspace_resumo.png'],
          exercicioId: 'ex.ass.01',
          conteudo: [
            { tipo: T.PASSOS, itens: [
              'Acesse Assistência → PAD e selecione o paciente (ou parta do Workspace do paciente, aba Assistencial).',
              'Revise ou edite a versão em elaboração: itens do plano (procedimentos, frequência, orientações) e equipe/responsáveis.',
              'Clique em Ativar a versão: ela passa a vigente e a anterior é marcada como substituída, com o histórico preservado.',
              'Em revisão periódica ou mudança clínica, crie uma nova versão e ative — nunca edite a vigente por cima.',
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-OPS-003_workspace_resumo.png', legenda: 'Workspace do paciente: a aba Assistencial é o outro caminho de entrada para o PAD.' },
            { tipo: T.TEXTO, texto: 'A vigência é única: existe uma só versão vigente por paciente a cada momento. É isso que permite dizer, sem ambiguidade, qual plano estava valendo em qualquer data passada.' },
            { tipo: T.NAO_FAZER, texto: 'Não deixe paciente ativo sem PAD vigente. Além de aparecer em Pendências e na Saúde do Sistema, isso trava a geração de escala por plano — a operação fica sem base assistencial.' },
            { tipo: T.NAO_FAZER, texto: 'Não "ajuste" a versão vigente sem criar uma nova versão. Editar por cima apaga a fronteira entre o que foi prescrito antes e depois da mudança clínica, e o histórico do cuidado deixa de ser confiável.' },
          ],
        }),
        aula({
          id: 'aula.ass.pad_aditivo',
          titulo: 'Efeito contratual: o aditivo automático',
          objetivo: 'Reconhecer o aditivo em rascunho gerado pela substituição do PAD e encaminhá-lo ao comercial.',
          duracaoMin: 5,
          features: ['assistencial.pad', 'crm.contratos'],
          videoCodigo: 'VIDEO-ASS-001',
          exercicioId: 'ex.ass.01',
          conteudo: [
            { tipo: T.TEXTO, texto: 'Substituir o PAD vigente de um paciente cujo contrato está Vigente tem efeito contratual automático: o sistema gera um Aditivo em rascunho no contrato.' },
            { tipo: T.PASSOS, itens: [
              'Ative a nova versão do PAD.',
              'Verifique se o contrato do paciente está Vigente.',
              'Se estiver, localize o aditivo em rascunho criado automaticamente no contrato.',
              'Avise o comercial para formalizar o aditivo com o cliente (enviar e assinar).',
            ] },
            { tipo: T.CITACAO, texto: 'O aditivo é proteção jurídica, não burocracia.' },
            { tipo: T.DICA, texto: 'Avise o comercial no mesmo dia da substituição do PAD. Aditivo em rascunho esquecido é contrato que deixou de descrever o cuidado efetivamente prestado.' },
          ],
        }),
      ],
    }),
  ],
});

// ─────────────────────────────────────────────────────────────────────────────
// TRAIN-ASS-02 — Reabilitação: prescrições e agenda
// ACAD-CONT-003 (28/08/2026): as abas reais da tela são `Prescrições` e `Agenda`
// — "Eventos assistenciais" é nome de rota e do modal, nunca de aba. E o objeto
// da aba Prescrições é uma REGRA RECORRENTE de prescrição. O curso não pode
// prometer "registrar a rotina clínica" nem "ocorrências" (ACAD-CONT-002: não
// existem como registro).
// ACAD-CONT-014 (28/08/2026, CORREÇÃO DE CORREÇÃO): a revisão anterior afirmou,
// DUAS vezes, que "o modal não tem campo de evolução nem de intercorrência" —
// leitura de schema, não de tela. Conferido no modal "Novo Evento Assistencial":
// ele TEM `Descrição / Detalhamento Clínico` (textarea livre, placeholder
// "Descrição clínica, objetivos, observações gerais...") e TEM `Título *`, que
// as aulas omitiam. O que continua verdadeiro — e é o ponto que interessa — é
// que esse campo descreve a PRESCRIÇÃO, não o episódio: não há data do fato,
// não há dado estruturado e não há fluxo próprio de evolução/intercorrência.
// ─────────────────────────────────────────────────────────────────────────────
const cursoReabilitacao = curso({
  id: 'curso.ass.reabilitacao',
  codigo: 'TRAIN-ASS-02',
  titulo: 'Reabilitação: prescrições e agenda',
  objetivo: 'Cadastrar prescrições recorrentes de reabilitação na aba Prescrições — inclusive o detalhamento clínico da regra —, acompanhar a Agenda e saber onde fica o fato pontual, que nenhuma tela registra como evolução.',
  perfis: PERFIS_ASS,
  nivel: NIVEL.INTERMEDIARIO,
  ordem: 2,
  avaliacaoId: 'aval.ass',
  exerciciosObrigatorios: ['ex.ass.02'],
  modulos: [
    modulo({
      id: 'mod.ass.reabilitacao',
      // ACAD-CONT-003: as duas abas reais são Prescrições e Agenda.
      titulo: 'Prescrições e agenda',
      descricao: 'As duas abas reais da tela de Reabilitação e a fronteira com o fato pontual do caso.',
      aulas: [
        // ACAD-CONT-003 (28/08/2026): aula reescrita. A aba chama-se `Prescrições`
        // (não "Eventos assistenciais"), o objeto dela é uma regra recorrente de
        // prescrição — não evolução nem intercorrência, que não têm campo no modal
        // — e o passo que mandava usar os "modelos de objetivo de atendimento" foi
        // REMOVIDO: esses modelos são consumidos exclusivamente por /leads
        // (LeadFormModal), ou seja, outra tela e outro módulo.
        aula({
          id: 'aula.ass.eventos',
          titulo: 'Registrar uma prescrição na aba Prescrições',
          objetivo: 'Cadastrar um evento assistencial pelo que ele é — uma regra recorrente de prescrição, com título, tipo, frequência, profissional, valor, vigência e detalhamento clínico.',
          duracaoMin: 7,
          features: ['assistencial.reabilitacao'],
          screenshots: ['SCR-ASS-002_reabilitacao.png'],
          exercicioId: 'ex.ass.02',
          conteudo: [
            { tipo: T.TEXTO, texto: 'A tela Assistência → Reabilitação reúne duas abas: Prescrições e Agenda. O que a aba Prescrições guarda é uma regra recorrente: qual atendimento especializado o paciente deve receber, com que frequência, por quem, por quanto e durante qual período.' },
            // ACAD-CONT-014: o modal TEM campo clínico livre. O que ele não tem é
            // registro de evolução/intercorrência como fluxo próprio, com data do
            // fato. E `Título *` é obrigatório — a versão anterior o omitia.
            { tipo: T.TEXTO, texto: 'Isso é diferente de registro clínico do dia. O modal "Novo Evento Assistencial" tem, sim, um campo clínico livre — Descrição / Detalhamento Clínico —, mas ele descreve a prescrição: objetivos, condição do paciente, orientações à profissional. É o "o que deve acontecer com regularidade", não o "o que aconteceu no dia 12".' },
            { tipo: T.PASSOS, itens: [
              'Abra Assistência → Reabilitação, aba Prescrições, e clique em Novo Evento.',
              'No modal "Novo Evento Assistencial", informe Paciente * e Tipo *: supervisão de enfermagem, fisioterapia, nutrição, fonoaudiologia, psicologia ou terapia ocupacional.',
              'Escreva o Título * — ele é obrigatório e é o texto que identifica a prescrição na tabela e na busca. Um título genérico ("Fisioterapia") não distingue duas prescrições do mesmo paciente.',
              'Vincule Contrato e PAD, quando existirem.',
              'Defina a regra: Frequência (qtd), Período, Profissional e Valor por sessão (R$).',
              'Defina a vigência em Data Início e Data Fim (opcional).',
              'Use Descrição / Detalhamento Clínico para o que a regra não cabe em campo: objetivos terapêuticos, condição clínica que motivou a prescrição, orientações à profissional.',
              'Clique em Criar evento e confira o status da prescrição — ativo, suspenso, concluído ou cancelado é o que diz se ela ainda vale.',
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-ASS-002_reabilitacao.png', legenda: 'Tela de Reabilitação, com as abas Prescrições e Agenda.' },
            { tipo: T.ALERTA, texto: 'Nota de cobertura desta tela: ela está funcional e foi validada em navegação real na auditoria, mas não fez parte do escopo exercitado pela certificação GL-002 (cobertura parcial na Matriz Mestra). Consequência prática: aqui você é a primeira linha de verificação — reporte ao administrador qualquer comportamento estranho em vez de contornar por conta própria.' },
            { tipo: T.NAO_FAZER, texto: 'Não use o campo Descrição / Detalhamento Clínico como diário de evolução. Ele pertence à prescrição, não a uma data: não há campo de data do fato, o texto é sobrescrito a cada edição e nada ali é pesquisável como episódio. Um relato de queda escrito ali vira parte da descrição da fisioterapia, e desaparece na próxima revisão da regra. O caminho do fato pontual é o da próxima aula.' },
            { tipo: T.NAO_FAZER, texto: 'Não registre em linguagem vaga ou subjetiva: o registro assistencial é documento e pode ser lido por terceiros muito depois. E não use texto livre para dado que tem campo próprio (tipo, título, frequência, profissional, valor, vigência) — o que cabe na Descrição é o que nenhum campo comporta.' },
          ],
        }),
        aula({
          id: 'aula.ass.agenda',
          titulo: 'Agenda de eventos programados',
          objetivo: 'Programar e acompanhar eventos na aba Agenda sabendo que os filtros exigem seleção antes de listar.',
          duracaoMin: 5,
          features: ['assistencial.reabilitacao'],
          screenshots: ['SCR-ASS-002_reabilitacao.png'],
          exercicioId: 'ex.ass.02',
          conteudo: [
            { tipo: T.TEXTO, texto: 'A aba Agenda mostra os eventos programados por período. Ela é a visão de planejamento da mesma tela onde os eventos são registrados.' },
            { tipo: T.PASSOS, itens: [
              'Abra Assistência → Reabilitação e vá para a aba Agenda.',
              'Selecione paciente e período no filtro — a tela exige a seleção antes de listar.',
              'Programe e acompanhe os eventos do período.',
            ] },
            { tipo: T.ALERTA, texto: 'Os filtros da Agenda exigem seleção antes de listar. Consequência: uma tela vazia não significa que não há eventos programados — na maior parte das vezes significa que o filtro ainda não foi preenchido. Selecione paciente e período antes de concluir que não há nada agendado.' },
          ],
        }),
        // ACAD-CONT-002 + ACAD-CONT-003 (28/08/2026): a aula ensinava uma fronteira
        // entre "evento assistencial" e "Ocorrência" cujo lado direito não existe —
        // não há formulário de ocorrência em tela alguma, não há collection
        // `ocorrencias` e a aba Timeline do paciente nunca recebe eventos. A
        // fronteira REAL é outra: prescrição recorrente (Reabilitação) × fato
        // pontual, que hoje só vira registro se virar documento.
        aula({
          id: 'aula.ass.evento_vs_ocorrencia',
          titulo: 'Prescrição recorrente ou fato pontual?',
          objetivo: 'Separar a regra recorrente de reabilitação do fato pontual do caso e saber que, hoje, o fato pontual só fica registrado se virar documento.',
          duracaoMin: 5,
          features: ['assistencial.reabilitacao', 'operacao.workspace_paciente', 'documentos.gerar'],
          screenshots: ['SCR-OPS-003_workspace_resumo.png'],
          exercicioId: 'ex.ass.02',
          conteudo: [
            { tipo: T.TEXTO, texto: 'Nem tudo o que acontece na casa do paciente cabe na aba Prescrições. Ela guarda a regra do cuidado especializado; o fato pontual — uma queda, uma recusa de cuidado, uma decisão combinada com a família — é de outra natureza e tem outro caminho.' },
            { tipo: T.ALERTA, texto: 'Ressalva conhecida ACAD-CONT-002: não existe formulário de ocorrência em nenhuma tela do sistema, e a aba Timeline do Workspace nunca recebe eventos do paciente. O botão Nova Ocorrência, na barra do Workspace, é apenas um atalho de navegação para a tela de Reabilitação. Consequência real: quem clica nele esperando registrar um fato acaba criando uma prescrição recorrente, ou não registra nada. Contorno oficial: transformar o fato pontual em documento, como na tabela abaixo.' },
            { tipo: T.TABELA, colunas: ['O fato', 'Onde ele fica registrado hoje'], linhas: [
              ['Atendimento especializado que se repete com frequência definida (fisioterapia duas vezes por semana, supervisão de enfermagem mensal)', 'Assistência → Reabilitação, aba Prescrições'],
              ['Fato pontual do caso: intercorrência, queda, recusa de cuidado, decisão da coordenação', 'Gerar Documento com o modelo "Registro de Intercorrência" — o documento fica vinculado ao paciente e versionado'],
              ['Fato ligado a um plantão específico', 'Observações do atendimento, na Escala — junto do turno em que aconteceu'],
              ['Ficha ou plano clínico formal', 'Central de Documentos — fica vinculado e versionado'],
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-OPS-003_workspace_resumo.png', legenda: 'Workspace do paciente: o botão Nova Ocorrência da barra de ações apenas navega para a tela de Reabilitação — ele não abre formulário de ocorrência.' },
            { tipo: T.CITACAO, texto: 'Linguagem objetiva e factual: o registro assistencial é documento.' },
            // ACAD-CONT-014: a DICA precisa antecipar a confusão real — o modal TEM
            // um campo de texto clínico, e é nele que o aluno vai querer escrever o
            // episódio. A distinção não é "tem campo × não tem campo": é regra × fato.
            { tipo: T.DICA, texto: 'Na dúvida, pergunte se o fato se repete. Se se repete com frequência definida, é prescrição, na aba Prescrições. Se aconteceu uma vez, nenhuma tela o guarda como ocorrência: ou vira documento, ou some.' },
            { tipo: T.NAO_FAZER, texto: 'Não se deixe enganar pelo campo Descrição / Detalhamento Clínico do modal de prescrição. Ele existe e aceita qualquer texto — mas pertence à regra, não ao dia: não tem data do fato, é sobrescrito na próxima edição e não aparece em nenhuma busca por episódio. Ter onde digitar não é ter onde registrar.' },
          ],
        }),
      ],
    }),
  ],
});

export const CURSOS_ASSISTENCIAL = Object.freeze([
  cursoPad, cursoReabilitacao,
]);

export default CURSOS_ASSISTENCIAL;

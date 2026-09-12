/**
 * comercial.js — Trilha Comercial (TRAIN-COM), perfis comercial/coordenacao/admin.
 * ============================================================================
 * ACADEMIA-001. Conteúdo derivado do material auditado
 * (`docs/treinamento/trilhas/comercial/TRAIN-COM.md`, v1.0.0 · 21/08/2026), que
 * por sua vez saiu da auditoria TRAIN-AUD-001/002 — nenhuma funcionalidade aqui
 * é presumida. Rótulos de botão, nomes de aba e nomes de tela são os da UI real.
 *
 * Um curso por módulo auditado (TRAIN-COM-01..04); as ressalvas ativas do doc
 * (A-02, contrato suspenso sem retorno, encerramento sem motivo, Lead cancelado
 * definitivo) viram blocos ALERTA com a consequência real e o contorno oficial.
 *
 * Convenção de IDs (estáveis, nunca renomeados):
 *   curso.<area>.<slug>   ·   mod.<area>.<slug>   ·   aula.<area>.<slug>
 */

import { curso, modulo, aula, NIVEL, TIPO_BLOCO as T } from '../schema.js';

const PERFIS_COM = ['comercial', 'coordenacao', 'admin'];

// ─────────────────────────────────────────────────────────────────────────────
// TRAIN-COM-01 — Leads e funil
// ─────────────────────────────────────────────────────────────────────────────
const cursoLeads = curso({
  id: 'curso.com.leads',
  codigo: 'TRAIN-COM-01',
  titulo: 'Leads e funil',
  objetivo: 'Registrar toda oportunidade e conduzi-la pelo funil sem perder histórico.',
  perfis: PERFIS_COM,
  nivel: NIVEL.BASICO,
  ordem: 1,
  avaliacaoId: 'aval.com',
  exerciciosObrigatorios: ['ex.com.01'],
  modulos: [
    modulo({
      id: 'mod.com.funil',
      titulo: 'O funil comercial',
      descricao: 'Como o Salutis representa a oportunidade e quem move o funil.',
      aulas: [
        aula({
          id: 'aula.com.funil_visao',
          titulo: 'O funil de 8 estágios',
          objetivo: 'Reconhecer os estágios, as visões e os KPIs da tela de Leads e entender que as transições de negócio são automáticas.',
          duracaoMin: 6,
          features: ['crm.leads'],
          videoCodigo: 'VIDEO-COM-001',
          screenshots: ['SCR-COM-001_leads_kanban.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'Em Comercial → Leads o funil tem 8 estágios: Novo Lead, Contato Inicial, Estudo Comercial, Proposta Enviada, Negociação e os três desfechos — Ganho, Perdido e Cancelado.' },
            { tipo: T.TEXTO, texto: 'A tela abre em Kanban ou Lista, mostra KPIs (total, ganhos, perdidos e taxa de conversão) e oferece filtros por status, busca, origem e temperatura.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-COM-001_leads_kanban.png', legenda: 'Funil de Leads em Kanban, com os KPIs e os filtros da tela real.' },
            { tipo: T.TEXTO, texto: 'O ponto que mais gera confusão: as transições de negócio são automáticas. O funil anda porque o trabalho aconteceu, não porque alguém arrastou um cartão.' },
            { tipo: T.TABELA, colunas: ['O que você faz de verdade', 'Para onde o Lead vai sozinho'], linhas: [
              ['Registra a primeira atividade', 'Contato Inicial'],
              ['Cria o Estudo Comercial', 'Estudo Comercial'],
              ['Gera a proposta', 'Proposta Enviada'],
              ['Ativa o contrato', 'Ganho — e o Lead congela'],
            ] },
            { tipo: T.NAO_FAZER, texto: 'Não arraste cartões no Kanban imaginando que o arrasto executa o negócio, e não tente alterar um Lead já em Ganho: ele fica somente leitura.' },
          ],
        }),
        aula({
          id: 'aula.com.criar_lead',
          titulo: 'Criar um Lead',
          objetivo: 'Cadastrar a oportunidade sem duplicar quem já existe e com o funil legível para a gestão.',
          duracaoMin: 5,
          features: ['crm.leads'],
          videoCodigo: 'VIDEO-COM-001',
          screenshots: ['SCR-COM-002_lead_novo_form.png'],
          exercicioId: 'ex.com.01',
          conteudo: [
            // ACAD-CONT-021 (28/08/2026): aula reescrita. A versão anterior descrevia
            // um formulário único ("preencha nome de referência, telefone, origem,
            // temperatura e observações" → "Clique em Salvar"). O `+ Novo Lead` abre
            // um ASSISTENTE DE 4 ETAPAS (Pessoas · Local · Avaliação · Comercial),
            // com 3 cartões sequenciais dentro de Pessoas (Contato · Responsável pelo
            // Paciente · Dados do Paciente); o único campo bloqueante é
            // `Nome do Contato *` (LeadFormModal.jsx:417) e o botão final é
            // `Cadastrar Lead`. Origem e Temperatura vivem na Etapa 4 — e, como o
            // wizard salva de qualquer etapa (submissionMode ANY_STEP,
            // LeadFormModal.jsx:797), é justamente por isso que Lead sem origem e sem
            // temperatura é o erro mais comum. A screenshot SCR-COM-002 já mostrava o
            // assistente real; era o texto que estava atrasado.
            { tipo: T.TEXTO, texto: 'O Lead é o registro de qualquer oportunidade — inclusive a que chega por indicação e "todo mundo já conhece". Oportunidade que não vira Lead não existe para o funil nem para a gestão.' },
            { tipo: T.TEXTO, texto: 'O + Novo Lead não abre um formulário: abre um assistente de quatro etapas — Pessoas, Local, Avaliação e Comercial — com uma barra de progresso e um painel RESUMO DO LEAD à direita, que vai se preenchendo enquanto você digita. Dentro de Pessoas há ainda três cartões que se revelam em sequência: Contato (1 de 3), Responsável pelo Paciente (2 de 3) e Dados do Paciente (3 de 3).' },
            { tipo: T.PASSOS, itens: [
              'Acesse Comercial → Leads e clique em + Novo Lead.',
              'Antes de salvar, pressione Ctrl+K e busque o nome: confirme que essa pessoa ainda não é lead nem cliente.',
              'Etapa 1 — Pessoas: responda "Quem solicitou o atendimento?" (Paciente, Familiar, Médico, Hospital, Empresa, ILPI ou Outro) e preencha Nome do Contato * — é o único campo que bloqueia o avanço. Complete Telefone, WhatsApp e E-mail, e os cartões do responsável e do paciente conforme a ligação permitir.',
              'Clique em Próximo e percorra Etapa 2 — Local (CEP, Logradouro, Número, Bairro, Cidade, UF, Referência) e Etapa 3 — Avaliação (Diagnóstico Principal, as Condições em caixas de seleção, Tipo de Atendimento, Previsão de Início, Urgência e o Objetivo do Atendimento).',
              'Etapa 4 — Comercial: preencha Origem e Temperatura, e o que houver de Campanha, Quem Indicou, Concorrente Atual, Valor atualmente pago (R$), Expectativa Financeira, Observações Gerais e Tags.',
              'Clique em Cadastrar Lead — o cartão nasce no estágio Novo Lead.',
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-COM-002_lead_novo_form.png', legenda: 'Assistente Novo Lead na Etapa 1 de 4 — Pessoas: só Nome do Contato é obrigatório; Origem e Temperatura ficam na Etapa 4.' },
            { tipo: T.TABELA, colunas: ['Etapa (rótulo em tela)', 'O que se registra ali', 'Por que importa depois'], linhas: [
              ['Pessoas', 'Quem solicitou, Nome do Contato *, telefones, responsável e dados do paciente', 'É o único bloco obrigatório — e a base do contato'],
              ['Local', 'Endereço do atendimento, com busca por CEP', 'Define deslocamento e viabilidade da escala'],
              ['Avaliação', 'Diagnóstico, condições, tipo de atendimento, urgência e objetivo', 'Alimenta o Estudo Comercial sem reentrevistar a família'],
              ['Comercial', 'Origem, Temperatura, campanha, concorrente e expectativa financeira', 'É o que dá leitura gerencial ao funil'],
            ] },
            { tipo: T.DICA, texto: 'A busca Ctrl+K feita ANTES de salvar é a única barreira real contra Lead duplicado. Duplicidade descoberta depois custa retrabalho em toda a esteira.' },
            { tipo: T.ALERTA, texto: 'O assistente aceita Cadastrar Lead de qualquer etapa — inclusive da primeira, com só o nome preenchido. Isso é proposital: o atendente precisa registrar a oportunidade enquanto ainda está ao telefone. Consequência real: é fácil salvar na Etapa 1 e nunca voltar, e o Lead fica sem Origem, sem Temperatura e sem avaliação clínica. Contorno oficial: se salvar cedo, reabra o Lead pelo lápis do cartão e complete as Etapas 2 a 4 ainda no mesmo dia.' },
            { tipo: T.NAO_FAZER, texto: 'Não salve o Lead sem chegar à Etapa 4 — Comercial e preencher Origem e Temperatura. Nenhum dos dois é obrigatório para o sistema, e é exatamente por isso que ficam vazios: sem eles o funil perde a leitura gerencial, e ninguém consegue dizer de onde vêm as oportunidades nem quais estão quentes.' },
          ],
        }),
      ],
    }),
    modulo({
      id: 'mod.com.conducao',
      titulo: 'Condução do Lead',
      descricao: 'Atividades, timeline e visita técnica — o histórico que sustenta a negociação.',
      aulas: [
        aula({
          id: 'aula.com.followups',
          titulo: 'Registrar atividades e follow-ups',
          objetivo: 'Manter a memória auditável da negociação e deixar o funil avançar pelo trabalho real.',
          duracaoMin: 6,
          features: ['crm.leads'],
          videoCodigo: 'VIDEO-COM-002',
          screenshots: ['SCR-COM-003_lead_detalhe.png'],
          exercicioId: 'ex.com.01',
          conteudo: [
            { tipo: T.PASSOS, itens: [
              'Clique no cartão do Lead para abrir as abas Detalhes, Follow-ups e Timeline.',
              'Registre cada contato com o cliente como follow-up/atividade.',
              'Na Timeline, escreva o que ficou combinado — não apenas "liguei".',
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-COM-003_lead_detalhe.png', legenda: 'Detalhe do Lead: abas Detalhes, Follow-ups e Timeline.' },
            { tipo: T.TEXTO, texto: 'A primeira atividade registrada move o Lead para Contato Inicial automaticamente. É por isso que o funil não precisa ser empurrado à mão.' },
            { tipo: T.TEXTO, texto: 'A Timeline é a memória auditável do Lead: é o que permite outra pessoa assumir a negociação sem ligar para o cliente perguntando o que já foi tratado.' },
            { tipo: T.ALERTA, texto: 'Comportamento atual conhecido: Lead cancelado é definitivo — não existe reabertura hoje, e a decisão de produto sobre isso segue pendente. Só o Lead perdido reabre. Consequência: cancelar por engano custa recadastrar a oportunidade do zero. Contorno oficial: enquanto a decisão não sai, classifique como perdido a oportunidade que ainda pode voltar, e nunca prometa ao cliente a reabertura de um Lead cancelado.' },
          ],
        }),
        aula({
          id: 'aula.com.visita_tecnica',
          titulo: 'Visita Técnica',
          objetivo: 'Conduzir a avaliação presencial pelo assistente guiado e sair dela com o Resumo Executivo pronto.',
          duracaoMin: 4,
          features: ['crm.leads'],
          videoCodigo: 'VIDEO-COM-002',
          conteudo: [
            { tipo: T.TEXTO, texto: 'Quando há avaliação presencial, a visita não é registrada em texto livre: o botão Iniciar Visita Técnica, no Lead, abre um assistente guiado.' },
            { tipo: T.PASSOS, itens: [
              'Abra o cartão do Lead e clique em Iniciar Visita Técnica.',
              'Siga o assistente: ele registra a visita e conduz a avaliação técnica.',
              'Ao final, o assistente gera o Resumo Executivo sem redigitar os dados do Lead.',
            ] },
            { tipo: T.DICA, texto: 'Use o assistente sempre que houver avaliação presencial. Além de padronizar a avaliação, ele evita a redigitação que é a origem mais comum de divergência entre o que foi visto na casa e o que foi proposto.' },
          ],
        }),
      ],
    }),
  ],
});

// ─────────────────────────────────────────────────────────────────────────────
// TRAIN-COM-02 — Estudo Comercial e Cenários
// ─────────────────────────────────────────────────────────────────────────────
const cursoEstudoCenarios = curso({
  id: 'curso.com.estudo_cenarios',
  codigo: 'TRAIN-COM-02',
  titulo: 'Estudo Comercial e Cenários',
  objetivo: 'Transformar a necessidade do cliente em números e em opções calculadas, sem editar por cima o que já foi comunicado.',
  perfis: PERFIS_COM,
  nivel: NIVEL.INTERMEDIARIO,
  ordem: 2,
  avaliacaoId: 'aval.com',
  exerciciosObrigatorios: ['ex.com.02'],
  modulos: [
    modulo({
      id: 'mod.com.estudo',
      titulo: 'Estudo Comercial',
      descricao: 'O EC nasce do Lead pelo workflow oficial e vale uma proposta ativa por vez.',
      aulas: [
        aula({
          id: 'aula.com.criar_ec',
          titulo: 'Criar o Estudo Comercial',
          objetivo: 'Criar o EC a partir do Lead pelo workflow oficial e entender a regra 1 EC = 1 proposta ativa.',
          duracaoMin: 6,
          features: ['crm.estudo_comercial', 'crm.leads'],
          videoCodigo: 'VIDEO-COM-003',
          screenshots: ['SCR-COM-004_estudo_comercial.png'],
          exercicioId: 'ex.com.02',
          conteudo: [
            { tipo: T.TEXTO, texto: 'O Estudo Comercial (EC) é onde a necessidade descrita no Lead vira número. Ele não é criado do zero: o sistema o gera com os dados do Lead.' },
            { tipo: T.PASSOS, itens: [
              'Abra o Lead nos estágios Novo Lead ou Contato Inicial.',
              'Clique em Criar Estudo Comercial.',
              'O sistema cria o EC com os dados do Lead pelo workflow oficial e move o funil para Estudo Comercial.',
              'O Lead passa a exibir a seção Estudo Comercial, com as ações seguintes.',
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-COM-004_estudo_comercial.png', legenda: 'Seção Estudo Comercial dentro do Lead.' },
            { tipo: T.CITACAO, texto: 'Regra estrutural: 1 EC = 1 proposta ativa. O bloqueio é feito no servidor.' },
            { tipo: T.TEXTO, texto: 'Consequência prática: um EC que já tem proposta ativa exibe "Abrindo…" e leva você à proposta existente em vez de criar outra. Não é travamento — é a regra funcionando.' },
          ],
        }),
      ],
    }),
    modulo({
      id: 'mod.com.cenarios',
      titulo: 'Cenários da proposta',
      descricao: 'Base, alternativos, precificação, negociação e a escolha do cliente.',
      aulas: [
        aula({
          id: 'aula.com.cenarios',
          titulo: 'Trabalhar cenários',
          objetivo: 'Montar cenários alternativos com precificação e desconto preservando o Base e a imutabilidade do que já foi comunicado.',
          duracaoMin: 8,
          features: ['crm.estudo_comercial', 'crm.propostas'],
          videoCodigo: 'VIDEO-COM-003',
          screenshots: ['SCR-COM-011_cenarios.png'],
          exercicioId: 'ex.com.02',
          conteudo: [
            { tipo: T.TEXTO, texto: 'Os cenários não vivem no Lead: eles vivem na seção CENÁRIOS da proposta (Comparar · Novo · Cenário 1…). É lá que a família compara as opções.' },
            { tipo: T.PASSOS, itens: [
              'O cenário Base nasce primeiro e nunca é excluído.',
              'Crie alternativos com Novo ou duplicando um cenário existente.',
              'Em cada cenário, trabalhe os itens do cenário, o bloco PRECIFICAÇÃO (motor de precificação) — dias x valor do plantão — e o bloco NEGOCIAÇÃO — desconto e impostos.',
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-COM-011_cenarios.png', legenda: 'Seção CENÁRIOS da proposta, com comparação entre Base e alternativos.' },
            { tipo: T.TABELA, colunas: ['Invariante garantido pelo sistema', 'O que significa na prática'], linhas: [
              ['Base único', 'existe um e apenas um cenário Base, e ele não é excluído'],
              ['Vencedor único', 'apenas um cenário pode ser o escolhido pelo cliente'],
              ['Favorito único', 'o favorito é apenas visual — ele não decide nada'],
            ] },
            { tipo: T.NAO_FAZER, texto: 'Não edite por cima um cenário já comunicado ao cliente: de enviado em diante o cenário é imutável. Mudou a conversa? Duplique ou crie nova versão, informando o motivo.' },
          ],
        }),
        aula({
          id: 'aula.com.cenario_escolhido',
          titulo: 'Marcar o cenário escolhido pelo cliente',
          objetivo: 'Registrar a decisão da família e conferir visualmente a marca do escolhido antes de avançar para o aceite.',
          duracaoMin: 5,
          features: ['crm.estudo_comercial', 'crm.propostas'],
          videoCodigo: 'VIDEO-COM-003',
          screenshots: ['SCR-COM-011_cenarios.png'],
          exercicioId: 'ex.com.02',
          conteudo: [
            { tipo: T.PASSOS, itens: [
              'Quando a família decidir, abra a seção CENÁRIOS da proposta.',
              'Marque o cenário escolhido pelo cliente.',
              'Confira visualmente qual cenário está marcado antes de avançar para o aceite.',
            ] },
            { tipo: T.ALERTA, texto: 'Ressalva ativa A-02: ao criar nova versão ou arquivar um cenário, a marca de escolhido não migra sozinha. Consequência real: você pode chegar ao aceite com o cenário errado marcado — e o aceite congela o snapshot comercial, que segue para o contrato. Contorno oficial: confira visualmente a marca do escolhido imediatamente antes de registrar o aceite, toda vez.' },
            { tipo: T.NAO_FAZER, texto: 'Não trate a conferência do cenário escolhido como formalidade opcional. É a única barreira entre uma nova versão de cenário e um contrato assinado com o valor errado.' },
          ],
        }),
      ],
    }),
  ],
});

// ─────────────────────────────────────────────────────────────────────────────
// TRAIN-COM-03 — Proposta, negociação e aceite
// ─────────────────────────────────────────────────────────────────────────────
const cursoProposta = curso({
  id: 'curso.com.proposta',
  codigo: 'TRAIN-COM-03',
  titulo: 'Proposta, negociação e aceite',
  objetivo: 'Formalizar a oferta, negociar com versões e registrar a decisão do cliente com rastreabilidade.',
  perfis: PERFIS_COM,
  nivel: NIVEL.INTERMEDIARIO,
  ordem: 3,
  avaliacaoId: 'aval.com',
  exerciciosObrigatorios: ['ex.com.03'],
  modulos: [
    modulo({
      id: 'mod.com.gerar_proposta',
      titulo: 'Gerar a proposta',
      descricao: 'Da tela de Propostas à PR-… V1 calculada a partir do EC.',
      aulas: [
        aula({
          id: 'aula.com.propostas_visao',
          titulo: 'A tela de Propostas',
          objetivo: 'Reconhecer os status do Kanban de Propostas e saber quais deles são resultado de workflow, não escolha do usuário.',
          duracaoMin: 4,
          features: ['crm.propostas'],
          screenshots: ['SCR-COM-006_propostas_lista.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'Comercial → Propostas organiza as propostas em Kanban por status: Rascunho, Enviada, Em Negociação, Aprovada, Rejeitada, Expirada e Convertida.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-COM-006_propostas_lista.png', legenda: 'Lista de propostas, com o status de cada uma.' },
            { tipo: T.NAO_FAZER, texto: 'Não escolha manualmente status internos do sistema, como histórica ou processando_versionamento. Eles são consequência do workflow (versionamento, aceite, conversão) — forçá-los à mão desalinha a proposta do seu próprio histórico.' },
          ],
        }),
        aula({
          id: 'aula.com.gerar_proposta',
          titulo: 'Gerar a proposta a partir do EC',
          objetivo: 'Gerar a PR-… V1 informando valor do plantão e modalidade, e conferir o valor calculado antes de comunicar.',
          duracaoMin: 8,
          features: ['crm.propostas', 'crm.estudo_comercial'],
          videoCodigo: 'VIDEO-COM-004',
          screenshots: ['SCR-COM-005_gerar_proposta_form.png', 'SCR-COM-007_proposta_detalhe.png'],
          exercicioId: 'ex.com.03',
          conteudo: [
            { tipo: T.PASSOS, itens: [
              'No Lead que já tem Estudo Comercial, clique em Gerar Proposta Rascunho.',
              'Informe o valor do plantão e a modalidade e, quando aplicável, os dias.',
              'Clique em Confirmar e Gerar Proposta: nasce a PR-… V1 em Rascunho, com o valor já calculado.',
              'Abra a proposta pelo modo Lista (ícone de edição) para revisar responsável financeiro, cenários, itens, precificação e equipamentos/insumos/implantação.',
            ] },
            { tipo: T.TEXTO, texto: 'As modalidades disponíveis são: 12 Horas Diário, 24 Horas, Segunda a Sexta, Segunda a Sábado, Finais de Semana, Dias Personalizados e Quantidade Personalizada.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-COM-005_gerar_proposta_form.png', legenda: 'Formulário de geração da proposta: valor do plantão e modalidade.' },
            { tipo: T.DICA, texto: 'Confira a conta antes de comunicar: o total é dias x valor do plantão (ex.: R$ 260 x 31 dias = R$ 8.060). Um valor conferido no rascunho evita uma versão inteira de proposta depois.' },
            { tipo: T.TEXTO, texto: 'O Lead avança para Proposta Enviada quando o envio for registrado — não no momento em que a proposta é gerada.' },
          ],
        }),
      ],
    }),
    modulo({
      id: 'mod.com.negociacao',
      titulo: 'Negociação, aceite e conversão',
      descricao: 'Versionar em vez de editar, registrar a decisão e converter em contrato.',
      aulas: [
        aula({
          id: 'aula.com.envio_versoes',
          titulo: 'Envio e versionamento',
          objetivo: 'Registrar o envio de forma auditável e usar nova versão sempre que a condição comercial mudar.',
          duracaoMin: 6,
          features: ['crm.propostas'],
          videoCodigo: 'VIDEO-COM-005',
          screenshots: ['SCR-COM-007_proposta_detalhe.png'],
          conteudo: [
            { tipo: T.PASSOS, itens: [
              'Registre o envio informando canal e data — a proposta passa a enviada e o registro fica auditável.',
              'Mudou a condição comercial de uma proposta já comunicada? O sistema cria a nova versão (V2…) e a anterior vira histórica.',
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-COM-007_proposta_detalhe.png', legenda: 'Detalhe da proposta, onde envio, versões e aceite ficam registrados.' },
            { tipo: T.TEXTO, texto: 'Versionar não é burocracia: é o que preserva o que foi efetivamente comunicado ao cliente em cada momento da negociação.' },
            { tipo: T.NAO_FAZER, texto: 'Nunca edite por cima uma proposta já comunicada ao cliente. A versão anterior precisa continuar existindo como histórica — é ela que prova o que a família recebeu.' },
          ],
        }),
        aula({
          id: 'aula.com.aceite_conversao',
          titulo: 'Aceite e conversão em contrato',
          objetivo: 'Registrar o aceite com o cenário vencedor e converter a proposta no contrato rascunho.',
          duracaoMin: 7,
          features: ['crm.propostas', 'crm.contratos'],
          videoCodigo: 'VIDEO-COM-005',
          exercicioId: 'ex.com.03',
          conteudo: [
            { tipo: T.PASSOS, itens: [
              'Registre o aceite: forma, data, quem aceitou e o cenário vencedor.',
              'Confirme — o sistema grava a decisão com decision_id imutável, congela o snapshot comercial e arquiva os cenários não escolhidos.',
              'Clique em Converter: o Contrato nasce em rascunho, 100% preenchido a partir do Lead, do EC e da Proposta.',
            ] },
            { tipo: T.TEXTO, texto: 'O aceite não versiona a proposta: o cliente escolheu algo que já havia sido comunicado. Versionar aqui criaria uma versão que ninguém viu.' },
            { tipo: T.TEXTO, texto: 'Antes de converter, o sistema valida a modalidade e o valor mensal — se algo estiver inconsistente, a conversão não segue.' },
            { tipo: T.NAO_FAZER, texto: 'Não tente alterar o cenário vencedor depois do aceite. O caminho oficial para mudar o que foi decidido é o Aditivo — uma nova decisão, com rastro próprio.' },
          ],
        }),
      ],
    }),
  ],
});

// ─────────────────────────────────────────────────────────────────────────────
// TRAIN-COM-04 — Contrato, Aditivos e Ativação
// ─────────────────────────────────────────────────────────────────────────────
const cursoContratoAtivacao = curso({
  id: 'curso.com.contrato_ativacao',
  codigo: 'TRAIN-COM-04',
  titulo: 'Contrato, Aditivos e Ativação',
  objetivo: 'Formalizar, ativar e manter o contrato ao longo da vida, conferindo o que a ativação cria.',
  perfis: PERFIS_COM,
  nivel: NIVEL.INTERMEDIARIO,
  ordem: 4,
  avaliacaoId: 'aval.com',
  exerciciosObrigatorios: ['ex.com.04'],
  modulos: [
    modulo({
      id: 'mod.com.contrato',
      titulo: 'Ciclo do contrato',
      descricao: 'Rascunho, envio, assinatura e o documento oficial.',
      aulas: [
        aula({
          id: 'aula.com.ciclo_contrato',
          titulo: 'Do rascunho à assinatura',
          objetivo: 'Conduzir o contrato pelo Kanban registrando envio e assinatura, e gerar o documento oficial.',
          duracaoMin: 7,
          features: ['crm.contratos', 'documentos.gerar'],
          screenshots: ['SCR-COM-008_contratos_lista.png', 'SCR-COM-009_contrato_detalhe.png'],
          exercicioId: 'ex.com.04',
          conteudo: [
            { tipo: T.TEXTO, texto: 'Comercial → Contratos organiza os contratos em Kanban: Rascunho, Enviado, Assinado, Vigente, Suspenso e Encerrado.' },
            { tipo: T.PASSOS, itens: [
              'Revise o rascunho: é a única fase de edição livre, e rascunho é descartável.',
              'Registre o envio (canal e data).',
              'Registre a assinatura (forma, quem assinou e data).',
              'Gere o documento do contrato pela Central de Documentos.',
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-COM-009_contrato_detalhe.png', legenda: 'Detalhe do contrato: envio, assinatura e ações do ciclo.' },
            { tipo: T.ALERTA, texto: 'Duas ressalvas ativas nesta tela. (1) O status suspenso não tem hoje caminho formal de retorno a vigente: um contrato suspenso pode ficar preso nesse estado — por isso não suspenda sem orientação da gestão. (2) O encerramento não grava o motivo em campo próprio: se você não escrever o porquê em observações, a informação simplesmente se perde.' },
            { tipo: T.NAO_FAZER, texto: 'Não suspenda um contrato por conta própria para "pausar" o atendimento. Sem caminho formal de retorno, o contorno vira problema jurídico e operacional — fale antes com a gestão.' },
          ],
        }),
      ],
    }),
    modulo({
      id: 'mod.com.ativacao',
      titulo: 'Ativação do contrato',
      descricao: 'O clique que cria Cliente, Paciente, PAD e a regra de faturamento — e as conferências que vêm depois.',
      aulas: [
        aula({
          id: 'aula.com.ativar',
          titulo: 'Ativar o contrato',
          objetivo: 'Executar a ativação do contrato assinado e saber exatamente o que o workflow cria.',
          duracaoMin: 8,
          features: ['crm.ativacao', 'crm.contratos'],
          videoCodigo: 'VIDEO-COM-006',
          screenshots: ['SCR-COM-009_contrato_detalhe.png'],
          exercicioId: 'ex.com.04',
          conteudo: [
            { tipo: T.CITACAO, texto: 'A Ativação é o clique mais importante da trilha comercial.' },
            { tipo: T.PASSOS, itens: [
              'Confirme que o contrato está assinado.',
              'Clique em Ativar.',
            ] },
            { tipo: T.TEXTO, texto: 'O sistema executa o workflow oficial e cria, de uma vez: Cliente, Paciente, PAD inicial e Configuração de Faturamento — e congela o Lead como ganho.' },
            { tipo: T.TEXTO, texto: 'A operação é tudo ou nada: se alguma etapa falhar, o sistema reverte e avisa. Há ainda reconciliação automática de segurança no servidor.' },
            { tipo: T.NAO_FAZER, texto: 'Não cadastre paciente ou cliente manualmente antes de ativar. A Ativação cria os dois; o cadastro antecipado gera duplicidade — e duplicidade de paciente contamina escala, faturamento e prontuário ao mesmo tempo.' },
          ],
        }),
        aula({
          id: 'aula.com.conferencia_pos_ativacao',
          titulo: 'Conferência pós-ativação',
          objetivo: 'Fazer as conferências obrigatórias logo após ativar, antes de a operação começar a rodar.',
          duracaoMin: 6,
          features: ['crm.ativacao', 'financeiro.configuracao'],
          videoCodigo: 'VIDEO-COM-006',
          exercicioId: 'ex.com.04',
          conteudo: [
            { tipo: T.TEXTO, texto: 'A conferência pós-ativação leva 2 minutos e evita semanas de erro. Tudo o que a ativação cria alimenta outras áreas: um dado errado aqui viaja para a escala e para o faturamento.' },
            { tipo: T.PASSOS, itens: [
              'Confira o cadastro do paciente criado, com atenção especial a modalidade e dias.',
              'Confira o PAD inicial criado.',
              'Confira a Configuração de Faturamento — base de cálculo, ciclo e valores — em Financeiro → Configuração.',
              'Confirme que o Lead ficou congelado em Ganho.',
            ] },
            { tipo: T.DICA, texto: 'Anote o resultado das conferências. Quando aparecer divergência semanas depois, é esse registro que mostra se o dado nasceu errado ou foi alterado no caminho.' },
            { tipo: T.NAO_FAZER, texto: 'Não considere a ativação concluída sem conferir a Configuração de Faturamento criada. Um ciclo ou uma base de cálculo errada só se revela no fechamento da competência, quando corrigir já é retrabalho de várias áreas.' },
          ],
        }),
      ],
    }),
    modulo({
      id: 'mod.com.manutencao',
      titulo: 'Vida do contrato',
      descricao: 'Aditivo, reajuste, renovação e encerramento — cada um pelo seu workflow.',
      aulas: [
        aula({
          id: 'aula.com.aditivos',
          titulo: 'Aditivos, reajuste, renovação e encerramento',
          objetivo: 'Escolher o caminho oficial para cada mudança pós-vigência e reconhecer o efeito financeiro de cada uma.',
          duracaoMin: 7,
          features: ['crm.contratos'],
          screenshots: ['SCR-COM-008_contratos_lista.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'Depois que o contrato entra em vigência, mudança de escopo é sempre Aditivo. E há um aditivo que nasce sozinho: quando o PAD vigente de um contrato Vigente é substituído, o sistema gera o aditivo em rascunho automaticamente — cabe ao comercial formalizar com o cliente (enviar e assinar).' },
            { tipo: T.TABELA, colunas: ['Situação', 'Caminho oficial'], linhas: [
              ['Mudança de escopo depois da vigência', 'Aditivo — formalize com o cliente (enviar/assinar)'],
              ['PAD vigente substituído em contrato Vigente', 'Aditivo gerado em rascunho automaticamente — formalize'],
              ['Mudança de valor', 'Reajuste: ação própria na tela de Contratos (workflow dedicado)'],
              ['Continuidade do contrato', 'Renovação: ação própria na tela de Contratos (workflow dedicado)'],
              ['Fim do contrato', 'Cancelamento/Encerramento: ação própria na tela de Contratos'],
            ] },
            { tipo: T.TEXTO, texto: 'Efeito financeiro do reajuste e da renovação: a competência corrente fecha na data da mudança e uma nova abre sob a nova regra. No cancelamento/encerramento, a competência aberta fecha pro-rata e nenhuma nova abre.' },
            { tipo: T.ALERTA, texto: 'O encerramento não grava motivo em campo próprio. Registre o porquê em observações no momento do encerramento — depois, ninguém consegue reconstruir a razão a partir do sistema.' },
            { tipo: T.NAO_FAZER, texto: 'Não edite um contrato vigente para refletir uma mudança combinada com o cliente. Só o rascunho tem edição livre; a partir da vigência o caminho é o workflow correspondente — aditivo, reajuste, renovação ou encerramento.' },
          ],
        }),
      ],
    }),
  ],
});

export const CURSOS_COMERCIAL = Object.freeze([
  cursoLeads, cursoEstudoCenarios, cursoProposta, cursoContratoAtivacao,
]);

export default CURSOS_COMERCIAL;

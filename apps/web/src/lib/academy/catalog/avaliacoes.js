/**
 * avaliacoes.js — Quizzes de trilha da Academia (conteúdo em código).
 * ============================================================================
 * ACADEMIA-001. Conteúdo transcrito dos quizzes auditados em
 * `docs/treinamento/avaliacoes/` (AVAL-ONB, AVAL-COM, AVAL-OPS, AVAL-ASS,
 * AVAL-FIN, AVAL-DOC, AVAL-RH, AVAL-GES, AVAL-ADM · versão 1.0.0 · 21/08/2026),
 * que por sua vez saíram da auditoria TRAIN-AUD-001/002 — enunciados,
 * alternativas e gabaritos são os do material auditado, sem reescrita.
 *
 * EXCEÇÃO DECLARADA (28/08/2026): AVAL-OPS q7 e AVAL-ASS q6/q7 foram REESCRITAS.
 * A reprodução em tela mostrou que a alternativa dada como correta descrevia
 * funcionalidade inexistente (ACAD-CONT-001: "Solicitar Cobertura" e ranking de
 * candidatas; ACAD-CONT-002: formulário de ocorrência e Timeline do paciente;
 * ACAD-CONT-003: aba "Eventos assistenciais" e modelos de objetivo). Uma questão
 * cujo gabarito ensina o que não existe reprova quem conhece o produto. A
 * convenção da posição "b" para a correta foi preservada.
 *
 * Uma avaliação por ÁREA: todos os cursos de uma trilha apontam para o mesmo
 * `aval.<area>`, conforme `avaliacaoId` dos arquivos em `catalog/cursos/`.
 *
 * Convenção de IDs (estáveis, nunca renomeados):
 *   avaliação: aval.<area>   ·   questão: aval.<area>.q<N>
 *
 * NOTA MÍNIMA: derivada do corte declarado no cabeçalho de cada doc auditado
 * (a correção usa percentual — ver `assessmentEngine.corrigirAvaliacao`):
 *   >= 8/10 -> 80 · >= 9/10 -> 90 · >= 6/8 -> 75
 * O financeiro é o único módulo crítico com corte 90 (AVAL-FIN). Com a 11ª questão
 * acrescentada em 28/08/2026 (ACAD-CONT-005), os mesmos 90% passam a exigir 10/11 —
 * a tolerância continua sendo de UM erro, exatamente como era em 9/10, porque o
 * corte é percentual e não uma contagem fixa de acertos. O mesmo vale para
 * AVAL-COM, que ganhou a 11ª questão em 28/08/2026 (ACAD-CONT-021): com corte 80,
 * 9/11 aprova — dois erros de tolerância, como em 8/10.
 *
 * ORDEM DAS ALTERNATIVAS: o material-fonte padronizou a resposta correta na
 * posição "b" e instrui a EMBARALHAR na aplicação — o embaralhamento é
 * responsabilidade da UI, não deste catálogo (o gabarito precisa ser estável
 * para o registro de tentativas em `academia_avaliacao_tentativas`).
 *
 * A `explicacao` de cada questão aparece SEMPRE na correção (acerto e erro),
 * conforme o assessmentEngine — por isso todas as questões têm uma.
 */

import { avaliacao, questao } from './schema.js';

/* ══════════════════════════════════════════════════════════════════════════
 * AVAL-ONB — Onboarding (aprovação >= 8/10)
 * ════════════════════════════════════════════════════════════════════════ */
const avalOnb = avaliacao({
  id: 'aval.onb',
  codigo: 'AVAL-ONB',
  titulo: 'Avaliação — Onboarding',
  notaMinima: 80,
  tentativasMax: 3,
  questoes: [
    questao({
      id: 'aval.onb.q1',
      enunciado: 'Todas as telas passaram a mostrar zero de repente. A atitude correta é:',
      alternativas: [
        { id: 'a', texto: 'Continuar lançando.' },
        { id: 'b', texto: 'Sair e entrar de novo (a sessão pode ter expirado).' },
        { id: 'c', texto: 'Reiniciar o computador.' },
        { id: 'd', texto: 'Abrir chamado e aguardar.' },
      ],
      correta: 'b',
      explicacao: 'Telas zeradas sem mensagem de erro são o sintoma conhecido de sessão expirada: o sistema hoje não avisa nem redireciona. Saia e entre novamente ANTES de lançar qualquer dado. Continuar lançando ou apenas aguardar produz registro perdido ou incompleto; reiniciar a máquina não renova a sessão.',
      features: ['acesso.login'],
    }),
    questao({
      id: 'aval.onb.q2',
      enunciado: 'O atalho da Busca Global é:',
      alternativas: [
        { id: 'a', texto: 'Ctrl+F' },
        { id: 'b', texto: 'Ctrl+K' },
        { id: 'c', texto: 'F3' },
        { id: 'd', texto: 'Ctrl+B' },
      ],
      correta: 'b',
      explicacao: 'Ctrl+K abre a Busca Global do sistema, que procura entre os registros. Ctrl+F e F3 são a busca do navegador (só encontram texto já visível na página) e Ctrl+B não tem função de busca.',
      features: ['shell.busca_global'],
    }),
    questao({
      id: 'aval.onb.q3',
      enunciado: '"1 plantão" é definido por:',
      alternativas: [
        { id: 'a', texto: 'Paciente + data.' },
        { id: 'b', texto: 'Cuidadora + data + turno.' },
        { id: 'c', texto: 'Contrato + mês.' },
        { id: 'd', texto: 'Registro de atendimento.' },
      ],
      correta: 'b',
      explicacao: 'A unidade de contagem do sistema é a combinação cuidadora + data + turno. Contar por paciente, por contrato ou por registro de atendimento infla ou reduz o número e distorce todo o financeiro, que nasce dessa contagem.',
      features: ['operacao.escala', 'financeiro.competencias'],
    }),
    questao({
      id: 'aval.onb.q4',
      enunciado: 'Maria atendeu 3 pacientes no mesmo dia e no mesmo turno. Quantos plantões são dela?',
      alternativas: [
        { id: 'a', texto: '3' },
        { id: 'b', texto: '1' },
        { id: 'c', texto: '0' },
        { id: 'd', texto: '6' },
      ],
      correta: 'b',
      explicacao: 'Aplicação direta da regra cuidadora + data + turno: mesma cuidadora, mesma data, mesmo turno = 1 plantão, independentemente de quantos pacientes foram atendidos. Responder 3 é contar por paciente, que é justamente o erro que a regra evita.',
      features: ['operacao.escala', 'financeiro.competencias'],
    }),
    questao({
      id: 'aval.onb.q5',
      enunciado: 'Um item de menu não aparece para você. Isso normalmente significa:',
      alternativas: [
        { id: 'a', texto: 'Bug.' },
        { id: 'b', texto: 'Seu perfil não tem acesso.' },
        { id: 'c', texto: 'Sistema fora do ar.' },
        { id: 'd', texto: 'Licença vencida.' },
      ],
      correta: 'b',
      explicacao: 'O menu é filtrado pelo perfil: você só enxerga o que a sua função permite. Item ausente é permissão, não defeito. Se a função realmente exige aquele acesso, o caminho é pedir revisão do perfil ao administrador, não tratar como falha do sistema.',
      features: ['shell.navegacao', 'admin.usuarios'],
    }),
    questao({
      id: 'aval.onb.q6',
      enunciado: 'Quem cria Cliente, Paciente, PAD e a regra de faturamento na ativação:',
      alternativas: [
        { id: 'a', texto: 'O comercial digita.' },
        { id: 'b', texto: 'O workflow de Ativação, automaticamente.' },
        { id: 'c', texto: 'O financeiro.' },
        { id: 'd', texto: 'O administrador.' },
      ],
      correta: 'b',
      explicacao: 'A Ativação do Contrato é o ponto único que materializa a operação: cria Cliente, Paciente, PAD e a Configuração de Faturamento de uma vez. Recriar qualquer um deles à mão duplica cadastro e quebra o vínculo com o contrato de origem.',
      features: ['crm.ativacao'],
    }),
    questao({
      id: 'aval.onb.q7',
      enunciado: 'Sobre senhas:',
      alternativas: [
        { id: 'a', texto: 'Posso emprestar à chefia.' },
        { id: 'b', texto: 'Nunca se compartilha; o acesso é pessoal e auditado.' },
        { id: 'c', texto: 'A equipe pode ter conta única.' },
        { id: 'd', texto: 'Anoto num post-it.' },
      ],
      correta: 'b',
      explicacao: 'Tudo o que é feito no sistema fica registrado em nome do usuário logado. Emprestar a credencial, usar conta única de equipe ou deixar a senha anotada transfere para você a autoria de atos que não foram seus e destrói a rastreabilidade.',
      features: ['acesso.login', 'admin.usuarios'],
    }),
    questao({
      id: 'aval.onb.q8',
      enunciado: 'Dados de pacientes podem:',
      alternativas: [
        { id: 'a', texto: 'Ir por WhatsApp pessoal se for urgente.' },
        { id: 'b', texto: 'Ser acessados apenas conforme a necessidade da função e permanecer no sistema.' },
        { id: 'c', texto: 'Ser exportados livremente.' },
        { id: 'd', texto: 'Ser fotografados para agilizar.' },
      ],
      correta: 'b',
      explicacao: 'Dado de paciente é dado pessoal de saúde: acessa quem precisa para exercer a função, e ele permanece dentro do sistema. WhatsApp pessoal, exportação livre e foto de tela tiram o dado do ambiente controlado e do registro de acesso — não há urgência que autorize isso.',
      features: ['operacao.pacientes', 'documentos.anexos'],
    }),
    questao({
      id: 'aval.onb.q9',
      enunciado: 'O widget "Recebimentos previstos" do topo mostra, hoje:',
      alternativas: [
        { id: 'a', texto: 'A previsão do mês.' },
        { id: 'b', texto: 'O realizado de lançamentos criados hoje (ressalva ativa).' },
        { id: 'c', texto: 'A inadimplência.' },
        { id: 'd', texto: 'A meta comercial.' },
      ],
      correta: 'b',
      explicacao: 'Apesar do rótulo, o widget do topo exibe hoje o realizado dos lançamentos criados no dia — é uma ressalva conhecida do Smart Header. Usar esse número como previsão do mês leva a decisão errada; a previsão de caixa sai do Fluxo de Caixa e das telas financeiras.',
      features: ['shell.smart_header'],
    }),
    questao({
      id: 'aval.onb.q10',
      enunciado: 'Corrigir um registro histórico se faz por:',
      alternativas: [
        { id: 'a', texto: 'Apagar e recriar.' },
        { id: 'b', texto: 'Caminho oficial (versão, aditivo, reabertura auditada ou ajuste).' },
        { id: 'c', texto: 'Editar por cima.' },
        { id: 'd', texto: 'Pedir ao TI para mexer no banco.' },
      ],
      correta: 'b',
      explicacao: 'Cada tipo de registro tem seu caminho oficial de correção — nova versão, aditivo, reabertura auditada com motivo ou competência de ajuste. Apagar, recriar, editar por cima ou alterar direto no banco destrói a trilha de auditoria e torna impossível reconstruir a origem do número.',
      features: ['financeiro.competencias', 'admin.backup_auditoria'],
    }),
  ],
});

/* ══════════════════════════════════════════════════════════════════════════
 * AVAL-COM — Comercial (aprovação >= 8/10 + prática)
 * ════════════════════════════════════════════════════════════════════════ */
const avalCom = avaliacao({
  id: 'aval.com',
  codigo: 'AVAL-COM',
  titulo: 'Avaliação — Comercial',
  notaMinima: 80,
  tentativasMax: 3,
  questoes: [
    questao({
      id: 'aval.com.q1',
      enunciado: 'O que move o Lead no funil?',
      alternativas: [
        { id: 'a', texto: 'Arrastar o cartão.' },
        { id: 'b', texto: 'Ações de negócio (1a atividade, criar Estudo Comercial, gerar proposta, ativação).' },
        { id: 'c', texto: 'O tempo.' },
        { id: 'd', texto: 'O admin.' },
      ],
      correta: 'b',
      explicacao: 'O estágio do lead é consequência do que foi feito com ele: registrar a primeira atividade, criar o Estudo Comercial, gerar a proposta, ativar. Não é o arrasto do cartão, não é o tempo e não é uma decisão do administrador — por isso o funil reflete a realidade da negociação.',
      features: ['crm.leads'],
    }),
    questao({
      id: 'aval.com.q2',
      enunciado: 'Lead em `ganho`:',
      alternativas: [
        { id: 'a', texto: 'É editável.' },
        { id: 'b', texto: 'Fica congelado (somente leitura, definitivo).' },
        { id: 'c', texto: 'Reabre em 30 dias.' },
        { id: 'd', texto: 'Pode voltar a negociação.' },
      ],
      correta: 'b',
      explicacao: 'Ao ser ganho, o lead vira somente leitura de forma definitiva — ele passa a ser o registro histórico da origem do contrato. Não reabre por tempo nem volta para negociação; uma nova oportunidade com o mesmo cliente é um novo lead.',
      features: ['crm.leads'],
    }),
    questao({
      id: 'aval.com.q3',
      enunciado: 'Quantas propostas ativas por Estudo Comercial?',
      alternativas: [
        { id: 'a', texto: 'Ilimitadas.' },
        { id: 'b', texto: '1 (bloqueio no servidor).' },
        { id: 'c', texto: '2' },
        { id: 'd', texto: 'Uma por cenário.' },
      ],
      correta: 'b',
      explicacao: 'O servidor bloqueia mais de uma proposta ativa por Estudo Comercial — a regra impede que duas condições comerciais diferentes circulem ao mesmo tempo para o mesmo caso. Cenários são alternativas DENTRO do estudo, não geram uma proposta ativa cada.',
      features: ['crm.estudo_comercial', 'crm.propostas'],
    }),
    questao({
      id: 'aval.com.q4',
      enunciado: 'Cenário já enviado ao cliente:',
      alternativas: [
        { id: 'a', texto: 'Edita-se direto.' },
        { id: 'b', texto: 'É imutável — mudar significa duplicar ou criar nova versão, com motivo.' },
        { id: 'c', texto: 'Exclui-se.' },
        { id: 'd', texto: 'Só o admin edita.' },
      ],
      correta: 'b',
      explicacao: 'O que já foi enviado ao cliente é a base da conversa dele com a empresa: fica imutável. Qualquer mudança se faz por duplicação ou nova versão, com motivo registrado, para que o cliente e a empresa saibam exatamente qual condição foi comunicada em cada momento.',
      features: ['crm.estudo_comercial'],
    }),
    questao({
      id: 'aval.com.q5',
      enunciado: 'Antes de registrar o aceite, é obrigatório conferir:',
      alternativas: [
        { id: 'a', texto: 'O CEP.' },
        { id: 'b', texto: 'Qual cenário está marcado como escolhido pelo cliente (ressalva A-02).' },
        { id: 'c', texto: 'A cor do tema.' },
        { id: 'd', texto: 'O número da proposta.' },
      ],
      correta: 'b',
      explicacao: 'O aceite congela o cenário marcado como escolhido — e a ressalva A-02 torna essa conferência obrigatória e manual antes de confirmar. Aceitar com o cenário errado marcado grava a condição comercial errada de forma imutável, e a correção passa a exigir nova versão.',
      features: ['crm.estudo_comercial', 'crm.propostas'],
    }),
    questao({
      id: 'aval.com.q6',
      enunciado: 'No aceite, o sistema grava:',
      alternativas: [
        { id: 'a', texto: 'Nada.' },
        { id: 'b', texto: 'decision_id imutável + cenário vencedor; os demais cenários são arquivados.' },
        { id: 'c', texto: 'Só a data.' },
        { id: 'd', texto: 'Um rascunho.' },
      ],
      correta: 'b',
      explicacao: 'O aceite produz um decision_id imutável que aponta para o cenário vencedor, e arquiva os demais. É esse registro que permite, meses depois, reconstruir qual condição o cliente aceitou e por quê — não uma data solta nem um rascunho.',
      features: ['crm.propostas'],
    }),
    questao({
      id: 'aval.com.q7',
      enunciado: 'Alterar condição comercial de proposta já comunicada gera:',
      alternativas: [
        { id: 'a', texto: 'Edição silenciosa.' },
        { id: 'b', texto: 'Nova versão (a anterior vira histórica).' },
        { id: 'c', texto: 'Erro.' },
        { id: 'd', texto: 'Exclusão.' },
      ],
      correta: 'b',
      explicacao: 'Proposta comunicada não se edita por cima: gera-se nova versão e a anterior passa a histórica. Assim fica registrado o que o cliente viu antes e o que passou a valer depois — edição silenciosa apagaria essa diferença.',
      features: ['crm.propostas'],
    }),
    questao({
      id: 'aval.com.q8',
      enunciado: 'A Ativação do contrato cria:',
      alternativas: [
        { id: 'a', texto: 'Só o cliente.' },
        { id: 'b', texto: 'Cliente + Paciente + PAD + Configuração de Faturamento (e congela o Lead).' },
        { id: 'c', texto: 'A escala do ano.' },
        { id: 'd', texto: 'O recibo.' },
      ],
      correta: 'b',
      explicacao: 'A Ativação é a ponte entre comercial e operação: materializa Cliente, Paciente, PAD e Configuração de Faturamento numa única transação e congela o Lead. Ela não gera escala nem recibo — a escala vem depois, a partir do PAD, e o financeiro vem do ciclo de competência.',
      features: ['crm.ativacao'],
    }),
    questao({
      id: 'aval.com.q9',
      enunciado: 'Mudança de escopo com contrato vigente:',
      alternativas: [
        { id: 'a', texto: 'Editar o contrato.' },
        { id: 'b', texto: 'Aditivo — inclusive gerado automaticamente ao substituir o PAD vigente.' },
        { id: 'c', texto: 'Nova proposta no mesmo Estudo Comercial.' },
        { id: 'd', texto: 'Cancelar e refazer.' },
      ],
      correta: 'b',
      explicacao: 'Contrato vigente muda por aditivo, que preserva o histórico do que foi acordado antes. Atenção ao efeito automático: substituir o PAD vigente já gera um aditivo em rascunho — ele precisa ser formalizado pelo comercial, não ignorado.',
      features: ['crm.contratos', 'assistencial.pad'],
    }),
    questao({
      id: 'aval.com.q10',
      enunciado: 'Contrato `suspenso` hoje:',
      alternativas: [
        { id: 'a', texto: 'Volta sozinho.' },
        { id: 'b', texto: 'Não tem caminho formal de retorno — evitar suspender sem orientação (ressalva ativa).' },
        { id: 'c', texto: 'Vira encerrado.' },
        { id: 'd', texto: 'Reativa pelo financeiro.' },
      ],
      correta: 'b',
      explicacao: 'Ressalva conhecida do produto: o estado suspenso não tem hoje um caminho formal de retorno. Por isso a orientação é não suspender sem orientação prévia — o contrato fica preso nesse estado e não volta sozinho, nem por ação do financeiro.',
      features: ['crm.contratos'],
    }),
    // ACAD-CONT-021 (28/08/2026): `crm.leads` tinha duas questões (q1 e q2), e as
    // duas medem o comportamento do FUNIL — nenhuma media o cadastro, que é o que
    // `aula.com.criar_lead` ensina. Com a aula reescrita para o assistente real,
    // esta questão fecha o critério 6 da feature. Corte segue percentual (80): com
    // 11 questões, 9/11 aprova — a tolerância continua em dois erros, como em 8/10.
    questao({
      id: 'aval.com.q11',
      enunciado: 'No assistente `+ Novo Lead`, Origem e Temperatura:',
      alternativas: [
        { id: 'a', texto: 'São os dois primeiros campos, logo abaixo do nome.' },
        { id: 'b', texto: 'Ficam na Etapa 4 — Comercial, e não são obrigatórios: como o assistente salva de qualquer etapa, um Lead criado na Etapa 1 nasce sem os dois.' },
        { id: 'c', texto: 'São obrigatórios e bloqueiam o botão Cadastrar Lead.' },
        { id: 'd', texto: 'Não existem no cadastro — só no Estudo Comercial.' },
      ],
      correta: 'b',
      explicacao: 'O + Novo Lead abre um assistente de quatro etapas — Pessoas, Local, Avaliação e Comercial. O único campo que bloqueia o avanço é Nome do Contato *, na Etapa 1; Origem e Temperatura só aparecem na Etapa 4 e nenhum dos dois é obrigatório. Como o assistente aceita Cadastrar Lead de qualquer etapa (comportamento proposital, para o atendente registrar a oportunidade ainda ao telefone), é comum o Lead nascer sem os dois campos — e é exatamente aí que o funil perde a leitura gerencial. O contorno é reabrir o Lead pelo lápis do cartão e completar as etapas no mesmo dia.',
      features: ['crm.leads'],
    }),
  ],
});

/* ══════════════════════════════════════════════════════════════════════════
 * AVAL-OPS — Operação (aprovação >= 8/10 + prática)
 * ════════════════════════════════════════════════════════════════════════ */
const avalOps = avaliacao({
  id: 'aval.ops',
  codigo: 'AVAL-OPS',
  titulo: 'Avaliação — Operação',
  notaMinima: 80,
  tentativasMax: 3,
  questoes: [
    questao({
      id: 'aval.ops.q1',
      enunciado: 'A entrada oficial de um paciente novo com contrato é:',
      alternativas: [
        { id: 'a', texto: 'Cadastro manual.' },
        { id: 'b', texto: 'A Ativação do Contrato.' },
        { id: 'c', texto: 'Importação.' },
        { id: 'd', texto: 'O financeiro.' },
      ],
      correta: 'b',
      explicacao: 'Paciente com contrato entra pela Ativação, que já cria Cliente, Paciente, PAD e Configuração de Faturamento vinculados ao contrato. Cadastro manual ou importação cria um paciente órfão, sem PAD e sem regra de faturamento — ele aparece como pendência e não fatura.',
      features: ['crm.ativacao', 'operacao.pacientes'],
    }),
    questao({
      id: 'aval.ops.q2',
      enunciado: 'Os campos do paciente que dirigem escala e faturamento:',
      alternativas: [
        { id: 'a', texto: 'CEP e e-mail.' },
        { id: 'b', texto: 'Modalidade (tipo de atendimento) e dias da semana.' },
        { id: 'c', texto: 'Convênio.' },
        { id: 'd', texto: 'Foto.' },
      ],
      correta: 'b',
      explicacao: 'Modalidade e dias da semana são os campos que a geração de escala lê e que sustentam a apuração financeira do período. Errá-los produz escala errada e apuração distorcida; CEP, e-mail e foto são cadastrais e não afetam nenhum dos dois.',
      features: ['operacao.pacientes'],
    }),
    questao({
      id: 'aval.ops.q3',
      enunciado: 'As 4 visões da Escala:',
      alternativas: [
        { id: 'a', texto: 'Dia, semana, mês e ano.' },
        { id: 'b', texto: 'Lista, Calendário, Cobertura e Por Profissional.' },
        { id: 'c', texto: 'Kanban e lista.' },
        { id: 'd', texto: 'Mapa e tabela.' },
      ],
      correta: 'b',
      explicacao: 'A Escala tem quatro visões da mesma informação: Lista, Calendário, Cobertura e Por Profissional. Cada uma responde a uma pergunta diferente — e é por isso que a rotina diária usa a Cobertura, não o Calendário.',
      features: ['operacao.escala'],
    }),
    questao({
      id: 'aval.ops.q4',
      enunciado: 'A fonte da verdade para "quem está descoberto amanhã":',
      alternativas: [
        { id: 'a', texto: 'O sino de alertas.' },
        { id: 'b', texto: 'A visão Cobertura da Escala (rotina diária).' },
        { id: 'c', texto: 'WhatsApp.' },
        { id: 'd', texto: 'Memória.' },
      ],
      correta: 'b',
      explicacao: 'A visão Cobertura é a fonte da verdade e deve ser aberta todo dia. O sino de alertas é apoio com limitações ativas — descoberto isolado não gera alerta —, e WhatsApp ou memória não são registro. Confiar no sino é como se descobre a falta tarde demais.',
      features: ['operacao.cobertura', 'operacao.alertas'],
    }),
    questao({
      id: 'aval.ops.q5',
      enunciado: 'O gerador de escala:',
      alternativas: [
        { id: 'a', texto: 'Duplica períodos.' },
        { id: 'b', texto: 'Pula o que já existe e recusa conflito de profissional (também no servidor).' },
        { id: 'c', texto: 'Ignora grades.' },
        { id: 'd', texto: 'Só gera 24h.' },
      ],
      correta: 'b',
      explicacao: 'A geração é idempotente: reprocessar um período não duplica plantões, porque o gerador pula o que já existe, e o conflito de profissional é recusado inclusive no servidor. Isso permite regerar com segurança depois de corrigir a grade.',
      features: ['operacao.escala'],
    }),
    questao({
      id: 'aval.ops.q6',
      enunciado: 'As 3 checagens humanas antes de salvar plantão manual:',
      alternativas: [
        { id: 'a', texto: 'Cor, tema e fonte.' },
        { id: 'b', texto: 'A profissional está ativa? O paciente está ativo? Não é 24h em duas casas?' },
        { id: 'c', texto: 'CPF.' },
        { id: 'd', texto: 'Nenhuma — o sistema faz tudo.' },
      ],
      correta: 'b',
      explicacao: 'São checagens humanas justamente porque o sistema não as garante em todos os casos: profissional inativa hoje é aceita na escala, e a coerência de um plantão de 24h em duas casas depende do olhar de quem lança. Confiar que o sistema faz tudo é o caminho para o plantão inválido.',
      features: ['operacao.escala', 'operacao.profissionais'],
    }),
    // ACAD-CONT-001 (28/08/2026): questão reescrita. A alternativa correta anterior
    // ("Solicitar Cobertura — ranking automático ou assistido, com timeline e
    // reflexo financeiro") descrevia um fluxo que não tem ponto de entrada na UI.
    questao({
      id: 'aval.ops.q7',
      enunciado: 'A titular faltou no plantão de amanhã. Onde a substituição é registrada?',
      alternativas: [
        { id: 'a', texto: 'Na visão Cobertura da Escala, clicando na linha do paciente descoberto.' },
        { id: 'b', texto: 'Na visão Lista: o botão de ícone da célula do turno abre o modal "🔄 Substituir Profissional(is)", onde se escolhe a Substituta e se clica em Salvar Atendimento.' },
        { id: 'c', texto: 'Em lugar nenhum: o sistema escolhe sozinho a melhor candidata pelo ranking e avisa a coordenação.' },
        { id: 'd', texto: 'Basta combinar por telefone — o registro se acerta no fechamento da competência.' },
      ],
      correta: 'b',
      explicacao: 'A visão Cobertura só classifica e conta (Coberto, Parcialmente Coberto, Sem Cobertura, Sem Configuração): não tem botão de ação e suas linhas não são clicáveis. Não existe botão Solicitar Cobertura, ranking de candidatas nem modo automático — o campo Substituta lista todas as profissionais ativas em ordem alfabética, e conferir status, agenda e turno é trabalho humano. E vale a ressalva ACAD-CONT-001: essa substituição é um UPDATE direto, sem evento de timeline e sem auditoria; enquanto não estiver salva no atendimento, o financeiro apura o plantão para quem não trabalhou.',
      features: ['operacao.cobertura'],
    }),
    // ACAD-CONT-006 (28/08/2026): questão reescrita. A alternativa dada como correta
    // ("mudam o status E cancelam os atendimentos futuros") descrevia workflows que
    // não têm ponto de entrada na UI, e ensinava exatamente a suposição mais perigosa
    // do produto real: que inativar limpa a escala futura. Não limpa.
    questao({
      id: 'aval.ops.q8',
      enunciado: 'O paciente teve alta e precisa ser encerrado no sistema. O que a interface oferece hoje?',
      alternativas: [
        { id: 'a', texto: 'O evento Alta no Workspace, que muda o status e cancela os atendimentos futuros.' },
        { id: 'b', texto: 'Apenas Inativar paciente (Workspace → Mais ações): grava status inativo, não distingue o motivo e NÃO cancela os atendimentos futuros — limpar a escala é trabalho manual da coordenação.' },
        { id: 'c', texto: 'O Select Status do cadastro, escolhendo Alta ou Óbito.' },
        { id: 'd', texto: 'Nada: o paciente precisa ser excluído.' },
      ],
      correta: 'b',
      explicacao: 'Alta, Óbito, Suspensão, Internação e Reativação existem como workflows implementados e testados, mas nenhuma tela os aciona: o Select Status do cadastro só oferece Ativo e Inativo, e o menu Mais ações do Workspace tem um item único. O que existe é Inativar paciente — um update direto de status, sem workflow, sem timeline e sem motivo. A consequência prática é a parte que mais custa: os atendimentos futuros continuam de pé depois de inativar, prendendo equipe na cobertura e entrando na apuração de um caso encerrado. Excluir o paciente destruiria o histórico já cobrado e pago, e nunca é o caminho. Lacuna registrada na Matriz Mestra §7 (ACAD-CONT-006).',
      features: ['operacao.eventos_vida'],
    }),
    questao({
      id: 'aval.ops.q9',
      enunciado: 'Atendimento de competência fechada:',
      alternativas: [
        { id: 'a', texto: 'Edita-se normalmente.' },
        { id: 'b', texto: 'Campos financeiros bloqueados no servidor — correção via ajuste ou reabertura auditada.' },
        { id: 'c', texto: 'Exclui-se.' },
        { id: 'd', texto: 'Reabre sozinho.' },
      ],
      correta: 'b',
      explicacao: 'Fechar a competência congela o valor: o servidor bloqueia a edição financeira dos atendimentos incluídos. A correção passa por competência de ajuste ou por reabertura auditada com motivo — nunca por edição direta ou exclusão, que romperiam o snapshot já usado no faturamento.',
      features: ['financeiro.competencias', 'operacao.escala'],
    }),
    questao({
      id: 'aval.ops.q10',
      enunciado: 'Sobre Pendências e Alertas:',
      alternativas: [
        { id: 'a', texto: 'São a mesma coisa.' },
        { id: 'b', texto: 'Pendências = motor idempotente e confiável; Alertas = apoio com limitações ativas (não auto-resolvem, descoberto isolado não alerta, contadores acima de 500 erram).' },
        { id: 'c', texto: 'Alertas são infalíveis.' },
        { id: 'd', texto: 'Pendências duplicam.' },
      ],
      correta: 'b',
      explicacao: 'São mecanismos diferentes com confiabilidades diferentes. Pendências é motor idempotente — reprocessar não duplica — e serve como lista de trabalho. Alertas é apoio com três limitações ativas conhecidas: não se auto-resolvem, descoberto isolado não dispara alerta e contadores acima de 500 ficam imprecisos. Tratar alerta como infalível faz a falta passar despercebida.',
      features: ['operacao.pendencias', 'operacao.alertas'],
    }),
  ],
});

/* ══════════════════════════════════════════════════════════════════════════
 * AVAL-ASS — Assistencial (aprovação >= 6/8)
 * ════════════════════════════════════════════════════════════════════════ */
const avalAss = avaliacao({
  id: 'aval.ass',
  codigo: 'AVAL-ASS',
  titulo: 'Avaliação — Assistencial',
  notaMinima: 75,
  tentativasMax: 3,
  questoes: [
    questao({
      id: 'aval.ass.q1',
      enunciado: 'O PAD nasce oficialmente:',
      alternativas: [
        { id: 'a', texto: 'Numa planilha.' },
        { id: 'b', texto: 'Na Ativação do Contrato.' },
        { id: 'c', texto: 'No financeiro.' },
        { id: 'd', texto: 'No RH.' },
      ],
      correta: 'b',
      explicacao: 'O Plano Assistencial é criado pela Ativação do Contrato, já vinculado ao paciente e ao contrato. Nascer fora do sistema quebra esse vínculo — e é o vínculo que permite gerar escala a partir do PAD e detectar paciente sem plano vigente.',
      features: ['assistencial.pad', 'crm.ativacao'],
    }),
    questao({
      id: 'aval.ass.q2',
      enunciado: 'Revisão clínica do plano vigente:',
      alternativas: [
        { id: 'a', texto: 'Editar por cima.' },
        { id: 'b', texto: 'Nova versão e depois ativar (a anterior vira substituída).' },
        { id: 'c', texto: 'Apagar e refazer.' },
        { id: 'd', texto: 'E-mail.' },
      ],
      correta: 'b',
      explicacao: 'O PAD é versionado: cria-se a nova versão e ativa-se, e a anterior passa ao estado substituída. Editar por cima ou apagar destrói o registro do que estava prescrito quando o cuidado foi prestado — informação clínica e jurídica que precisa sobreviver.',
      features: ['assistencial.pad'],
    }),
    questao({
      id: 'aval.ass.q3',
      enunciado: 'Substituir o PAD vigente de um contrato Vigente:',
      alternativas: [
        { id: 'a', texto: 'Nada acontece.' },
        { id: 'b', texto: 'Gera Aditivo em rascunho automaticamente — avisar o comercial para formalizar.' },
        { id: 'c', texto: 'Cancela o contrato.' },
        { id: 'd', texto: 'Trava a escala.' },
      ],
      correta: 'b',
      explicacao: 'Mudar o plano de um contrato vigente muda o escopo contratado, e o sistema já cria o Aditivo em rascunho. O rascunho não se formaliza sozinho: se ninguém avisar o comercial, o cuidado passa a ser prestado sob um escopo que o contrato ainda não reflete.',
      features: ['assistencial.pad', 'crm.contratos'],
    }),
    questao({
      id: 'aval.ass.q4',
      enunciado: 'PAD vigente permite:',
      alternativas: [
        { id: 'a', texto: 'Só imprimir.' },
        { id: 'b', texto: 'Gerar escala "a partir do PAD".' },
        { id: 'c', texto: 'Faturar direto.' },
        { id: 'd', texto: 'Nada.' },
      ],
      correta: 'b',
      explicacao: 'O plano vigente é a fonte da geração de escala por plano — é assim que a prescrição vira plantões. Ele não fatura direto: o faturamento nasce dos atendimentos apurados no ciclo de competência.',
      features: ['assistencial.pad', 'operacao.escala'],
    }),
    questao({
      id: 'aval.ass.q5',
      enunciado: 'Paciente ativo sem PAD vigente:',
      alternativas: [
        { id: 'a', texto: 'É normal.' },
        { id: 'b', texto: 'Vira pendência (aparece em Pendências e na Saúde do Sistema) e trava a geração por plano.' },
        { id: 'c', texto: 'É recomendado.' },
        { id: 'd', texto: 'É impossível.' },
      ],
      correta: 'b',
      explicacao: 'Não é impossível nem normal: é um estado inconsistente que o sistema detecta e expõe em Pendências e na Saúde do Sistema, e que impede gerar escala a partir do plano. O caminho é criar e ativar o PAD, não conviver com a pendência.',
      features: ['assistencial.pad', 'operacao.pendencias', 'admin.saude_sistema'],
    }),
    // ACAD-CONT-003 (28/08/2026): questão reescrita. A alternativa correta anterior
    // citava a aba errada ("eventos assistenciais"; a aba é `Prescrições`), atribuía
    // à tela os modelos de objetivo de atendimento — que são consumidos apenas por
    // /leads — e dava como registrável ali evolução e intercorrência, para as quais
    // o modal "Novo Evento Assistencial" não tem campo algum.
    questao({
      id: 'aval.ass.q6',
      enunciado: 'A prescrição de fisioterapia duas vezes por semana, com profissional e vigência definidos, entra em:',
      alternativas: [
        { id: 'a', texto: 'Texto no WhatsApp.' },
        { id: 'b', texto: 'Reabilitação — aba Prescrições, pelo botão Novo Evento.' },
        { id: 'c', texto: 'Observações do atendimento, na Escala.' },
        { id: 'd', texto: 'Papel.' },
      ],
      correta: 'b',
      explicacao: 'O evento assistencial da tela de Reabilitação é uma regra recorrente de prescrição — tipo, frequência, profissional, valor por sessão e vigência — e mora na aba Prescrições. A observação do atendimento serve para o fato de um plantão, não para a regra do cuidado; WhatsApp e papel não compõem o prontuário do caso. Atenção a dois enganos comuns: a aba não se chama "Eventos assistenciais", e os modelos de objetivo de atendimento não são desta tela (são do cadastro de Leads).',
      features: ['assistencial.reabilitacao'],
    }),
    // ACAD-CONT-002 (28/08/2026): questão reescrita. A alternativa correta anterior
    // ("Ocorrência no Workspace do paciente") aponta para um formulário que não
    // existe em tela alguma; o botão Nova Ocorrência é atalho de navegação e a aba
    // Timeline do paciente nunca recebe eventos.
    questao({
      id: 'aval.ass.q7',
      enunciado: 'Uma queda do paciente durante o plantão — fato pontual, relevante, não recorrente. Onde ela fica registrada hoje?',
      alternativas: [
        { id: 'a', texto: 'Ignora-se.' },
        { id: 'b', texto: 'Vira documento: Gerar Documento com o modelo "Registro de Intercorrência" (e, se o fato pertence a um plantão, também nas observações do atendimento).' },
        { id: 'c', texto: 'No formulário Nova Ocorrência do Workspace, que a publica na Timeline do paciente.' },
        { id: 'd', texto: 'Como um novo evento assistencial, na aba Prescrições.' },
      ],
      correta: 'b',
      explicacao: 'Não existe formulário de ocorrência em nenhuma tela do sistema: o botão Nova Ocorrência do Workspace apenas navega para a tela de Reabilitação, e a aba Timeline do paciente nunca recebe eventos (ressalva ACAD-CONT-002). Lançar o fato como evento assistencial também não serve — aquela aba guarda regra recorrente, não episódio. O que grava de verdade é o documento vinculado ao paciente, somado à observação do atendimento quando o fato pertence a um plantão. Ignorar deixa a coordenação sem contexto na próxima decisão.',
      features: ['operacao.workspace_paciente', 'documentos.gerar'],
    }),
    questao({
      id: 'aval.ass.q8',
      enunciado: 'A Agenda da Reabilitação:',
      alternativas: [
        { id: 'a', texto: 'Lista tudo sozinha.' },
        { id: 'b', texto: 'Exige selecionar paciente e período no filtro para listar.' },
        { id: 'c', texto: 'É o calendário da Escala.' },
        { id: 'd', texto: 'Não existe.' },
      ],
      correta: 'b',
      explicacao: 'A Agenda só lista depois que paciente e período são selecionados no filtro — abrir a tela e ver vazio não significa que não há eventos. Ela também não se confunde com o calendário da Escala, que trata de plantões, não de eventos assistenciais.',
      features: ['assistencial.reabilitacao'],
    }),
  ],
});

/* ══════════════════════════════════════════════════════════════════════════
 * AVAL-FIN — Financeiro (aprovação >= 10/11 + prática · MÓDULO CRÍTICO)
 * ════════════════════════════════════════════════════════════════════════ */
const avalFin = avaliacao({
  id: 'aval.fin',
  codigo: 'AVAL-FIN',
  titulo: 'Avaliação — Financeiro',
  notaMinima: 90,
  tentativasMax: 3,
  questoes: [
    questao({
      id: 'aval.fin.q1',
      enunciado: 'A Competência é:',
      alternativas: [
        { id: 'a', texto: 'O balde do mês da empresa.' },
        { id: 'b', texto: 'A janela de apuração do período, de um único tipo (faturamento OU pagamento).' },
        { id: 'c', texto: 'Um relatório.' },
        { id: 'd', texto: 'A fatura.' },
      ],
      correta: 'b',
      explicacao: 'Competência é a janela de apuração de um período E de um único tipo: ou faturamento (o que a empresa recebe) ou pagamento (o que a empresa paga). Tratá-la como um balde único do mês leva a misturar os dois lados e a apurar o período errado.',
      features: ['financeiro.competencias'],
    }),
    questao({
      id: 'aval.fin.q2',
      enunciado: 'Onde se CRIA a competência:',
      alternativas: [
        { id: 'a', texto: 'Na tela Competências.' },
        { id: 'b', texto: 'Em Financeiro → Configuração, aba Competências.' },
        { id: 'c', texto: 'No Dashboard.' },
        { id: 'd', texto: 'Em Recebimentos.' },
      ],
      correta: 'b',
      explicacao: 'A criação fica em Financeiro → Configuração, aba Competências. A tela Competências é onde se OPERA o ciclo (apurar, conferir, fechar, gerar) de uma competência que já existe — procurar o botão de criar lá é a confusão mais comum do módulo.',
      features: ['financeiro.configuracao', 'financeiro.competencias'],
    }),
    questao({
      id: 'aval.fin.q3',
      enunciado: 'Ordem correta do ciclo:',
      alternativas: [
        { id: 'a', texto: 'Fechar → apurar → gerar.' },
        { id: 'b', texto: 'Iniciar Apuração → Gerar Snapshot → Conferência → Fechar → Gerar Financeiro.' },
        { id: 'c', texto: 'Gerar → fechar → apurar.' },
        { id: 'd', texto: 'Tanto faz.' },
      ],
      correta: 'b',
      explicacao: 'O ciclo é sequencial e cada etapa depende da anterior: apura-se, gera-se o snapshot, CONFERE-SE, só então fecha e gera o financeiro. A Conferência antes do fechamento é o que separa erro corrigível de erro congelado — inverter a ordem não é preferência, é perder a única janela de correção barata.',
      features: ['financeiro.competencias', 'financeiro.conferencia'],
    }),
    questao({
      id: 'aval.fin.q4',
      enunciado: 'Atendimento excluído da apuração com motivo "configuração inválida" significa:',
      alternativas: [
        { id: 'a', texto: 'Bug.' },
        { id: 'b', texto: 'O sistema recusou faturar sem configuração vigente — corrigir a configuração e reapurar.' },
        { id: 'c', texto: 'Paciente inadimplente.' },
        { id: 'd', texto: 'Perda do dado.' },
      ],
      correta: 'b',
      explicacao: 'É proteção, não defeito: sem configuração de faturamento vigente o sistema se recusa a inventar um valor. O atendimento não foi perdido — corrija a configuração e reapure, e ele volta para a apuração. Nada disso tem relação com inadimplência do paciente.',
      features: ['financeiro.competencias', 'financeiro.configuracao'],
    }),
    questao({
      id: 'aval.fin.q5',
      enunciado: 'Em contrato de VALOR FIXO, antes de fechar é obrigatório (ressalva P0):',
      alternativas: [
        { id: 'a', texto: 'Nada.' },
        { id: 'b', texto: 'Comparar o total apurado com o valor contratado na Conferência — dias fora da grade distorcem a apuração.' },
        { id: 'c', texto: 'Gerar PDF.' },
        { id: 'd', texto: 'Reabrir o mês anterior.' },
      ],
      correta: 'b',
      explicacao: 'Ressalva P0: em contrato de valor fixo, atendimentos em dias fora da grade distorcem o total apurado. A comparação entre apurado e contratado na Conferência é obrigatória e é a única barreira antes do fechamento — depois de fechar, o valor está congelado e a correção exige ajuste ou reabertura auditada.',
      features: ['financeiro.conferencia', 'financeiro.competencias'],
    }),
    questao({
      id: 'aval.fin.q6',
      enunciado: 'Fechar a competência:',
      alternativas: [
        { id: 'a', texto: 'Quita as contas.' },
        { id: 'b', texto: 'Congela o valor (snapshot) e bloqueia a edição financeira dos atendimentos incluídos — a quitação é outra etapa.' },
        { id: 'c', texto: 'Apaga os atendimentos.' },
        { id: 'd', texto: 'Fecha o sistema.' },
      ],
      correta: 'b',
      explicacao: 'Fechar congela: cria o snapshot do valor e bloqueia a edição financeira dos atendimentos incluídos. Não quita nada — a quitação acontece depois, em Recebimentos e Pagamentos. Confundir as duas etapas faz o time achar que o dinheiro entrou porque o mês foi fechado.',
      features: ['financeiro.competencias'],
    }),
    questao({
      id: 'aval.fin.q7',
      enunciado: 'Gerar Financeiro produz:',
      alternativas: [
        { id: 'a', texto: 'Um boleto único.' },
        { id: 'b', texto: 'Um Recebimento por cliente (faturamento) ou um Pagamento por profissional (pagamento), com adiantamentos abatidos; é idempotente.' },
        { id: 'c', texto: 'Só relatório.' },
        { id: 'd', texto: 'Nada.' },
      ],
      correta: 'b',
      explicacao: 'A geração cria um Recebimento por cliente na competência de faturamento, ou um Pagamento por profissional na de pagamento, já abatendo adiantamentos. Por ser idempotente, executar de novo não duplica lançamentos — o que permite reexecutar com segurança em caso de dúvida.',
      features: ['financeiro.recebimentos', 'financeiro.pagamentos', 'financeiro.adiantamentos'],
    }),
    questao({
      id: 'aval.fin.q8',
      enunciado: 'Logo após gerar, é obrigatório:',
      alternativas: [
        { id: 'a', texto: 'Imprimir.' },
        { id: 'b', texto: 'Completar a data de vencimento dos recebimentos (eles nascem sem — ressalva; sem isso o alerta "vencido" dispara no mesmo dia).' },
        { id: 'c', texto: 'Fechar de novo.' },
        { id: 'd', texto: 'Excluir duplicados.' },
      ],
      correta: 'b',
      explicacao: 'Ressalva ativa: os recebimentos nascem sem data de vencimento, e a ausência faz o alerta de vencido disparar já no mesmo dia, contaminando a leitura de inadimplência. Preencher os vencimentos é parte da geração, não uma tarefa opcional para depois.',
      features: ['financeiro.recebimentos'],
    }),
    questao({
      id: 'aval.fin.q9',
      enunciado: 'Atendimento atrasado de período já fechado:',
      alternativas: [
        { id: 'a', texto: 'Reabrir sempre.' },
        { id: 'b', texto: 'Competência de AJUSTE (a reabertura é exceção auditada, com motivo).' },
        { id: 'c', texto: 'Ignorar.' },
        { id: 'd', texto: 'Editar o atendimento.' },
      ],
      correta: 'b',
      explicacao: 'O caminho normal é a competência de ajuste, que lança a diferença sem desfazer o snapshot já fechado. Reabrir é exceção, exige motivo e fica auditado; editar o atendimento está bloqueado no servidor e ignorar significa não faturar o que foi prestado.',
      features: ['financeiro.competencias'],
    }),
    questao({
      id: 'aval.fin.q10',
      enunciado: 'Configuração "por hora" sem valor_hora:',
      alternativas: [
        { id: 'a', texto: 'Dá erro.' },
        { id: 'b', texto: 'Fatura R$ 0,00 em silêncio (ressalva) — por isso o checklist da base completa.' },
        { id: 'c', texto: 'Usa valor padrão.' },
        { id: 'd', texto: 'Bloqueia o contrato.' },
      ],
      correta: 'b',
      explicacao: 'Ressalva ativa e silenciosa: sem valor_hora a apuração não falha nem usa valor padrão — ela fatura R$ 0,00 e ninguém é avisado. É exatamente por isso que o checklist de base completa existe: o defeito só é detectado na Conferência, comparando o apurado com o esperado.',
      features: ['financeiro.configuracao', 'financeiro.conferencia'],
    }),
    // ACAD-CONT-005 (28/08/2026): `financeiro.despesas` não tinha NENHUMA questão
    // em nenhuma das 9 avaliações — a única feature financeira sem cobertura de
    // avaliação. A questão abaixo mede o que a aula de despesas efetivamente ensina
    // depois da correção ACAD-CONT-008: o formulário não oferece recorrência, e o
    // controle das despesas fixas é externo. Convenção do arquivo preservada
    // (4 alternativas, correta em 'b'). Com 11 questões e corte de 90%, a tolerância
    // continua sendo de UM erro (10/11), a mesma de antes (9/10).
    questao({
      id: 'aval.fin.q11',
      enunciado: 'O aluguel da sede é uma despesa fixa mensal. Como o sistema trata isso?',
      alternativas: [
        { id: 'a', texto: 'Basta marcar "Recorrente" no lançamento: o sistema repete a despesa todo mês.' },
        { id: 'b', texto: 'Não há marcação de recorrência no formulário — é preciso lançar manualmente todo mês, conferindo contra um controle externo de despesas fixas.' },
        { id: 'c', texto: 'A recorrência é configurada em Financeiro → Configuração, na aba Competências.' },
        { id: 'd', texto: 'Despesas fixas não entram em Despesas: vão direto ao Fluxo de Caixa.' },
      ],
      correta: 'b',
      explicacao: 'O modal Nova Despesa tem seis campos — Data *, Categoria *, Descrição *, Valor (R$) *, Forma de Pagamento e Observações — e nenhum deles é de recorrência. O campo existe no banco e há um alerta de despesa recorrente preparado no servidor, mas a interface não o expõe, então não há como marcá-lo nem como produzir o alerta (ressalva ACAD-CONT-008, Matriz Mestra §7). A consequência é operacional e cara: despesa fixa não lançada é indistinguível de despesa que não existiu, e a margem do período sai melhor do que é. O contorno oficial é manter a lista das fixas fora do sistema e conferir o lançamento de cada uma no fechamento.',
      features: ['financeiro.despesas'],
    }),
  ],
});

/* ══════════════════════════════════════════════════════════════════════════
 * AVAL-DOC — Documentos (aprovação >= 6/8)
 * ════════════════════════════════════════════════════════════════════════ */
const avalDoc = avaliacao({
  id: 'aval.doc',
  codigo: 'AVAL-DOC',
  titulo: 'Avaliação — Documentos',
  notaMinima: 75,
  tentativasMax: 3,
  questoes: [
    questao({
      id: 'aval.doc.q1',
      enunciado: 'Documento oficial nasce:',
      alternativas: [
        { id: 'a', texto: 'No Word.' },
        { id: 'b', texto: 'Do wizard "Novo" sobre um modelo publicado, com dados reais de uma entidade.' },
        { id: 'c', texto: 'De e-mail.' },
        { id: 'd', texto: 'De print.' },
      ],
      correta: 'b',
      explicacao: 'O documento oficial é gerado pelo wizard Novo, combinando um modelo publicado com os dados reais da entidade — é isso que garante código único, rastreabilidade e dados que conferem com o sistema. Documento feito no Word não tem nenhuma dessas garantias.',
      features: ['documentos.gerar'],
    }),
    questao({
      id: 'aval.doc.q2',
      enunciado: 'Antes de confirmar a geração:',
      alternativas: [
        { id: 'a', texto: 'Nada.' },
        { id: 'b', texto: 'Conferir modelo e entidade — não há preview e o seletor de contrato mostra só o número (ressalva).' },
        { id: 'c', texto: 'Exportar.' },
        { id: 'd', texto: 'Fechar o navegador.' },
      ],
      correta: 'b',
      explicacao: 'Ressalva conhecida: o wizard não oferece preview antes de gerar, e o seletor de contrato exibe apenas o número, sem o nome do cliente. A conferência é manual e é a única barreira — errar aqui produz um documento oficial com dados da pessoa errada. Confira na ordem em que o wizard pede: primeiro a Origem do Documento *, depois o registro (Contrato * ou Proposta *) e, na origem Contrato, o Tipo de Documento * por último.',
      features: ['documentos.gerar'],
    }),
    questao({
      id: 'aval.doc.q3',
      enunciado: 'O documento gerado recebe:',
      alternativas: [
        { id: 'a', texto: 'Nome aleatório.' },
        { id: 'b', texto: 'Código único TIPO-AAAA-NNNNN, e entra em Gerados.' },
        { id: 'c', texto: 'Numeração manual.' },
        { id: 'd', texto: 'Nada.' },
      ],
      correta: 'b',
      explicacao: 'Todo documento gerado recebe um código único no formato TIPO-AAAA-NNNNN e fica listado em Gerados. É esse código que permite localizar o documento depois e citá-lo em ata, contrato ou dossiê — numeração manual não sobrevive a essa exigência.',
      features: ['documentos.gerados'],
    }),
    questao({
      id: 'aval.doc.q4',
      enunciado: 'Anexos servem para:',
      alternativas: [
        { id: 'a', texto: 'Modelos.' },
        { id: 'b', texto: 'Arquivos enviados vinculados a entidades (dossiês).' },
        { id: 'c', texto: 'Backups.' },
        { id: 'd', texto: 'Fotos do time.' },
      ],
      correta: 'b',
      explicacao: 'Anexos guarda arquivos recebidos de fora, vinculados à entidade a que pertencem — é como o dossiê de um paciente ou de um profissional se forma. Modelos vivem no Document Studio e backup é função de Administração; nada disso passa por Anexos.',
      features: ['documentos.anexos'],
    }),
    questao({
      id: 'aval.doc.q5',
      enunciado: 'Aposentar um modelo:',
      alternativas: [
        { id: 'a', texto: 'Excluir.' },
        { id: 'b', texto: 'Arquivar (não existe exclusão definitiva).' },
        { id: 'c', texto: 'Renomear.' },
        { id: 'd', texto: 'Despublicar apagando.' },
      ],
      correta: 'b',
      explicacao: 'Modelos se arquivam, não se excluem — não existe exclusão definitiva. A razão é prática: documentos já gerados apontam para o modelo que os originou, e apagá-lo tornaria impossível explicar de onde veio o texto de um documento oficial antigo.',
      features: ['documentos.modelos'],
    }),
    questao({
      id: 'aval.doc.q6',
      enunciado: 'Capacidade de gestão completa de modelos:',
      alternativas: [
        { id: 'a', texto: 'Todos os perfis.' },
        { id: 'b', texto: 'admin, coordenacao e rh (financeiro e comercial consultam e veem versões; enfermagem pré-visualiza).' },
        { id: 'c', texto: 'Só admin.' },
        { id: 'd', texto: 'Ninguém.' },
      ],
      correta: 'b',
      explicacao: 'A gestão completa de modelos é de admin, coordenacao e rh. Financeiro e comercial têm consulta e acesso a versões; enfermagem pré-visualiza. Saber a divisão evita tanto pedir acesso desnecessário quanto prometer a alguém uma edição que o perfil dela não permite.',
      features: ['documentos.modelos', 'admin.usuarios'],
    }),
    questao({
      id: 'aval.doc.q7',
      enunciado: 'Exportações:',
      alternativas: [
        { id: 'a', texto: 'PDF é nativo.' },
        { id: 'b', texto: 'DOCX é nativo; o PDF é rasterizado (fidelidade menor — ressalva).' },
        { id: 'c', texto: 'Só impressão.' },
        { id: 'd', texto: 'Só HTML.' },
      ],
      correta: 'b',
      explicacao: 'A exportação nativa é DOCX. O PDF é rasterizado, com fidelidade menor — ressalva conhecida. Quando o documento precisa de qualidade de impressão ou texto selecionável, o caminho é exportar em DOCX e converter fora, não aceitar o PDF rasterizado como equivalente.',
      features: ['documentos.gerados', 'documentos.modelos'],
    }),
    questao({
      id: 'aval.doc.q8',
      enunciado: 'Dois editores no mesmo modelo ao mesmo tempo:',
      alternativas: [
        { id: 'a', texto: 'Mesclam.' },
        { id: 'b', texto: 'Podem se sobrescrever silenciosamente — combinar quem edita (ressalva).' },
        { id: 'c', texto: 'Bloqueia o segundo.' },
        { id: 'd', texto: 'Versiona sozinho.' },
      ],
      correta: 'b',
      explicacao: 'Ressalva ativa: não há trava de edição concorrente nem mesclagem. Quem salva por último sobrescreve o outro sem qualquer aviso, e o trabalho perdido não é recuperável. A proteção é de processo — combinar previamente quem edita o modelo.',
      features: ['documentos.modelos'],
    }),
  ],
});

/* ══════════════════════════════════════════════════════════════════════════
 * AVAL-RH — RH (aprovação >= 6/8)
 * ════════════════════════════════════════════════════════════════════════ */
const avalRh = avaliacao({
  id: 'aval.rh',
  codigo: 'AVAL-RH',
  titulo: 'Avaliação — RH',
  notaMinima: 75,
  tentativasMax: 3,
  questoes: [
    questao({
      id: 'aval.rh.q1',
      enunciado: 'Antes de cadastrar profissional:',
      alternativas: [
        { id: 'a', texto: 'Nada.' },
        { id: 'b', texto: 'Ctrl+K contra duplicidade.' },
        { id: 'c', texto: 'Pedir ao TI.' },
        { id: 'd', texto: 'Planilha.' },
      ],
      correta: 'b',
      explicacao: 'A busca global (Ctrl+K) antes do cadastro é o que evita o cadastro duplicado. Duplicata de profissional divide o histórico de plantões entre dois registros e faz o pagamento sair partido — e desfazê-la depois é muito mais caro do que a busca de dez segundos.',
      features: ['shell.busca_global', 'operacao.profissionais'],
    }),
    questao({
      id: 'aval.rh.q2',
      enunciado: 'Profissão e classificação servem para:',
      alternativas: [
        { id: 'a', texto: 'Estética.' },
        { id: 'b', texto: 'Orientar a alocação na escala (diurna, noturna, folguista, plantonista).' },
        { id: 'c', texto: 'Folha de ponto.' },
        { id: 'd', texto: 'Nada.' },
      ],
      correta: 'b',
      explicacao: 'Profissão e classificação são o que a coordenação usa para alocar corretamente na escala — diurna, noturna, folguista, plantonista. Preenchê-las errado ou deixá-las em branco produz alocação inadequada e cobertura oferecida a quem não faz aquele tipo de turno.',
      features: ['operacao.profissionais', 'operacao.escala'],
    }),
    questao({
      id: 'aval.rh.q3',
      enunciado: 'Sem configuração de pagamento, o profissional:',
      alternativas: [
        { id: 'a', texto: 'Recebe valor padrão.' },
        { id: 'b', texto: 'Não tem pagamento calculado no período (e aparece na Saúde do Sistema).' },
        { id: 'c', texto: 'Recebe em dobro.' },
        { id: 'd', texto: 'É excluído.' },
      ],
      correta: 'b',
      explicacao: 'Sem configuração de pagamento não há valor a calcular: o profissional simplesmente fica de fora da apuração de pagamento do período, e a inconsistência é exposta na Saúde do Sistema. O sistema não inventa valor padrão — quem não conferir a Saúde do Sistema descobre a falta no dia do pagamento.',
      features: ['operacao.profissionais', 'financeiro.pagamentos', 'admin.saude_sistema'],
    }),
    questao({
      id: 'aval.rh.q4',
      enunciado: 'Desligamento:',
      alternativas: [
        { id: 'a', texto: 'Excluir o cadastro.' },
        { id: 'b', texto: 'Inativar (histórico preservado) e avisar a coordenação para revisar a escala futura.' },
        { id: 'c', texto: 'Trocar a senha.' },
        { id: 'd', texto: 'Nada.' },
      ],
      correta: 'b',
      explicacao: 'Inativar preserva todo o histórico de plantões e pagamentos, que continua sendo necessário para auditoria e para o próprio ex-colaborador. O aviso à coordenação é a segunda metade da tarefa: a inativação não limpa a escala futura já gerada.',
      features: ['operacao.profissionais'],
    }),
    questao({
      id: 'aval.rh.q5',
      enunciado: 'Profissional inativo na escala:',
      alternativas: [
        { id: 'a', texto: 'É impossível.' },
        { id: 'b', texto: 'O sistema hoje aceita — a trava é o processo (ressalva).' },
        { id: 'c', texto: 'Vira alerta sempre.' },
        { id: 'd', texto: 'Paga em dobro.' },
      ],
      correta: 'b',
      explicacao: 'Ressalva ativa: o sistema hoje não impede alocar um profissional inativo, e não gera alerta garantido para isso. A única barreira é a checagem humana antes de salvar o plantão e o aviso do RH à coordenação no desligamento.',
      features: ['operacao.escala', 'operacao.profissionais'],
    }),
    questao({
      id: 'aval.rh.q6',
      enunciado: 'Documentos do profissional (RG, certificados):',
      alternativas: [
        { id: 'a', texto: 'Pasta pessoal.' },
        { id: 'b', texto: 'Anexos, com Tipo de Vínculo = Profissionais, o Tipo de Documento correto e a Data de Validade preenchida quando houver vencimento.' },
        { id: 'c', texto: 'E-mail.' },
        { id: 'd', texto: 'Impressos na gaveta.' },
      ],
      correta: 'b',
      explicacao: 'Os documentos recebidos do profissional vão para Anexos, com Tipo de Vínculo = Profissionais e o Tipo de Documento correto — é o campo que o material antigo chamava de "categoria". Preencha também a Data de Validade quando o documento vencer: ela existe no formulário, mas é registro e não vigilância — não gera alerta nem bloqueio, então conferir os vencimentos continua sendo rotina do RH. Pasta pessoal, e-mail e papel na gaveta deixam o documento fora do sistema e fora do controle de acesso.',
      features: ['documentos.anexos'],
    }),
    questao({
      id: 'aval.rh.q7',
      enunciado: 'Termos e declarações de RH:',
      alternativas: [
        { id: 'a', texto: 'Word avulso.' },
        { id: 'b', texto: 'Wizard Documentos → Novo, a partir de modelo publicado (fica em Gerados, com código).' },
        { id: 'c', texto: 'Modelo do Google.' },
        { id: 'd', texto: 'Não há.' },
      ],
      correta: 'b',
      explicacao: 'Termos e declarações são documentos oficiais: saem do wizard Novo sobre um modelo publicado e ficam em Gerados com código único. Documento avulso em Word ou Google não tem código, não fica no dossiê e não pode ser auditado depois.',
      features: ['documentos.gerar', 'documentos.gerados'],
    }),
    questao({
      id: 'aval.rh.q8',
      enunciado: 'Assinatura digital nos documentos:',
      alternativas: [
        { id: 'a', texto: 'Tem validade jurídica plena.' },
        { id: 'b', texto: 'É bloco visual — a assinatura real segue o processo externo e o comprovante vai para Anexos (ressalva).' },
        { id: 'c', texto: 'Usa ICP-Brasil.' },
        { id: 'd', texto: 'É obrigatória sempre.' },
      ],
      correta: 'b',
      explicacao: 'Ressalva importante: o bloco de assinatura do documento é apenas visual — não é assinatura eletrônica com validade jurídica e não usa ICP-Brasil. A assinatura real acontece no processo externo, e o comprovante assinado precisa voltar para Anexos, senão o dossiê fica sem prova.',
      features: ['documentos.modelos', 'documentos.anexos'],
    }),
  ],
});

/* ══════════════════════════════════════════════════════════════════════════
 * AVAL-GES — Gestão (aprovação >= 6/8)
 * ════════════════════════════════════════════════════════════════════════ */
const avalGes = avaliacao({
  id: 'aval.ges',
  codigo: 'AVAL-GES',
  titulo: 'Avaliação — Gestão',
  notaMinima: 75,
  tentativasMax: 3,
  questoes: [
    questao({
      id: 'aval.ges.q1',
      enunciado: 'As 3 visões do Dashboard:',
      alternativas: [
        { id: 'a', texto: 'Dia, semana e mês.' },
        { id: 'b', texto: 'Executivo, Operacional e Minha Empresa Hoje.' },
        { id: 'c', texto: 'Kanban, lista e mapa.' },
        { id: 'd', texto: 'Só uma.' },
      ],
      correta: 'b',
      explicacao: 'O Dashboard tem três visões com propósitos distintos: Executivo, Operacional e Minha Empresa Hoje. Saber em qual você está evita ler um número de curto prazo como se fosse consolidado do período.',
      features: ['gestao.dashboard'],
    }),
    questao({
      id: 'aval.ges.q2',
      enunciado: 'O número de previsão de caixa sai de:',
      alternativas: [
        { id: 'a', texto: 'Widgets "previstos" do topo.' },
        { id: 'b', texto: 'Fluxo de Caixa (e telas financeiras).' },
        { id: 'c', texto: 'Sino.' },
        { id: 'd', texto: 'Histórico do navegador.' },
      ],
      correta: 'b',
      explicacao: 'A previsão de caixa se lê no Fluxo de Caixa e nas telas financeiras. Os widgets "previstos" do topo não entregam previsão — mostram o realizado de lançamentos criados no dia, ressalva conhecida do Smart Header. Decidir com base no widget é decidir com o número errado.',
      features: ['financeiro.fluxo_caixa', 'shell.smart_header'],
    }),
    questao({
      id: 'aval.ges.q3',
      enunciado: '"Competências em Apuração" no Dashboard indica:',
      alternativas: [
        { id: 'a', texto: 'Erro.' },
        { id: 'b', texto: 'Que o ciclo financeiro do período está em andamento.' },
        { id: 'c', texto: 'Inadimplência.' },
        { id: 'd', texto: 'Férias.' },
      ],
      correta: 'b',
      explicacao: 'É informação de estado, não de problema: o ciclo daquele período está aberto e ainda em apuração. Vale como sinal de que os números do período ainda podem mudar — nada a ver com erro ou com inadimplência.',
      features: ['gestao.dashboard', 'financeiro.competencias'],
    }),
    // ACAD-CONT-018 (28/08/2026): o gabarito trazia os nomes errados dos três
    // relatórios. Rótulos conferidos no Select `Tipo de Relatório`.
    questao({
      id: 'aval.ges.q4',
      enunciado: 'Os tipos oferecidos pelo Select "Tipo de Relatório" são:',
      alternativas: [
        { id: 'a', texto: '10 tipos.' },
        { id: 'b', texto: 'Três: Resumo Mensal (Executivo), Operacional por Paciente e Extrato por Profissional — todos com preview antes de exportar.' },
        { id: 'c', texto: 'Só Excel.' },
        { id: 'd', texto: 'Nenhum.' },
      ],
      correta: 'b',
      explicacao: 'São exatamente três, e os nomes importam porque cada um é um recorte diferente: Resumo Mensal (Executivo) mostra a empresa no mês, Operacional por Paciente exige o campo Selecionar Paciente e Extrato por Profissional exige Selecionar Profissional. Todos exibem preview na própria tela antes da exportação. Pedir "o relatório por paciente" sem nomear o tipo, ou prometer relatórios que não existem, gera expectativa que a ferramenta não cumpre.',
      features: ['gestao.relatorios'],
    }),
    questao({
      id: 'aval.ges.q5',
      enunciado: 'O Top 5 do Histórico conta plantões por:',
      alternativas: [
        { id: 'a', texto: 'Registros.' },
        { id: 'b', texto: 'Cuidadora + Data + Turno.' },
        { id: 'c', texto: 'Pacientes atendidos.' },
        { id: 'd', texto: 'Horas de app.' },
      ],
      correta: 'b',
      explicacao: 'O Top 5 aplica a mesma regra de ouro do sistema: um plantão é cuidadora + data + turno. Por isso uma cuidadora que atendeu três pacientes no mesmo turno aparece com um plantão, e não com três — o ranking mede plantões, não atendimentos.',
      features: ['gestao.historico', 'operacao.escala'],
    }),
    questao({
      id: 'aval.ges.q6',
      enunciado: '"Ativos + inativos diferente do total" no Histórico é:',
      alternativas: [
        { id: 'a', texto: 'Bug seu.' },
        { id: 'b', texto: 'Ressalva conhecida (estados extras não exibidos) — usar os números individuais.' },
        { id: 'c', texto: 'Vírus.' },
        { id: 'd', texto: 'Cache.' },
      ],
      correta: 'b',
      explicacao: 'Ressalva documentada: existem estados além de ativo e inativo que o Histórico não exibe, então a soma dos dois não fecha com o total. Não é erro de operação nem cache — use os números individuais e não tente reconciliar a soma.',
      features: ['gestao.historico'],
    }),
    questao({
      id: 'aval.ges.q7',
      enunciado: 'Clique num cartão do Dashboard:',
      alternativas: [
        { id: 'a', texto: 'Nada acontece.' },
        { id: 'b', texto: 'Navega ao módulo de origem (drill-down).' },
        { id: 'c', texto: 'Exporta.' },
        { id: 'd', texto: 'Fecha a sessão.' },
      ],
      correta: 'b',
      explicacao: 'Os cartões são navegáveis: levam ao módulo que originou o número. É o caminho mais curto para sair do indicador e chegar ao registro-fonte — a rastreabilidade que a certificação cobra.',
      features: ['gestao.dashboard'],
    }),
    questao({
      id: 'aval.ges.q8',
      enunciado: 'Confiabilidade dos números centrais (contratos, a receber e a pagar, margem):',
      alternativas: [
        { id: 'a', texto: 'São estimativas.' },
        { id: 'b', texto: 'Foram validados contra o banco em certificação (21/08).' },
        { id: 'c', texto: 'São manuais.' },
        { id: 'd', texto: 'São aleatórios.' },
      ],
      correta: 'b',
      explicacao: 'Os números centrais do Dashboard foram conferidos contra o banco na certificação de 21/08 — podem ser usados para decidir. O que exige cautela são os pontos com ressalva conhecida (widgets "previstos" do topo e a soma de estados no Histórico), não o núcleo do painel.',
      features: ['gestao.dashboard'],
    }),
  ],
});

/* ══════════════════════════════════════════════════════════════════════════
 * AVAL-ADM — Administração (aprovação >= 8/10)
 * ════════════════════════════════════════════════════════════════════════ */
const avalAdm = avaliacao({
  id: 'aval.adm',
  codigo: 'AVAL-ADM',
  titulo: 'Avaliação — Administração',
  notaMinima: 80,
  tentativasMax: 3,
  questoes: [
    questao({
      id: 'aval.adm.q1',
      enunciado: 'Regra para conceder perfis:',
      alternativas: [
        { id: 'a', texto: 'Admin para agilizar.' },
        { id: 'b', texto: 'Menor privilégio — o perfil da função.' },
        { id: 'c', texto: 'Todos iguais.' },
        { id: 'd', texto: 'Rodízio.' },
      ],
      correta: 'b',
      explicacao: 'Cada pessoa recebe o perfil da sua função, e nada além. Conceder admin "para agilizar" dá acesso a dado de saúde, financeiro e configuração a quem não precisa deles, e transforma qualquer engano em incidente de governança.',
      features: ['admin.usuarios'],
    }),
    questao({
      id: 'aval.adm.q2',
      enunciado: 'Desligamento de colaborador:',
      alternativas: [
        { id: 'a', texto: 'Excluir usuário.' },
        { id: 'b', texto: 'Desativar (a autoria histórica é preservada).' },
        { id: 'c', texto: 'Trocar o nome.' },
        { id: 'd', texto: 'Nada.' },
      ],
      correta: 'b',
      explicacao: 'Desativar corta o acesso e preserva a autoria de tudo o que a pessoa registrou. Excluir ou renomear o usuário quebraria essa autoria: registros passariam a apontar para ninguém, ou para o nome errado — e, como a exclusão de usuário também não gera registro de auditoria, não sobraria nem sinal de que a conta existiu.',
      features: ['admin.usuarios'],
    }),
    questao({
      id: 'aval.adm.q3',
      enunciado: 'Elevação do próprio papel a admin:',
      alternativas: [
        { id: 'a', texto: 'É possível.' },
        { id: 'b', texto: 'É bloqueada no servidor — troca de papel é ato do administrador.' },
        { id: 'c', texto: 'É automática por tempo.' },
        { id: 'd', texto: 'Sai via suporte.' },
      ],
      correta: 'b',
      explicacao: 'O servidor recusa a autoelevação de papel: mudar o papel de alguém é sempre ato de um administrador sobre outro usuário. É essa separação que impede que uma conta comprometida se transforme sozinha em administradora. Atenção ao que o sistema NÃO faz: a alteração de perfil não fica registrada na aba Auditoria (ACAD-CONT-009) — o registro de quem promoveu quem depende do controle externo.',
      features: ['admin.usuarios'],
    }),
    questao({
      id: 'aval.adm.q4',
      enunciado: 'Tema Global versus Personalizar:',
      alternativas: [
        { id: 'a', texto: 'São iguais.' },
        { id: 'b', texto: 'Global = identidade da empresa (vale para todos); Personalizar = conforto individual.' },
        { id: 'c', texto: 'Ambos são individuais.' },
        { id: 'd', texto: 'Ambos são globais.' },
      ],
      correta: 'b',
      explicacao: 'O Tema Global define a identidade visual da empresa e atinge todos os usuários; Personalizar afeta só quem alterou. Confundir os dois faz um ajuste de conforto pessoal virar mudança visual para a empresa inteira.',
      features: ['admin.configuracoes'],
    }),
    questao({
      id: 'aval.adm.q5',
      enunciado: 'Mudar o catálogo do Motor de Escalas:',
      alternativas: [
        { id: 'a', texto: 'Não tem impacto.' },
        { id: 'b', texto: 'Muda a geração de escala da empresa toda — comunicar e treinar antes.' },
        { id: 'c', texto: 'Afeta só novos pacientes.' },
        { id: 'd', texto: 'Exige reinstalação.' },
      ],
      correta: 'b',
      explicacao: 'O catálogo do Motor de Escalas é configuração global: alterá-lo muda como a escala passa a ser gerada para toda a empresa, não apenas para pacientes novos. Por isso a mudança exige comunicação e treinamento prévios da coordenação.',
      features: ['admin.configuracoes', 'operacao.escala'],
    }),
    questao({
      id: 'aval.adm.q6',
      enunciado: 'Variante 24x48:',
      alternativas: [
        { id: 'a', texto: 'Usar à vontade.' },
        { id: 'b', texto: 'Não usar — está no catálogo, mas o gerador não a implementa (ressalva).' },
        { id: 'c', texto: 'É a padrão.' },
        { id: 'd', texto: 'Só noturno.' },
      ],
      correta: 'b',
      explicacao: 'Ressalva ativa: a variante 24x48 aparece no catálogo, mas o gerador não a implementa. Configurá-la não produz a escala esperada — a orientação é não usar até que a implementação exista, e não presumir que o catálogo é prova de suporte.',
      features: ['admin.configuracoes', 'operacao.escala'],
    }),
    questao({
      id: 'aval.adm.q7',
      enunciado: 'Backup:',
      alternativas: [
        { id: 'a', texto: 'Quando lembrar.' },
        { id: 'b', texto: 'Rotina, e sempre antes de operações de risco; a restauração só com plano e janela (procedimento certificado).' },
        { id: 'c', texto: 'Mensal só.' },
        { id: 'd', texto: 'Desnecessário.' },
      ],
      correta: 'b',
      explicacao: 'Backup é rotina, e é obrigatório antes de qualquer operação de risco. A restauração é o oposto: nunca improvisada — exige plano e janela definidos, porque restaurar significa descartar o que foi registrado depois do ponto restaurado.',
      features: ['admin.backup_auditoria'],
    }),
    // ACAD-CONT-009 (28/08/2026): a alternativa correta prometia "a trilha das ações
    // administrativas". `logAudit` só é chamado por ConfiguracoesPage.jsx, para
    // alterações de configuração — criar/editar/excluir usuário não gera registro.
    questao({
      id: 'aval.adm.q8',
      enunciado: 'Depois de uma promoção indevida de perfil, você abre a aba Auditoria para descobrir quem concedeu o acesso. O que encontra?',
      alternativas: [
        { id: 'a', texto: 'A linha da promoção, com usuário, data e perfil anterior.' },
        { id: 'b', texto: 'Nada: a Auditoria registra apenas alterações de CONFIGURAÇÃO — a gestão de usuários não deixa rastro, e a origem "Usuário" do filtro nunca é escrita.' },
        { id: 'c', texto: 'Logs de servidor com o IP de quem promoveu.' },
        { id: 'd', texto: 'A senha anterior do usuário promovido.' },
      ],
      correta: 'b',
      explicacao: 'O painel "Log de alterações" cobre o que passa por Configurações: dados da empresa, tema global, preferências por perfil, reset e importação — sempre com valor anterior e valor novo. Criar, editar ou excluir usuário não é registrado: o serviço de usuários nunca chama o registrador de auditoria, e a origem "Usuário", embora exista no filtro, volta sempre vazia (ressalva ACAD-CONT-009, Matriz Mestra §7). A Auditoria também não é log de infraestrutura e nunca exibe senhas. Consequência prática: a concessão e a revogação de acesso precisam ser registradas fora do sistema — chamado, e-mail formal ou planilha —, com data, autorizador e motivo.',
      features: ['admin.backup_auditoria', 'admin.usuarios'],
    }),
    questao({
      id: 'aval.adm.q9',
      enunciado: 'A Saúde do Sistema:',
      alternativas: [
        { id: 'a', texto: 'Monitora o servidor.' },
        { id: 'b', texto: 'Audita a integridade de DADOS (17 checks); não é monitor de infraestrutura e subconta acima de 500 (ressalvas).' },
        { id: 'c', texto: 'Mede a internet.' },
        { id: 'd', texto: 'Atualiza o sistema.' },
      ],
      correta: 'b',
      explicacao: 'A Saúde do Sistema roda 17 verificações de integridade de dados — paciente sem PAD, profissional sem configuração de pagamento e afins. Duas ressalvas: ela não substitui monitoramento de infraestrutura, e subconta ocorrências acima de 500, então um número no limite deve ser lido como "pelo menos isso".',
      features: ['admin.saude_sistema'],
    }),
    questao({
      id: 'aval.adm.q10',
      enunciado: 'Divergências de leitura por perfil (telas vazias para enfermagem, por exemplo):',
      alternativas: [
        { id: 'a', texto: 'São inventadas.' },
        { id: 'b', texto: 'São conhecidas e documentadas — orientar o usuário e não prometer o contrário.' },
        { id: 'c', texto: 'São impossíveis.' },
        { id: 'd', texto: 'Corrigem-se sozinhas.' },
      ],
      correta: 'b',
      explicacao: 'Essas divergências estão documentadas na auditoria. O papel do administrador é orientar o usuário sobre o comportamento real e o contorno disponível — negar o problema ou prometer correção que não está acordada destrói a confiança no suporte interno.',
      features: ['admin.usuarios', 'shell.navegacao'],
    }),
  ],
});

/* ══════════════════════════════════════════════════════════════════════════
 * Exportação
 * ════════════════════════════════════════════════════════════════════════ */
export const AVALIACOES = Object.freeze([
  avalOnb, avalCom, avalOps, avalAss, avalFin, avalDoc, avalRh, avalGes, avalAdm,
]);

/** Índice por ID — usado pelo runner de avaliação a partir do `avaliacaoId` do curso. */
export const AVALIACOES_POR_ID = Object.freeze(
  Object.fromEntries(AVALIACOES.map(a => [a.id, a])),
);

export default AVALIACOES;

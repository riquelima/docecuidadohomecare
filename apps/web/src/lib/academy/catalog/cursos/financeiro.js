/**
 * financeiro.js — Trilha Financeiro (TRAIN-FIN), perfis financeiro/admin/coordenacao.
 * ============================================================================
 * ACADEMIA-001. Conteúdo derivado do material auditado
 * (`docs/treinamento/trilhas/financeiro/TRAIN-FIN.md`, v1.0.0 · 21/08/2026) e da
 * Jornada Financeira fim a fim (`docs/treinamento/jornadas/financeira-fim-a-fim.md`),
 * que por sua vez saíram da auditoria TRAIN-AUD-001/002 e da certificação GL-002 —
 * nenhuma funcionalidade aqui é presumida. Rótulos de botão, nomes de aba e nomes
 * de tela são os da UI real.
 *
 * Um curso por módulo auditado (TRAIN-FIN-01..05). Este é o módulo mais crítico do
 * sistema: as ressalvas ativas NÃO são suavizadas. Cada uma vira bloco ALERTA com a
 * consequência real e o contorno oficial:
 *   · GL002-FIN-001 (P0) — contrato de valor fixo com atendimentos fora da grade
 *     apura divergente (comprovado até +210%). Mitigação oficial: Conferência
 *     obrigatória antes de fechar.
 *   · GL002-FIN-002 — base por_hora sem valor_hora fatura R$ 0,00 em silêncio.
 *   · GL002-FIN-003 — recebimento gerado sai sem vencimento e sem vínculo de contrato.
 *   · TRAINING_BUG-02 — competência aceita período invertido, apura vazio e não avisa.
 *   · TRAINING_BUG-03 — seletor da Conferência exibe "[object Object]" no rótulo.
 *
 * Granularidade da Competência conforme verificada no sistema real em 21/08/2026:
 * período + tipo (faturamento|pagamento) + centro de custo opcional. A evolução
 * para competência por contrato/profissional é desenho alvo ainda NÃO vigente e,
 * por isso, não é ensinada aqui.
 *
 * Convenção de IDs (estáveis, nunca renomeados):
 *   curso.<area>.<slug>   ·   mod.<area>.<slug>   ·   aula.<area>.<slug>
 */

import { curso, modulo, aula, NIVEL, TIPO_BLOCO as T } from '../schema.js';

const PERFIS_FIN = ['financeiro', 'admin', 'coordenacao'];

// ─────────────────────────────────────────────────────────────────────────────
// TRAIN-FIN-01 — Configuração financeira
// ─────────────────────────────────────────────────────────────────────────────
const cursoConfiguracao = curso({
  id: 'curso.fin.configuracao',
  codigo: 'TRAIN-FIN-01',
  titulo: 'Configuração financeira',
  objetivo: 'Garantir que cada contrato e cada profissional tenham uma regra de cálculo vigente e completa antes de qualquer apuração.',
  perfis: PERFIS_FIN,
  nivel: NIVEL.INTERMEDIARIO,
  ordem: 1,
  avaliacaoId: 'aval.fin',
  exerciciosObrigatorios: ['ex.fin.01'],
  modulos: [
    modulo({
      id: 'mod.fin.regra_calculo',
      titulo: 'A regra de cálculo',
      descricao: 'Onde nasce todo valor que o financeiro vai apurar, cobrar e pagar.',
      aulas: [
        aula({
          id: 'aula.fin.config_visao',
          titulo: 'A tela de Configuração e suas três abas',
          objetivo: 'Reconhecer as abas da Configuração financeira e entender que ela define a regra de cálculo, não os valores lançados.',
          duracaoMin: 6,
          nivel: NIVEL.INTERMEDIARIO,
          features: ['financeiro.configuracao'],
          videoCodigo: 'VIDEO-FIN-001',
          screenshots: ['SCR-FIN-001_financeiro_config.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'A tela fica em Financeiro → Configuração (acesso admin) e tem três abas: Contratos & Faturamento, Competências e Centros de Custo.' },
            { tipo: T.TEXTO, texto: 'A configuração é a regra de cálculo do sistema: define como calcular, e não quanto foi lançado. O faturamento é configurado por contrato; o pagamento, por profissional.' },
            { tipo: T.TABELA, colunas: ['Aba', 'O que se faz nela'], linhas: [
              ['Contratos & Faturamento', 'Regra de faturamento de cada contrato: base de cálculo, ciclo, emissão/vencimento, regime e vigência'],
              ['Competências', 'Criação das competências do período (tipo, rótulo, início e fim)'],
              ['Centros de Custo', 'Centros de custo usados para recortar a competência, quando a empresa os utiliza'],
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-FIN-001_financeiro_config.png', legenda: 'Configuração financeira real, com as abas Contratos & Faturamento, Competências e Centros de Custo.' },
            { tipo: T.TABELA, colunas: ['Campo da regra de faturamento', 'Opções registradas no material auditado'], linhas: [
              ['Base de cálculo', 'valor fixo, por plantão, por hora, por diária, por pacote'],
              ['Ciclo', 'mensal, quinzenal, semanal, por plantão, personalizado, anual'],
              ['Emissão e vencimento', 'gatilho de data e dia de vencimento'],
              ['Vigência', 'período em que a regra vale — é o que permite reajuste sem reescrever o passado'],
            ] },
            { tipo: T.CITACAO, texto: 'A Competência nunca recalcula a regra: ela consome o resultado da configuração vigente. Regra errada aqui vira valor errado lá na frente.' },
          ],
        }),
        aula({
          id: 'aula.fin.checklist_config',
          titulo: 'GUIA-FIN-001: o checklist obrigatório da configuração',
          objetivo: 'Executar o checklist de conferência da configuração de um contrato recém-ativado e impedir o faturamento de R$ 0,00 silencioso.',
          duracaoMin: 8,
          nivel: NIVEL.INTERMEDIARIO,
          features: ['financeiro.configuracao', 'crm.ativacao'],
          videoCodigo: 'VIDEO-FIN-001',
          screenshots: ['SCR-FIN-001_financeiro_config.png'],
          exercicioId: 'ex.fin.01',
          conteudo: [
            { tipo: T.TEXTO, texto: 'A Ativação do contrato já cria a configuração de faturamento. O papel do financeiro não é criar do zero: é conferir e completar. É por isso que este checklist existe.' },
            { tipo: T.PASSOS, itens: [
              'Abra a configuração do contrato recém-ativado na aba Contratos & Faturamento.',
              'Confira a base de cálculo escolhida com TODOS os campos daquela base preenchidos.',
              'Confira o ciclo compatível com o contrato, o dia de emissão/vencimento e a vigência.',
              'Confira se o indicador ativo está ligado.',
              'Profissional novo? Crie ou confira a configuração de pagamento dele.',
            ] },
            { tipo: T.ALERTA, texto: 'GL002-FIN-002 (ressalva ativa): base de cálculo por hora salva sem o valor da hora fatura R$ 0,00 em silêncio — sem erro, sem aviso, sem bloqueio. O cliente recebe uma cobrança zerada e ninguém percebe até a conferência. Contorno oficial: nunca salve uma configuração sem percorrer campo a campo a base escolhida.' },
            { tipo: T.DICA, texto: 'A Saúde do Sistema acusa contrato ativo sem configuração e profissional ativo sem configuração de pagamento (check validado em 21/08/2026). Use-a como rede de segurança, nunca como substituta do checklist.' },
            { tipo: T.NAO_FAZER, texto: 'Não salve uma configuração com campo faltando "para completar depois": a apuração não espera e o R$ 0,00 sai silencioso. Não deixe profissional ativo sem configuração de pagamento — a geração do pagamento simplesmente não vai contemplá-lo.' },
          ],
        }),
        aula({
          id: 'aula.fin.config_pagamento_vigencia',
          titulo: 'Configuração de pagamento e mudança de regra no meio do período',
          objetivo: 'Manter a regra de pagamento por profissional e conduzir reajustes e aditivos sem misturar duas fórmulas na mesma janela.',
          duracaoMin: 6,
          nivel: NIVEL.INTERMEDIARIO,
          features: ['financeiro.configuracao', 'financeiro.competencias'],
          exercicioId: 'ex.fin.01',
          conteudo: [
            { tipo: T.TEXTO, texto: 'A configuração de pagamento é por profissional: valor por plantão ou por hora conforme o vínculo, com vigência própria. Ela é a origem do valor que a competência de pagamento vai apurar.' },
            { tipo: T.TEXTO, texto: 'Quando a regra muda no meio do período (reajuste ou aditivo), o sistema fecha a competência corrente na data de vigência e abre uma nova sob a nova regra. Nunca existem duas fórmulas dentro da mesma janela de apuração.' },
            { tipo: T.PASSOS, itens: [
              'Registre a mudança pela vigência da configuração, não editando o valor por cima.',
              'Confira as DUAS competências resultantes: a que fechou antecipadamente e a que abriu sob a nova regra.',
              'Só depois disso siga para a apuração do período.',
            ] },
            { tipo: T.CITACAO, texto: 'Vigência é o que separa o passado do futuro no financeiro. Alterar valor sem vigência reescreve o que já foi apurado.' },
            { tipo: T.NAO_FAZER, texto: 'Não altere a configuração no meio do período sem entender o efeito: a mudança parte a competência em duas e, se você conferir apenas uma, metade do período fica sem revisão.' },
          ],
        }),
      ],
    }),
  ],
});

// ─────────────────────────────────────────────────────────────────────────────
// TRAIN-FIN-02 — Competências: o coração do financeiro
// ─────────────────────────────────────────────────────────────────────────────
const cursoCompetencias = curso({
  id: 'curso.fin.competencias',
  codigo: 'TRAIN-FIN-02',
  titulo: 'Competências: o coração do financeiro',
  objetivo: 'Executar o ciclo completo da competência — criar, Iniciar Apuração, Gerar Snapshot, conferir, Fechar Competência e Gerar Financeiro — com as conferências que protegem a empresa.',
  perfis: PERFIS_FIN,
  nivel: NIVEL.AVANCADO,
  ordem: 2,
  avaliacaoId: 'aval.fin',
  exerciciosObrigatorios: ['ex.fin.02'],
  modulos: [
    modulo({
      id: 'mod.fin.criar_competencia',
      titulo: 'Criar as competências do período',
      descricao: 'O que uma competência é de fato no sistema hoje e como criar o par correto.',
      aulas: [
        aula({
          id: 'aula.fin.competencia_conceito',
          titulo: 'O que é uma competência e qual é o ciclo dela',
          objetivo: 'Descrever a granularidade real da competência e nomear as cinco ações do ciclo pelos rótulos reais dos botões.',
          duracaoMin: 7,
          nivel: NIVEL.AVANCADO,
          features: ['financeiro.competencias'],
          videoCodigo: 'VIDEO-FIN-002',
          screenshots: ['SCR-FIN-002_competencias.png'],
          conteudo: [
            { tipo: T.CITACAO, texto: 'Competência é a janela de apuração de um período, sempre de um único tipo — faturamento (receita) ou pagamento (repasse às profissionais) —, opcionalmente recortada por centro de custo.' },
            { tipo: T.TEXTO, texto: 'Esta é a granularidade verificada no sistema real em 21/08/2026: período + tipo + centro de custo opcional. A competência NÃO é por contrato nem por profissional — a separação por contrato/profissional é desenho alvo de arquitetura, ainda não vigente. Trabalhe com o que existe.' },
            { tipo: T.TEXTO, texto: 'A competência é criada em Financeiro → Configuração, aba Competências, e é operada em Financeiro → Competências: é lá que ela é apurada, fechada e gera o financeiro.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-FIN-002_competencias.png', legenda: 'Tela Competências: uma linha por competência, com o status e a ação principal do momento.' },
            { tipo: T.TABELA, colunas: ['Ação (rótulo real do botão)', 'O que ela faz'], linhas: [
              ['Criar', 'Abre a janela do período — a competência nasce aberta e recalcula em tempo real'],
              ['Iniciar Apuração', 'Consolida os atendimentos elegíveis do período e registra as exclusões com motivo'],
              ['Gerar Snapshot', 'Congela a fotografia do apurado (v1, v2… após correções)'],
              ['Fechar Competência', 'Torna o valor imutável e bloqueia os atendimentos incluídos no servidor'],
              ['Gerar Financeiro', 'Cria os lançamentos a partir do snapshot mais recente — operação idempotente'],
            ] },
            { tipo: T.TEXTO, texto: 'Estados: aberta → em apuração → fechada. A reabertura é excepcional e volta para em apuração, nunca para aberta. Cada ação pede Confirmar, exibindo um aviso do efeito — leia o aviso, ele descreve exatamente o que vai acontecer.' },
            { tipo: T.CITACAO, texto: 'Fechar a competência trava o VALOR APURADO, não o recebimento. A quitação corre por fora, no Recebimento ou Pagamento gerado.' },
          ],
        }),
        aula({
          id: 'aula.fin.criar_competencia',
          titulo: 'GUIA-FIN-002: criar o par de competências do período',
          objetivo: 'Criar as competências de faturamento e de pagamento do período conferindo o intervalo antes de confirmar.',
          duracaoMin: 7,
          nivel: NIVEL.AVANCADO,
          features: ['financeiro.competencias', 'financeiro.configuracao'],
          videoCodigo: 'VIDEO-FIN-002',
          screenshots: ['SCR-FIN-010_criar_competencia_faturamento.png', 'SCR-FIN-010_criar_competencia_pagamento.png'],
          exercicioId: 'ex.fin.02',
          conteudo: [
            { tipo: T.PASSOS, itens: [
              'Abra Financeiro → Configuração, aba Competências.',
              'Escolha o Tipo: Faturamento OU Pagamento (uma competência tem um único tipo).',
              'Informe o rótulo do período, por exemplo "Agosto/2026 — Faturamento".',
              'Selecione Início e Fim pelo calendário e confira o intervalo exibido.',
              'Clique em Adicionar.',
              'Repita para o outro tipo: todo período precisa das DUAS competências, faturamento e pagamento.',
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-FIN-010_criar_competencia_faturamento.png', legenda: 'Criação da competência de faturamento: tipo, rótulo e período.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-FIN-010_criar_competencia_pagamento.png', legenda: 'A competência de pagamento do mesmo período — o par que fecha o ciclo.' },
            { tipo: T.ALERTA, texto: 'TRAINING_BUG-02 (defeito ativo): a competência aceita período invertido, com fim anterior ao início. No calendário, os dias esmaecidos pertencem ao mês vizinho — selecionar "31" de julho por engano ao montar agosto cria um intervalo invertido que o sistema aceita sem validar. O resultado é uma competência que apura vazio, fecha vazia e no Gerar Financeiro não produz nada, tudo sem uma única mensagem de erro. Contorno oficial: depois de escolher as datas, LEIA o intervalo exibido na tela antes de clicar em Adicionar.' },
            { tipo: T.TEXTO, texto: 'A competência nasce aberta e passa a aparecer em Financeiro → Competências, recalculando em tempo real enquanto novos atendimentos entram no período.' },
            { tipo: T.NAO_FAZER, texto: 'Não crie apenas a competência de faturamento e esqueça a de pagamento do mesmo período — as profissionais ficam sem lançamento. Não crie duas competências sobrepostas do mesmo tipo e período: o mesmo atendimento passa a ser disputado por duas janelas.' },
          ],
        }),
      ],
    }),
    modulo({
      id: 'mod.fin.apuracao',
      titulo: 'Apuração',
      descricao: 'Como o motor soma o período e o que ele exclui — com a ressalva P0 do sistema.',
      aulas: [
        aula({
          id: 'aula.fin.iniciar_apuracao',
          titulo: 'Iniciar Apuração e ler as exclusões',
          objetivo: 'Disparar a apuração da competência e interpretar corretamente os atendimentos excluídos e seus motivos.',
          duracaoMin: 8,
          nivel: NIVEL.AVANCADO,
          features: ['financeiro.competencias', 'operacao.escala'],
          videoCodigo: 'VIDEO-FIN-002',
          screenshots: ['SCR-FIN-003_competencia_apuracao.png'],
          exercicioId: 'ex.fin.02',
          conteudo: [
            { tipo: T.PASSOS, itens: [
              'Em Financeiro → Competências, localize a linha da competência.',
              'Clique em Iniciar Apuração e depois em Confirmar.',
              'Acompanhe o valor apurado na própria tela.',
            ] },
            { tipo: T.TEXTO, texto: 'O motor soma os atendimentos elegíveis do período, usando o valor de cada dia resolvido pela regra vigente (configuração mais modalidade e grade do paciente). Quem não tem contrato ativo ou configuração vigente é excluído com motivo registrado.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-FIN-003_competencia_apuracao.png', legenda: 'Competência logo após Iniciar Apuração, com o valor consolidado do período.' },
            { tipo: T.TABELA, colunas: ['Motivo da exclusão', 'O que fazer'], linhas: [
              ['contrato_inativo', 'Verificar com o comercial se o contrato deveria estar ativo no período'],
              ['configuracao_invalida', 'Voltar ao checklist GUIA-FIN-001 e completar a regra antes de reapurar'],
            ] },
            { tipo: T.TEXTO, texto: 'As exclusões aparecem na Conferência e no snapshot. Exclusão não é ruído: cada linha excluída é receita que não será cobrada ou repasse que não será pago.' },
            { tipo: T.CITACAO, texto: '1 plantão = Cuidadora + Data + Turno. Toda a apuração parte do plantão real — nunca da contagem de registros de pacientes.' },
            { tipo: T.ALERTA, texto: 'GL002-FIN-001 (P0, ressalva aberta): em contrato de valor fixo (mensal ou quinzenal), se existirem atendimentos fora da grade contratada — dias além do que a modalidade prevê — a apuração diverge do valor contratado, para mais ou para menos. Caso comprovado na certificação: contrato fixo de R$ 7.500/mês, modalidade fins de semana, atendido em 31 dias, apurou R$ 23.250 (+210%). O motor não avisa. Contorno oficial: atendimentos sempre criados pelos caminhos oficiais; qualquer dia extra fora da grade tratado com a gestão ANTES da apuração; e conferência obrigatória do total contra o valor contratado antes de fechar.' },
            { tipo: T.NAO_FAZER, texto: 'Não trate o valor apurado de um contrato de valor fixo como verdade automática. Enquanto GL002-FIN-001 estiver aberto, o número na tela é uma proposta de valor que só vira verdade depois da Conferência.' },
          ],
        }),
      ],
    }),
    modulo({
      id: 'mod.fin.conferencia',
      titulo: 'Conferência: o passo que protege a empresa',
      descricao: 'A mitigação oficial do achado P0. Nenhuma competência é fechada sem passar por aqui.',
      aulas: [
        aula({
          id: 'aula.fin.snapshot',
          titulo: 'Gerar Snapshot: congelar a fotografia do apurado',
          objetivo: 'Gerar o snapshot da competência e entender por que ele pode ter mais de uma versão.',
          duracaoMin: 5,
          nivel: NIVEL.AVANCADO,
          features: ['financeiro.competencias'],
          videoCodigo: 'VIDEO-FIN-003',
          screenshots: ['SCR-FIN-012_snapshot_gerado.png'],
          exercicioId: 'ex.fin.02',
          conteudo: [
            { tipo: T.PASSOS, itens: [
              'Na linha da competência apurada, clique em Gerar Snapshot.',
              'Confirme: o sistema congela a fotografia atual como v1.',
              'Se houver correção depois da conferência, reapure e gere um novo snapshot (v2, v3…).',
            ] },
            { tipo: T.TEXTO, texto: 'O snapshot é a fotografia congelada do que foi apurado: composição, exclusões e total. É ele — e não a tela ao vivo — que o fechamento e a geração financeira vão consumir.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-FIN-012_snapshot_gerado.png', legenda: 'Competência com o snapshot v1 gerado, pronta para a conferência.' },
            { tipo: T.DICA, texto: 'Gerar um novo snapshot não é sinal de erro do operador: é o mecanismo previsto para reconferir depois de corrigir a causa de uma divergência. O caro é fechar sem conferir, não gerar v2.' },
            { tipo: T.ALERTA, texto: 'Os gates de estado impedem fechar uma competência sem snapshot e devolvem erros identificados (por exemplo CF_SVC005). Se o sistema recusou o fechamento, ele está protegendo o período — não insista por outro caminho, verifique qual etapa do ciclo ficou pendente.' },
          ],
        }),
        aula({
          id: 'aula.fin.conferencia',
          titulo: 'GUIA-FIN-003: conferir antes de fechar',
          objetivo: 'Revisar a composição da competência na tela de Conferência e decidir com critério objetivo se ela pode ser fechada.',
          duracaoMin: 10,
          nivel: NIVEL.AVANCADO,
          features: ['financeiro.conferencia', 'financeiro.competencias'],
          videoCodigo: 'VIDEO-FIN-003',
          screenshots: ['SCR-FIN-004_conferencia.png'],
          exercicioId: 'ex.fin.02',
          conteudo: [
            { tipo: T.TEXTO, texto: 'A tela fica em Financeiro → Conferência e é somente leitura: ela não altera nada, apenas mostra do que o valor apurado é feito. É a mitigação oficial do achado P0 do sistema.' },
            { tipo: T.PASSOS, itens: [
              'Abra Financeiro → Conferência e selecione a competência.',
              'Revise a composição: pacientes, profissionais e quantidade de plantões.',
              'Compare a receita total com o valor contratado — este é o passo que não pode ser pulado.',
              'Leia os alertas e as inconsistências apontados na tela.',
              'Liste as exclusões e confira o motivo de cada uma.',
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-FIN-004_conferencia.png', legenda: 'Conferência da competência: pacientes, profissionais, receita, alertas e inconsistências.' },
            { tipo: T.TABELA, colunas: ['Critério de aprovação', 'Reprova se'], linhas: [
              ['Total compatível com o contrato e a regra', 'O total diverge do valor contratado sem explicação'],
              ['Nenhum atendimento estranho ao período', 'Aparecem dias fora da grade contratada'],
              ['Nenhum valor zerado', 'Há linhas em R$ 0,00 (sinal de configuração incompleta — GL002-FIN-002)'],
            ] },
            { tipo: T.ALERTA, texto: 'GL002-FIN-001 (P0, ressalva aberta): esta é a etapa em que a divergência do contrato de valor fixo é capturada. Enquanto o defeito não for corrigido, NUNCA feche uma competência de contrato fixo sem comparar o total apurado com o valor contratado. Dias extras fora da grade exigem decisão da gestão ANTES do fechamento — depois de fechar, o valor está congelado e a correção passa a exigir reabertura auditada.' },
            { tipo: T.ALERTA, texto: 'TRAINING_BUG-03 (defeito ativo): o seletor de competência desta tela exibe "[object Object]" no lugar do rótulo — o texto do seletor não identifica a competência. Contorno oficial: selecione a opção pela posição na lista e confirme o tipo e o intervalo de datas exibidos no painel de conferência antes de analisar qualquer número. Nunca conclua a conferência sem ter certeza de qual competência está aberta na tela.' },
            { tipo: T.PASSOS, itens: [
              'Divergiu? Não feche.',
              'Corrija a causa: atendimento indevido, configuração incompleta ou dia fora da grade.',
              'Reapure a competência e gere um novo snapshot.',
              'Confira de novo. Só então avance para o fechamento.',
            ] },
            { tipo: T.NAO_FAZER, texto: 'Não feche uma competência sem passar pela Conferência — é a mitigação oficial do P0 e, no exercício EX-FIN-02, é motivo de reprova automática. Não confira "por amostragem" um contrato de valor fixo: a distorção comprovada chegou a +210%.' },
          ],
        }),
      ],
    }),
    modulo({
      id: 'mod.fin.fechar_gerar',
      titulo: 'Fechar e gerar o financeiro',
      descricao: 'A trava do valor apurado e a criação dos lançamentos — com o que precisa ser completado logo depois.',
      aulas: [
        aula({
          id: 'aula.fin.fechar',
          titulo: 'GUIA-FIN-004: Fechar Competência',
          objetivo: 'Fechar a competência conferida e entender exatamente o que o fechamento trava.',
          duracaoMin: 6,
          nivel: NIVEL.AVANCADO,
          features: ['financeiro.competencias'],
          videoCodigo: 'VIDEO-FIN-004',
          screenshots: ['SCR-FIN-013_competencia_fechada.png'],
          exercicioId: 'ex.fin.02',
          conteudo: [
            { tipo: T.PASSOS, itens: [
              'Com a conferência aprovada, clique em Fechar Competência.',
              'Leia o aviso da confirmação: o fechamento usa o Snapshot mais recente e só reabre via Reabertura.',
              'Confirme.',
            ] },
            { tipo: T.TEXTO, texto: 'O fechamento congela o valor apurado e bloqueia no servidor os campos financeiros dos atendimentos incluídos — nem por API direta eles mudam. Essa trava não é um obstáculo: é a prova de que o número cobrado e o número pago vieram do mesmo fato.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-FIN-013_competencia_fechada.png', legenda: 'Competência fechada, com o financeiro gerado a partir do snapshot.' },
            { tipo: T.CITACAO, texto: 'Competência fechada com recebimento ainda pendente por semanas é normal. Fechar trava o valor apurado, não a quitação.' },
            { tipo: T.NAO_FAZER, texto: 'Não tente editar o valor de um atendimento de competência fechada para "acertar" a cobrança — o servidor bloqueia, e contornar esse bloqueio destrói a rastreabilidade que protege você.' },
          ],
        }),
        aula({
          id: 'aula.fin.gerar_financeiro',
          titulo: 'Gerar Financeiro e completar os vencimentos',
          objetivo: 'Gerar os lançamentos da competência fechada e completar imediatamente o vencimento dos recebimentos criados.',
          duracaoMin: 8,
          nivel: NIVEL.AVANCADO,
          features: ['financeiro.competencias', 'financeiro.recebimentos', 'financeiro.pagamentos'],
          videoCodigo: 'VIDEO-FIN-004',
          screenshots: ['SCR-FIN-013_competencia_fechada.png'],
          exercicioId: 'ex.fin.02',
          conteudo: [
            { tipo: T.PASSOS, itens: [
              'Na competência fechada, clique em Gerar Financeiro.',
              'Leia o aviso da confirmação: a geração parte do Snapshot mais recente e é idempotente, não duplica se já gerado.',
              'Confirme e verifique os lançamentos criados.',
              'Abra imediatamente cada recebimento gerado e complete a data de vencimento.',
            ] },
            { tipo: T.TABELA, colunas: ['Tipo da competência', 'O que a geração produz'], linhas: [
              ['Faturamento', 'Um Recebimento por cliente do período'],
              ['Pagamento', 'Um Pagamento por profissional, já com os adiantamentos do período abatidos'],
            ] },
            { tipo: T.TEXTO, texto: 'A operação é idempotente e certificada: rodar Gerar Financeiro de novo na mesma competência não cria lançamentos duplicados. A soma dos recebimentos do período reconcilia com o snapshot congelado.' },
            { tipo: T.ALERTA, texto: 'GL002-FIN-003 (ressalva ativa): o recebimento gerado sai sem data de vencimento e sem vínculo de contrato. Sem vencimento preenchido, o alerta de "vencido" dispara no mesmo dia da geração e o sinal de inadimplência da empresa vira ruído. Contorno oficial: imediatamente após gerar, abra cada recebimento, complete o vencimento e confira os dados. Não deixe para o dia seguinte.' },
            { tipo: T.NAO_FAZER, texto: 'Não encerre o fechamento do mês sem completar o vencimento de cada recebimento gerado. Não crie recebimentos manuais "para adiantar" o que a geração produziria — o vínculo com o snapshot é o que garante a reconciliação.' },
          ],
        }),
        aula({
          id: 'aula.fin.excecoes',
          titulo: 'Reabertura, competência de ajuste e casos excepcionais',
          objetivo: 'Escolher o caminho oficial de correção quando um problema aparece depois do fechamento.',
          duracaoMin: 7,
          nivel: NIVEL.AVANCADO,
          features: ['financeiro.competencias', 'crm.contratos'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'Depois de fechar, corrigir continua sendo possível — mas apenas pelos caminhos que preservam o histórico. A escolha entre eles não é do operador sozinho: reabertura é decisão de gestão.' },
            { tipo: T.TABELA, colunas: ['Situação', 'Caminho oficial'], linhas: [
              ['Valor divergente detectado depois de fechar', 'Reabertura excepcional auditada com motivo obrigatório, corrigir, reapurar e refechar'],
              ['Atendimento atrasado lançado após o fechamento', 'Competência de ajuste vinculada, refletida no ciclo seguinte — não reabra por rotina'],
              ['Reajuste ou aditivo no meio do período', 'A competência corrente fecha na vigência e outra abre sob a nova regra — conferir as duas'],
              ['Troca de cuidadora no período', 'Nada muda no faturamento; no pagamento, a substituta recebe pelos turnos que cobriu'],
              ['Contrato encerrado no meio do período', 'A competência fecha pro-rata na data; atendimento lançado após o encerramento não cobra automático'],
              ['Lançamento manual duplicado', 'Tratar por estorno ou ajuste — nunca editando o histórico'],
            ] },
            { tipo: T.TEXTO, texto: 'A Reabertura volta a competência para em apuração (nunca para aberta), exige motivo e fica auditada. Cancelar e Excluir só existem enquanto a competência não tem vínculos — o próprio diálogo do sistema explica quando não é possível.' },
            { tipo: T.NAO_FAZER, texto: 'Não reabra competência por rotina: reabertura é exceção auditada, e usá-la todo mês esvazia o significado do fechamento. Não apague e recrie lançamentos para "consertar" um valor.' },
          ],
        }),
      ],
    }),
  ],
});

// ─────────────────────────────────────────────────────────────────────────────
// TRAIN-FIN-03 — Recebimentos e Pagamentos
// ─────────────────────────────────────────────────────────────────────────────
const cursoRecebimentosPagamentos = curso({
  id: 'curso.fin.recebimentos_pagamentos',
  codigo: 'TRAIN-FIN-03',
  titulo: 'Recebimentos e Pagamentos',
  objetivo: 'Registrar baixas de clientes e pagamentos de profissionais com rastro, respeitando o valor congelado pela competência.',
  perfis: PERFIS_FIN,
  nivel: NIVEL.INTERMEDIARIO,
  ordem: 3,
  avaliacaoId: 'aval.fin',
  exerciciosObrigatorios: ['ex.fin.03'],
  modulos: [
    modulo({
      id: 'mod.fin.quitacao',
      titulo: 'Quitação',
      descricao: 'A cobrança e o repasse acontecem nos lançamentos gerados, por fora do status da competência.',
      aulas: [
        aula({
          id: 'aula.fin.recebimentos',
          titulo: 'GUIA-FIN-005: baixar recebimentos',
          objetivo: 'Registrar recebimentos totais e parciais e acompanhar a evolução do status até recebido.',
          duracaoMin: 7,
          nivel: NIVEL.INTERMEDIARIO,
          features: ['financeiro.recebimentos'],
          videoCodigo: 'VIDEO-FIN-005',
          screenshots: ['SCR-FIN-005_recebimentos.png'],
          exercicioId: 'ex.fin.03',
          conteudo: [
            { tipo: T.TEXTO, texto: 'Em Financeiro → Recebimentos ficam os lançamentos gerados pela competência de faturamento: um por cliente do período.' },
            { tipo: T.PASSOS, itens: [
              'Localize o lançamento pelo mês e pelo cliente.',
              'Registre o recebimento, total ou parcial, com data e forma de pagamento.',
              'Acompanhe o status evoluir de pendente para parcial e depois para recebido.',
              'Gere o recibo pela Central de Documentos.',
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-FIN-005_recebimentos.png', legenda: 'Recebimentos com os lançamentos gerados pela competência de faturamento.' },
            { tipo: T.CITACAO, texto: 'A quitação é independente do status da competência: competência fechada com recebimento pendente por semanas é situação normal.' },
            { tipo: T.ALERTA, texto: 'Os recebimentos vencidos aparecem na Central de Alertas apenas se a data de vencimento estiver preenchida. Como a geração cria o recebimento sem vencimento (GL002-FIN-003), a fila de inadimplência só é confiável se o passo de completar o vencimento tiver sido cumprido logo após o Gerar Financeiro.' },
            { tipo: T.NAO_FAZER, texto: 'Não registre a baixa sem conferir o valor efetivamente recebido: baixa total lançada sobre um pagamento parcial apaga a diferença que a empresa ainda tem a receber.' },
          ],
        }),
        aula({
          id: 'aula.fin.pagamentos',
          titulo: 'GUIA-FIN-006: pagar profissionais',
          objetivo: 'Conferir o valor gerado por profissional e registrar o pagamento pelo workflow oficial.',
          duracaoMin: 7,
          nivel: NIVEL.INTERMEDIARIO,
          features: ['financeiro.pagamentos', 'financeiro.adiantamentos'],
          videoCodigo: 'VIDEO-FIN-005',
          screenshots: ['SCR-FIN-006_pagamentos.png'],
          exercicioId: 'ex.fin.03',
          conteudo: [
            { tipo: T.TEXTO, texto: 'Em Financeiro → Pagamentos ficam os lançamentos gerados pela competência de pagamento: um por profissional, com origem no snapshot congelado.' },
            { tipo: T.PASSOS, itens: [
              'Confira o valor gerado por profissional: turnos multiplicados pelos valores da regra, com os adiantamentos já abatidos.',
              'Confirme que o valor bate com o snapshot da competência de pagamento.',
              'Registre o pagamento pelo workflow oficial, com data e forma.',
              'O status evolui até pago.',
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-FIN-006_pagamentos.png', legenda: 'Pagamentos por profissional, com os valores originados do snapshot da competência.' },
            { tipo: T.TEXTO, texto: 'Se houve troca de cuidadora durante o período, nada muda no faturamento (a receita é do cliente e do contrato). No pagamento, a geração cria um lançamento por profissional e a substituta recebe pelos turnos que efetivamente cobriu.' },
            { tipo: T.NAO_FAZER, texto: 'Não pague "por fora" um valor divergente sem antes tratar a competência por ajuste ou reabertura. O histórico congelado é a sua proteção: um pagamento que não bate com nenhum snapshot é um pagamento que ninguém consegue justificar depois.' },
          ],
        }),
      ],
    }),
  ],
});

// ─────────────────────────────────────────────────────────────────────────────
// TRAIN-FIN-04 — Adiantamentos e Despesas
// ─────────────────────────────────────────────────────────────────────────────
const cursoAdiantamentosDespesas = curso({
  id: 'curso.fin.adiantamentos_despesas',
  codigo: 'TRAIN-FIN-04',
  titulo: 'Adiantamentos e Despesas',
  objetivo: 'Lançar adiantamentos com efeito correto no pagamento do período e manter as despesas que compõem o caixa e a margem.',
  perfis: PERFIS_FIN,
  nivel: NIVEL.INTERMEDIARIO,
  ordem: 4,
  avaliacaoId: 'aval.fin',
  exerciciosObrigatorios: ['ex.fin.04'],
  modulos: [
    modulo({
      id: 'mod.fin.adiantamentos_despesas',
      titulo: 'Adiantamentos e despesas',
      descricao: 'Dois lançamentos simples com efeito direto no pagamento e no fluxo de caixa.',
      aulas: [
        aula({
          id: 'aula.fin.adiantamentos',
          titulo: 'GUIA-FIN-007: adiantamentos',
          objetivo: 'Lançar um adiantamento e comprovar o abatimento dele na geração do pagamento do período.',
          duracaoMin: 6,
          nivel: NIVEL.INTERMEDIARIO,
          features: ['financeiro.adiantamentos', 'financeiro.pagamentos'],
          videoCodigo: 'VIDEO-FIN-005',
          screenshots: ['SCR-FIN-007_adiantamentos.png'],
          exercicioId: 'ex.fin.04',
          conteudo: [
            { tipo: T.TEXTO, texto: 'O adiantamento é um valor entregue à profissional antes do acerto do período. Ele é lançado em Financeiro → Adiantamentos e gera alerta próprio.' },
            { tipo: T.PASSOS, itens: [
              'Abra Financeiro → Adiantamentos.',
              'Lance o adiantamento da profissional com valor e data.',
              'No fechamento do período, confira o abatimento na tela de Pagamentos antes de pagar.',
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-FIN-007_adiantamentos.png', legenda: 'Tela de Adiantamentos: valores lançados por profissional.' },
            { tipo: T.TEXTO, texto: 'O abatimento é automático: a geração do pagamento da competência já desconta os adiantamentos do período. Sua tarefa não é calcular o desconto, é conferir se ele aconteceu.' },
            { tipo: T.NAO_FAZER, texto: 'Não pague uma profissional sem verificar se havia adiantamento no período: um adiantamento esquecido vira pagamento em duplicidade, e recuperar valor pago é sempre mais difícil do que conferir antes.' },
          ],
        }),
        // ACAD-CONT-008 (28/08/2026): aula corrigida. O PASSO 3 mandava "marcar a
        // recorrência" — `DespesaFormModal.jsx` NÃO expõe o campo `recorrente`,
        // embora ele exista na collection desde a migration 010 e o hook
        // `alerta-despesa-recorrente.pb.js` dependa dele. Não há como marcar nem
        // como gerar o alerta pela UI. Ver TRAIN-AUD-002 §7.
        aula({
          id: 'aula.fin.despesas',
          titulo: 'GUIA-FIN-008: lançar despesas (e o que fazer com as que se repetem)',
          objetivo: 'Lançar despesas com a categoria certa, entender o efeito no caixa e na margem, e controlar as despesas fixas por fora — porque o sistema não oferece recorrência na tela.',
          duracaoMin: 6,
          nivel: NIVEL.BASICO,
          features: ['financeiro.despesas', 'financeiro.fluxo_caixa'],
          videoCodigo: 'VIDEO-FIN-006',
          screenshots: ['SCR-FIN-008_despesas.png'],
          exercicioId: 'ex.fin.04',
          conteudo: [
            { tipo: T.TEXTO, texto: 'Despesas são as obrigações da empresa. Em Financeiro → Despesas — a tela abre com o título "Despesas Operacionais" — elas são lançadas por categoria e compõem o Fluxo de Caixa e a margem operacional.' },
            { tipo: T.PASSOS, itens: [
              'Abra Financeiro → Despesas e clique em Nova Despesa.',
              'Preencha os quatro campos obrigatórios: Data *, Categoria * (a lista vem agrupada por natureza de custo), Descrição * e Valor (R$) *.',
              'Complete Forma de Pagamento e Observações quando ajudarem a identificar o lançamento depois.',
              'Clique em Salvar.',
              'Confirme o lançamento na lista, usando o filtro Competência do mês certo — a lista abre filtrada pelo mês corrente.',
            ] },
            { tipo: T.TABELA, colunas: ['Campo do modal Nova Despesa', 'Obrigatório?', 'Para que serve'], linhas: [
              ['Data', 'Sim', 'Define em que competência a despesa entra'],
              ['Categoria', 'Sim', 'É o que permite ler o caixa por natureza de custo'],
              ['Descrição', 'Sim', 'Identifica o lançamento sem abrir o registro'],
              ['Valor (R$)', 'Sim', 'Compõe as saídas do Fluxo de Caixa e a margem'],
              ['Forma de Pagamento', 'Não', 'Texto livre (Pix, Boleto…) — apoio à conciliação'],
              ['Observações', 'Não', 'Contexto adicional'],
            ] },
            { tipo: T.ALERTA, texto: 'Ressalva conhecida ACAD-CONT-008: não existe marcação de recorrência na tela. O modal Nova Despesa tem seis campos e nenhum deles é "recorrente" — o campo existe no banco e há um alerta de despesa recorrente preparado no servidor, mas nada na interface consegue ligá-lo. Consequência real: despesa fixa não se repete sozinha, não gera lembrete e não gera alerta; se ninguém lançar o aluguel do mês, ele simplesmente não aparece no caixa e a margem do período sai melhor do que é. Contorno oficial: manter a lista das despesas fixas fora do sistema (planilha ou checklist do fechamento) e lançar uma a uma, todo mês, conferindo contra essa lista.' },
            { tipo: T.DICA, texto: 'Categoria bem escolhida é o que torna a leitura do caixa útil: sem ela, o Fluxo de Caixa mostra uma saída grande e ninguém sabe do que ela é feita. Como não há recorrência, a categoria é também o que permite comparar o mesmo custo entre meses.' },
            { tipo: T.DICA, texto: 'Padronize a Descrição das despesas que se repetem ("Aluguel — 09/2026", "Aluguel — 10/2026"). Sem o campo de recorrência, é a descrição padronizada que permite achar o lançamento do mês anterior e conferir se o deste mês saiu.' },
            { tipo: T.NAO_FAZER, texto: 'Não conte com o sistema para lembrar da despesa fixa. Sem campo de recorrência, ausência de lançamento é indistinguível de despesa que não existiu — e a diferença só aparece no fechamento, quando a margem do período já foi lida errado por alguém.' },
            { tipo: T.NAO_FAZER, texto: 'Não lance a despesa fixa do ano inteiro adiantada para "não esquecer". A Data define a competência: doze lançamentos futuros distorcem o caixa de todos os meses seguintes e não podem ser desfeitos em bloco.' },
          ],
        }),
      ],
    }),
  ],
});

// ─────────────────────────────────────────────────────────────────────────────
// TRAIN-FIN-05 — Fluxo de Caixa
// ─────────────────────────────────────────────────────────────────────────────
const cursoFluxoCaixa = curso({
  id: 'curso.fin.fluxo_caixa',
  codigo: 'TRAIN-FIN-05',
  titulo: 'Fluxo de Caixa e leitura do período',
  objetivo: 'Ler entradas e saídas na fonte correta e reconhecer as telas de apoio com ressalva conhecida.',
  perfis: PERFIS_FIN,
  nivel: NIVEL.BASICO,
  ordem: 5,
  avaliacaoId: 'aval.fin',
  exerciciosObrigatorios: ['ex.fin.04'],
  modulos: [
    modulo({
      id: 'mod.fin.caixa',
      titulo: 'Ler o caixa',
      descricao: 'Onde está o número confiável de entradas e saídas — e onde ele não está.',
      aulas: [
        aula({
          id: 'aula.fin.fluxo_caixa',
          titulo: 'Fluxo de Caixa: a fonte da leitura de caixa',
          objetivo: 'Interpretar entradas e saídas do período no Fluxo de Caixa e não usar os widgets do topo como previsão.',
          duracaoMin: 6,
          nivel: NIVEL.BASICO,
          features: ['financeiro.fluxo_caixa'],
          videoCodigo: 'VIDEO-FIN-006',
          screenshots: ['SCR-FIN-009_fluxo_caixa.png'],
          exercicioId: 'ex.fin.04',
          conteudo: [
            // ACAD-CONT-015 (28/08/2026): o PASSO 1 mandava "selecionar o período".
            // Não há seletor: a tela é fixa nos últimos 6 meses (FluxoCaixaPage.jsx,
            // subtítulo "…dos últimos 6 meses"). Conferido em tela — a página não tem
            // nenhum controle de filtro. Ver TRAIN-AUD-002 §4.
            { tipo: T.TEXTO, texto: 'Financeiro → Fluxo de Caixa consolida entradas e saídas. Ele é alimentado pelo modelo de competências: o histórico vem de períodos fechados e é confiável; o mês corrente ainda está em andamento e muda.' },
            { tipo: T.TEXTO, texto: 'A janela é fixa: a tela mostra sempre os últimos 6 meses, e não há seletor de período — nem de data, nem de mês, nem de intervalo. Os quatro KPIs do topo se chamam Entradas (mês atual), Saídas (mês atual), Saldo (mês atual) e A Receber / A Pagar (geral): os três primeiros são do mês corrente, o quarto é acumulado geral, e nenhum deles acompanha o gráfico dos 6 meses.' },
            { tipo: T.PASSOS, itens: [
              'Abra Financeiro → Fluxo de Caixa. A tela já vem com a janela dos últimos 6 meses — não há o que selecionar.',
              'Leia primeiro os KPIs do topo, sabendo o recorte de cada um: os três primeiros são do mês atual; A Receber / A Pagar é geral, não do mês.',
              'Desça para o gráfico e a tabela mensal — é ali que está a série dos 6 meses.',
              'Ao comparar meses, lembre-se de que o corrente ainda não está fechado e vai mudar.',
              'Precisa de outro recorte (um mês específico, um paciente, um profissional)? Não é aqui: use Gerencial → Histórico ou Gerencial → Relatórios.',
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-FIN-009_fluxo_caixa.png', legenda: 'Fluxo de Caixa: KPIs do mês atual no topo e a série fixa dos últimos 6 meses abaixo — sem seletor de período.' },
            { tipo: T.NAO_FAZER, texto: 'Não procure o filtro de período desta tela nem peça que "liberem" a seleção de datas: ela não existe. E não leia os KPIs do topo como se fossem do período do gráfico — três deles são do mês atual e um é acumulado geral; misturar os recortes numa reunião produz um número que não corresponde a nada.' },
            { tipo: T.ALERTA, texto: 'GL002-SH-001 (ressalva ativa): os widgets "Recebimentos/Pagamentos previstos" do topo da tela mostram, no comportamento atual, o realizado dos lançamentos criados hoje — não uma previsão. Contorno oficial: para leitura e previsão de caixa use o Fluxo de Caixa e a tela de Recebimentos, nunca o ticker do header.' },
            { tipo: T.NAO_FAZER, texto: 'Não leve para uma reunião de gestão um número de caixa lido nos widgets "previstos" do header: você estará apresentando o que foi criado hoje como se fosse a previsão do mês.' },
          ],
        }),
        aula({
          id: 'aula.fin.visoes_complementares',
          titulo: 'Histórico e Dashboard: visões complementares',
          objetivo: 'Usar Histórico e Dashboard como apoio à leitura financeira, conhecendo a ressalva da soma do Histórico.',
          duracaoMin: 5,
          nivel: NIVEL.BASICO,
          features: ['gestao.historico', 'gestao.dashboard'],
          videoCodigo: 'VIDEO-FIN-006',
          conteudo: [
            { tipo: T.TEXTO, texto: 'Gerencial → Histórico mostra entradas e saídas por mês, por paciente e por profissional, além do Top 5 por plantões. O Dashboard mostra a margem operacional do período, as competências em apuração e os contratos ativos.' },
            { tipo: T.TABELA, colunas: ['Pergunta', 'Tela certa'], linhas: [
              ['Quanto entrou e saiu no período?', 'Financeiro → Fluxo de Caixa'],
              ['Como foi mês a mês, por paciente ou profissional?', 'Gerencial → Histórico'],
              ['Qual a margem operacional do período?', 'Gerencial → Dashboard'],
              ['O que ainda está pendente de cobrança?', 'Financeiro → Recebimentos'],
            ] },
            { tipo: T.ALERTA, texto: 'GL002-UX-002 (ressalva ativa): no Histórico, a soma de "ativos + inativos" pode não bater com o total exibido, porque existem estados adicionais que a tela não apresenta. Contorno oficial: use o total exibido como referência e não reconstrua o número somando as parciais.' },
            { tipo: T.DICA, texto: 'O Dashboard é leitura gerencial, não fonte de conferência: para justificar um valor cobrado ou pago, a fonte é sempre o snapshot da competência.' },
          ],
        }),
        aula({
          id: 'aula.fin.nao_fazer_consolidado',
          titulo: 'Os sete erros que custam caro no financeiro',
          objetivo: 'Revisar, em uma única lista, os erros que o material auditado marca como críticos na trilha financeira.',
          duracaoMin: 6,
          nivel: NIVEL.AVANCADO,
          features: ['financeiro.competencias', 'financeiro.configuracao', 'financeiro.recebimentos'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'Esta é a lista consolidada do material auditado. Cada item corresponde a um comportamento real do sistema, não a uma preferência de estilo.' },
            { tipo: T.NAO_FAZER, texto: 'Não feche competência sem passar pela Conferência — é a mitigação oficial do achado P0 (GL002-FIN-001).' },
            { tipo: T.NAO_FAZER, texto: 'Não deixe base de cálculo com campo faltando: por hora sem valor da hora fatura R$ 0,00 em silêncio (GL002-FIN-002).' },
            { tipo: T.NAO_FAZER, texto: 'Não esqueça de completar o vencimento dos recebimentos gerados (GL002-FIN-003).' },
            { tipo: T.NAO_FAZER, texto: 'Não reabra competência por rotina: reabertura é exceção auditada; atendimento atrasado vai para competência de ajuste.' },
            { tipo: T.NAO_FAZER, texto: 'Não edite atendimento de competência fechada para acertar valor: está bloqueado no servidor, e o caminho oficial existe.' },
            { tipo: T.NAO_FAZER, texto: 'Não confie nos widgets "previstos" do header para previsão de caixa (GL002-SH-001).' },
            { tipo: T.NAO_FAZER, texto: 'Não crie competência com período invertido ou sobreposto: o sistema não valida a ordem das datas hoje e apura vazio sem avisar (TRAINING_BUG-02).' },
            { tipo: T.CITACAO, texto: 'Regras financeiras críticas não são simplificadas: onde o sistema tem ressalva ativa, o contorno oficial faz parte do procedimento, não é opcional.' },
          ],
        }),
      ],
    }),
  ],
});

export const CURSOS_FINANCEIRO = Object.freeze([
  cursoConfiguracao,
  cursoCompetencias,
  cursoRecebimentosPagamentos,
  cursoAdiantamentosDespesas,
  cursoFluxoCaixa,
]);

export default CURSOS_FINANCEIRO;

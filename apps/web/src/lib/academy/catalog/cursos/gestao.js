/**
 * gestao.js — Trilha Gestão (TRAIN-GES), leitura executiva do sistema.
 * ============================================================================
 * ACADEMIA-001. Conteúdo derivado do material auditado
 * (`docs/treinamento/trilhas/gestao/TRAIN-GES.md`, v1.0.0 · 21/08/2026), que por
 * sua vez saiu da auditoria TRAIN-AUD-001/002 — nenhuma funcionalidade aqui é
 * presumida. Nomes de tela, de visão e de relatório são os da UI real.
 *
 * Um curso por módulo auditado (TRAIN-GES-01/02). Esta trilha não ensina a
 * operar nenhum módulo: ensina a LER os números que os módulos produzem — e,
 * principalmente, a saber de qual tela cada número deve ser lido.
 *
 * Ressalvas convertidas em ALERTA, sem mascarar:
 *   · GL002-SH-001 / GL002-SH-002 — os widgets "previstos" do Smart Header não
 *     são previsão; o rótulo do topo não é fonte de número para decisão.
 *   · GL002-UX-002 — no Histórico, "ativos + inativos" pode não fechar o total.
 *
 * Convenção de IDs (estáveis, nunca renomeados):
 *   curso.<area>.<slug>   ·   mod.<area>.<slug>   ·   aula.<area>.<slug>
 */

import { curso, modulo, aula, NIVEL, TIPO_BLOCO as T } from '../schema.js';

/* ─────────────────────────────────────────────────────────────────────────────
 * TRAIN-GES-01 — Dashboard (as três visões)
 * ────────────────────────────────────────────────────────────────────────── */
const cursoDashboard = curso({
  id: 'curso.ges.dashboard',
  codigo: 'TRAIN-GES-01',
  titulo: 'Dashboard: as três visões',
  objetivo: 'Fazer a leitura executiva diária do sistema em cinco minutos e saber de qual tela cada número deve sair.',
  perfis: ['admin', 'visualizacao'],
  nivel: NIVEL.BASICO,
  ordem: 1,
  avaliacaoId: 'aval.ges',
  exerciciosObrigatorios: ['ex.ges.01'],
  modulos: [
    modulo({
      id: 'mod.ges.dashboard',
      titulo: 'As três visões do Dashboard',
      descricao: 'Gerencial → Dashboard apresenta Executivo, Operacional e Minha Empresa Hoje — três recortes do mesmo dia.',
      aulas: [
        aula({
          id: 'aula.ges.dashboard_executivo',
          titulo: 'Dashboard Executivo',
          objetivo: 'Identificar os cartões-resumo do período e usar a Visão por área para entender de onde vem cada indicador.',
          duracaoMin: 8,
          features: ['gestao.dashboard'],
          videoCodigo: 'VIDEO-GES-001',
          screenshots: ['SCR-GES-001_dashboard_executivo.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'O Dashboard Executivo abre com um aviso-síntese no topo ("A operação fecha o período com margem...") e quatro cartões-resumo do período. Abaixo, a Visão por área abre o detalhe de cada frente do negócio.' },
            { tipo: T.TABELA, colunas: ['Cartão-resumo', 'O que ele responde'], linhas: [
              ['Margem Operacional', 'O período está fechando com que resultado'],
              ['Competências em Apuração', 'O ciclo financeiro do período está rodando'],
              ['Contratos Ativos', 'Qual a base contratada em vigor'],
              ['Propostas Abertas', 'Quanto ainda depende de decisão do cliente'],
            ] },
            { tipo: T.TEXTO, texto: 'A Visão por área traz Comercial (número de propostas, abertas, aprovadas, taxa de conversão e valores), Leads no funil, Contratos e Financeiro, com os gráficos de conversão. Os filtros por período mudam a janela; Atualizar recarrega os números e Exportar leva o recorte para fora.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-GES-001_dashboard_executivo.png', legenda: 'Dashboard Executivo: aviso-síntese, cartões-resumo do período e Visão por área.' },
            { tipo: T.DICA, texto: 'Os cartões são navegáveis: clique em um deles para ir ao módulo de origem e ver o registro por trás do número, em vez de pedir a alguém que levante a informação.' },
          ],
        }),
        aula({
          id: 'aula.ges.visoes_operacional_hoje',
          titulo: 'Dashboard Operacional e Minha Empresa Hoje',
          objetivo: 'Escolher a visão certa para a pergunta certa: o recorte da operação ou a fotografia do dia.',
          duracaoMin: 6,
          features: ['gestao.dashboard'],
          videoCodigo: 'VIDEO-GES-001',
          screenshots: ['SCR-GES-002_dashboard_operacional.png', 'SCR-GES-003_minha_empresa_hoje.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'O Dashboard Operacional é o recorte da operação: escala, cobertura e atendimentos. É a visão de quem precisa saber se o serviço está sendo entregue, não se o período está dando margem.' },
            { tipo: T.TEXTO, texto: 'Minha Empresa Hoje é a fotografia do dia — o estado corrente, não o acumulado do período. Confundir as duas é o erro de leitura mais comum: um número de hoje não responde a uma pergunta de mês.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-GES-002_dashboard_operacional.png', legenda: 'Dashboard Operacional: o recorte de escala, cobertura e atendimentos.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-GES-003_minha_empresa_hoje.png', legenda: 'Minha Empresa Hoje: a fotografia do dia.' },
          ],
        }),
        aula({
          id: 'aula.ges.rotina_executiva',
          titulo: 'A rotina diária de cinco minutos',
          objetivo: 'Executar, na ordem, a leitura executiva recomendada e usar o drill-down para investigar o que sair da curva.',
          duracaoMin: 6,
          features: ['gestao.dashboard'],
          screenshots: ['SCR-GES-001_dashboard_executivo.png'],
          exercicioId: 'ex.ges.01',
          conteudo: [
            { tipo: T.TEXTO, texto: 'A leitura recomendada da direção não é olhar tudo: é percorrer cinco pontos, sempre na mesma ordem. A ordem importa porque cada ponto explica o seguinte.' },
            { tipo: T.PASSOS, itens: [
              'Leia o aviso-síntese no topo — ele resume o período em uma frase.',
              'Confira a margem do período.',
              'Veja Competências em Apuração: o financeiro está rodando?',
              'Olhe o funil comercial na Visão por área.',
              'Feche com os alertas.',
            ] },
            { tipo: T.DICA, texto: 'Encontrou um número fora do esperado? Clique no cartão e vá ao módulo de origem. A leitura de cinco minutos serve para detectar, não para diagnosticar — o diagnóstico é sempre na tela que produziu o dado.' },
          ],
        }),
        aula({
          id: 'aula.ges.confiabilidade',
          titulo: 'De onde vem cada número: confiabilidade e a ressalva do topo',
          objetivo: 'Distinguir o número certificado do rótulo do Smart Header e conferir o dado na tela de origem antes de decidir.',
          duracaoMin: 7,
          nivel: NIVEL.INTERMEDIARIO,
          features: ['gestao.dashboard', 'shell.smart_header'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'Os números centrais do Dashboard — contratos, A Receber, A Pagar e margem — foram validados contra o banco na certificação de 21/08/2026. É deles que a direção decide.' },
            { tipo: T.ALERTA, texto: 'Ressalvas conhecidas GL002-SH-001 e GL002-SH-002: os widgets "Recebimentos previstos" e "Pagamentos previstos" do Smart Header, a faixa do topo da tela, exibem rótulos incorretos — o que aparece ali não é uma previsão do período, e o sino de alertas satura em "9+". Consequência real: uma decisão de caixa tomada pelo ticker do topo parte de um número que não significa o que o rótulo promete. Contorno oficial: use o Dashboard e, para previsão de caixa, Financeiro → Fluxo de Caixa; o número exato de alertas está na tela Alertas.' },
            { tipo: T.CITACAO, texto: 'Antes de decidir com um indicador, confira o número na tela que o produziu. O topo da tela é sinalização, não fonte.' },
            { tipo: T.NAO_FAZER, texto: 'Nunca conte registros de paciente como plantões ao ler um indicador. A regra de ouro do sistema é 1 plantão = Cuidadora + Data + Turno: a mesma cuidadora atendendo três pacientes no mesmo dia e turno é um plantão, com três registros de atendimento. Ler a contagem pelo número de registros infla a operação e o custo aparente do período.' },
          ],
        }),
      ],
    }),
  ],
});

/* ─────────────────────────────────────────────────────────────────────────────
 * TRAIN-GES-02 — Relatórios e Histórico
 * ────────────────────────────────────────────────────────────────────────── */
const cursoRelatorios = curso({
  id: 'curso.ges.relatorios',
  codigo: 'TRAIN-GES-02',
  titulo: 'Relatórios e Histórico',
  objetivo: 'Emitir os três relatórios do sistema pelos nomes reais — Resumo Mensal (Executivo), Operacional por Paciente e Extrato por Profissional — e ler o Histórico conhecendo a regra de contagem e a ressalva de totais.',
  perfis: ['admin', 'financeiro', 'coordenacao', 'visualizacao'],
  nivel: NIVEL.BASICO,
  ordem: 2,
  avaliacaoId: 'aval.ges',
  exerciciosObrigatorios: ['ex.ges.02'],
  modulos: [
    modulo({
      id: 'mod.ges.relatorios',
      titulo: 'Emitir um relatório',
      descricao: 'Gerencial → Relatórios: três tipos, preview na própria tela e exportação.',
      aulas: [
        aula({
          id: 'aula.ges.emitir_relatorio',
          titulo: 'Os três relatórios e como emiti-los',
          objetivo: 'Gerar os três tipos do Select Tipo de Relatório, conferir o preview e exportar.',
          duracaoMin: 7,
          features: ['gestao.relatorios'],
          videoCodigo: 'VIDEO-GES-002',
          screenshots: ['SCR-GES-004_relatorios.png', 'SCR-GES-005_relatorio_preview.png'],
          exercicioId: 'ex.ges.02',
          conteudo: [
            // ACAD-CONT-018 (28/08/2026): os três nomes estavam errados em quatro
            // lugares desta aula (objetivo, texto, passos e dica) e no gabarito de
            // aval.ges.q4. Rótulos conferidos no Select `Tipo de Relatório` da tela
            // "Emissão de Relatórios" (RelatoriosPage.jsx:118-120).
            { tipo: T.TEXTO, texto: 'Gerencial → Relatórios abre com o título "Emissão de Relatórios" e um Select chamado Tipo de Relatório, com exatamente três opções: Resumo Mensal (Executivo), Operacional por Paciente e Extrato por Profissional. O preview aparece na própria tela, antes de qualquer impressão — é ali que se confere se o recorte é o pretendido.' },
            { tipo: T.TABELA, colunas: ['Tipo de Relatório (rótulo em tela)', 'Recorte', 'Campo extra que ele exige'], linhas: [
              ['Resumo Mensal (Executivo)', 'A empresa no mês', 'Nenhum além do mês'],
              ['Operacional por Paciente', 'Um paciente no mês', 'Selecionar Paciente'],
              ['Extrato por Profissional', 'Uma profissional no mês', 'Selecionar Profissional'],
            ] },
            { tipo: T.PASSOS, itens: [
              'Abra Gerencial → Relatórios.',
              'Em Tipo de Relatório, escolha entre Resumo Mensal (Executivo), Operacional por Paciente e Extrato por Profissional.',
              'Escolha o Mês de Referência.',
              'Nos dois últimos tipos, preencha o campo que aparece logo abaixo: Selecionar Paciente ou Selecionar Profissional.',
              'Clique em Gerar Documento: o preview aparece na própria tela.',
              'Confira o preview e então imprima ou exporte (impressão, PDF ou Excel), conforme a necessidade.',
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-GES-004_relatorios.png', legenda: 'Emissão de Relatórios: Tipo de Relatório e Mês de Referência antes de gerar.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-GES-005_relatorio_preview.png', legenda: 'Preview do relatório na própria tela — a conferência acontece antes de exportar.' },
            { tipo: T.DICA, texto: 'Erro comum: pedir Operacional por Paciente e clicar em Gerar Documento sem preencher Selecionar Paciente. O campo só aparece depois de escolhido o tipo, e é fácil não vê-lo. Selecione tipo, mês e pessoa antes de gerar.' },
            { tipo: T.NAO_FAZER, texto: 'Não peça "o relatório por paciente" ou "o extrato" de improviso numa reunião sem nomear o tipo: são recortes diferentes (a empresa no mês, um paciente no mês, uma profissional no mês), e o número de um não se compara ao do outro.' },
          ],
        }),
      ],
    }),
    modulo({
      id: 'mod.ges.historico',
      titulo: 'Histórico',
      descricao: 'Gerencial → Histórico: entradas e saídas por mês, histórico por pessoa e o Top 5 por plantões.',
      aulas: [
        aula({
          id: 'aula.ges.historico',
          titulo: 'Ler o Histórico sem cair na soma implícita',
          objetivo: 'Interpretar entradas, saídas e o Top 5 por plantões, aplicando a regra de contagem e a ressalva conhecida de totais.',
          duracaoMin: 7,
          nivel: NIVEL.INTERMEDIARIO,
          features: ['gestao.historico'],
          videoCodigo: 'VIDEO-GES-002',
          screenshots: ['SCR-GES-006_historico.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'O Histórico mostra entradas contra saídas por mês, o histórico por paciente e por profissional, e o Top 5 profissionais por plantões. É a tela de tendência da trilha: o Dashboard mostra o agora, o Histórico mostra o percurso.' },
            { tipo: T.CITACAO, texto: '1 plantão = Cuidadora + Data + Turno.' },
            { tipo: T.TEXTO, texto: 'O Top 5 conta plantões por essa regra de ouro — não por quantidade de pacientes atendidos nem por registros. É a mesma unidade que sustenta o cálculo financeiro do período.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-GES-006_historico.png', legenda: 'Gerencial → Histórico: entradas e saídas por mês e o Top 5 por plantões.' },
            { tipo: T.ALERTA, texto: 'Ressalva conhecida GL002-UX-002: no Histórico, a soma de "ativos + inativos" pode não bater com o total exibido, porque existem outros estados que a tela não mostra. Consequência real: quem soma as duas colunas conclui que faltam registros e abre uma investigação sem causa. Contorno oficial: use os números individuais como são apresentados e não derive totais por soma implícita.' },
            { tipo: T.NAO_FAZER, texto: 'Nunca conte registros de paciente como plantões ao ler indicadores — nem no Top 5, nem em qualquer painel. Uma cuidadora com três pacientes no mesmo dia e turno fez um plantão; contar três infla a operação, o custo e a base de qualquer comparação que você fizer depois.' },
            { tipo: T.DICA, texto: 'O circuito de governança de dados da gestão se fecha fora desta tela: Alertas, Pendências e Saúde do Sistema — com as limitações que as trilhas de Operação e de Administração descrevem em detalhe.' },
          ],
        }),
      ],
    }),
  ],
});

export const CURSOS_GESTAO = Object.freeze([
  cursoDashboard, cursoRelatorios,
]);

export default CURSOS_GESTAO;

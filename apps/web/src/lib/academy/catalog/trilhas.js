/**
 * trilhas.js — Currículo por perfil real do sistema.
 * ============================================================================
 * ACADEMIA-001. Fonte auditada: `docs/treinamento/MAPA_DE_TRILHAS.md`
 * (TRAIN-MAP-001), que por sua vez espelha os 8 perfis reais de
 * `lib/permissions.js` (auditoria TRAIN-AUD-003).
 *
 * DECISÃO REGISTRADA — por que as trilhas espelham os perfis reais
 * ---------------------------------------------------------------
 * O mandato original sugeria trilhas por "cargo". Optamos por espelhar os
 * PERFIS QUE O SISTEMA REALMENTE TEM, porque é o perfil que determina o que o
 * usuário consegue abrir. Uma trilha que ensina tela que o aluno não acessa é
 * frustração garantida — e o inverso (acesso sem trilha) é risco operacional.
 *
 * A trilha só REFERENCIA cursos por ID: o vínculo é resolvido em `index.js`,
 * que falha na carga se um ID não existir. Assim uma trilha nunca aponta para
 * o vazio em produção.
 */

import { trilha } from './schema.js';

/** Os 8 perfis reais (`lib/permissions.js`). Repetidos aqui só por legibilidade. */
export const PERFIS_REAIS = Object.freeze([
  'admin', 'financeiro', 'coordenacao', 'enfermagem',
  'comercial', 'rh', 'cuidador', 'visualizacao',
]);

const CURSOS_ONBOARDING_IDS = [
  'curso.onb.navegacao',
  'curso.onb.conceitos',
  'curso.onb.governanca',
  'curso.onb.como_funciona',
];

const trilhaOnboarding = trilha({
  id: 'trilha.onboarding',
  codigo: 'TRAIN-ONB',
  titulo: 'Onboarding — todo mundo começa aqui',
  descricao: 'Primeiro acesso, vocabulário comum, governança e a visão de como o Salutis Care OS funciona de ponta a ponta. Obrigatória para os 8 perfis, antes de qualquer trilha de área.',
  perfis: PERFIS_REAIS,
  cursos: CURSOS_ONBOARDING_IDS,
  obrigatoria: true,
  ordem: 0,
});

const trilhaGestao = trilha({
  id: 'trilha.gestao',
  codigo: 'TRAIN-GES',
  titulo: 'Gestão — ler o negócio pelos painéis',
  descricao: 'Visão integrada: Dashboard nas suas visões, indicadores confiáveis, Relatórios e Histórico. Ensina também a desconfiar do número certo: onde o produto tem ressalva conhecida, o material manda conferir na tela de origem.',
  perfis: ['admin', 'visualizacao', 'financeiro', 'coordenacao'],
  cursos: ['curso.ges.dashboard', 'curso.ges.relatorios'],
  ordem: 1,
});

const trilhaComercial = trilha({
  id: 'trilha.comercial',
  codigo: 'TRAIN-COM',
  titulo: 'Comercial — do lead ao contrato ativado',
  descricao: 'Pipeline completo: leads e funil, Estudo Comercial e cenários, propostas e aceite, contrato e Ativação. É a trilha que abre a esteira do sistema — um erro aqui viaja até o financeiro.',
  perfis: ['comercial', 'coordenacao', 'admin'],
  cursos: [
    'curso.com.leads',
    'curso.com.estudo_cenarios',
    'curso.com.proposta',
    'curso.com.contrato_ativacao',
  ],
  ordem: 2,
});

const trilhaOperacao = trilha({
  id: 'trilha.operacao',
  codigo: 'TRAIN-OPS',
  titulo: 'Operação — pacientes, escala e cobertura',
  descricao: 'O coração operacional: cadastro e workspace do paciente, profissionais, as visões da Escala e sua geração, cobertura e substituição, eventos de vida, pendências e alertas. Aqui vive a regra de ouro: 1 plantão = Cuidadora + Data + Turno.',
  perfis: ['coordenacao', 'enfermagem', 'admin'],
  cursos: [
    'curso.ops.pacientes',
    'curso.ops.workspace',
    'curso.ops.profissionais',
    'curso.ops.escala',
    'curso.ops.cobertura',
    'curso.ops.eventos_vida',
    'curso.ops.pendencias_alertas',
  ],
  ordem: 3,
});

const trilhaFinanceiro = trilha({
  id: 'trilha.financeiro',
  codigo: 'TRAIN-FIN',
  titulo: 'Financeiro — apurar, conferir, fechar, gerar',
  descricao: 'Configuração financeira, o ciclo da Competência (Iniciar Apuração, Gerar Snapshot, Fechar Competência, Gerar Financeiro), recebimentos e pagamentos, adiantamentos, despesas e fluxo de caixa. A Conferência é ensinada como etapa obrigatória, não opcional.',
  perfis: ['financeiro', 'admin', 'coordenacao'],
  cursos: [
    'curso.fin.configuracao',
    'curso.fin.competencias',
    'curso.fin.recebimentos_pagamentos',
    'curso.fin.adiantamentos_despesas',
    'curso.fin.fluxo_caixa',
  ],
  ordem: 4,
});

const trilhaAssistencial = trilha({
  id: 'trilha.assistencial',
  codigo: 'TRAIN-ASS',
  titulo: 'Assistencial — PAD e reabilitação',
  descricao: 'Plano de Atendimento Domiciliar (elaboração, vigência e versões) e Reabilitação (eventos assistenciais e agenda). Pré-requisito de leitura: os dois primeiros cursos da trilha de Operação.',
  perfis: ['enfermagem', 'coordenacao', 'admin'],
  cursos: ['curso.ass.pad', 'curso.ass.reabilitacao'],
  ordem: 5,
});

const trilhaRh = trilha({
  id: 'trilha.rh',
  codigo: 'TRAIN-RH',
  titulo: 'RH — cadastro e dossiê do profissional',
  descricao: 'Cadastro e ciclo de vida do profissional e a gestão documental do seu dossiê (Anexos e modelos de RH). Trata dado pessoal de terceiro: LGPD é critério, não recomendação.',
  perfis: ['rh', 'coordenacao', 'admin'],
  cursos: ['curso.rh.profissional', 'curso.rh.documentos'],
  ordem: 6,
});

const trilhaDocumentos = trilha({
  id: 'trilha.documentos',
  codigo: 'TRAIN-DOC',
  titulo: 'Documentos — transversal',
  descricao: 'Gerar documentos pelo wizard e acompanhar os Gerados, criar e manter modelos no Document Studio com a Biblioteca de Componentes, e anexar arquivos por entidade. Transversal: seis perfis têm acesso documental, com capacidades diferentes.',
  perfis: ['admin', 'coordenacao', 'rh', 'financeiro', 'comercial', 'enfermagem'],
  cursos: ['curso.doc.gerar', 'curso.doc.modelos', 'curso.doc.anexos'],
  ordem: 7,
});

const trilhaAdministracao = trilha({
  id: 'trilha.administracao',
  codigo: 'TRAIN-ADM',
  titulo: 'Administração — governança do sistema',
  descricao: 'Usuários e perfis sob menor privilégio, configurações do sistema (empresa, tema, perfis, módulos, motor de escalas) e a tríade de governança: Auditoria, Backup/Restauração e Saúde do Sistema.',
  perfis: ['admin'],
  cursos: ['curso.adm.usuarios', 'curso.adm.configuracoes', 'curso.adm.governanca'],
  ordem: 8,
});

export const TRILHAS = Object.freeze([
  trilhaOnboarding,
  trilhaGestao,
  trilhaComercial,
  trilhaOperacao,
  trilhaFinanceiro,
  trilhaAssistencial,
  trilhaRh,
  trilhaDocumentos,
  trilhaAdministracao,
]);

export const TRILHAS_POR_ID = Object.freeze(
  Object.fromEntries(TRILHAS.map((t) => [t.id, t])),
);

/**
 * Trilhas de um perfil, na ordem do currículo.
 *
 * O perfil `cuidador` é um caso real declarado na auditoria: hoje ele só acessa
 * o Dashboard, e o módulo próprio do profissional está PLANEJADO, não
 * implementado. Por isso ele recebe apenas o Onboarding — treinar telas que
 * ele não abre seria ensinar funcionalidade inexistente (proibido pelo mandato).
 */
export const trilhasDoPerfil = (perfil) =>
  TRILHAS.filter((t) => t.perfis.includes(perfil)).sort((a, b) => a.ordem - b.ordem);

export default TRILHAS;


// ─── roles.js — Controle de acesso por rota ───────────────────────────────────
//
// Este arquivo fornece:
//   • ROLES          — mapeamento id → label legível
//   • ROUTE_ROLES    — controle de acesso por rota (guards de navegação)
//   • podeAcessar()  — verificação de acesso a uma rota
//   • filtrarMenuPorRole() — filtragem de itens de menu
//   • labelDoRole()  — rótulo de exibição do role
//   • podeVerFinanceiro() — se o role pode ver dados financeiros
//   • podeEditar()   — se o role pode criar/editar registros
//
// A lógica de permissão por módulo funcional está em permissions.js.
// Toda alteração de permissões deve ser feita em permissions.js.
//

import { MODULES, ACTIONS, canDo, canReadModule } from './permissions';

// ─── Re-exportações de permissions.js para conveniência ─────────────────────
// Componentes que precisam de ROLE_DESCRIPTIONS, ROLE_COLORS ou canDo()
// devem importar diretamente de permissions.js.
export { ROLE_DESCRIPTIONS, ROLE_COLORS, ROLE_COLOR_DEFAULT, PERMISSIONS, MODULES, ACTIONS, canDo, canReadModule } from './permissions';

// ─── Perfis do sistema ────────────────────────────────────────────────────────
// 8 perfis funcionais — Sprint 3 (BUG-009 / TECH-005)
export const ROLES = Object.freeze({
  admin:        'Administrador',
  financeiro:   'Financeiro',
  coordenacao:  'Coordenação',
  enfermagem:   'Enfermagem',
  comercial:    'Comercial',
  rh:           'RH',
  cuidador:     'Profissional',
  visualizacao: 'Visualização',
});

// ─── Matriz de acesso por rota ────────────────────────────────────────────────
// Autoridade de controle de acesso a rotas do React.
// Alinhado com as API rules da migration 019 (Sprint 3).
// Rotas não mapeadas são acessíveis a qualquer autenticado.
// podeAcessar() concede acesso irrestrito ao role 'admin'.
//
// ATENÇÃO: alterar esta tabela deve ser acompanhado de alteração equivalente
// nas API rules do PocketBase (migration 019) para manter consistência.
export const ROUTE_ROLES = Object.freeze({
  // ── Administração exclusiva ────────────────────────────────────────────────
  // CONSOLIDAÇÃO-002 (2026-08-03): '/usuarios' e '/backup' removidas desta
  // tabela — deixaram de ser rotas com tela própria (App.jsx agora as
  // redireciona para /configuracoes?aba=...), então o RBAC que protegia
  // aquele destino ficaria órfão (nunca mais chamado por `podeAcessar`, já
  // que o redirect não passa por `RoleGuard`, mesmo padrão dos outros
  // redirects existentes). Proteção continua garantida pela entrada
  // '/configuracoes' logo abaixo, que é o destino real de ambas.
  '/configuracoes':     ['admin'],
  '/financeiro-config': ['admin'],
  '/saude-sistema':     ['admin'],

  // ── Coordenação ───────────────────────────────────────────────────────────
  '/pendencias':        ['admin', 'coordenacao'],
  '/alertas':           ['admin', 'coordenacao'],
  '/escala':            ['admin', 'coordenacao'],

  // ── Assistencial / Enfermagem ─────────────────────────────────────────────
  '/eventos-assistenciais': ['admin', 'coordenacao', 'enfermagem'],
  '/plano-assistencial':    ['admin', 'coordenacao', 'enfermagem'],

  // ── Comercial ─────────────────────────────────────────────────────────────
  // EPIC-CRM-001: Leads é a porta de entrada oficial, antes de Propostas.
  '/leads':             ['admin', 'coordenacao', 'comercial', 'financeiro', 'visualizacao'],
  '/propostas':         ['admin', 'coordenacao', 'comercial'],
  '/contratos':         ['admin', 'coordenacao', 'comercial'],

  // ── Financeiro ────────────────────────────────────────────────────────────
  '/adiantamentos':     ['admin', 'financeiro'],
  '/pagamentos':        ['admin', 'financeiro', 'coordenacao'],
  '/recebimentos':      ['admin', 'financeiro', 'coordenacao'],
  '/despesas':          ['admin', 'financeiro'],
  '/fluxo-caixa':       ['admin', 'financeiro'],
  '/conferencia-competencia': ['admin', 'financeiro', 'coordenacao'],
  '/competencias':      ['admin', 'financeiro', 'coordenacao'],
  '/historico':         ['admin', 'financeiro', 'coordenacao'],
  '/relatorios':        ['admin', 'financeiro', 'coordenacao'],

  // ── RH ────────────────────────────────────────────────────────────────────
  '/cuidadoras':        ['admin', 'coordenacao', 'rh'],

  // ── Documentos ────────────────────────────────────────────────────────────
  // Consolidação Documentos/Anexos — correção de escopo (2026-07-23): rota
  // '/documentos' (RH/cuidadoras, DocumentosPage.jsx) removida junto com a
  // página — não existe mais entrada de RBAC própria para ela.
  // Sprint B1 · B-01 — Central de Documentos (Document Center, SDP-4).
  // Sprint Técnico 1 · B-11 (RBAC): abertura a comercial/enfermagem já
  // decidida (PO) e revisada em AUD-018 — aplicada nesta entrega aos 3 nós
  // do módulo. Mesma lista em todos os 3, mesmo critério já usado para
  // admin/coordenacao/financeiro/rh (nenhum nó tem regra de acesso própria
  // distinta dos demais).
  '/documentos-central':          ['admin', 'financeiro', 'coordenacao', 'rh', 'comercial', 'enfermagem'],
  // Reorganização de navegação (2026-07-24) — item de menu "Novo" aponta
  // para `/documentos-central?gerar=1` (mesma rota do Painel, abre o Wizard
  // direto via querystring, ver menuConfig.js). `podeAcessar()` faz lookup
  // exato por string em `ROUTE_ROLES` — sem esta entrada espelhada, a chave
  // com querystring não seria encontrada e a rota cairia no fallback "não
  // mapeada → acessível a qualquer autenticado" (linha abaixo, `if
  // (!allowed) return true`), driblando a restrição de `/documentos-central`
  // logo acima. Mesma lista de roles, mantida sincronizada de propósito.
  '/documentos-central?gerar=1':  ['admin', 'financeiro', 'coordenacao', 'rh', 'comercial', 'enfermagem'],
  '/documentos-central/todos':    ['admin', 'financeiro', 'coordenacao', 'rh', 'comercial', 'enfermagem'],
  // "Publicações" não existe como módulo/rota independente — a antiga rota
  // `/documentos-central/publicacoes` (Fase 2 · B-06) foi removida; App.jsx
  // mantém um redirect para `/document-studio` ("Modelos"), única tela
  // documental do sistema. Ver `capacidadesModelos()` abaixo.
  // EPIC-022 Fase 2 (conclusão) — Anexos, extraída de /gestao-documentos
  // (aposentada). Mesmo público que a rota de origem tinha (admin/coordenacao/rh).
  '/documentos-central/anexos': ['admin', 'coordenacao', 'rh'],
  // Sprint 8 — Módulo de Gestão de Documentos (templates + geração)
  '/gestao-documentos':   ['admin', 'coordenacao', 'rh'],
  // Plataforma Documental Corporativa — Biblioteca Corporativa de Componentes
  // Documentais (mesmo público de Modelos: quem mantém a base documental).
  '/biblioteca-componentes': ['admin', 'coordenacao', 'rh'],
  // B13 - Fase 4A - Etapa 2: Document Studio (SDP).
  // Único fluxo documental do sistema — todos os 6 perfis abaixo acessam a
  // mesma tela "Modelos"; o que cada um pode fazer dentro dela é decidido
  // por `capacidadesModelos()` (gestão completa exclusiva de
  // admin/coordenacao/rh; financeiro/comercial/enfermagem têm consulta).
  // Consolidação e homologação de RBAC encerradas (CONSOLIDATION-003,
  // 2026-08-02) — mudanças futuras aqui são evolução funcional, não migração.
  '/document-studio': ['admin', 'coordenacao', 'rh', 'financeiro', 'comercial', 'enfermagem'],

  // ── Academia (ACADEMIA-001) ───────────────────────────────────────────────
  // Todos os 8 perfis. A trilha de Onboarding é obrigatória para TODA a
  // empresa — inclusive `cuidador` e `visualizacao`, que fora daqui só
  // enxergam o Dashboard —, e a própria Academia já filtra o que cada um vê
  // por dentro (`trilhasParaPerfil(perfil)`, lib/academy): a rota é a porta,
  // o currículo é o que decide o conteúdo. Barrar a rota por perfil deixaria
  // o obrigatório inacessível justamente para quem mais precisa dele.
  '/academia':              ['admin', 'financeiro', 'coordenacao', 'enfermagem', 'comercial', 'rh', 'cuidador', 'visualizacao'],
  '/academia/certificados': ['admin', 'financeiro', 'coordenacao', 'enfermagem', 'comercial', 'rh', 'cuidador', 'visualizacao'],
  // Curadoria do catálogo, status de conteúdo e progresso de terceiros —
  // administração do módulo, não consumo. Só `admin`.
  '/academia/admin':        ['admin'],
  // As 3 rotas com parâmetro da Academia (`/academia/curso/:cursoId`,
  // `/academia/aula/:aulaId`, `/academia/avaliacao/:avaliacaoId`) NÃO têm
  // chave própria aqui, de propósito: `podeAcessar()` faz lookup exato por
  // string e não casa parâmetro, então App.jsx as protege com o RBAC de
  // `/academia` (<G path="/academia">) — o mesmo que `/pacientes/:id` já faz
  // com `/pacientes` desde a Fase B. Como `/academia` libera os 8 perfis, o
  // resultado de acesso é idêntico ao de uma chave própria; o que se evita é
  // uma entrada com `:param` que a Árvore Oficial de Rotas (lib/routeTree.js)
  // teria de indexar e a Busca Global ofereceria como link quebrado.

  // ── Leitura ampla ─────────────────────────────────────────────────────────
  '/pacientes': ['admin', 'coordenacao', 'financeiro', 'enfermagem', 'comercial', 'rh', 'visualizacao'],
  '/dashboard': ['admin', 'coordenacao', 'financeiro', 'enfermagem', 'comercial', 'rh', 'visualizacao', 'cuidador'],
});

// ─── Funções de controle de acesso ───────────────────────────────────────────

/**
 * Verifica se um perfil pode acessar uma rota.
 * Admin tem acesso irrestrito a todas as rotas.
 * Role vazio → false (princípio do menor privilégio).
 *
 * @param {string} role - Role do usuário
 * @param {string} path - Caminho da rota (ex: '/dashboard')
 * @returns {boolean}
 */
export const podeAcessar = (role, path) => {
  if (role === 'admin') return true;
  if (!role) return false;
  const allowed = ROUTE_ROLES[path];
  if (!allowed) return true; // rota não mapeada → acessível a qualquer autenticado
  return allowed.includes(role);
};

/**
 * Filtra itens de menu pelo perfil do usuário.
 *
 * @param {Array} menuItems - Array de { path, ... }
 * @param {string} role
 * @returns {Array}
 */
export const filtrarMenuPorRole = (menuItems, role) => {
  if (role === 'admin') return menuItems;
  return menuItems.filter(item => podeAcessar(role, item.path));
};

// ─── Helpers derivados de permissions.js ─────────────────────────────────────
// Centralizam decisões de UI que dependem de módulos funcionais,
// evitando strings de role hardcoded em componentes.

/** Retorna rótulo legível do role */
export const labelDoRole = (role) => ROLES[role] || role || 'Sem perfil';

/**
 * Verifica se o role pode visualizar dados financeiros.
 * Derivado de permissions.js (MODULES.FINANCEIRO, ACTIONS.READ).
 *
 * @param {string} role
 * @returns {boolean}
 */
export const podeVerFinanceiro = (role) =>
  canDo(role, MODULES.FINANCEIRO, ACTIONS.READ);

/**
 * Verifica se o role pode criar/editar registros operacionais.
 * True para qualquer role com permissão de WRITE em ao menos um módulo principal.
 *
 * @param {string} role
 * @returns {boolean}
 */
export const podeEditar = (role) => {
  if (role === 'admin') return true;
  if (!role) return false;
  const modulosEscrita = [
    MODULES.OPERACIONAL,
    MODULES.PACIENTES,
    MODULES.COMERCIAL,
    MODULES.ASSISTENCIAL,
    MODULES.RH,
    MODULES.FINANCEIRO,
    MODULES.CUIDADORAS,
  ];
  return modulosEscrita.some(mod => canDo(role, mod, ACTIONS.CREATE));
};

/**
 * capacidadesModelos(role) — única fonte de verdade para o que cada perfil
 * pode fazer dentro de "Modelos" (`DocumentStudioPage.jsx`, rota
 * `/document-studio`), a única tela documental do sistema. Todo perfil
 * listado em `ROUTE_ROLES['/document-studio']` acessa exatamente a mesma
 * tela; o que muda é só o que cada um enxerga nela — nenhum botão fica
 * desabilitado, ações que o perfil não tem simplesmente não renderizam.
 *
 * `gerenciar` (admin/coordenacao/rh) — Criar, Editar, Versionar, Publicar,
 * Arquivar.
 *
 * Sobre "Excluir": Document API/Registry/Publisher não oferecem exclusão
 * definitiva de um modelo (só rascunho→publicado→arquivado). "Arquivar" é o
 * equivalente funcional para quem gerencia.
 *
 * `verVersoes` (financeiro/comercial, além de quem já gerencia) — abre o
 * histórico de versões (`HistoricoTemplateDialog`, somente leitura) sem
 * precisar entrar no editor. Enfermagem não tem esta ação.
 *
 * `preview` (financeiro/comercial/enfermagem, além de quem já gerencia) —
 * preencher o formulário de um modelo e gerar/visualizar/imprimir/exportar
 * um documento de exemplo.
 *
 * Matriz homologada em HOMOLOGAÇÃO-RBAC-001 (2026-08-02) — RH mantém gestão
 * completa e Enfermagem não tem `verVersoes`, ambos confirmados pelo PO como
 * corretos (não são pendências). RBAC documental encerrado e congelado por
 * CONSOLIDATION-003 (2026-08-02): qualquer alteração futura destes 3 grupos
 * de capacidade é evolução funcional, sujeita a nova decisão do PO — não é
 * mais uma migração em andamento.
 *
 * @param {string} role
 * @returns {{ gerenciar: boolean, verVersoes: boolean, preview: boolean }}
 */
export const capacidadesModelos = (role) => {
  const gerenciar = ['admin', 'coordenacao', 'rh'].includes(role);
  if (gerenciar) return { gerenciar: true, verVersoes: true, preview: true };
  return {
    gerenciar: false,
    verVersoes: ['financeiro', 'comercial'].includes(role),
    preview: ['financeiro', 'comercial', 'enfermagem'].includes(role),
  };
};

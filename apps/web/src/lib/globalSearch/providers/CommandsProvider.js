/**
 * CommandsProvider.js — Busca Global, categoria "Comandos" (Fase 1.1 →
 * HOTFIX ranking).
 *
 * Comandos rápidos pedidos na especificação: novo paciente, novo
 * profissional, nova escala, novo contrato, financeiro, dashboard, crm,
 * configurações. Cada um com ícone/descrição/rota/categoria.
 *
 * Decisão de escopo (Fase 1.1, documentada): os comandos "novo X" navegam
 * para a TELA DE LISTAGEM da entidade (`/pacientes`, `/cuidadoras`, etc.),
 * de onde o usuário já aciona o botão "Novo" real que já existe naquela
 * tela — não para um formulário pré-aberto. As telas deste projeto não têm
 * hoje um parâmetro de URL padronizado para "abrir já no modo de criação"
 * (o único precedente encontrado, `/documentos-central?gerar=1`, é
 * específico daquele módulo). Implementar isso de verdade nas 4 telas
 * (Pacientes/Profissionais/Escalas/Contratos) está fora do escopo desta
 * entrega ("apenas evoluir a Busca Global", não as telas de cadastro) — é
 * uma recomendação de Fase 2, quando um convênio de rota para
 * auto-abertura de formulário for definido de forma consistente para todo
 * o sistema (não só pra Busca Global).
 *
 * HOTFIX (ranking) — troca de `bestFieldScore` por `rankMatch`. Comandos não
 * têm aliases/breadcrumb curados — só `title` (tiers 5/4) e `description`
 * (tratada como keyword, tier 1). Isso corrige um caso concreto encontrado
 * na investigação do HOTFIX de ranking: o comando "Configurações" tinha a
 * palavra "sistema" na descrição ("Ir para Configurações do sistema"), o
 * que antes o fazia competir por posição na busca "sistema" com pesos livres
 * comparáveis aos de outros Providers; agora cai sempre no tier mais baixo
 * (keyword), nunca acima de um título exato/início em qualquer categoria.
 *
 * RBAC: cada comando usa `podeAcessar(role, rota)` — o MESMO guard de rota
 * usado por `RoleGuard`/`App.jsx` (mesmo padrão de `PagesProvider.js`) — um
 * comando só aparece se o usuário também conseguiria abrir aquela rota
 * direto.
 */
import { podeAcessar } from '@/lib/roles';
import { rankMatch } from '../rankMatch';

// PREMIUM DO PAINEL, 4ª rodada (2026-08-04) — pedido do usuário: remover 2
// comandos rápidos para o painel caber sem rolagem, com menos altura.
// Removidos "CRM" e "Configurações" (os 2 últimos da lista, por sugestão do
// próprio usuário) — nenhum dos dois fica inacessível pela Busca Global:
// ambos continuam indexados normalmente pelos providers de página
// (`PagesProvider.js`/`SettingsProvider.js`, via `routeTree.js`), que já
// cobrem a mesma rota. "Leads" (`/leads`) tem `aliases: ['CRM', 'Funil']` no
// `routeTree.js` — buscar "crm" continua encontrando a página, só não
// aparece mais como atalho fixo em "Comandos Rápidos" antes de digitar
// nada. O mesmo vale para "Configurações" (`/configuracoes`, indexado por
// `SettingsProvider.js`). Só o atalho estático some; a busca por texto não
// perde cobertura.
const COMMANDS = [
  { id: 'novo-paciente', title: 'Novo Paciente', description: 'Abrir Pacientes para cadastrar um novo paciente', route: '/pacientes', icon: 'UserCheck', category: 'Cadastro' },
  { id: 'novo-profissional', title: 'Novo Profissional', description: 'Abrir Profissionais para cadastrar uma nova profissional', route: '/cuidadoras', icon: 'Users', category: 'Cadastro' },
  { id: 'nova-escala', title: 'Nova Escala', description: 'Abrir Escala para lançar um novo plantão', route: '/escala', icon: 'Calendar', category: 'Cadastro' },
  { id: 'novo-contrato', title: 'Novo Contrato', description: 'Abrir Contratos para gerar um novo contrato', route: '/contratos', icon: 'FileSignature', category: 'Cadastro' },
  { id: 'financeiro', title: 'Financeiro', description: 'Ir para o Fluxo de Caixa', route: '/fluxo-caixa', icon: 'DollarSign', category: 'Navegação' },
  { id: 'dashboard', title: 'Dashboard', description: 'Ir para o Dashboard Gerencial', route: '/dashboard', icon: 'LayoutDashboard', category: 'Navegação' },
];

export const CommandsProvider = {
  id: 'comandos',
  label: 'Comandos',
  icon: 'Zap',

  async search(normalizedQuery, { role, limit = 10 } = {}) {
    return COMMANDS
      .filter((command) => podeAcessar(role, command.route))
      .map((command) => ({
        command,
        ...rankMatch(normalizedQuery, {
          title: command.title,
          keywords: [command.description],
        }),
      }))
      .filter((entry) => entry.tier > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(({ command, score }) => ({
        id: command.id,
        type: 'comandos',
        title: command.title,
        subtitle: `${command.category} · ${command.description}`,
        route: command.route,
        icon: command.icon,
        score,
      }));
  },

  /** Todos os comandos disponíveis pro role, sem filtro de texto — usado no estado inicial (Ctrl+K sem query, "Comandos rápidos"). */
  listAll(role) {
    return COMMANDS
      .filter((command) => podeAcessar(role, command.route))
      .map((command) => ({
        id: command.id,
        type: 'comandos',
        title: command.title,
        subtitle: `${command.category} · ${command.description}`,
        route: command.route,
        icon: command.icon,
      }));
  },
};

export default CommandsProvider;

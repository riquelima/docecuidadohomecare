// iopsScope.js — Missao 005 (Agent OS Foundation).
//
// Escopo de permissao do IOPS, expresso via `agent-os-core/permissionModel`.
// ESPELHO DELIBERADO das API Rules reais das migrations 219-221
// (`apps/pocketbase/pb_migrations`) — a fonte de verdade de acesso continua
// sendo o banco; isto e uma segunda camada de enforcement no lado do
// codigo (fecha o gap G-11, `docs/ai/GAPS-DEPENDENCIES-RISKS.md` §6).
//
// Qualquer mudanca de escopo real do IOPS (nova collection de leitura, nova
// collection de escrita) DEVE ser replicada aqui na mesma migration/PR que
// altera a rule do banco — documentado explicitamente em
// `docs/ai/TOOL-REGISTRY.md`/`AGENT-GOVERNANCE.md` como uma dependencia de
// sincronizacao manual conhecida (nao automatizada nesta fundacao).
import { definirEscopo } from 'agent-os-core';

export const IOPS_ESCOPO = definirEscopo({
  // Leitura — migration 221 (mesmas 8 collections)
  atendimentos: ['read'],
  pacientes: ['read'],
  cuidadoras: ['read'],
  profissional_clientes: ['read'],
  turnos: ['read'],
  tipos_atendimento: ['read'],
  tipos_escala: ['read'],
  regras_escala: ['read'],
  // Fila de trabalho — migration 219 (leitura + atualizacao de status)
  agent_fila_analise: ['read', 'update'],
  // Auditoria — migrations 220/221. Write-once (nunca update/delete), MAS
  // migration 220 concede list+view (nao so create) a is_agente_iops no
  // banco real - necessario porque `processarItemFila` (iopsAgent.js) faz
  // `getFirstListItem` nesta collection para a checagem de idempotencia
  // (D-011, Missao 004) ANTES de criar uma nova decisao. Faltar 'read' aqui
  // e um mismatch com a rule real do banco (corrigido na Missao 006 -
  // achado durante a implementacao do teste de integracao IESC<->IOPS, ver
  // docs/ai/DECISIONS.md D-023: com o escopo antigo, TODA execucao real do
  // IOPS atraves do cliente protegido teria falhado nessa checagem).
  agent_decisoes_cobertura: ['read', 'create'],
  timeline_events: ['create'],
});

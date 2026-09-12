// iescScope.js — Missao 006 (Agent OS Foundation aplicada a um 2o agente).
//
// Escopo de permissao do IESC, expresso via `agent-os-core/permissionModel`.
// ESPELHO DELIBERADO das API Rules reais das migrations 222-225
// (`apps/pocketbase/pb_migrations`) — mesmo racional de `iopsScope.js`
// (Missao 005): a fonte de verdade de acesso continua sendo o banco, isto
// e uma segunda camada de enforcement no lado do codigo.
//
// Leitura identica ao escopo do IOPS (mesmas 8 collections) porque IESC,
// ao identificar uma lacuna parcial, REUTILIZA diretamente
// `carregarContexto`/`avaliarTurno` de `iopsAgent.js` — ver
// docs/ai/IESC-IOPS-INTEGRATION.md. Escrita e DISJUNTA da do IOPS: IESC
// nunca tem `agent_fila_analise`/`agent_decisoes_cobertura` no seu escopo
// (omissao deliberada — isolamento entre agentes, docs/ai/AGENT-
// GOVERNANCE.md).
import { definirEscopo } from 'agent-os-core';

export const IESC_ESCOPO = definirEscopo({
  // Leitura — migration 225 (mesmas 8 collections do IOPS, migration 221)
  atendimentos: ['read'],
  pacientes: ['read'],
  cuidadoras: ['read'],
  profissional_clientes: ['read'],
  turnos: ['read'],
  tipos_atendimento: ['read'],
  tipos_escala: ['read'],
  regras_escala: ['read'],
  // Auditoria exclusiva do IESC — migration 224/225 (somente leitura para
  // a propria checagem de idempotencia + insercao, write-once)
  agent_analises_escala: ['read', 'create'],
  timeline_events: ['create'],
  // Missao 008 (achado real, GATE 2 do piloto E2E) - `agent_gatilho_iesc`
  // (migration 227, Missao 007, Etapa 6) NUNCA foi adicionada a este
  // escopo quando o trigger/modo FILA foi construido - o Client Guard
  // negava (fail-closed, corretamente) toda leitura/atualizacao real desse
  // job pelo proprio IESC, mesmo a API Rule do banco (migration 227) ja
  // permitindo. Invisivel nos testes da Missao 007 porque
  // `queue.test.js`/`iescIndex` testam a logica de fila com um `pb` mock
  // sintetico, nunca atraves do Client Guard real de ponta a ponta contra
  // esta collection especifica - mesma classe de achado que D-023 (Missao
  // 006, mesmo padrao: nova collection, escopo de codigo esquecido).
  // Corrigido espelhando exatamente a API Rule real (leitura + atualizacao
  // de status/attempt_count/processed_at pelo proprio consumidor da fila;
  // create permanece exclusiva do pb_hook produtor, nunca do processo
  // IESC). Ver docs/ai/DECISIONS.md D-036.
  agent_gatilho_iesc: ['read', 'update'],
});

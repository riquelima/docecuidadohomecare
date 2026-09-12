// agentCredentialsCatalog.js — Missao 016 (Agent Identity Foundation),
// secao 4 (TECHNICAL ACCOUNTS).
//
// Popula o catalogo generico de `agent-os-core::agentCredentials` com os
// NOMES das variaveis de ambiente de cada conta tecnica ja conhecida
// (IOPS/IESC/ICON/IPAD/ICRM) — nunca o valor. Arquivo NOVO e independente:
// NAO importa nem altera `index.js` (bootstrap do IOPS), `iescIndex.js`,
// `iconIndex.js`, `ipadIndex.js` ou `icrmIndex.js` — nenhum bootstrap
// precisa ser tocado para que o catalogo exista, o que preserva a
// garantia de "zero mudanca funcional" em qualquer um dos processos
// reais.
//
// DISCOVERY registrado aqui (fato, nao recomendacao — ver
// docs/ai/AGENT-CREDENTIALS.md secao "Segredos"): `apps/pocketbase/.env`
// (real, gitignored, nao versionado) contem valores para
// `AGENT_IOPS_TECH_PASSWORD`/`AGENT_IESC_TECH_PASSWORD`, mas NENHUMA
// variavel `AGENT_*_TECH_EMAIL` foi encontrada em nenhum `.env` real
// varrido nesta missao, e `AGENT_ICON_TECH_*`/`AGENT_IPAD_TECH_*`/
// `AGENT_ICRM_TECH_*` (email ou senha) nao existem em nenhum arquivo
// `.env` real — consistente com PD-39 (Missao 015)/PD-46 (Missao 018): a
// conta tecnica desses agentes nunca foi provisionada. Missao 019 registra
// mais uma pendencia da mesma natureza (ver docs/ai/DECISIONS.md, nova PD
// desta missao) — mecanismo generico implementado, provisionamento
// operacional pendente.
import { registrarContaTecnica } from 'agent-os-core';
import { IOPS_AGENT_ID } from './iopsFoundation.js';
import { IESC_AGENT_ID } from './iescFoundation.js';
import { ICON_AGENT_ID } from './iconFoundation.js';
import { IPAD_AGENT_ID } from './ipadFoundation.js';
import { ICRM_AGENT_ID } from './icrmFoundation.js';

/**
 * Registra (idempotente) as contas tecnicas conhecidas no catalogo
 * generico. Chamar mais de uma vez e seguro — `registrarContaTecnica` so
 * atualiza o indice descritivo, nunca lanca por reentrada.
 */
export function registrarContasTecnicasConhecidas() {
  registrarContaTecnica(IOPS_AGENT_ID, {
    techEmailVar: 'AGENT_IOPS_TECH_EMAIL',
    techPasswordVar: 'AGENT_IOPS_TECH_PASSWORD',
  });
  registrarContaTecnica(IESC_AGENT_ID, {
    techEmailVar: 'AGENT_IESC_TECH_EMAIL',
    techPasswordVar: 'AGENT_IESC_TECH_PASSWORD',
  });
  registrarContaTecnica(ICON_AGENT_ID, {
    techEmailVar: 'AGENT_ICON_TECH_EMAIL',
    techPasswordVar: 'AGENT_ICON_TECH_PASSWORD',
  });
  // Missao 018 (IPAD Foundation) — mesmo padrao, nunca reutiliza o nome de
  // variavel de outro agente (Network Identity propria, enunciado secao 3).
  registrarContaTecnica(IPAD_AGENT_ID, {
    techEmailVar: 'AGENT_IPAD_TECH_EMAIL',
    techPasswordVar: 'AGENT_IPAD_TECH_PASSWORD',
  });
  // Missao 019 (ICRM Foundation) — mesmo padrao, nunca reutiliza credenciais
  // de IOPS/IESC/ICON/IPAD/IWA (enunciado secao 3).
  registrarContaTecnica(ICRM_AGENT_ID, {
    techEmailVar: 'AGENT_ICRM_TECH_EMAIL',
    techPasswordVar: 'AGENT_ICRM_TECH_PASSWORD',
  });
}

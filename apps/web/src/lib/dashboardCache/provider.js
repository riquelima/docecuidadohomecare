/**
 * dashboardCache/provider.js — TASK-DASH-002
 * Consolidação Definitiva da Plataforma Oficial de Dashboards.
 *
 * Camada de abstração de cache do Dashboard. Define o CONTRATO oficial e
 * expõe o provider ATIVO. Qualquer serviço do domínio Dashboard
 * (hoje: dashboardService.js) deve depender EXCLUSIVAMENTE deste arquivo —
 * nunca de `memoryProvider.js` (ou de uma futura `redisProvider.js`)
 * diretamente.
 *
 * Contrato (Provider):
 *   get(chave: string): any | null
 *   set(chave: string, valor: any, ttlMs: number): void
 *   del(chave: string): void
 *   clear(): void
 *
 * Troca futura para Redis (fora do escopo desta TASK — apenas preparação de
 * arquitetura): criar `redisProvider.js` implementando exatamente o mesmo
 * contrato acima e alterar SOMENTE a importação/atribuição abaixo. Nenhum
 * consumidor precisa mudar uma única linha.
 */

import { memoryProvider } from './memoryProvider.js';

/** Provider de cache atualmente ativo no sistema. */
export const provider = memoryProvider;

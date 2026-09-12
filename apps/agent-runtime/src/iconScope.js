// iconScope.js — Missao 015 (ICON Foundation).
//
// Escopo de permissao do ICON, expresso via `agent-os-core/permissionModel`
// — mesmo padrao de `iescScope.js` (Missao 006)/`iopsScope.js` (Missao
// 005): espelho deliberado das API Rules reais do banco, como uma segunda
// camada de enforcement no lado do codigo (a fonte de verdade continua
// sendo o banco).
//
// LEAST PRIVILEGE (enunciado, secao 6/10): somente LEITURA, somente nas
// collections do dominio Contratos/Aditivos/Reajustes/Documento Vivo
// confirmadas por leitura direta das migrations (DISCOVERY da Missao 015):
//   - `contratos`              (migration 006, campos ampliados na 056)
//   - `contrato_aditivos`      (migration 083)
//   - `reajustes_contratos`    (migration 004/007 area)
//   - `planos_assistenciais`   (migration 008)
//   - `contratos_documento`            (migration 099, migrado para SDP na 152)
//   - `contratos_documento_versoes`    (migration 100)
//
// DELIBERADAMENTE AUSENTES (nao no escopo do ICON): `pacientes`/`clientes`
// — ICON nunca precisa ler o cadastro completo de paciente/cliente para
// autorizar acesso a um contrato; a checagem de "este contrato pertence a
// este paciente" e feita comparando o `paciente_id` JA PRESENTE no proprio
// registro de `contratos` com o `id` da identidade resolvida pela ISA
// (`iconAuthorization.js`) — nunca abrindo uma segunda consulta a
// `pacientes`. Omissao deliberada, nao esquecimento (mesmo racional de
// `iescScope.js`: "isolamento entre agentes").
import { definirEscopo } from 'agent-os-core';

export const ICON_ESCOPO = definirEscopo({
  contratos: ['read'],
  contrato_aditivos: ['read'],
  reajustes_contratos: ['read'],
  planos_assistenciais: ['read'],
  contratos_documento: ['read'],
  contratos_documento_versoes: ['read'],
});

// isaSessionBootstrap.js — Missao 025 (ISA Conversational Runtime +
// Session Real). Unico ponto que le variaveis de ambiente para
// autenticar o cliente PocketBase de SESSAO da ISA — mesma disciplina de
// concentracao ja aplicada em `isaNluBootstrap.js` (Missao 024): nenhum
// outro modulo desta missao le `process.env` diretamente.
//
// Reusa `pocketbaseClientOverride.js::criarClienteAgente` (Missao 006,
// generico, ja usado pelo IESC) — nenhum cliente PocketBase novo e
// inventado. Credenciais: `AGENT_ISA_TECH_EMAIL`/`AGENT_ISA_TECH_PASSWORD`
// (conta tecnica `agente:isa`, migrations 231/232) + `POCKETBASE_URL` (ja
// compartilhada por todos os agentes).
//
// Ausencia de qualquer uma das 3 variaveis e um estado SEGURO e ESPERADO
// (`{configurado: false}`, nunca lanca) — mesma decisao de
// `isaNluBootstrap.js`: a sessao conversacional persistida e
// infraestrutura OPCIONAL nesta missao (nenhum processo em producao a usa
// automaticamente ainda — enunciado geral: "nenhum processo novo em
// producao nesta missao", mesma nota ja registrada por
// `apiChannelAdapter.js` desde a Missao 012).
import { criarClienteAgente } from '../pocketbaseClientOverride.js';

export const NOME_VAR_EMAIL = 'AGENT_ISA_TECH_EMAIL';
export const NOME_VAR_PASSWORD = 'AGENT_ISA_TECH_PASSWORD';

export function configurarClienteSessaoIsaSeDisponivel(source = process.env) {
  const obrigatorias = ['SUPABASE_URL', NOME_VAR_EMAIL, NOME_VAR_PASSWORD];
  const faltando = obrigatorias.filter((k) => !source[k]);
  if (!source.SUPABASE_PUBLISHABLE_KEY && !source.SUPABASE_ANON_KEY) {
    faltando.push('SUPABASE_PUBLISHABLE_KEY');
  }
  if (faltando.length > 0) {
    return { configurado: false, motivo: `variaveis ausentes: ${faltando.join(', ')}` };
  }
  const { pb, ensureAuthenticated } = criarClienteAgente({ techEmailVar: NOME_VAR_EMAIL, techPasswordVar: NOME_VAR_PASSWORD });
  return { configurado: true, pb, ensureAuthenticated };
}

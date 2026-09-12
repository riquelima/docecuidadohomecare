#!/usr/bin/env node
// isaRealPilotCli.mjs — Missão 033 (ISA Real Pilot / API Bootstrap),
// adaptado de `pilotCli.mjs` (Missão 032) para o ambiente REAL (não
// descartável) do responsável do projeto — mesma interface, mesma
// disciplina, apontando para `isaRealApiBootstrap.mjs` em vez de
// `pilotBootstrap.mjs`.
//
// NÃO é um caminho de execução paralelo: este arquivo só (1) sobe o MESMO
// `bootstrapRealApi()` (que por sua vez usa
// `iniciarServidorApiConversacional`, o servidor HTTP REAL de produção) —
// e (2) envia cada mensagem digitada como um POST HTTP real para
// `/api/isa/message`, exatamente como qualquer outro canal API faria.
// Nenhuma chamada direta a isaCore.js/isaOrchestration.js acontece aqui.
//
// GUARDAS DE SEGURANÇA (por desenho, não apenas por configuração):
//   - `bootstrapRealApi()` recusa-se a rodar se POCKETBASE_URL não for
//     loopback (127.0.0.1/localhost) — nunca aponta para um host de rede
//     externo/produção pública, mesmo por engano.
//   - O servidor HTTP só escuta em 127.0.0.1 (Missão 033) — nunca exposto
//     externamente por este script.
//   - Este CLI NUNCA expõe token/credenciais na tela.
//   - CORRECAO DE REGISTRO (Missao 046B): ate esta missao, este item
//     dizia "só resultados de LEITURA (o adapter conversacional não
//     expõe nenhuma ação de escrita de negócio)" — FALSO desde a
//     Missao 042 (Gate 5, escrita real via tool direta) e a Missao 045
//     (primeira escrita real via ESTE CLI, conversacional). O adapter
//     expoe hoje um conjunto LIMITADO e GOVERNADO de capabilities de
//     escrita (aprovacao/policy/idempotencia — ver
//     docs/ai/ISA-GOVERNED-WRITE.md); operacoes criticas continuam
//     protegidas pelas mesmas camadas de governanca. Este CLI segue
//     sendo ambiente de DESENVOLVIMENTO/PILOTO, conectado ao
//     PocketBase REAL (dados reais), nunca producao publica.
//   - A identidade do usuário piloto é SEMPRE explícita (nunca inferida) —
//     selecionada no início da sessão, uma vez, mostrada em todo prompt.
//   - O `sessionId` de continuidade de conversa NUNCA é digitado pelo
//     usuário — é sempre o valor DEVOLVIDO pelo turno anterior (achado
//     desta missão: um sessionId arbitrário digitado pelo chamador nunca
//     é aceito como chave — ver isaSession.js — o que é o comportamento
//     CORRETO de isolamento, não um bug; um CLI ingênuo que deixasse o
//     usuário digitar um sessionId à mão pareceria "quebrado" por reação
//     a essa proteção).
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { bootstrapRealApi } from './isaRealApiBootstrap.mjs';

const IDENTIDADES_PILOTO = {
  '1': { tipo: 'colaborador', id: 'william-pilot', nome: 'William (responsável do projeto)' },
  '2': { tipo: 'colaborador', id: 'piloto-convidado', nome: 'Usuário convidado do piloto' },
};

function linha(msg = '') { stdout.write(msg + '\n'); }

async function escolherIdentidade(rl, perguntar) {
  linha('');
  linha('=== Piloto ISA (Missão 032) — seleção de identidade (§3, obrigatório) ===');
  linha('  1) William (responsável do projeto) [padrão]');
  linha('  2) Usuário convidado do piloto');
  const resp = ((await perguntar('Selecione [1]: ')) || '1').trim() || '1';
  const identidade = IDENTIDADES_PILOTO[resp] || IDENTIDADES_PILOTO['1'];
  linha(`Identidade confirmada: ${identidade.nome} (tipo=${identidade.tipo}, id=${identidade.id})`);
  return identidade;
}

// Missão 036 (Response Delivery Integrity): até esta missão, este CLI só
// lia `r.mensagem` e `r.pendencias` — os demais baldes que
// `isaConversationalApi.js` já calculava (`naoEncontrados`/`negados`/
// `errors`/`ambiguidades`, Missão 036, seção 2) nunca eram lidos aqui,
// então mesmo depois de o canal/API passarem a preservar a frase de
// negócio (`mensagemNegocio`, Missão "035 - Correção Final"), o piloto
// real continuava sem exibi-la para um resultado NAO_ENCONTRADO/NEGADO/
// AMBIGUIDADE. `formatarItem` é a ÚNICA função que decide como um item
// vira texto — reusada por todos os baldes, nunca uma formatação
// duplicada por tipo. Nunca imprime `dados`/`erro` bruto de tool — só os
// campos já seguros que a API devolve (`motivo`/`mensagemNegocio`, ver
// `channelResponse.js::extrairCamposSeguros`).
function formatarItem(item) {
  if (!item) return '(item vazio)';
  if (item.mensagemNegocio) return item.mensagemNegocio;
  if (item.motivo) return item.motivo;
  if (item.erro) return item.erro.mensagem || item.erro.nome || 'erro tecnico sem detalhe';
  return `${item.dominio || '-'}/${item.agentId || '-'}`;
}

function formatarResposta(json) {
  const r = json.response || {};
  const linhas = [];
  linhas.push(`  status=${json.status}  tipo=${r.tipo || '-'}  turn=${json.turn}  sessionId=${json.sessionId}`);
  if (json.novaSessao) linhas.push(`  (nova sessão — motivo: ${json.motivoNovaSessao || 'primeira mensagem'})`);
  linhas.push(`  ${r.mensagem || '(sem mensagem)'}`);
  if (Array.isArray(r.pendencias) && r.pendencias.length) {
    for (const p of r.pendencias) linhas.push(`  pendência: ${formatarItem(p)}`);
  }
  if (Array.isArray(json.naoEncontrados) && json.naoEncontrados.length) {
    for (const item of json.naoEncontrados) linhas.push(`  não encontrado: ${formatarItem(item)}`);
  }
  if (Array.isArray(json.negados) && json.negados.length) {
    for (const item of json.negados) linhas.push(`  negado: ${formatarItem(item)}`);
  }
  if (Array.isArray(json.errors) && json.errors.length) {
    for (const item of json.errors) linhas.push(`  erro: ${formatarItem(item)}`);
  }
  if (Array.isArray(json.ambiguidades) && json.ambiguidades.length) {
    for (const item of json.ambiguidades) linhas.push(`  ambiguidade: ${formatarItem(item)}`);
  }
  linhas.push(`  correlationId=${json.correlationId}  auditId=${json.auditRef?.auditId || '-'}`);
  return linhas.join('\n');
}

async function main() {
  // CORRECAO DE REGISTRO (Missao 034, Problema B): ate esta missao, esta
  // linha dizia "Subindo ambiente ISOLADO do piloto (nunca o banco
  // real)..." — FALSO. `bootstrapRealApi()` (isaRealApiBootstrap.mjs,
  // Missao 033, comentario de topo daquele arquivo) roda DELIBERADAMENTE
  // contra o PocketBase REAL do responsavel do projeto ("ambiente base",
  // nao producao publica) — a unica guarda e POCKETBASE_URL ser loopback,
  // nunca uma verificacao de "banco isolado". `pilotBootstrap.mjs`
  // (Missao 032) e que usa um `pb_data_pilot` isolado — este arquivo NAO
  // usa aquele bootstrap. A mensagem abaixo reflete o que o CODIGO de
  // fato faz, lendo o mesmo POCKETBASE_URL que `bootstrapRealApi` usa
  // (nunca um texto fixo) — a seguranca real aqui e a GOVERNANCA de
  // escrita (aprovacao/policy/idempotencia, ver
  // docs/ai/ISA-GOVERNED-WRITE.md e o cabecalho deste arquivo), nao
  // isolamento de banco nem ausencia de escrita (CORRECAO DE REGISTRO,
  // Missao 046B — ver bloco de guardas de seguranca acima).
  const pocketbaseUrlConfigurado = process.env.POCKETBASE_URL || '(POCKETBASE_URL nao definido)';
  linha('Subindo ambiente REAL do piloto — conecta no PocketBase REAL (dados reais).');
  linha(`  POCKETBASE_URL=${pocketbaseUrlConfigurado}`);
  linha('  Capabilities de escrita LIMITADAS e GOVERNADAS (aprovacao/policy/idempotencia) sao expostas por este CLI — operacoes criticas continuam protegidas (ver docs/ai/ISA-GOVERNED-WRITE.md e docs/ai/PILOT-ENVIRONMENT.md).');
  // usarResolucaoContextual (ISA-058, Frente B): mesmo padrao aditivo
  // ja aplicado em isaRealApiBootstrap.mjs -- este CLI e quem de fato
  // chama bootstrapRealApi() em uso real/interativo, entao precisa da
  // MESMA via de override por variavel de ambiente, nao so o bootstrap
  // em si (que so le a env var quando invocado diretamente por si
  // proprio, nunca quando importado como funcao por outro script).
  const { server, tokensValidos } = await bootstrapRealApi({
    apiPort: Number(process.env.PILOT_CLI_API_PORT) || 8094,
    usarResolucaoContextual: process.env.ISA_REAL_PILOT_USAR_RESOLUCAO_CONTEXTUAL === 'true',
  });
  const BASE = `http://127.0.0.1:${Number(process.env.PILOT_CLI_API_PORT) || 8094}`;
  const TOKEN = tokensValidos[0];

  const rl = createInterface({ input: stdin, output: stdout });
  let stdinFechado = false;
  rl.on('close', () => { stdinFechado = true; });
  function perguntar(prompt) {
    return new Promise((resolve) => {
      if (stdinFechado) return resolve(null);
      rl.question(prompt).then(resolve);
      rl.once('close', () => resolve(null));
    });
  }

  const identidade = await escolherIdentidade(rl, perguntar);

  let sessionId = null; // NUNCA setado pelo usuário — só pelo valor devolvido pelo servidor.
  linha('');
  linha('Pronto. Digite mensagens em linguagem natural (ex.: "mostre a proposta X").');
  linha('Comandos: /nova (encerra o contexto e começa uma sessão nova) · /sair (encerra o CLI) · /ajuda');
  linha('Lembrete: ambiente de DESENVOLVIMENTO/PILOTO, conectado ao PocketBase REAL (dados reais) — existem capabilities de escrita LIMITADAS e GOVERNADAS (aprovação/policy/idempotência); operações críticas continuam protegidas; nunca produção pública.');
  linha('');

  for (;;) {
    if (stdinFechado) break;
    const resposta = await perguntar(`[${identidade.nome} > ] `);
    if (resposta === null) break;
    const texto = resposta.trim();
    if (!texto) continue;
    if (texto === '/sair') break;
    if (texto === '/ajuda') {
      linha('Comandos: /nova, /sair, /ajuda. Qualquer outro texto é enviado como mensagem à ISA.');
      continue;
    }
    if (texto === '/nova') {
      // CORRECAO DE REGISTRO (Missao 046B, achado da Missao 046A): ate
      // esta missao, `/nova` so zerava a variavel LOCAL `sessionId` —
      // nenhuma requisicao era enviada ao servidor. Como
      // `resolverSessao` (isaSession.js) reutiliza por identidade
      // (channel+actorId) quando nenhum `sessionId` e informado, a
      // proxima mensagem continuava caindo na MESMA sessao ativa no
      // servidor (turnCount preservado) — LOCAL RESET nunca era SERVER
      // RESET. Agora, se existir um `sessionId` conhecido, `/nova`
      // primeiro pede o reset real (`{action:'reset', sessionId}`,
      // `isaConversationalApi.js::processarAcaoDeSessao` ->
      // `isaSession.js::resetarSessao` — encerra a sessao antiga e cria
      // uma nova, ja auditado desde a Missao 012/026) antes de limpar o
      // ponteiro local. Se o reset falhar (sessao ja expirada/nao
      // encontrada, erro de transporte, timeout), o CLI NUNCA trava —
      // avisa e segue limpando o estado local exatamente como antes
      // desta correcao (fallback identico ao comportamento previo).
      if (sessionId) {
        const sessionIdParaReset = sessionId;
        const controleReset = new AbortController();
        const timeoutResetId = setTimeout(() => controleReset.abort(), 20000);
        try {
          const respReset = await fetch(`${BASE}/api/isa/message`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
            // `identity` e OBRIGATORIO aqui: sem ele, `resolverIdentidade`
            // nao confirma a identidade do chamador, `actorId` vira
            // `null` e `obterSessaoDoDono` (checagem de posse,
            // anti-enumeracao) rejeita como "sessao nao encontrada"
            // mesmo para o DONO real da sessao — a mesma `identidade`
            // usada em toda mensagem normal deste CLI.
            body: JSON.stringify({ action: 'reset', sessionId: sessionIdParaReset, identity: identidade }),
            signal: controleReset.signal,
          });
          if (respReset.ok) {
            linha('Sessão anterior encerrada no servidor (reset real) — a próxima mensagem inicia uma sessão nova.');
          } else {
            const corpoErro = await respReset.json().catch(() => null);
            linha(`Aviso: reset server-side não confirmado (status ${respReset.status}${corpoErro && corpoErro.response && corpoErro.response.mensagem ? ` — ${corpoErro.response.mensagem}` : ''}) — contexto local limpo mesmo assim.`);
          }
        } catch (erro) {
          if (erro.name === 'AbortError') {
            linha('Aviso: reset server-side não respondeu em 20s — contexto local limpo mesmo assim.');
          } else {
            linha(`Aviso: falha ao contatar o servidor para reset (${erro.message}) — contexto local limpo mesmo assim.`);
          }
        } finally {
          clearTimeout(timeoutResetId);
        }
      }
      sessionId = null;
      linha('Contexto de sessão local limpo — a próxima mensagem inicia uma sessão nova no servidor.');
      continue;
    }

    const corpo = {
      message: texto,
      channel: 'internal',
      identity: identidade,
      correlationId: `pilotcli-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    };
    if (sessionId) corpo.sessionId = sessionId;

    const controle = new AbortController();
    const timeoutId = setTimeout(() => controle.abort(), 20000);
    try {
      const resp = await fetch(`${BASE}/api/isa/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${TOKEN}` },
        body: JSON.stringify(corpo),
        signal: controle.signal,
      });
      const json = await resp.json();
      sessionId = json.sessionId || sessionId; // continuidade real: sempre o valor DEVOLVIDO.
      linha(formatarResposta(json));
    } catch (erro) {
      if (erro.name === 'AbortError') {
        linha('  [timeout] a ISA nao respondeu em 20s — ver §6 (timeout de provider/pipeline).');
      } else {
        linha(`  [erro de transporte] ${erro.message}`);
      }
    } finally {
      clearTimeout(timeoutId);
    }
    linha('');
  }

  rl.close();
  linha('Encerrando servidor do piloto...');
  await new Promise((resolve) => { server.close(() => resolve()); setTimeout(resolve, 1500); });
  linha('Encerrado.');
  process.exit(0);
}

main().catch((erro) => {
  linha(`[fatal] ${erro.message}`);
  process.exit(1);
});

// iwaHandoffAlert.js — Missao 029 (P0 Hardening, RT-002).
//
// Fecha o achado da Missao 028A: `iwaHandoff.js` (Missao 014) abre um
// registro de handoff, mas nao existia NENHUMA infraestrutura real de
// notificacao — um handoff pendente so era visivel a um humano que
// consultasse `listarHandoffs()`/`obterHandoff()` ativamente. Isso torna
// o HITL efetivamente decorativo como controle de seguranca (RT-002,
// ALTO, ARCHITECTURAL-RISKS.md).
//
// DECISAO DE DESENHO (auditoria confirmou: nenhuma infraestrutura real de
// notificacao existe em nenhum lugar do repositorio — sem nodemailer,
// sem SDK de Slack, sem servico de e-mail/SMS/push. `ARCHITECTURAL-
// RISKS.md`/`SECURITY-ARCHITECTURAL-REVIEW.md` §8 ja confirmaram essa
// ausencia). Por isso, esta missao cria a CAMADA MINIMA necessaria
// (enunciado, secao 1, "caso nenhuma infraestrutura real existente seja
// adequada: criar somente a camada minima necessaria e documentar
// limitacoes") em vez de reaproveitar algo que nao existe: um dispatcher
// de webhook HTTP generico, no MESMO padrao ja em producao de
// `whatsappProvider.js::enviarMensagem` (fetchImpl sempre injetavel,
// nunca um SDK novo, nunca uma dependencia nova de pacote). Um webhook
// generico pode apontar para Slack (Incoming Webhook), um endpoint de
// e-mail-via-webhook, ou o n8n ja citado como integracao futura no
// AGENTS.md do projeto — sem acoplar este modulo a nenhum provedor
// especifico.
//
// GARANTIAS (nunca violadas por este modulo):
//   1. NUNCA aprova nada — apenas notifica que um humano precisa agir.
//      Nenhuma linha aqui concede execucao de acao nem eleva autonomia
//      de nenhum agente (mesma garantia ja documentada em
//      `iwaHandoff.js`).
//   2. NUNCA lanca — falha de rede/timeout no envio do alerta e um
//      resultado ESPERADO (`STATUS_ALERTA.FALHA`), nunca uma excecao que
//      poderia interromper o fluxo de resposta ao usuario. A resposta ao
//      usuario (`enviarRespostaSaida`, whatsappChannelAdapter.js) SEMPRE
//      acontece independentemente do resultado do alerta.
//   3. Payload do alerta e deliberadamente minimo e nao-sensivel — mesma
//      disciplina de `channelAudit.js`: nunca inclui `contextoTransferido`
//      nem qualquer dado de negocio, apenas metadados de roteamento
//      (handoffId, correlationId, agentId, motivo, prioridade, canal,
//      criadoEm).
//   4. Sem retry/backoff automatico (fora de escopo do P0 — ver
//      `docs/ai/HUMAN-HANDOFF-OPERATIONS.md` "Limitacoes conhecidas").
//   5. `fetchImpl` e SEMPRE injetavel (default `globalThis.fetch`) —
//      nunca chamado de verdade em teste, mesmo padrao de
//      `whatsappProvider.js`/`whatsappChannelAdapter.js`.
export const STATUS_ALERTA = Object.freeze({
  NAO_CONFIGURADO: 'NAO_CONFIGURADO',
  ENVIADO: 'ENVIADO',
  FALHA: 'FALHA',
});

/**
 * Monta o payload do alerta — allowlist fechada de campos, nunca
 * `contextoTransferido` nem qualquer dado de negocio (mesma disciplina
 * de nao-vazamento de `channelAudit.js`/`isaAudit.js`).
 */
function montarPayloadAlerta(handoff) {
  return {
    handoffId: handoff.handoffId,
    correlationId: handoff.correlationId,
    agentId: handoff.agentId || null,
    motivo: handoff.motivo,
    prioridade: handoff.prioridade,
    canal: handoff.canal,
    criadoEm: handoff.criadoEm,
  };
}

/**
 * Cria um dispatcher de alerta de handoff. `config`:
 *   webhookUrl — URL HTTP para onde o alerta e enviado via POST JSON. Sem
 *                ela, `enviar()` SEMPRE retorna NAO_CONFIGURADO sem
 *                tentar nenhuma chamada de rede (fail-safe, nunca lanca).
 *   fetchImpl  — injetavel (default `globalThis.fetch`) — nunca chamado
 *                em teste.
 *   timeoutMs  — default 5000ms; aborta a chamada via AbortController
 *                (mesmo padrao de timeout ja usado em `isaWorkflowEngine.js`
 *                para chamadas de tool).
 */
export function criarDispatcherAlertaHandoff(config = {}) {
  const { webhookUrl = null, fetchImpl = globalThis.fetch, timeoutMs = 5000 } = config;

  async function enviar(handoff) {
    if (!handoff || !handoff.handoffId) {
      throw new Error('iwaHandoffAlert.enviar: handoff valido (com handoffId) e obrigatorio');
    }
    if (!webhookUrl) {
      return Object.freeze({
        status: STATUS_ALERTA.NAO_CONFIGURADO,
        detalhe: 'nenhum webhook de alerta configurado (AGENT_HANDOFF_ALERT_WEBHOOK_URL ausente)',
      });
    }
    const payload = montarPayloadAlerta(handoff);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resposta = await fetchImpl(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      if (!resposta || !resposta.ok) {
        return Object.freeze({
          status: STATUS_ALERTA.FALHA,
          detalhe: `http ${resposta ? resposta.status : 'sem resposta'}`,
        });
      }
      return Object.freeze({ status: STATUS_ALERTA.ENVIADO, detalhe: null });
    } catch (erro) {
      // Nunca relanca — falha de alerta jamais pode interromper o fluxo
      // de resposta ao usuario (garantia 2 do cabecalho deste arquivo).
      return Object.freeze({
        status: STATUS_ALERTA.FALHA,
        detalhe: erro && erro.message ? erro.message : String(erro),
      });
    } finally {
      clearTimeout(timer);
    }
  }

  return Object.freeze({ enviar, _configurado: Boolean(webhookUrl) });
}

/**
 * Atalho de producao: constroi o dispatcher a partir de
 * `process.env.AGENT_HANDOFF_ALERT_WEBHOOK_URL` (OPCIONAL — nunca
 * obrigatoria em `env.js`, para nao quebrar nenhum ambiente/teste
 * existente que nao configure alerta). Ausente => dispatcher sempre
 * NAO_CONFIGURADO, nunca lanca.
 */
export function dispatcherAlertaDeEnv(source = process.env) {
  return criarDispatcherAlertaHandoff({ webhookUrl: source.AGENT_HANDOFF_ALERT_WEBHOOK_URL || null });
}

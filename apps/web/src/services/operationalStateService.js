/**
 * operationalStateService.js — TASK-ARCH-002 (Service Boundary Enforcement)
 *
 * Fachada pública única do `operationalStateEngine` (Motor de Estado
 * Operacional) para consumo por UI (Pages/Components), Hooks e Workflow.
 *
 * Consumidores devem importar exclusivamente daqui — nunca de
 * `@/lib/operationalStateEngine` diretamente.
 *
 * ── R4.1 (reestruturação 2026-09, Fase 3) ────────────────────────────────
 *
 * Até aqui este arquivo era uma linha — `export * from
 * '@/lib/operationalStateEngine'` — e portanto uma fachada VAZIA: resolvia o
 * eixo de CAMADA (a UI deixou de importar `lib/`) sem resolver o eixo R4.1
 * (o IO continuava dentro do engine). `docs/governanca/ENGINE_BOUNDARIES.md`
 * registra o padrão: cinco services eram só `export *`, e era por isso que a
 * dívida de pureza não tinha para onde ir.
 *
 * `alterarEstadoAtendimento` era a ÚNICA função do `validator.js` que tocava
 * o banco (3 linhas: o `import pb`, um `getOne` e um `update`). Ela foi
 * movida para cá inteira. O engine voltou a ser o que o contrato diz que ele
 * é — regra pura, sem persistência — e este service passou a ter corpo.
 *
 * O que NÃO mudou: a assinatura, o formato de retorno
 * (`{ permitido, codigo, motivo, avisos }`), a ordem das validações, os
 * eventos publicados e o log. É relocação, não reescrita.
 *
 * Escopo deliberadamente estreito: `resolver.js` (leitura de catálogo com
 * cache de módulo) e `alterarEstadoPaciente` (aposentada no CICLO 25, sem IO
 * e sem chamador) NÃO foram tocados — ver ENGINE_BOUNDARIES.md, item 4.
 */
import pb from '@/lib/pocketbaseClient';
import { eventBus, atendimentoFinalizado, escalaCancelada } from '@/lib/domainEvents';
import {
  resolverEstadoAtendimento,
  avaliarPermissao,
  resultadoPermitido,
  resultadoBloqueado,
  criarAviso,
  logOperacao,
  logAviso,
} from '@/lib/operationalStateEngine';

export * from '@/lib/operationalStateEngine';

/**
 * Altera o estado de UM atendimento, com validação de catálogo, invariantes
 * de ciclo de vida (ADR-LIFECYCLE-001) e publicação de evento de domínio.
 *
 * A DECISÃO continua no engine (`resolverEstadoAtendimento`,
 * `avaliarPermissao`); o que mora aqui é a persistência e o efeito.
 *
 * @param {string} atendimentoId
 * @param {string} novoEstado    — código do catálogo estados_atendimento
 * @param {string} [motivo]
 * @param {string} [operadorId]
 * @returns {Promise<{ permitido, codigo, motivo, avisos }>}
 */
export async function alterarEstadoAtendimento(atendimentoId, novoEstado, motivo, operadorId) {
  try {
    // 1. Validar que o novo estado existe no catálogo oficial.
    const estadoRecord = await resolverEstadoAtendimento(novoEstado);
    if (!estadoRecord || (estadoRecord.codigo === 'previsto' && novoEstado !== 'previsto')) {
      return resultadoBloqueado('OSE001', `Estado '${novoEstado}' não encontrado no catálogo estados_atendimento.`);
    }

    // 2. Carregar o atendimento para obter o estado anterior.
    const atendimento = await pb.collection('atendimentos').getOne(atendimentoId, { $autoCancel: false });
    const estadoAnterior = atendimento.estado || 'previsto';

    // 3. Invariante: atendimento finalizado nunca é reaberto (decisão de PO).
    if (estadoAnterior === 'finalizado') {
      return resultadoBloqueado('OSE001', 'Atendimento finalizado não pode ser reaberto — crie um novo atendimento.');
    }

    // 4. Não fazer nada se o estado não mudou.
    if (estadoAnterior === novoEstado) {
      return resultadoPermitido([
        criarAviso('OAW001', `Atendimento já está no estado '${novoEstado}' — nenhuma alteração realizada.`),
      ]);
    }

    // 4.1 LIFECYCLE-IMPLEMENTATION-001: usar o catálogo `estados_atendimento`
    // (migration 025) como ÚNICA porta de validação para cancelamento — a
    // flag `permite_cancelamento` já existe no catálogo desde antes deste
    // ADR (ex.: 'em_andamento' e 'glosado' têm permite_cancelamento:false),
    // mas `alterarEstadoAtendimento` nunca a consultava. Não é uma regra
    // nova: é a mesma regra já cadastrada no catálogo, agora efetivamente
    // aplicada — sem isso, um atendimento "em andamento" podia ser cancelado
    // pelo novo fluxo avulso, contradizendo o próprio catálogo que o ADR
    // elegeu como fonte única de verdade.
    if (novoEstado === 'cancelado') {
      const estadoAnteriorRecord = await resolverEstadoAtendimento(estadoAnterior);
      const { permitido, motivo: motivoBloqueio } = avaliarPermissao(estadoAnteriorRecord, 'cancelamento');
      if (!permitido) {
        return resultadoBloqueado('OSE001', motivoBloqueio || `Atendimento em '${estadoAnterior}' não pode ser cancelado.`);
      }
    }

    // 5. Atualizar banco. Reaproveita os 4 campos de auditoria já criados
    // pelo BUGFIX-003 (migration 172) — mesma convenção usada por
    // persistirSubstituicao (workflowExecutor.js).
    await pb.collection('atendimentos').update(atendimentoId, {
      estado:           novoEstado,
      origem_execucao:  'workflow',
      executado_por:    operadorId || 'sistema',
      executado_em:     new Date().toISOString(),
    }, { $autoCancel: false });

    // 6. Publicar evento de domínio (fire-and-forget) — reaproveita as
    // fábricas já existentes, nunca cria evento novo (ADR-LIFECYCLE-001 §3).
    if (novoEstado === 'finalizado') {
      eventBus.publish(atendimentoFinalizado({
        atendimentoId,
        pacienteId: atendimento.paciente_id,
        data:       atendimento.data,
        operadorId: operadorId || null,
      }));
    } else if (novoEstado === 'cancelado') {
      eventBus.publish(escalaCancelada({
        pacienteId: atendimento.paciente_id,
        periodo:    { inicio: atendimento.data, fim: atendimento.data },
        cancelados: 1,
        operadorId: operadorId || null,
      }));
    }

    logOperacao({
      operacao:  'alterarEstadoAtendimento',
      entidade:  atendimentoId,
      estado:    novoEstado,
      resultado: true,
      motivo:    motivo || `Alterado de '${estadoAnterior}' para '${novoEstado}'`,
    });

    return resultadoPermitido();

  } catch (err) {
    logAviso(`alterarEstadoAtendimento falhou para atendimento ${atendimentoId}`, { erro: err.message });
    return resultadoBloqueado('OSE001', `Erro ao alterar estado do atendimento: ${err.message}`);
  }
}

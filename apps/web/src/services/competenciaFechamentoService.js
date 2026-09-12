/**
 * competenciaFechamentoService.js
 * TASK-FIN-024 — fluxo oficial de fechamento da Competência.
 *
 * Responsabilidade EXCLUSIVA: orquestrar a transição EM_APURACAO/REABERTA →
 * FECHADA de forma auditável, condicionada à existência de um Snapshot
 * válido, íntegro e mais recente. NÃO cria nenhum engine novo — reutiliza
 * integralmente `competenciaEngine` (via `competenciaService.fechar`, que já
 * delega a decisão de transição a ele), `competenciaService` (persistência +
 * auditoria + evento) e `competenciaSnapshotService` (leitura e validação do
 * Snapshot já gerado em TASK-FIN-023). Nenhum cálculo financeiro ocorre
 * neste arquivo — nenhuma chamada a `faturamentoDiarioPaciente`,
 * `resolverCustoPlantao`, `resolverVinculoAtivo`, `financeiroAdapter`,
 * `competenciaApuracaoService` ou `competenciaResolverService` existe aqui.
 *
 * Fluxo:
 *   Competência → buscarUltimaVersao() → validarSnapshot() (estrutural +
 *   integridade) → competenciaService.fechar() → evento CompetenciaFechada
 *   (publicado pelo próprio competenciaService.fechar — nenhum outro
 *   evento é publicado por este módulo).
 *
 * Convenção de retorno: { ok:true, dados } | { ok:false, erro:{codigo,mensagem} }.
 */

import * as competenciaService from './competenciaService';
import { buscarUltimaVersao as buscarUltimoSnapshot, validarSnapshot as validarSnapshotPersistido } from './competenciaSnapshotService';
import { buscarConferencia } from './competenciaConferenciaService';
import { isUniqueConstraintViolation } from '@/lib/pbErrorMessage';
// Import estático (não dinâmico como em `competenciaService._transicionar`):
// `pocketbaseClient` não importa nenhum service, então não há ciclo — e a
// reivindicação acontece dentro de um caminho concorrente, onde um
// `await import()` por chamada é ruído desnecessário.
import pb from '@/lib/pocketbaseClient';

const { ESTADOS_COMPETENCIA } = competenciaService;

const _erro = (codigo, mensagem) => ({ ok: false, erro: { codigo, mensagem } });
const _ok   = (dados) => ({ ok: true, dados });

// Mesmos estados aceitos por competenciaSnapshotService para gerar um
// Snapshot — o fechamento herda a mesma janela: só faz sentido fechar uma
// Competência que já está em conferência (EM_APURACAO) ou foi reaberta para
// uma nova rodada (REABERTA). ABERTA (valor ainda fluido), FECHADA (já
// fechada) e CANCELADA (sem significado financeiro) são todas rejeitadas
// aqui pelo mesmo motivo.
const ESTADOS_FECHAVEIS = [ESTADOS_COMPETENCIA.EM_APURACAO, ESTADOS_COMPETENCIA.REABERTA];

/**
 * Executa o fechamento oficial de uma Competência.
 *
 * Pré-condições (todas obrigatórias — qualquer falha impede o fechamento,
 * sem exceção):
 *   1. Competência existe.
 *   2. Competência está em EM_APURACAO ou REABERTA.
 *   3. Existe ao menos um Snapshot gerado para a Competência.
 *   4. Se `snapshotId` for informado, ele precisa ser exatamente a versão
 *      mais recente (protege contra fechar com base num Snapshot antigo).
 *   5. O Snapshot é estruturalmente válido (`validarSnapshot` do engine).
 *   6. O Snapshot está íntegro (`validarIntegridade` do engine — hash confere).
 *   7. A Conferência não aponta inconsistência BLOQUEANTE (GAP-FECHAMENTO-001,
 *      CICLO 13) — integridade não é o mesmo que suficiência.
 *   8. Cada atendimento do Snapshot é reivindicado atomicamente
 *      (GAP-COMP-004, CICLO 17) — a pré-condição 7 é uma leitura, e leitura
 *      não resolve corrida.
 *
 * @param {string} competenciaId
 * @param {{ usuarioId?:string, motivo?:string, origem?:string, snapshotId?:string }} [opcoes]
 *   `snapshotId` é opcional — quando omitido, a versão mais recente é usada
 *   automaticamente. Quando informado, serve como proteção explícita contra
 *   fechar com base numa versão que não é mais a atual.
 * @returns {Promise<{ok:true, dados:{competencia:object, snapshotUtilizado:{id:string, versao:number}}} | {ok:false, erro:{codigo,mensagem}}>}
 */
export async function fecharCompetenciaOficial(competenciaId, opcoes = {}) {
  if (!competenciaId) return _erro('CF_SVC001', 'competenciaId é obrigatório.');

  const { usuarioId, motivo, origem, snapshotId } = opcoes;

  // 1. Competência existe.
  const competenciaResult = await competenciaService.buscar(competenciaId);
  if (!competenciaResult.ok) {
    return _erro('CF_SVC002', `Competência não encontrada: ${competenciaId}.`);
  }
  const competencia = competenciaResult.dados;

  // 2. Competência em estado fechável.
  if (!ESTADOS_FECHAVEIS.includes(competencia.status)) {
    return _erro(
      'CF_SVC003',
      `Competência em estado "${competencia.status}" não permite fechamento — apenas "${ESTADOS_COMPETENCIA.EM_APURACAO}" ou "${ESTADOS_COMPETENCIA.REABERTA}".`
    );
  }

  // 3. Existe Snapshot (busca a versão mais recente).
  const ultimaResult = await buscarUltimoSnapshot(competenciaId);
  if (!ultimaResult.ok) {
    return _erro('CF_SVC004', `Falha ao consultar Snapshot da Competência: ${ultimaResult.erro.mensagem}`);
  }
  const ultimoSnapshot = ultimaResult.dados;
  if (!ultimoSnapshot) {
    return _erro('CF_SVC005', 'Nenhum Snapshot encontrado para esta Competência — o fechamento exige um Snapshot já gerado (ver competenciaSnapshotService.gerarSnapshotCompetencia).');
  }

  // Sanidade: o snapshot retornado realmente pertence a esta Competência.
  if (ultimoSnapshot.competencia_id !== competenciaId) {
    return _erro('CF_SVC006', 'Inconsistência: o Snapshot retornado pertence a outra Competência.');
  }

  // 4. Se um snapshotId específico foi informado, ele precisa ser o mais
  // recente — protege contra fechar com base numa versão antiga.
  if (snapshotId && snapshotId !== ultimoSnapshot.id) {
    return _erro(
      'CF_SVC007',
      `O Snapshot informado (${snapshotId}) não é a versão mais recente desta Competência (versão atual: ${ultimoSnapshot.versao}, id: ${ultimoSnapshot.id}) — gere um novo Snapshot ou omita snapshotId para usar a versão atual automaticamente.`
    );
  }

  // 5 e 6. Validação estrutural + integridade do Snapshot mais recente.
  const validacaoResult = await validarSnapshotPersistido(ultimoSnapshot.id);
  if (!validacaoResult.ok) {
    return _erro('CF_SVC008', `Falha ao validar Snapshot: ${validacaoResult.erro.mensagem}`);
  }
  const { estrutural, integridade } = validacaoResult.dados;

  if (!estrutural.valido) {
    return _erro('CF_SVC009', `Snapshot estruturalmente inválido: ${estrutural.problemas.join('; ')}`);
  }
  if (!integridade.integro) {
    return _erro('CF_SVC010', `Snapshot não íntegro: ${integridade.motivo}`);
  }

  // 7. GAP-FECHAMENTO-001 (CICLO 13) — suficiência dos dados para a emissão.
  //
  // As seis pré-condições acima verificam que o Snapshot EXISTE, é o mais
  // recente, é estruturalmente válido e está íntegro. Nenhuma delas verifica
  // se o que ele congelou é SUFICIENTE para gerar o financeiro: um Snapshot
  // perfeitamente íntegro pode conter receita não apurada, paciente sem
  // contrato resolvido ou sem data de vencimento — e o fechamento é
  // irreversível, com o Snapshot imutável. Medido no CICLO 11: a Conferência
  // acusava e o fechamento não a consultava.
  //
  // A regra NÃO é reimplementada aqui. `buscarConferencia` (somente leitura)
  // devolve a mesma análise que a tela exibe, e o veredito vem da função pura
  // `avaliarBloqueioFechamento` do engine — uma taxonomia só, dois
  // consumidores. Sendo verificação de service, vale para qualquer chamador:
  // UI, chamada direta ao service ou DevTools.
  const conferenciaResult = await buscarConferencia(competenciaId);
  if (!conferenciaResult.ok) {
    return _erro('CF_SVC011', `Falha ao conferir a Competência antes do fechamento: ${conferenciaResult.erro.mensagem}`);
  }
  const { bloqueioFechamento } = conferenciaResult.dados;
  if (bloqueioFechamento?.bloqueado) {
    // A orientação de "como resolver" vive na descrição de CADA inconsistência
    // (a Conferência a exibe por extenso), porque ela varia: dado faltando pede
    // correção na origem + novo Snapshot; duplicidade pede ajuste de período ou
    // cancelamento da Competência. Um conselho genérico aqui contradiria
    // metade dos casos — foi o que aconteceu com GAP-COMP-001, que sugeria
    // corrigir o contrato quando o problema era o período.
    return _erro(
      'CF_SVC012',
      `Fechamento bloqueado — a Conferência aponta ${bloqueioFechamento.motivos.length === 1 ? 'uma pendência que impede' : 'pendências que impedem'} `
      + `a emissão financeira: ${bloqueioFechamento.resumo}. `
      + 'Abra a Conferência desta Competência para ver o detalhe e como resolver cada caso.'
    );
  }

  // 8. GAP-COMP-004 (CICLO 17) — REIVINDICAÇÃO ATÔMICA DOS ATENDIMENTOS.
  //
  // A pré-condição 7 pergunta "algum atendimento deste Snapshot já está numa
  // Competência FECHADA?". Ela é correta e insuficiente sob concorrência: duas
  // Competências fechando ao mesmo tempo consultam ANTES de qualquer uma
  // gravar `fechada`, as duas veem "ninguém fechou ainda" e as duas passam.
  // Clássico TOCTOU — e o SDK do PocketBase não expõe update condicional que
  // permita fechá-lo em memória (mesmo achado que originou a migration 179).
  //
  // A única primitiva atômica disponível é o índice único do banco. Cada
  // atendimento do Snapshot é REIVINDICADO em
  // `atendimento_faturamento_locks (atendimento_id, tipo)` antes de gravar
  // qualquer estado. Duas inserções concorrentes do mesmo par: só uma
  // sobrevive; a outra recebe violação de unicidade real (SQLite) e o
  // fechamento é recusado sem ter escrito nada.
  //
  // `tipo` compõe a chave porque faturar e pagar o mesmo atendimento são
  // fluxos legítimos e simultâneos — sem isso, fechar um pagamento travaria o
  // faturamento do mesmo mês.
  //
  // IDEMPOTÊNCIA E RETOMADA: reencontrar uma linha que já é DESTA Competência
  // não é conflito — é uma tentativa anterior interrompida. Segue em frente.
  // Por isso não há rollback a fazer nem lock órfão possível: uma reivindicação
  // parcial de A só bloqueia B (que não deveria mesmo passar) e é reaproveitada
  // pelo próprio A na retentativa.
  const atendimentosDoSnapshot = [...new Set(
    (ultimoSnapshot?.dados?.atendimentos || []).map((a) => a?.atendimentoId).filter(Boolean)
  )];

  if (atendimentosDoSnapshot.length > 0) {
    for (const atendimentoId of atendimentosDoSnapshot) {
      try {
        await pb.collection('atendimento_faturamento_locks').create({
          atendimento_id: atendimentoId,
          tipo: competencia.tipo,
          competencia_id: competenciaId,
          snapshot_id: ultimoSnapshot.id,
        }, { $autoCancel: false });
      } catch (eLock) {
        if (!isUniqueConstraintViolation(eLock)) {
          return _erro('CF_SVC013', `Falha ao reivindicar o atendimento ${atendimentoId}: ${eLock.message}`);
        }
        // Alguém já reivindicou este par. Quem?
        let dono = null;
        try {
          dono = await pb.collection('atendimento_faturamento_locks').getFirstListItem(
            `atendimento_id = "${atendimentoId}" && tipo = "${competencia.tipo}"`,
            { requestKey: null },
          );
        } catch (eLeitura) {
          return _erro('CF_SVC013', `Conflito de concorrência ao reivindicar o atendimento ${atendimentoId}, e não foi possível identificar a Competência dona: ${eLeitura.message}`);
        }
        if (dono?.competencia_id === competenciaId) continue; // era nossa — retomada
        return _erro(
          'CF_SVC014',
          `Fechamento recusado por conflito de concorrência: o atendimento ${atendimentoId} foi reivindicado pela Competência ${dono?.competencia_id || '(desconhecida)'} `
          + 'no mesmo instante. Apenas uma Competência pode congelar um atendimento para faturamento. '
          + 'Nenhum estado foi alterado — confira a outra Competência antes de tentar de novo.'
        );
      }
    }
  }

  // Todas as pré-condições atendidas — executa a transição oficial via
  // competenciaService (única implementação de persistência + auditoria +
  // publicação de evento para o ciclo de vida da Competência). A decisão de
  // permissão da transição em si continua 100% do competenciaEngine (via
  // competenciaService.fechar → validarTransicao) — nenhuma regra de
  // máquina de estados é reimplementada aqui.
  const fechamentoResult = await competenciaService.fechar(competenciaId, {
    operadorId: usuarioId || null,
    motivo: motivo || null,
    // Auditoria (TASK-FIN-024): registra qual Snapshot fundamentou o
    // fechamento — persistido em historico_estados e incluído no payload do
    // evento CompetenciaFechada.
    detalhes: {
      snapshotId: ultimoSnapshot.id,
      snapshotVersao: ultimoSnapshot.versao,
      origem: origem || 'competenciaFechamentoService',
    },
  });

  if (!fechamentoResult.ok) {
    return _erro(fechamentoResult.erro.codigo, fechamentoResult.erro.mensagem);
  }

  return _ok({
    competencia: fechamentoResult.dados,
    snapshotUtilizado: { id: ultimoSnapshot.id, versao: ultimoSnapshot.versao },
  });
}

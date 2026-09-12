/**
 * services/objetivoAtendimentoService.js
 * SDP-PO-006 Checkpoint 2 (§6.1/§6.3/§6.4) — Data Access Layer da collection
 * `modelos_objetivo_atendimento` (migration 183), usada pelo combo
 * pesquisável de Objetivo do Atendimento no formulário do Lead.
 *
 * REGRA DE OURO (SDP-PO-005 REV01 §7): "Somente modelos publicados e ativos
 * aparecem no combo." — `listarModelosElegiveis()` é o único ponto de leitura
 * usado pelo combo de seleção; nunca lista rascunho/inativo.
 *
 * `buscarModeloPorId()` existe à parte, sem esse filtro, porque um Lead já
 * salvo pode apontar para uma versão que foi superada (nova versão
 * publicada) ou inativada depois da seleção — o formulário precisa
 * conseguir reidratar essa referência para decidir o que mostrar (inclusive
 * um estado de "selecione novamente"), não apenas escondê-la.
 */
import pb from '@/lib/pocketbaseClient';
import { listaLimitada } from '@/lib/pbClient';

const COL_MODELOS = 'modelos_objetivo_atendimento';

/**
 * Lista os modelos elegíveis para o combo do Lead: apenas
 * `status = 'publicado'`, ordenados por `ordem` e depois `titulo`.
 *
 * Não filtra por `aplicavel_simplificada`/`aplicavel_completa` neste
 * checkpoint — essa distinção só faz sentido quando a modalidade da
 * Proposta existir no fluxo (Checkpoint 3), e o Lead ainda não sabe qual
 * modalidade será usada. Fora de escopo aqui (SDP-PO-006 Checkpoint 2 exclui
 * explicitamente Templates/Proposta).
 */
export async function listarModelosElegiveis() {
  return listaLimitada(COL_MODELOS, 200, {
    filter: "status = 'publicado'",
    sort: '+ordem,+titulo',
    $autoCancel: false,
  });
}

/**
 * Busca um único modelo por id, independentemente do status — usado para
 * reidratar a seleção já salva em um Lead (inclusive se hoje está
 * inativa/superada). Retorna `null` em vez de lançar quando o registro não
 * existe mais ou não está acessível (nunca derruba a tela do Lead por causa
 * de uma referência de objetivo órfã).
 */
export async function buscarModeloPorId(id) {
  if (!id) return null;
  try {
    return await pb.collection(COL_MODELOS).getOne(id, { $autoCancel: false });
  } catch {
    return null;
  }
}

/**
 * documentoLogicoWritePath.js — Sprint Técnico 2 · B-10, correção do write-path
 * (Document Center, SDP-4)
 *
 * CORREÇÃO (bug de produção real, detectado em execução — ver diagnóstico
 * enviado ao usuário): a migration 148 criou o índice ÚNICO
 * `(documento_logico_id, versao)` em `documentos_gerados`, mas nenhum dos
 * dois produtores de documentos (`documentEngine/index.js` e
 * `documentos-sdp/geracao-consumidor/index.js`) chegou a ser atualizado
 * para preencher `documento_logico_id` na criação — isso já estava
 * registrado como pendência explícita nos comentários das migrations
 * 145/146 ("depende do write-path que ainda gera documentos, tratado em
 * incremento de aplicação, não aqui"). Resultado: todo documento novo
 * nascia com `documento_logico_id = ''` (PocketBase persiste relation não
 * preenchida como string vazia, não `NULL`) e `versao` hardcoded em `1` —
 * a partir do segundo documento gerado em todo o sistema, a criação
 * colidia com o índice único e falhava com 400 (`validation_not_unique`).
 *
 * Responsabilidade única deste módulo: a sequência de 3 passos do write-path
 * corrigido — (1) criar o Documento Lógico, (2) usar seu `id` já na criação
 * de `documentos_gerados`, (3) apontar `versao_atual_id` de volta para o
 * documento recém-criado — reaproveitada pelos dois produtores, para nunca
 * duplicar essa lógica nos dois arquivos.
 *
 * Mesmo padrão 1:1 já usado no backfill da migration 146 (nenhuma decisão
 * nova): cada documento novo continua nascendo com seu próprio Documento
 * Lógico, `versao = 1` — a lógica de negócio que criaria a versão N+1 de um
 * MESMO Documento Lógico (supersessão) continua fora do escopo estrutural
 * de B-10 (ADR-014 D-03), não implementada aqui.
 *
 * Usa `pb.collection(...)` diretamente — mesmo nível de acesso a dados já
 * usado pelos dois produtores hoje (nenhum dos dois importa a DAL de
 * `services/`) — para não inverter a direção de dependência já existente no
 * projeto (services → lib, nunca lib → services). Nenhuma arquitetura nova
 * introduzida.
 *
 * PENDÊNCIA CONHECIDA (não resolvida aqui, fora do escopo desta correção —
 * ver relatório enviado ao usuário): o `createRule`/`updateRule` de
 * `documentos_logicos` (migration 144) autoriza apenas
 * `admin, coordenacao, rh`. O papel `comercial` — autorizado a gerar
 * documentos via `documentGenerationService.js`
 * (`ROUTE_ROLES['/contratos']`, que inclui `comercial`) — vai receber 403 ao
 * tentar criar/atualizar `documentos_logicos` através deste módulo. Corrigir
 * isso exigiria uma migration nova (fora do escopo desta entrega, que
 * explicitamente não deve alterar migrations).
 */
import pb from '@/lib/pocketbaseClient';

const COL_DOC_LOGICO = 'documentos_logicos';

/**
 * Cria um Documento Lógico "vazio" (título herdado do documento que está
 * prestes a ser gerado) — passo 1 do write-path corrigido. Deve ser chamado
 * ANTES de criar o `documentos_gerados` correspondente, para que o `id`
 * retornado aqui já possa ser usado como `documento_logico_id` na própria
 * criação (documento nunca nasce sem vínculo).
 *
 * @param {string} [titulo]
 * @returns {Promise<Object>} registro criado em `documentos_logicos`
 */
export async function criarDocumentoLogico(titulo) {
  return pb.collection(COL_DOC_LOGICO).create({
    titulo: titulo || '',
  }, { $autoCancel: false });
}

/**
 * Aponta `versao_atual_id` do Documento Lógico para o `documentos_gerados`
 * recém-criado — passo 3 do write-path corrigido. Só pode ser chamado
 * depois que o `documentos_gerados` já existe (precisa do seu `id`).
 *
 * @param {string} documentoLogicoId
 * @param {string} documentoGeradoId
 */
export async function apontarVersaoAtual(documentoLogicoId, documentoGeradoId) {
  return pb.collection(COL_DOC_LOGICO).update(documentoLogicoId, {
    versao_atual_id: documentoGeradoId,
  }, { $autoCancel: false });
}

/**
 * Localiza a última versão já gerada em `documentos_gerados` para o MESMO
 * par proposta/contrato + template SDP — passo 0 do write-path idempotente
 * (Homologação Jornada Comercial 2026-07-21, item 6: "Gerar PDF"/"Gerar
 * Word" criava um Documento Lógico novo a cada clique). Implementa,
 * finalmente, a supersessão que a migration 145 e este módulo já deixavam
 * registrada como pendência (ADR-014 D-03) — sem criar collection ou campo
 * novo: reaproveita `contrato_id` (já existente desde a migration 020) e
 * `dados_snapshot._meta.proposta_id`/`.codigo_sdp` (JSON já persistido,
 * apenas uma chave nova dentro dele), consultados via `~` (LIKE), portátil
 * entre versões do PocketBase — não depende de filtro de caminho JSON.
 *
 * PASTA DE DOCUMENTOS (24/08/2026, migrations 213/214 — ver
 * docs/document-platform/PASTA_DOCUMENTOS_AUDITORIA_LINHAGEM_2026-08-24.md
 * §6/§11/§12-D): a auditoria encontrou um bug ativo aqui — como o filtro só
 * usava `contrato_id` + `codigo_sdp` quando não havia `propostaId`, gerar o
 * documento do Aditivo nº 2 de um Contrato encontrava o documento já gerado
 * para o Aditivo nº 1 do MESMO contrato (mesmo `contrato_id`, mesmo
 * `codigo_sdp = 'aditivo-contratual'`) e tratava como nova versão da MESMA
 * cadeia — sem nenhum campo que distinguisse qual aditivo cada versão
 * documentava. Corrigido incluindo `aditivo_id` como discriminador
 * estrutural quando fornecido: Aditivo 001 e Aditivo 002 do mesmo Contrato
 * agora formam cadeias de versão INDEPENDENTES.
 *
 * @param {Object} params
 * @param {string} [params.propostaId]
 * @param {string} [params.contratoId]
 * @param {string} [params.aditivoId]  - discrimina entre Aditivos diferentes do mesmo Contrato (ver nota acima)
 * @param {string} params.codigoSdp
 * @returns {Promise<Object|null>} registro de `documentos_gerados` de maior `versao`, ou `null` (primeira geração)
 */
export async function localizarUltimaVersaoGerada({ propostaId, contratoId, aditivoId, codigoSdp }) {
  if (!propostaId && !contratoId) return null;

  const filtros = [`dados_snapshot ~ '"codigo_sdp":"${codigoSdp}"'`];
  if (contratoId) filtros.push(`contrato_id = "${contratoId}"`);
  if (aditivoId) {
    // Coluna estrutural (`aditivo_id`, migration 214) é a fonte de verdade —
    // sem ela, dois Aditivos do mesmo Contrato colidiriam na mesma cadeia
    // (ver nota acima). Documentos gerados ANTES desta correção não têm
    // `aditivo_id` preenchido (não houve backfill de aditivo — impossível
    // sem heurística, ver §14 da auditoria) — por isso este filtro só entra
    // quando o CHAMADOR já sabe o aditivo (geração nova), nunca é usado para
    // "adivinhar" o aditivo de um documento histórico.
    filtros.push(`aditivo_id = "${aditivoId}"`);
  }
  if (propostaId) {
    // Coluna estrutural (`proposta_id`, migration 213) passa a ser a fonte
    // OFICIAL a partir de agora; o filtro por substring no JSON continua
    // como rede de segurança (`||`) para documentos gerados antes da
    // migration/backfill que a coluna ainda não alcançou — nunca removido,
    // só deixou de ser o único caminho.
    filtros.push(`(proposta_id = "${propostaId}" || dados_snapshot ~ '"proposta_id":"${propostaId}"')`);
  }

  try {
    const { items } = await pb.collection('documentos_gerados').getList(1, 1, {
      filter: filtros.join(' && '),
      sort: '-versao',
      $autoCancel: false,
    });
    return items[0] || null;
  } catch (e) {
    // Falha na consulta (ex.: rede) não deve bloquear a geração — só perde a
    // reutilização desta vez e volta ao comportamento anterior (cria novo
    // Documento Lógico), mesma política de tolerância de erro do resto do
    // módulo (nunca impede o usuário de gerar o documento).
    console.error('[documentoLogicoWritePath] Erro ao localizar versão existente (seguindo como primeira geração):', e);
    return null;
  }
}

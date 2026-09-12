/// <reference path="../pb_data/types.d.ts" />
//
// bloqueio-proposta-duplicada.pb.js
// ============================================================================
// CORREÇÃO 26 (2026-08-20) — CONSOLIDAÇÃO DEFINITIVA:
//   1 Estudo Comercial = 1 Proposta ATIVA = N Cenários
//
// DIAGNÓSTICO (auditorias de 19/08 e 20/08/2026 —
// `docs/crm/historico/AUDITORIA_CONSOLIDACAO_PROPOSTA_CENARIOS_2026-08-20.md`)
// ---------------------------------------------------------------------------
// `criarPropostaRascunhoWF` (`workflowExecutor.js`) chamava
// `pb.collection('propostas').create()` INCONDICIONALMENTE, sem nenhuma
// verificação de Proposta preexistente. Reproduzido pelo PO: um único Lead /
// Estudo Comercial gerou 3 Propostas em rascunho.
//
// A consequência não era só "3 linhas duplicadas": os Cenários
// (`estudos_comerciais_simulacoes`) são vinculados ao `estudo_comercial_id` e
// NUNCA a uma Proposta — nenhuma migration (041/106/210) jamais criou um campo
// `proposta_id` ali. Logo, Propostas-irmãs do mesmo Estudo Comercial
// compartilhavam FISICAMENTE o mesmo conjunto de Cenários, e
// `cenarioService.marcarEscolhaCliente` (que aplica unicidade filtrando por
// `estudo_comercial_id`) fazia a escolha do cliente feita numa Proposta
// DESMARCAR a escolha feita na Proposta irmã.
//
// A auditoria confirmou também que NENHUM `pb_hook` protegia a coleção
// `propostas` — ou seja, um `POST /api/collections/propostas/records` direto
// criava a segunda Proposta sem passar por nenhuma validação. Este arquivo
// fecha exatamente esse buraco.
//
// POR QUE UM HOOK, E NÃO UMA MIGRATION/ÍNDICE ÚNICO
// ---------------------------------------------------------------------------
// A regra não é "um registro por `estudo_comercial_id`" — é "no máximo uma
// Proposta NÃO-TERMINAL por `estudo_comercial_id`". Propostas terminais
// (aprovada/rejeitada/expirada/convertida/historica) podem coexistir em
// qualquer quantidade: são o histórico legítimo do Estudo Comercial, e é
// assim que uma negociação encerrada pode ser reaberta. Um índice único
// parcial do SQLite não consegue expressar "único apenas entre os status do
// subconjunto ativo" de forma estável (o status MUDA ao longo da vida do
// registro — uma Proposta ativa vira histórica, e o índice teria de ser
// reavaliado a cada UPDATE). Por isso a regra vive aqui, onde pode ser
// expressa exatamente como o domínio a define, sem alterar schema — decisão
// registrada na §7 do relatório de governança de 20/08/2026.
//
// FONTE DA DEFINIÇÃO DE "ATIVA" — NÃO É UMA REGRA NOVA
// ---------------------------------------------------------------------------
// Espelha `ehPropostaAtiva`/`STATUS_PROPOSTA_TERMINAIS`
// (`apps/web/src/lib/propostaVersioningEngine.js`), que por sua vez derivam do
// `MAPA_STATUS` que já governa `decidirAcao`/`edicaoBloqueada` desde
// TASK-HML-007 (DEC-005/ADR-D033). A lista é REESCRITA aqui porque o JSVM do
// PocketBase não importa módulos do app — os dois pontos se citam mutuamente e
// qualquer status novo precisa ser adicionado nos dois lugares.
//
//   TERMINAL (libera o slot): aprovada, rejeitada, expirada, convertida, historica
//   ATIVA    (ocupa o slot):  rascunho, enviada, em_negociacao,
//                             processando_versionamento, e QUALQUER status
//                             desconhecido (fail-closed).
//
// EXCEÇÃO OBRIGATÓRIA — VERSIONAMENTO (V2)
// ---------------------------------------------------------------------------
// `propostaVersioningService.executarWorkflowNovaVersao` cria a V2 ANTES de
// rebaixar a V1 para `historica` (ordem deliberada: se a cópia falhar, a V1
// nunca é tocada). Existe portanto uma janela LEGÍTIMA em que duas Propostas
// não-terminais do mesmo EC coexistem. Bloquear essa janela quebraria todo o
// versionamento — que, ao contrário da criação, JÁ é idempotente e travado
// (`workflow_travado_em`).
// A V2 é reconhecida sem ambiguidade por `workflow_origem_id` (preenchido
// exclusivamente por aquele workflow, com o id da V1). Este hook a deixa
// passar intacta.
//
// ⚠️ RESTRIÇÃO DE ESCOPO DO JSVM — LEIA ANTES DE REFATORAR
// (mesma lição de BUG-006, documentada em `alerta-escala.pb.js`,
// `seguranca-role-guard.pb.js` e `bloqueio-conflito-escala.pb.js`)
// ---------------------------------------------------------------------------
// O callback de `onRecordCreateRequest` executa em uma VM ISOLADA que NÃO
// enxerga o escopo de topo deste arquivo. TUDO que o handler usa é declarado
// DENTRO do handler — inclusive a lista de status terminais.
//
// ⚠️ `e.next()` FICA FORA DO `try` — DE PROPÓSITO
// ---------------------------------------------------------------------------
// Mesma armadilha já documentada em `bloqueio-conflito-escala.pb.js`:
// `e.next()` é o que executa a persistência e TODA validação nativa do
// PocketBase. Se ficasse dentro do `try` deste hook, uma violação de índice
// único genuína seria capturada pelo nosso `catch` e reembalada como um
// `BadRequestError` genérico, destruindo a estrutura
// `{campo: {code: 'validation_not_unique'}}` que outros fluxos leem. Este hook
// só transforma em erro aquilo que ELE MESMO valida.
//
// POSTURA EM CASO DE ERRO INTERNO NA PRÓPRIA CHECAGEM: FAIL-CLOSED — mesma
// decisão e mesmo racional de `seguranca-role-guard.pb.js` e
// `bloqueio-conflito-escala.pb.js`. Se este guarda não conseguir determinar
// com certeza que o slot está livre, ele NEGA.
// ============================================================================

onRecordCreateRequest((e) => {
  const record = e.record;

  try {
    const ecId = record.get('estudo_comercial_id');

    // Sem Estudo Comercial não há slot a proteger. Este caminho é real e
    // legítimo: `propostas.estudo_comercial_id` é `required: false` (migration
    // 035) e a Proposta manual (`PropostasPage` → `PropostaFormModal`) nasce
    // sem EC — é o próprio Save do modal que cria/versiona o EC depois
    // (EPIC-CORE-001, "a Proposta é uma publicação do Estudo Comercial").
    // Bloquear aqui quebraria a criação manual sem resolver nada.
    if (ecId) {
      // Exceção do versionamento (ver cabeçalho): a V2 sempre carrega o id da
      // V1 em `workflow_origem_id`. Nenhum outro caminho preenche esse campo
      // na CRIAÇÃO.
      let ehVersaoDeWorkflow = false;
      try {
        ehVersaoDeWorkflow = !!record.get('workflow_origem_id');
      } catch (errCampo) {
        // Campo ausente no schema desta instância — trata como "não é V2".
        ehVersaoDeWorkflow = false;
      }

      if (!ehVersaoDeWorkflow) {
        const TERMINAIS = ['aprovada', 'rejeitada', 'expirada', 'convertida', 'historica'];

        const existentes = $app.findRecordsByFilter(
          'propostas',
          'estudo_comercial_id = {:ecId}',
          '-created',
          200,
          0,
          { ecId: ecId }
        );

        const ativa = (existentes || []).find((p) => {
          const st = p.get('status');
          // Fail-closed: status desconhecido/vazio conta como ATIVO (ocupa o
          // slot) — na dúvida, não deixa duplicar.
          return TERMINAIS.indexOf(st) === -1;
        });

        if (ativa) {
          const numero = ativa.get('numero_proposta') || ativa.id;
          const statusAtivo = ativa.get('status') || 'desconhecido';
          const msg = 'Este Estudo Comercial já possui uma Proposta ativa (' + numero
            + ', status "' + statusAtivo + '"). Cada Estudo Comercial tem UMA Proposta ativa: '
            + 'para apresentar valores ou jornadas diferentes ao cliente, adicione Cenários '
            + 'dentro da Proposta existente em vez de criar outra Proposta.';
          console.error('[bloqueio-proposta-duplicada] CREATE bloqueado — EC ' + ecId
            + ' já possui a Proposta ativa ' + ativa.id + ' (status "' + statusAtivo + '").');
          throw new BadRequestError(msg);
        }
      }
    }
  } catch (err) {
    if (err && err.status) throw err; // já é erro de API (BadRequestError) — repropaga intacto
    console.error('[bloqueio-proposta-duplicada] erro nao tratado na checagem de duplicidade (CREATE): '
      + (err && err.message ? err.message : String(err)));
    throw new BadRequestError('Não foi possível validar se este Estudo Comercial já possui uma Proposta ativa. Operação bloqueada por segurança.');
  }

  // Fora do try acima DE PROPÓSITO — ver nota "`e.next()` FICA FORA DO try".
  e.next();
}, 'propostas');

console.log('[bloqueio-proposta-duplicada] hook registrado — 1 Estudo Comercial = 1 Proposta ativa (create)');

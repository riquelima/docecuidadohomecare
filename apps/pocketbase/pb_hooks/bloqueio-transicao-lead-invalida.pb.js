/// <reference path="../pb_data/types.d.ts" />
//
// bloqueio-transicao-lead-invalida.pb.js
// ============================================================================
// GL-003 — achado CRM-BYPASS-001 (Certificação Integral, 21/08/2026).
//
// VULNERABILIDADE
// ---------------
// `leads.status` é um campo `text` livre no schema (não é `select` restrito),
// e nenhuma regra de coleção/hook validava transição de estado até este
// commit. Toda a máquina de estados de 8 estados oficiais do Pipeline
// Comercial (PIPELINE_COMERCIAL.md v2.0.0; implementada em
// `apps/web/src/lib/leadEngine/index.js` → `TRANSICOES_PERMITIDAS`) existia
// SOMENTE no código cliente (`leadEngine.js`, chamado pela UI e pelo
// workflowEngine). Uma chamada direta à API REST do PocketBase — com
// QUALQUER sessão autenticada com permissão de update em `leads` (não
// precisa ser superusuário) — conseguia mover um Lead de um estado
// terminal ('ganho') de volta para 'novo_lead' sem passar por nenhuma
// validação.
//
// Reproduzido ao vivo em 21/08/2026 (ver GL-003_CERTIFICACAO_INTEGRAL
// §11.3): usuário de teste com papel de aplicação `admin` (não
// superusuário) chamou `pb.collection('leads').update(id, {status:
// 'novo_lead'})` sobre um lead com `status:'ganho'` e a chamada teve
// sucesso. Exatamente o cenário "UI bloqueia, API permite" que a
// certificação classifica como falha de integridade (P1).
//
// CORREÇÃO
// --------
// Este hook espelha `TRANSICOES_PERMITIDAS` de `leadEngine.js` na fronteira
// de persistência — mesma postura de `bloqueio-atendimento-status-invalido.
// pb.js` e `bloqueio-conflito-escala.pb.js` (enforça server-side uma regra
// que já existe no domínio, não inventa regra nova).
//
// NÃO EXISTEM DUAS MÁQUINAS DE ESTADOS DIVERGENTES: o JSVM de hooks do
// PocketBase roda em uma VM `goja` isolada que NÃO consegue importar módulos
// ES do frontend (`leadEngine.js` é bundlado por Vite/Rollup para o
// navegador) — não há como este arquivo importar aquele em tempo de
// execução. A tabela abaixo é, portanto, uma CÓPIA LITERAL de
// `TRANSICOES_PERMITIDAS` (leadEngine/index.js) e de `TERMINAIS`, mantida em
// sincronia por um teste de regressão dedicado
// (`apps/web/src/lib/leadEngine/leadEngine.hookParity.test.js`) que lê este
// arquivo como texto, extrai o objeto literal e compara campo a campo contra
// o `leadEngine.js` real a cada execução da suíte — qualquer divergência
// futura (uma transição adicionada/removida de um lado só) FALHA A SUÍTE,
// em vez de silenciosamente permitir dessincronia entre UI e API.
// `leadEngine.js` continua sendo a validação antecipada da UI (mensagens de
// erro amigáveis, feedback imediato); este hook é a segunda linha de defesa,
// server-side, para qualquer chamada que não passe pela UI.
//
// ESCOPO DELIBERADO
// ------------------
// • Só age quando `status` de fato muda (compara `e.record.original()` vs.
//   `e.record` novo) — updates que não tocam `status` (editar telefone,
//   observações etc.) saem no primeiro `if`, sem custo extra.
// • Superusuário (`_superusers`, painel `/_/`, migrations) SEMPRE pode —
//   mesmo convênio de `seguranca-role-guard.pb.js`: é o canal de
//   recuperação/correção manual de dados, fora do escopo desta guarda.
//   (Nota GL-003 §3/S-001: a credencial de superusuário de homologação está
//   registrada como risco conhecido — ver relatório — mas o desenho do
//   PocketBase já trata superusuário como canal privilegiado por padrão;
//   este hook não amplia nem reduz esse fato.)
// • Não valida `status` novo desconhecido/vazio como caso especial: como a
//   tabela de transições permitidas só contém os 8 estados oficiais, QUALQUER
//   valor fora dela (incluindo estados removidos como `proposta_rascunho`,
//   strings vazias, ou lixo arbitrário) cai automaticamente no `else`
//   ("transição não permitida") — sem lista de bloqueio paralela para manter.
//
// POSTURA EM ERRO INTERNO: FAIL-CLOSED — mesmo racional de
// `seguranca-role-guard.pb.js`. Se não for possível ler com certeza o estado
// anterior, o hook NÃO consegue afirmar que `status` não mudou — negar é a
// única postura segura para uma guarda de integridade de máquina de estados.
//
// ⚠️ RESTRIÇÃO DE ESCOPO DO JSVM (lição BUG-006, ver alerta-escala.pb.js):
// callback roda em VM ISOLADA sem acesso a escopo de módulo — toda a lógica
// (incluindo a tabela de transições) está DENTRO do handler, de propósito.
// ============================================================================

onRecordUpdateRequest((e) => {
  try {
    // ── Estado anterior (persistido) × novo (do request) ──────────────────
    let statusAnterior = null;
    try {
      const anterior = e.record.original();
      statusAnterior = anterior ? anterior.get('status') : null;
    } catch (err) {
      console.error('[crm-bypass-001-guard] falha ao ler estado anterior: ' + (err && err.message ? err.message : String(err)));
      throw new BadRequestError('Não foi possível validar a transição de status do Lead. Operação bloqueada por segurança de integridade.');
    }

    const statusNovo = e.record.get('status');

    // status não está mudando → nada a fazer (99% dos updates: telefone,
    // observações, tags, responsável etc.).
    if (statusNovo === statusAnterior) {
      e.next();
      return;
    }

    // ── A partir daqui, `status` ESTÁ sendo alterado ───────────────────────

    // Superusuário sempre pode (canal de correção/recuperação manual).
    let ehSuperuser = false;
    try {
      const col = e.auth && e.auth.collection ? e.auth.collection() : null;
      ehSuperuser = !!(col && col.name === '_superusers');
    } catch (err) {
      ehSuperuser = false;
    }
    if (ehSuperuser) {
      e.next();
      return;
    }

    // ── Cópia literal de TRANSICOES_PERMITIDAS (leadEngine/index.js) ──────
    // Estados terminais — não aceitam transição de saída.
    var TERMINAIS = ['ganho', 'cancelado'];
    var TRANSICOES_PERMITIDAS = {
      novo_lead:        ['contato_inicial', 'estudo_comercial', 'perdido', 'cancelado'],
      contato_inicial:  ['estudo_comercial', 'perdido', 'cancelado'],
      estudo_comercial: ['proposta_enviada', 'perdido', 'cancelado'],
      proposta_enviada: ['negociacao', 'ganho', 'perdido', 'cancelado'],
      negociacao:       ['ganho', 'perdido', 'cancelado'],
      ganho:            [],
      perdido:          ['negociacao', 'contato_inicial'],
      cancelado:        [],
    };

    if (TERMINAIS.indexOf(statusAnterior) !== -1) {
      throw new BadRequestError('Lead está em estado terminal ("' + statusAnterior + '") e não aceita nenhuma transição de saída (achado GL-003 CRM-BYPASS-001).');
    }

    var permitidas = TRANSICOES_PERMITIDAS[statusAnterior];
    if (!permitidas || permitidas.indexOf(statusNovo) === -1) {
      throw new BadRequestError('Transição de status do Lead "' + statusAnterior + '" → "' + statusNovo + '" não é permitida pelo Pipeline Comercial (achado GL-003 CRM-BYPASS-001).');
    }
  } catch (err) {
    if (err && err.status) throw err; // já é erro de API (BadRequestError) — repropaga
    console.error('[crm-bypass-001-guard] erro interno inesperado (fail-closed): ' + (err && err.message ? err.message : String(err)));
    throw new BadRequestError('Não foi possível validar a transição de status do Lead. Operação bloqueada por segurança de integridade.');
  }
  e.next();
}, 'leads');

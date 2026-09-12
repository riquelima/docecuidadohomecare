/// <reference path="../pb_data/types.d.ts" />
//
// seguranca-role-guard.pb.js
// ============================================================================
// SPRINT SEC-01 — bloqueador de Go Live.
// Ref.: achado SEC-01 de `homologacao/CERTIFICACAO_E2E_2026-07-27.md`
//
// VULNERABILIDADE
// ---------------
// A `updateRule` da collection `users` é:
//
//     id = @request.auth.id || @request.auth.role = 'admin'
//
// Ela avalia APENAS a identidade do registro — nunca QUAIS CAMPOS estão sendo
// alterados. E `role` é um campo `select` comum (`hidden=false`,
// `system=false`), portanto gravável pela API.
//
// Consequência: qualquer usuário autenticado — inclusive `cuidador` ou
// `visualizacao`, que na interface só enxergam `/dashboard` — podia executar
//
//     PATCH /api/collections/users/records/{seu_proprio_id}  {"role":"admin"}
//
// e assumir privilégios administrativos, contornando toda a matriz RBAC de uma
// só vez. Nenhum dos hooks existentes protegia esse campo.
//
// POR QUE UM HOOK, E NÃO A `updateRule`
// -------------------------------------
// A linguagem de regras do PocketBase decide sobre o REGISTRO, não sobre o
// DELTA. Mesmo com `@request.body.role:isset`, a regra passaria a negar
// qualquer PATCH que apenas ECOASSE o mesmo `role` — quebrando telas legítimas
// que enviam o objeto inteiro. O hook compara o valor ANTERIOR com o NOVO e só
// age quando o campo de fato muda, preservando todos os fluxos existentes.
//
// A `updateRule` permanece INALTERADA de propósito: continua sendo a primeira
// barreira (só o dono ou um admin chegam a este ponto) e este hook é a segunda,
// específica para o campo sensível. Defesa em profundidade, sem regressão.
//
// ⚠️ RESTRIÇÃO DE ESCOPO DO JSVM (lição do BUG-006)
// -------------------------------------------------
// O callback executa em VM ISOLADA que NÃO enxerga o escopo de topo deste
// arquivo. TUDO que o handler usa está declarado DENTRO dele, e o bloco
// `catch` usa apenas literais e a própria variável de erro — um `catch` que
// referencie escopo externo lança sua própria exceção e transforma a falha em
// silêncio absoluto.
//
// POSTURA EM CASO DE ERRO INTERNO: FAIL-CLOSED
// --------------------------------------------
// Se o guarda não conseguir determinar com certeza que a alteração é
// autorizada, ele NEGA. Um guarda de escalonamento de privilégio que falha
// aberto não é um guarda. O caminho de erro é estreito e não afeta updates que
// não tocam `role` — esses saem antes, no primeiro `if`.
// ============================================================================

onRecordUpdateRequest((e) => {
  try {
    // ── Estado anterior (persistido) × novo (do request) ──────────────────
    let roleAnterior = null;
    try {
      const anterior = e.record.original();
      roleAnterior = anterior ? anterior.get('role') : null;
    } catch (err) {
      // Não conseguimos ler o estado anterior → não dá para afirmar que o
      // campo NÃO mudou. Fail-closed.
      console.error('[sec-01-role-guard] falha ao ler estado anterior: ' + (err && err.message ? err.message : String(err)));
      throw new ForbiddenError('Não foi possível validar a alteração de perfil. Operação bloqueada por segurança.');
    }

    const roleNovo = e.record.get('role');

    // Campo `role` não está mudando → nada a fazer. É o caminho de 99,9% dos
    // updates (usuário editando nome, telefone, avatar, senha…).
    if (roleNovo === roleAnterior) {
      e.next();
      return;
    }

    // ── A partir daqui, `role` ESTÁ sendo alterado ────────────────────────

    // Superusuário do PocketBase (painel /_/ e migrations) sempre pode.
    let ehSuperuser = false;
    try {
      const col = e.auth && e.auth.collection ? e.auth.collection() : null;
      ehSuperuser = !!(col && col.name === '_superusers');
    } catch (err) {
      ehSuperuser = false;
    }

    // Usuário da aplicação com perfil `admin` pode.
    let ehAdmin = false;
    try {
      ehAdmin = !!(e.auth && e.auth.get && e.auth.get('role') === 'admin');
    } catch (err) {
      ehAdmin = false;
    }

    if (ehSuperuser || ehAdmin) {
      console.log(
        '[sec-01-role-guard] alteracao de role AUTORIZADA — alvo=' + e.record.id
        + ' de "' + (roleAnterior || '') + '" para "' + (roleNovo || '') + '"'
        + ' por=' + (e.auth ? e.auth.id : 'desconhecido')
        + (ehSuperuser ? ' (superusuario)' : ' (admin)')
      );
      e.next();
      return;
    }

    // Qualquer outro caso — inclusive o usuário alterando o PRÓPRIO role.
    console.error(
      '[sec-01-role-guard] TENTATIVA DE ESCALONAMENTO BLOQUEADA — alvo=' + e.record.id
      + ' de "' + (roleAnterior || '') + '" para "' + (roleNovo || '') + '"'
      + ' por=' + (e.auth ? e.auth.id : 'nao autenticado')
      + ' role_do_solicitante="' + (e.auth && e.auth.get ? (e.auth.get('role') || '') : '') + '"'
    );
    throw new ForbiddenError('Alteração de perfil (role) permitida apenas a administradores.');
  } catch (err) {
    // Só literais e a própria variável de erro (ver nota de escopo no topo).
    // Se já é um erro de API (ForbiddenError), repropaga intacto.
    if (err && err.status) throw err;
    console.error('[sec-01-role-guard] erro nao tratado: ' + (err && err.message ? err.message : String(err)));
    throw new ForbiddenError('Falha ao validar a alteração de perfil. Operação bloqueada por segurança.');
  }
}, 'users');

console.log('[sec-01-role-guard] hook registrado — campo `role` de `users` protegido');

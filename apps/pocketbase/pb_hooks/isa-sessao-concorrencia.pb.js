/// <reference path="../pb_data/types.d.ts" />
//
// isa-sessao-concorrencia.pb.js
// ============================================================================
// ISA-055, Frente H (P0/P1) — Concorrencia de sessao: `turn_count`/`context`/
// `conversation_memory` de `agent_isa_sessoes` eram perdidos numa corrida
// entre duas escritas concorrentes sobre a MESMA sessao. Mecanismo original
// (ISA-055): mesclagem por leitura simples (`$app.findRecordById`) dentro de
// `onRecordUpdateRequest`, sem controle de concorrencia real.
//
// ISA-057, Frente A — ACHADO (auditoria A.1): o mecanismo da ISA-055 mescla
// corretamente os DADOS, mas sua LEITURA ("anterior") e sua PERSISTENCIA real
// (disparada por `e.next()`, fora do controle deste hook) nao sao a MESMA
// operacao atomica. Duas requisicoes concorrentes podem ler o MESMO
// "anterior" antes de qualquer uma commitar — reproduzido ao vivo na
// ISA-056 Frente E: 2 de 4 rodadas de 3 writers simultaneos colidiram
// (turn_count duplicado e/ou mesclagem incompleta). "Nao assumir que um
// timestamp resolve concorrencia" (mandato ISA-057 A.1) — `last_activity_at`
// e, alias, um dos proprios campos em risco, entao nunca poderia ser o
// mecanismo de controle.
//
// SOLUCAO (ISA-057, Frente A.2 — prioridade 1 do mandato: "optimistic
// concurrency/version check"): novo campo `concurrency_version` (migration
// 260, numero inteiro, nao-obrigatorio — registros antigos == versao 0).
// A cada escrita guardada (turn_count/context/conversation_memory), o hook:
//   1. Le o estado ATUAL (`$app.findRecordById`) e sua `concurrency_version`.
//   2. Recalcula a MESMA logica de mescla ja existente desde a ISA-055
//      (identica, nenhuma regra de negocio nova).
//   3. Persiste via UPDATE SQL condicional
//      (`WHERE id = ? AND concurrency_version = <lida>`), usando
//      `$app.db()` diretamente — NAO `record.save()`/`e.next()` — porque so
//      um UPDATE condicional pode FALHAR (0 linhas afetadas) sem lancar,
//      permitindo detectar e retentar uma corrida perdida.
//   4. Se 0 linhas foram afetadas (outra requisicao venceu a corrida entre a
//      leitura e a escrita deste hook), tenta de novo com leitura fresca —
//      ate `MAX_TENTATIVAS_CAS` vezes.
//   5. Se todas as tentativas se esgotarem, LANCA um erro explicito e
//      tipado (409) — nunca deixa uma escrita potencialmente obsoleta ser
//      aplicada silenciosamente (requisito explicito do mandato: "nunca
//      sobrescrever silenciosamente estado mais novo").
//   6. Em caso de sucesso, os campos em memoria de `record` sao alinhados
//      com o valor JA PERSISTIDO pelo UPDATE condicional, e o hook segue
//      para `e.next()` normalmente — a escrita subsequente do framework
//      (disparada por `e.next()`) grava exatamente os MESMOS bytes ja
//      commitados (no-op idempotente), nunca um valor diferente.
//
// Por que NAO `$app.runInTransaction(...)` envolvendo `e.next()`: a propria
// documentacao oficial da PocketBase (js-database) alerta que, dentro do
// callback de uma transacao, TODO codigo deve usar o `txApp` do callback, e
// nunca o `$app`/app original — "porque so se permite um escritor/transacao
// por vez e isso pode resultar em deadlock". `e.next()` aciona o pipeline
// padrao do framework usando o `$app` ORIGINAL (nao o `txApp`), entao
// envolve-lo dentro de `runInTransaction` arriscaria exatamente esse
// deadlock (a transacao spancionando a UNICA conexao de escrita do SQLite
// enquanto espera por `e.next()`, que por sua vez esperaria por uma conexao
// livre que nunca seria liberada). O UPDATE condicional via `$app.db()` e
// uma unica instrucao SQL, atomica por construcao no pool de conexao unico
// (nonconcurrent) do SQLite — nao precisa de uma transacao explicita para
// ser uma comparacao-e-troca segura.
//
// RISCO RESIDUAL DIVULGADO (nao mascarado — ver ISA-057-RELATORIO-FINAL.md,
// secao 3/4): entre a confirmacao do UPDATE condicional (passo 3) e a
// persistencia redundante disparada por `e.next()` (passo 6), existe uma
// janela SINCRONA minima (sem I/O, sem rede, apenas alguns `record.set()`)
// em que uma QUARTA requisicao concorrente poderia, em tese, vencer sua
// propria corrida de CAS e ser silenciosamente sobrescrita pela gravacao
// redundante do framework. Esta janela e ORDENS DE GRANDEZA menor que a
// janela original (que cobria toda a latencia de rede + processamento do
// turno), e a bateria de testes reais da Frente A.3 mede diretamente a taxa
// de colisao residual sob carga adversarial (3/5 writers, multiplas
// rodadas) para decidir se este risco e aceitavel ou exige uma missao
// dedicada para eliminar tambem esta ultima janela (ex.: substituir
// integralmente o handler padrao de `onRecordUpdateRequest` para estes 3
// campos, o que exigiria reimplementar validacao/hooks adicionais do
// framework e foi avaliado como fora do orcamento seguro desta missao —
// ver mandato: "mecanismo mais simples que preserve integridade").
//
// NOTA HISTORICA (BUG-006, preservada da ISA-055): helper functions
// precisam ser declaradas DENTRO do callback do hook — o JSVM isolado nao
// enxerga funcoes de top-of-file de dentro do callback registrado.

onRecordUpdateRequest((e) => {
  const record = e.record;
  const MAX_TENTATIVAS_CAS = 8;

  function isaSessaoLerJson(rec, campo, padrao) {
    try {
      const bruto = rec.get(campo);
      if (!bruto) return padrao;
      const txt = typeof bruto === 'string' ? bruto : (bruto.string ? bruto.string() : String(bruto));
      if (!txt || txt === 'null') return padrao;
      const valor = JSON.parse(txt);
      return valor === null || valor === undefined ? padrao : valor;
    } catch (e2) {
      return padrao;
    }
  }

  function isaSessaoVersao(rec) {
    const v = rec.get('concurrency_version');
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  }

  function isaSessaoMesclarContexto(existentes, novas) {
    const MAX_REFERENCIAS = 5;
    const porTipo = new Map();
    const todas = (existentes || []).concat(novas || []);
    for (let i = 0; i < todas.length; i++) {
      const ref = todas[i];
      if (!ref || !ref.tipo) continue;
      const atual = porTipo.get(ref.tipo);
      if (!atual || (ref.turno || 0) >= (atual.turno || 0)) porTipo.set(ref.tipo, ref);
    }
    const ordenado = Array.from(porTipo.values()).sort((a, b) => (b.turno || 0) - (a.turno || 0));
    return ordenado.slice(0, MAX_REFERENCIAS);
  }

  function isaSessaoMesclarMemoria(existentes, novos) {
    const MAX_TURNOS_MEMORIA = 10;
    const MAX_BYTES_MEMORIA = 24576;
    const porTurn = new Map();
    let proximoLivre = 1;
    for (let i = 0; i < (existentes || []).length; i++) {
      const t = existentes[i];
      if (t && typeof t.turn === 'number') {
        porTurn.set(t.turn, t);
        if (t.turn + 1 > proximoLivre) proximoLivre = t.turn + 1;
      }
    }
    for (let i = 0; i < (novos || []).length; i++) {
      const t = novos[i];
      if (!t) continue;
      let turnoFinal = t.turn;
      if (typeof turnoFinal !== 'number' || porTurn.has(turnoFinal)) {
        turnoFinal = proximoLivre;
      }
      const copia = {};
      for (const k in t) if (Object.prototype.hasOwnProperty.call(t, k)) copia[k] = t[k];
      copia.turn = turnoFinal;
      porTurn.set(turnoFinal, copia);
      if (turnoFinal + 1 > proximoLivre) proximoLivre = turnoFinal + 1;
    }
    let turns = Array.from(porTurn.values()).sort((a, b) => a.turn - b.turn);
    let truncated = false;
    if (turns.length > MAX_TURNOS_MEMORIA) {
      turns = turns.slice(turns.length - MAX_TURNOS_MEMORIA);
      truncated = true;
    }
    let tamanho = JSON.stringify(turns).length;
    while (tamanho > MAX_BYTES_MEMORIA && turns.length > 0) {
      turns = turns.slice(1);
      truncated = true;
      tamanho = JSON.stringify(turns).length;
    }
    return { turns: turns, truncated: truncated, tamanho: tamanho };
  }

  try {
    const corpo = e.requestInfo && e.requestInfo().body ? e.requestInfo().body : {};
    const tocaTurnCount = corpo.turn_count !== undefined;
    const tocaContext = corpo.context !== undefined;
    const tocaMemoria = corpo.conversation_memory !== undefined;

    if (tocaTurnCount || tocaContext || tocaMemoria) {
      // Capturado UMA vez, antes de qualquer releitura/retentativa — e
      // exatamente o que o cliente pediu nesta requisicao.
      const turnCountEnviado = tocaTurnCount ? (Number(record.get('turn_count')) || 0) : null;
      const contextEnviado = tocaContext ? isaSessaoLerJson(record, 'context', []) : null;
      const memEnviada = tocaMemoria ? isaSessaoLerJson(record, 'conversation_memory', {}) : null;

      let sucesso = false;
      let tentativas = 0;
      let versaoConfirmada = null;

      while (!sucesso && tentativas < MAX_TENTATIVAS_CAS) {
        tentativas++;
        const anterior = $app.findRecordById('agent_isa_sessoes', record.id);
        const versaoLida = isaSessaoVersao(anterior);
        const versaoNova = versaoLida + 1;

        let turnCountFinal = Number(anterior.get('turn_count')) || 0;
        let contextFinal = isaSessaoLerJson(anterior, 'context', []);
        let memFinal = isaSessaoLerJson(anterior, 'conversation_memory', {});

        if (tocaTurnCount) {
          const turnCountAntes = Number(anterior.get('turn_count')) || 0;
          turnCountFinal = (turnCountEnviado <= turnCountAntes) ? (turnCountAntes + 1) : turnCountEnviado;
        }
        if (tocaContext) {
          const contextAntes = isaSessaoLerJson(anterior, 'context', []);
          contextFinal = isaSessaoMesclarContexto(contextAntes, contextEnviado);
        }
        if (tocaMemoria) {
          const memAntes = isaSessaoLerJson(anterior, 'conversation_memory', {});
          const turnsAntes = Array.isArray(memAntes.turns) ? memAntes.turns : [];
          const turnsEnviados = Array.isArray(memEnviada.turns) ? memEnviada.turns : [];
          const resultado = isaSessaoMesclarMemoria(turnsAntes, turnsEnviados);
          memFinal = {
            turns: resultado.turns,
            memoryTruncated: resultado.truncated || !!memEnviada.memoryTruncated,
            sizeBytes: resultado.tamanho,
          };
        }

        const resultadoExec = $app.db().newQuery(
          'UPDATE agent_isa_sessoes SET turn_count = {:tc}, context = {:ctx}, conversation_memory = {:mem}, concurrency_version = {:vn} ' +
          'WHERE id = {:id} AND (concurrency_version = {:vl} OR (concurrency_version IS NULL AND {:vl} = 0))'
        ).bind({
          tc: turnCountFinal,
          ctx: JSON.stringify(contextFinal),
          mem: JSON.stringify(memFinal),
          vn: versaoNova,
          id: record.id,
          vl: versaoLida,
        }).execute();

        const linhasAfetadas = resultadoExec && typeof resultadoExec.rowsAffected === 'function'
          ? resultadoExec.rowsAffected()
          : 0;

        if (Number(linhasAfetadas) === 1) {
          record.set('turn_count', turnCountFinal);
          record.set('context', contextFinal);
          record.set('conversation_memory', memFinal);
          record.set('concurrency_version', versaoNova);
          sucesso = true;
          versaoConfirmada = versaoNova;
        }
        // 0 linhas afetadas => outra requisicao venceu a corrida entre a
        // leitura e este UPDATE condicional; o loop tenta de novo com uma
        // leitura fresca (nunca reaplica a mescla antiga sobre estado novo).
      }

      if (!sucesso) {
        throw new ApiError(
          409,
          'Conflito de concorrencia em agent_isa_sessoes (sessao=' + record.id + ') apos ' + MAX_TENTATIVAS_CAS +
          ' tentativas de CAS — nenhuma escrita foi aplicada, para nunca sobrescrever silenciosamente um estado mais novo.',
          { sessionId: record.id, tentativas: MAX_TENTATIVAS_CAS },
        );
      }

      if (tentativas > 1) {
        console.log('[isa-sessao-concorrencia] escrita concorrente resolvida via CAS apos ' + tentativas + ' tentativa(s) — sessao=' + record.id);
      }

      // ISA-058, Frente D -- estreita ainda mais a janela residual
      // documentada no cabecalho deste arquivo: re-le o estado JA
      // PERSISTIDO imediatamente antes de e.next() e, se uma escrita
      // concorrente ja avancou a versao alem da que acabamos de commitar
      // (aconteceu integralmente entre o nosso UPDATE condicional e este
      // ponto), copia o estado MAIS RECENTE para o record em memoria --
      // assim a gravacao redundante do framework (disparada por e.next(),
      // fora do nosso controle) persiste um NO-OP sobre o estado mais
      // novo, em vez de sobrescreve-lo silenciosamente com o nosso
      // snapshot ja obsoleto. NAO elimina a janela (ainda existe um
      // intervalo minimo entre esta releitura e a gravacao real do
      // framework), mas reduz seu escopo de "qualquer atraso de
      // agendamento do framework antes de e.next() persistir" para
      // "apenas o intervalo entre esta unica leitura sincrona e a chamada
      // e.next() imediatamente seguinte" -- ordens de grandeza menor.
      // Nenhuma abstracao nova, nenhum lock distribuido, nenhuma
      // transacao: apenas mais uma leitura pelo mesmo $app.findRecordById
      // ja usado no restante deste hook.
      if (sucesso && versaoConfirmada !== null) {
        const maisRecente = $app.findRecordById('agent_isa_sessoes', record.id);
        const versaoMaisRecente = isaSessaoVersao(maisRecente);
        if (versaoMaisRecente > versaoConfirmada) {
          record.set('turn_count', Number(maisRecente.get('turn_count')) || 0);
          record.set('context', isaSessaoLerJson(maisRecente, 'context', []));
          record.set('conversation_memory', isaSessaoLerJson(maisRecente, 'conversation_memory', {}));
          record.set('concurrency_version', versaoMaisRecente);
          console.log('[isa-sessao-concorrencia] gravacao redundante do framework realinhada para versao mais recente (' + versaoMaisRecente + ') antes de e.next() -- sessao=' + record.id);
        }
      }
    }
  } catch (err) {
    if (err && err.status) throw err;
    console.error('[isa-sessao-concorrencia] erro nao tratado: ' + (err && err.message ? err.message : String(err)));
    throw err;
  }

  e.next();
}, 'agent_isa_sessoes');

console.log('[isa-sessao-concorrencia] hook registrado — turn_count/context/conversation_memory de agent_isa_sessoes usam CAS por concurrency_version (ISA-057 Frente A, substitui a mescla por leitura simples da ISA-055)');

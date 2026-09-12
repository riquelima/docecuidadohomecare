/// <reference path="../pb_data/types.d.ts" />
//
// bloqueio-atendimento-pos-fechamento.pb.js
// ============================================================================
// CORREÇÃO 22 (RF-003 — hardening server-side) — espelha, no último ponto de
// escrita real (o hook PocketBase, que roda mesmo que a requisição chegue
// direto na API REST/SDK, sem passar pelo React), a mesma regra já
// implementada e testada no lado do app em CORREÇÃO 21
// (`competenciaSnapshotService.verificarBloqueioPorFechamento` +
// `useAtendimentos.saveAtendimento`, ver
// `docs/financeiro/historico/BUGFIX-021_RF-003_ATENDIMENTO_POS_FECHAMENTO.md`).
//
// RISCO RESIDUAL QUE ESTE HOOK FECHA
// ------------------------------------------------------------------------
// A guarda de CORREÇÃO 21 vive inteiramente em `apps/web/src` (JS de
// aplicação). Qualquer caminho de escrita que não passe por
// `useAtendimentos.saveAtendimento` — um PATCH direto na API REST do
// PocketBase, uma chamada direta ao SDK JS fora do hook React, um script,
// outra aplicação cliente — contorna a guarda por completo. Reproduzido ao
// vivo nesta sessão (PocketBase real, sem mock): um PATCH direto em
// `/api/collections/atendimentos/records/:id` alterando `valor_pago_diurno`
// de um atendimento já presente no Snapshot de uma Competência `fechada`
// teve sucesso (HTTP 200, valor persistido) — ver
// `BUGFIX-022_RF003_HOOK_SERVER_POS_FECHAMENTO.md` §"Bypass demonstrado" para
// a evidência ANTES/DEPOIS completa.
//
// REGRA APLICADA — a MESMA regra de CORREÇÃO 21, não uma nova
// ------------------------------------------------------------------------
// Um atendimento já presente em `dados.atendimentos[]` da ÚLTIMA versão do
// Snapshot de QUALQUER Competência com status="fechada" (AO VIVO — nunca
// `status_competencia_no_momento`, que reflete o status ANTES do
// fechamento) cujo período cobre a `data` do atendimento tem seus campos do
// GRUPO A (financeiros) protegidos contra alteração direta. O Grupo A é
// EXATAMENTE `RF003_CAMPOS_FINANCEIROS` de
// `apps/web/src/hooks/useAtendimentos.js` — não foi reinventado aqui:
//   data, paciente_id, cuidadora_diurno_id, cuidadora_noturno_id,
//   tipo_diurno, tipo_noturno, cuidadora_diurno_titular_id,
//   cuidadora_noturno_titular_id, valor_pago_diurno, valor_pago_noturno,
//   faturamento, custo_total, lucro, estado.
// Qualquer outro campo (Grupo B — hoje só `observacoes_diurno` e
// `observacoes_noturno` são expostos por `AtendimentoFormModal.jsx`) nunca
// aciona a guarda, mesmo depois do fechamento.
//
// REGRA CRÍTICA DE ARQUITETURA — NÃO reimplementa pertencimento
// ------------------------------------------------------------------------
// Este hook NÃO reimplementa `competenciaResolver`/
// `competenciaResolverService.validarPertencimento` (TASK-FIN-021 — regra
// completa de pertencimento por centro_custo_id + tipo + período + origem).
// Faz apenas a MESMA pergunta de resposta já decidida e congelada em outro
// lugar que `verificarBloqueioPorFechamento` já faz no lado do app: "este
// atendimentoId já está na lista congelada de um Snapshot de uma Competência
// fechada?" — nunca decide pertencimento por conta própria. A fonte de
// verdade continua sendo o Snapshot (TASK-FIN-023, imutável,
// `updateRule:null` na collection `competencia_snapshots`).
//
// DECISÃO ARQUITETURAL — helper compartilhado vs. implementação isolada
// ------------------------------------------------------------------------
// Não existe import de módulos ES/npm de `apps/web/src` disponível na JSVM
// do PocketBase (Goja) — confirmado por padrão idêntico em TODOS os hooks
// pré-existentes deste projeto (nenhum importa de `apps/web/src`). Extrair
// um "helper compartilhado" real (arquivo JS reusável entre frontend e
// hook) não é tecnicamente possível sem introduzir um segundo runtime/build
// step só para isso — risco/superfície desproporcional para uma função de
// ~15 linhas. Decisão: implementação AUTOCONTIDA dentro deste hook,
// replicando fielmente a mesma query em 2 passos de
// `verificarBloqueioPorFechamento` (não uma regra nova). Ver §"Decisão
// arquitetural" do BUGFIX-022 para o racional completo.
//
// LEITURA DE CAMPO JSON NA JSVM (achado empírico desta sessão — sem
// precedente em nenhum hook pré-existente deste projeto)
// ------------------------------------------------------------------------
// `record.get('dados')` num campo tipo "json" retorna um `types.JSONRaw`
// (não uma string, não um objeto JS já parseado). `types.JSONRaw` expõe
// `.string()` — retorna o valor como string JSON serializada — que então
// pode ser decodificado com `JSON.parse(...)` normalmente (o JSVM/Goja
// suporta o `JSON` global). Confirmado ao vivo nesta sessão contra uma
// instância PocketBase v0.27.0 real, lendo um registro `competencia_snapshots`
// seedado via API. Mesmo padrão `.string()` já usado neste projeto para
// campos DateTime (ver `data.string().substring(0,10)` em
// `bloqueio-conflito-escala.pb.js`) — não é uma convenção nova, é a mesma
// convenção de "valor bruto tipado → `.string()` → parse manual" aplicada a
// um tipo de campo diferente.
//
// ⚠️ CUIDADO CRÍTICO DE DESENHO — `e.next()` fora do try (mesmo racional de
// `bloqueio-conflito-escala.pb.js`)
// ------------------------------------------------------------------------
// `e.next()` é o que efetivamente executa a persistência e qualquer
// validação nativa do PocketBase. Se `e.next()` estivesse dentro do mesmo
// `try/catch` que valida o bloqueio pós-fechamento, um erro genuíno de uma
// etapa posterior (validação nativa de campo, outro hook, índice único)
// seria capturado por ESTE catch e reembalado como um `BadRequestError`
// genérico, destruindo a estrutura de erro que código downstream (ou o
// próprio cliente) precisa ler. Por isso `e.next()` roda FORA de qualquer
// `try` deste hook.
//
// ⚠️ RESTRIÇÃO DE ESCOPO DO JSVM — LEIA ANTES DE REFATORAR (lição de
// BUG-006, documentada em `alerta-escala.pb.js`/`seguranca-role-guard.pb.js`)
// ------------------------------------------------------------------------
// O callback de `onRecordUpdateRequest` executa em uma VM ISOLADA que NÃO
// enxerga o escopo de topo deste arquivo. TUDO que o handler usa está
// declarado DENTRO do handler (incluindo `CAMPOS_PROTEGIDOS` e
// `ESTADO_FECHADA`). Um bloco `catch` do handler só referencia literais e a
// própria variável de erro.
//
// SÓ SE APLICA A UPDATE — criação de atendimento NUNCA é bloqueada (um
// atendimento novo, por definição, ainda não pode estar em nenhum Snapshot
// já congelado) — mesma decisão de `useAtendimentos.saveAtendimento`
// (`if (id) { ...guarda... }` só roda no branch de update).
//
// EXCLUSÃO (DELETE) — fora de escopo desta correção. Investigado nesta
// sessão: nenhum hook pré-existente bloqueia DELETE em `atendimentos`
// hoje (nenhuma política nova foi inventada aqui, por instrução explícita
// da missão) — ver §"Exclusão" do BUGFIX-022.
//
// POSTURA EM CASO DE ERRO INTERNO NA PRÓPRIA CHECAGEM:
// FAIL-CLOSED — mesmo racional de `verificarBloqueioPorFechamento` (lado do
// app) e de `bloqueio-conflito-escala.pb.js`/`seguranca-role-guard.pb.js`
// (lado do hook): se não é possível determinar com segurança que a edição é
// segura, o hook NEGA a operação.
// ============================================================================

onRecordUpdateRequest((e) => {
  const CAMPOS_PROTEGIDOS = [
    'data', 'paciente_id',
    'cuidadora_diurno_id', 'cuidadora_noturno_id',
    'tipo_diurno', 'tipo_noturno',
    'cuidadora_diurno_titular_id', 'cuidadora_noturno_titular_id',
    'valor_pago_diurno', 'valor_pago_noturno',
    'faturamento', 'custo_total', 'lucro',
    'estado',
  ];

  try {
    const record = e.record;
    let anterior;
    try {
      anterior = record.original();
    } catch (errOriginal) {
      throw new BadRequestError('Não foi possível determinar o estado anterior do atendimento. Operação bloqueada por segurança.');
    }
    if (!anterior) {
      throw new BadRequestError('Não foi possível determinar o estado anterior do atendimento. Operação bloqueada por segurança.');
    }

    // Normaliza null/undefined/'' como equivalentes; números com 2 casas
    // decimais (evita falso-positivo por arredondamento de ponto
    // flutuante); demais campos por igualdade direta. Mesmo racional de
    // `_rf003ValorMudou` (useAtendimentos.js), sem duplicar a função —
    // apenas o mesmo comportamento, reimplementado por restrição de runtime.
    const normalizarValor = (v) => (v === undefined || v === null || v === '' ? null : v);
    const valorMudou = (campo, valorAnterior, valorNovo) => {
      const a = normalizarValor(valorAnterior);
      const n = normalizarValor(valorNovo);
      if (a === null && n === null) return false;
      if (a === null || n === null) return true;
      if (campo === 'data') {
        const aStr = String(a).slice(0, 10);
        const nStr = String(n).slice(0, 10);
        return aStr !== nStr;
      }
      if (campo === 'valor_pago_diurno' || campo === 'valor_pago_noturno' ||
          campo === 'faturamento' || campo === 'custo_total' || campo === 'lucro') {
        const aNum = Math.round(Number(a) * 100);
        const nNum = Math.round(Number(n) * 100);
        return aNum !== nNum;
      }
      return String(a) !== String(n);
    };

    let campoFinanceiroMudou = false;
    for (const campo of CAMPOS_PROTEGIDOS) {
      const valorAnterior = anterior.get(campo);
      const valorNovo = record.get(campo);
      if (valorMudou(campo, valorAnterior, valorNovo)) {
        campoFinanceiroMudou = true;
        break;
      }
    }

    if (campoFinanceiroMudou) {
      const dataRaw = anterior.get('data');
      const dataFmt = dataRaw ? dataRaw.string().substring(0, 10) : '';

      if (dataFmt) {
        let candidatas;
        try {
          candidatas = $app.findRecordsByFilter(
            'competencias',
            'status = "fechada" && data_inicio <= {:fim} && data_fim >= {:inicio}',
            '', 200, 0,
            { inicio: dataFmt + ' 00:00:00', fim: dataFmt + ' 23:59:59' }
          );
        } catch (errCompetencias) {
          console.error('[bloqueio-atendimento-pos-fechamento] erro ao consultar Competências fechadas: ' + errCompetencias.message);
          throw new BadRequestError('Não foi possível verificar se este atendimento pertence a uma Competência fechada. Operação bloqueada por segurança.');
        }

        const atendimentoId = record.id;

        for (const competencia of candidatas) {
          let snapshots;
          try {
            snapshots = $app.findRecordsByFilter(
              'competencia_snapshots',
              'competencia_id = {:competenciaId}',
              '-versao', 1, 0,
              { competenciaId: competencia.id }
            );
          } catch (errSnapshot) {
            console.error('[bloqueio-atendimento-pos-fechamento] erro ao consultar Snapshot da Competência ' + competencia.id + ': ' + errSnapshot.message);
            throw new BadRequestError('Não foi possível verificar o Snapshot da Competência fechada. Operação bloqueada por segurança.');
          }

          if (!snapshots || snapshots.length === 0) continue;
          const snapshot = snapshots[0];

          let atendimentosCongelados = [];
          try {
            const dadosRaw = snapshot.get('dados');
            const dadosStr = dadosRaw ? dadosRaw.string() : '';
            if (dadosStr) {
              const dados = JSON.parse(dadosStr);
              atendimentosCongelados = (dados && dados.atendimentos) || [];
            }
          } catch (errParse) {
            console.error('[bloqueio-atendimento-pos-fechamento] erro ao ler dados do Snapshot ' + snapshot.id + ': ' + errParse.message);
            throw new BadRequestError('Não foi possível ler o conteúdo do Snapshot da Competência fechada. Operação bloqueada por segurança.');
          }

          const incluido = atendimentosCongelados.some((a) => a && a.atendimentoId === atendimentoId);
          if (incluido) {
            console.error('[bloqueio-atendimento-pos-fechamento] UPDATE bloqueado — atendimento ' + atendimentoId + ' já consta no Snapshot da Competência fechada ' + competencia.id);
            throw new BadRequestError('Este atendimento já foi incluído no fechamento financeiro de uma Competência encerrada. Campos com impacto financeiro não podem mais ser alterados diretamente. Reabra a Competência para liberar a edição.');
          }
        }
      }
    }
  } catch (err) {
    if (err && err.status) throw err; // já é um erro de API (BadRequestError) — repropaga intacto
    console.error('[bloqueio-atendimento-pos-fechamento] erro nao tratado na checagem de bloqueio: ' + (err && err.message ? err.message : String(err)));
    throw new BadRequestError('Não foi possível validar o status financeiro deste atendimento. Operação bloqueada por segurança.');
  }

  // Fora do try acima DE PROPÓSITO — ver nota "CUIDADO CRÍTICO DE DESENHO".
  e.next();
}, 'atendimentos');

console.log('[bloqueio-atendimento-pos-fechamento] hook registrado — bloqueio server-side de campos financeiros de atendimentos já incluídos em Snapshot de Competência fechada (CORREÇÃO 22 / RF-003)');

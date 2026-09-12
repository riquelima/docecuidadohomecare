/// <reference path="../pb_data/types.d.ts" />
//
// reconciliacao-ativacao-contrato.pb.js
// ============================================================================
// FASE 4 · Sprint 1 — Hardening pré-Go-Live.
// Ref.: BUG-002 (backlog de hardening) / BUG-003 + BUG-004
// (homologacao/CERTIFICACAO_E2E_2026-07-27.md)
//
// PROBLEMA
// --------
// O workflow WF-021 `ATIVACAO_CONTRATO` (`apps/web/src/lib/workflowEngine/`)
// executa INTEIRAMENTE NO NAVEGADOR. Sua primeira etapa, `ativarContratoWF`,
// grava `status: 'vigente'` direto no PocketBase — um COMMIT real no servidor.
// As etapas obrigatórias seguintes (criar_cliente → criar_paciente →
// criar_plano_assistencial) são requisições HTTP independentes.
//
// A "transação" é simulada no cliente: se uma etapa obrigatória falha,
// `_executarRollbacks` chama `rollbackAtivarContrato`, que devolve o Contrato
// ao status anterior. Isso funciona — desde que a aba continue viva.
//
// Se a aba for FECHADA, recarregada, travar, perder rede ou o navegador for
// encerrado entre a etapa 1 e a etapa 6, o rollback nunca roda: ele mora no
// mesmo JavaScript que acabou de morrer. O Contrato fica `vigente` PARA
// SEMPRE, sem Cliente, sem Paciente e sem Plano Assistencial —
// indistinguível na Kanban de uma ativação bem-sucedida.
//
// SOLUÇÃO (job de reconciliação server-side)
// ------------------------------------------
// Alternativa explicitamente aceita no briefing da Fase 4. Escolhida por ser
// puramente ADITIVA: não altera Collections, Migrations, RBAC, SDP, DDS,
// Document Engine nem Feature Flags — e, principalmente, NÃO desmonta o guard
// de concorrência de `ativarContratoWF`.
//
//   Por que não reordenar o workflow (commit de 'vigente' por último)?
//   Porque esse `status: 'vigente'` gravado cedo É o guard de concorrência
//   introduzido pela Campanha de Robustez v1.1 (2026-07-21): ele "reserva" o
//   Contrato e impede que duas abas ativem o mesmo registro em paralelo.
//   Movê-lo para o fim reabriria exatamente a corrida que aquela correção
//   fechou — trocaria um defeito por outro.
//
// ⚠️ RESTRIÇÃO DE ESCOPO DO JSVM DO POCKETBASE — LEIA ANTES DE REFATORAR
// ---------------------------------------------------------------------
// O callback registrado por `cronAdd` executa em uma VM ISOLADA que NÃO
// enxerga o escopo de topo deste arquivo. Toda constante ou função declarada
// fora do callback é `undefined` dentro dele.
//
// Isso foi diagnosticado empiricamente em 27/07/2026 (instância isolada,
// stdout capturado):
//
//     [DIAG] handler ENTROU no escopo do cron
//     [DIAG] typeof reconciliarAtivacoesIncompletas = undefined
//     [DIAG] typeof RECONC_PREFIXO = undefined
//     [DIAG] EXCECAO no handler: reconciliarAtivacoesIncompletas is not defined
//
// A primeira versão deste arquivo declarava os auxiliares no escopo do módulo
// e os chamava de dentro do handler. O handler entrava, lançava
// `ReferenceError` na primeira linha útil e — pior — o próprio `catch`
// referenciava `RECONC_PREFIXO`, também indefinido, lançando sua própria
// exceção. Resultado: falha absolutamente silenciosa, sem uma linha de log,
// por três execuções agendadas e um disparo manual.
//
// O MESMO defeito existe hoje em `alerta-escala.pb.js` (helpers no escopo do
// módulo → 0 alertas gerados para 70 conflitos reais), enquanto
// `alerta-margem-baixa.pb.js`, que declara tudo inline, funciona. Item
// separado do backlog.
//
// REGRAS PARA QUEM MEXER AQUI:
//   1. TUDO que o handler usa deve ser declarado DENTRO do handler (ou
//      carregado com `require()` de dentro dele).
//   2. Um bloco `catch` de handler só pode usar literais e a própria variável
//      de erro. Um `catch` que referencia escopo externo transforma qualquer
//      falha em silêncio total.
//
// CRITÉRIO DE DETECÇÃO (exato, sem falso-positivo)
// ------------------------------------------------
// Um Contrato é considerado ativação INCOMPLETA quando:
//
//   status           = 'vigente'
//   origem_execucao  = 'workflow'            ← exclui contratos legados/seed
//   workflow_id      = 'ATIVACAO_CONTRATO'   ← exclui outros workflows
//   updated          < agora - JANELA_MIN    ← nunca interrompe execução viva
//   E não existe nenhum `planos_assistenciais` com contrato_id = <contrato>
//
// O discriminante decisivo é a AUSÊNCIA DO PLANO, não `cliente_id`/
// `paciente_id` vazios. Motivo: quem preenche `contrato.cliente_id` é a etapa
// `atualizar_vinculos`, que é OPCIONAL e roda DEPOIS do plano. Uma ativação
// que criou Cliente + Paciente + Plano e só falhou no vínculo opcional é
// BEM-SUCEDIDA — revertê-la destruiria trabalho válido e provocaria colisão
// de código de Cliente na retentativa.
//
// Como `criar_plano_assistencial` é a ÚLTIMA etapa obrigatória do workflow,
// "existe plano" ⟺ "todas as etapas obrigatórias completaram". A regra é
// exata nos dois sentidos.
//
// AÇÃO
// ----
// Espelha `rollbackAtivarContrato` (workflowExecutor.js): devolve o Contrato
// a 'assinado' e limpa os campos de auditoria da ativação. O status anterior
// é sempre 'assinado' porque `ativarContratoWF` recusa ativar qualquer
// Contrato que não esteja exatamente nesse status.
//
// O Contrato reaparece na coluna "Assinado" da Kanban, com o botão "Ativar
// Contrato" disponível — o operador simplesmente tenta de novo. É o mesmo
// desfecho visível que o rollback do cliente já produzia; a diferença é que
// agora ele acontece mesmo com o navegador fechado.
//
// CONFIGURAÇÃO
// ------------
//   RECONCILIACAO_ATIVACAO_JANELA_MIN  (padrão: 5)
//     Idade mínima, em minutos, para um Contrato ser elegível. Precisa ser
//     folgadamente maior que a duração de uma ativação saudável (~5s), para
//     que o job jamais interrompa um workflow em andamento.
//
//   RECONCILIACAO_ATIVACAO_DRY_RUN     (padrão: "" = desligado)
//     "1" registra o que seria revertido, sem gravar nada.
// ============================================================================

cronAdd('reconciliar_ativacao_contrato', '*/2 * * * *', () => {
  // ─────────────────────────────────────────────────────────────────────────
  // TUDO daqui para baixo vive DENTRO do handler, por exigência da VM isolada
  // do JSVM (ver cabeçalho). Não mova nada para o escopo do módulo.
  // ─────────────────────────────────────────────────────────────────────────
  const PREFIXO = '[reconciliacao-ativacao]';

  try {
    const janelaMinutos = () => {
      const bruto = $os.getenv('RECONCILIACAO_ATIVACAO_JANELA_MIN');
      const n = parseInt(bruto, 10);
      return isNaN(n) || n < 0 ? 5 : n;
    };

    const dryRun = () => $os.getenv('RECONCILIACAO_ATIVACAO_DRY_RUN') === '1';

    // PocketBase persiste datetime como "YYYY-MM-DD HH:MM:SS.sssZ".
    const corteISO = (janelaMin) => {
      const d = new Date(Date.now() - janelaMin * 60 * 1000);
      return d.toISOString().replace('T', ' ');
    };

    const temPlanoAssistencial = (contratoId) => {
      try {
        const planos = $app.findRecordsByFilter(
          'planos_assistenciais',
          'contrato_id = {:contratoId}',
          '-created', 1, 0,
          { contratoId: contratoId },
        );
        return planos.length > 0;
      } catch (e) {
        // Falha de consulta NÃO pode virar reversão indevida: em caso de erro,
        // assume que o plano existe (decisão conservadora — não reverte nada).
        console.error(PREFIXO + ' erro ao consultar plano do contrato ' + contratoId + ': ' + e.message);
        return true;
      }
    };

    const reverterContrato = (contrato) => {
      const numero = contrato.get('numero') || contrato.id;
      if (dryRun()) {
        console.log(PREFIXO + ' [DRY-RUN] reverteria ' + numero + ' (id=' + contrato.id + ') de vigente -> assinado');
        return false;
      }
      try {
        contrato.set('status', 'assinado');
        contrato.set('workflow_id', '');
        contrato.set('origem_execucao', '');
        $app.save(contrato);
        console.log(
          PREFIXO + ' ' + numero + ' (id=' + contrato.id + ') revertido: vigente -> assinado. ' +
          'Motivo: ativacao incompleta (sem plano assistencial). ' +
          'cliente_id="' + (contrato.get('cliente_id') || '') + '" paciente_id="' + (contrato.get('paciente_id') || '') + '"'
        );
        return true;
      } catch (e) {
        console.error(PREFIXO + ' falha ao reverter ' + numero + ' (id=' + contrato.id + '): ' + e.message);
        return false;
      }
    };

    const janela = janelaMinutos();
    let candidatos = [];
    try {
      candidatos = $app.findRecordsByFilter(
        'contratos',
        "status = 'vigente' && origem_execucao = 'workflow' && workflow_id = 'ATIVACAO_CONTRATO' && updated < {:corte}",
        '-updated', 200, 0,
        { corte: corteISO(janela) },
      );
    } catch (e) {
      console.error(PREFIXO + ' erro ao buscar contratos candidatos: ' + e.message);
      return;
    }

    if (candidatos.length === 0) return;

    let revertidos = 0;
    for (const contrato of candidatos) {
      if (temPlanoAssistencial(contrato.id)) continue;
      if (reverterContrato(contrato)) revertidos++;
    }

    if (revertidos > 0) {
      console.log(
        PREFIXO + ' ciclo concluido: ' + revertidos + ' contrato(s) revertido(s) de ' +
        candidatos.length + ' candidato(s) (janela=' + janela + 'min).'
      );
    }
  } catch (e) {
    // Só literais e a própria variável de erro — ver REGRA 2 no cabeçalho.
    console.error('[reconciliacao-ativacao] erro nao tratado no ciclo: ' + (e && e.message ? e.message : String(e)));
  }
});

console.log('[reconciliacao-ativacao] hook registrado (cron=*/2 * * * *)');

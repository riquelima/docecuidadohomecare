/// <reference path="../pb_data/types.d.ts" />
//
// bloqueio-conflito-escala.pb.js
// ============================================================================
// GO-LIVE-BLOCKER-OPS-001 — fechamento do residual "Escala Manual: conflito
// de cuidadora atualmente apenas gera alerta, mas não impede a persistência
// da escala" (Backlog Oficial §2.2, OPS-001; CERT-OPS-03B §2, linha "Escala
// Manual").
//
// DIAGNÓSTICO (auditoria real desta sessão, sem mock)
// ----------------------------------------------------
// A criação/edição manual de um atendimento (`AtendimentoFormModal.jsx` →
// `useAtendimentos.saveAtendimento` → `atendimentosService.criar/atualizar`)
// chama `pb.collection('atendimentos').create()/.update()` DIRETO — sem
// passar pelo Workflow Engine e sem chamar nenhuma função do CoverageEngine
// (`verificarDisponibilidade`/`_verificarConflitoAlocacao`). O único
// mecanismo de conflito hoje ligado a `atendimentos` é
// `pb_hooks/alerta-escala.pb.js`, que roda em `onRecordAfter*Success` — ou
// seja, DEPOIS que o registro já foi salvo — e só cria um registro em
// `alertas`; nunca impede a escrita.
//
// Reproduzido ao vivo nesta sessão (baseline vermelho, PocketBase real): duas
// escalas manuais para a MESMA cuidadora, MESMO turno (`cuidadora_diurno_id`
// ou `cuidadora_noturno_id`), MESMA data, PACIENTES diferentes — ambas
// persistem; o alerta `escala_conflito_cuidadora` é gerado corretamente
// (confirma que a DETECÇÃO funciona), mas nada bloqueia a segunda escrita.
// Testado também sob concorrência real (`Promise.allSettled`): as duas
// escritas simultâneas persistem.
//
// CORREÇÃO — reaproveita a REGRA já certificada, não inventa uma nova
// ---------------------------------------------------------------------
// Este hook replica EXATAMENTE a mesma definição de conflito já certificada
// em CERT-OPS-03B (INV-E01: "mesma cuidadora não pode atender 2 pacientes no
// MESMO TURNO") e já implementada em dois lugares:
//   1. `pb_hooks/alerta-escala.pb.js` (mesma query de conflito, turno a
//      turno, por campo) — aqui só convertida de "alerta" para "bloqueio".
//   2. `coverageEngine/availability.js::_verificarConflitoAlocacao` (mesma
//      exceção: atendimento com `estado='cancelado'` libera a agenda —
//      ADR-LIFECYCLE-001 ETAPA 8).
// NÃO cria uma segunda regra de conflito — é a mesma regra, na mesma
// granularidade (por campo/turno), agora rodando ANTES da persistência.
//
// Backstop atômico complementar: migration 182 (índices únicos parciais
// `idx_atend_conflito_diurno_unique`/`idx_atend_conflito_noturno_unique`) —
// mesmo padrão já certificado em CONC-004/CONC-001 (migration 177),
// CONC-002 (migration 178) e CRM-001/G13 (migration 180). Este hook cobre o
// caminho feliz com uma mensagem clara; o índice cobre a janela de
// concorrência real (2 requisições simultâneas podem passar pela consulta
// deste hook antes que qualquer uma persista — TOCTOU clássico, mesma
// família de CONC-001/004). Nenhum dos dois substitui o outro.
//
// ⚠️ CUIDADO CRÍTICO DE DESENHO — `e.next()` NUNCA pode ficar dentro do
// mesmo `try` que valida conflito
// ---------------------------------------------------------------------------
// Achado real desta sessão (regressão pega em `bugfix-003.real.test.js` /
// `concurrency-hardening-implementation-001-revalidacao.real.test.js` antes
// deste ajuste): `e.next()` é o que efetivamente executa a persistência e
// QUALQUER validação nativa do PocketBase (inclusive os índices únicos de
// CONC-001/CONC-004/migration 182). Se `e.next()` estiver dentro do mesmo
// `try/catch` que valida o conflito de cuidadora, uma violação de índice
// único genuína (ex.: `idx_atend_pac_data_unique`, que
// `persistirSubstituicao` DEPENDE reconhecer via
// `isUniqueConstraintViolation` para convergir em vez de falhar) é
// capturada por ESTE catch e reembalada como um `BadRequestError` genérico
// — destruindo a estrutura `{campo: {code: 'validation_not_unique'}}` que o
// código de convergência precisa ler. Por isso `e.next()` roda FORA de
// qualquer `try` deste hook: este hook só intercepta (e só pode transformar
// em erro) o que ELE MESMO valida; qualquer erro de uma etapa posterior
// (validação nativa de campo, índice único, etc.) atravessa intacto.
//
// ⚠️ RESTRIÇÃO DE ESCOPO DO JSVM — LEIA ANTES DE REFATORAR (lição de BUG-006,
// documentada em `alerta-escala.pb.js` e `seguranca-role-guard.pb.js`)
// ---------------------------------------------------------------------------
// Os callbacks de `onRecordCreateRequest`/`onRecordUpdateRequest` executam em
// uma VM ISOLADA que NÃO enxerga o escopo de topo deste arquivo. TUDO que o
// handler usa deve ser declarado DENTRO do handler. Um bloco `catch` de
// handler só pode usar literais e a própria variável de erro.
//
// POSTURA EM CASO DE ERRO INTERNO NA PRÓPRIA CHECAGEM DE CONFLITO:
// FAIL-CLOSED (mesma decisão e mesmo racional de `seguranca-role-guard.pb.js`)
// — se este guarda não conseguir determinar com certeza que a operação está
// livre de conflito, ele NEGA. O índice único (migration 182) permanece como
// segunda camada mesmo se este hook falhar aberto por algum caminho não
// previsto.
// ============================================================================

onRecordCreateRequest((e) => {
  const record = e.record;
  const estadoNovo = record.get('estado');

  if (estadoNovo !== 'cancelado') {
    try {
      const data = record.get('data');
      const dataFmt = data ? data.string().substring(0, 10) : '';

      if (dataFmt) {
        const pacienteId = record.get('paciente_id');

        const checarConflito = (cuidadoraId, campo, turno) => {
          if (!cuidadoraId) return null;
          const conflitos = $app.findRecordsByFilter(
            'atendimentos',
            'data >= {:inicio} && data <= {:fim} && estado != "cancelado" && ' + campo + ' = {:cuidadoraId}',
            '-created', 5, 0,
            { inicio: dataFmt + ' 00:00:00', fim: dataFmt + ' 23:59:59', cuidadoraId: cuidadoraId }
          );
          const outroPaciente = conflitos.find((c) => c.get('paciente_id') !== pacienteId);
          if (!outroPaciente) return null;

          let nomeCuidadora = 'A cuidadora selecionada';
          try {
            const c = $app.findRecordById('cuidadoras', cuidadoraId);
            if (c) nomeCuidadora = c.get('nome');
          } catch (err) {
            console.error('[bloqueio-conflito-escala] erro ao buscar cuidadora id=' + cuidadoraId + ': ' + err.message);
          }
          let nomeOutroPaciente = 'outro paciente';
          try {
            const p = $app.findRecordById('pacientes', outroPaciente.get('paciente_id'));
            if (p) nomeOutroPaciente = p.get('nome');
          } catch (err) {
            console.error('[bloqueio-conflito-escala] erro ao buscar paciente conflitante: ' + err.message);
          }
          return nomeCuidadora + ' já está escalada (' + turno + ') para "' + nomeOutroPaciente + '" em ' + dataFmt + '. Escolha outra cuidadora ou outro turno.';
        };

        const msgDiurno = checarConflito(record.get('cuidadora_diurno_id'), 'cuidadora_diurno_id', 'diurno');
        if (msgDiurno) {
          console.error('[bloqueio-conflito-escala] CREATE bloqueado (diurno): ' + msgDiurno);
          throw new BadRequestError(msgDiurno);
        }
        const msgNoturno = checarConflito(record.get('cuidadora_noturno_id'), 'cuidadora_noturno_id', 'noturno');
        if (msgNoturno) {
          console.error('[bloqueio-conflito-escala] CREATE bloqueado (noturno): ' + msgNoturno);
          throw new BadRequestError(msgNoturno);
        }
      }
    } catch (err) {
      if (err && err.status) throw err; // já é um erro de API (BadRequestError) — repropaga intacto
      console.error('[bloqueio-conflito-escala] erro nao tratado na checagem de conflito (CREATE): ' + (err && err.message ? err.message : String(err)));
      throw new BadRequestError('Não foi possível validar conflito de cuidadora. Operação bloqueada por segurança.');
    }
  }

  // Fora do try acima DE PROPÓSITO — ver nota "CUIDADO CRÍTICO DE DESENHO".
  e.next();
}, 'atendimentos');

onRecordUpdateRequest((e) => {
  const record = e.record;
  const estadoNovo = record.get('estado');

  if (estadoNovo !== 'cancelado') {
    try {
      const data = record.get('data');
      const dataFmt = data ? data.string().substring(0, 10) : '';

      if (dataFmt) {
        const pacienteId = record.get('paciente_id');
        const idAtual = record.id;

        const checarConflito = (cuidadoraId, campo, turno) => {
          if (!cuidadoraId) return null;
          const conflitos = $app.findRecordsByFilter(
            'atendimentos',
            'id != {:id} && data >= {:inicio} && data <= {:fim} && estado != "cancelado" && ' + campo + ' = {:cuidadoraId}',
            '-created', 5, 0,
            { id: idAtual, inicio: dataFmt + ' 00:00:00', fim: dataFmt + ' 23:59:59', cuidadoraId: cuidadoraId }
          );
          const outroPaciente = conflitos.find((c) => c.get('paciente_id') !== pacienteId);
          if (!outroPaciente) return null;

          let nomeCuidadora = 'A cuidadora selecionada';
          try {
            const c = $app.findRecordById('cuidadoras', cuidadoraId);
            if (c) nomeCuidadora = c.get('nome');
          } catch (err) {
            console.error('[bloqueio-conflito-escala] erro ao buscar cuidadora id=' + cuidadoraId + ': ' + err.message);
          }
          let nomeOutroPaciente = 'outro paciente';
          try {
            const p = $app.findRecordById('pacientes', outroPaciente.get('paciente_id'));
            if (p) nomeOutroPaciente = p.get('nome');
          } catch (err) {
            console.error('[bloqueio-conflito-escala] erro ao buscar paciente conflitante: ' + err.message);
          }
          return nomeCuidadora + ' já está escalada (' + turno + ') para "' + nomeOutroPaciente + '" em ' + dataFmt + '. Escolha outra cuidadora ou outro turno.';
        };

        const msgDiurno = checarConflito(record.get('cuidadora_diurno_id'), 'cuidadora_diurno_id', 'diurno');
        if (msgDiurno) {
          console.error('[bloqueio-conflito-escala] UPDATE bloqueado (diurno): ' + msgDiurno);
          throw new BadRequestError(msgDiurno);
        }
        const msgNoturno = checarConflito(record.get('cuidadora_noturno_id'), 'cuidadora_noturno_id', 'noturno');
        if (msgNoturno) {
          console.error('[bloqueio-conflito-escala] UPDATE bloqueado (noturno): ' + msgNoturno);
          throw new BadRequestError(msgNoturno);
        }
      }
    } catch (err) {
      if (err && err.status) throw err;
      console.error('[bloqueio-conflito-escala] erro nao tratado na checagem de conflito (UPDATE): ' + (err && err.message ? err.message : String(err)));
      throw new BadRequestError('Não foi possível validar conflito de cuidadora. Operação bloqueada por segurança.');
    }
  }

  // Fora do try acima DE PROPÓSITO — ver nota "CUIDADO CRÍTICO DE DESENHO".
  e.next();
}, 'atendimentos');

console.log('[bloqueio-conflito-escala] hook registrado — bloqueio real de conflito de cuidadora em atendimentos (create/update)');

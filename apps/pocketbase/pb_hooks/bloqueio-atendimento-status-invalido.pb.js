/// <reference path="../pb_data/types.d.ts" />
//
// bloqueio-atendimento-status-invalido.pb.js
// ============================================================================
// GL-002-R1 (GL002-OPS-002 / GL002-OPS-003) — fecha, na PERSISTÊNCIA, o gap
// encontrado na certificação GL-002: um atendimento FUTURO criado/editado
// direto pela API/UI (sem passar pela geração de escala) aceitava:
//   • paciente com status 'obito' (ou qualquer status != 'ativo');
//   • cuidadora com status 'inativo' (ou qualquer status != 'ativo').
//
// A REGRA JÁ EXISTE no domínio — `escalaEngine/validator.js` aplica a BR-012
// (BusinessRulesEngine): "paciente status != 'ativo' → suspenso, não escalar".
// Porém essa regra só era exercida no caminho de GERAÇÃO de escala; o caminho
// de escrita direta (`atendimentosService.criar/atualizar`) a contornava.
// Este hook apenas ENFORÇA a mesma regra na fronteira de persistência — não
// inventa regra nova (mesma postura de `bloqueio-conflito-escala.pb.js`, que
// enforça server-side a regra de conflito já certificada em CERT-OPS-03B).
//
// ESCOPO DELIBERADO — só bloqueia o que a certificação apontou e o que §16/§17
// da missão descrevem (atendimento FUTURO):
//   • estado 'cancelado' → NUNCA bloqueia (agenda liberada, ADR-LIFECYCLE-001).
//   • data <= hoje → NUNCA bloqueia (registro histórico/operacional é legítimo;
//     um paciente que faleceu ontem teve atendimentos reais até ontem).
//   • só data > hoje com paciente/cuidadora status != 'ativo' é bloqueado.
//
// POSTURA EM ERRO INTERNO: FAIL-OPEN (ao contrário do conflito de cuidadora,
// que é fail-closed). Uma falha transitória ao LER o status não deve bloquear
// uma operação legítima — e a BR-012 na geração de escala permanece como
// barreira primária. Só um status POSITIVAMENTE lido como != 'ativo' bloqueia.
//
// ⚠️ RESTRIÇÃO DE ESCOPO DO JSVM (lição BUG-006, ver alerta-escala.pb.js e
// bloqueio-conflito-escala.pb.js): o callback roda em VM ISOLADA que NÃO
// enxerga o escopo de módulo. TODA a lógica está declarada DENTRO de cada
// handler (create e update carregam cópias idênticas — de propósito). O `e.next()`
// fica FORA do try (uma violação de índice/validação nativa posterior deve
// atravessar intacta; este hook só transforma em erro o que ele mesmo valida).
// ⚠️ Qualquer mudança de regra precisa ser aplicada NOS DOIS handlers.
// ============================================================================

onRecordCreateRequest((e) => {
  const record = e.record;
  if (record.get('estado') !== 'cancelado') {
    try {
      const data = record.get('data');
      const dataFmt = data ? data.string().substring(0, 10) : '';
      const hojeFmt = new Date().toISOString().substring(0, 10);

      // Só atendimentos FUTUROS (estritamente após hoje).
      // ── C22 (GAP-OSE-001) — o corte do PACIENTE passa a ser a data efetiva ──
      //
      // Antes, a checagem inteira ficava dentro do portão `data > hoje`: um
      // paciente com alta efetiva em 03/09, registrada em 08/09, aceitava
      // atendimentos em 04–07/09 sem qualquer barreira — datas posteriores ao
      // encerramento assistencial, mas anteriores a "hoje".
      //
      // A decisão de produto do C22 é DATA CONTRA DATA:
      //     atendimento.data  >  paciente.data_saida  →  BLOQUEADO
      //     atendimento.data <=  paciente.data_saida  →  permitido
      // O dia DO evento é permitido de propósito (§9 do mandato): um plantão
      // prestado na manhã do óbito aconteceu e continua faturável pela cadeia
      // normal de Competência.
      //
      // A regra ANTIGA é preservada integralmente: sem `data_saida`, ou para
      // qualquer status que não seja alta/óbito, o corte continua sendo "hoje"
      // — mesmas recusas de antes, nem uma a mais. Só o caso alta/óbito COM
      // data efetiva registrada fica mais preciso.
      //
      // Fica NESTE hook, e não num hook novo, de propósito: é a mesma regra
      // ("paciente cujo status não permite novos atendimentos"), agora com a
      // referência de data correta. Duplicá-la num segundo arquivo criaria
      // duas fontes para a mesma decisão.
      const pacienteId = record.get('paciente_id');
      if (dataFmt && pacienteId) {
        let pac = null;
        try { pac = $app.findRecordById('pacientes', pacienteId); } catch (err) { pac = null; }
        if (pac) {
          const st = pac.get('status');
          if (st && st !== 'ativo') {
            const saida = pac.get('data_saida');
            const saidaFmt = saida ? saida.string().substring(0, 10) : '';
            const encerramento = (st === 'alta' || st === 'obito') && saidaFmt;
            const corte = encerramento ? saidaFmt : hojeFmt;
            if (dataFmt > corte) {
              if (encerramento) {
                const rotulo = st === 'obito' ? 'óbito' : 'alta';
                throw new BadRequestError('O paciente "' + (pac.get('nome') || pacienteId) + '" teve ' + rotulo + ' registrada em ' + saidaFmt + ' e não pode receber um atendimento em ' + dataFmt + '. Atendimentos até essa data permanecem válidos.');
              }
              throw new BadRequestError('O paciente "' + (pac.get('nome') || pacienteId) + '" está com status "' + st + '" e não pode receber um atendimento em data futura (' + dataFmt + '). Reative o paciente ou escolha outra data.');
            }
          }
        }
      }

      if (dataFmt && dataFmt > hojeFmt) {

        const checarCuidadora = (cuidadoraId, turno) => {
          if (!cuidadoraId) return;
          let c = null;
          try { c = $app.findRecordById('cuidadoras', cuidadoraId); } catch (err) { c = null; }
          if (c) {
            const st = c.get('status');
            if (st && st !== 'ativo') {
              throw new BadRequestError('A profissional "' + (c.get('nome') || cuidadoraId) + '" está com status "' + st + '" e não pode ser escalada (' + turno + ') para um atendimento futuro em ' + dataFmt + '. Escolha uma profissional ativa.');
            }
          }
        };
        checarCuidadora(record.get('cuidadora_diurno_id'), 'diurno');
        checarCuidadora(record.get('cuidadora_noturno_id'), 'noturno');
      }
    } catch (err) {
      if (err && err.status) throw err; // já é erro de API (BadRequestError) — repropaga
      // Fail-open: erro interno de leitura de status não bloqueia (ver nota).
      console.error('[bloqueio-atendimento-status-invalido] erro interno na checagem (CREATE, fail-open): ' + (err && err.message ? err.message : String(err)));
    }
  }
  e.next();
}, 'atendimentos');

onRecordUpdateRequest((e) => {
  const record = e.record;
  if (record.get('estado') !== 'cancelado') {
    try {
      const data = record.get('data');
      const dataFmt = data ? data.string().substring(0, 10) : '';
      const hojeFmt = new Date().toISOString().substring(0, 10);

      // ── C22 (GAP-OSE-001) — o corte do PACIENTE passa a ser a data efetiva ──
      //
      // Antes, a checagem inteira ficava dentro do portão `data > hoje`: um
      // paciente com alta efetiva em 03/09, registrada em 08/09, aceitava
      // atendimentos em 04–07/09 sem qualquer barreira — datas posteriores ao
      // encerramento assistencial, mas anteriores a "hoje".
      //
      // A decisão de produto do C22 é DATA CONTRA DATA:
      //     atendimento.data  >  paciente.data_saida  →  BLOQUEADO
      //     atendimento.data <=  paciente.data_saida  →  permitido
      // O dia DO evento é permitido de propósito (§9 do mandato): um plantão
      // prestado na manhã do óbito aconteceu e continua faturável pela cadeia
      // normal de Competência.
      //
      // A regra ANTIGA é preservada integralmente: sem `data_saida`, ou para
      // qualquer status que não seja alta/óbito, o corte continua sendo "hoje"
      // — mesmas recusas de antes, nem uma a mais. Só o caso alta/óbito COM
      // data efetiva registrada fica mais preciso.
      //
      // Fica NESTE hook, e não num hook novo, de propósito: é a mesma regra
      // ("paciente cujo status não permite novos atendimentos"), agora com a
      // referência de data correta. Duplicá-la num segundo arquivo criaria
      // duas fontes para a mesma decisão.
      const pacienteId = record.get('paciente_id');
      if (dataFmt && pacienteId) {
        let pac = null;
        try { pac = $app.findRecordById('pacientes', pacienteId); } catch (err) { pac = null; }
        if (pac) {
          const st = pac.get('status');
          if (st && st !== 'ativo') {
            const saida = pac.get('data_saida');
            const saidaFmt = saida ? saida.string().substring(0, 10) : '';
            const encerramento = (st === 'alta' || st === 'obito') && saidaFmt;
            const corte = encerramento ? saidaFmt : hojeFmt;
            if (dataFmt > corte) {
              if (encerramento) {
                const rotulo = st === 'obito' ? 'óbito' : 'alta';
                throw new BadRequestError('O paciente "' + (pac.get('nome') || pacienteId) + '" teve ' + rotulo + ' registrada em ' + saidaFmt + ' e não pode receber um atendimento em ' + dataFmt + '. Atendimentos até essa data permanecem válidos.');
              }
              throw new BadRequestError('O paciente "' + (pac.get('nome') || pacienteId) + '" está com status "' + st + '" e não pode receber um atendimento em data futura (' + dataFmt + '). Reative o paciente ou escolha outra data.');
            }
          }
        }
      }

      if (dataFmt && dataFmt > hojeFmt) {

        const checarCuidadora = (cuidadoraId, turno) => {
          if (!cuidadoraId) return;
          let c = null;
          try { c = $app.findRecordById('cuidadoras', cuidadoraId); } catch (err) { c = null; }
          if (c) {
            const st = c.get('status');
            if (st && st !== 'ativo') {
              throw new BadRequestError('A profissional "' + (c.get('nome') || cuidadoraId) + '" está com status "' + st + '" e não pode ser escalada (' + turno + ') para um atendimento futuro em ' + dataFmt + '. Escolha uma profissional ativa.');
            }
          }
        };
        checarCuidadora(record.get('cuidadora_diurno_id'), 'diurno');
        checarCuidadora(record.get('cuidadora_noturno_id'), 'noturno');
      }
    } catch (err) {
      if (err && err.status) throw err;
      console.error('[bloqueio-atendimento-status-invalido] erro interno na checagem (UPDATE, fail-open): ' + (err && err.message ? err.message : String(err)));
    }
  }
  e.next();
}, 'atendimentos');

console.log('[bloqueio-atendimento-status-invalido] hook registrado — bloqueia atendimento FUTURO para paciente/cuidadora com status != ativo (GL-002-R1, enforça BR-012 na persistência)');

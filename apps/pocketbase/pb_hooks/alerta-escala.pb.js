/// <reference path="../pb_data/types.d.ts" />
//
// alerta-escala.pb.js
// ============================================================================
// FASE 4 · Sprint 2 — Hardening pré-Go-Live. Ref.: BUG-006
// (homologacao/CERTIFICACAO_E2E_2026-07-27.md)
//
// ⚠️ RESTRIÇÃO DE ESCOPO DO JSVM DO POCKETBASE — LEIA ANTES DE REFATORAR
// ---------------------------------------------------------------------
// Os callbacks de `onRecordAfter*Success` (assim como os de `cronAdd`)
// executam em uma VM ISOLADA que NÃO enxerga o escopo de topo deste arquivo.
// Toda constante ou função declarada fora do callback é `undefined` dentro
// dele. Os globais injetados pelo PocketBase (`$app`, `Record`, `console`)
// continuam disponíveis — a perda é apenas dos símbolos do próprio módulo.
//
// Este arquivo declarava `jaExisteAlertaAtivo`, `criarAlerta` e `checkEscala`
// no escopo do módulo e os chamava de dentro dos handlers. Resultado: o
// handler entrava, lançava `ReferenceError` na primeira linha útil e nenhum
// alerta jamais era gerado.
//
// Comprovado empiricamente em 27/07/2026 (instância isolada, stdout
// capturado, dois atendimentos criados — um em conflito de cuidadora, outro
// sem cuidadora nenhuma):
//
//     [DIAG-ESCALA] handler CREATE entrou
//     [DIAG-ESCALA] typeof checkEscala=undefined | typeof criarAlerta=undefined
//                   | typeof jaExisteAlertaAtivo=undefined
//                   | typeof $app=object | typeof Record=function
//     [DIAG-ESCALA] EXCECAO no handler create: checkEscala is not defined
//     → delta de alertas gerados: 0
//
// Impacto em produção antes desta correção: 70 slots (data+turno+cuidadora)
// com a mesma cuidadora escalada em até 4 pacientes simultâneos, e ZERO
// alertas `escala_conflito_cuidadora` emitidos. O mesmo vale para
// `escala_sem_cobertura`.
//
// Diferença em relação ao defeito gêmeo do Sprint 1
// (`reconciliacao-ativacao-contrato.pb.js`): lá o próprio `catch` referenciava
// um símbolo do módulo e lançava sua própria exceção, produzindo silêncio
// absoluto. Aqui o `catch` usa apenas literal + variável de erro, então a
// falha SEMPRE foi registrada em stdout — ninguém estava lendo.
//
// Referência de um hook que sempre funcionou: `alerta-margem-baixa.pb.js`,
// que declara toda a lógica inline dentro do handler.
//
// REGRAS PARA QUEM MEXER AQUI:
//   1. TUDO que o handler usa deve ser declarado DENTRO do handler.
//   2. Um bloco `catch` de handler só pode usar literais e a própria variável
//      de erro.
//
// NOTA SOBRE A DUPLICAÇÃO: os dois handlers (create e update) carregam cópias
// idênticas dos auxiliares. É consequência direta da restrição acima —
// extrair para o escopo do módulo é exatamente o que quebrava. Qualquer
// alteração de regra precisa ser aplicada NOS DOIS blocos.
//
// A lógica de negócio abaixo é byte-a-byte a original: mesmos critérios de
// alerta, mesmos filtros, mesma deduplicação, mesmas mensagens.
// ============================================================================

onRecordAfterCreateSuccess((e) => {
  try {
    const jaExisteAlertaAtivo = (descricao) => {
      try {
        const existentes = $app.findRecordsByFilter(
          "alertas",
          "descricao = {:descricao} && status = 'ativo'",
          "-created", 1, 0,
          { descricao: descricao }
        );
        return existentes.length > 0;
      } catch(err) {
        console.error("[alerta-escala] Erro ao verificar alerta duplicado:", err.message);
        return false;
      }
    };

    const criarAlerta = (tipo, descricao) => {
      try {
        if (jaExisteAlertaAtivo(descricao)) return;
        const alerta = new Record($app.findCollectionByNameOrId("alertas"));
        alerta.set("tipo", tipo);
        alerta.set("descricao", descricao);
        alerta.set("status", "ativo");
        $app.save(alerta);
      } catch(err) {
        console.error("[alerta-escala] Erro ao criar alerta tipo=" + tipo + ":", err.message);
      }
    };

    const checkEscala = (record) => {
      try {
        const data = record.get("data");
        // BUG-006b: `data` é um `types.DateTime` do PocketBase proxiado para o
        // JSVM — NÃO é string nem `Date` (comprovado: typeof=object,
        // instanceof Date=false, métodos próprios add/addDate/after/before/
        // compare/equal/isZero/marshalJSON/scan/string/sub/time/unix/value).
        // `.string()` é o acessor próprio do tipo, que devolve
        // "YYYY-MM-DD HH:MM:SS.sssZ". Chamar `.substring()` direto no objeto
        // lançava "Object has no member 'substring'" e abortava checkEscala.
        const dataFmt = data ? data.string().substring(0, 10) : "";
        const pacienteId = record.get("paciente_id");
        const cuidadoraDiurnoId = record.get("cuidadora_diurno_id");
        const cuidadoraNoturnoId = record.get("cuidadora_noturno_id");

        let nomePaciente = "Paciente";
        try {
          const paciente = $app.findRecordById("pacientes", pacienteId);
          if (paciente) nomePaciente = paciente.get("nome");
        } catch(err) {
          console.error("[alerta-escala] Erro ao buscar paciente id=" + pacienteId + ":", err.message);
        }

        if (!cuidadoraDiurnoId && !cuidadoraNoturnoId) {
          criarAlerta("escala_sem_cobertura", nomePaciente + " - Plantão sem cuidadora em " + dataFmt);
        }

        const checkConflito = (cuidadoraId, turno, campo) => {
          try {
            if (!cuidadoraId) return;
            const conflitos = $app.findRecordsByFilter(
              "atendimentos",
              "id != {:id} && data >= {:inicio} && data <= {:fim} && " + campo + " = {:cuidadoraId}",
              "-created", 5, 0,
              { id: record.id, inicio: dataFmt + " 00:00:00", fim: dataFmt + " 23:59:59", cuidadoraId: cuidadoraId }
            );
            const conflitoOutroPaciente = conflitos.find((c) => c.get("paciente_id") !== pacienteId);
            if (conflitoOutroPaciente) {
              let nomeCuidadora = "Cuidadora";
              try {
                const c = $app.findRecordById("cuidadoras", cuidadoraId);
                if (c) nomeCuidadora = c.get("nome");
              } catch(err) {
                console.error("[alerta-escala] Erro ao buscar cuidadora id=" + cuidadoraId + ":", err.message);
              }
              let nomeOutroPaciente = "outro paciente";
              try {
                const p = $app.findRecordById("pacientes", conflitoOutroPaciente.get("paciente_id"));
                if (p) nomeOutroPaciente = p.get("nome");
              } catch(err) {
                console.error("[alerta-escala] Erro ao buscar paciente conflitante:", err.message);
              }
              criarAlerta("escala_conflito_cuidadora", nomeCuidadora + " está escalada (" + turno + ") para \"" + nomePaciente + "\" e \"" + nomeOutroPaciente + "\" em " + dataFmt);
            }
          } catch(err) {
            console.error("[alerta-escala] Erro ao verificar conflito turno=" + turno + ":", err.message);
          }
        };

        checkConflito(cuidadoraDiurnoId, "diurno", "cuidadora_diurno_id");
        checkConflito(cuidadoraNoturnoId, "noturno", "cuidadora_noturno_id");
      } catch(err) {
        console.error("[alerta-escala] Erro geral em checkEscala record=" + record.id + ":", err.message);
      }
    };

    checkEscala(e.record);
  } catch(err) {
    console.error("[alerta-escala] Erro no handler create: " + (err && err.message ? err.message : String(err)));
  }
  e.next();
}, "atendimentos");

onRecordAfterUpdateSuccess((e) => {
  try {
    const jaExisteAlertaAtivo = (descricao) => {
      try {
        const existentes = $app.findRecordsByFilter(
          "alertas",
          "descricao = {:descricao} && status = 'ativo'",
          "-created", 1, 0,
          { descricao: descricao }
        );
        return existentes.length > 0;
      } catch(err) {
        console.error("[alerta-escala] Erro ao verificar alerta duplicado:", err.message);
        return false;
      }
    };

    const criarAlerta = (tipo, descricao) => {
      try {
        if (jaExisteAlertaAtivo(descricao)) return;
        const alerta = new Record($app.findCollectionByNameOrId("alertas"));
        alerta.set("tipo", tipo);
        alerta.set("descricao", descricao);
        alerta.set("status", "ativo");
        $app.save(alerta);
      } catch(err) {
        console.error("[alerta-escala] Erro ao criar alerta tipo=" + tipo + ":", err.message);
      }
    };

    // GL-002-R1 (GL002-ALT-003) — CICLO DE VIDA: resolve alertas ATIVOS cuja
    // causa desapareceu. Declarado dentro do handler (escopo JSVM, BUG-006).
    const resolverAlertasPorDescricao = (descricao) => {
      try {
        const ativos = $app.findRecordsByFilter(
          "alertas",
          "descricao = {:descricao} && status = 'ativo'",
          "-created", 50, 0,
          { descricao: descricao }
        );
        for (let i = 0; i < ativos.length; i++) {
          ativos[i].set("status", "resolvido");
          $app.save(ativos[i]);
        }
      } catch(err) {
        console.error("[alerta-escala] Erro ao resolver alerta:", err.message);
      }
    };

    const checkEscala = (record) => {
      try {
        const data = record.get("data");
        // BUG-006b — ver comentário idêntico no handler de create acima.
        const dataFmt = data ? data.string().substring(0, 10) : "";
        const pacienteId = record.get("paciente_id");
        const cuidadoraDiurnoId = record.get("cuidadora_diurno_id");
        const cuidadoraNoturnoId = record.get("cuidadora_noturno_id");

        let nomePaciente = "Paciente";
        try {
          const paciente = $app.findRecordById("pacientes", pacienteId);
          if (paciente) nomePaciente = paciente.get("nome");
        } catch(err) {
          console.error("[alerta-escala] Erro ao buscar paciente id=" + pacienteId + ":", err.message);
        }

        const _descGapCobertura = nomePaciente + " - Plantão sem cuidadora em " + dataFmt;
        if (!cuidadoraDiurnoId && !cuidadoraNoturnoId) {
          criarAlerta("escala_sem_cobertura", _descGapCobertura);
        } else {
          // GL-002-R1 (GL002-ALT-003): a cobertura foi resolvida (agora há
          // cuidadora neste plantão) → o alerta de "sem cobertura" deste
          // paciente+data não deve permanecer ativo.
          resolverAlertasPorDescricao(_descGapCobertura);
        }

        const checkConflito = (cuidadoraId, turno, campo) => {
          try {
            if (!cuidadoraId) return;
            const conflitos = $app.findRecordsByFilter(
              "atendimentos",
              "id != {:id} && data >= {:inicio} && data <= {:fim} && " + campo + " = {:cuidadoraId}",
              "-created", 5, 0,
              { id: record.id, inicio: dataFmt + " 00:00:00", fim: dataFmt + " 23:59:59", cuidadoraId: cuidadoraId }
            );
            const conflitoOutroPaciente = conflitos.find((c) => c.get("paciente_id") !== pacienteId);
            if (conflitoOutroPaciente) {
              let nomeCuidadora = "Cuidadora";
              try {
                const c = $app.findRecordById("cuidadoras", cuidadoraId);
                if (c) nomeCuidadora = c.get("nome");
              } catch(err) {
                console.error("[alerta-escala] Erro ao buscar cuidadora id=" + cuidadoraId + ":", err.message);
              }
              let nomeOutroPaciente = "outro paciente";
              try {
                const p = $app.findRecordById("pacientes", conflitoOutroPaciente.get("paciente_id"));
                if (p) nomeOutroPaciente = p.get("nome");
              } catch(err) {
                console.error("[alerta-escala] Erro ao buscar paciente conflitante:", err.message);
              }
              criarAlerta("escala_conflito_cuidadora", nomeCuidadora + " está escalada (" + turno + ") para \"" + nomePaciente + "\" e \"" + nomeOutroPaciente + "\" em " + dataFmt);
            }
          } catch(err) {
            console.error("[alerta-escala] Erro ao verificar conflito turno=" + turno + ":", err.message);
          }
        };

        checkConflito(cuidadoraDiurnoId, "diurno", "cuidadora_diurno_id");
        checkConflito(cuidadoraNoturnoId, "noturno", "cuidadora_noturno_id");
      } catch(err) {
        console.error("[alerta-escala] Erro geral em checkEscala record=" + record.id + ":", err.message);
      }
    };

    checkEscala(e.record);
  } catch(err) {
    console.error("[alerta-escala] Erro no handler update: " + (err && err.message ? err.message : String(err)));
  }
  e.next();
}, "atendimentos");

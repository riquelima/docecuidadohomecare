/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  // Corrige os atendimentos do paciente Galeno gravados com a data 1 dia
  // atrasada pelo bug de fuso horário em useGerarEscala.js (corrigido nesta
  // mesma entrega). O lote inteiro gerado em 2026-06-16 22:33:23 está
  // deslocado -1 dia — inclusive os registros que caem em seg/ter/qua/qui,
  // pois a grade do Galeno é seg-sex (5 dias consecutivos) e o deslocamento
  // de -1 dia ainda "parece" válido visualmente (ex: quinta gravada como
  // quarta). Por isso a correção é por lote (filtro de `created`), não por
  // dia da semana — testar "está fora da grade?" identificaria só os casos
  // que caem em sáb/dom, deixando o restante do lote silenciosamente errado.
  try {
    const PACIENTE_GALENO_ID = "wsdkhvyorasvo20";
    const registros = app.findRecordsByFilter(
      "atendimentos",
      `paciente_id = "${PACIENTE_GALENO_ID}" && created >= "2026-06-16 22:33:23.000Z" && created <= "2026-06-16 22:33:24.000Z"`,
      "",
      500,
      0
    );

    registros.forEach((r) => {
      const d = new Date(r.get("data"));
      const corrigida = new Date(d.getTime() + 24 * 60 * 60 * 1000);
      r.set("data", corrigida.toISOString());
      app.save(r);
    });

    console.log(`fix_galeno_escala_data: ${registros.length} atendimentos corrigidos (+1 dia)`);
  } catch (e) {
    console.log("fix_galeno_escala_data: ", e);
  }
}, (app) => {
  // Down: reverte o mesmo lote, deslocando -1 dia.
  try {
    const PACIENTE_GALENO_ID = "wsdkhvyorasvo20";
    const registros = app.findRecordsByFilter(
      "atendimentos",
      `paciente_id = "${PACIENTE_GALENO_ID}" && created >= "2026-06-16 22:33:23.000Z" && created <= "2026-06-16 22:33:24.000Z"`,
      "",
      500,
      0
    );
    registros.forEach((r) => {
      const d = new Date(r.get("data"));
      const revertida = new Date(d.getTime() - 24 * 60 * 60 * 1000);
      r.set("data", revertida.toISOString());
      app.save(r);
    });
  } catch (e) {
    console.log("fix_galeno_escala_data (down): ", e);
  }
});


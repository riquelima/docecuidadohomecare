/// <reference path="../pb_data/types.d.ts" />

onRecordAfterCreateSuccess((e) => {
  try {
    if (e.record.get("status") !== "pendente") { e.next(); return; }

    const cuidadoraId = e.record.get("cuidadora_id");
    const mes = e.record.get("mes");
    const totalPago = e.record.get("total_pago") || 0;
    const totalAtendimentos = e.record.get("total_atendimentos") || 0;
    const saldoPagar = e.record.get("saldo_pagar") || (totalAtendimentos - totalPago);

    let nomeCuidadora = "Cuidadora";
    try {
      const cuidadora = $app.findRecordById("cuidadoras", cuidadoraId);
      if (cuidadora) nomeCuidadora = cuidadora.get("nome");
    } catch(e) {
      console.error("[alerta-pagamento-pendente] Erro ao buscar cuidadora id=" + cuidadoraId + ":", e.message);
    }

    const descricao = nomeCuidadora + " - Pagamento pendente de R$ " + saldoPagar + " referente a " + mes;

    const alerta = new Record($app.findCollectionByNameOrId("alertas"));
    alerta.set("tipo", "pagamento_cuidadora");
    alerta.set("descricao", descricao);
    alerta.set("status", "ativo");
    $app.save(alerta);
  } catch(err) {
    console.error("[alerta-pagamento-pendente] Erro ao criar alerta para pagamento id=" + e.record.id + ":", err.message);
  }
  e.next();
}, "pagamentos_cuidadoras");

// ============================================================================
// AUTO-RESOLUÇÃO (aditivo) — espelha o padrão já usado em
// `alerta-escala.pb.js` (handler `onRecordAfterUpdateSuccess`, resolve
// alertas ATIVOS cuja causa deixou de existir): quando um pagamento marcado
// `pendente` chega a `status = "pago"` (quitação total, via
// `usePagamentos.js`, sempre um `update()` — nunca `create()`), o alerta
// crítico `pagamento_cuidadora` correspondente deixa de ter causa real e
// hoje NUNCA é resolvido automaticamente (achado da auditoria
// SMART_HEADER_FINANCEIRO_AUDITORIA_2026-08-26.md, seção 5): fica "ativo"
// para sempre até um humano clicar "Resolver" na Central de Alertas.
//
// Diferença em relação a `alerta-escala.pb.js`: lá a descrição do alerta
// (ex. "Fulano - Plantão sem cuidadora em 2026-08-05") não contém nenhum
// valor que mude entre a criação e a resolução, então dá para reconstruir a
// descrição inteira e comparar por igualdade exata. Aqui a descrição
// embute o SALDO DEVEDOR NO MOMENTO DA CRIAÇÃO ("... Pagamento pendente de
// R$ {saldoPagar} referente a {mes}") — um valor que muda a cada pagamento
// parcial — então reconstruir a string inteira para bater por igualdade
// não funciona. Em vez disso: filtra candidatos no banco por
// tipo/status/nome da cuidadora (`~`, contém) e confirma no JS que a
// descrição começa com o prefixo fixo ("{nome} - Pagamento pendente") e
// termina exatamente em "referente a {mes}" — evita tanto falso positivo
// de nome parcial quanto colisão de substring entre meses (ex. "2026-1"
// dentro de "2026-11"). `pagamentos_cuidadoras` tem no máximo 1
// registro/mês/cuidadora (ver `1782230000_023_performance_indexes.js`),
// então esse par (nome, mês) identifica o alerta de origem de forma
// unívoca na prática, do mesmo jeito que a descrição exata identifica o
// alerta de escala.
//
// NÃO remove nem altera a criticidade do alerta (`tiposAlerta.js` continua
// classificando `pagamento_cuidadora` como crítico) — só adiciona a
// resolução automática que faltava. Mecanismo de criação acima intocado.
// ============================================================================
onRecordAfterUpdateSuccess((e) => {
  try {
    if (e.record.get("status") !== "pago") { e.next(); return; }

    const cuidadoraId = e.record.get("cuidadora_id");
    const mes = e.record.get("mes");

    let nomeCuidadora = "Cuidadora";
    try {
      const cuidadora = $app.findRecordById("cuidadoras", cuidadoraId);
      if (cuidadora) nomeCuidadora = cuidadora.get("nome");
    } catch(err) {
      console.error("[alerta-pagamento-pendente] Erro ao buscar cuidadora id=" + cuidadoraId + ":", err.message);
    }

    try {
      const prefixo = nomeCuidadora + " - Pagamento pendente";
      const sufixo = " referente a " + mes;
      const candidatos = $app.findRecordsByFilter(
        "alertas",
        "tipo = 'pagamento_cuidadora' && status = 'ativo' && descricao ~ {:nomeCuidadora}",
        "-created", 50, 0,
        { nomeCuidadora: nomeCuidadora }
      );
      for (let i = 0; i < candidatos.length; i++) {
        const descricao = candidatos[i].get("descricao") || "";
        if (descricao.indexOf(prefixo) === 0 && descricao.indexOf(sufixo, descricao.length - sufixo.length) !== -1) {
          candidatos[i].set("status", "resolvido");
          $app.save(candidatos[i]);
        }
      }
    } catch(err) {
      console.error("[alerta-pagamento-pendente] Erro ao resolver alerta para pagamento id=" + e.record.id + ":", err.message);
    }
  } catch(err) {
    console.error("[alerta-pagamento-pendente] Erro no handler update: " + (err && err.message ? err.message : String(err)));
  }
  e.next();
}, "pagamentos_cuidadoras");

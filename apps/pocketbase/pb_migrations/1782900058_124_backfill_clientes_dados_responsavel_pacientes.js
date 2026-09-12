/// <reference path="../pb_data/types.d.ts" />
//
// Migration 124 — Fase C1 (Consolidação da Fonte Oficial Única), Grupo 3
//
// Backfill de `clientes.nome/cpf_cnpj/telefone/whatsapp/email` a partir dos
// campos legados de `pacientes` (responsavel_financeiro, cpf_responsavel,
// telefone_responsavel, whatsapp_responsavel, email_responsavel). Migração de
// DADOS — nenhuma alteração de schema/collection (todos os campos já existem
// desde a migration 040).
//
// Contexto (DEC-009, Matriz de Consolidação, Grupo 3): categoria "Dados
// Cadastrais" — Fonte Oficial passa a ser `clientes`, com `pacientes.*` como
// cópia legada a congelar. Diferente dos Grupos 1/2 (onde o destino
// `contratos` já existia por paciente via `paciente_id`), aqui o vínculo é
// `pacientes.cliente_id` (migration 046) — só existe quando o paciente
// nasceu de um Contrato Vigente (ADR-D031/D032). Pacientes sem `cliente_id`
// (cadastros legados anteriores a essa arquitetura) ficam FORA desta
// migration — continuam servidos pelo fallback legado no código
// (documentContextBuilder.js/GerarDocumentoModal.jsx), sem Cliente para
// backfillar.
//
// Critério de elegibilidade por paciente:
//   - deve ter `cliente_id` preenchido e o Cliente referenciado deve existir;
//   - só grava em cada campo do Cliente quando ele estiver vazio E o campo
//     legado correspondente em `pacientes` tiver valor — nunca sobrescreve
//     dado já existente no Cliente (mesmo princípio das migrations 122/123 e
//     de DEC-003: dado existente nunca é substituído silenciosamente; também
//     protege o Cliente que já foi editado diretamente pelo usuário após sua
//     criação, o que deve prevalecer sobre o cadastro antigo do Paciente).
//
// Mapeamento (mesmo da Matriz de Consolidação, Grupo 3):
//   pacientes.responsavel_financeiro  -> clientes.nome
//   pacientes.cpf_responsavel         -> clientes.cpf_cnpj
//   pacientes.telefone_responsavel    -> clientes.telefone
//   pacientes.whatsapp_responsavel    -> clientes.whatsapp
//   pacientes.email_responsavel       -> clientes.email
//
// Fora do escopo: `parentesco_responsavel/parentesco_cliente` (já resolvido
// na migration 122, Grupo 1 — vive na relação Paciente, não no Cliente) e
// `contratos.cpf_responsavel_financeiro` (Snapshot Jurídico, propositalmente
// não sincronizado com o cadastro — ver DEC-009).
//
migrate((app) => {
  const stats = {
    pacientesComClienteVinculado: 0,
    atualizados: 0,
    puladosSemCampoLegado: 0,
    puladosJaTinhaOficial: 0,
    puladosClienteNaoEncontrado: 0,
    puladosSemClienteId: 0,
    errosSave: 0,
  };
  const excecoes = [];

  const todosPacientes = app.findRecordsByFilter('pacientes', '', '-created', 99999, 0);

  for (const paciente of todosPacientes) {
    const clienteId = paciente.get('cliente_id');
    if (!clienteId) {
      stats.puladosSemClienteId++;
      continue;
    }

    stats.pacientesComClienteVinculado++;

    let cliente;
    try {
      cliente = app.findRecordById('clientes', clienteId);
    } catch (e) {
      stats.puladosClienteNaoEncontrado++;
      excecoes.push(`[124][EXCEÇÃO] Paciente ${paciente.id}: cliente_id ${clienteId} não encontrado.`);
      continue;
    }

    const patch = {};

    const nomeOficial = cliente.get('nome');
    const nomeLegado = paciente.get('responsavel_financeiro');
    if ((!nomeOficial || String(nomeOficial).trim() === '') && nomeLegado) {
      patch.nome = nomeLegado;
    }

    const cpfOficial = cliente.get('cpf_cnpj');
    const cpfLegado = paciente.get('cpf_responsavel');
    if ((!cpfOficial || String(cpfOficial).trim() === '') && cpfLegado) {
      patch.cpf_cnpj = cpfLegado;
    }

    const telefoneOficial = cliente.get('telefone');
    const telefoneLegado = paciente.get('telefone_responsavel');
    if ((!telefoneOficial || String(telefoneOficial).trim() === '') && telefoneLegado) {
      patch.telefone = telefoneLegado;
    }

    const whatsappOficial = cliente.get('whatsapp');
    const whatsappLegado = paciente.get('whatsapp_responsavel');
    if ((!whatsappOficial || String(whatsappOficial).trim() === '') && whatsappLegado) {
      patch.whatsapp = whatsappLegado;
    }

    const emailOficial = cliente.get('email');
    const emailLegado = paciente.get('email_responsavel');
    if ((!emailOficial || String(emailOficial).trim() === '') && emailLegado) {
      patch.email = emailLegado;
    }

    if (Object.keys(patch).length === 0) {
      if (nomeOficial || cpfOficial || telefoneOficial || whatsappOficial || emailOficial) {
        stats.puladosJaTinhaOficial++;
      } else {
        stats.puladosSemCampoLegado++;
      }
      continue;
    }

    try {
      Object.entries(patch).forEach(([campo, valor]) => cliente.set(campo, valor));
      app.save(cliente);
      stats.atualizados++;
    } catch (e) {
      stats.errosSave++;
      excecoes.push(`[124][ERRO] Falha ao atualizar cliente ${clienteId} (paciente ${paciente.id}): ${e.message}`);
    }
  }

  console.log('[124] ─── Backfill dados do responsável (nome/cpf_cnpj/telefone/whatsapp/email) — Fase C1 / Grupo 3 — Relatório ───');
  console.log(`[124] Pacientes com cliente_id vinculado                   : ${stats.pacientesComClienteVinculado}`);
  console.log(`[124] Clientes atualizados                                : ${stats.atualizados}`);
  console.log(`[124] Pulados — já tinha algum campo oficial preenchido   : ${stats.puladosJaTinhaOficial}`);
  console.log(`[124] Pulados — sem nenhum campo legado para copiar       : ${stats.puladosSemCampoLegado}`);
  console.log(`[124] Pulados — cliente_id referenciava registro inexist. : ${stats.puladosClienteNaoEncontrado}`);
  console.log(`[124] Pulados — paciente sem cliente_id (fora do escopo)  : ${stats.puladosSemClienteId}`);
  console.log(`[124] Erros de gravação                                    : ${stats.errosSave}`);
  console.log('[124] ────────────────────────────────────────────────────────────────────────────');
  if (excecoes.length > 0) {
    console.warn('[124] Relatório de exceções (requer análise manual, nenhuma ação automática):');
    excecoes.forEach((e) => console.warn(`  ${e}`));
  }

}, (app) => {
  // DOWN — não reversível com precisão, mesmo motivo documentado na migration
  // 123: não registramos o valor anterior de cada campo (sempre vazio antes
  // do backfill), e os campos do Cliente podem legitimamente ter sido
  // editados por outro caminho (tela de Cliente, conversão de Lead) depois
  // desta migration rodar. DOWN é um no-op deliberado.
  console.log('[124] DOWN: no-op deliberado — ver comentário no arquivo da migration para o motivo.');
});

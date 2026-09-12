/// <reference path="../pb_data/types.d.ts" />
//
// Migration 166 — Consolidação Documentos/Anexos (Fase 1 — Fundação).
//
// Contexto: o usuário solicitou a consolidação definitiva da gestão de
// anexos do Salutis Care OS em um único módulo reutilizável (Documentos →
// Anexos), capaz de vincular arquivos a 12 tipos de entidade (Profissionais,
// Pacientes, Leads, Propostas, Contratos, Empresas/Clientes, Escalas, PAD,
// Documentos/SDP, Recebimentos, Pagamentos, Usuários) via um modelo genérico
// entityType/entityId — nunca dependendo apenas do nome da entidade.
//
// Decisão arquitetural (aprovada pelo usuário, 2026-07-23): estender
// `documento_vinculos` (modelo híbrido já existente desde a migration 060)
// em vez de redesenhar `documentos_arquivos` diretamente. A própria migration
// 060 já previa esta ampliação em seu comentário original: "Lista fechada
// por ora (PAD/Empresa/Colaborador/Cliente); Service valida contra esta
// lista antes de gravar. Adicionar um valor novo aqui no futuro é edição de
// select, não migration de schema nova — é exatamente o ganho que motivou
// este modelo híbrido."
//
// Achado durante a investigação: de ["planos_assistenciais","empresa",
// "colaboradores","clientes"], os valores "empresa" e "colaboradores" NUNCA
// corresponderam a uma collection real do PocketBase (confirmado contra a
// listagem completa de collections em produção) — resíduo de um desenho
// anterior. Removidos nesta migration; "planos_assistenciais" e "clientes"
// já eram válidos e permanecem.
//
// RBAC (decisão aprovada, 2026-07-23 — "preservar acesso restritivo por tipo
// de vínculo"): `documentos_arquivos` e `documento_vinculos` têm hoje leitura
// ampla (admin/coordenacao/rh/financeiro/enfermagem/comercial/visualizacao,
// migration 061), enquanto `documentos_cuidadoras` (docs de compliance de RH
// sobre a cuidadora — ASO, contrato de trabalho etc., a ser desativada na
// Fase 3) tem leitura mais restrita (admin/rh/coordenacao/visualizacao — sem
// financeiro/enfermagem/comercial). Consolidar tudo em Anexos sem tratamento
// especial afrouxaria a restrição de `documentos_cuidadoras`; aplicar a
// restrição a TODO `documentos_arquivos` estreitaria o acesso hoje concedido
// a anexos de paciente/contrato. Solução: RBAC em nível de registro —
// financeiro/enfermagem/comercial mantêm leitura ampla, EXCETO quando o
// anexo está vinculado a uma cuidadora (via `profissional_id` em
// documentos_arquivos, ou via `entidade_colecao = 'cuidadoras'` em
// documento_vinculos) — replicando exatamente a restrição pré-existente de
// documentos_cuidadoras, sem afrouxar nem estreitar nenhum dos dois RBACs
// atuais. createRule/updateRule/deleteRule NÃO são tocados (já idênticos
// entre as 3 collections: escrita admin/coordenacao/rh, exclusão admin).
//
// Nenhum campo novo é criado nesta migration — nem em documentos_arquivos
// (que já tem `profissional_id`) nem em documento_vinculos (que já tem
// `entidade_colecao`). Nenhuma linha existe hoje em nenhuma das 3
// collections em produção (confirmado antes de escrever esta migration) —
// não há dado a migrar.

migrate((app) => {
  const AUTH  = "@request.auth.id != ''";
  const ADMIN = "@request.auth.role = 'admin'";
  const COORD = "@request.auth.role = 'coordenacao'";
  const RH    = "@request.auth.role = 'rh'";
  const VIS   = "@request.auth.role = 'visualizacao'";
  const FIN   = "@request.auth.role = 'financeiro'";
  const ENF   = "@request.auth.role = 'enfermagem'";
  const COM   = "@request.auth.role = 'comercial'";

  function or() {
    return "(" + Array.prototype.slice.call(arguments).join(" || ") + ")";
  }
  function authAnd(expr) {
    return AUTH + " && " + expr;
  }

  // Sempre pode ler (mesmo público restrito de documentos_cuidadoras hoje).
  const BASE_AMPLA = or(ADMIN, COORD, RH, VIS);
  // Só pode ler fora do escopo sensível de cuidadora (mesmo público adicional
  // que documentos_arquivos ganhou na migration 061).
  const LEITURA_CONDICIONAL = or(FIN, ENF, COM);

  const NOVOS_VALORES_ENTIDADE = [
    'cuidadoras', 'pacientes', 'leads', 'propostas', 'contratos', 'clientes',
    'atendimentos', 'planos_assistenciais', 'documentos_gerados',
    'recebimentos_clientes', 'pagamentos_cuidadoras', 'users',
  ];

  // ── 1) documento_vinculos: amplia entidade_colecao para as 12 entidades ──
  const colVinc = app.findCollectionByNameOrId('documento_vinculos');
  const campoEntidade = colVinc.fields.getByName('entidade_colecao');
  if (!campoEntidade) {
    throw new Error('[166] Campo entidade_colecao não encontrado em documento_vinculos.');
  }
  campoEntidade.values = NOVOS_VALORES_ENTIDADE;

  colVinc.listRule = authAnd(or(BASE_AMPLA, "(entidade_colecao != 'cuidadoras' && " + LEITURA_CONDICIONAL + ")"));
  colVinc.viewRule = colVinc.listRule;
  // createRule / updateRule / deleteRule inalterados (já corretos desde a migration 060).
  app.save(colVinc);

  // ── 2) documentos_arquivos: RBAC de leitura em nível de registro ──
  const colArq = app.findCollectionByNameOrId('documentos_arquivos');
  colArq.listRule = authAnd(or(BASE_AMPLA, "(profissional_id = '' && " + LEITURA_CONDICIONAL + ")"));
  colArq.viewRule = colArq.listRule;
  // createRule / updateRule / deleteRule inalterados (já corretos desde a migration 060).
  app.save(colArq);

  console.log('[166] ─── Consolidação Documentos/Anexos — Fase 1 (Fundação) ───────');
  console.log('[166] documento_vinculos.entidade_colecao: ' + NOVOS_VALORES_ENTIDADE.join(', '));
  console.log('[166] RBAC de leitura em nível de registro aplicado a documentos_arquivos');
  console.log('[166] e documento_vinculos (restrição de cuidadora preservada, sem');
  console.log('[166] afrouxar nem estreitar o acesso hoje concedido a nenhuma das 2).');
  console.log('[166] createRule/updateRule/deleteRule inalterados em ambas.');
  console.log('[166] ────────────────────────────────────────────────────────────────');

}, (app) => {
  // DOWN: restaura o estado exato anterior (migration 061 + valores originais da 060).
  const AUTH  = "@request.auth.id != ''";
  const ADMIN = "@request.auth.role = 'admin'";
  const COORD = "@request.auth.role = 'coordenacao'";
  const RH    = "@request.auth.role = 'rh'";
  const FIN   = "@request.auth.role = 'financeiro'";
  const ENF   = "@request.auth.role = 'enfermagem'";
  const COM   = "@request.auth.role = 'comercial'";
  const VIS   = "@request.auth.role = 'visualizacao'";

  function or() {
    return "(" + Array.prototype.slice.call(arguments).join(" || ") + ")";
  }
  const DOC_READ_AMPLIADO = AUTH + " && " + or(ADMIN, COORD, RH, FIN, ENF, COM, VIS);

  try {
    const colVinc = app.findCollectionByNameOrId('documento_vinculos');
    const campoEntidade = colVinc.fields.getByName('entidade_colecao');
    if (campoEntidade) {
      campoEntidade.values = ['planos_assistenciais', 'empresa', 'colaboradores', 'clientes'];
    }
    colVinc.listRule = DOC_READ_AMPLIADO;
    colVinc.viewRule = DOC_READ_AMPLIADO;
    app.save(colVinc);
  } catch (e) {
    console.warn('[166] DOWN ERRO em documento_vinculos: ' + e.message);
  }

  try {
    const colArq = app.findCollectionByNameOrId('documentos_arquivos');
    colArq.listRule = DOC_READ_AMPLIADO;
    colArq.viewRule = DOC_READ_AMPLIADO;
    app.save(colArq);
  } catch (e) {
    console.warn('[166] DOWN ERRO em documentos_arquivos: ' + e.message);
  }

  console.log('[166] DOWN: RBAC e entidade_colecao revertidos ao estado da migration 061.');
});

/**
 * Ata de Reunião v1.0 — módulo de contexto (namespace `ata`).
 *
 * Função PURA: recebe os dados de uma reunião já coletados por quem chama
 * (formulário, integração, fixture de homologação) e devolve o namespace
 * `ata.*` no formato exigido pelos placeholders de `template.js`. Nenhum
 * acesso a banco, nenhum conhecimento de empresa — o namespace `empresa` é
 * responsabilidade exclusiva de `montarContexto`/CompanyTheme (SC-FUND-02),
 * nunca deste módulo (mesmo desenho do `documentContextBuilder` legado, sem
 * o acoplamento de empresa que ele tinha — DDS-0 §4.3).
 *
 * `dadosReuniao` é um objeto de negócio simples (não SDP) — este módulo é o
 * único lugar que conhece o formato de entrada "amigável" e o formato de
 * saída exigido pelo template; qualquer consumidor futuro (workflow, UI do
 * Studio no B12/B13) monta `dadosReuniao` e chama esta função antes de
 * `SDP.generate(...)`.
 */
export function montarContextoAta(dadosReuniao = {}) {
  const d = dadosReuniao;
  return {
    ata: {
      titulo: d.titulo ?? null,
      data: d.data ?? null,
      horarioInicio: d.horarioInicio ?? null,
      horarioTermino: d.horarioTermino ?? null,
      local: d.local ?? null,
      tipoReuniao: d.tipoReuniao ?? null,
      convocadaPor: d.convocadaPor ?? null,
      status: d.status ?? 'Rascunho',

      participantes: d.participantes ?? [],

      objetivoPrincipal: d.objetivoPrincipal ?? null,
      objetivosDetalhados: d.objetivosDetalhados ?? null,

      pauta: d.pauta ?? [],

      desenvolvimento: d.desenvolvimento ?? null,

      decisoes: d.decisoes ?? [],
      planoAcao: d.planoAcao ?? [],
      pendencias: d.pendencias ?? [],

      riscos: d.riscos ?? [],
      alertaRiscos: d.alertaRiscos ?? 'Nenhum risco crítico identificado até o encerramento desta reunião.',

      observacoes: d.observacoes ?? null,

      proximaReuniaoData: d.proximaReuniaoData ?? null,
      proximaReuniaoLocal: d.proximaReuniaoLocal ?? null,
      proximaReuniaoPauta: d.proximaReuniaoPauta ?? null,

      horarioEncerramento: d.horarioEncerramento ?? null,
      encerradaPor: d.encerradaPor ?? null,

      signatarios: d.signatarios ?? [],
      historicoRevisoes: d.historicoRevisoes ?? [],
    },
  };
}

/** Manifesto do namespace `ata` para o catálogo de placeholders (10 §2) — validado no registro do template (09 §3.3). */
export const CATALOGO_ATA = Object.freeze([
  { namespace: 'ata', campo: 'titulo', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'ata', campo: 'data', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'ata', campo: 'horarioInicio', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'ata', campo: 'horarioTermino', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'ata', campo: 'local', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'ata', campo: 'tipoReuniao', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'ata', campo: 'convocadaPor', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'ata', campo: 'status', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'ata', campo: 'participantes', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'ata', campo: 'objetivoPrincipal', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'ata', campo: 'objetivosDetalhados', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'ata', campo: 'pauta', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'ata', campo: 'desenvolvimento', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'ata', campo: 'decisoes', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'ata', campo: 'planoAcao', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'ata', campo: 'pendencias', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'ata', campo: 'riscos', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'ata', campo: 'alertaRiscos', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'ata', campo: 'observacoes', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'ata', campo: 'proximaReuniaoData', tipo: 'data', cardinalidade: 'escalar' },
  { namespace: 'ata', campo: 'proximaReuniaoLocal', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'ata', campo: 'proximaReuniaoPauta', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'ata', campo: 'horarioEncerramento', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'ata', campo: 'encerradaPor', tipo: 'texto', cardinalidade: 'escalar' },
  { namespace: 'ata', campo: 'signatarios', tipo: 'texto', cardinalidade: 'array' },
  { namespace: 'ata', campo: 'historicoRevisoes', tipo: 'texto', cardinalidade: 'array' },
]);

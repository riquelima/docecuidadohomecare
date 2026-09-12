/**
 * B13 - Fase 4B - mapper do template `ata-reuniao-corporativa` (declaracao).
 * Namespace `ataReuniaoCorporativa`. Documento de governanca corporativa
 * (pauta/decisoes/plano de acao de reuniao interna) - NAO tem relacao com
 * nenhum dominio generico do Context Builder (paciente/contrato/profissional
 * sao dominios assistenciais/contratuais, nao corporativos). Todos os
 * campos sao extras de negocio, fail-closed via `exigirExtras`.
 */
import { exigirExtras } from './_shared.js';

const CAMPOS = [
  'titulo', 'numero', 'tipo', 'data', 'status', 'horaInicio', 'horaFim', 'duracao', 'modalidade',
  'local', 'link', 'facilitador', 'secretario', 'solicitante', 'departamento', 'projeto',
  'participantes', 'objetivo', 'pauta', 'desenvolvimento', 'decisoes', 'planoAcao', 'pendencias',
  'riscos', 'observacoesGerais', 'proximaReuniaoData', 'proximaReuniaoHora', 'proximaReuniaoLocal',
  'proximaReuniaoResponsavel', 'proximaReuniaoObjetivo', 'signatarios',
];

export function mapearContextoAtaReuniaoCorporativa(_contextoRaw, extras) {
  exigirExtras(extras, CAMPOS, 'AtaReuniaoCorporativa');
  const ataReuniaoCorporativa = {};
  for (const campo of CAMPOS) ataReuniaoCorporativa[campo] = extras[campo];
  return { ataReuniaoCorporativa };
}

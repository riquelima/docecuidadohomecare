/**
 * B13 - Fase 4B - mapper do template `registro-intercorrencia` (pad).
 * Namespace `registroIntercorrencia`. Derivavel do dominio: pacienteNome
 * (de `paciente`). Extras (relato da intercorrencia - dado de negocio
 * assistencial pontual, nao coberto por nenhum dominio generico):
 * cuidadorPresente, dataOcorrencia, horarioOcorrencia, horarioRegistro,
 * descricaoDetalhada, condutaImediata, encaminhamentos, avaliacaoEnfermeiro,
 * signatarios.
 */
import { exigirExtras } from './_shared.js';

const CAMPOS_EXTRAS = ['cuidadorPresente', 'dataOcorrencia', 'horarioOcorrencia', 'horarioRegistro', 'descricaoDetalhada', 'condutaImediata', 'encaminhamentos', 'avaliacaoEnfermeiro', 'signatarios'];

export function mapearContextoRegistroIntercorrencia(contextoRaw, extras) {
  exigirExtras(extras, CAMPOS_EXTRAS, 'RegistroIntercorrencia');
  const { paciente = {} } = contextoRaw ?? {};
  const registroIntercorrencia = { pacienteNome: paciente.nome || '' };
  for (const campo of CAMPOS_EXTRAS) registroIntercorrencia[campo] = extras[campo];
  return { registroIntercorrencia };
}

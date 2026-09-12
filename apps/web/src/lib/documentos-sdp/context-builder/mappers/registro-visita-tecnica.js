/**
 * B13 - Fase 4B - mapper do template `registro-visita-tecnica` (pad).
 * Namespace `registroVisita`. Derivavel do dominio: pacienteNome,
 * pacienteEndereco (de `paciente`), responsavelPresente (de `responsavel`),
 * cuidadorEscalado (de `profissional`). Extras (avaliacao tecnica da visita
 * - sinais vitais, checklist de ambiente/cuidador - dado de negocio
 * assistencial pontual, nao coberto por nenhum dominio generico):
 * enfermeiroNome, enfermeiroCoren, dataHoraVisita, pressaoArterial,
 * frequenciaCardiaca, frequenciaRespiratoria, temperatura, saturacaoO2,
 * glicemia, peso, nivelConsciencia, avaliacaoAmbiente, avaliacaoCuidador,
 * condutasOrientacoes, proximaVisitaData, signatarios.
 */
import { exigirExtras } from './_shared.js';

const CAMPOS_EXTRAS = ['enfermeiroNome', 'enfermeiroCoren', 'dataHoraVisita', 'pressaoArterial', 'frequenciaCardiaca', 'frequenciaRespiratoria', 'temperatura', 'saturacaoO2', 'glicemia', 'peso', 'nivelConsciencia', 'avaliacaoAmbiente', 'avaliacaoCuidador', 'condutasOrientacoes', 'proximaVisitaData', 'signatarios'];

export function mapearContextoRegistroVisitaTecnica(contextoRaw, extras) {
  exigirExtras(extras, CAMPOS_EXTRAS, 'RegistroVisitaTecnica');
  const { paciente = {}, responsavel = {}, profissional = {} } = contextoRaw ?? {};
  const registroVisita = {
    pacienteNome: paciente.nome || '',
    pacienteEndereco: paciente.endereco || '',
    responsavelPresente: responsavel.nome || '',
    cuidadorEscalado: profissional.nome || '',
  };
  for (const campo of CAMPOS_EXTRAS) registroVisita[campo] = extras[campo];
  return { registroVisita };
}

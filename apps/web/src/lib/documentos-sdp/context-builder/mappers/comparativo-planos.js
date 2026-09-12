/**
 * B13 - Fase 4B - mapper do template `comparativo-planos` (proposta).
 * Namespace `comparativoPlanos`. Totalmente derivavel do dominio:
 * pacienteNome, responsavelNome (cadeia proposta > lead > paciente/responsavel).
 */
import { derivarPacienteNome, derivarResponsavelNome } from './_proposta_helpers.js';

export function mapearContextoComparativoPlanos(contextoRaw) {
  return {
    comparativoPlanos: {
      pacienteNome: derivarPacienteNome(contextoRaw ?? {}),
      responsavelNome: derivarResponsavelNome(contextoRaw ?? {}),
    },
  };
}

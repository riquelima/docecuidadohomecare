/**
 * B13 - Fase 4B - mapper do template `carta-apresentacao` (proposta).
 * Namespace `cartaApresentacao`. Derivavel do dominio: responsavelNome,
 * pacienteNome (cadeia proposta > lead > paciente/responsavel - ver
 * `_proposta_helpers.js`). Extras (dados institucionais de contato, o
 * Context Builder nunca monta `empresa` - SC-FUND-02): telefoneContato,
 * emailContato, siteContato, signatarios.
 */
import { exigirExtras } from './_shared.js';
import { derivarPacienteNome, derivarResponsavelNome } from './_proposta_helpers.js';

export function mapearContextoCartaApresentacao(contextoRaw, extras) {
  exigirExtras(extras, ['telefoneContato', 'emailContato', 'siteContato', 'signatarios'], 'CartaApresentacao');
  return {
    cartaApresentacao: {
      responsavelNome: derivarResponsavelNome(contextoRaw ?? {}),
      pacienteNome: derivarPacienteNome(contextoRaw ?? {}),
      telefoneContato: extras.telefoneContato,
      emailContato: extras.emailContato,
      siteContato: extras.siteContato,
      signatarios: extras.signatarios,
    },
  };
}

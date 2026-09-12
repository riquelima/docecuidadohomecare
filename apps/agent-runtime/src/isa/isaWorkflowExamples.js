// isaWorkflowExamples.js — Missao 021 (Multi-Agent Workflow Foundation),
// enunciado secao 12 (VALIDATION EXAMPLES). Atualizado na Missao 022
// (Workflow Decision Engine, PD-50) para declarar `capability` em ambas
// as definicoes — sem isso, nenhum dos dois exemplos seria selecionavel
// pelo Decision Engine (`isaWorkflowSelection.js` so considera
// `status: IMPLEMENTED`).
//
// "Os exemplos sao apenas validacao da fundacao. Nao transformar os
// exemplos em logica especial dentro da engine." — este arquivo e o UNICO
// lugar do sistema que sabe que "Exemplo A" e ICRM->ICON e que "Exemplo B"
// e IPAD->IESC->IOPS. `isaWorkflowEngine.js`/`isaWorkflowSelection.js`/
// `isaDecisionEngine.js` nunca mencionam nenhum desses agentIds; eles so
// sabem executar/ranquear "uma definicao de steps com dependencias/
// fan-out e um capability", que e exatamente a forma de dado definida
// aqui.
//
// Ambas as definicoes sao 100% LOW/read-only (enunciado secao 14) — as
// mesmas tools de consulta ja registradas e auditadas desde Missoes
// anteriores (ICRM/ICON: Missao 019; IPAD/IESC/IOPS: Missoes 006/018),
// nenhuma tool nova de dominio criada por esta missao.
import { registrarWorkflow } from './isaWorkflowRegistry.js';
import { STATUS_WORKFLOW } from './isaWorkflowCapability.js';
import { ICRM_AGENT_ID } from '../icrmFoundation.js';
import { ICON_AGENT_ID } from '../iconFoundation.js';
import { IPAD_AGENT_ID } from '../ipadFoundation.js';
import { IESC_AGENT_ID } from '../iescFoundation.js';
import { IOPS_AGENT_ID } from '../iopsFoundation.js';
import { NOME_TOOL_IESC_LACUNAS, NOME_TOOL_IOPS_COBERTURA } from '../patientFlowTools.js';

/** missionId da definicao do Exemplo A — ver `WORKFLOW-ENGINEERING.md` §5. */
export const MISSION_ID_ICRM_ICON = 'ICRM_CONTRATO_VIA_PROPOSTA';

/** missionId da definicao do Exemplo B — ver `WORKFLOW-ENGINEERING.md` §5. */
export const MISSION_ID_PATIENT_SCALE_COVERAGE = 'PATIENT_SCALE_COVERAGE_CHAIN';

/**
 * Exemplo A (enunciado secao 12): ICRM `consultarProposta` -> extrai
 * `contratoId` do resultado -> ICON `consultarContrato`. Encadeamento
 * simples A->B, prova de propagacao de resultado entre dois DOMINIOS
 * diferentes (enunciado secao 4).
 *
 * `ctx.inputInicial` esperado: `{ propostaId }` (mais `identidade`,
 * propagada automaticamente pelo motor para tools `recebeIdentidade:true`
 * — nao precisa vir dentro de `inputInicial`).
 *
 * Missao 022 (PD-50), capability: cobre o Caso A do enunciado secao 10
 * ("Quero a proposta da Maria e o contrato correspondente." /
 * "Mostre a proposta e o contrato correspondente.") — dominios CRM+
 * CONTRACTS, agentes ICRM+ICON, entidades PROPOSTA+CONTRATO.
 */
function definicaoIcrmIcon() {
  return {
    descricao: 'Exemplo A (Missao 021, secao 12): ICRM.consultarProposta -> contratoId -> ICON.consultarContrato',
    capability: {
      domain: 'CRM_CONTRACTS',
      intents: ['CONSULTAR'],
      entities: ['PROPOSTA', 'CONTRATO'],
      operations: [],
      capabilities: ['consultar_proposta_e_contrato'],
      requiredAgents: [ICRM_AGENT_ID, ICON_AGENT_ID],
      risk: 'LOW',
      autonomy: 'LOW',
      status: STATUS_WORKFLOW.IMPLEMENTED,
      specificity: 2,
      // Missao 035 (Workflow Preconditions) — declara explicitamente o
      // que `consultarProposta` (primeiro step) ja exigia implicitamente
      // via `buildInput` ('inputInicial.propostaId obrigatorio'). Antes
      // desta missao, nao havia NENHUMA verificacao anterior a execucao
      // — a ausencia so era descoberta DEPOIS de iniciar o workflow,
      // como uma falha tecnica (`EntradaInvalidaError`) em vez de uma
      // pre-condicao conhecida de antemao.
      requiredInputs: ['propostaId'],
    },
    steps: [
      {
        stepId: 'consultarProposta',
        agentId: ICRM_AGENT_ID,
        tool: 'consultarProposta',
        dependencies: [],
        buildInput: (ctx) => {
          const { propostaId } = ctx.inputInicial || {};
          if (!propostaId) return { valido: false, motivo: 'inputInicial.propostaId obrigatorio' };
          return { valido: true, args: [{ propostaId }] };
        },
      },
      {
        stepId: 'consultarContrato',
        agentId: ICON_AGENT_ID,
        tool: 'consultarContrato',
        dependencies: ['consultarProposta'],
        // Enunciado secao 4: "validar output antes de repassar. Nao
        // confiar cegamente em resultados" — so avanca se a chamada teve
        // sucesso de TRANSPORTE (`resultado.ok`) E de DOMINIO
        // (`dados.ok`), e se o `contratoId` realmente veio preenchido.
        buildInput: (ctx) => {
          const resultadoProposta = ctx.resultados.consultarProposta;
          if (!resultadoProposta || resultadoProposta.ok !== true) {
            return { valido: false, motivo: 'consultarProposta nao teve sucesso de transporte' };
          }
          if (!resultadoProposta.dados || resultadoProposta.dados.ok !== true) {
            return { valido: false, motivo: 'consultarProposta nao teve sucesso de dominio (proposta negada/nao encontrada)' };
          }
          const contratoId = resultadoProposta.dados.proposta?.contratoId;
          if (!contratoId) {
            return { valido: false, motivo: 'proposta consultada nao possui contratoId associado' };
          }
          return { valido: true, args: [{ contratoId }] };
        },
      },
    ],
  };
}

/**
 * Exemplo B (enunciado secao 12): IPAD `consultarPaciente` -> IESC
 * `identificarLacunasEscala` -> fan-out dinamico de IOPS
 * `analisarCoberturaAtendimento` (um filho por `achado` com
 * `resultado==='lacuna_parcial'`). Fidelidade deliberada ao fluxo ja
 * existente `isaPatientScaleFlow.js` (Missao 018) — MESMA sequencia,
 * MESMO criterio de fan-out — mas executado pelo motor GENERICO desta
 * missao, nao pela funcao hardcoded (que permanece intocada, ver
 * `WORKFLOW-ENGINEERING.md` §3).
 *
 * `ctx.inputInicial` esperado: `{ pacienteId, dataStr }`.
 *
 * Missao 022 (PD-50), capability: cobre o Caso B do enunciado secao 10
 * ("Verifique o paciente João e diga se a escala está coberta." /
 * "Verifique o paciente e a cobertura da escala.") — dominios PATIENTS+
 * SCALE+OPERATIONS, agentes IPAD+IESC+IOPS, entidades PACIENTE+ESCALA+
 * COBERTURA.
 */
function definicaoPatientScaleCoverage() {
  return {
    descricao: 'Exemplo B (Missao 021, secao 12): IPAD.consultarPaciente -> IESC.identificarLacunasEscala -> fan-out IOPS.analisarCoberturaAtendimento',
    capability: {
      domain: 'PATIENTS_SCALE_OPERATIONS',
      intents: ['ANALISAR'],
      entities: ['PACIENTE', 'ESCALA', 'COBERTURA'],
      operations: [],
      capabilities: ['verificar_cobertura_escala_paciente'],
      requiredAgents: [IPAD_AGENT_ID, IESC_AGENT_ID, IOPS_AGENT_ID],
      risk: 'LOW',
      autonomy: 'LOW',
      status: STATUS_WORKFLOW.IMPLEMENTED,
      specificity: 3,
      // Missao 035 — mesmo racional do Exemplo A: declara o que o
      // primeiro step (`consultarPaciente`) e o segundo
      // (`identificarLacunas`) ja exigiam via `buildInput`.
      requiredInputs: ['pacienteId', 'dataStr'],
    },
    steps: [
      {
        stepId: 'consultarPaciente',
        agentId: IPAD_AGENT_ID,
        tool: 'consultarPaciente',
        dependencies: [],
        buildInput: (ctx) => {
          const { pacienteId } = ctx.inputInicial || {};
          if (!pacienteId) return { valido: false, motivo: 'inputInicial.pacienteId obrigatorio' };
          return { valido: true, args: [{ pacienteId }] };
        },
      },
      {
        stepId: 'identificarLacunas',
        agentId: IESC_AGENT_ID,
        tool: NOME_TOOL_IESC_LACUNAS,
        dependencies: ['consultarPaciente'],
        // Mesma checagem de `isaPatientScaleFlow.js`
        // (`ipadIdentificouPaciente`): so avanca se o IPAD teve sucesso de
        // transporte E de dominio — o dado de paciente em si nao e
        // repassado ao IESC (IESC recebe pacienteId/dataStr do input
        // original, exatamente como no fluxo hardcoded), mas a GATE de
        // dependencia impede IESC de rodar sobre um paciente nao
        // autorizado/inexistente.
        buildInput: (ctx) => {
          const resultadoPaciente = ctx.resultados.consultarPaciente;
          if (!resultadoPaciente || resultadoPaciente.ok !== true) {
            return { valido: false, motivo: 'consultarPaciente nao teve sucesso de transporte' };
          }
          if (!resultadoPaciente.dados || resultadoPaciente.dados.ok !== true) {
            return { valido: false, motivo: 'consultarPaciente nao teve sucesso de dominio (paciente negado/nao encontrado)' };
          }
          const { pacienteId, dataStr } = ctx.inputInicial || {};
          if (!pacienteId || !dataStr) {
            return { valido: false, motivo: 'inputInicial.pacienteId/dataStr obrigatorios' };
          }
          return { valido: true, args: [{ pacienteId, dataStr }] };
        },
      },
      {
        stepId: 'analisarCobertura',
        agentId: IOPS_AGENT_ID,
        tool: NOME_TOOL_IOPS_COBERTURA,
        dependencies: ['identificarLacunas'],
        fanOut: {
          origem: 'identificarLacunas',
          // Mesmo criterio de `isaPatientScaleFlow.js`: um filho por
          // achado com `resultado === 'lacuna_parcial'` — contagem
          // determinada em TEMPO DE EXECUCAO pelo dado real do IESC,
          // nunca um numero fixo.
          selecionarItens: (resultadoIesc) => {
            if (!resultadoIesc || resultadoIesc.ok !== true || !resultadoIesc.dados) return [];
            const achados = resultadoIesc.dados.achados || [];
            return achados.filter((a) => a.resultado === 'lacuna_parcial');
          },
          montarArgsItem: (achado) => {
            if (!achado || !achado.atendimentoId || !achado.turno) {
              return { valido: false, motivo: 'achado de lacuna sem atendimentoId/turno' };
            }
            return { valido: true, args: [{ atendimentoId: achado.atendimentoId, turno: achado.turno }] };
          },
        },
      },
    ],
  };
}

/**
 * Registra os dois exemplos de validacao no catalogo
 * (`isaWorkflowRegistry.js`). Idempotente por chamador: como
 * `registrarWorkflow` lanca em `missionId` duplicado, o bootstrap/teste
 * que chamar isto deve garantir `_resetParaTeste()` antes, exatamente como
 * `registrarToolsIcrm`/`registrarISA` ja fazem em seus proprios testes.
 */
export function registrarWorkflowsExemplo() {
  registrarWorkflow(MISSION_ID_ICRM_ICON, definicaoIcrmIcon());
  registrarWorkflow(MISSION_ID_PATIENT_SCALE_COVERAGE, definicaoPatientScaleCoverage());
}

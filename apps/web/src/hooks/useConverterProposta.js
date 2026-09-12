
import { useState } from 'react';
import { uiFeedbackService } from '@/lib/uiFeedbackService';

// PA-2 — mapeamento tipo_atendimento (catálogo unificado mig 049) → modalidade/turno do plano
// C-3: 'personalizado' agora mapeia para o valor homônimo em plano_itens.modalidade
// Nota: plano_itens.modalidade usa vocabulário próprio (planoAssistencialShared.js).
// Este mapa converte do catálogo oficial para a modalidade de item de plano.
const MOD_FROM_TIPO = {
  diurno_todos_dias: '12h_diurno',
  noturno_todos_dias: '12h_noturno',
  '24_horas': '24h',
  seg_sex: '12h_diurno',
  fins_semana: 'fim_de_semana',
  '12x36_diurno': '12h_diurno',
  '12x36_noturno': '12h_noturno',
  '3_dias': '12h_diurno',
  '4_dias': '12h_diurno',
  '5_dias': '12h_diurno',
  avulsos: 'avulso',
  personalizado: 'personalizado',
};
const TURNO_FROM_TIPO = {
  diurno_todos_dias: 'diurno',
  '12x36_diurno': 'diurno',
  seg_sex: 'diurno',
  '3_dias': 'diurno',
  '4_dias': 'diurno',
  '5_dias': 'diurno',
  noturno_todos_dias: 'noturno',
  '12x36_noturno': 'noturno',
};
const SERVICOS_MAP = {
  supervisao_enfermagem: ['supervisao_enfermagem', 'enfermeiro', 'mensal'],
  fisioterapia: ['fisioterapia', 'fisioterapeuta', 'semanal'],
  nutricao: ['nutricao', 'nutricionista', 'mensal'],
  fonoaudiologia: ['fonoaudiologia', 'fonoaudiologo', 'semanal'],
};

// Exportado para uso no workflowExecutor.js (W1.1 — criarPlanoAssistencial handler)
export const mapItemPropostaParaPlano = (it, planoId, tipoAtend) => {
  const t = it.tipo_item;
  const comum = { plano_assistencial_id: planoId, descricao: it.descricao || '', dias_semana: [], observacoes: it.observacoes || '' };
  if (t === 'cuidador' || t === 'enfermagem') {
    // BUG-E2E-004 (CORREÇÃO 11, 18/08/2026): `it.quantidade` num
    // `proposta_itens` do tipo cuidador/enfermagem é a QUANTIDADE DE
    // PLANTÕES/DIÁRIAS FATURADOS no período (fonte única:
    // `propostaItensPricing.js`, `gerarItensPricing` — sempre
    // `totalPlantoes`, ex.: 31 para um mês de cobertura diária; nunca
    // contagem de profissionais). `quantidade_profissionais` em
    // `plano_itens`, por outro lado, é "quantas pessoas cobrem esse
    // turno/posição" — cada `plano_itens` já corresponde a 1 turno/posição
    // (p.ex. "24 Horas" já vira 2 itens — Diurno + Noturno — cada um 1
    // posição). Usar `it.quantidade` aqui propagava o número de
    // diárias/plantões do período pra "Qtd Profissionais" do PAD (ex.: "31
    // profissionais" pra um mês de cobertura diária de 1 cuidador) —
    // BUG-E2E-004, confirmado sistêmico na campanha E2E (4/4 diretos).
    // Corrigido para o mesmo default '1' já usado na criação manual de item
    // em `PlanoForm.jsx` (`ITEM_VAZIO.quantidade_profissionais`) — ajustável
    // depois pelo coordenador assistencial quando a Escala real definir
    // efetivamente mais de 1 profissional por turno/posição (ex.:
    // modalidades rotativas).
    return { ...comum, natureza: 'modalidade_assistencial', modalidade: MOD_FROM_TIPO[tipoAtend] ?? '', turno: TURNO_FROM_TIPO[tipoAtend] || '', perfil_profissional_requerido: t === 'enfermagem' ? 'tecnico_enfermagem' : 'cuidador', frequencia: 'diaria', quantidade_profissionais: 1 };
  }
  if (SERVICOS_MAP[t]) {
    const [serv, perfil, freq] = SERVICOS_MAP[t];
    return { ...comum, natureza: 'servico_assistencial', servico: serv, perfil_profissional_requerido: perfil, frequencia: freq };
  }
  if (t === 'equipamento') return { ...comum, natureza: 'recurso_material', recurso: 'equipamento' };
  if (t === 'insumo') return { ...comum, natureza: 'recurso_material', recurso: 'insumo' };
  return { ...comum, natureza: 'servico_assistencial', servico: 'outros' };
};

/**
 * W1.1 — Thin wrapper do WorkflowEngine para conversão de proposta.
 *
 * BUG-022 (Automação de Contrato, pendência #26): o workflow CONVERSAO_PROPOSTA
 * (WF-002 v3.0.0, ADR-D032) cria SÓ o Contrato em status Rascunho — não cria
 * mais Paciente/Config/Plano nesse passo (isso passou a acontecer depois, no
 * WF-021 ATIVACAO_CONTRATO, disparado pelo botão "Ativar" na tela de
 * Contratos). Este hook foi simplificado para refletir isso: `converter()` só
 * recebe a proposta, sem opções de paciente/contrato/config que o workflow
 * atual não lê mais.
 */
export const useConverterProposta = () => {
  const [loading, setLoading] = useState(false);

  const converter = async (proposta) => {
    if (!proposta?.id) throw new Error('Proposta inválida.');
    if (proposta.status === 'convertida') throw new Error('Esta proposta já foi convertida.');

    setLoading(true);
    try {
      // W1.1: delega ao WorkflowEngine — rollback LIFO automático
      const { wfe, WORKFLOW_IDS } = await import('@/services/workflowService');

      const resultado = await wfe.executar(WORKFLOW_IDS.CONVERSAO_PROPOSTA, { proposta });

      if (!resultado.ok) {
        // BUG: workflowEngine/errorCodes.js `resultadoErro()` grava `erro` como
        // STRING (não `{codigo, mensagem}`) — ver linha 128-136 daquele arquivo.
        // `resultado.erro?.mensagem` sempre dava undefined aqui, escondendo o
        // motivo real da falha atrás do texto genérico "Falha na conversão da
        // proposta". Corrigido para usar `resultado.erro` direto (já é a string).
        throw new Error(resultado.erro || 'Falha na conversão da proposta');
      }

      // GAP-WF-001 (C21): quem chama `wfe.executar` emite os avisos —
      // a operação concluiu, mas alguma consequência pode não ter acontecido.
      uiFeedbackService.avisosDeWorkflow(resultado);
      const d = resultado.dados || {};
      return { contratoId: d.contratoId || d.contrato?.id, runId: resultado.runId };
    } finally {
      setLoading(false);
    }
  };

  return { loading, converter };
};

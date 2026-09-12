
// TASK-OPS-001A: catálogo estático oficial centralizado em escalaEngine/catalogoEstatico.js
import { DIAS_POR_TIPO_ATENDIMENTO, TURNOS_POR_TIPO_ATENDIMENTO } from './escalaEngine/catalogoEstatico';

// ─── Dicionários oficiais (campo tipo_atendimento — migration 014) ────────────
// Use estes para exibição e formulários. Correspondem exatamente aos valores
// aceitos pelo schema atual do PocketBase.
export const TIPOS_ATENDIMENTO = {
  diurno_todos_dias:  'Diurno Todos os Dias',
  noturno_todos_dias: 'Noturno Todos os Dias',
  '24_horas':         '24 Horas',
  seg_sex:            'Segunda a Sexta',
  fins_semana:        'Apenas Finais de Semana',
  '12x36_diurno':     '12x36 Diurno',
  '12x36_noturno':    '12x36 Noturno',
  '3_dias':           '3 Dias por Semana',
  '4_dias':           '4 Dias por Semana',
  '5_dias':           '5 Dias por Semana',
  avulsos:            'Plantões Avulsos',
  personalizado:      'Personalizado',
};

// ─── Dicionário oficial de tipos de cobrança (campo tipo_cobranca — migration 014) ─
export const TIPOS_COBRANCA = {
  mensal:       'Mensal',
  quinzenal:    'Quinzenal',
  semanal:      'Semanal',
  diario:       'Diário (Pós Plantão)',
  por_hora:     'Por Hora',
  por_plantao:  'Por Plantão',
  pacote:       'Pacote Fechado',
  personalizada:'Personalizada',
};

export const DIAS_SEMANA = {
  seg: 'Segunda',
  ter: 'Terça',
  qua: 'Quarta',
  qui: 'Quinta',
  sex: 'Sexta',
  sab: 'Sábado',
  dom: 'Domingo'
};

export const TURNOS = {
  diurno: 'Diurno',
  noturno: 'Noturno',
  '24h': '24 horas'
};

// Retorna { dias: ['seg', ...], turnos: ['diurno', ...] } para qualquer modalidade,
// considerando os campos personalizados quando aplicável.
//
// Importante: mesmo quando a modalidade é fixa (ex: "5_dias"), o paciente pode ter
// ajustado manualmente o turno de cada dia na "Grade Semanal de Atendimento"
// (campo escala_personalizada, ex: { seg: 'noturno', ter: 'diurno', ... }).
// Quando isso existir, os turnos e dias reais são derivados dessa grade,
// para que a Escala Padrão sempre reflita o que foi configurado na tela do paciente.
export const getConfiguracaoModalidade = (paciente) => {
  // TASK-OPS-001A: único campo oficial — modalidade_atendimento (legado) foi removido.
  const modalidade = paciente?.tipo_atendimento;

  const escalaPersonalizada = (() => {
    const raw = paciente?.escala_personalizada;
    if (!raw) return null;
    try {
      const obj = typeof raw === 'string' ? JSON.parse(raw) : raw;
      return obj && Object.keys(obj).length > 0 ? obj : null;
    } catch {
      return null;
    }
  })();

  // Grade personalizada por dia tem prioridade: deriva dias e turnos reais a partir dela.
  // Os valores salvos pelo formulário do paciente são capitalizados ('Diurno', 'Noturno',
  // '24h', 'Folga'), então a comparação é feita de forma case-insensitive por segurança.
  if (escalaPersonalizada) {
    const normaliza = (v) => (v || '').toString().toLowerCase();
    const dias = Object.keys(escalaPersonalizada).filter(dia => {
      const turno = normaliza(escalaPersonalizada[dia]);
      return turno && turno !== 'folga';
    });
    const turnosSet = new Set();
    dias.forEach(dia => {
      const turno = normaliza(escalaPersonalizada[dia]);
      if (turno === '24h') { turnosSet.add('diurno'); turnosSet.add('noturno'); }
      else if (turno === 'diurno' || turno === 'noturno') turnosSet.add(turno);
    });
    if (dias.length > 0 && turnosSet.size > 0) {
      return { dias, turnos: Array.from(turnosSet), gradePersonalizadaPorDia: escalaPersonalizada };
    }
  }

  if (!modalidade) return { dias: [], turnos: [] };

  if (modalidade === 'personalizado') {
    return {
      dias: paciente.dias_semana_personalizado || [],
      turnos: paciente.turno_personalizado ? [paciente.turno_personalizado] : []
    };
  }

  return {
    dias: DIAS_POR_TIPO_ATENDIMENTO[modalidade] || [],
    turnos: TURNOS_POR_TIPO_ATENDIMENTO[modalidade] || []
  };
};

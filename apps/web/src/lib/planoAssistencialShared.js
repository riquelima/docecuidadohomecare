// Rótulos, cores e enums do módulo Plano Assistencial (PA-1) — fonte única.

export const STATUS_PLANO = { rascunho: 'Rascunho', vigente: 'Vigente', substituido: 'Substituído', encerrado: 'Encerrado' };
export const STATUS_PLANO_COLORS = {
  rascunho: 'bg-slate-100 text-slate-700 dark:bg-slate-800/50 dark:text-slate-300',
  vigente: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  substituido: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  encerrado: 'bg-muted text-muted-foreground',
};

export const COMPLEXIDADE = { baixa: 'Baixa', media: 'Média', alta: 'Alta' };
export const CRITICIDADE = { estavel: 'Estável', instavel: 'Instável', critico: 'Crítico' };
export const PRIORIDADE = { rotina: 'Rotina', prioritario: 'Prioritário', urgente: 'Urgente' };

export const REQUISITOS = {
  alzheimer: 'Alzheimer', parkinson: 'Parkinson', acamado: 'Acamado', gtt: 'GTT', sne: 'SNE',
  traqueostomia: 'Traqueostomia', oxigenoterapia: 'Oxigenoterapia', mobilizacao: 'Mobilização',
  transferencia: 'Transferência', outros: 'Outros',
};

export const NATUREZA = {
  modalidade_assistencial: 'Modalidade Assistencial',
  servico_assistencial: 'Serviço Assistencial',
  recurso_material: 'Recurso Material',
};

export const MODALIDADES = {
  '24h': '24h', '12h_diurno': '12h Diurno', '12h_noturno': '12h Noturno', '8h': '8h',
  fim_de_semana: 'Fim de Semana', cobertura: 'Cobertura', avulso: 'Avulso',
  // C-3: suporte a propostas do tipo "Personalizado" convertidas em plano
  personalizado: 'Personalizado',
};

export const SERVICOS = {
  supervisao_enfermagem: 'Supervisão de Enfermagem', fisioterapia: 'Fisioterapia', nutricao: 'Nutrição',
  fonoaudiologia: 'Fonoaudiologia', psicologia: 'Psicologia', terapia_ocupacional: 'Terapia Ocupacional', outros: 'Outros',
};

export const RECURSOS = { equipamento: 'Equipamento', insumo: 'Insumo' };

export const PERFIL_PROFISSIONAL = {
  cuidador: 'Cuidador', tecnico_enfermagem: 'Técnico de Enfermagem', auxiliar_enfermagem: 'Auxiliar de Enfermagem',
  enfermeiro: 'Enfermeiro', fisioterapeuta: 'Fisioterapeuta', nutricionista: 'Nutricionista', fonoaudiologo: 'Fonoaudiólogo',
};

export const FREQUENCIA = {
  diaria: 'Diária', semanal: 'Semanal', quinzenal: 'Quinzenal', mensal: 'Mensal',
  a_cada_x_dias: 'A cada X dias', personalizada: 'Personalizada',
};

export const TURNO = { diurno: 'Diurno', noturno: 'Noturno', parcial: 'Parcial' };
export const DIAS_SEMANA = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'];

// Rótulo curto do item, conforme a natureza
export const rotuloItem = (it) => {
  if (it.natureza === 'modalidade_assistencial') return MODALIDADES[it.modalidade] || it.modalidade || 'Modalidade';
  if (it.natureza === 'servico_assistencial') return SERVICOS[it.servico] || it.servico || 'Serviço';
  if (it.natureza === 'recurso_material') return `${RECURSOS[it.recurso] || it.recurso || 'Recurso'}${it.descricao ? `: ${it.descricao}` : ''}`;
  return it.descricao || 'Item';
};

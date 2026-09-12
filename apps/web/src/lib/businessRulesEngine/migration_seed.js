/**
 * businessRulesEngine/migration_seed.js
 *
 * Script de seed para criar a coleção `regras_negocio` no PocketBase
 * e popular com as regras do Sprint M5.
 *
 * COMO USAR:
 *   Executar uma vez via console do navegador ou script Node:
 *
 *   import { seedRegrasPocketBase } from '@/lib/businessRulesEngine/migration_seed';
 *   await seedRegrasPocketBase();
 *
 * SCHEMA da coleção `regras_negocio`:
 *   - codigo       (text, único)     — ex: 'BR-006'
 *   - nome         (text)
 *   - descricao    (text)
 *   - categoria    (text)            — ex: 'escala.turno'
 *   - prioridade   (number)          — 1=máxima
 *   - ativo        (bool)
 *   - versao       (number)          — versão do contrato
 *   - motor        (text)            — motor principal que usa a regra
 *   - sprint       (text)            — ex: 'M5'
 *
 * Sprint M5 — Business Rules Engine
 */

import pb from '@/lib/pocketbaseClient';

const COLECAO = 'regras_negocio';

// ── Dados de seed ─────────────────────────────────────────────────────────────

const SEEDS = [
  // ── Escala — Turno ──────────────────────────────────────────────────────
  { codigo: 'BR-002', nome: 'Duração de turno: 0 a 24 horas', descricao: 'A duração de um turno deve estar entre 0 e 24 horas.', categoria: 'escala.turno', prioridade: 10, ativo: true, versao: 1, motor: 'EscalaEngine', sprint: 'M5' },
  { codigo: 'BR-004', nome: 'Tipos de repetição aceitos', descricao: 'O tipo de repetição deve ser: rotativo, fixo, 24x24, 24x48, 5x2, 6x1 ou personalizado.', categoria: 'escala.tipo', prioridade: 10, ativo: true, versao: 1, motor: 'EscalaEngine', sprint: 'M5' },
  { codigo: 'BR-006', nome: 'Período máximo de geração: 366 dias', descricao: 'O período de geração de escala não deve exceder 366 dias.', categoria: 'escala.geracao', prioridade: 5, ativo: true, versao: 1, motor: 'EscalaEngine', sprint: 'M5' },
  { codigo: 'BR-007', nome: 'Modos diurno aceitos', descricao: 'O modo diurno deve ser: rotativo, fixo ou 24x24.', categoria: 'escala.modo', prioridade: 10, ativo: true, versao: 1, motor: 'EscalaEngine', sprint: 'M5' },
  { codigo: 'BR-008', nome: 'Modos noturno aceitos', descricao: 'O modo noturno deve ser: rotativo ou fixo.', categoria: 'escala.modo', prioridade: 10, ativo: true, versao: 1, motor: 'EscalaEngine', sprint: 'M5' },
  { codigo: 'BR-009', nome: 'Rotativo exige lista de cuidadoras', descricao: 'Modo rotativo requer pelo menos 1 cuidadora no rodízio.', categoria: 'escala.rotativo', prioridade: 8, ativo: true, versao: 1, motor: 'EscalaEngine', sprint: 'M5' },
  { codigo: 'BR-019', nome: 'Turno integral mapeia para slot diurno', descricao: 'Tipo "integral" ocupa o slot diurno para não duplicar registros.', categoria: 'escala.turno', prioridade: 5, ativo: true, versao: 1, motor: 'EscalaEngine', sprint: 'M5' },
  { codigo: 'BR-033', nome: 'Duração padrão Home Care: 12h por turno', descricao: 'Cada turno tem duração padrão de 12 horas no modelo Home Care.', categoria: 'escala.turno', prioridade: 20, ativo: true, versao: 1, motor: 'EscalaShared', sprint: 'M5' },

  // ── Paciente ─────────────────────────────────────────────────────────────
  { codigo: 'BR-011', nome: 'Exceções suspensivas bloqueiam geração', descricao: 'Hospitalização, rescisão e suspensão temporária bloqueiam geração de escala.', categoria: 'paciente.excecao', prioridade: 1, ativo: true, versao: 1, motor: 'EscalaEngine', sprint: 'M5' },
  { codigo: 'BR-012', nome: 'Status inativo bloqueia geração', descricao: 'Paciente inativo não pode ter escala gerada.', categoria: 'paciente.status', prioridade: 2, ativo: true, versao: 1, motor: 'EscalaEngine', sprint: 'M5' },

  // ── 24x24 ────────────────────────────────────────────────────────────────
  { codigo: 'BR-014', nome: 'Tipos 24x24: cobertura integral', descricao: 'Tipos 24h representam cobertura diurna+noturna em slot único.', categoria: 'escala.24x24', prioridade: 5, ativo: true, versao: 1, motor: 'EscalaEngine', sprint: 'M5' },

  // ── Cobrança ──────────────────────────────────────────────────────────────
  { codigo: 'BR-024', nome: 'Fórmula de custo: base + encargos', descricao: 'Custo = valor_base × (1 + percentual_encargos / 100).', categoria: 'financeiro.custo', prioridade: 10, ativo: true, versao: 1, motor: 'EscalaShared', sprint: 'M5' },
  { codigo: 'BR-026', nome: 'Cobrança mensal: valor / dias do mês', descricao: 'Tipo mensal: faturamento diário = valor_contrato_mensal / dias_no_mes.', categoria: 'financeiro.cobranca', prioridade: 10, ativo: true, versao: 1, motor: 'EscalaShared', sprint: 'M5' },
  { codigo: 'BR-027', nome: 'Cobrança quinzenal: (valor × 2) / dias', descricao: 'Tipo quinzenal: faturamento diário = (valor_quinzenal × 2) / dias_no_mes.', categoria: 'financeiro.cobranca', prioridade: 10, ativo: true, versao: 1, motor: 'EscalaShared', sprint: 'M5' },
  { codigo: 'BR-028', nome: 'Cobrança semanal: valor / 7', descricao: 'Tipo semanal: faturamento diário = valor_semanal / 7.', categoria: 'financeiro.cobranca', prioridade: 10, ativo: true, versao: 1, motor: 'EscalaShared', sprint: 'M5' },
  { codigo: 'BR-029', nome: 'Cobrança por plantão (incluindo 24x24)', descricao: 'Tipo por_plantao: soma diurno+noturno se 24x24, senão turnos presentes.', categoria: 'financeiro.cobranca', prioridade: 10, ativo: true, versao: 1, motor: 'EscalaShared', sprint: 'M5' },
  { codigo: 'BR-030', nome: 'Cobrança por hora: valor_hora × horas', descricao: 'Tipo por_hora: faturamento = valor_hora × horas_contratadas.', categoria: 'financeiro.cobranca', prioridade: 10, ativo: true, versao: 1, motor: 'EscalaShared', sprint: 'M5' },
  { codigo: 'BR-034', nome: 'Cobertura completa = cobertos === esperados', descricao: 'Cobertura é completa quando todos os turnos esperados têm cuidadora.', categoria: 'cobertura', prioridade: 5, ativo: true, versao: 1, motor: 'EscalaShared', sprint: 'M5' },

  // ── Plano Assistencial ────────────────────────────────────────────────────
  { codigo: 'BR-036', nome: 'Modalidade fim_de_semana: sáb e dom', descricao: 'Itens fim_de_semana se aplicam apenas em sáb e dom.', categoria: 'plano.modalidade', prioridade: 5, ativo: true, versao: 1, motor: 'UseGerarEscala', sprint: 'M5' },
  { codigo: 'BR-037', nome: 'Modalidade cobertura/avulso: frequência personalizada', descricao: 'Modalidade cobertura ou avulso usa frequência personalizada.', categoria: 'plano.modalidade', prioridade: 5, ativo: true, versao: 1, motor: 'UseGerarEscala', sprint: 'M5' },
  { codigo: 'BR-039', nome: 'Frequência diária: todos os dias', descricao: 'Frequência diaria se aplica a qualquer dia.', categoria: 'plano.frequencia', prioridade: 10, ativo: true, versao: 1, motor: 'UseGerarEscala', sprint: 'M5' },
  { codigo: 'BR-041', nome: 'Frequência semanal: mesmo dia da semana', descricao: 'Frequência semanal: mesmo dia da semana da vigência.', categoria: 'plano.frequencia', prioridade: 10, ativo: true, versao: 1, motor: 'UseGerarEscala', sprint: 'M5' },
  { codigo: 'BR-042', nome: 'Frequência quinzenal: a cada 14 dias', descricao: 'Frequência quinzenal: a cada 14 dias da vigência.', categoria: 'plano.frequencia', prioridade: 10, ativo: true, versao: 1, motor: 'UseGerarEscala', sprint: 'M5' },
  { codigo: 'BR-043', nome: 'Frequência mensal: mesmo dia do mês', descricao: 'Frequência mensal: mesmo dia do mês da vigência.', categoria: 'plano.frequencia', prioridade: 10, ativo: true, versao: 1, motor: 'UseGerarEscala', sprint: 'M5' },
  { codigo: 'BR-044', nome: 'Frequência a_cada_x_dias', descricao: 'Frequência a_cada_x_dias: intervalo_dias a partir da vigência.', categoria: 'plano.frequencia', prioridade: 10, ativo: true, versao: 1, motor: 'UseGerarEscala', sprint: 'M5' },
  { codigo: 'BR-045', nome: 'Plano Assistencial: exige status vigente', descricao: 'Apenas planos vigentes podem gerar escala.', categoria: 'plano.status', prioridade: 3, ativo: true, versao: 1, motor: 'UseGerarEscala', sprint: 'M5' },

  // ── Estado Operacional ────────────────────────────────────────────────────
  { codigo: 'BR-049', nome: 'Fallback de estado paciente: "ativo"', descricao: 'Quando estado_operacional vazio, assume "ativo".', categoria: 'estado.paciente', prioridade: 1, ativo: true, versao: 1, motor: 'OSE', sprint: 'M5' },
  { codigo: 'BR-053', nome: 'Estado crítico bloqueia todas as operações', descricao: 'Estado é crítico quando bloqueia escala, docs, faturamento e pagamentos.', categoria: 'estado.critico', prioridade: 1, ativo: true, versao: 1, motor: 'OSE', sprint: 'M5' },

  // ── Workflow Documental ───────────────────────────────────────────────────
  { codigo: 'BR-055', nome: 'Transições de workflow documental', descricao: 'Verifica se a transição de estado do documento é permitida.', categoria: 'documento.workflow', prioridade: 5, ativo: true, versao: 1, motor: 'DocumentEngine', sprint: 'M5' },
  { codigo: 'BR-058', nome: 'Estados terminais do documento', descricao: 'Arquivado e cancelado não permitem transições.', categoria: 'documento.workflow', prioridade: 1, ativo: true, versao: 1, motor: 'DocumentEngine', sprint: 'M5' },
  { codigo: 'BR-059', nome: 'Status inicial de documento: "gerado"', descricao: 'Todo documento criado inicia no estado "gerado".', categoria: 'documento.criacao', prioridade: 5, ativo: true, versao: 1, motor: 'DocumentEngine', sprint: 'M5' },
];

// ── Funções de seed ───────────────────────────────────────────────────────────

/**
 * Executa o seed das regras de negócio no PocketBase.
 * Usa upsert por código — seguro para reexecutar.
 *
 * @returns {Promise<{ criadas: number, atualizadas: number, erros: number }>}
 */
export async function seedRegrasPocketBase() {
  let criadas = 0, atualizadas = 0, erros = 0;

  for (const seed of SEEDS) {
    try {
      // Verificar se já existe pelo código
      const existentes = await pb.collection(COLECAO).getList(1, 1, {
        filter: `codigo = "${seed.codigo}"`,
      });

      if (existentes.totalItems > 0) {
        await pb.collection(COLECAO).update(existentes.items[0].id, seed);
        atualizadas++;
      } else {
        await pb.collection(COLECAO).create(seed);
        criadas++;
      }
    } catch (err) {
      console.error(`[BRE Seed] Erro em ${seed.codigo}:`, err.message);
      erros++;
    }
  }

  console.info(`[BRE Seed] Concluído: ${criadas} criadas, ${atualizadas} atualizadas, ${erros} erros.`);
  return { criadas, atualizadas, erros };
}

/**
 * Lista as regras atuais no PocketBase.
 * Útil para verificação pós-seed.
 *
 * @returns {Promise<object[]>}
 */
export async function listarRegrasBanco() {
  const lista = await pb.collection(COLECAO).getFullList({ sort: 'prioridade,codigo' });
  return lista;
}

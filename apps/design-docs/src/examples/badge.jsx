/**
 * examples/badge.jsx — Exemplos reais da família Badges
 * ============================================================================
 * Coluna Situação, filtros aplicados, contadores de menu e grupos de coleção —
 * os lugares onde as cinco formas aparecem no produto.
 */
import { useState } from 'react';
import { Chip, Counter, StatusBadge, StatusDot, Tag, mapaDeCategorias } from '@ds';

const PACIENTES = [
  { nome: 'Maria Aparecida Souza', contrato: 'CT-0412', situacao: 'ATIVO', risco: 'Baixo' },
  { nome: 'João Batista Ferreira', contrato: 'CT-0398', situacao: 'ATIVO', risco: 'Médio' },
  { nome: 'Terezinha Alves', contrato: 'CT-0431', situacao: 'ADMISSÃO', risco: 'Alto' },
  { nome: 'Antônio Carlos Neves', contrato: 'CT-0377', situacao: 'SUSPENSO', risco: 'Alto' },
];

const RISCO = { Alto: 'critical', Médio: 'attention', Baixo: 'neutral' };

/** 1 · Coluna Situação — o tom vem do vocabulário, não do chamador. */
export function ColunaSituacao() {
  return (
    <table className="w-full border-collapse text-left text-sm">
      <thead>
        <tr>
          {['Paciente', 'Contrato', 'Situação', 'Risco'].map((coluna) => (
            <th
              key={coluna}
              className="border-b border-slate-200 pb-2 font-mono text-[10px] uppercase tracking-wider text-slate-500"
            >
              {coluna}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {PACIENTES.map((paciente) => (
          <tr key={paciente.contrato}>
            <td className="border-b border-slate-100 py-2 text-slate-700">{paciente.nome}</td>
            <td className="border-b border-slate-100 py-2 font-mono text-slate-700">
              {paciente.contrato}
            </td>
            <td className="border-b border-slate-100 py-2">
              <StatusBadge domain="paciente" status={paciente.situacao} />
            </td>
            <td className="border-b border-slate-100 py-2">
              <StatusDot tone={RISCO[paciente.risco]} label={paciente.risco} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** 2 · Filtros aplicados — chip é conteúdo removível, não estado. */
export function FiltrosAplicados() {
  const [filtros, setFiltros] = useState([
    'Modalidade: 12h diurno',
    'Bairro: Boa Viagem',
    'Situação: Ativo',
  ]);

  return (
    <div className="flex w-full flex-wrap items-center gap-2">
      {filtros.map((filtro) => (
        <Chip key={filtro} onRemove={() => setFiltros((atual) => atual.filter((f) => f !== filtro))}>
          {filtro}
        </Chip>
      ))}
      {!filtros.length && <span className="text-sm italic text-slate-500">Nenhum filtro aplicado.</span>}
    </div>
  );
}

/** 3 · Contadores do menu — âmbar exige ação; cinza dá dimensão. */
export function ContadoresDoMenu() {
  const itens = [
    { rotulo: 'Pacientes', valor: 128, tom: 'neutral' },
    { rotulo: 'Escalas', valor: 2, tom: 'attention' },
    { rotulo: 'Recebimentos', valor: 4, tom: 'attention' },
    { rotulo: 'Modelos', valor: 55, tom: 'neutral' },
  ];

  return (
    <div className="grid w-full max-w-xs gap-1">
      {itens.map((item) => (
        <div key={item.rotulo} className="flex items-center justify-between rounded px-2 py-1.5">
          <span className="text-sm text-slate-700">{item.rotulo}</span>
          <Counter value={item.valor} tone={item.tom} />
        </div>
      ))}
    </div>
  );
}

/**
 * 4 · Grupos de coleção — o caso real que originou a escala categórica.
 *
 * É a tela de Backup do ERP: coleções agrupadas por assunto. O grupo não tem
 * estado — "Financeiro" não está bom nem ruim, ele apenas É Financeiro. Com
 * tons semânticos, cada linha afirmaria algo que ninguém quis dizer.
 *
 * O degrau vem de `mapaDeCategorias`, não escolhido à mão: é o que garante
 * que "Financeiro" seja o mesmo degrau aqui e em qualquer outra tela.
 */
const GRUPOS = [
  { nome: 'Financeiro', colecoes: 9 },
  { nome: 'Clínico', colecoes: 7 },
  { nome: 'Cadastros', colecoes: 6 },
  { nome: 'Contratos', colecoes: 5 },
  { nome: 'Escalas', colecoes: 4 },
  { nome: 'Documentos', colecoes: 4 },
  { nome: 'Configuração', colecoes: 3 },
  { nome: 'Auditoria', colecoes: 2 },
];

export function GruposDeColecao() {
  const degrau = mapaDeCategorias(GRUPOS.map((g) => g.nome));

  return (
    <div className="grid w-full max-w-sm gap-1">
      {GRUPOS.map((grupo) => (
        <div key={grupo.nome} className="flex items-center justify-between rounded px-2 py-1.5">
          <Tag category={degrau[grupo.nome]}>{grupo.nome}</Tag>
          <span className="text-sm text-slate-500">{grupo.colecoes} coleções</span>
        </div>
      ))}
    </div>
  );
}

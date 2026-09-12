
import React, { useState } from 'react';
import { BaseTable } from '@/components/ui/BaseTable';
import { Star, Check } from 'lucide-react';
import {
  encontrarCenarioBase, normalizarStatusCenario, STATUS_CENARIO,
  numerarCenarios, nomeExibidoCenario,
} from '@/services/cenarioService';
import { TIPO_PRECIFICACAO_PROPOSTA, formatBRL, subtotalItem } from '@/lib/propostasShared';

/**
 * ComparadorCenarios — EPIC CRM-002, Bloco D.
 *
 * Componente TOTALMENTE INDEPENDENTE (recomendação de arquitetura da
 * homologação do Bloco C): não conhece formulário, modal, service de
 * escrita nem estado da proposta — recebe uma lista de cenários (contrato
 * Scenario) e renderiza a comparação. Por isso pode ser reutilizado sem
 * mudança em: visualização da proposta, negociação com o cliente, PDF
 * comparativo (Bloco E — `derivarLinhasComparativas` é a MESMA fonte do
 * quadro documental), implantação e ISA.
 *
 * ZERO cálculo de negócio: todos os valores vêm do `resultado_pricing`
 * (Pricing Engine, via registro) e dos itens complementares — este arquivo
 * apenas DERIVA apresentação (diferença/economia/barras) por aritmética
 * sobre valores já calculados pelo motor.
 */

/**
 * Deriva as linhas comparativas — PURA e exportada (testável; reutilizada
 * pelo futuro quadro documental). Referências: Diferença = vs. referência
 * (Cenário 1/Base); Economia = vs. o cenário MAIS CARO selecionado.
 * @param {Array} cenarios — Scenario[] (apenas os selecionados p/ comparação)
 * @param {object|null} base — o Cenário Base da negociação (referência)
 * @param {Map<string,number>} [numeros] — numeração estável "Cenário N" de
 *   TODOS os cenários da negociação (missão ESTABILIZAÇÃO DEFINITIVA,
 *   2026-08-20 — `cenarioService.numerarCenarios`), calculada pelo chamador
 *   a partir da lista completa (não só dos selecionados aqui) para não
 *   mudar o número de um cenário só porque ele saiu/entrou do comparativo.
 */
export function derivarLinhasComparativas(cenarios = [], base = null, numeros = new Map()) {
  const valorDe = (c) => c?.resultado_pricing?.valorMensal ?? null;
  const comValor = cenarios.filter((c) => valorDe(c) != null);
  const maisCaro = comValor.length ? Math.max(...comValor.map(valorDe)) : null;
  const valorBase = valorDe(base);

  return cenarios.map((c) => {
    const valor = valorDe(c);
    const servicos = (Array.isArray(c.itens_complementares) ? c.itens_complementares : [])
      .map((it) => it.descricao || it.tipo_item).filter(Boolean);
    const valorServicos = (Array.isArray(c.itens_complementares) ? c.itens_complementares : [])
      .reduce((s, it) => s + subtotalItem(it), 0);
    return {
      id: c.id || c._key,
      // `codigo` (CEN-NN) permanece no OBJETO DE DADOS de propósito: esta
      // função é pura e exportada, e é a MESMA fonte do quadro comparativo
      // documental (Bloco E). É identidade funcional para auditoria/suporte —
      // apenas deixou de ser RENDERIZADO na tabela (2026-08-21).
      codigo: c.codigo || '',
      titulo: nomeExibidoCenario(c, numeros.get(c.id || c._key) ?? '—'),
      ehBase: base && (c.id || c._key) === (base.id || base._key),
      favorito: !!c.favorito,
      aprovado: normalizarStatusCenario(c.status) === STATUS_CENARIO.APROVADO,
      jornada: TIPO_PRECIFICACAO_PROPOSTA[c.tipo_precificacao] || c.tipo_atendimento || '—',
      plantoes: c.resultado_pricing?.quantidadePlantoes ?? null,
      valorPlantao: c.valor_plantao != null && c.valor_plantao !== '' ? Number(c.valor_plantao) : null,
      valorMensal: valor,
      valorServicos,
      servicos,
      // Diferença vs. Base (positivo = mais caro que o Base)
      diferencaBase: valor != null && valorBase != null && !((c.id || c._key) === (base?.id || base?._key)) ? valor - valorBase : null,
      // Economia vs. o mais caro do comparativo
      economia: valor != null && maisCaro != null && valor < maisCaro ? maisCaro - valor : null,
      // Barra proporcional ao mais caro (0..100)
      barraPct: valor != null && maisCaro ? Math.max(4, Math.round((valor / maisCaro) * 100)) : 0,
      observacoes: c.observacoes || '',
    };
  });
}

// pt-BR: separador decimal é vírgula (aparecia "37.5%" na tela).
const pct = (parte, total) => (total ? `${((parte / total) * 100).toFixed(1).replace('.', ',')}%` : '');

const ComparadorCenarios = ({ cenarios = [], tituloNegociacao = '' }) => {
  // Estado de UI pura: quais cenários entram na comparação (padrão: todos
  // os não-arquivados; arquivados podem ser incluídos manualmente).
  const naoArquivados = cenarios.filter((c) => normalizarStatusCenario(c.status) !== STATUS_CENARIO.ARQUIVADO);
  const [selecionados, setSelecionados] = useState(() => new Set(naoArquivados.map((c) => c.id || c._key)));

  const base = encontrarCenarioBase(cenarios);
  const listaSelecionada = cenarios.filter((c) => selecionados.has(c.id || c._key));
  // Numeração vem da lista COMPLETA (não da seleção) — sair/entrar do
  // comparativo nunca muda o número "Cenário N" de ninguém.
  const numeros = numerarCenarios(cenarios);
  const linhas = derivarLinhasComparativas(listaSelecionada, base, numeros);

  const alternar = (key) => setSelecionados((s) => {
    const novo = new Set(s);
    if (novo.has(key)) novo.delete(key); else novo.add(key);
    return novo;
  });

  return (
    <div className="space-y-3">
      {tituloNegociacao && <p className="text-xs text-muted-foreground">{tituloNegociacao}</p>}

      {/* Seleção */}
      <div className="flex flex-wrap gap-2">
        {cenarios.map((c) => {
          const key = c.id || c._key;
          const marcado = selecionados.has(key);
          return (
            // REESTRUTURAÇÃO VISUAL (2026-08-21): o código técnico `CEN-NN`
            // saiu do chip — o operador seleciona pelo mesmo nome que vê no
            // card ("Cenário 1"). `whitespace-nowrap` impede que "Cenário 1"
            // quebre em duas linhas dentro do chip.
            <label key={key} className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs cursor-pointer whitespace-nowrap ${marcado ? 'border-accent bg-accent/10' : 'opacity-70'}`}>
              <input type="checkbox" checked={marcado} onChange={() => alternar(key)} className="accent-current h-3 w-3" />
              <span className="font-medium">{nomeExibidoCenario(c, numeros.get(key) ?? '—')}</span>
              {c.favorito && <Star className="h-3 w-3 fill-amber-400 text-amber-400" />}
            </label>
          );
        })}
      </div>

      {/* Comparativo */}
      {linhas.length === 0 ? (
        <p className="text-sm text-muted-foreground py-4 text-center">Selecione ao menos um cenário para comparar.</p>
      ) : (
        // Wave 3 (DS-018) — BaseTable substitui a <table> nativa; wrapper
        // manual removido (a tabela era o único conteúdo da caixa).
        <BaseTable className="text-sm">
          <BaseTable.Header>
            {/* REESTRUTURAÇÃO VISUAL (2026-08-21) — distribuição das colunas.
                Problema real observado pelo PO no print: cabeçalhos longos
                ("VALOR PLANTÃO", "DIFERENÇA VS. REFERÊNCIA", "SERVIÇOS
                INCLUÍDOS") quebravam em 2-3 linhas e empurravam a tabela,
                enquanto o nome do cenário quebrava em "Cenário" / "1". A
                correção é só de apresentação: rótulos mais curtos, larguras
                declaradas e `whitespace-nowrap` no que nunca deve quebrar.
                Nenhum cálculo do comparativo foi tocado. */}
            <BaseTable.Row className="bg-muted/50 text-[11px] uppercase tracking-wide text-muted-foreground hover:bg-muted/50">
              <BaseTable.Head className="text-left p-2 w-[120px] whitespace-nowrap">Cenário</BaseTable.Head>
              <BaseTable.Head className="text-left p-2 whitespace-nowrap">Jornada</BaseTable.Head>
              <BaseTable.Head className="text-right p-2 w-[92px] whitespace-nowrap">Plantões</BaseTable.Head>
              <BaseTable.Head className="text-right p-2 w-[120px] whitespace-nowrap">Valor/plantão</BaseTable.Head>
              <BaseTable.Head className="text-center p-2 w-[150px] whitespace-nowrap">Valor mensal</BaseTable.Head>
              <BaseTable.Head className="text-right p-2 w-[120px] whitespace-nowrap" title="Diferença em relação ao cenário de referência (o primeiro da negociação).">Diferença</BaseTable.Head>
              <BaseTable.Head className="text-right p-2 w-[100px] whitespace-nowrap" title="Percentual de economia em relação ao cenário mais caro entre os selecionados.">Economia</BaseTable.Head>
            </BaseTable.Row>
          </BaseTable.Header>
          <BaseTable.Body>
            {linhas.map((l) => (
              <BaseTable.Row key={l.id} className={`border-t ${l.aprovado ? 'bg-emerald-50/60' : ''}`}>
                <BaseTable.Cell className="p-2 align-top">
                  <div className="flex flex-wrap items-center gap-1">
                    <span className="font-medium leading-tight whitespace-nowrap">{l.titulo}</span>
                    {l.favorito && <Star className="h-3 w-3 shrink-0 fill-amber-400 text-amber-400" />}
                    {l.aprovado && <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-emerald-600 text-white px-1.5 py-0 text-[10px] font-semibold"><Check className="h-3 w-3" /> Escolhido</span>}
                  </div>
                </BaseTable.Cell>
                <BaseTable.Cell className="p-2 text-muted-foreground align-top whitespace-nowrap">{l.jornada}</BaseTable.Cell>
                <BaseTable.Cell className="p-2 text-right tabular-nums align-top">{l.plantoes ?? '—'}</BaseTable.Cell>
                <BaseTable.Cell className="p-2 text-right tabular-nums whitespace-nowrap align-top">{l.valorPlantao != null ? formatBRL(l.valorPlantao) : '—'}</BaseTable.Cell>
                {/* AJUSTE 2026-08-21 (2ª rodada): a barra proporcional saiu.
                    Ela ocupava metade da coluna, empurrava o número para a
                    direita e, com poucos cenários, virava um retângulo quase
                    vazio sem informar nada que a própria coluna Diferença já
                    não dissesse melhor. O valor agora fica centralizado e
                    sozinho — é o dado que o operador procura primeiro.
                    `barraPct` continua sendo calculado por
                    `derivarLinhasComparativas` (função pura, também consumida
                    pelo quadro documental) — apenas não é mais renderizado. */}
                <BaseTable.Cell className="p-2 align-top text-center">
                  <span className="font-semibold tabular-nums whitespace-nowrap">{l.valorMensal != null ? formatBRL(l.valorMensal) : '—'}</span>
                  {l.valorServicos > 0 && (
                    <p className="text-[10px] text-muted-foreground mt-0.5">+ {formatBRL(l.valorServicos)} em serviços/equipamentos</p>
                  )}
                </BaseTable.Cell>
                <BaseTable.Cell className={`p-2 text-right tabular-nums whitespace-nowrap align-top ${l.diferencaBase > 0 ? 'text-red-600' : l.diferencaBase < 0 ? 'text-emerald-700' : 'text-muted-foreground'}`}>
                  {l.ehBase ? 'referência' : l.diferencaBase != null ? `${l.diferencaBase > 0 ? '+' : ''}${formatBRL(l.diferencaBase)}` : '—'}
                </BaseTable.Cell>
                {/* AJUSTE 2026-08-21 (2ª rodada): só o PERCENTUAL. O valor
                    absoluto da economia é o mesmo número que já aparece na
                    coluna Diferença — repeti-lo lado a lado só ocupava
                    espaço. O percentual é a informação que a coluna
                    Diferença NÃO dá. */}
                <BaseTable.Cell className="p-2 text-right tabular-nums whitespace-nowrap align-top text-emerald-700">
                  {l.economia != null && l.economia > 0 ? pct(l.economia, l.valorMensal + l.economia) : '—'}
                </BaseTable.Cell>
              </BaseTable.Row>
            ))}
          </BaseTable.Body>
        </BaseTable>
      )}

      <p className="text-[10px] text-muted-foreground">
        Valores calculados pelo Motor de Precificação (motor oficial) — este quadro apenas apresenta. Diferença = comparação com o cenário de referência (o primeiro da negociação); Economia = comparação com o cenário mais caro entre os selecionados. ★ é preferência do operador e não influencia nenhuma decisão.
      </p>
    </div>
  );
};

export default ComparadorCenarios;

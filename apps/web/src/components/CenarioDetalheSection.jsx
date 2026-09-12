
import React from 'react';
import { Label } from '@/components/ui/label';
import { Button, Input, Select, Switch, CurrencyInput, DatePicker } from '@/design-system';
import { Plus, Trash2, Calculator, Pencil, Percent } from 'lucide-react';
import {
  TIPOS_ITEM, formatBRL, subtotalItem,
  TIPO_PRECIFICACAO_PROPOSTA, TIPOS_PRECIFICACAO_COM_PERIODO, PERIODICIDADE_PROPOSTA, DIAS_SEMANA_PROPOSTA,
} from '@/lib/propostasShared';

/**
 * CenarioDetalheSection — EPIC CRM-002, Bloco B.
 *
 * EXTRAÇÃO LITERAL (diretriz 1 da homologação: "não mover código, apenas
 * extrair") das seções "Itens da proposta" e "Precificação (Pricing Engine)"
 * do PropostaFormModal — o markup abaixo é o MESMO que vivia no modal
 * (regiões 605–788), byte a byte nas regras: zero cálculo novo, zero
 * validação nova, zero mudança de comportamento. Toda a lógica (estados,
 * efeitos de preview, regeneração de itens cuidador, save síncrono BUG-021)
 * PERMANECE no modal — este componente é 100% apresentacional e recebe
 * estado + handlers por props.
 *
 * 2026-07-30 (Frente 3 — Precisa de cuidado, documentado, NÃO migrado): os
 * 16 usos de `<Label>` legado neste arquivo foram avaliados para migração a
 * `Field`/`ModalField` (Frente 2, domínio Comercial) e mantidos como estão,
 * DELIBERADAMENTE — dois motivos combinados:
 *   1. Mandato de extração LITERAL/byte-a-byte deste componente (acima) —
 *      qualquer wrapper de rótulo (`Field` ou `ModalField`) muda o markup
 *      (estrutura da `<div>`, `gap` vertical) em torno de CADA campo.
 *   2. Tipografia incompatível: os rótulos da tabela densa de itens usam
 *      `text-[10px]` (linhas "Tipo"/"Descrição"/"Qtd"/"Valor Unit."/
 *      "Subtotal") — nem `Field` do DS (fixo em 12px, cor `muted`, não
 *      configurável por instância) nem `ModalField` (fixo em 12px) reproduz
 *      10px. Os rótulos da seção "Precificação" usam `text-xs` (12px) —
 *      compatível com `ModalField`, mas bloqueado pelo motivo 1 acima.
 * Solução necessária (backlog DS v2): `Field` ganhar um `labelClassName`/
 * `size` que permita rótulo de densidade tabular sem violar CT-DS-02 (um
 * token por propriedade) — hoje bloqueado por estar EXPRESSAMENTE PROIBIDO
 * alterar a API do `Field` nesta fase. Até lá, este arquivo permanece com
 * `<Label>` legado — ver relatório do domínio Comercial. Apenas o `Input`
 * (sem rótulo próprio, puro troca de import) foi migrado para o DS abaixo.
 *
 * A partir do Bloco B estas seções representam o CENÁRIO SELECIONADO
 * (diretriz 2: apenas um cenário em edição por vez — a faixa de contexto
 * abaixo torna isso explícito). O botão "+ Adicionar item" permanece
 * exatamente como era (equipamentos/insumos/serviços complementares).
 */
const CenarioDetalheSection = ({
  cenarioAtivo = null, // Scenario | cenário em memória | null (proposta sem cenários — comportamento original)
  // REESTRUTURAÇÃO VISUAL DOS CARDS (2026-08-21): nome AMIGÁVEL do cenário
  // ativo ("Cenário 2"), calculado pelo pai com `numerarCenarios`/
  // `nomeExibidoCenario`. Chega pronto, como string, DE PROPÓSITO: este
  // componente é 100% apresentacional e não pode passar a importar
  // `cenarioService` (o guarda `arquitetura-espelhamento.test.js` trata isso
  // como consumo novo da entidade Cenário). Sem a prop, cai no título bruto —
  // mesmo comportamento anterior, sem quebrar nenhum chamador.
  nomeCenarioAtivo = '',
  form, setForm,
  itens, setItem, addItem, removeItem, itemBloqueado,
  precificacao, precificacaoAtiva,
  toggleDiaSelecionado,
  total,
  // CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA (2026-08-17) — Negociação:
  // desconto/impostos. `composicaoComercial` já vem CALCULADA pelo pai
  // (`pricingService.calcularComposicaoComercialProposta`) — este
  // componente é 100% apresentacional, mesma disciplina do bloco de
  // Precificação acima ("a tela nunca calcula, só renderiza o retorno").
  composicaoComercial = null,
  aliquotaPadraoImposto = null,
}) => {
  return (
    <>
      {/* Faixa de contexto — diretriz 3: o operador identifica imediatamente
          QUAL cenário está editando (um único em edição por vez). */}
      {cenarioAtivo && (
        <div className="flex items-center gap-2 rounded-md border border-accent/40 bg-accent/10 px-3 py-1.5">
          <Pencil className="h-3.5 w-3.5 text-accent-foreground/70" />
          <p className="text-xs">
            {/* O código técnico `CEN-NN` saiu daqui (2026-08-21) — continua
                existindo e sendo gravado, mas não pertence à experiência do
                operador. Quem identifica o cenário na tela é o mesmo nome
                que ele vê no card. */}
            Editando o{' '}
            <span className="font-semibold">{nomeCenarioAtivo || cenarioAtivo.titulo || 'cenário'}</span>
            <span className="text-muted-foreground"> — Itens e Precificação abaixo pertencem a este cenário. As alterações são gravadas ao salvar a proposta.</span>
          </p>
        </div>
      )}

      {/* Itens — markup extraído do PropostaFormModal (Bloco B), inalterado */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-semibold">{cenarioAtivo ? 'Itens do cenário' : 'Itens da proposta'}</Label>
          <Button type="button" size="compact" variant="outline" onClick={addItem}><Plus className="h-4 w-4" /> Adicionar item</Button>
        </div>

        {precificacaoAtiva && (
          <p className="text-[11px] text-muted-foreground">
            Os itens de "Profissional" abaixo são gerados automaticamente pelo Motor de Precificação e não podem ser editados manualmente. Adicione itens apenas para equipamentos, insumos ou serviços avulsos fora do escopo da precificação automática.
          </p>
        )}

        <div className="rounded-lg border divide-y">
          {itens.map((it, idx) => {
            const bloqueado = itemBloqueado(it);
            return (
            <div key={idx} className={`grid grid-cols-12 gap-2 p-2 items-end ${bloqueado ? 'bg-muted/30' : ''}`}>
              <div className="col-span-3 space-y-1">
                <Label className="text-[10px] text-muted-foreground">Tipo</Label>
                <Select value={it.tipo_item} onChange={v => setItem(idx, 'tipo_item', v)} disabled={bloqueado}>
                  
                    {Object.entries(TIPOS_ITEM)
                      .filter(([k]) => bloqueado || k !== 'cuidador' || !precificacaoAtiva)
                      .map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}
                </Select>
              </div>
              <div className="col-span-4 space-y-1">
                <Label className="text-[10px] text-muted-foreground flex items-center gap-1">
                  Descrição {bloqueado && <span className="text-primary font-medium">· gerado pelo Pricing</span>}
                </Label>
                <Input className="h-9" value={it.descricao} onChange={e => setItem(idx, 'descricao', e.target.value)} placeholder="Ex: Profissional diurno 12h" disabled={bloqueado} />
              </div>
              <div className="col-span-1 space-y-1">
                <Label className="text-[10px] text-muted-foreground">Qtd</Label>
                <Input className="h-9" type="number" value={it.quantidade} onChange={e => setItem(idx, 'quantidade', e.target.value)} disabled={bloqueado} />
              </div>
              <div className="col-span-2 space-y-1">
                <Label className="text-[10px] text-muted-foreground">Valor Unit.</Label>
                <CurrencyInput name={`vu_${idx}`} value={it.valor_unitario} onChange={e => setItem(idx, 'valor_unitario', e.target.value)} placeholder="0,00" disabled={bloqueado} />
              </div>
              <div className="col-span-1 space-y-1">
                <Label className="text-[10px] text-muted-foreground">Subtotal</Label>
                <p className="h-9 flex items-center text-sm font-medium tabular-nums">{formatBRL(subtotalItem(it))}</p>
              </div>
              <div className="col-span-1 flex justify-end">
                <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(idx)} disabled={bloqueado} title={bloqueado ? 'Item gerado pelo Pricing — não removível' : 'Remover item'} aria-label={bloqueado ? 'Item gerado pelo Pricing — não removível' : 'Remover item'}><Trash2 className="h-4 w-4 text-muted-foreground" /></Button>
              </div>
            </div>
            );
          })}
        </div>

        <div className="flex justify-end">
          <div className="rounded-lg bg-muted/40 border px-4 py-2 text-right">
            <p className="text-xs text-muted-foreground">Total geral{precificacaoAtiva ? ' (Pricing + itens complementares)' : ''}</p>
            <p className="text-lg font-bold text-foreground tabular-nums">{formatBRL(total)}</p>
          </div>
        </div>
      </div>

      {/* CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA (2026-08-17) —
          Negociação: Desconto e Impostos do cenário selecionado. Cálculo
          centralizado (pricingEngine/comercializacao.js, via pricingService)
          — subtotal → desconto → subtotal líquido → impostos → total, ordem
          fixa e documentada (missão §21/§23). */}
      <div className="rounded-lg border bg-muted/20 p-3 space-y-3">
        <div className="flex items-center gap-2">
          <Percent className="h-4 w-4 text-muted-foreground" />
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Negociação — Desconto e Impostos</p>
        </div>

        <div className="grid grid-cols-2 gap-3 max-w-md">
          <div className="space-y-1">
            <Label className="text-xs">Desconto (%)</Label>
            <Input
              type="number" min="0" max="100" step="0.01"
              value={form.desconto_percentual}
              onChange={e => setForm(p => ({ ...p, desconto_percentual: e.target.value }))}
              placeholder="0"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Imposto (%)</Label>
            <Input
              type="number" min="0" step="0.01"
              value={form.imposto_percentual}
              onChange={e => setForm(p => ({ ...p, imposto_percentual: e.target.value }))}
              placeholder={aliquotaPadraoImposto != null ? String(aliquotaPadraoImposto) : '15'}
            />
            {!form.imposto_percentual && (
              <p className="text-[10px] text-muted-foreground">
                Em branco, usa a alíquota padrão do sistema ({aliquotaPadraoImposto != null ? `${aliquotaPadraoImposto}%` : '15% — fallback'}).
              </p>
            )}
          </div>
        </div>

        {/* A tela só renderiza o retorno do motor — nunca soma/deriva nada aqui. */}
        {composicaoComercial && (
          <div className="rounded-lg border bg-card p-3 space-y-0.5">
            <div className="flex justify-between text-xs py-0.5">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-medium tabular-nums">{formatBRL(composicaoComercial.subtotal)}</span>
            </div>
            <div className="flex justify-between text-xs py-0.5">
              <span className="text-muted-foreground">Desconto ({composicaoComercial.descontoPercentual}%)</span>
              <span className="font-medium tabular-nums text-destructive">- {formatBRL(composicaoComercial.valorDesconto)}</span>
            </div>
            <div className="flex justify-between text-xs py-0.5 border-t pt-1 mt-0.5">
              <span className="text-muted-foreground">Subtotal após desconto</span>
              <span className="font-medium tabular-nums">{formatBRL(composicaoComercial.subtotalLiquido)}</span>
            </div>
            <div className="flex justify-between text-xs py-0.5">
              <span className="text-muted-foreground">Impostos ({composicaoComercial.impostoPercentual}%)</span>
              <span className="font-medium tabular-nums">+ {formatBRL(composicaoComercial.valorImposto)}</span>
            </div>
            <div className="flex justify-between text-sm py-1 border-t pt-1.5 mt-1">
              <span className="font-semibold">Total</span>
              <span className="font-bold tabular-nums">{formatBRL(composicaoComercial.total)}</span>
            </div>
          </div>
        )}
      </div>

      {/* TASK-COM-003 — Precificação comercial (única fonte: pricingService) —
          markup extraído do PropostaFormModal (Bloco B), inalterado */}
      <div className="rounded-lg border bg-muted/20 p-3 space-y-3">
        <div className="flex items-center gap-2">
          <Calculator className="h-4 w-4 text-muted-foreground" />
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Precificação (Motor de Precificação)</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <Label className="text-xs">Tipo de Precificação</Label>
            <Select value={form.tipo_precificacao} onChange={v => setForm(p => ({ ...p, tipo_precificacao: v }))} placeholder="Nenhuma (só itens)">
              {Object.entries(TIPO_PRECIFICACAO_PROPOSTA).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}
            </Select>
          </div>
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <Label className="text-xs">Valor do Plantão</Label>
              {precificacaoAtiva && (
                <div className="flex items-center gap-1.5">
                  <Switch
                    id="modo_valor_fechado"
                    checked={form.modo_valor_fechado}
                    onCheckedChange={v => setForm(p => ({ ...p, modo_valor_fechado: v }))}
                    className="scale-75"
                  />
                  <Label htmlFor="modo_valor_fechado" className="text-[11px] text-muted-foreground cursor-pointer">Valor Mensal Fechado</Label>
                </div>
              )}
            </div>
            <CurrencyInput
              name="v_plantao"
              value={form.valor_plantao}
              onChange={e => setForm(p => ({ ...p, valor_plantao: e.target.value }))}
              placeholder="0,00"
              disabled={!precificacaoAtiva || form.modo_valor_fechado}
            />
            {precificacaoAtiva && form.modo_valor_fechado && (
              <div className="pt-1">
                <Label className="text-xs">Valor Mensal Fechado</Label>
                <CurrencyInput
                  name="v_mensal_fechado"
                  value={form.valor_mensal_fechado}
                  onChange={e => setForm(p => ({ ...p, valor_mensal_fechado: e.target.value }))}
                  placeholder="0,00"
                />
                <p className="text-[10px] text-muted-foreground mt-0.5">Valor do plantão calculado automaticamente acima.</p>
              </div>
            )}
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Periodicidade</Label>
            <Select value={form.periodicidade} onChange={v => setForm(p => ({ ...p, periodicidade: v }))} disabled={!precificacaoAtiva}>
              {Object.entries(PERIODICIDADE_PROPOSTA).map(([k, l]) => <Select.Option key={k} value={k}>{l}</Select.Option>)}
            </Select>
          </div>
        </div>

        {precificacaoAtiva && TIPOS_PRECIFICACAO_COM_PERIODO.has(form.tipo_precificacao) && (
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1"><Label className="text-xs">Data Inicial do Período</Label><DatePicker value={form.data_inicio_periodo} onChange={value => setForm(p => ({ ...p, data_inicio_periodo: value }))} /></div>
            <div className="space-y-1"><Label className="text-xs">Data Final do Período</Label><DatePicker value={form.data_fim_periodo} onChange={value => setForm(p => ({ ...p, data_fim_periodo: value }))} /></div>
          </div>
        )}

        {precificacaoAtiva && form.tipo_precificacao === 'dias_personalizados' && (
          <div className="space-y-1">
            <Label className="text-xs">Dias da Semana Selecionados</Label>
            <div className="flex flex-wrap gap-1.5">
              {DIAS_SEMANA_PROPOSTA.map(d => (
                <button
                  key={d.valor} type="button"
                  onClick={() => toggleDiaSelecionado(d.valor)}
                  className={`h-8 px-2.5 rounded-md text-xs font-medium border transition-colors ${form.dias_selecionados.includes(d.valor) ? 'bg-primary text-primary-foreground border-primary' : 'bg-background text-muted-foreground border-input'}`}
                >{d.label}</button>
              ))}
            </div>
          </div>
        )}

        {precificacaoAtiva && form.tipo_precificacao === 'quantidade_personalizada' && (
          <div className="space-y-1 max-w-[220px]">
            <Label className="text-xs">Quantidade de Plantões</Label>
            <Input type="number" min="0" value={form.quantidade_personalizada} onChange={e => setForm(p => ({ ...p, quantidade_personalizada: e.target.value }))} />
          </div>
        )}

        {precificacaoAtiva && (
          <div className="flex items-center gap-2">
            <Switch checked={form.exibir_memoria_calculo} onCheckedChange={v => setForm(p => ({ ...p, exibir_memoria_calculo: v }))} />
            <Label className="text-xs">Exibir Memória de Cálculo (impressão/PDF)</Label>
          </div>
        )}

        {/* A tela só renderiza o retorno do motor — nunca deriva/soma nada aqui. */}
        {precificacaoAtiva && precificacao?.ok && (
          <div className="rounded-lg border bg-card p-3 space-y-2">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-center">
              <div><p className="text-[11px] text-muted-foreground">Quantidade de plantões</p><p className="text-sm font-semibold tabular-nums">{precificacao.dados.quantidadePlantoes}</p></div>
              <div><p className="text-[11px] text-muted-foreground">Valor mensal</p><p className="text-sm font-semibold tabular-nums">{formatBRL(precificacao.dados.valorMensal)}</p></div>
              <div><p className="text-[11px] text-muted-foreground">Valor no período</p><p className="text-sm font-semibold tabular-nums">{formatBRL(precificacao.dados.detalhamento.valorPorPeriodo)}</p></div>
            </div>
            {precificacao.dados.observacoes?.length > 0 && (
              <ul className="text-[11px] text-muted-foreground list-disc pl-4 space-y-0.5">
                {precificacao.dados.observacoes.map((o, i) => <li key={i}>{o}</li>)}
              </ul>
            )}
            {form.exibir_memoria_calculo && (
              <div className="rounded-md bg-muted/40 p-2 text-[11px] space-y-0.5">
                {precificacao.dados.memoriaCalculo.linhas.map((l, i) => (
                  <div key={i} className="flex justify-between"><span className="text-muted-foreground">{l.label}</span><span className="font-medium tabular-nums">{l.valor}</span></div>
                ))}
              </div>
            )}
          </div>
        )}
        {precificacaoAtiva && precificacao && !precificacao.ok && (
          <p className="text-xs text-destructive">{precificacao.erro.mensagem}</p>
        )}
      </div>
    </>
  );
};

export default CenarioDetalheSection;

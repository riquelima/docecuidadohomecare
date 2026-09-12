/**
 * components/smart-header/SmartHeaderWidgetList.jsx
 *
 * Seção "Visualização" do SmartHeaderSettingsModal — checkboxes dos 6
 * widgets do Escopo Fase 1 (WIDGET_REGISTRY, `lib/smartHeader/WidgetRegistry.js`,
 * frozen — nenhuma lista duplicada aqui, os labels vêm de lá).
 *
 * RB (revisão UX-001 da spec original): o Smart Header nunca pode ficar sem
 * nenhum widget ativo — a última checkbox marcada não pode ser desmarcada
 * (fica desabilitada com uma dica visual, em vez de permitir um estado
 * inválido e só validar no Salvar).
 *
 * Fase 5.2, Etapa 5 ("Selecionar todos"): "Selecionar todos"/"Desmarcar
 * todos" tocam o MESMO `onChange({ ...value, [id]: bool })` que cada
 * checkbox individual já usa — nenhum caminho de gravação novo, persiste
 * pelo fluxo normal de "Salvar" do modal. "Desmarcar todos" respeita a
 * mesma regra UX-001 acima: o ÚLTIMO widget da lista permanece marcado
 * (nunca deixa o Smart Header sem nenhum conteúdo possível).
 *
 * HOTFIX FINAL DE CONSOLIDAÇÃO — HOTFIX 1 (2026-07-20): "Mensagens
 * personalizadas" é um item PRÓPRIO nesta lista, independente de "Frase
 * institucional" (`frases`, dentro do WIDGET_REGISTRY) — pedido explícito
 * do usuário para desfazer a fusão feita num hotfix anterior no mesmo dia
 * ("Não fundir os dois conceitos"). Não é um widget do WIDGET_REGISTRY
 * (não tem resolvedor próprio — controla `resolverMensagensPersonalizadas()`
 * diretamente em `SmartHeaderEngine.js`/`SmartHeaderPreview.jsx`, via
 * `CUSTOM_MESSAGES_TOGGLE_ID`). `TODOS_ITENS` (WIDGET_REGISTRY + este item
 * extra) é a lista usada por TODA a lógica abaixo (renderização,
 * Selecionar/Desmarcar todos, regra UX-001) — nenhum caminho especial só
 * para este item, o mesmo código genérico de sempre também passou a
 * cobri-lo.
 */
import React from 'react';
import { Checkbox } from '@/design-system';
import { Label } from '@/components/ui/label';
import { WIDGET_REGISTRY, CUSTOM_MESSAGES_TOGGLE_ID, CUSTOM_MESSAGES_TOGGLE_LABEL } from '@/lib/smartHeader/WidgetRegistry';

const ITEM_MENSAGENS_PERSONALIZADAS = Object.freeze({ id: CUSTOM_MESSAGES_TOGGLE_ID, label: CUSTOM_MESSAGES_TOGGLE_LABEL });
const TODOS_ITENS = Object.freeze([...WIDGET_REGISTRY, ITEM_MENSAGENS_PERSONALIZADAS]);

const SmartHeaderWidgetList = ({ value, onChange }) => {
  const ativos = TODOS_ITENS.filter(w => value?.[w.id] !== false);
  const apenasUmAtivo = ativos.length <= 1;
  const todosAtivos = ativos.length === TODOS_ITENS.length;

  const alternar = (id, marcado) => {
    onChange({ ...value, [id]: marcado });
  };

  const selecionarTodos = () => {
    onChange(Object.fromEntries(TODOS_ITENS.map(w => [w.id, true])));
  };

  const desmarcarTodos = () => {
    // UX-001: pelo menos 1 precisa ficar ativo — mantém o primeiro da lista
    // (mesma ordem de prioridade do WidgetRegistry, previsível para o usuário).
    onChange(Object.fromEntries(TODOS_ITENS.map((w, i) => [w.id, i === 0])));
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-3 pb-1">
        <button
          type="button"
          onClick={selecionarTodos}
          disabled={todosAtivos}
          title={todosAtivos ? 'Todos os widgets já estão ativos.' : 'Ativa todos os widgets de uma vez.'}
          className="text-xs font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline disabled:cursor-not-allowed"
        >
          Selecionar todos
        </button>
        <span className="text-muted-foreground/40" aria-hidden="true">|</span>
        <button
          type="button"
          onClick={desmarcarTodos}
          disabled={apenasUmAtivo}
          title={apenasUmAtivo ? 'Pelo menos um widget precisa ficar ativo.' : 'Desativa todos, exceto o primeiro (nunca fica sem nenhum).'}
          className="text-xs font-medium text-primary hover:underline disabled:text-muted-foreground disabled:no-underline disabled:cursor-not-allowed"
        >
          Desmarcar todos
        </button>
      </div>

      {TODOS_ITENS.map((w) => {
        const marcado = value?.[w.id] !== false; // default: habilitado
        const ultimoAtivo = apenasUmAtivo && marcado;
        return (
          <div key={w.id} className="flex items-center gap-2.5">
            <Checkbox
              id={`sh-widget-${w.id}`}
              checked={marcado}
              disabled={ultimoAtivo}
              onCheckedChange={(checked) => alternar(w.id, checked === true)}
            />
            <Label
              htmlFor={`sh-widget-${w.id}`}
              className={ultimoAtivo ? 'text-muted-foreground cursor-not-allowed' : 'cursor-pointer'}
              title={ultimoAtivo ? 'Pelo menos um widget precisa ficar ativo.' : undefined}
            >
              {w.label}
            </Label>
          </div>
        );
      })}
    </div>
  );
};

export default SmartHeaderWidgetList;

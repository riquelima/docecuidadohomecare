/**
 * components/ObjetivoAtendimentoCombo.jsx
 * SDP-PO-006 Checkpoint 2 (§6.1) — combo pesquisável de Objetivo do
 * Atendimento no formulário do Lead.
 *
 * DECISÃO DE ARQUITETURA (registrada explicitamente — interpretação
 * adotada, não um dado do pacote normativo): SDP-PO-005 REV01 §11.4/§11.5
 * exige literalmente um "combo pesquisável". O primitivo `Select` do
 * Design System é documentado como NÃO sendo um autocomplete, e
 * `src/design-system/__contracts__/ct-ds-03-api-publica.test.js` proíbe
 * explicitamente exportar qualquer componente `Combobox`/`Autocomplete`/
 * `MultiSelect` pela API pública do DS. Em vez de violar esse contrato
 * (travaria o build) ou de deixar de cumprir a busca pesquisável, este
 * componente é FEATURE-LOCAL — não é exportado por `@/design-system` — e é
 * construído com as libs já instaladas no projeto (`cmdk`, via
 * `@/components/ui/command`, e `@radix-ui/react-popover`, via
 * `@/components/ui/popover`), reaproveitando o mesmo vocabulário visual
 * shadcn/Tailwind já usado por outros overlays do sistema (ex.:
 * `GlobalSearchResultsPanel.jsx`). Precedência aplicada: contrato do DS >
 * redação literal do pedido, com o pedido plenamente satisfeito por outra
 * via segura e verificável (SDP-PO-006 §3: "registre a interpretação
 * adotada; pare somente se a divergência impedir uma implementação segura e
 * verificável" — não é o caso aqui).
 *
 * Regras cobertas (SDP-PO-005 REV01 §7, §10; SDP-PO-006 §6.1):
 * - lista somente modelos publicados e ativos (filtrados a montante, em
 *   `objetivoAtendimentoService.listarModelosElegiveis`);
 * - busca real por título/código, nunca vira texto livre — a digitação só
 *   filtra a lista, a seleção sempre grava o `id` de uma linha existente;
 * - recupera corretamente uma seleção já salva, inclusive quando o modelo
 *   selecionado não está mais entre os elegíveis (inativado/superado) — via
 *   `modeloSelecionadoForaDaLista`, mostrando aviso e pedindo nova seleção;
 * - estados de carregamento/vazio/erro coerentes;
 * - navegação por teclado e acessibilidade herdadas do Radix Popover + cmdk
 *   (roles, `aria-expanded`, `Escape`, setas, `Enter`).
 */
import { useMemo, useState } from 'react';
import { Check, ChevronsUpDown, AlertTriangle, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from '@/components/ui/command';

/**
 * @param {object} props
 * @param {Array<object>} props.modelos - modelos elegíveis (já filtrados: publicado/ativo)
 * @param {string} props.value - id do modelo selecionado (ou '')
 * @param {(modelo: object|null) => void} props.onChange - chamado com o registro completo do modelo, ou null ao limpar
 * @param {boolean} [props.loading]
 * @param {string|null} [props.erro]
 * @param {object|null} [props.modeloSelecionadoForaDaLista] - registro do modelo atualmente selecionado quando ele não está (mais) em `modelos`
 * @param {boolean} [props.disabled]
 * @param {string} [props.placeholder]
 */
export function ObjetivoAtendimentoCombo({
  modelos = [],
  value = '',
  onChange,
  loading = false,
  erro = null,
  modeloSelecionadoForaDaLista = null,
  disabled = false,
  placeholder = 'Selecione o objetivo do atendimento…',
}) {
  const [aberto, setAberto] = useState(false);

  const modeloSelecionado = useMemo(() => {
    if (!value) return null;
    return modelos.find((m) => m.id === value) || modeloSelecionadoForaDaLista || null;
  }, [modelos, value, modeloSelecionadoForaDaLista]);

  const foraDaLista = Boolean(
    value && modeloSelecionadoForaDaLista && !modelos.some((m) => m.id === value)
  );

  return (
    <div className="space-y-1">
      <Popover open={aberto} onOpenChange={setAberto}>
        <PopoverTrigger asChild>
          {/* Nome acessível (Fase 4, 2026-09-11): este combobox não tinha
              nenhum — o leitor de tela anunciava só o valor, sem dizer de que
              campo se trata. É a mesma régua que o design system já exige para
              botão de ícone ("size=icon exige aria-label"). O rótulo visível do
              campo vive no formulário que embute o bloco, então a associação por
              htmlFor não está disponível aqui. */}
          <button
            type="button"
            role="combobox"
            aria-label="Objetivo do atendimento"
            aria-expanded={aberto}
            aria-haspopup="listbox"
            disabled={disabled}
            className={cn(
              'flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm',
              'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1',
              'disabled:cursor-not-allowed disabled:opacity-50',
              foraDaLista && 'border-amber-400'
            )}
          >
            <span className={cn('truncate text-left', !modeloSelecionado && 'text-muted-foreground')}>
              {loading
                ? 'Carregando objetivos…'
                : modeloSelecionado
                  ? `${modeloSelecionado.titulo}${modeloSelecionado.versao ? ` (v${modeloSelecionado.versao})` : ''}`
                  : placeholder}
            </span>
            {loading
              ? <Loader2 className="ml-2 h-4 w-4 shrink-0 animate-spin opacity-50" />
              : <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />}
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
          <Command
            filter={(itemValue, search) => {
              const alvo = itemValue.toLowerCase();
              return alvo.includes(search.toLowerCase()) ? 1 : 0;
            }}
          >
            <CommandInput placeholder="Buscar objetivo…" />
            <CommandList>
              {erro && (
                <div className="px-3 py-4 text-sm text-destructive">
                  Não foi possível carregar os objetivos do atendimento. {erro}
                </div>
              )}
              {!erro && !loading && modelos.length === 0 && (
                <CommandEmpty>Nenhum objetivo publicado disponível.</CommandEmpty>
              )}
              {!erro && !loading && modelos.length > 0 && (
                <>
                  <CommandEmpty>Nenhum objetivo encontrado.</CommandEmpty>
                  <CommandGroup>
                    {modelos.map((modelo) => (
                      <CommandItem
                        key={modelo.id}
                        value={`${modelo.titulo} ${modelo.codigo}`}
                        onSelect={() => {
                          onChange?.(modelo);
                          setAberto(false);
                        }}
                      >
                        <Check
                          className={cn('mr-2 h-4 w-4', value === modelo.id ? 'opacity-100' : 'opacity-0')}
                        />
                        <span className="truncate">{modelo.titulo}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {foraDaLista && (
        <p className="flex items-center gap-1.5 text-xs text-amber-600">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          Este objetivo não está mais disponível (inativado ou substituído por nova versão). Selecione novamente.
        </p>
      )}
    </div>
  );
}

export default ObjetivoAtendimentoCombo;

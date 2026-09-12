/**
 * components/smart-header/SmartHeaderCustomMessagesSection.jsx
 *
 * Seção "Mensagens personalizadas" do SmartHeaderSettingsModal — Fase 5.2,
 * Etapa 3 ("Frase personalizada"). Decisão tomada com o usuário nesta fase:
 * suporta MAIS DE UMA mensagem (array), não uma frase única — arquitetura
 * já preparada para os campos adiados desta fase (período de validade),
 * sem exigir nova migração de dado quando chegarem.
 *
 * Cada mensagem: `{ id, texto, modo: 'rotacao'|'fixo', icon }`.
 *   • "Participar da rotação" — entra no mesmo pool priorizado dos demais
 *     widgets (nível institucional, mesma regra de QuoteWidget).
 *   • "Fixar como destaque" — nunca entra na rotação/ticker; aparece como
 *     um bloco fixo ao lado do conteúdo rotativo (ver SmartHeader.jsx).
 *   • `icon` — id curto do `IconRegistry.js` (HOTFIX FINAL DE
 *     CONSOLIDAÇÃO, HOTFIX 2/3, 2026-07-20). Escolhido pela grade visual
 *     `SeletorIconeMensagem` abaixo — NUNCA digitado como texto, NUNCA o
 *     nome do componente React/Lucide é persistido (isso é responsabilidade
 *     exclusiva do IconRegistry, para desacoplar a persistência da
 *     biblioteca de ícones — trocar de biblioteca no futuro não exige
 *     migração de dado).
 *
 *     ÍCONE POR IMAGEM (2026-08-02): a grade agora tem uma opção a mais
 *     (logo "Doce Cuidado Home Care", `ICON_OPTIONS` em `IconRegistry.js`)
 *     que não é um ícone Lucide — `op.image` (se presente) é renderizado
 *     como `<img>` em vez de `Icons[op.icon]`, tanto no botão-gatilho
 *     quanto em cada opção da grade. O `id` persistido continua sendo só
 *     uma string curta (`"logo-doce-cuidado"`), mesmo contrato de sempre.
 *     Mesmo tamanho (`h-4 w-4`) e sem fundo/chip especial — a prévia aqui é
 *     só uma representação da opção, não precisa ser pixel-a-pixel igual
 *     ao ícone real do Smart Header (que hoje é maior, 36px, ver
 *     `SmartHeaderContent.jsx`).
 * Resolução real (o que decide se aparece de verdade, e qual ícone/cor
 * usar) é 100% de `lib/smartHeader/widgets/CustomMessageWidget.js` — este
 * componente só edita o array, nunca decide prioridade/visibilidade/ícone
 * final sozinho.
 *
 * Sprint 2 — Header + Navegação · UI Polish (2026-07-30, item HDR-08):
 * `Input` do texto da mensagem migrado de `@/components/ui/input` para
 * `@/design-system`. Comportamento preservado: valor, `onChange`,
 * `placeholder`, `maxLength={140}`, `aria-label`. A classe local
 * `h-8 text-sm` foi removida sem substituto — o tamanho `md` (padrão do
 * DS Input) já é 32px/13px, o próprio DS documenta esse tamanho como
 * "idêntico ao comportamento anterior" do campo em toda a base
 * (`Field.classes.js`), então não há diferença visual perceptível.
 */
import React, { useState } from 'react';
import * as Icons from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Button, Input, RadioGroup, RadioGroupItem } from '@/design-system';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Plus, Trash2, MessageSquare } from 'lucide-react';
import { ICON_OPTIONS, ICON_DEFAULT_ID } from '@/lib/smartHeader/IconRegistry';

const MAX_MENSAGENS = 5; // limite razoável — evita um Smart Header lotado de texto próprio

function gerarId() {
  return `msg-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Seletor visual de ícone por mensagem — HOTFIX 2 ("Utilizar um seletor
 * visual. Não utilizar texto. Mostrar uma grade de ícones."). Um botão
 * mostra o ícone atualmente escolhido (sem rótulo de texto visível,
 * apenas `aria-label`/`title` para acessibilidade); ao clicar, abre uma
 * grade só-de-ícones com as opções do `IconRegistry.js` (20 ícones Lucide
 * + o logo da empresa, ver comentário de topo do arquivo) — clicar numa
 * opção seleciona e fecha.
 *
 * HOTFIX — Correção do Seletor de Ícones das Mensagens Personalizadas
 * (2026-07-20): a 1ª versão deste seletor usava um `<div>` local com
 * `position: absolute` (estado `useState` próprio, sem Radix Popover — ver
 * histórico abaixo). Causa raiz da regressão relatada ("grade aparece
 * sobreposta atrás do card"): este seletor vive dentro da área de
 * conteúdo do modal (`SmartHeaderSettingsModal.jsx`), que tem
 * `overflow-y-auto` — QUALQUER `overflow` diferente de `visible` recorta
 * (clipa) e cria um novo contexto de empilhamento para os descendentes.
 * Um `<div>` `position: absolute` dentro dessa árvore nunca escapa desse
 * contexto, então a grade ficava presa atrás/abaixo do card seguinte
 * (`z-index` sozinho não resolve — o problema é o contexto de
 * empilhamento do ancestral com overflow, não a ordem de pintura local).
 * Corrigido trocando para o `Popover` (Radix, `@/components/ui/popover`,
 * já usado no projeto — ver `date-picker.jsx`, mesmo padrão): o conteúdo
 * do Popover é renderizado via PORTAL direto em `document.body`
 * (`PopoverPrimitive.Portal`, `popover.jsx`), fora de QUALQUER ancestral
 * com overflow/contexto de empilhamento — nunca mais fica "atrás" de
 * nada. Fecha automaticamente ao selecionar (`setAberto(false)`), ao
 * clicar fora ou ao pressionar Esc (comportamento nativo do Radix
 * Popover, RB de acessibilidade de qualquer Popover do projeto).
 */
function SeletorIconeMensagem({ iconId, indice, onSelecionar }) {
  const [aberto, setAberto] = useState(false);
  const idAtual = ICON_OPTIONS.some((op) => op.id === iconId) ? iconId : ICON_DEFAULT_ID;
  const opcaoAtual = ICON_OPTIONS.find((op) => op.id === idAtual) ?? ICON_OPTIONS[0];
  // eslint-disable-next-line import/namespace -- acesso computado ao namespace do lucide-react (nome do ícone vem de ICON_OPTIONS em runtime)
  const IconeAtual = Icons[opcaoAtual.icon];

  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="shrink-0"
          aria-label={`Ícone da mensagem personalizada ${indice + 1}: ${opcaoAtual.label}`}
          title={`Ícone: ${opcaoAtual.label}`}
        >
          {opcaoAtual.image ? (
            <img src={opcaoAtual.image} alt="" className="h-4 w-4 object-contain" aria-hidden="true" />
          ) : (
            IconeAtual && <IconeAtual className="h-4 w-4" aria-hidden="true" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        role="listbox"
        aria-label={`Escolher ícone da mensagem personalizada ${indice + 1}`}
        align="start"
        className="w-auto grid grid-cols-6 gap-1 p-2"
      >
        {ICON_OPTIONS.map((op) => {
          // eslint-disable-next-line import/namespace -- acesso computado ao namespace do lucide-react (nome do ícone vem de ICON_OPTIONS em runtime)
          const OpcaoIcone = Icons[op.icon];
          const selecionado = op.id === idAtual;
          return (
            <button
              key={op.id}
              type="button"
              role="option"
              aria-selected={selecionado}
              aria-label={op.label}
              title={op.label}
              onClick={() => {
                onSelecionar(op.id);
                setAberto(false);
              }}
              className={`flex h-7 w-7 items-center justify-center rounded transition-colors ${
                selecionado ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:bg-muted'
              }`}
            >
              {op.image ? (
                <img src={op.image} alt="" className="h-4 w-4 object-contain" aria-hidden="true" />
              ) : (
                OpcaoIcone && <OpcaoIcone className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </PopoverContent>
    </Popover>
  );
}

const SmartHeaderCustomMessagesSection = ({ mensagens, onChange }) => {
  const lista = Array.isArray(mensagens) ? mensagens : [];

  const atualizar = (id, campo, valor) => {
    onChange(lista.map((m) => (m.id === id ? { ...m, [campo]: valor } : m)));
  };

  const remover = (id) => {
    onChange(lista.filter((m) => m.id !== id));
  };

  const adicionar = () => {
    onChange([...lista, { id: gerarId(), texto: '', modo: 'rotacao', icon: ICON_DEFAULT_ID }]);
  };

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground/80 -mt-1">
        Crie avisos rápidos (ex.: "Bem-vindo ao Salutis Care OS" ou "Hoje teremos reunião às 14h") sem precisar alterar o sistema.
      </p>

      {lista.length === 0 && (
        <p className="text-xs text-muted-foreground italic flex items-center gap-1.5">
          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" /> Nenhuma mensagem personalizada ainda.
        </p>
      )}

      <div className="space-y-3">
        {lista.map((m, i) => (
          <div key={m.id} className="rounded-md border border-border/60 p-2.5 space-y-2">
            <div className="flex items-center gap-2">
              <SeletorIconeMensagem
                iconId={m.icon}
                indice={i}
                onSelecionar={(iconId) => atualizar(m.id, 'icon', iconId)}
              />
              <Input
                value={m.texto}
                onChange={(e) => atualizar(m.id, 'texto', e.target.value)}
                placeholder="Ex.: Bem-vindo ao Salutis Care OS"
                maxLength={140}
                aria-label={`Texto da mensagem personalizada ${i + 1}`}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="shrink-0 text-muted-foreground hover:text-destructive"
                onClick={() => remover(m.id)}
                aria-label={`Remover mensagem personalizada ${i + 1}`}
                title="Remover esta mensagem"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>

            <RadioGroup
              className="flex items-center gap-4"
              value={m.modo === 'fixo' ? 'fixo' : 'rotacao'}
              onValueChange={(v) => atualizar(m.id, 'modo', v)}
              aria-label={`Modo de exibição da mensagem personalizada ${i + 1}`}
            >
              <div className="flex items-center gap-1.5">
                <RadioGroupItem value="rotacao" id={`sh-msg-${m.id}-rotacao`} />
                <Label htmlFor={`sh-msg-${m.id}-rotacao`} className="cursor-pointer font-normal text-xs">
                  Participar da rotação
                </Label>
              </div>
              <div className="flex items-center gap-1.5">
                <RadioGroupItem value="fixo" id={`sh-msg-${m.id}-fixo`} />
                <Label htmlFor={`sh-msg-${m.id}-fixo`} className="cursor-pointer font-normal text-xs">
                  Fixar como destaque
                </Label>
              </div>
            </RadioGroup>
            <p className="text-[11px] text-muted-foreground/70 leading-tight">
              {m.modo === 'fixo'
                ? 'Fica sempre visível, num bloco fixo ao lado do conteúdo que roda normalmente.'
                : 'Entra na mesma sequência dos outros widgets, revezando com eles.'}
            </p>
          </div>
        ))}
      </div>

      <Button
        type="button"
        variant="outline"
        size="compact"
        onClick={adicionar}
        disabled={lista.length >= MAX_MENSAGENS}
      >
        <Plus className="h-3.5 w-3.5" /> Adicionar mensagem
      </Button>
      {lista.length >= MAX_MENSAGENS && (
        <p className="text-[11px] text-muted-foreground/70">Limite de {MAX_MENSAGENS} mensagens simultâneas.</p>
      )}
    </div>
  );
};

export default SmartHeaderCustomMessagesSection;

/**
 * components/header/SmartHeaderPanelBody.jsx
 *
 * Fase 5.2, Etapa 2 ("Preview em tempo real"). Extraído do corpo de
 * `SmartHeader.jsx` para ser a ÚNICA fonte do markup "mensagens fixas +
 * conteúdo rotativo/ticker" — usado tanto pelo Smart Header real
 * (`SmartHeader.jsx`, dentro do Header global) quanto pelo Preview do modal
 * de configurações (`SmartHeaderPreview.jsx`). Isso garante, por
 * construção, que o preview nunca diverge visualmente do Smart Header
 * real — exigência explícita da Etapa 2 ("o preview deve reproduzir
 * EXATAMENTE o Smart Header... usar os próprios componentes, não
 * imagens"). Nenhuma regra nova aqui — só o JSX que já existia dentro de
 * `SmartHeader.jsx`, movido para ser reutilizável.
 *
 * HOTFIX — Correção das Mensagens Personalizadas, BUG 1 (2026-07-20):
 * `fixedMessages` (só existe para mensagens personalizadas em modo "Fixar
 * como destaque" — nenhum outro widget usa este bloco) nunca renderizava
 * ícone, em nenhuma fase — só texto puro, desde que este bloco existe.
 * Isso nunca foi percebido porque "ícone por mensagem" só passou a existir
 * no hotfix anterior; mensagens em modo "Participar da rotação" (o pool
 * rotativo abaixo, `estrategia.render`) já renderizavam o ícone
 * corretamente, via `SmartHeaderContent.jsx` — só este bloco de mensagens
 * FIXAS ficou para trás. Corrigido reaproveitando a MESMA função pura de
 * resolução de cor (`resolverCorIconeWidget`, `WidgetIconPalette.js` —
 * nenhuma lógica de cor duplicada) e o MESMO nome de ícone já resolvido
 * pelo `IconRegistry`/`CustomMessageWidget.js` em `m.icon` (nenhuma
 * resolução de ícone nova). `iconColor`/`mutedColor` vêm de
 * `ctxEstrategia` (que `SmartHeader.jsx`/`SmartHeaderPreview.jsx` já
 * calculavam e passavam para cá antes deste hotfix, só nunca eram lidos
 * aqui) — por isso a correção fica inteiramente dentro deste arquivo, sem
 * precisar tocar a assinatura de props nem `SmartHeader.jsx`/
 * `SmartHeaderPreview.jsx`. Escopo do widget rotativo/Bloomberg/Marquee
 * (`estrategia.render`) — não tocado.
 *
 * MELHORIA VISUAL — brilho reduzido do conteúdo rotativo quando há
 * mensagem fixa (2026-08-04, pedido direto do usuário): quando mensagem
 * fixa E conteúdo rotativo coexistem (único cenário em que os dois
 * competem visualmente pelo mesmo Smart Header), o wrapper do conteúdo
 * rotativo ganha `brightness-75` — a mensagem "Fixar como destaque" nunca é
 * atenuada, só o restante. Ver comentário completo no branch correspondente
 * abaixo (única condição em que isso se aplica).
 */
import React from 'react';
import * as Icons from 'lucide-react';
import { resolverCorIconeWidget } from '@/lib/smartHeader/WidgetIconPalette';
import { ICON_SIZE_PADRAO } from '@/lib/header/iconScale';

// Mesmo tamanho de ícone/caixa de layout já usado para mensagens
// personalizadas em `SmartHeaderContent.jsx` — consistência visual entre
// os dois modos ("Participar da rotação" e "Fixar como destaque") da
// mesma mensagem. Sprint 2 — Header + Navegação · UI Polish (2026-07-30,
// item HDR-07): 18px substituído pela escala compartilhada do Header
// (`lib/header/iconScale.js`) — 16px ("Padrão"), caixa de layout
// continua `h-4 w-4` (16×16px), inalterada.
const TAMANHO_ICONE_MENSAGEM_FIXA = ICON_SIZE_PADRAO;

// ÍCONE POR IMAGEM (2026-08-02): ver comentário completo em
// `SmartHeaderContent.jsx` (`TAMANHO_ICONE_LOGO_CHIP`) — o chip de fundo em
// gradiente foi removido a pedido do cliente no mesmo dia; o tamanho
// (36px, correção do "borrão" relatado) foi mantido, não depende do chip.
// Só o ramo de imagem usa este tamanho — o ramo Lucide (`Icon`, abaixo)
// continua 16px/`h-4 w-4`, como sempre.
const TAMANHO_ICONE_LOGO_CHIP_FIXA = 36;

const SmartHeaderPanelBody = ({ fixedMessages, corTexto, semConteudoRotativo, estrategia, ctxEstrategia }) => {
  const semMensagemFixa = !fixedMessages || fixedMessages.length === 0;
  const iconColorOverride = ctxEstrategia?.iconColor;
  const mutedColor = ctxEstrategia?.mutedColor;

  // Conteúdo de cada mensagem fixa (ícone + texto) — extraído para não
  // duplicar entre os dois wrappers possíveis abaixo (sozinho vs. dividindo
  // a largura 50/50 com o conteúdo rotativo).
  const mensagensFixasRenderizadas = !semMensagemFixa && fixedMessages.map((m) => {
    // eslint-disable-next-line import/namespace -- acesso computado ao namespace do lucide-react (nome do ícone vem da mensagem em runtime)
    const Icon = m.icon ? Icons[m.icon] : null;
    const iconColor = resolverCorIconeWidget(m, iconColorOverride, mutedColor);
    return (
      <span key={m.id} className="inline-flex items-center gap-1.5 min-w-0 max-w-[220px]">
        {m.iconImage ? (
          // ÍCONE POR IMAGEM (2026-08-02) — ver SmartHeaderContent.jsx
          // para o comentário completo. Caixa própria (não mais
          // equivalente à do ícone Lucide) — o tamanho é o do
          // próprio ícone (36px), sem chip de fundo (removido a
          // pedido do cliente).
          <span className="relative inline-flex shrink-0 items-center justify-center">
            <img src={m.iconImage} alt="" className="block object-contain" style={{ width: TAMANHO_ICONE_LOGO_CHIP_FIXA, height: TAMANHO_ICONE_LOGO_CHIP_FIXA }} aria-hidden="true" />
          </span>
        ) : Icon && (
          <span className="relative inline-flex h-4 w-4 shrink-0 items-center justify-center">
            <Icon size={TAMANHO_ICONE_MENSAGEM_FIXA} className="absolute" style={{ color: iconColor }} aria-hidden="true" />
          </span>
        )}
        <span
          className="text-sm font-medium whitespace-nowrap truncate"
          style={{ color: m.textColorOverride || corTexto }}
          title={m.texto}
        >
          {m.texto}
        </span>
      </span>
    );
  });

  // AJUSTE 2026-08-02 (3ª rodada — "no meio tem que ser a barra que separa
  // o widget fixo com o rotativo", não o centro da mensagem fixa em si).
  // Divisão 50/50 real (`1fr 1fr`, SEM gap entre as colunas — um gap
  // deslocaria a borda para fora do meio exato): a barra divisória é a
  // borda entre as duas colunas, que num grid de 2 colunas iguais SEM gap
  // fica, por construção, exatamente no meio da região inteira, não
  // importa a largura de nenhum dos dois lados. O respiro visual ao redor
  // da barra vem de padding dentro de cada coluna, não de gap do grid — o
  // padding não desloca a posição da borda. Mensagem fixa na coluna da
  // esquerda (alinhada à esquerda), conteúdo rotativo na coluna da direita
  // (centralizado dentro dela — mesma decisão de não deixar "escanteado"
  // já usada em outros pontos do Smart Header).
  //
  // AJUSTE 2026-08-02 (4ª rodada — tentativa de inverter os lados,
  // REVERTIDA no mesmo dia a pedido do cliente: "não é isso que queria,
  // reverte essa última ação"): mensagem fixa volta a ser a coluna da
  // esquerda, exatamente como na 3ª rodada.
  //
  // AJUSTE 2026-08-02 (5ª rodada — o pedido real, esclarecido pelo
  // cliente: "chegar somente o texto que está todo a esquerda ir para
  // direita dentro da primeira coluna"): a mensagem fixa CONTINUA na
  // coluna 1 (esquerda) — só a alinhamento interno dela mudou, de
  // encostada na borda esquerda (perto do "Hoje") para encostada na borda
  // direita da própria coluna (perto da barra divisória, `justify-end`).
  // Nenhuma coluna foi trocada de lugar desta vez — só o texto se moveu
  // DENTRO da coluna 1.
  //
  // AJUSTE 2026-08-02 (6ª rodada — "na segunda coluna chegar o texto para
  // a esquerda"): mesma ideia aplicada à coluna 2 (conteúdo rotativo) — de
  // centralizado dentro da coluna para encostado na borda ESQUERDA da
  // própria coluna (perto da barra divisória, `justify-start`, o padrão
  // do flex, então basta remover o `justify-center`). Resultado: os dois
  // textos convergem para a barra divisória, um de cada lado dela, em vez
  // de cada um centralizado na sua própria metade. Quando só um dos dois
  // existe, mantém o comportamento simples de sempre (nenhuma mudança
  // nesses 2 casos).
  //
  // BRILHO REDUZIDO DOS WIDGETS ROTATIVOS QUANDO HÁ MENSAGEM FIXA (pedido
  // direto do usuário, com print da lista de widgets do catálogo —
  // Alertas críticos/Coberturas pendentes/Escalas incompletas/Recebimentos
  // do dia/Pagamentos do dia/Frase institucional/Aniversários, exatamente
  // `WIDGET_REGISTRY` inteiro): "quando a mensagem personalizada estiver
  // fixada como destaque, reduzir o brilho dos widgets... somente nessa
  // condição". A condição "mensagem fixada" já é exatamente este branch —
  // é o ÚNICO lugar do componente em que mensagem fixa E conteúdo rotativo
  // aparecem ao mesmo tempo (nos outros 2 casos, abaixo, ou só um dos dois
  // existe, ou nenhum — não há "widget rotativo ao lado de uma mensagem em
  // destaque" para atenuar). `brightness-75` (filtro CSS, não opacidade —
  // "reduzir o brilho" é literal, e opacidade IRIA além disso, tornando o
  // conteúdo translúcido/misturado com o fundo, o que não foi pedido)
  // aplicado só ao wrapper do conteúdo rotativo, nunca ao das mensagens
  // fixas (que são o destaque, o oposto do que deve ser atenuado).
  // `transition-[filter]` só para a troca não ser abrupta quando uma
  // mensagem fixa é adicionada/removida em tempo real (Preview do modal de
  // configurações, `SmartHeaderPreview.jsx`, que reusa este MESMO
  // componente — ver cabeçalho do arquivo).
  //
  // Escopo desta atenuação: o wrapper inteiro do conteúdo rotativo,
  // incluindo mensagens personalizadas em modo "Participar da rotação" se
  // alguma estiver na vez de exibição — decisão deliberada, não uma
  // lacuna: o pedido especificou "os widgets" do catálogo (a lista inteira
  // do print), e tecnicamente as duas categorias de conteúdo (widgets do
  // `WIDGET_REGISTRY` e mensagens rotativas) dividem o MESMO espaço/
  // estratégia de animação (`estrategia.render`) — não há como atenuar só
  // uma parte do conteúdo rotativo sem duplicar lógica de renderização
  // dentro de cada estratégia (ticker/fade/slide/flip/cards/crossfade/
  // estático), o que criaria 7 pontos de manutenção em vez de 1. Mensagens
  // "Participar da rotação" já são institucionais/neutras por natureza
  // (mesmo grupo de prioridade da Frase institucional) — atenuá-las junto
  // com o resto do pool rotativo quando HÁ uma mensagem "Fixar como
  // destaque" ao lado é consistente com a intenção do pedido (fazer o
  // destaque se sobressair sobre TODO o resto), não uma divergência dele.
  if (!semMensagemFixa && !semConteudoRotativo) {
    return (
      <div className="grid w-full items-center" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="flex items-center justify-end gap-3 min-w-0 pr-3 border-r border-current/10" aria-label="Mensagens fixas do Smart Header">
          {mensagensFixasRenderizadas}
        </div>
        <div className="min-w-0 flex items-center pl-3 brightness-75 transition-[filter] duration-300">
          {estrategia.render(ctxEstrategia)}
        </div>
      </div>
    );
  }

  return (
    <>
      {!semMensagemFixa && (
        <div className="flex items-center gap-3 shrink-0 pr-3 border-r border-current/10" aria-label="Mensagens fixas do Smart Header">
          {mensagensFixasRenderizadas}
        </div>
      )}
      {!semConteudoRotativo && (
        <div className="flex-1 min-w-0 flex items-center justify-center">
          {estrategia.render(ctxEstrategia)}
        </div>
      )}
    </>
  );
};

export default SmartHeaderPanelBody;

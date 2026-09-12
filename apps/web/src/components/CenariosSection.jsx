
import React, { useState } from 'react';
import { Button, Counter } from '@/design-system';
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import {
  Plus, Layers, GripVertical, Copy, FilePlus2, ChevronDown, Check,
  MoreVertical, Archive, Trash2, Scale,
} from 'lucide-react';
import { toast } from 'sonner';
import BaseModal from '@/components/BaseModal';
import {
  CARD_ACENTO, CARD_ACENTO_TONS, CARD_TOM_GENERICO,
} from '@/design-system/primitives/Card/Card.classes.js';
// Bloco D: componente INDEPENDENTE (não conhece o formulário) — a seção
// apenas o hospeda num modal; o mesmo componente serve PDF/negociação/ISA.
import ComparadorCenarios from '@/components/ComparadorCenarios';
import {
  STATUS_CENARIO, normalizarStatusCenario, encontrarCenarioBase, ehTerminal,
  podeExcluir, aplicarEscolhaClienteUnicaNaLista,
  marcarEscolhaCliente, excluirCenario,
  numerarCenarios, nomeExibidoCenario,
} from '@/services/cenarioService';
import { TIPO_PRECIFICACAO_PROPOSTA, formatBRL } from '@/lib/propostasShared';

/**
 * CenariosSection — EPIC CRM-002, Blocos A (estrutura) + C (ações).
 *
 * Bloco C (homologação 2026-07-13 — "consolidar enquanto desenvolve"):
 *   - TODAS as regras de domínio vivem no cenarioService/simulacaoEngine
 *     (favorito único, arquivamento por transição, exclusão SM011,
 *     renomear só-título, `encontrarCenarioBase` — que nesta entrega SAIU
 *     da UI e desceu para o engine). Este componente não decide nada:
 *     pergunta aos predicados e delega.
 *   - CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA (2026-08-17): a restrição
 *     SM012 ("Base nunca exclui") foi removida do domínio (missão §10-11) —
 *     esta seção não bloqueia mais a exclusão do Base na UI; o próximo
 *     cenário sem linhagem assume o papel de Base automaticamente
 *     (`encontrarCenarioBase` é pura e recomputada a cada render). Também
 *     ganhou a ação "Cliente escolheu" (`escolhido_pelo_cliente`) — DISTINTA
 *     do ★ favorito (palpite privado do operador) e do selo verde
 *     "Escolhido" (que só aparece quando `status=aprovado`, decisão final e
 *     imutável). A escolha do cliente é editável durante toda a negociação.
 *   - ZERO estado paralelo de domínio: cenários persistidos mudam via
 *     service + `onRecarregar`; cenários em memória (P1) mudam via
 *     `onAtualizarCenarios` (o setState do modal — mesma lista, uma fonte).
 *     Os únicos estados locais são de UI pura (renomeação em curso, drag).
 *   - Reordenação: arrastar pelas ☰ reordena SOMENTE as Variações (o Base
 *     é fixo no grupo Base); a nova ordem vive na lista e é PERSISTIDA no
 *     save da proposta (`ordem_apresentacao`) — nunca aqui (fluxo congelado
 *     de FLUXO_CENARIO_ATIVO.md: única persistência é o save).
 *   - Favorito ★ segue EXCLUSIVAMENTE visual (regra formal — não interfere
 *     em workflow/financeiro/contrato/documentos/implantação/ISA).
 */

// Exportado (E1): o diálogo de aceite reutiliza o MESMO vocabulário visual
// dos cards — o operador escolhe o vencedor vendo exatamente o que já
// aprendeu nesta seção (código, BASE, ★, selo, jornada, valor).
export const SELO_ESTADO = {
  [STATUS_CENARIO.RASCUNHO]:      { label: 'Em edição',     dot: 'bg-yellow-400',  badge: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
  [STATUS_CENARIO.CALCULADO]:     { label: 'Calculado',     dot: 'bg-sky-500',     badge: 'bg-sky-50 text-sky-700 border-sky-200' },
  [STATUS_CENARIO.EM_NEGOCIACAO]: { label: 'Em negociação', dot: 'bg-violet-500',  badge: 'bg-violet-50 text-violet-700 border-violet-200' },
  [STATUS_CENARIO.ENVIADO]:       { label: 'Enviado',       dot: 'bg-blue-600',    badge: 'bg-blue-50 text-blue-700 border-blue-200' },
  [STATUS_CENARIO.SELECIONADO]:   { label: 'Selecionado',   dot: 'bg-teal-500',    badge: 'bg-teal-50 text-teal-700 border-teal-200' },
  [STATUS_CENARIO.APROVADO]:      { label: 'Aprovado',      dot: 'bg-emerald-600', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  [STATUS_CENARIO.ARQUIVADO]:     { label: 'Arquivado',     dot: 'bg-slate-400',   badge: 'bg-slate-100 text-slate-500 border-slate-200' },
};

const valorMensalDoCard = (c, previewFormulario) => {
  if (c._espelhaFormulario) return previewFormulario?.valorMensal ?? null;
  return c.resultado_pricing?.valorMensal ?? null;
};

const jornadaDoCard = (c, previewFormulario) => {
  const tipo = c._espelhaFormulario ? previewFormulario?.tipoPrecificacao : c.tipo_precificacao;
  return TIPO_PRECIFICACAO_PROPOSTA[tipo] || c.tipo_atendimento || '—';
};

const chaveDe = (c) => c?.id || c?._key;

const CenariosSection = ({
  cenarios = [],
  cenarioAtivoKey = null,
  onSelecionar,
  onDuplicarAtual,
  onNovoEmBranco,
  onAtualizarCenarios,   // setState do modal — única lista, uma fonte (memória/ordem local)
  onRecarregar,          // recarrega os persistidos após uma ação de service
  operadorId = 'Sistema',
  previewFormulario = null,
  carregando = false,
}) => {
  // Estados de UI PURA (nunca de domínio): renomeação em curso e drag.
  const [arrastandoKey, setArrastandoKey] = useState(null);
  const [comparadorOpen, setComparadorOpen] = useState(false); // Bloco D (UI pura)

  const base = encontrarCenarioBase(cenarios);
  const baseKey = chaveDe(base);
  const variacoes = cenarios.filter((c) => chaveDe(c) !== baseKey);
  // MISSÃO — ESTABILIZAÇÃO DEFINITIVA (2026-08-20) — Problema 4: um cenário
  // arquivado é terminal (histórico preservado), mas precisa continuar
  // LOCALIZÁVEL — antes ficava misturado nas Variações, só com opacidade
  // reduzida, sem nenhuma área dedicada. Agrupamento é PURA apresentação
  // (o array/estado continua único — `cenarios`/`onAtualizarCenarios` — só
  // a renderização separa por status).
  const variacoesAtivas = variacoes.filter((c) => normalizarStatusCenario(c.status) !== STATUS_CENARIO.ARQUIVADO);
  const variacoesArquivadas = variacoes.filter((c) => normalizarStatusCenario(c.status) === STATUS_CENARIO.ARQUIVADO);
  // Numeração estável "Cenário N" (Base = 1) — PURA, recomputada a cada
  // render a partir de `cenarios`; arquivar/desarquivar/favoritar/escolher
  // nunca muda esse número (ver `numerarCenarios`).
  const numeros = numerarCenarios(cenarios);

  // ── Ações (domínio no service; memória via onAtualizarCenarios) ────────────

  // CORREÇÃO E EVOLUÇÃO DOS CENÁRIOS DE PROPOSTA (2026-08-17) — missão
  // §13-17: marca/desmarca o cenário ESCOLHIDO PELO CLIENTE durante a
  // Negociação. Mesma mecânica de `acaoFavoritar` (memória → engine puro;
  // persistido → service com IO), mas em campo totalmente separado — nunca
  // altera `status`/`favorito`, nunca trava edição.
  const acaoEscolhaCliente = async (c) => {
    if (c._memoria) {
      onAtualizarCenarios?.(aplicarEscolhaClienteUnicaNaLista(cenarios, chaveDe(c), !c.escolhido_pelo_cliente));
      return;
    }
    const r = await marcarEscolhaCliente(c.id, operadorId, !c.escolhido_pelo_cliente);
    if (!r.ok) { toast.error(r.erro?.mensagem || 'Erro ao registrar a escolha do cliente.'); return; }
    onRecarregar?.();
  };

  const acaoExcluir = async (c) => {
    const ehBaseAlvo = chaveDe(c) === baseKey;
    if (c._memoria) {
      const restantes = cenarios.filter((x) => chaveDe(x) !== chaveDe(c));
      onAtualizarCenarios?.(restantes);
      // Missão §10-11: Base também pode ser excluída em memória. Sem uma
      // regra pré-existente para "proposta com zero cenários em memória",
      // reaproveita-se o MESMO estado vazio já suportado pela seção (ver
      // `cenarios.length === 0` abaixo — "a proposta se comporta como
      // sempre") em vez de inventar uma restrição nova.
      if (cenarioAtivoKey === chaveDe(c)) onSelecionar?.(restantes[0] ? chaveDe(restantes[0]) : null);
      return;
    }
    const r = await excluirCenario(c.id, operadorId); // SM011 + proteção de rastreabilidade no DOMÍNIO (Base incluso — SM012 removido)
    if (!r.ok) { toast.error(r.erro?.mensagem || 'Este cenário não pode ser excluído.'); return; }
    if (r.dados?.arquivadoEmVezDeExcluido) {
      toast.info(`${nomeExibidoCenario(c, numeros.get(chaveDe(c)))} possuía comentários/anexos/atividades — foi ARQUIVADO (não excluído) para preservar a rastreabilidade.`);
    } else {
      toast.success(`${nomeExibidoCenario(c, numeros.get(chaveDe(c)))} excluído.${ehBaseAlvo ? ' O próximo cenário da linhagem assume automaticamente a posição de Cenário 1.' : ''}`);
    }
    // Nunca aponta a chave ativa para um registro recém-excluído: limpa e
    // deixa `carregarCenariosPersistidos` (via onRecarregar) resolver o
    // fallback — MESMO mecanismo já usado ao abrir a proposta (`atual ||
    // lista[0].id`), não uma lógica nova de seleção pós-exclusão.
    if (cenarioAtivoKey === c.id) onSelecionar?.(null);
    onRecarregar?.();
  };

  // ── Reordenação (☰ arrasta SOMENTE Variações; Base é fixo) ────────────────
  // Persistência acontece no SAVE da proposta (ordem da lista →
  // ordem_apresentacao) — aqui só a ordem local muda.
  const soltarSobre = (alvoKey) => {
    if (!arrastandoKey || arrastandoKey === alvoKey) { setArrastandoKey(null); return; }
    const ordemVar = variacoes.map(chaveDe);
    const de = ordemVar.indexOf(arrastandoKey);
    const para = ordemVar.indexOf(alvoKey);
    if (de < 0 || para < 0) { setArrastandoKey(null); return; }
    ordemVar.splice(para, 0, ordemVar.splice(de, 1)[0]);
    const novaLista = [base, ...ordemVar.map((k) => variacoes.find((v) => chaveDe(v) === k))].filter(Boolean);
    onAtualizarCenarios?.(novaLista);
    setArrastandoKey(null);
  };

  // ── Card ────────────────────────────────────────────────────────────────────

  const renderCard = (c) => {
    const key = chaveDe(c);
    const ativo = key === cenarioAtivoKey;
    const ehBase = key === baseKey;
    const statusNorm = normalizarStatusCenario(c.status);
    const selo = SELO_ESTADO[statusNorm] || SELO_ESTADO[STATUS_CENARIO.RASCUNHO];
    const valor = valorMensalDoCard(c, previewFormulario);
    // Arquivado vive numa área própria, separada (ver return abaixo) — não
    // faz sentido reordenar dentro dela (histórico, não é mais uma disputa
    // de apresentação ao cliente).
    const podeArrastar = !ehBase && statusNorm !== STATUS_CENARIO.ARQUIVADO;

    return (
      <div
        key={key}
        // CORREÇÃO DA PADRONIZAÇÃO GLOBAL DE CARDS (2026-08-16) — este card de
        // preview de cenário não tinha filete algum quando não selecionado
        // (regra "todo card real tem filete, sem exceção"). Institucional
        // genérico (`CARD_TOM_GENERICO`) — não há uma categoria de negócio
        // única (é um cenário de precificação, não recebimento/pagamento já
        // efetivado). Quando `ativo`, preserva 100% o destaque de seleção já
        // existente (`border-l-4 border-l-accent` + anel) — é um estado de
        // SELEÇÃO, não a taxonomia do filete, e não deve se misturar com ela.
        className={`relative rounded-ds-card border border-ds-card-border bg-ds-card-bg p-2.5 transition-colors hover:border-accent ${ativo ? 'border-accent ring-2 ring-accent border-l-[6px] border-l-accent bg-accent/10' : `${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]}`} ${statusNorm === STATUS_CENARIO.ARQUIVADO && !ehBase ? 'opacity-70' : ''} ${arrastandoKey === key ? 'opacity-50' : ''}`}
        draggable={podeArrastar}
        onDragStart={podeArrastar ? (e) => { e.dataTransfer.setData('text/plain', key); setArrastandoKey(key); } : undefined}
        onDragOver={podeArrastar ? (e) => e.preventDefault() : undefined}
        onDrop={podeArrastar ? (e) => { e.preventDefault(); soltarSobre(key); } : undefined}
        onDragEnd={() => setArrastandoKey(null)}
      >
        <div className="flex items-start gap-1.5">
          <GripVertical
            className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${podeArrastar ? 'text-muted-foreground/70 cursor-grab active:cursor-grabbing' : 'text-muted-foreground/25'}`}
            title={podeArrastar ? 'Arraste para reordenar (a ordem é gravada ao salvar a proposta).' : 'O Cenário 1 é fixo — só os demais são reordenáveis.'}
          />
          {/* Área clicável — seleciona o cenário para edição. O check de
              "cliente escolheu" e o selo de status ficam FORA deste botão
              (botão dentro de botão é HTML inválido). */}
          <button type="button" onClick={() => onSelecionar?.(key)} className="flex-1 min-w-0 text-left">
            {/* ── LINHA 1 — identificação amigável ────────────────────────
                O código técnico `CEN-NN` não aparece aqui: ele continua
                existindo e sendo gerado (identidade funcional PERMANENTE —
                migration 106 §5, usada em auditoria, suporte e timeline), mas
                quem identifica o cenário na tela é o número sequencial de
                apresentação, derivado da POSIÇÃO por `numerarCenarios` —
                nunca do `codigo`, do `id` ou da `ordem_apresentacao`.
                AJUSTE 2026-08-21 (2ª rodada): o selo "EDITANDO" foi REMOVIDO —
                o cenário aberto no editor é identificado só pelo destaque do
                próprio card (borda esquerda espessa + anel + fundo), sem
                competir por espaço com o nome. */}
            <p className="text-sm font-semibold truncate">
              {nomeExibidoCenario(c, numeros.get(key))}
            </p>
            {/* ── LINHA 2 — VALOR MENSAL: o elemento principal do card ─────
                A FONTE do valor é exatamente a mesma de sempre
                (`valorMensalDoCard` → `resultado_pricing.valorMensal`, ou o
                preview do formulário quando o card espelha o editor) — aqui
                só se decide COMO ele aparece. */}
            <p className="mt-1.5 text-base font-bold tabular-nums leading-tight whitespace-nowrap">
              {valor != null ? `${formatBRL(valor)}/mês` : '—'}
            </p>
            {/* ── LINHA 3 — jornada / tipo de precificação ────────────────── */}
            <p className="text-[11px] text-muted-foreground truncate mt-0.5">
              {jornadaDoCard(c, previewFormulario)}
            </p>
          </button>
          {/* ── Check da ESCOLHA DO CLIENTE + selo de status ────────────────
              AJUSTE 2026-08-21 (2ª rodada): a escolha do cliente saiu do menu
              e virou UM check no próprio card — um clique marca, outro
              desmarca. A regra de domínio é a de sempre e não mudou: no
              máximo um cenário escolhido por negociação (unicidade garantida
              por `marcarEscolhaCliente` no service e por
              `aplicarEscolhaClienteUnicaNaLista` no engine), e um cenário
              terminal/arquivado não pode virar a escolha (o service recusa
              via SM013 — aqui só antecipamos o feedback). */}
          <span className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); acaoEscolhaCliente(c); }}
              disabled={!c.escolhido_pelo_cliente && ehTerminal(statusNorm)}
              aria-pressed={!!c.escolhido_pelo_cliente}
              title={c.escolhido_pelo_cliente
                ? 'Cenário escolhido pelo cliente — clique para desmarcar.'
                : 'Marcar como o cenário escolhido pelo cliente.'}
              className={`inline-flex h-5 w-5 items-center justify-center rounded-full border transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                c.escolhido_pelo_cliente
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-ds-card-border text-muted-foreground/50 hover:border-emerald-600 hover:text-emerald-600'
              }`}
            >
              <Check className="h-3 w-3" />
            </button>
            {statusNorm === STATUS_CENARIO.APROVADO ? (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-600 text-white px-1.5 py-0 text-[10px] font-semibold">
                <Check className="h-3 w-3" /> Escolhido
              </span>
            ) : (
              <span className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0 text-[10px] whitespace-nowrap ${selo.badge}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${selo.dot}`} /> {selo.label}
              </span>
            )}
          </span>
          {/* Menu de ações do cenário — disponibilidade decidida pelos PREDICADOS do domínio */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="ghost" size="icon" className="shrink-0 -mt-1"><MoreVertical className="h-3.5 w-3.5 text-muted-foreground" /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {/* AJUSTE 2026-08-21 (2ª rodada) — menu reduzido a UMA ação.
                  "Marcar favorito", "Cliente escolheu", "Renomear" e
                  "Arquivar" saíram: a escolha do cliente virou o check do
                  card (acima); o nome é automático ("Cenário N"), então não
                  há o que renomear; e o arquivamento continua acontecendo
                  pelo próprio domínio — `excluirCenario` ARQUIVA em vez de
                  excluir quando o cenário já tem comentários/anexos/
                  atividades (proteção de rastreabilidade R4.4), e o operador
                  é avisado disso pelo toast. Nenhuma regra de domínio foi
                  alterada: os services `marcarFavorito`/`arquivarCenario`/
                  `renomearCenario` continuam existindo e testados, apenas
                  deixaram de ter gatilho nesta tela. */}
              <DropdownMenuItem
                className="gap-2 text-destructive focus:text-destructive"
                // HARDENING PÓS-CORREÇÕES (19/08/2026): este `disabled` já
                // incluiu `ehBase`, bloqueando a exclusão do Cenário 1
                // incondicionalmente — contradizia o domínio (SM012 foi
                // removida em 2026-08-17; o Base segue o mesmo
                // `podeExcluir(status)` de qualquer outro cenário) e o
                // próprio `acaoExcluir`, que já trata o caso do Base. Ao
                // excluir o Base, o próximo cenário sem linhagem assume o
                // papel automaticamente (`encontrarCenarioBase` é pura e
                // recomputada a cada render).
                disabled={!c._memoria && !podeExcluir(c.status)}
                onClick={() => acaoExcluir(c)}
              >
                <Trash2 className="h-4 w-4" /> Excluir
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    );
  };

  return (
    <div className="rounded-lg border bg-muted/10 p-3 space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
          <Layers className="h-3.5 w-3.5" /> Cenários
          {cenarios.length > 0 && <Counter value={cenarios.length} tone="neutral" />}
        </p>
        <div className="flex items-center gap-2">
          <Button type="button" size="compact" variant="ghost" disabled={cenarios.length < 2} onClick={() => setComparadorOpen(true)} title={cenarios.length < 2 ? 'Crie ao menos 2 cenários para comparar.' : 'Comparar cenários lado a lado'}>
            <Scale className="h-4 w-4" /> Comparar
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" size="compact" variant="outline" disabled={carregando}>
                <Plus className="h-4 w-4" /> Novo <ChevronDown className="h-3 w-3 opacity-60" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onDuplicarAtual} disabled={!cenarioAtivoKey} className="gap-2">
                <Copy className="h-4 w-4" /> Duplicar cenário atual
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onNovoEmBranco} className="gap-2">
                <FilePlus2 className="h-4 w-4" /> Novo cenário em branco
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Bloco D — Comparador (componente independente, hospedado aqui) */}
      <BaseModal
        isOpen={comparadorOpen}
        onClose={() => setComparadorOpen(false)}
        title="Comparar cenários"
        description="Selecione os cenários e compare valores, jornadas e serviços — os mesmos dados que irão para o PDF comparativo."
        size="xl"
        footer={<Button type="button" variant="outline" onClick={() => setComparadorOpen(false)}>Fechar</Button>}
      >
        <ComparadorCenarios cenarios={cenarios} />
      </BaseModal>

      {cenarios.length === 0 ? (
        <p className="text-[11px] text-muted-foreground py-2">
          Nenhum cenário ainda — a proposta se comporta como sempre. Use <b>Novo</b> para oferecer alternativas de atendimento ao cliente na mesma proposta.
        </p>
      ) : (
        <div className="space-y-3">
          {/* MISSÃO — ESTABILIZAÇÃO DEFINITIVA (2026-08-20) — nomenclatura:
              nada de "Base"/"Variações" como rótulo de seção (o operador só
              vê "Cenário 1", "Cenário 2"...; o Cenário 1 é sempre o antigo
              Base, fixo, primeiro da lista). Problema 4: arquivados ganham
              uma área PRÓPRIA e claramente rotulada — antes ficavam
              misturados aqui, só com opacidade reduzida, difíceis de achar. */}
          {(base || variacoesAtivas.length > 0) && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">Cenários ativos</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {base && renderCard(base)}
                {variacoesAtivas.map(renderCard)}
              </div>
            </div>
          )}
          {variacoesArquivadas.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1">
                <Archive className="h-3 w-3" /> Cenários arquivados
                <span className="normal-case font-normal text-muted-foreground/80" title="Arquivado é definitivo (histórico preservado) — não volta a participar da negociação nem pode ser escolhido pelo cliente. Duplique-o para reaproveitar os valores num cenário novo.">
                  · histórico, preservado
                </span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">{variacoesArquivadas.map(renderCard)}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CenariosSection;

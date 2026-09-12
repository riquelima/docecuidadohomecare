/**
 * components/header/HeaderCenterRegion.jsx
 *
 * Fase 5.4 ("Smart Header ocupa toda a região central"). Região 2 do grid
 * `[auto_1fr_auto]` — a única coluna `1fr`: recebe TODO o espaço que sobra
 * depois que Breadcrumb (`auto`, região 1) e Perfil (`auto`, região 3)
 * tomam exatamente o que precisam. `min-w-0` é obrigatório numa coluna
 * `1fr` que contém texto/ticker (sem isso, o conteúdo interno poderia
 * forçar a coluna a crescer além do espaço disponível — o mesmo problema
 * de fundo por trás do bug do Bloomberg na Fase 5.3, aqui prevenido desde
 * a origem). `flex` (não só um `div` estático) é o que permite ao filho
 * `SmartHeader.jsx` (que já é `flex-1` internamente) preencher 100% da
 * largura desta região, não só o espaço do seu próprio conteúdo.
 *
 * Busca Global (Ctrl+K), Fase 1 — "Estado 1 (normal) / Estado 2 (busca)" do
 * Smart Header: esta região agora escolhe, condicionalmente, entre
 * `SmartHeader` (inalterado — nenhuma linha daquele arquivo/motor foi
 * tocada) e `GlobalSearchBar` (novo). A troca acontece exatamente aqui —
 * dentro da MESMA região `1fr` — nunca via modal, satisfazendo o requisito
 * mais importante da especificação ("NÃO criar um modal... a busca deverá
 * utilizar o próprio espaço do Smart Header"). `search` é opcional: quando
 * omitido (ex.: instâncias de `Header`/`HeaderCenterRegion` isoladas em
 * teste, sem `useGlobalSearch` acima), o comportamento é 100% o de antes.
 * `relative` no wrapper é o que ancora `GlobalSearchResultsPanel`
 * (`position: absolute; top: 100%`) exatamente sob a barra de busca, nunca
 * centralizado na página.
 *
 * BUSCA GLOBAL — REFINAMENTO DA TRANSIÇÃO ENTRE SMART HEADER E PAINEL DE
 * BUSCA (2026-08-04): esta é a única troca de estado neste componente — a
 * troca ficou "brusca" (feedback do usuário: parece um componente
 * desaparecendo e outro aparecendo, não um cedendo espaco ao outro). A Fase
 * 1 fez a troca funcionar (`{search?.isOpen ? <GlobalSearchBar/> :
 * <SmartHeader/>}`, um mount/unmount seco); esta sprint troca SÓ a mecânica
 * de transição, mantendo os dois componentes, a condição e todas as props
 * idênticas — nenhuma regra de negócio, arquitetura, rota ou comportamento
 * funcional da Busca Global muda aqui, só como a troca é apresentada
 * visualmente:
 *
 *   1. `AnimatePresence` (`framer-motion`, já dependência do projeto e já
 *      usado exatamente para este problema em
 *      `SmartHeaderAnimatedContent.jsx`) — Tailwind `animate-in` só anima
 *      ENTRADA, nunca SAÍDA, o que tornava impossível orquestrar "Smart
 *      Header reduz presença" ANTES de "busca expande" com CSS puro.
 *   2. Cada lado (`SmartHeader`/`GlobalSearchBar`) é envolvido por um
 *      `motion.div key=".."` PRÓPRIO — nunca um wrapper único por fora do
 *      ternário, porque os dois precisam coexistir (fade cruzado) durante a
 *      transição, não só um de cada vez.
 *   3. `position: 'absolute'` no `exit` (mesmo truque de
 *      `SmartHeaderAnimatedContent.jsx`, variante `crossfade`) tira o lado
 *      que está saindo do fluxo `flex` assim que a transição começa — sem
 *      isso, com os dois `motion.div` (`flex-1`) coexistindo brevemente, o
 *      espaço disponível ficaria dividido ao meio por um instante (reflow
 *      perceptível, exatamente o que o requisito "sem reposicionamento
 *      instantâneo" proíbe).
 *   4. Só `transform` (`opacity`/`scale`) — nunca `width`/`height` — para
 *      respeitar "priorizar EXCLUSIVAMENTE propriedades aceleradas por GPU".
 *      A região já é `flex-1`/`w-full` nos dois estados (a largura real não
 *      muda), então o "Smart Header cede espaço" pedido é uma sensação, via
 *      escala/opacidade, não uma animação de largura de verdade.
 *   5. Sequência (não simultânea — requisito explícito "animações não devem
 *      ocorrer todas ao mesmo tempo"): Smart Header começa a sair
 *      imediatamente (`exit`); a barra de busca entra com um pequeno atraso
 *      sobre a saída; o painel de resultados (dentro de
 *      `GlobalSearchResultsPanel.jsx`, seu próprio `motion.div`) entra com
 *      atraso adicional (contado a partir do PRÓPRIO início, logo depois da
 *      barra) — três passos encadeados, nunca um "flash" único.
 *   6. `usePrefersReducedMotion()` (mesmo padrão defensivo de
 *      `usePrefereSistemaEscuro()`, `SmartHeader.jsx`) colapsa toda duração
 *      para quase-instantânea quando o sistema pede `prefers-reduced-motion:
 *      reduce` — sem desativar a troca em si, só a interpolação.
 *
 * `GlobalSearchResultsPanel` ganhou seu próprio `AnimatePresence` (mount
 * condicional igual a antes — `search?.isOpen &&`), separado do
 * SmartHeader/GlobalSearchBar: são dois relógios de transição
 * independentes (o painel só existe quando a busca já está aberta, nunca
 * disputa o mesmo espaço `flex-1` da linha de cima).
 *
 * AJUSTE (2026-08-04, pedido do usuário) — "diminuir um pouquinho a
 * velocidade" + "congelar a rotação dos widgets durante a transição":
 *
 *   a) Todas as durações/atrasos abaixo subiram ~20-30% em relação à entrega
 *      anterior (ex.: saída do Smart Header 160ms→200ms, entrada da busca
 *      180ms→220ms) — ainda dentro da faixa "rápida" pedida originalmente
 *      (160-220ms "preferencialmente"; agora até ~240ms no caso mais lento,
 *      o painel de resultados), só perceptivelmente mais suave, nunca lenta.
 *   b) CAUSA RAIZ do "sem sincronismo" relatado: a troca usa
 *      `AnimatePresence` — o Smart Header que está SAINDO continua montado
 *      (e continua rodando seu próprio timer de rotação/ticker) durante toda
 *      a animação de saída; o que ENTRA (ao fechar a busca) começa a rodar
 *      de nOvo desde o primeiro frame. Nas duas janelas, a rotação interna
 *      (troca de frase, rolagem do ticker) podia se mover ao mesmo tempo que
 *      o próprio Header encolhe/cresce — dois movimentos independentes
 *      simultâneos, lidos como "sem sincronismo". Resolvido "congelando" a
 *      rotação (`SmartHeaderRotationFreezeContext.js`) assim que a transição
 *      começa (abrir OU fechar) e retomando (de onde parou, nunca do zero)
 *      só depois que o Smart Header termina de reentrar — ver `freezeRotation`
 *      abaixo. Comparado com a alternativa citada pelo usuário ("congelar
 *      assim que aciona o botão/comando"): o efeito é o mesmo (a rotação já
 *      está congelada no primeiro frame da transição), mas a implementação
 *      fica inteiramente aqui (mais um Context de leitura, não um novo
 *      side-effect nos pontos de disparo de `useGlobalSearch.js` — o ícone de
 *      busca, o atalho Ctrl+K, o ESC, o clique fora — todos continuam 100%
 *      inalterados).
 */
import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import SmartHeader from '@/components/header/SmartHeader';
import GlobalSearchBar from '@/components/header/GlobalSearchBar';
import GlobalSearchResultsPanel from '@/components/header/GlobalSearchResultsPanel';
import { SmartHeaderRotationFreezeContext } from '@/components/header/SmartHeaderRotationFreezeContext';

// Curvas M3 "Emphasized" (Material Design 3) — mesma constante usada em
// GlobalSearchResultsPanel.jsx, de proposito: a troca do Smart Header e a
// entrada/saida do painel de resultados devem falar a MESMA linguagem de
// movimento, nunca duas familias de easing concorrentes.
const EASE_DECELERATE = [0.05, 0.7, 0.1, 1.0]; // M3 Emphasized Decelerate — entradas
const EASE_ACCELERATE = [0.3, 0.0, 0.8, 0.15]; // M3 Emphasized Accelerate — saídas

/**
 * Mesmo espírito de `usePrefereSistemaEscuro()` (`SmartHeader.jsx`):
 * `window.matchMedia` pode não existir (SSR, alguns ambientes de teste) —
 * nunca deixamos isso quebrar a renderização. Guard
 * `typeof window === 'undefined' || !window.matchMedia` + try/catch,
 * devolve `false` em qualquer falha — nunca usada a `useReducedMotion()`
 * embutida do `framer-motion` para manter essa mesma rede de segurança já
 * validada neste projeto.
 */
function usePrefersReducedMotion() {
  return useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  }, []);
}

const HeaderCenterRegion = ({ textColor, mutedColor, search }) => {
  const reduceMotion = usePrefersReducedMotion();
  const isOpen = Boolean(search?.isOpen);

  // Sob prefers-reduced-motion, a troca continua instantânea (sem
  // flicker/salto de foco) mas sem qualquer interpolação de transform/delay
  // — só uma queda de opacidade quase imediata, respeitando a preferência
  // do sistema em vez de simplesmente ignorá-la.
  const transition = (duration, ease, delay = 0) =>
    reduceMotion ? { duration: 0.01 } : { duration, ease, delay };

  // "Congelar rotação" — ver nota extensa no cabeçalho do arquivo. Padrão
  // React já documentado para "ajustar estado quando uma prop muda"
  // (comparar contra um ref DURANTE o render, chamar `setState` direto no
  // corpo do componente — React descarta e refaz este render antes de
  // pintar, sem precisar de `useEffect`/sem gerar um frame visível "não
  // congelado"): assim que `isOpen` muda (abrir OU fechar), `freezeRotation`
  // já nasce `true` no MESMO commit — nenhuma corrida entre "a transição já
  // começou" e "a rotação ainda não congelou".
  const [freezeRotation, setFreezeRotation] = useState(false);
  const previousIsOpenRef = useRef(isOpen);
  if (previousIsOpenRef.current !== isOpen) {
    previousIsOpenRef.current = isOpen;
    setFreezeRotation(true);
  }

  // Usado (não como dependência de efeito, só lido dentro do callback) para
  // o `onAnimationComplete` abaixo sempre enxergar o valor mais recente de
  // `isOpen`, mesmo que o callback tenha sido criado num render anterior
  // (closure "velha" de uma instância que já estava no meio de sair).
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;

  return (
    <SmartHeaderRotationFreezeContext.Provider value={freezeRotation}>
      <div className="relative min-w-0 w-full flex items-stretch">
        <AnimatePresence initial={false}>
          {isOpen ? (
            <motion.div
              key="global-search-bar"
              className="flex-1 min-w-0 flex"
              style={{ transformOrigin: 'left center' }}
              initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.99 }}
              animate={{ opacity: 1, scale: 1, transition: transition(0.22, EASE_DECELERATE, 0.05) }}
              exit={{ opacity: 0, scale: reduceMotion ? 1 : 0.99, position: 'absolute', transition: transition(0.17, EASE_ACCELERATE) }}
            >
              <GlobalSearchBar
                query={search.query}
                onChange={search.setQuery}
                onKeyDown={search.handleInputKeyDown}
                inputRef={search.inputRef}
                onClose={search.close}
              />
            </motion.div>
          ) : (
            <motion.div
              key="smart-header"
              className="flex-1 min-w-0 flex"
              style={{ transformOrigin: 'left center' }}
              initial={{ opacity: 0, scale: reduceMotion ? 1 : 0.98 }}
              animate={{ opacity: 1, scale: 1, transition: transition(0.22, EASE_DECELERATE) }}
              exit={{ opacity: 0, scale: reduceMotion ? 1 : 0.98, position: 'absolute', transition: transition(0.2, EASE_ACCELERATE) }}
              // A rotação já nasce congelada (ver `freezeRotation` acima) —
              // este callback só cuida de DESCONGELAR, e só depois que o
              // Smart Header termina de REENTRAR (fechar a busca). Ao
              // terminar de SAIR (abrir a busca), o componente é
              // desmontado logo em seguida — descongelar nesse momento é
              // inofensivo (não há mais rotação para congelar/descongelar),
              // só garante que o valor não fique "preso" em `true` à toa.
              onAnimationComplete={() => {
                if (!isOpenRef.current) setFreezeRotation(false);
              }}
            >
              <SmartHeader textColor={textColor} mutedColor={mutedColor} />
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {isOpen && (
            <GlobalSearchResultsPanel
              key="global-search-results-panel"
              query={search.query}
              groups={search.groups}
              loading={search.loading}
              error={search.error}
              activeFlatIndex={search.activeFlatIndex}
              flatItems={search.flatItems}
              onSelectItem={search.selectItem}
              onHoverItem={search.setActiveFlatIndex}
              onToggleFavorite={search.toggleFavoriteItem}
              isFavoriteItem={search.isFavoriteItem}
            />
          )}
        </AnimatePresence>
      </div>
    </SmartHeaderRotationFreezeContext.Provider>
  );
};

export default HeaderCenterRegion;

/**
 * components/header/SmartHeaderRotationFreezeContext.js
 *
 * BUSCA GLOBAL — REFINAMENTO DA TRANSIÇÃO, ajuste "congelar rotação"
 * (2026-08-04). Canal mínimo entre `HeaderCenterRegion.jsx` (dono da
 * transição Smart Header ↔ Busca Global) e `SmartHeader.jsx` (dono da
 * rotação/ticker) — mesmo espírito de `SmartHeaderPauseContext.js` (um
 * Context pequeno e de propósito único, não um novo Provider genérico).
 *
 * CAUSA RAIZ do pedido do usuário: "quando a transição ocorre, tanto para
 * abrir quanto para fechar a busca, a rotação do widget fica sem
 * sincronismo". A troca Smart Header ↔ busca usa `AnimatePresence`
 * (`framer-motion`) — o Smart Header que está SAINDO continua montado (e
 * continua rodando seu próprio timer de rotação/ticker) durante toda a
 * animação de saída; o que está ENTRANDO (ao fechar a busca) começa a rodar
 * de novo desde o primeiro frame. As duas janelas de tempo (~200-250ms cada)
 * são exatamente onde a rotação interna (troca de frase, rolagem do ticker)
 * podia colidir visualmente com a própria transição do Header encolhendo/
 * crescendo — dois movimentos independentes ao mesmo tempo, lidos como
 * "sem sincronismo".
 *
 * Por que Context, e não uma prop comum: o lado que está no meio da SAÍDA
 * não recebe mais props novas do pai — `HeaderCenterRegion.jsx` já parou de
 * incluir `<SmartHeader/>` no seu JSX no instante em que a busca abre
 * (`AnimatePresence` é quem decide manter aquela instância montada,
 * reproduzindo os ÚLTIMOS props recebidos, para poder animar a saída). Um
 * Context, ao contrário, entrega o novo valor a QUALQUER consumidor ainda
 * montado — inclusive o que está saindo — no mesmo commit em que o valor
 * muda, sem depender do pai renderizar aquele filho de novo. É esse detalhe
 * que permite congelar a rotação "imediatamente ao acionar o botão/comando
 * de busca" (pedido explícito do usuário), e não só depois que a transição
 * já tiver terminado.
 *
 * `SmartHeader.jsx` lê este Context diretamente (`useSmartHeaderRotationFreeze`)
 * e repassa para `useSmartHeaderRotation` (pausa o índice discreto) e para
 * `useAnimationStrategyLifecycle` (pausa/retoma `start()`/`stop()` das
 * estratégias contínuas — MESMO contrato já usado pela pausa por aba oculta,
 * `document.visibilitychange`, nenhum mecanismo novo). Fora de
 * `HeaderCenterRegion.jsx` (ex.: testes isolados de `SmartHeader.jsx`,
 * `SmartHeaderPreview.jsx` do modal de configurações), o valor default
 * (`false`) mantém o comportamento de sempre — zero regressão.
 */
import { createContext, useContext } from 'react';

export const SmartHeaderRotationFreezeContext = createContext(false);

export const useSmartHeaderRotationFreeze = () => useContext(SmartHeaderRotationFreezeContext);

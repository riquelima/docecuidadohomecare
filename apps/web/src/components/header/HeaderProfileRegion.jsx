/**
 * components/header/HeaderProfileRegion.jsx
 *
 * Fase 5.4 ("Perfil ocupa largura fixa. Nunca encolhe. Nunca centraliza.
 * Nunca muda de posição. Nunca participa do layout do ticker."). Região 3
 * do grid `[auto_1fr_auto]` — `auto`, a última coluna.
 *
 * Superssessão intencional da Fase 5.2, Etapa 6 ("Perfil no modo
 * Bloomberg — reduz a iniciais quando falta espaço"): esta fase pede
 * explicitamente o oposto ("Perfil ... Nunca encolher"), então
 * `useLinha1SemEspaco`/`perfilCompacto` (que mediam overflow da faixa e
 * trocavam o nome por iniciais) foram removidos de `Header.jsx` — não
 * fazem mais sentido nesta arquitetura. A garantia "nunca encolhe" agora
 * vem só do CSS Grid: uma coluna `auto` sem `min-w-0` NUNCA é comprimida
 * abaixo do tamanho natural do seu conteúdo (o oposto de uma coluna
 * `1fr min-w-0`, usada só na região central). `UserPopover.jsx` sempre
 * recebe o nome completo — nunca mais uma versão compacta.
 *
 * "Nunca participa do layout do ticker": o ticker (Bloomberg/Marquee)
 * vive inteiramente dentro de `HeaderCenterRegion` (região 2, `1fr`) — o
 * Perfil é uma região de grid IRMÃ, sem nenhuma relação de tamanho com
 * ela. Nenhuma medição de largura do Perfil entra no cálculo do ticker
 * (`tickerFillCalculator.js`) e vice-versa.
 */
import React from 'react';
import UserPopover from '@/components/user/UserPopover';

const HeaderProfileRegion = ({ textSecondary, textFaint, userBg, institucional = false }) => (
  <div className="shrink-0 flex items-center">
    <UserPopover textSecondary={textSecondary} textFaint={textFaint} userBg={userBg} institucional={institucional} />
  </div>
);

export default HeaderProfileRegion;

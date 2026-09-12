/**
 * components/header/HeaderBreadcrumbRegion.jsx
 *
 * Região "Home" do grupo Home+Smart Header dentro do Header (ver o
 * cabeçalho do grid em `Header.jsx` para a estrutura completa). `auto`
 * no grid pai (interno, `auto_1fr`) já garante que esta região nunca
 * ocupa mais espaço do que o ícone realmente precisa.
 *
 * `min-w-0` aqui é o que PERMITE que `RouteBreadcrumb.jsx` trunque
 * (`truncate`) em vez de forçar a coluna a crescer com o conteúdo.
 *
 * Ajuste 2026-07-20 (revisão estrutural pedida pelo usuário — "eliminar
 * a coluna vazia entre o ícone Home e o Smart Header, sem margens
 * negativas"): uma tentativa anterior usava `marginRight: -12px` aqui
 * para tentar aproximar visualmente do Smart Header — insuficiente (a
 * causa raiz era a própria estrutura do grid do Header, não esta
 * região) e removida por pedido explícito ("não usar margens negativas
 * como solução"). A correção definitiva ficou em `Header.jsx` (grid
 * interno `auto_1fr` sem gap agrupando Home + Smart Header) — este
 * arquivo voltou a ser um wrapper simples, sem nenhum ajuste de margem.
 */
import React from 'react';
import RouteBreadcrumb from '@/components/RouteBreadcrumb';

const HeaderBreadcrumbRegion = ({ textColor, mutedColor }) => (
  <div className="min-w-0 flex items-center">
    <RouteBreadcrumb textColor={textColor} mutedColor={mutedColor} />
  </div>
);

export default HeaderBreadcrumbRegion;

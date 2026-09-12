/**
 * usePacienteWorkspaceCache.js — cache em memória, por sessão de tela, dos
 * dados já carregados por cada aba do Workspace do Paciente.
 *
 * NÃO é uma infraestrutura genérica de cache da aplicação — é um hook local
 * a este Workspace, criado apenas para evitar repetir o mesmo boilerplate
 * de "if (cache[key]) não busca de novo" em 7 abas. Se um segundo Workspace
 * precisar do mesmo padrão, aí sim avalia-se extrair para algo compartilhado
 * (mesmo critério de docs/design-system/anexos/WORKSPACE_PATTERN.md — 2+ consumidores
 * reais antes de generalizar).
 *
 * Semântica do "cache durante a sessão" (diretriz da Fase B): dura enquanto
 * o componente `PacienteWorkspacePage` estiver montado (ou seja, enquanto o
 * usuário estiver navegando entre as abas deste paciente). Ao sair do
 * Workspace e voltar depois, os dados são buscados de novo — não há
 * persistência entre navegações, propositalmente (evita dados desatualizados
 * ao reabrir o mesmo paciente em outro momento).
 *
 * ONDA 2 (2026-08-25): esta chave é só `tab.key` — NUNCA incluiu
 * `paciente.id`. A premissa acima ("dura enquanto o Workspace estiver
 * montado") só é verdadeira porque `pages/PacienteWorkspacePage.jsx` agora
 * força remount com `key={id}` ao trocar de paciente (ver comentário lá).
 * Antes dessa correção, a rota `/pacientes/:id` NÃO remontava ao trocar de
 * paciente via SPA (ex.: busca global) — o cache deste hook sobrevivia e
 * misturava dados de um paciente com o header/nome de outro (achado
 * confirmado ao vivo, ver docs/hardening/pocketbase/ONDA_2_...md, FASE 6).
 * Se o `key={id}` do Workspace for removido no futuro, este hook volta a
 * ficar vulnerável — não editar um sem revisar o outro.
 */
import { useState, useCallback } from 'react';

export function usePacienteWorkspaceCache() {
  const [cache, setCacheState] = useState({});

  const setCache = useCallback((key, data) => {
    setCacheState((prev) => ({ ...prev, [key]: data }));
  }, []);

  return { cache, setCache };
}

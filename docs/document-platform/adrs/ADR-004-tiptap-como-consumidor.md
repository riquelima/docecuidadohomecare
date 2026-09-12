# ADR-004 — TipTap Como Consumidor

> 2026-07-14 · Status: **Aceito**. Cláusulas: SC-ARQ-03 · Teste: CT-07 · Especificação: `08_RENDER_ENGINE.md` §5.

## Contexto

No legado, o TipTap é a fonte da verdade: `templates.conteudo` e componentes documentais são HTML serializado pelo editor. Incidente real e recorrente (mig 119): a serialização TipTap **destrói** classes `doc-*` ao salvar — a Ata precisou ser restaurada por migration e o teste-sentinela `template-snapshot.test.js` nasceu desse acidente. Enquanto o editor for dono do formato, todo save pela UI pode corromper o design system silenciosamente.

## Decisão

O TipTap é **consumidor** da árvore semântica — nunca fonte da verdade, nunca formato de persistência. Ciclo: árvore → projeção de edição (mapeamento nó↔nó para o modelo do editor) → edição → conversão de volta → validação estrutural → persistência **da árvore**. Nós sem correspondência de edição aparecem como blocos atômicos não editáveis. Persistir HTML do editor é violação (CT-07).

## Consequências

- O incidente mig 119 torna-se estruturalmente impossível: não há classes na camada editada.
- Exige mapeamento bidirecional árvore ↔ modelo do editor — custo de implementação assumido na DDS-1.
- O editor fica limitado ao vocabulário da Component Library — restrição intencional (consistência > liberdade).
- Troca futura do editor não afeta templates nem documentos (é só outro consumidor).

## Alternativas rejeitadas

1. **TipTap como fonte com sanitização no save** — corrige sintoma; a raiz (HTML como fonte) permanece; regex de sanitização é frágil.
2. **Editor de HTML bruto com validação** — expõe marcação ao usuário e viola ADR-003/011.
3. **Abandonar edição rica (só formulários)** — empobrece o Studio; a edição estruturada sobre a árvore atende os casos reais (cláusulas, atas).

# SDP · Document Studio — marcador de fronteira

A UI do Studio (edição, preview, gestão) fica em `src/pages` e
`src/components/document-studio/`, como todo o restante da interface do Salutis
Care OS. Nenhum arquivo de interface mora aqui.

Este diretório existe para registrar a fronteira congelada (SC-ARQ-01): o
Studio é **mero consumidor** da Document API (`@/lib/sdp`) — zero acesso a
collections, zero render próprio, zero estilo próprio, zero caminho próprio de
saída (SC-PRT-07). O TipTap opera por projeção de edição da árvore (ADR-004);
persistir HTML do editor é violação.

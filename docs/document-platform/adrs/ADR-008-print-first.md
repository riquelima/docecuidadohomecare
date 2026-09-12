# ADR-008 — Print First

> 2026-07-14 · Status: **Aceito** (homologado na DDS-0.5 — §4 do Stability Contract). Cláusulas: SC-PRT-01..07 · Teste: CT-10 · Especificação: `12_PRINT_ENGINE.md`.

## Contexto

Documentos de Home Care são, na ponta, **papel**: contratos assinados, PADs em prontuário, recibos entregues. O legado tratou impressão como acabamento: dois pipelines divergentes (html2canvas+jsPDF = screenshot sem paginação real × impressão nativa @page da mig 111), rodapé flutuante, tabelas quebradas sem cabeçalho, o mesmo documento saindo diferente por caminho (risco 4 da DDS-0).

## Decisão

A SDP é projetada **Print First**: a página A4 paginada é o caso de projeto primário. Contratos invioláveis: cabeçalho e rodapé em todas as páginas (SC-PRT-01..02), rodapé ancorado à base (SC-PRT-03), quebras declaradas semanticamente e honradas (SC-PRT-04), controle de widows/orphans (SC-PRT-05), tabela quebrada repete cabeçalho (SC-PRT-06), Print Engine como responsável exclusivo pela saída paginada (SC-PRT-07). Master Layout e componentes são especificados primeiro para papel, depois para tela; o preview do Studio usa a mesma composição do Print Engine.

## Consequências

- "O que se vê é o que se imprime" — fim da divergência preview × papel.
- PDF paginado deriva da composição do Print Engine, não de captura de tela.
- Efeitos de tela (Elevation/Shadows) são explicitamente inexistentes no papel; legibilidade P&B é critério de homologação.
- Sentinelas cobrem os contratos de impressão (multipágina, página única, tabelas quebradas — SC-GLD-03).
- Custo: componentes exigem definição de comportamento de quebra desde o projeto — assumido.

## Alternativas rejeitadas

1. **Screen First com adaptação para impressão** — modelo legado; impressão como afterthought produziu os incidentes catalogados.
2. **Manter dois pipelines otimizados por uso** — o risco 4 comprova a divergência inevitável; um só compositor paginado.
3. **Delegar paginação ao consumidor (navegador/Word)** — paginação vira loteria por ambiente; contratos SC-PRT-* seriam inverificáveis.

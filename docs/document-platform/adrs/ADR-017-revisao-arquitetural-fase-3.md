# ADR-017 — Revisão Arquitetural da Fase 3 (Document Center Inteligente)

> 2026-07-19 · Status: **Proposta — aguardando aprovação**. Numeração seguinte a ADR-016. Esta ADR **não substitui** a ADR-016 — ela a complementa, registrando correções e adições encontradas em um ciclo de revisão explícito, exatamente como a ADR-013 trata versionamento (Modelo A, append-only: revisões criam um novo registro, nunca reescrevem o anterior). Onde uma decisão da ADR-016 é corrigida abaixo, o texto diz isso explicitamente — a ADR-016 permanece no repositório como registro do que foi proposto no Ciclo 1.
>
> Nenhuma linha de código, migration ou collection foi criada por esta ADR. Nenhuma cláusula de ADR-014, ADR-015 ou do Hardening B-10 é alterada.

## Contexto

Uma revisão arquitetural da proposta da Fase 3 (ADR-016) identificou cinco pontos que mereciam reavaliação antes do início de qualquer implementação: (1) a ADR-016 D-01 agrupava Tipo/Origem/Status sob uma única categoria "identidade lógica" sem distinguir o que é permanente do que evolui; (2) a Timeline (ADR-016 D-07) assumia ausência de vínculo estruturado entre entidades de negócio sem ter verificado diretamente as collections `leads`/`propostas`/`contratos`; (3) a Pesquisa Global (ADR-016 D-06) projetava a busca diretamente sobre o mecanismo do PocketBase, sem uma camada de troca futura; (4) o Painel tratava cartões como listas de uma query compartilhada, sem contrato de independência; (5) não havia uma verificação explícita de compatibilidade com as fases seguintes (N+1, Publicações, Workflow, Aprovação, Assinaturas, IA).

## Problema

Sem essa revisão, três riscos concretos permaneceriam: (a) Tipo/Origem — que não mudam — correriam o risco de ser implementados no mesmo lugar/mecanismo que um Estado que muda, misturando dois ciclos de vida diferentes na mesma gaveta; (b) a Timeline seria implementada como um agrupamento cronológico mais pobre do que os dados de negócio já existentes permitem, obrigando um retrabalho quando alguém finalmente olhasse para o schema de `contratos`/`propostas`; (c) a Busca ficaria acoplada ao PocketBase de um jeito que tornaria uma evolução futura (FTS, IA) uma reforma em vez de uma troca de peça.

## Decisão

Complementa-se a ADR-016 com as seguintes correções e adições, todas read-side, todas sem migration:

**D-10 — Identidade Permanente e Estado Operacional são categorias arquiteturalmente distintas (corrige D-01 da ADR-016).** D-01 da ADR-016 afirmava que "metadado estruturado é propriedade da identidade lógica, não da versão" sem diferenciar o que nunca muda (Tipo, Categoria, Origem estrutural, Template de origem, Relacionamentos permanentes) do que evolui (Estado Operacional: Rascunho/Publicado/Arquivado/Revogado/Em revisão/Vigente/Expirado). A partir desta ADR: **Identidade Permanente** reside em `documentos_logicos` (campos futuros, aditivos); **Estado Operacional nunca é um campo persistido** — é uma função de projeção de leitura sobre o Plano B (Artefato) e o Plano C (Negócio) já existentes (ADR-014 D-03), sem criar um "Plano D".

**D-11 — `gerado_por` é metadado de auditoria por instância, não Identidade Permanente.** Corrige uma imprecisão herdada da ADR-016: o autor humano de uma geração pode, quando o Versionamento N+1 existir, diferir entre versões de uma mesma identidade lógica — portanto `gerado_por` permanece em `documentos_gerados` (já implementado, Hardening B-10 H-03), nunca promovido a `documentos_logicos`.

**D-12 — A Timeline é uma projeção de leitura sobre o grafo de relacionamentos de negócio já existente, nunca uma relação nova criada pelo Center (revisa D-07 da ADR-016).** D-07 da ADR-016 assumia ausência de vínculo estruturado entre Lead/Proposta/Contrato/Aditivo. Uma verificação direta das migrations do módulo Comercial (046, 056, 083, 109, 110) encontrou esse vínculo já implementado (`propostas.lead_id`/`cliente_id`, `contratos.proposta_id`/`lead_id`/`cliente_id`/`estudo_comercial_id`, `contrato_aditivos.contrato_id`, `decision_id` compartilhado). A Timeline documental passa a ser desenhada como um grafo de eventos de negócio (Lead→Proposta→Contrato→Aditivo, com "Assinatura" lida como transição de `status`), percorrendo esses vínculos já existentes — o Center nunca escreve, nunca infere, apenas lê, na mesma postura já adotada para o Plano C.

**D-13 — Pesquisa Global é consumida através de uma interface (`DocumentSearchProvider`), nunca diretamente do mecanismo concreto de busca.** A Central de Documentos e sua UI dependem exclusivamente do contrato `buscar(criterios, paginacao) → resultadoPaginado` — hoje implementado por `PocketBaseSearchProvider` (o MVP de LIKE multi-campo já desenhado na ADR-016 D-06, mantida sem alteração de comportamento). Trocar a implementação (ex.: para um provider com FTS ou busca semântica) nunca deve exigir alterar `documentCenterService.js`'s consumidores, a UI ou os hooks — apenas qual implementação é instanciada.

**D-14 — Cada cartão do Painel é uma unidade independente, com consulta e critério de prontidão próprios (Smart Card).** Nenhum cartão depende do resultado, estado ou disponibilidade de outro. Um cartão bloqueado por dado inexistente nunca impede a renderização dos demais. Isso formaliza, como contrato, o que já era a prática recomendada (rótulo "indisponível" para dado inexistente) e habilita adicionar cartões futuros (ex.: "Aguardando aprovação", quando o Workflow Documental existir) sem tocar os cartões já existentes.

**D-15 — Nomenclatura de "publicação" exige dois conceitos nomeados de forma distinta, nunca um cartão/rótulo fundido.** Onde a Fase 3 e as fases futuras mencionarem "publicação", deve estar sempre claro se o referente é o Plano A/Template (Registry/Studio, ADR-014/ADR-015) ou o Estado Operacional do Documento Lógico (D-10 desta ADR) — nunca implementado como um único cartão, filtro ou rótulo ambíguo.

## Consequências

- **Nenhum risco novo ao Sprint B-10 ou às ADRs anteriores.** Todas as decisões acima permanecem read-side e aditivas.
- **Redução real de escopo bloqueado.** O filtro por Cliente (ADR-016 D-09 tratava como bloqueado) passa a ser alcançável sem migration, via relação já existente (`contrato_id.cliente_id`/`paciente_id.cliente_id`). O cartão "Contratos próximos ao vencimento" (Fase 3.5) deixa de ser bloqueado — `contratos.vigencia_inicio`/`vigencia_fim` já existem desde a migration original de `contratos`.
- **Menor custo de mudança futura.** D-13 (interface de busca) e D-14 (cartões independentes) são, especificamente, o que torna a Matriz de Compatibilidade (ver documento de arquitetura, §12) favorável ao N+1, Workflow Documental, Aprovação, Assinaturas e IA Documental sem refatoração estrutural.
- **Uma divergência de documentação identificada, não corrigida por esta ADR:** o vocabulário de `status` do Contrato em `DOCUMENT_CENTER_BPS.md` §6.2 está desatualizado frente ao schema real (migration 056). Registrado como pendência de manutenção do BPS, fora do escopo desta revisão.
- **Um gap genuíno permanece, com escopo mais preciso que antes:** o vínculo estruturado entre um documento gerado para uma Proposta e seu próprio registro `propostas` continua inexistente — mas isolado a esse caso específico, não à cadeia de negócio inteira como a ADR-016 havia caracterizado.

## Alternativas descartadas

1. **Manter Tipo/Origem/Status agrupados como uma única "propriedade da identidade lógica".** Descartada (D-10): mistura dois ciclos de vida diferentes na mesma decisão, arriscando que uma futura implementação torne o Estado Operacional um campo persistido por engano, reabrindo risco de dessincronia entre versões quando o N+1 existir.
2. **Timeline como agrupamento por entidade compartilhada (proposta original da ADR-016 D-07), aceitando a limitação como permanente.** Descartada (D-12): a evidência de schema encontrada nesta revisão mostra que o vínculo de negócio já existe — desenhar a Timeline como um agrupamento mais pobre do que os dados permitem seria desperdiçar infraestrutura já pronta.
3. **Adicionar agora um segundo mecanismo de busca (FTS/semântico) junto com a interface.** Descartada (D-13): fora de escopo desta fase (explicitamente vedado pela solicitação de revisão); a interface existe para permitir essa troca depois, não para forçá-la agora.
4. **Cartões do Painel como uma lista única renderizada de uma query compartilhada.** Descartada (D-14): acopla cartões entre si, fazendo um cartão bloqueado arriscar travar os demais, e dificulta adicionar cartões novos nas fases seguintes sem tocar os existentes.

## Compatibilidade

**Com a ADR-016.** Não a substitui — complementa e corrige pontualmente D-01/D-07 (ver D-10/D-11/D-12 acima), mantendo D-02 a D-09 inalteradas.

**Com a ADR-014/ADR-015.** Nenhuma cláusula alterada. D-12 reforça a mesma postura de leitura-sem-transição que a ADR-014 D-03 já define para o Plano C; D-13 reforça a mesma lógica de fachada única (D-01) aplicada agora à camada de busca do Center.

**Com o Hardening B-10.** D-11 reafirma, sem alterar, o campo `gerado_por` já implementado em H-03.

**Com `DOCUMENT_CENTER_BPS.md`.** Uma divergência de vocabulário de `status` foi identificada (ver Consequências) — não corrigida por esta ADR, registrada como pendência de manutenção do documento.

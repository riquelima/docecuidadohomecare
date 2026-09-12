# Second Brain — Ingestion Pipeline (Missão 038)

> Desenho da pipeline de ingestão de conhecimento (enunciado seção 13). Documento apenas — nenhuma
> pipeline automatizada é implementada nesta missão (exigiria infraestrutura nova, fora da
> autorização da seção 33).

## 1. Fontes de ingestão hoje (manuais, confirmadas)

| Fonte | Como entra hoje | Frequência |
|---|---|---|
| `docs/ai/*.md` | Escrito diretamente por uma missão de IA, revisado pelo responsável do projeto | Por missão |
| `DECISIONS.md` | Uma entrada aditiva por decisão arquitetural, dentro de cada missão | Por missão |
| Código-fonte (`apps/*/src`) | Lido diretamente pela ISA/Claude durante DISCOVERY de cada missão | Por missão |
| PocketBase (schema real) | Lido via migrations (`pb_migrations/*.js`) ou inspeção read-only do `data.db` | Por missão, quando relevante |
| Conversas piloto (WhatsApp real) | Auditadas via `isaAudit.js`/`channelAudit.js`, nunca com conteúdo bruto | Contínuo (piloto) |

Não existe hoje nenhum processo automatizado que "ingira" um documento novo e o torne pesquisável
— a ingestão é, na prática, "a próxima missão de IA lê os arquivos relevantes do zero via grep/Read".
Isso funciona porque o consumidor primário do conhecimento é uma sessão de IA com acesso direto ao
filesystem, não um usuário final fazendo busca.

## 2. Pipeline conceitual (para quando/se a escala justificar)

```
[Fonte] → [Normalização] → [Extração de metadados] → [Indexação] → [Consulta]
```

1. **Normalização**: converter cada fonte (Markdown, schema PocketBase, código) para um formato
 uniforme de "unidade de conhecimento" com o schema mínimo de `SECOND-BRAIN-KNOWLEDGE-MODEL.md`
 §2.1.
2. **Extração de metadados**: domínio, status, data de última verificação — hoje feito
 manualmente (cabeçalho `>...` de cada doc); automatizável via parsing do cabeçalho padronizado.
3. **Indexação**: hoje inexistente (não escolhida — ver `SECOND-BRAIN-KNOWLEDGE-MODEL.md` §2.2).
4. **Consulta**: hoje é leitura direta de arquivo por uma sessão de IA; uma consulta em linguagem
 natural por um humano exigiria a camada de indexação do passo 3.

## 3. Regras de ingestão (aditivas, já seguidas informalmente — formalizadas aqui)

- **Nunca sobrescrever histórico**: toda atualização de documento existente é uma seção aditiva
 ("Atualização — Missão NNN"), nunca uma reescrita que apaga contexto anterior — já é a prática
 desde a Missão 010 (`GOVERNANCE-FREEZE.md` em diante).
- **Nunca ingerir segredo**: nenhum valor de `.env`, credencial ou token pode aparecer em
 `docs/ai/*.md` — ver §5 abaixo (GitHub como Engineering Memory) para a verificação de
 `.gitignore`/secret-scanning correspondente.
- **Toda ingestão de decisão passa por `DECISIONS.md`**: nenhuma decisão arquitetural é considerada
 "tomada" só por aparecer em um documento temático — precisa da entrada formal em `DECISIONS.md`
 com número sequencial (D-NNN), que é o índice único de decisões.

## 4. GitHub como Engineering Memory (formalização, enunciado seção 14)

Git é a fonte de verdade da ENGINEERING MEMORY (histórico de código). Verificação de higiene de
segredo, feita nesta missão:

- `.gitignore` real (raiz do repo) já exclui `.env`, `.env.development.local`, `.env.test.local`,
 `.env.production.local`, `.env.local`, `.env.e2e`, `apps/web/.env.homolog`,
 `/apps/agent-runtime/.env.pilot`, `/apps/pocketbase/.testenv-runtime/`,
 `/apps/pocketbase/.env.test.local`, `/apps/web/.env.test.local` — cobertura correta de todos os
 arquivos de segredo por ambiente identificados nesta missão.
- **Achado já registrado (Missão 037C, reconfirmado aqui, não é novo)**: `apps/agent-runtime/`,
 `apps/agent-os-core/` e `docs/ai/` estão **não rastreados** (`??` em `git status --porcelain`) no
 git do repositório principal — ou seja, toda a implementação real da ISA e sua documentação ainda
 não fazem parte do histórico de Engineering Memory formal. Fora do escopo de correção desta
 missão (decisão de processo do responsável do projeto, não uma falha técnica), mas repetido aqui
 porque é pré-condição para a ENGINEERING MEMORY funcionar como projetada.
- Nenhum segredo encontrado em `docs/ai/*.md` nesta missão (busca por padrões de chave/token/senha
 nos documentos criados/atualizados — todos os exemplos de credencial usam nomes de variável de
 ambiente, nunca valores).

## 5. Rastreabilidade

- Base: `SECOND-BRAIN-ARCHITECTURE.md` (Missão 037C), `SECOND-BRAIN-KNOWLEDGE-MODEL.md` (Missão 038).
- Autorização: Missão 038 seção 13.
- Decisão: `DECISIONS.md` §95 (D-282).

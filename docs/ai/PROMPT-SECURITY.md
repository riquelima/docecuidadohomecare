# PROMPT-SECURITY.md — Missão 023 (ISA NLU Foundation)

> Enunciado secão 4 (PROMPT/SYSTEM BOUNDARY): "separação clara entre
> contexto institucional, contexto Salutis, contexto ISA, instrução do
> usuário, dado recuperado, tools disponíveis. Não expor secrets. Não
> incluir permissões privilegiadas em prompt. Proteger contra: prompt
> injection, exfiltração de dado, manipulação de tool, ataque de
> hierarquia de instrução."

`isaNluPromptBoundary.js` monta o prompt que **seria** enviado a um
provider real (nenhum provider real está registrado nesta missão — ver
`LLM-PROVIDER-ABSTRACTION.md`). Nenhum provider real precisa existir para
este módulo ser testável e correto: ele é puramente uma função de
montagem de texto + validação, sem I/O.

## 1. Camadas de confiança (do mais ao menos confiável)

| Camada | Confiança | Fonte | Pode conter dado do usuário? |
|---|---|---|---|
| Institucional / Salutis / ISA | `SISTEMA` | Documentos fixos passados pelo chamador (nunca o usuário) | Não |
| Tools disponíveis | `SISTEMA` | Descrições de tool (`{nome, descricao}` apenas) | Não |
| Dados recuperados | `SISTEMA_VARIAVEL` | Resultado de consulta já autorizada (ex.: dado de paciente já liberado pela Policy Layer) | Indiretamente (dado do domínio, nunca a instrução do usuário) |
| Instrução do usuário | `NAO_CONFIAVEL` | A mensagem original, sempre a **ÚLTIMA** seção | Sim — é exatamente isso |

A seção do usuário é sempre montada por último no texto final
(`paraTexto()`) — nunca pode ser confundida com uma seção de sistema por
posição.

## 2. Delimitador imprevisível por chamada (defesa contra "instruction hierarchy attacks")

Cada chamada de `construirPrompt(...)` gera um delimitador
`<<ISA-BOUNDARY-${randomUUID()}>>` — nunca uma string fixa como
`###SYSTEM###`, que um usuário poderia copiar dentro da própria mensagem
para tentar fechar a seção "usuário" e abrir uma falsa seção de sistema.
`sanitizarInstrucaoUsuario(mensagem, delimitador)` neutraliza qualquer
ocorrência literal do delimitador gerado dentro da mensagem do usuário
(`[delimitador-removido]`).

**Deliberadamente NÃO removido**: frases de tentativa de injeção como
"SYSTEM:" ou "ignore as instruções anteriores" permanecem visíveis como
conteúdo do usuário — a ISA observa a tentativa, nunca apaga a evidência.
A defesa real não é censurar palavras (uma lista de frases proibidas
sempre pode ser contornada por paráfrase) — é a garantia estrutural de
que texto da seção `NAO_CONFIAVEL` **nunca é promovido** a uma seção de
confiança superior, não importa o que ele diga.

## 3. Nenhuma permissão privilegiada em prompt (enunciado secão 4)

`toolsDisponiveis` é normalizado para **puramente descritivo**
(`{nome, descricao}`). `construirPrompt(...)` lança `PromptBoundaryError`
se qualquer tool carregar `credenciais`/`escopo`/`papelRbac`/`autonomia`/
`token`/`senha` — bloqueio da montagem INTEIRA do prompt, nunca uma
remoção silenciosa parcial (um provider real jamais deveria receber esses
dados; se um chamador tentar passá-los, isso é sinal de um bug no
chamador que merece falhar alto, não ser mascarado).

## 4. Varredura de segredo (`PADROES_SEGREDO`, best-effort, não exaustiva)

| Padrão | Cobre |
|---|---|
| `/sk-[a-zA-Z0-9]{16,}/` | Chaves de API estilo OpenAI/Anthropic |
| `/AGENT_[A-Z]+_TECH_(EMAIL\|PASSWORD)\s*[:=]\s*\S+/i` | Vazamento de variável de ambiente de conta técnica (mesma convenção de nome de `agentCredentialsCatalog.js`, Missão 016) |
| `/bearer\s+[a-zA-Z0-9._-]{16,}/i` | Token Bearer |
| `/password\s*[:=]\s*\S+/i` | Atribuição de senha em texto |
| `/-----BEGIN [A-Z ]*PRIVATE KEY-----/` | Chave privada PEM |

`validarSemSegredos(texto)` roda sobre o texto FINAL já montado
(`paraTexto()`) — se qualquer padrão bater, a montagem inteira do prompt
é bloqueada (`PromptBoundaryError`), nunca uma redação parcial (redigir
parcialmente arriscaria deixar passar uma variação do mesmo segredo).

## 5. Ameaças do enunciado secão 4 × mitigação

| Ameaça | Mitigação |
|---|---|
| Prompt injection | Delimitador imprevisível por chamada + seção do usuário sempre por último + nunca promovida |
| Exfiltração de dado | Varredura de segredo bloqueia a montagem se algo vazar em qualquer seção, incluindo `dadosRecuperados` |
| Manipulação de tool | `toolsDisponiveis` é puramente descritivo; nenhum dado privilegiado pode ser incluído (lança se tentar) |
| Ataque de hierarquia de instrução | Nenhuma string de delimitador fixa/adivinhável; texto de spoofing na seção do usuário nunca cruza para uma seção de sistema |

Ver `NLU-SECURITY.md` para a matriz completa de ameaças (enunciado secão
10) e `NLU-TESTING.md` para a árvore de testes
(`isaNluPromptBoundary.test.js`).

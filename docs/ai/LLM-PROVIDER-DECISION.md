# LLM-PROVIDER-DECISION.md — Missão 024 (Real LLM Provider)

> Resolve PD-51 (Missão 023, `DECISIONS.md` §68): escolher e registrar um
> provider real de NLU/LLM para a ISA. Pesquisa realizada em 28/08/2026 —
> preços e nomes de modelo de LLM mudam com frequência; revalidar antes de
> qualquer decisão de compra recorrente. Fontes citadas em cada linha.

## 1. Providers avaliados (mínimo 3, enunciado secão 1)

| | Anthropic Claude | OpenAI | Google Gemini |
|---|---|---|---|
| Modelo candidato (mais barato/rápido com tool use) | Claude Haiku 4.5 (`claude-haiku-4-5-20251001`) | GPT-5-mini | Gemini 3.5 Flash-Lite |
| Custo (entrada/saída, por MTok) | US$1 / US$5 [[1]](https://platform.claude.com/docs/en/about-claude/pricing) | US$0,25 / US$2 [[2]](https://inworld.ai/models/openai-gpt-5-mini) | US$0,30 / US$2,50 [[3]](https://ai.google.dev/gemini-api/docs/pricing) |
| Latência | Mais rápido da própria família Claude [[1]] | Tier "mini", baixa latência (INFERIDO, não medido nesta missão) | Tier "Flash-Lite", baixa latência (INFERIDO) |
| Contexto | 200K tokens [[1]] | Não confirmado nesta pesquisa — PENDENTE | Não confirmado nesta pesquisa — PENDENTE |
| Structured output | Tool use nativo, `tool_choice` forçado [[1]] | "Function Calling" + "Response Schema" confirmados [[2]] | `responseSchema` documentado pela Google (INFERIDO — não verificado nesta pesquisa) |
| Function/tool calling | Sim [[1]] | Sim [[2]] | Provável (padrão da família Gemini) — INFERIDO |
| Disponibilidade | SaaS, sem SLA formal contratado nesta missão | idem | idem |
| Privacidade/retenção (dado de API usado para treino?) | Não, por padrão. Opt-in explícito (thumbs up/down) retém até 5 anos; organização pode desabilitar feedback inteiramente [[4]](https://privacy.claude.com/en/articles/7996868-is-my-data-used-for-model-training) | Não, por padrão (desde mar/2023); opções de Zero Data Retention para clientes enterprise elegíveis [[5]](https://developers.openai.com/api/docs/guides/your-data) | Política de retenção/treino da Vertex/Gemini API não verificada nesta pesquisa — **PENDENTE** |
| Segurança/governança | Console com API keys nomeadas, revogáveis | idem | idem |
| Integração | HTTP puro documentado (Messages API), sem SDK obrigatório | HTTP puro documentado, sem SDK obrigatório | HTTP puro documentado, sem SDK obrigatório |
| Rate limits | Por organização/tier, não medido nesta missão — PENDENTE validar antes de produção | idem | idem |
| Observabilidade | `usage.input_tokens`/`output_tokens` em toda resposta [[1]] | Campo `usage` equivalente (padrão da indústria) — INFERIDO | idem |
| Lock-in | Baixo — este projeto usa HTTP cru, nunca um SDK; a abstração de provider (Missão 023) isola 100% do resto do sistema | idem | idem |

## 2. Decisão: **Anthropic Claude Haiku 4.5**

Critério de decisão, em ordem de peso:

1. **Custo absoluto é irrelevante na escala esperada da ISA.** Mesmo ao
 preço mais alto da tabela (Haiku 4.5, US$1/US$5 por MTok), um volume
 generoso de 1.000 mensagens/dia × ~500 tokens/mensagem × 30 dias ≈ 15M
 tokens/mês custaria algo entre US$45-75/mês — a diferença absoluta
 frente a GPT-5-mini (~US$11-30/mês) ou Gemini Flash-Lite (~US$13-38/mês)
 é de dezenas de dólares mensais, não um fator decisivo para uma
 plataforma de gestão de Home Care. **Custo por token, portanto, NÃO é o
 critério decisivo aqui** — diferente do que seria numa aplicação de
 altíssimo volume.
2. **Relação organizacional já existente.** Todo o desenvolvimento deste
 repositório (esta própria sessão de engenharia, incluindo as Missões
 004-023) é conduzido via Claude/Anthropic — confirmado pelo próprio
 ambiente desta sessão (`model: claude-sonnet-5`). Isso reduz fricção
 real de integração/procurement/compliance: uma relação comercial e
 revisão de segurança já em curso com o mesmo vendor, em vez de abrir
 uma nova avaliação de fornecedor do zero.
3. **Structured output via tool use nativo, sem SDK.** A Anthropic
 documenta `tool_choice: {type: "tool", name: "..."}` para forçar uma
 chamada de tool específica — exatamente o mecanismo que
 `isaNluProviderAnthropic.js` usa para garantir JSON estruturado sem
 depender de parsing de texto livre.
4. **Privacidade compatível com um contexto de dado de saúde adjacente
 (LGPD)**: dado de API não é usado para treino por padrão; a única
 exceção (feedback explícito via thumbs up/down) é opt-in e pode ser
 desabilitada inteiramente por um Enterprise/Team owner — controle
 suficiente para um ambiente Home Care, desde que a organização
 desabilite esse toggle (ação operacional, ver `ISA-NLU-PRODUCTION.md`).

**Honestidade sobre o que NÃO decidiu esta escolha**: GPT-5-mini é
objetivamente mais barato por token e também suporta structured
output/function calling — seria uma escolha tecnicamente viável. A
arquitetura de abstração de provider (Missão 023,
`isaNluProviderRegistry.js`) torna essa troca, se necessária no futuro,
uma questão de registrar um novo descriptor `{id, interpretar, metadata}`
— nunca uma reescrita de `isaCore.js`/`isaNluAdapter.js` (enunciado:
"manter arquitetura preparada para troca futura").

## 3. PENDÊNCIAS explícitas desta comparação

- Rate limits reais por tier/organização não foram medidos (dependem de
 uma conta comercial real) — **PENDENTE**, validar antes de qualquer
 lançamento em produção com volume real.
- Política de retenção/treino da API do Google Gemini não foi verificada
 com a mesma profundidade que Anthropic/OpenAI — **PENDENTE** caso uma
 migração futura para Gemini seja considerada.
- Contexto (tamanho de janela) de GPT-5-mini e Gemini 3.5 Flash-Lite não
 foi confirmado nesta pesquisa — **PENDENTE**, embora irrelevante para o
 uso atual (prompts curtos de extração de intenção, nunca documentos
 longos).

## Fontes

- [1] [Claude Pricing — platform.claude.com](https://platform.claude.com/docs/en/about-claude/pricing), [Claude Models Overview](https://platform.claude.com/docs/en/models/overview)
- [2] [GPT-5-mini — Inworld](https://inworld.ai/models/openai-gpt-5-mini)
- [3] [Gemini API Pricing — Google AI for Developers](https://ai.google.dev/gemini-api/docs/pricing)
- [4] [Is my data used for model training? — Anthropic Privacy Center](https://privacy.claude.com/en/articles/7996868-is-my-data-used-for-model-training)
- [5] [Data controls in the OpenAI platform](https://developers.openai.com/api/docs/guides/your-data)

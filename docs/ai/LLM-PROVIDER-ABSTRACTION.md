# LLM-PROVIDER-ABSTRACTION.md — Missão 023 (ISA NLU Foundation)

> Enunciado secão 1 (PROVIDER ABSTRACTION): "avaliar a arquitetura
> necessária para suportar múltiplos providers/modelos... não escolher
> vendor por preferência... se a escolha real depender de
> credenciais/infraestrutura externa, registrar como PENDENTE."

## 1. Interface (a ÚNICA coisa da qual o resto do sistema depende)

```
LLM Provider → NLU Adapter → ISA
```

Um "provider" é um objeto plano — nunca um SDK importado diretamente por
`isaNluAdapter.js` ou qualquer código a jusante:

```js
{
 id: string, // único no registro
 nome?: string,
 interpretar: async ({ mensagem, contexto }) => outputBruto,
 metadata?: {
 custo, latenciaEsperadaMs, privacidade,
 structuredOutputNativo, disponibilidade,
 },
}
```

`interpretar` devolve o output **BRUTO** — nunca confiável, sempre passado
por `isaNluValidator.js::validarStructuredRequest` antes de qualquer outro
código o tocar (ver `NLU-VALIDATION.md`). Trocar de provider real
(Anthropic ↔ OpenAI ↔ um modelo local) é, por desenho, uma troca de QUAL
objeto está registrado/ativo — zero alteração em `isaNluAdapter.js`,
`isaCore.js`, ou qualquer módulo de decisão.

`isaNluProviderRegistry.js` implementa o catálogo — mesmo padrão já em
produção em `agentRegistry.js`/`toolRegistry.js`/`isaWorkflowRegistry.js`
(Missões 007/009/021): `Map` em memória, `registrarProvider` fail-closed
(id duplicado lança), `definirProviderAtivo(id)` explícito (nunca ativa
"o que existir" silenciosamente — id desconhecido lança), `null` é uma
desativação explícita válida, `_resetParaTeste()`.

## 2. Catálogo vazio é um estado SEGURO e ESPERADO

Nenhum provider real é registrado por esta missão. `obterProviderAtivo()`
devolve `null` sem lançar — `isaNluAdapter.js` trata isso como
`ESTADOS_NLU.INDISPONIVEL`, disparando o fallback determinístico
(enunciado secão 6, ver `NLU-FALLBACK.md`). Isto NÃO é um placeholder
malfeito: é a resposta correta e testada para "nenhum provider
configurado ainda" — o sistema continua 100% funcional via os
classificadores lexicais já existentes desde a Missão 020.

## 3. Framework de comparação (sem escolher vendor)

A escolha real de QUAL provider registrar é **PENDENTE** — depende de
credenciais e infraestrutura externa que não existem neste repositório
(confirmado: nenhuma dependência de SDK de LLM em `package.json`, raiz ou
`apps/agent-runtime`). As dimensões abaixo são o critério objetivo a
aplicar quando essa decisão for tomada por uma missão futura — nenhuma
delas favorece um vendor específico:

| Dimensão | Pergunta a responder na hora da escolha |
|---|---|
| Qualidade | O provider extrai `intent`/`entities`/`operations` corretamente para o português do domínio Home Care, incluindo termos como "escala", "cobertura", "plantão"? |
| Custo | Custo por chamada/token é sustentável no volume esperado de mensagens da ISA? |
| Latência | O tempo de resposta é compatível com um `timeoutMs` aceitável para o canal (ex.: WhatsApp/chat interativo vs. processamento assíncrono)? |
| Privacidade | Dado de paciente/contrato trafega para fora do perímetro de infraestrutura da Doce Cuidado? Existe acordo de processamento de dados (LGPD)? |
| Contexto | A janela de contexto suporta o `construirPrompt(...)` completo (institucional + Salutis + ISA + tools + dados recuperados) sem truncar? |
| Structured output nativo | O provider suporta saída JSON estruturada nativamente (reduz falhas de parsing/`ESTADOS_NLU.INVALIDO`)? |
| Disponibilidade | SLA de uptime é compatível com a criticidade da ISA (fallback determinístico cobre indisponibilidade, mas não deveria ser o caminho comum)? |
| Integração | Custo de integração (SDK, autenticação, formato de request) é baixo o suficiente para não acoplar `isaNluAdapter.js` a detalhes do vendor? |
| Governança | O vendor permite auditoria/observabilidade suficiente para os requisitos de compliance da Doce Cuidado (LGPD, retenção de log)? |

Cada dimensão é registrada em `descriptor.metadata` quando um provider
real for registrado — nenhuma delas é lida por nenhum código de decisão
(a comparação é para um humano decidir, nunca para uma heurística
automática escolher provider em runtime, o que seria uma forma de
autorização opaca vedada pelo enunciado secão 7).

## 4. Classificação (enunciado — CONFIRMADO/INFERIDO/PENDENTE)

- **CONFIRMADO**: a interface `{id, interpretar, metadata}` é suficiente
 para o `isaNluAdapter.js` desta missão — verificado pelos testes de
 `isaNluAdapter.test.js`/`isaCoreNlu.e2e.test.js` usando um provider
 fake (`test/nluHelpers.js`) que implementa exatamente essa interface.
- **PENDENTE**: qual provider real registrar, quando, e com quais
 credenciais — depende de decisão de negócio/infraestrutura fora do
 escopo desta missão (nenhuma capability foi inventada além do que o
 enunciado pediu).

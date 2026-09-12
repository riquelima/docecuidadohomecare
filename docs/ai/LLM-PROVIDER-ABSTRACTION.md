# LLM Provider Abstraction

> A arquitetura que permite à fundação NLU da ISA suportar múltiplos
> providers/modelos sem acoplar nenhum código de decisão a um vendor.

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
produção em `agentRegistry.js`/`toolRegistry.js`/`isaWorkflowRegistry.js`:
`Map` em memória, `registrarProvider` fail-closed
(id duplicado lança), `definirProviderAtivo(id)` explícito (nunca ativa
"o que existir" silenciosamente — id desconhecido lança), `null` é uma
desativação explícita válida, `_resetParaTeste()`.

## 2. Catálogo vazio é um estado SEGURO e ESPERADO

Com o catálogo vazio, `obterProviderAtivo()` devolve `null` sem lançar —
`isaNluAdapter.js` trata isso como `ESTADOS_NLU.INDISPONIVEL`, disparando
o fallback determinístico (ver `NLU-FALLBACK.md`). Isto NÃO é um
placeholder malfeito: é a resposta correta para "nenhum provider
configurado ainda" — o sistema continua 100% funcional via os
classificadores lexicais.

## 3. Framework de comparação (sem escolher vendor)

A escolha de QUAL provider registrar depende de credenciais e
infraestrutura externas ao repositório — nenhuma dependência de SDK de LLM
existe em `package.json`, nem na raiz nem em `apps/agent-runtime`; a
integração real usa HTTP cru. As dimensões abaixo são o critério objetivo
a aplicar quando essa escolha for feita ou revista — nenhuma delas
favorece um vendor específico. A escolha em vigor está registrada em
`LLM-PROVIDER-DECISION.md`.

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
autorização opaca).

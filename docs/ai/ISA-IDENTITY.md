# ISA-IDENTITY.md — Identity Resolution (Missão 011)

> **NOVO.** Código: `apps/agent-runtime/src/isa/isaIdentity.js`. Testes:
> (6 testes). Implementa o enunciado seção 3.

## 1. Princípio central

**Nunca inferir identidade sem evidência.** Este módulo só classifica o que o envelope de ingress
já trouxe — nunca consulta banco, nunca tenta casar um `sender` bruto com um cadastro real de
Cliente/Cuidadora/Paciente. Essa correlação, quando existir, é responsabilidade de um agente de
domínio (sob Policy/Permission Layer), nunca da ISA.

## 2. Classificação (CONFIRMADO / PENDENTE)

| Situação | status | anonimo | Observação |
|---|---|---|---|
| `identity` presente com `{tipo, id}` | CONFIRMADO | false | `tipoReconhecido` indica se `tipo` está em `TIPOS_ENTIDADE_CONHECIDOS` |
| `identity` presente mas incompleta (sem `id`) | PENDENTE | false | Tratada como ausência de evidência suficiente |
| Só `sender` (endereço bruto de canal) | PENDENTE | false | `tipo: 'DESCONHECIDO'`, `senderBruto` preservado para auditoria |
| Nem `sender` nem `identity` | PENDENTE | true | Evento de sistema ou canal sem remetente identificável |

`TIPOS_ENTIDADE_CONHECIDOS`: `cliente`, `cuidadora`, `paciente`, `profissional`, `colaborador`,
`sistema`.

## 3. `nivelAutorizacaoSugerido` — o que é e o que NÃO é

Campo **descritivo**, para observabilidade/roteamento — nunca uma concessão de acesso. Mesmo um
`tipo` não reconhecido no catálogo nunca eleva o nível sugerido (permanece `MINIMO`). A decisão
real de acesso continua **exclusivamente** do Policy/Permission Layer (`agent-os-core`), aplicada
no momento em que um agente de domínio de fato tenta ler/escrever algo — este módulo nunca
concede, nunca nega, apenas descreve.

## 4. Nunca lança

`resolverIdentidade` sempre retorna um objeto — identidade desconhecida (PENDENTE) é um
resultado válido do pipeline, nunca um erro. Isso permite que uma solicitação anônima continue
até ROUTING/AGENT INVOCATION, onde o Policy/Permission Layer real decide se algo pode ser feito
com aquela identidade (tipicamente: nada além de LOW/leitura, e mesmo assim negado se o agente de
domínio exigir identidade confirmada).

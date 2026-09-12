# IWA-IDENTITY.md — Identidade Segura wa_id → Entidade Salutis (Missão 014)

> Enunciado, seção 1 (IDENTITY) + seção 2 (AUTORIZAÇÃO). Módulos:
> `apps/agent-runtime/src/isa/channel/whatsapp/iwaIdentity.js`,
> `iwaAuthorization.js`. Ver também `IWA-SECURITY.md` §7 (Missão 013, agora
> substituído por este documento como fonte de verdade de identidade).

## 1. Por que isto ficou PENDENTE até agora

`isa/isaIdentity.js` (Missão 011) sempre foi explícito: casar um `sender`
bruto (endereço de canal) com um cadastro real "é o tipo de ação que só um
agente de domínio, sob Policy Layer, deveria fazer" — ficou PENDENTE até
esta missão. `IWA-SECURITY.md` §7 (Missão 013) registrou a mesma lacuna
como PD-30. Esta missão implementa essa resolução, mas como uma camada
**anterior** à ISA (no próprio IWA), nunca alterando `isaIdentity.js` —
quando a resolução é bem-sucedida, o resultado é entregue no MESMO formato
que aquele módulo já aceitava desde a Missão 011 (`{tipo, id,
organizacaoId}` → status `CONFIRMADO`).

## 2. Os 5 estados (enunciado, seção 1)

| Estado | Critério | Alcança a ISA? |
|---|---|---|
| **CONHECIDO** | Exatamente um cadastro (`clientes`/`cuidadoras`/`pacientes`) casa o telefone, com `status: 'ativo'` | Sim — com `identity` preenchida |
| **DESCONHECIDO** | Nenhum cadastro encontrado, ou nenhuma busca configurada (`buscarPorTelefone` ausente) | Sim — sem `identity` (mesmo comportamento já testado desde a Missão 011/012/013) |
| **AMBÍGUO** | Mais de uma entidade DISTINTA (`tipo:id`) casa o mesmo telefone | **Não** — negado por `iwaAuthorization.js` |
| **DESABILITADO** | Exatamente um cadastro casa, mas `status !== 'ativo'` | **Não** — negado |
| **NÃO AUTORIZADO** | Número presente numa lista de bloqueio explícita (`config.identity.listaBloqueada`), verificado ANTES de qualquer busca | **Não** — negado, busca nunca é executada |

**Nunca inferido por conteúdo de mensagem** (enunciado, seção 1): a única
entrada de `resolverIdentidadeWhatsapp` é o `wa_id` (telefone) — o texto da
mensagem nunca é lido nesta etapa.

## 3. Vínculo seguro (fonte de dados, CONFIRMADO por leitura do repositório)

`clientes.whatsapp`/`clientes.telefone` (`pb_migrations/
1782700000_040_created_clientes.js`), `cuidadoras.telefone` e
`pacientes.telefone` (`pb_migrations/
1781330018_011_add_contato_cuidadoras_pacientes.js`) são campos reais,
já existentes — não inventados para esta missão. Todas as três collections
também têm um campo `status` (`select`, valores `ativo`/`inativo` —
`clientes` também aceita `prospecto`), o que torna "DESABILITADO" um
estado real e verificável, não hipotético.

`buscarIdentidadePorTelefonePocketBase(pb)` (`iwaIdentity.js`) é a
implementação REAL de referência — consulta as 3 collections em paralelo,
**read-only**, pedindo apenas `id,status` (least privilege — nunca outros
campos, nunca dado sensível de paciente/financeiro por esta via). **Não é
chamada automaticamente por nenhum bootstrap** — nenhuma conta técnica de
IWA foi provisionada nesta missão (ver `WHATSAPP-PRODUCTION-READINESS.md`
§2, PENDENTE — decisão operacional de banco de dados, fora do escopo
técnico). Até essa conta existir, `resolverIdentidadeWhatsapp` sem
`buscarPorTelefone` configurada sempre resolve DESCONHECIDO — nunca
inventa um match.

## 4. Reconhecer o número NUNCA concede acesso (enunciado, seção 1)

`identityParaEnvelope` só é preenchido quando o status é CONHECIDO — e
mesmo assim, o que entra no envelope é `{tipo, id, organizacaoId}`, os
mesmos três campos que `isaIdentity.resolverIdentidade` (Missão 011) já
aceitava. A autorização de LER ou ESCREVER qualquer dado continua
exclusivamente decidida pelo Policy Layer/Permission Model dentro de
`isaCore.processarSolicitacao`, no momento em que um agente de domínio de
fato tenta uma ação — nunca por este módulo. Ver `iwaAuthorization.js` (e
§5 abaixo) para o gate que decide se a mensagem sequer PROSSEGUE, que é um
conceito diferente de "que dado pode ser acessado".

## 5. AUTORIZAÇÃO — dois gates independentes (enunciado, seção 2)

```
IDENTITY (iwaIdentity.js) → AUTHORIZATION (iwaAuthorization.js) → ISA
 │
 Policy Layer/Permission Model
 (agent-os-core, INALTERADO) —
 roda DENTRO da ISA quando um
 agente de domínio tenta agir
```

`autorizarAcessoIwa(identidadeResolvida)` é o gate de CANAL: decide se a
mensagem sequer alcança a ISA, a partir SOMENTE do status de identidade —
nunca do conteúdo da mensagem, nunca do papel/domínio/ação específicos
(isso é responsabilidade do segundo gate, inalterado). **Negar por
default**: CONHECIDO e DESCONHECIDO passam (mesmo comportamento já
testado desde a Missão 011); AMBÍGUO, DESABILITADO e NÃO AUTORIZADO são
sempre negados, auditados (`AUTORIZACAO_NEGADA`), e o usuário recebe uma
mensagem genérica (`mensagemDeNegacaoIwa()`) que nunca revela o motivo
interno.

### Por que DESCONHECIDO ainda é permitido

Bloquear todo remetente sem identidade resolvida quebraria o caso de
primeiro contato (ex.: um lead perguntando algo público) sem nenhum ganho
real de segurança — a autorização de dado sensível nunca dependeu de
identidade estar "resolvida", e sim do Policy Layer, que roda de qualquer
forma dentro da ISA. Esta é uma decisão explícita, registrada como D-070
(`DECISIONS.md`).

## 6. Estado de implementação

Implementado e testado — 21 testes unitários (`iwaIdentity.test.js`,
`iwaAuthorization.test.js`) cobrindo os 5 estados, blocklist, falha de
busca (nunca vira "conhecido"), normalização de telefone, e a
implementação real de referência contra PocketBase (com cliente fake
injetado). Integração completa testada em `whatsappChannelAdapter.test.js`
(8 novos casos) e `whatsapp.e2e.test.js` (2 novos casos).

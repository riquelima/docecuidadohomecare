# Especificação de Design do ICONT

> **DOCUMENTO AUTORITATIVO PARA ICONT.** Define o termo "ICONT", que
> aparecia na documentação sem definição formal. O ICONT é
> **DESIGN / SPECIFICATION ONLY**: não existe código funcional dele.
> Segue o mesmo formato de `IRMA-SPECIFICATION.md`.

## 0. Classificação da fonte

- **CONFIRMADO** (decisão do responsável do projeto): o nome expandido "Intelligence
 Contábil, Tributária & Fiscal"; a posição `IRMA └── ICONT`; o status `DESIGN / SPECIFICATION
 ONLY`; a separação obrigatória IFIN = Financeiro × ICONT = Contábil/Tributário/Fiscal.
- **INFERIDO** (raciocínio arquitetural deste documento, a partir do que já existe em código/docs):
 onde ICONT se encaixa na taxonomia de 9 categorias (`AGENT-TAXONOMY.md`), sua relação operacional
 com IFIN/IJUR, seu lifecycle inicial e seus princípios de segurança — tratados como proposta de
 design, não como fato já decidido pelo responsável do projeto.
- **PENDENTE**: confirmação final do responsável do projeto de que a classificação taxonômica
 proposta aqui (§1, §7) é a pretendida — nenhuma suposição vira "fato" sem essa aprovação.

## 1. Identidade

**agentId proposto**: `ICONT` (não registrado em `agent-os-core` — ver §9).
**Nome expandido**: Intelligence Contábil, Tributária & Fiscal (CONFIRMADO).
**Tipo (INFERIDO)**: **frente corporativa/meta-nível**, análoga a `IJUR` (`IRMA-SPECIFICATION.md`
§7) — não um `AGENT` de domínio operacional como ICRM/IPAD/ICON/IESC/IOPS/IFIN
(`AGENT-TAXONOMY.md` §2.2/§4). Justificativa: contabilidade/tributos/obrigações fiscais são
funções de **compliance societário recorrente** (fechamento contábil, apuração de impostos,
obrigações acessórias perante o fisco), não uma decisão operacional amarrada a um caso concreto de
paciente/escala/contrato — o mesmo critério que já separa IJUR (jurídico/compliance) do resto da
árvore operacional de ISA. **Parent**: `IRMA` (CONFIRMADO, `IRMA └── ICONT`) — nunca
`ISA`, ao contrário de IFIN.

## 2. Propósito

Ser a competência de contabilidade, tributos e obrigações fiscais do Salutis: escrituração contábil,
apuração e recolhimento de tributos (federal/estadual/municipal, conforme regime tributário da
empresa), obrigações acessórias (SPED, declarações), fechamento contábil periódico e conformidade
fiscal — sempre como **função de retaguarda societária**, nunca como parte do fluxo operacional de
atendimento a paciente/cuidadora que ISA orquestra hoje.

## 3. Escopo

- Escrituração contábil e fechamento de balanço/DRE.
- Apuração de tributos incidentes sobre a operação (ISS, PIS/COFINS, IRPJ/CSLL, conforme regime).
- Obrigações acessórias fiscais (SPED Fiscal/Contribuições, DCTF, e correlatas).
- Conciliação entre o resultado financeiro operacional (IFIN, quando implementado) e o resultado
 contábil/fiscal reportado às autoridades.
- Suporte a auditoria contábil/fiscal externa (parecer de contador/auditor).

## 4. Limites (o que ICONT nunca faz, mesmo se implementado no futuro)

- Não emite nem aprova pagamento operacional — isso é exclusivo de IFIN (`AGENT-REGISTRY.md`
 §IFIN), quando implementado.
- Não decide preço comercial nem participa do `pricingEngine` (mesmo limite já registrado para
 IFIN, `AGENT-REGISTRY.md` §IFIN "limites").
- Não altera regra de identificação de plantão (Cuidadora+Data+Turno) nem qualquer regra de negócio
 operacional do ERP — sua unidade de trabalho é o resultado consolidado, nunca o evento operacional
 individual.
- Não tem autonomia de execução alguma — permanece `E1`/`SPECIFICATION ONLY`
 (`AGENT-LIFECYCLE.md` §2, "todo agente nasce em LOW"; ICONT ainda nem chegou a ter autonomia
 declarada, pois não há implementação).
- Não existe como agente executável.

## 5. Relação com IFIN (separação obrigatória)

| | **IFIN** (SPECIFICATION ONLY, `AGENT-REGISTRY.md` §IFIN) | **ICONT** (DESIGN) |
|---|---|---|
| Nome expandido | Intelligence Financeiro | Intelligence Contábil, Tributária & Fiscal |
| Parent | ISA | IRMA |
| Natureza | Domínio operacional (AGENT) | Frente corporativa/compliance (análoga a IJUR) |
| Unidade de trabalho | Competência, Faturamento, Pagamento, Fluxo de Caixa — atrelado a plantões/
 contratos reais | Escrituração contábil, tributos, obrigações fiscais — atrelado ao fechamento
 periódico da empresa como um todo |
| Vínculo com plantão | Direto — regra de negócio central do sistema (nunca duplicar cobrança/
 pagamento por plantão) | Indireto — recebe o resultado consolidado de IFIN como insumo, nunca
 recalcula plantão |
| Autonomia máxima projetada | CRITICAL (emitir pagamento) exige dupla aprovação | Nenhuma
 autonomia de execução prevista nesta especificação — natureza é de compliance/relatório, não de
 ação transacional |

**Fluxo de dados (proposto, nunca implementado)**: IFIN → (resultado financeiro operacional,
consolidado por competência) → ICONT (reconciliação contábil/fiscal). ICONT nunca escreve de volta
em nenhuma collection de IFIN nem em nenhuma collection operacional do ERP — é consumidor apenas.

## 6. Responsabilidades (se implementado — nenhuma delas existe em código hoje)

- Consolidar o resultado financeiro operacional de IFIN em demonstrativos contábeis.
- Apurar tributos incidentes sobre o período, a partir de dados de faturamento já fechados por IFIN.
- Gerar/validar obrigações acessórias fiscais.
- Sinalizar divergência entre resultado operacional e resultado contábil/fiscal (mesmo padrão de
 responsabilidade LOW de IFIN — "sinalizar" nunca é "corrigir sozinho").
- Nunca decide sozinho um lançamento contábil de valor relevante sem revisão humana (contador
 responsável) — mesma disciplina de aprovação humana já aplicada a IFIN para HIGH/CRITICAL.

## 7. Governança

ICONT, como frente corporativa filha de IRMA, segue a mesma regra já registrada para IEN/IOP/IQA/
IMG/IRH/IJUR/IDAT/ISEC/IADM (`IRMA-SPECIFICATION.md` §7): reporta diretamente a IRMA, nunca a ISA;
não é necessariamente um `AGENT` executável no sentido de `AGENT-TAXONOMY.md` §2.2 até que exista
Service/feature de negócio subjacente real (regra E0→E1 de `AGENT-LIFECYCLE.md`) — hoje ICONT está
em **E1 nem sequer alcançado plenamente**: existem apenas o nome e a posição na árvore (equivalente a
um E0 avançado / E1 inicial, já que este documento traz a especificação de escopo, mas não a
especificação técnica completa de tools/ações por nível de autonomia que E1 exige em
`AGENT-LIFECYCLE.md` §2). Qualquer avanço de lifecycle exige decisão explícita de IRMA registrada
formalmente, nunca inferência automática.

## 8. Lifecycle futuro (projeção, não uma decisão já tomada)

1. **E1 completo** — especificação técnica detalhada (tools previstas, ações por autonomia,
 integração formal com o resultado de IFIN), com aprovação explícita do responsável do projeto
 antes de iniciar.
2. **E2 (shadow)** — se e quando o Service de negócio subjacente (motor de escrituração/apuração
 fiscal real) existir em código, ICONT poderia nascer em modo shadow, autonomia LOW, zero side
 effect — mesma disciplina já aplicada a todo agente novo (`AGENT-LIFECYCLE.md`).
3. Nenhuma etapa é pulada; nenhuma autonomia acima de LOW é sequer cogitada nesta especificação.

## 9. Autonomia inicial

**Nenhuma** — ICONT não está registrado em `agent-os-core`: não há nenhuma chamada a
`registrarAgente()` para ele, e esta especificação é 100% documental. Se/quando implementado,
nasceria obrigatoriamente em `autonomiaAtual = autonomiaMaxima = LOW`, mesma regra sem exceção
aplicada a todos os 7 agentes implementados (`AGENT-GOVERNANCE.md`).

## 10. Princípios de segurança

- Nenhuma tool de escrita em qualquer collection operacional (paciente, escala, contrato, plantão)
 — ICONT, por natureza, só teria motivo para ler/consolidar dados financeiros já fechados por IFIN.
- Qualquer futura tool de escrita (lançamento contábil, apuração fiscal) seguiria a mesma cadeia de
 defesa em profundidade já em produção para os 7 agentes implementados: AGENT IDENTITY + NETWORK
 IDENTITY + DOMAIN AUTHORIZATION + POLICY + PERMISSION + TOOL (`AGENT-GOVERNANCE.md` §15).
- Dado fiscal/contábil é dado sensível por natureza (implicações tributárias/legais) — qualquer
 implementação futura deve tratar auditoria como não-opcional desde o E2 (shadow), nunca como
 melhoria posterior — mesmo padrão já aplicado a `isaAudit.js`/`channelAudit.js`.
- Nenhuma automação de recolhimento/pagamento de tributo é cogitada nesta especificação — isso seria
 no mínimo CRITICAL (mesmo nível de "emitir pagamento" de IFIN) e exigiria dupla aprovação humana
 explícita, nunca retry automático.

## 11. Desambiguação do termo

Um termo citado sem definição é, em si, um risco de governança: decisões futuras podem lhe atribuir
significados diferentes. "ICONT" tem exatamente um significado documentado — Intelligence Contábil,
Tributária & Fiscal, filha de IRMA, DESIGN/SPECIFICATION ONLY. Nunca deve ser confundida com ICON
(Intelligence Contratos, agente de domínio filho de ISA, implementado — `AGENT-REGISTRY.md` §ICON)
nem com IFIN (Intelligence Financeiro, filho de ISA, SPECIFICATION ONLY).

## 12. O que este documento não cria

Esta especificação não cria: agente novo executável, código funcional de ICONT, integração com
IFIN em código, autonomia de qualquer nível, persistência ou observabilidade agregada. Ela também
não altera `AGENT-TAXONOMY.md`, `GOVERNANCE-FREEZE.md` ou `agent-os-core`.

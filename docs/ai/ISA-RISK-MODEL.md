# ISA-RISK-MODEL.md — Missão 037C

> **CONSOLIDAÇÃO.** Os 4 níveis de risco/autonomia (LOW/MEDIUM/HIGH/CRITICAL) já estão congelados
> em `GOVERNANCE-FREEZE.md` §2 — este documento não os recria. O que faltava, e este documento
> entrega (enunciado seção 7: "criar critérios OBJETIVOS de classificação... não assumir os níveis
> definitivos sem evidência de negócio"), é: (1) o teste objetivo já existente tornado explícito;
> (2) a tabela ilustrativa do enunciado classificada por esse teste, com cada linha marcada
> CONFIRMADO (já existe em `AUTONOMY-GOVERNANCE.md`) ou INFERIDO (novo, sem evidência de negócio
> ainda validada pelo PO).

## 1. O teste objetivo (já existente, apenas nunca extraído como algoritmo)

`AUTONOMY-GOVERNANCE.md` §1 já contém, na coluna "Critério de enquadramento", um teste objetivo —
este documento apenas o formaliza como uma sequência de perguntas, na ordem em que devem ser feitas
(a primeira resposta "sim" decide o nível, sem precisar avaliar as demais):

```
1. A ação é irreversível, ou tem impacto financeiro relevante, ou é escrita em lote,
 ou toca segurança/RBAC/credenciais?
 SIM → CRITICAL

2. A ação tem impacto financeiro direto (mesmo pequeno), ou impacto em dado clínico/
 pessoal do paciente, ou altera o ciclo de vida formal de uma entidade
 (ex.: encerrar atendimento, mudar estado de contrato)?
 SIM → HIGH

3. A ação escreve em collection operacional não-financeira, mas dentro de uma policy
 com limiar numérico/qualitativo explícito, e gera auditoria completa?
 SIM → MEDIUM

4. Nenhuma das anteriores (reversível, sem impacto financeiro/clínico, sem escrita
 em collection crítica — leitura, sugestão, notificação interna, registro de auditoria)?
 SIM → LOW
```

Este teste é o MESMO já aplicado em `AUTONOMY-GOVERNANCE.md` §3 — nenhuma linha daquela tabela é
reclassificada aqui; o teste é extraído para poder ser aplicado a capabilities NOVAS de forma
repetível, sem reinventar o critério a cada missão.

## 2. Tabela do enunciado (seção 7), classificada pelo teste — CONFIRMADO vs. INFERIDO

| Capability (ilustrativa) | Nível (teste §1 aplicado) | Confirmação |
|---|---|---|
| Consultar lead | LOW | **CONFIRMADO** — já implementada, já LOW, já em produção-piloto |
| Criar estudo comercial | LOW/MEDIUM | INFERIDO — sem tool real hoje; depende de política de limiar a definir pelo PO |
| Alterar escala | MEDIUM | INFERIDO — sem tool de escrita real hoje; `AUTONOMY-GOVERNANCE.md` já cobre um caso próximo ("sugerir ajuste de grade", LOW, por ser simulação sem gravação) |
| Substituir cuidadora | MEDIUM/HIGH | **CONFIRMADO parcialmente** — `AUTONOMY-GOVERNANCE.md` §3 já classifica "confirmar substituição de cobertura com score ≥ limiar" como MEDIUM; "cancelar/encerrar atendimento" como HIGH (altera ciclo de vida formal) |
| Gerar contrato | MEDIUM | INFERIDO — sem tool de escrita real; análogo a "gerar documento" (LOW/MEDIUM) de `AUTONOMY-GOVERNANCE.md` §3 |
| Assinar contrato | HIGH | INFERIDO por analogia direta — `AUTONOMY-GOVERNANCE.md` §3 já classifica "assinar/enviar documento com efeito contratual" como HIGH ("efeito legal") |
| Dar baixa financeira | **CRITICAL** | **CONFIRMADO** — `AUTONOMY-GOVERNANCE.md` §3 já classifica "emitir/registrar pagamento" como CRITICAL ("impacto financeiro direto e potencialmente irreversível") |
| Estornar pagamento | **CRITICAL** | INFERIDO por analogia direta ao item acima (mesma classe: irreversível + financeiro) |
| Alteração fiscal crítica | HIGH/CRITICAL | INFERIDO — nenhuma tool ICONT existe; sem evidência de negócio própria ainda |
| Ação jurídica crítica | **CRITICAL** | INFERIDO — nenhuma tool IJUR existe; sem evidência de negócio própria ainda |

**Nenhuma linha marcada INFERIDO deve ser tratada como aprovada para implementação** — são
estimativas de arquiteto ancoradas no teste objetivo do §1, não uma decisão de negócio validada pelo
PO (mesma cautela já expressa em `AUTONOMY-GOVERNANCE.md`, nunca revisada aqui).

## 3. Risco a nível de CAPABILITY vs. risco a nível de EXECUÇÃO

Achado relevante para o modelo (não presente em `AUTONOMY-GOVERNANCE.md` explicitamente): o mesmo
`riskLevel` declarado numa capability pode, na prática, ter uma consequência de execução diferente
conforme o RESULTADO da consulta prévia — ex.: "consultar contrato" é LOW, mas se o valor retornado
alimentar uma decisão de "dar baixa financeira" (CRITICAL) num workflow futuro, o risco do PASSO
isolado nunca deve ser confundido com o risco da CADEIA. Este é exatamente o motivo pelo qual
`isaWorkflowCapability.js` declara `risk`/`autonomy` no nível do WORKFLOW inteiro, nunca inferido
automaticamente pela soma dos risks de cada step — decisão já correta no código existente,
formalizada aqui como princípio: **o risco de um workflow nunca é menor que o maior risco dos seus
steps, e deve ser declarado explicitamente, nunca calculado por herança automática.**

## Ver também

`GOVERNANCE-FREEZE.md` (fonte congelada dos 4 níveis), `AUTONOMY-GOVERNANCE.md` (tabela original,
não reescrita), `ISA-AUTONOMY-MODEL.md`, `ISA-ENTERPRISE-CAPABILITY-MODEL.md`.

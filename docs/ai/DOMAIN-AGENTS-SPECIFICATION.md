# DOMAIN-AGENTS-SPECIFICATION.md — Especificação dos 7 Agentes de Domínio (Missão 005)

> **DESIGN/ESPECIFICAÇÃO** para ICRM, IPAD, ICON, IDOC, IESC, IFIN (nenhuma operação completa
> implementada — restrição explícita do enunciado). **IOPS é exceção**: já implementado desde a
> Missão 004 e apenas preservado/adaptado nesta missão — ver §7. Cada seção aqui é o detalhe técnico
> completo; o resumo de herança de cada agente vive em `context/AGENTS/<AGENTE>.md`.

## Convenção comum a todos os 7

Herdam de [ISA](context/AGENTS/ISA.md): nunca chamam Engine diretamente; nunca decidem ação fora do
próprio domínio; nascem sempre em `autonomiaAtual = LOW`; toda ação MEDIUM+ exige os 4
pré-requisitos de `AGENT-GOVERNANCE.md` §3 resolvidos. Boundaries cross-domínio completas em
`AGENT-TOPOLOGY.md` §5; tabela de tools por agente em `AGENT-TOPOLOGY.md` §6.

## 1. ICRM — Intelligence CRM

**Domínio**: Leads → Cliente → Estudo Comercial → Simulação → Proposta.
**Tools de escrita**: `leadService`, `estudoComercialService`, `pricingService`, `proposalsService`.
**Leitura cross-domínio**: `pacientesService` (quando o EC referencia paciente existente).
**Dependência de entrada**: recebe intenção triada de [IWA](context/AGENTS/IWA.md) quando o canal é
WhatsApp — IWA não é subordinado a ICRM (correção desta missão, ver
[`context/AGENTS/IWA.md`](context/AGENTS/IWA.md)).
**Ações mapeadas** (`AUTONOMY-GOVERNANCE.md` §3): registrar interação comercial = LOW; qualificar
Lead para Estudo Comercial = MEDIUM.

## 2. IPAD — Intelligence Paciente/Assistencial

**Domínio**: Pacientes, Plano Assistencial, Eventos Assistenciais.
**Tools de escrita**: `pacientesService`, `eventosAssistenciaisService`.
**Leitura cross-domínio**: `contratosService` (vigência do Plano Assistencial).
**Restrição especial**: dado de paciente é dado pessoal sensível de saúde — qualquer leitura
cross-domínio por outro agente (ex.: IOPS) é estritamente somente-leitura, nunca exposta a canal
externo sem avaliação jurídica/DPO (PENDENTE).

## 3. ICON — Intelligence Contratual

**Domínio**: Contratos, Aditivos, Reajustes.
**Tools de escrita**: `contratosService`. Serviço de reajuste — nome não confirmado por leitura
direta (**PENDENTE**, herdado de `AGENT-TOPOLOGY.md` §2).
**Leitura cross-domínio**: `pricingService`/projeção comercial (nunca escrita).
**Papel central**: fonte de verdade de vigência/config de faturamento para IPAD, IFIN, IDOC.

## 4. IDOC — Intelligence Documental

**Domínio**: Document Platform (SDP + legado) — geração/gestão documental.
**Tools de escrita**: `documentEngineService`.
**Leitura cross-domínio**: qualquer domínio que gere documento (Contratos, Pacientes, Financeiro).
**Ações mapeadas**: gerar documento a partir de evento confirmado = LOW/MEDIUM; envio automático ao
cliente = MEDIUM; assinar/enviar documento com efeito contratual = HIGH (efeito legal).

## 5. IESC — Intelligence Escalas

**Domínio**: Escalas — geração/catálogo de grade (planejamento, proativo). Domínio irmão de
Cobertura/IOPS — separados por desenho para isolar risco (`AGENT-TOPOLOGY.md` §2).
**Tools de escrita**: `escalaEngineService`.
**Leitura cross-domínio**: `pacientesService`/`contratosService` (Plano Assistencial).
**Ações mapeadas**: sugerir ajuste de grade a partir de simulação = LOW (simulação já é "sem gravar
no banco" por desenho do próprio Engine).

## 6. IFIN — Intelligence Financeiro

**Domínio**: Competências, Faturamento, Pagamento, Fluxo de Caixa.
**Tools de escrita**: `financeiroService`, família `competenciaService`.
**Leitura cross-domínio**: `contratosService` (config de faturamento).
**Papel central**: único agente autorizado a criar/alterar Pagamento — nenhum outro agente decide
valor financeiro.
**Ações mapeadas**: sinalizar divergência de cache financeiro = LOW; propor fechamento de
competência = HIGH; emitir/registrar pagamento = CRITICAL.

## 7. IOPS — Intelligence Operações/Cobertura (implementado, preservado)

**Único agente com implementação real.** Especificação completa e histórico de implementação em
[`context/AGENTS/IOPS.md`](context/AGENTS/IOPS.md) e `IOPS-IMPLEMENTATION.md`. Resumo do que mudou
nesta missão: adaptado à fundação multiagente (`agent-os-core`) via wiring de borda
(`iopsFoundation.js`), sem alterar o núcleo já testado (`iopsAgent.js`). Autonomia mantida em LOW.
Nenhuma nova ação, nenhum novo Service, nenhuma nova collection adicionada ao piloto nesta missão —
constraint explícito do enunciado ("apenas adaptar, não aumentar autonomia").

## Ordem de implementação recomendada (não decidida por esta missão, apenas registrada como
observação técnica para `IMPLEMENTATION-ROADMAP.md`)

Ver `AGENT-OPPORTUNITIES.md` P0-P3 para priorização por oportunidade de automação — esta
especificação não presume ordem; apenas descreve o que cada agente seria quando implementado.

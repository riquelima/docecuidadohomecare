# Motor de Escalas Configurável — Arquitetura

> **Documentos relacionados (assunto próprio, não fundidos aqui — ver `anexos/`):**
> - [anexos/COVERAGE_ENGINE.md](anexos/COVERAGE_ENGINE.md) — arquitetura do Coverage Engine (cálculo de cobertura/conflitos).
> - [anexos/ESCALA_VALIDATOR.md](anexos/ESCALA_VALIDATOR.md) — arquitetura do EscalaValidator (camada de validação).
> - [anexos/ARQUITETURA_GERACAO_ESCALA_A_PARTIR_DO_PLANO.md](anexos/ARQUITETURA_GERACAO_ESCALA_A_PARTIR_DO_PLANO.md) — arquitetura de geração de escala a partir do Plano Assistencial (PA-3). apesar do rótulo "proposta, não implementada" no documento original, o código confirma que PA-3 já está implementado** — `escalaEngine/generator.js::gerarPayloadsAtendimentoPorPlano`, `useGerarEscala.js::gerarEscalaPorPlano`, workflow `GERACAO_ESCALA_PLANO`, usado em `GerarEscalaModal.jsx` (ver `docs/operacao/ARCHITECTURE.md` §1 para o detalhamento completo).

**Sprint M1 — 26/06/2026**
**Status:** Implementado e operacional

---

## 1. Visão Geral

O Motor de Escalas Configurável transforma as regras de escala do Doce Cuidado de mapeamentos hardcoded (constantes JS) em uma engine parametrizável, cujas configurações vivem no banco de dados e podem ser editadas pela coordenação sem deploy.

**Antes do M1:** Toda regra de escala estava em constantes JS espalhadas em 3 arquivos (`escalaShared.js`, `modalidadeAtendimento.js`, `useGerarEscala.js`), com duplicações e sem possibilidade de customização via UI.

**Depois do M1:** As regras vivem em 4 collections PocketBase, gerenciadas via interface administrativa em Configurações → Motor de Escalas. O código legado permanece como fallback automático — zero risco de regressão.

---

## 2. Arquitetura em Camadas

```
┌─────────────────────────────────────────────────────────────────┐
│ UI / Componentes React │
│ PacienteFormModal EscalaPadraoModal PlanoAssistencial │
│ ↓ useEscalaCatalogos() │
├─────────────────────────────────────────────────────────────────┤
│ escalaEngine/index.js (singleton) │
│ │
│ ┌──────────┐ ┌───────────┐ ┌─────────┐ ┌──────────────┐ │
│ │ Resolver │→ │ Validator │ │Generator│ │ Simulator │ │
│ │ (cache) │ │ (validar) │ │(gerar) │ │ (preview) │ │
│ └──────────┘ └───────────┘ └─────────┘ └──────────────┘ │
│ ↓ cache MISS ↑ usa Resolver │
├─────────────────────────────────────────────────────────────────┤
│ PocketBase Collections │
│ turnos | tipos_atendimento | tipos_escala | regras_escala │
│ ↓ não encontrado → WARNING │
├─────────────────────────────────────────────────────────────────┤
│ escalaEngine/legadoFallback.js │
│ LEGADO_DIAS_POR_MODALIDADE LEGADO_TURNOS_POR_MODALIDADE │
│ LEGADO_TIPOS_ESCALA LEGADO_TURNOS │
│ (todos os valores hardcoded anteriores — somente leitura) │
└─────────────────────────────────────────────────────────────────┘
```

---

## 3. Collections do Banco

### 3.1 `turnos`
Catálogo de turnos de trabalho.

| Campo | Tipo | Descrição |
|---|---|---|
| nome | text | Ex: "Diurno 12h" |
| codigo | text (unique) | Ex: `diurno_12h` |
| tipo | select | diurno / noturno / integral / personalizado |
| hora_inicio | text | Ex: "07:00" |
| hora_fim | text | Ex: "19:00" |
| duracao_horas | number | Ex: 12 |
| ativo | bool | Se ativo no sistema |
| ordem | number | Ordem de exibição |
| cor, icone, descricao, observacoes | text | Metadados visuais |

**Seeds M1:** diurno_12h, noturno_12h, integral_24h, manha_6h, tarde_6h, noite_6h, personalizado

### 3.2 `tipos_atendimento`
Catálogo de tipos de atendimento contratados pelos pacientes.

| Campo | Tipo | Descrição |
|---|---|---|
| nome | text | Ex: "Diurno Todos os Dias" |
| codigo | text (unique) | Ex: `diurno_todos_dias` |
| dias_semana | json | Ex: `["seg","ter","qua","qui","sex","sab","dom"]` |
| turnos_ids | relation[] | Relação com `turnos` |
| permite_personalizacao | bool | Se a grade pode ser ajustada dia a dia |
| ativo | bool | Se exibido em formulários |
| campos padrão | - | ordem, cor, icone, descricao, observacoes |

**Seeds M1:** 12 tipos ativos (diurno_todos_dias, noturno_todos_dias, 24_horas, seg_sex, fins_semana, 12x36_diurno, 12x36_noturno, 3_dias, 4_dias, 5_dias, avulsos, personalizado) + 10 tipos legados (ativo=false, retrocompatibilidade).

**Retrocompatibilidade:** Os códigos são idênticos ao campo `tipo_atendimento` já em uso nos registros de pacientes. Nenhuma migração de dados necessária.

### 3.3 `tipos_escala`
Catálogo de padrões de escala de trabalho.

| Campo | Tipo | Descrição |
|---|---|---|
| nome | text | Ex: "12x36" |
| codigo | text (unique) | Ex: `12x36` |
| repeticao | select | rotativo / fixo / 24x24 / 24x48 / 5x2 / 6x1 / personalizado |
| dias_trabalho | number | Dias de trabalho no ciclo |
| dias_descanso | number | Dias de descanso no ciclo |
| horas_turno | number | Duração do turno em horas |
| versao | text | Ex: "1.0" (auditoria de versão) |
| vigencia_inicio / vigencia_fim | date | Período de vigência |
| campos padrão | - | ordem, cor, icone, descricao, observacoes, ativo |

**Seeds M1:** 12x36, 24x24, 24x48, 5x2, 6x1, rotativo, fixo, personalizado.

### 3.4 `regras_escala`
Vincula tipo_atendimento × tipo_escala × turnos, com metadados operacionais.

| Campo | Tipo | Descrição |
|---|---|---|
| tipo_atendimento_id | relation | Para qual tipo de atendimento |
| tipo_escala_id | relation | Qual tipo de escala aplicar |
| turnos_ids | relation[] | Quais turnos específicos |
| prioridade | number | Menor = resolve primeiro |
| min/max_profissionais | number | Equipe necessária |
| cobertura_obrigatoria | bool | Se deve alertar quando descoberto |
| versao, vigencia_inicio, vigencia_fim | - | Auditoria |

**Seeds M1:** 10 regras cobrindo todas as combinações atuais do sistema.

---

## 4. Módulos do EscalaEngine

### 4.1 Resolver (`escalaEngine/resolver.js`)

Responsável por:
- Carregar os 4 catálogos do banco em paralelo (`Promise.all`)
- Manter cache em memória (1 carregamento por sessão)
- Resolver tipo_atendimento por código: DB first → fallback legado → null
- Logar `console.warn` quando o fallback legado é ativado

```js
const { dias, turnos, fonte } = await resolverTipoAtendimento('diurno_todos_dias');
// fonte: 'banco' | 'legado' | null
```

**Cache invalidation:** `invalidarCache()` — chamar após qualquer mutação nos catálogos.

**Thread safety:** segunda chamada concorrente aguarda a primeira Promise (evita dupla requisição).

### 4.2 Validator (`escalaEngine/validator.js`)

Valida dados antes de persistir em cada collection:
- `validarTipoAtendimento(dados)` → `{ valido, erros, avisos }`
- `validarTurno(dados)` → `{ valido, erros, avisos }`
- `validarTipoEscala(dados)` → `{ valido, erros, avisos }`
- `validarRegraEscala(dados)` → `{ valido, erros, avisos }`
- `verificarExcecaoPaciente(paciente)` → `{ suspenso, tipo, motivo }`

**Arquitetura de exceções** (dados prontos, UI futura — Sprint M2):
```js
export const TIPOS_EXCECAO = {
 SUSPENSAO_TEMPORARIA: 'suspensao_temporaria',
 HOSPITALIZACAO: 'hospitalizacao',
 FERIAS_CUIDADORA: 'ferias_cuidadora',
 AFASTAMENTO: 'afastamento',
 VIAGEM_PACIENTE: 'viagem_paciente',
 RESCISAO_CONTRATO: 'rescisao_contrato',
};
```

### 4.3 Generator (`escalaEngine/generator.js`)

Gera grades semanais e por período com saída 100% compatível com o formato legado:

```js
// Saída: { seg: ['diurno'], ter: ['diurno'], qua: ['noturno'],... }
const { grade, fonte, is24x24 } = await gerarGradeSemanal(paciente);

// Mapa de data → turnos para um período
const mapa = await gerarGradePeriodo(paciente, '2026-06-01', '2026-06-30');

// Verificação pontual
const { diurno, noturno } = await precisaCobertura(paciente, '2026-06-10');
```

**Prioridade de resolução (idêntica ao comportamento legado):**
1. `excecao_ativa` do paciente → grade vazia se suspenso
2. `escala_personalizada` (JSON por dia) → grade personalizada
3. `tipo_atendimento` → DB lookup → fallback legado
4. `modalidade_atendimento` (legado) → fallback legado

### 4.4 Simulator (`escalaEngine/simulator.js`)

Preview de mudanças sem afetar o banco:

```js
// Simula o impacto de mudar o tipo de atendimento
const { gradeAtual, gradeNova, deltasDias } =
 await simularMudancaTipoAtendimento(paciente, 'seg_sex');

// Estima plantões em um período
const { plantoesDiurno, plantoesNoturno, total } =
 await estimarPlantoesPeriodo(paciente, '2026-07-01', '2026-07-31');
```

---

## 5. Retrocompatibilidade

### Arquivos refatorados como fachadas

| Arquivo | Mudança | API externa |
|---|---|---|
| `escalaShared.js` | Remove mapas duplicados → importa de `legadoFallback.js` | Idêntica — todas as funções existentes mantidas |
| `modalidadeAtendimento.js` | Remove mapas duplicados; `sugerirEquipe` → delega ao engine | Idêntica |
| `useGerarEscala.js` | `getGradeDoPaciente` → `getGradeDoPacienteAsync` | Idêntica externamente |

### Estratégia de fallback

```
resolverTipoAtendimento('diurno_todos_dias')
 ↓
 1. Cache hit? → retorna { dias, turnos, fonte: 'banco' }
 2. DB lookup → encontrou? → retorna {..., fonte: 'banco' }
 3. resolverLegado('diurno_todos_dias') → encontrou?
 → console.warn('[EscalaEngine:Resolver]... usando fallback legado')
 → retorna {..., fonte: 'legado' }
 4. null
```

**Critério de sucesso:** 0 regressões. Todos os pacientes existentes continuam com suas grades calculadas corretamente, independente de o banco ter ou não os seeds aplicados.

---

## 6. Interface Administrativa

**Localização:** Configurações → Motor de Escalas (aba exclusiva para admins)

**4 sub-abas:**
- **Turnos** — CRUD completo de turnos com horários e duração
- **Tipos de Atendimento** — CRUD com seletor de dias da semana e turnos associados
- **Tipos de Escala** — CRUD com ciclo trabalho/descanso, vigência e versionamento
- **Regras** — CRUD vinculando TA × TE × turnos, com prioridade e cobertura obrigatória

**Comportamento após mutação:** `invalidarCache()` é chamado automaticamente. Na próxima resolução, o Resolver recarrega do banco.

---

## 7. Hooks Públicos

### `useEscalaCatalogos`
```js
const { tiposAtendimento, turnos, tiposEscala, loading } = useEscalaCatalogos({
 carregarTurnos: true, // opcional, default false
 carregarEscalas: true, // opcional, default false
});
```
- Carrega do banco via engine com fallback automático para dict legado
- Usado em `PacienteFormModal` para popular o select de Tipo de Atendimento

---

## 8. Perguntas de Validação (Aprovação M1)

**Q: Quais regras foram eliminadas do código hardcoded?**
R: `DIAS_POR_MODALIDADE` e `TURNOS_POR_MODALIDADE` — definições duplicadas em `escalaShared.js` e `modalidadeAtendimento.js` foram removidas. Agora vivem em `legadoFallback.js` (1 lugar) e no banco (fonte primária).

**Q: Quais regras permanecem hardcoded?**
R: A lógica de *como gerar* cada dia (iteração de datas, 24x24 mode detection via `escala.diurno_modo`) permanece em `useGerarEscala.js`. Apenas os *dados de configuração* (quais dias, quais turnos) migraram para o banco.

**Q: Quais regras estão em fallback legado?**
R: Qualquer `tipo_atendimento` ou `modalidade_atendimento` não encontrado no banco usa o mapa hardcoded. Isso cobre 100% dos pacientes existentes enquanto os seeds não forem aplicados.

**Q: Quantos pacientes usam fallback?**
R: Depende do estado da migration 024. Se a migration foi aplicada com seeds, 0 pacientes usam fallback. Se não foi aplicada, 100% usam fallback (com `console.warn` por resolução).

**Q: Quais módulos usam 100% EscalaEngine?**
R: `useGerarEscala.js` (geração de escala) — usa `getGradeDoPacienteAsync()`. `PacienteFormModal` — usa `useEscalaCatalogos()` para o select. Módulos que só exibem dados (não geram escalas) ainda usam as funções síncronas legadas, que internamente consultam o fallback — isso é correto e intencional.

---

## 9. Migration

**Arquivo:** `apps/pocketbase/pb_migrations/1782240000_024_motor_escalas_collections.js`

**Executar:** O PocketBase aplica automaticamente ao iniciar, se ainda não aplicada.

**Rollback:** A migration tem função `down` que remove as 4 collections (sem dados de atendimento — seguro).

**Seeds incluídos:** 7 turnos, 22 tipos de atendimento (12 ativos + 10 legados), 8 tipos de escala, 10 regras.

---

## 10. Roadmap Sprint M2

- [ ] UI de exceções (suspensão, hospitalização, férias, viagem do paciente)
- [ ] Visualizador de impacto: "quantos pacientes são afetados por esta mudança?"
- [ ] Histórico de versão das regras (campo `versao` já disponível)
- [ ] Simulador visual: preview de grade mensal antes de salvar
- [ ] Integração com dashboard de cobertura (alerta quando regra não tem cobertura no mês)

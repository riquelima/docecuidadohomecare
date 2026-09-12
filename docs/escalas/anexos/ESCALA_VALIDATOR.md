# EscalaValidator — Arquitetura e Referência

**Sprint M2 — 27/06/2026**
**Status:** Implementado e operacional

---

## 1. Visão Geral

O EscalaValidator é a camada de proteção do Motor de Escalas. Nenhuma configuração inválida pode ser salva, e nenhum atendimento pode ser gerado sem passar por ele.

**Princípios:**
- Nunca lança exceções para erros de negócio
- Sempre retorna `{ valido: boolean, erros: ValidacaoErro[], avisos: ValidacaoAviso[] }`
- Independente de interface — funciona de qualquer módulo
- Erros são estruturados (código + título + descrição + severidade + sugestão)

---

## 2. Arquitetura

```
Qualquer operação de escala
 ↓
┌──────────────────────────────────────────────────────────┐
│ EscalaValidator │
│ │
│ validarTurno() validarTipoAtendimento() │
│ validarTipoEscala() validarRegraEscala() │
│ validarEscalaPadrao() validarPacienteParaGeracao()│
│ validarPeriodoGeracao() verificarExcecaoPaciente() │
│ │
│ ↓ valido: true ↓ valido: false │
│ → prosseguir → retornar erros │
└──────────────────────────────────────────────────────────┘
 ↓ (somente se válido)
 Resolver → Generator → Banco de Dados
```

---

## 3. Arquivos

| Arquivo | Papel | Imports |
|---|---|---|
| `errorCodes.js` | Enum de todos os códigos ESC/AW + helpers | zero |
| `logger.js` | Log centralizado (logErro/logAviso/logInfo/logDebug) | zero |
| `validator.js` | Todas as funções de validação | errorCodes + logger |
| `index.js` | Re-exporta para consumidores externos | todos os módulos |

---

## 4. Fluxo de Geração (Gate obrigatório)

```
useGerarEscala.gerarEscala(pacienteId, start, end)
 │
 ├─ validarPeriodoGeracao(start, end) ← ESC024/ESC025
 │ ↓ !valido → return { erro }
 │
 ├─ pb.getOne('pacientes', pacienteId)
 ├─ getByPaciente(pacienteId) ← escalas_padrao
 ├─ pb.getList('cuidadoras', ativo)
 │
 ├─ validarPacienteParaGeracao( ← ESC019-ESC023
 │ paciente, escala, cuidadorasMap)
 │ ↓ !valido → return { erro }
 │
 ├─ getGradeDoPacienteAsync(paciente) ← EscalaEngine.Generator
 │
 └─ [loop de datas → criar atendimentos]
```

As mesmas 2 chamadas de validação estão presentes nas outras 2 funções:
- `gerarEscalaPorAlocacoes` — valida período + paciente (sem escala_padrao)
- `gerarEscalaPorPlano` — valida período + paciente (sem escala_padrao)

---

## 5. Funções de Validação

### 5.1 `validarTurno(dados, [ctx])`

| Campo validado | Regra | Código |
|---|---|---|
| nome | Obrigatório | ESC001 |
| codigo | Obrigatório, formato alphanum | ESC001 |
| hora_inicio | Obrigatória (não-personalizado), formato HH:MM | ESC003 |
| hora_fim | Obrigatória (não-personalizado), formato HH:MM | ESC004 |
| duracao_horas | Entre 0 e 24 | ESC001 |
| duracao × horários | Compatibilidade | ESC005 (aviso) |
| ativo=false | Turno inativo | ESC006 (aviso) |
| ctx.turnosExistentes | Duplicidade de código | ESC007 |
| ctx.outrosTurnos | Sobreposição de horários | ESC002 (aviso) |

### 5.2 `validarTipoAtendimento(dados, [ctx])`

| Campo validado | Regra | Código |
|---|---|---|
| nome, codigo | Obrigatório, formato | ESC008 |
| ativo=false | Tipo inativo | ESC010 (aviso) |
| dias_semana | Vazio (exceto avulsos/personalizado) | AW004 (aviso) |
| turnos_ids | Vazio (exceto personalizado) | ESC009 |
| ctx.existentes | Duplicidade de código | ESC008 |
| ctx.regras | Sem regra vinculada | ESC011 (aviso) |

### 5.3 `validarTipoEscala(dados, [ctx])`

| Campo validado | Regra | Código |
|---|---|---|
| nome, codigo | Obrigatório | ESC012 |
| ativo=false | Escala inativa | ESC013 (aviso) |
| repeticao | Valor do enum | ESC015 |
| dias_trabalho / descanso | Não negativo | ESC012 |
| ciclo total = 0 | Aviso para não-personalizado | AW003 (aviso) |
| vigencia_inicio > fim | Vigência inválida | ESC014 |

### 5.4 `validarRegraEscala(dados, [ctx])`

| Campo validado | Regra | Código |
|---|---|---|
| nome, codigo | Obrigatório | ESC016 |
| tipo_atendimento_id | Obrigatório | ESC008 |
| tipo_escala_id | Obrigatório | ESC012 |
| min > max profissionais | Inválido | ESC018 |
| vigencia_inicio > fim | Vigência inválida | ESC014 |
| ctx.regrasExistentes (mesmo TA+TE) | Duplicada | ESC016 |
| ctx.regrasExistentes (mesma prioridade) | Conflito | ESC017 (aviso) |

### 5.5 `validarEscalaPadrao(escala, [cuidadorasMap])`

| Campo validado | Regra | Código |
|---|---|---|
| escala = null | Não encontrada | ESC020 |
| diurno_modo | Valores: rotativo/fixo/24x24 | ESC015 |
| rotativo sem cuidadoras | Erro crítico | ESC022 |
| cuidadora não existe | Inativa ou removida | ESC021 |
| cuidadora.status ≠ ativo | Aviso | ESC006 (aviso) |

### 5.6 `validarPacienteParaGeracao(paciente, escala, [cuidadorasMap])`

Gate obrigatório. Chama internamente `verificarExcecaoPaciente` e `validarEscalaPadrao`.

| Condição | Código |
|---|---|
| paciente = null | ESC019 |
| excecao.suspenso = true | ESC023 |
| sem tipo_atendimento nem modalidade_atendimento | ESC019 |
| campo legado modalidade_atendimento | AW001 (aviso) |
| escala = null (modo escala padrão) | ESC020 |

### 5.7 `validarPeriodoGeracao(startDate, endDate)`

| Condição | Código |
|---|---|
| início > fim | ESC024 |
| período > 366 dias | ESC025 (aviso) |

### 5.8 `verificarExcecaoPaciente(paciente)`

Retorna `{ suspenso, tipo, motivo }`. Não retorna erro estruturado — é consumida por `validarPacienteParaGeracao`.

---

## 6. Catálogo de Códigos de Erro

### Erros bloqueantes

| Código | Título | Contexto |
|---|---|---|
| ESC001 | Turno inválido | Campos obrigatórios ou formato inválido |
| ESC002 | Turno sobreposto | Horários se sobrepoem |
| ESC003 | Hora de início obrigatória | Turno não-personalizado |
| ESC004 | Hora de fim obrigatória | Turno não-personalizado |
| ESC007 | Turno duplicado | Código já existe |
| ESC008 | Tipo de Atendimento inexistente/inválido | Campos obrigatórios |
| ESC009 | Tipo de Atendimento sem turnos | Turnos não associados |
| ESC012 | Escala inexistente/inválida | Campos obrigatórios |
| ESC014 | Vigência inválida | início > fim |
| ESC015 | Repetição não reconhecida | Valor fora do enum |
| ESC016 | Regra duplicada | Mesma combinação TA+TE |
| ESC018 | Mínimo maior que máximo | Profissionais |
| ESC019 | Paciente sem configuração | Tipo de atendimento não configurado |
| ESC020 | Escala Padrão não encontrada | Escala null |
| ESC021 | Cuidadora inativa na Escala Padrão | ID não encontrado |
| ESC022 | Escala Padrão sem cuidadoras | Rotativo sem lista |
| ESC023 | Paciente suspenso | Exceção ativa |
| ESC024 | Período inválido | início > fim |

### Avisos não-bloqueantes

| Código | Título | Contexto |
|---|---|---|
| ESC005 | Duração incompatível | Diferença entre duração e horários |
| ESC006 | Turno/cuidadora inativo | Em uso apesar de inativo |
| ESC010 | Tipo de Atendimento inativo | Cadastrado mas inativo |
| ESC011 | Sem regra de escala | Tipo sem regra vinculada |
| ESC013 | Escala inativa | Tipo de escala inativo |
| ESC017 | Conflito de regras | Mesma prioridade para o mesmo TA |
| ESC025 | Período excessivo | Mais de 366 dias |
| AW001 | Usando fallback legado | Campo modalidade_atendimento legado |
| AW002 | Regra com vigência futura | Versão nova ainda não vigente |
| AW003 | Turno/configuração incomum | Duração ou ciclo atípico |
| AW004 | Configuração sem dias da semana | Dias não configurados |
| AW005 | Regra substituível em breve | Vigência de outra regra iminente |

---

## 7. Logger

Todas as operações do EscalaEngine usam o logger centralizado (`escalaEngine/logger.js`).

```
[EscalaValidator] [ESC019] validarPacienteParaGeracao — Paciente sem configuração de escala | contexto: {"paciente_id":"abc123"} | 2026-06-27T...
```

**Níveis:**
- `logErro` → `console.error` — falha de validação bloqueante
- `logAviso` → `console.warn` — anomalia não-bloqueante
- `logInfo` → `console.info` — operações normais
- `logDebug` → `console.debug` — omitido em produção

---

## 8. Integração com Módulos

| Módulo | Função usada | Quando |
|---|---|---|
| `useGerarEscala.gerarEscala` | `validarPeriodoGeracao` + `validarPacienteParaGeracao` | Antes do loop de datas |
| `useGerarEscala.gerarEscalaPorAlocacoes` | `validarPeriodoGeracao` + `validarPacienteParaGeracao` | Antes do loop de datas |
| `useGerarEscala.gerarEscalaPorPlano` | `validarPeriodoGeracao` + `validarPacienteParaGeracao` | Antes do loop de datas |
| `EscalaPadraoModal.handleSubmit` | `validarEscalaPadrao` | Antes de `save()` |
| `PacienteFormModal.handleSubmit` | `validarTipoAtendimento` | Antes de `pb.create/update` |
| `MotorEscalasAdmin.TurnoFormModal` | `validarTurno` | Antes de `pb.create/update` |
| `MotorEscalasAdmin.TipoAtendFormModal` | `validarTipoAtendimento` | Antes de `pb.create/update` |
| `MotorEscalasAdmin.TipoEscalaFormModal` | `validarTipoEscala` | Antes de `pb.create/update` |
| `MotorEscalasAdmin.RegraFormModal` | `validarRegraEscala` | Antes de `pb.create/update` |

---

## 9. Exemplos de Uso

```js
// Validar antes de salvar um turno
import { validarTurno, formatarMensagemErro } from '@/lib/escalaEngine';

const resultado = validarTurno(fd);
if (!resultado.valido) {
 toast.error(formatarMensagemErro(resultado.erros[0]));
 return;
}
if (resultado.avisos.length > 0) {
 toast.warning(formatarMensagemErro(resultado.avisos[0]));
}
await pb.collection('turnos').create(payload);
```

```js
// Gate de geração — obrigatório em qualquer gerador
import { validarPacienteParaGeracao, validarPeriodoGeracao, primeiroErroMensagem } from '@/lib/escalaEngine';

const valPer = validarPeriodoGeracao(startDate, endDate);
if (!valPer.valido) return { erro: primeiroErroMensagem(valPer.erros) };

const valPac = validarPacienteParaGeracao(paciente, escala, cuidadorasMap);
if (!valPac.valido) return { erro: primeiroErroMensagem(valPac.erros) };

// Somente aqui gera atendimentos
```

---

## 10. Arquitetura de Exceções (dados prontos — UI Sprint M3)

```js
// TIPOS_EXCECAO disponíveis em validator.js:
SUSPENSAO_TEMPORARIA // internação < 48h
HOSPITALIZACAO // internação > 48h — suspende escala
FERIAS_CUIDADORA // cuidadora de férias
AFASTAMENTO // atestado/licença
VIAGEM_PACIENTE // paciente viajou
RESCISAO_CONTRATO // contrato encerrado — suspende escala
```

`verificarExcecaoPaciente(paciente)` já reconhece os campos `paciente.excecao_ativa`, `paciente.excecao_tipo` e `paciente.excecao_motivo`. Quando a UI de exceções for implementada na Sprint M3, zero alteração no Validator será necessária.

---

## 11. Retrocompatibilidade

- Todas as funções do Sprint M1 (`validarTipoAtendimento`, `validarTurno`, `validarTipoEscala`, `validarRegraEscala`, `verificarExcecaoPaciente`) foram mantidas com a mesma assinatura externa.
- A estrutura de retorno evoluiu de `{ erros: string[] }` para `{ erros: ValidacaoErro[] }`, mas `formatarMensagemErro(erro)` converte qualquer formato para string.
- O MotorEscalasAdmin agora exibe erros e avisos estruturados com código, descrição e sugestão.

---

## 12. Roadmap Sprint M3

- [ ] UI de exceções: suspender paciente, registrar hospitalização, férias de cuidadora
- [ ] Simulador visual: preview de grade mensal antes de salvar mudança de tipo_atendimento
- [ ] `validarPacienteParaGeracao` — consultar DB de regras (hoje verifica apenas a configuração local)
- [ ] Cobertura de validação: detectar quando um tipo_atendimento ativo não tem cobertura no período

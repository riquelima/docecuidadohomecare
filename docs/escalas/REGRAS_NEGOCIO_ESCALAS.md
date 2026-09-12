# REGRAS DE NEGÓCIO — ESCALAS

## Modalidades de Atendimento

Um paciente pode possuir uma ou mais modalidades de atendimento.

### Turnos Diurnos

- 6 horas
- 8 horas
- 10 horas
- 12 horas

### Turnos Noturnos

- 6 horas
- 8 horas
- 10 horas
- 12 horas

### Turno Integral

- 24 horas

### Escalas Personalizadas

O sistema deverá permitir:

- Escalas customizadas
- Dias específicos
- Horários específicos
- Coberturas excepcionais

---

## Critérios para Cobertura

Ao buscar um profissional para cobertura, o sistema deverá considerar:

### Disponibilidade

- Disponível na data
- Disponível no horário

### Distância

- Distância entre profissional e paciente

### Experiência

- Experiência no tipo de atendimento
- Experiência com o paciente

### Histórico

- Faltas
- Atrasos
- Aceites
- Recusas
- Avaliação operacional

---

## Critérios Futuros

Planejados para Escalas Inteligentes e ISA:

- Score operacional
- Preferência do paciente
- Preferência do profissional
- Região de atendimento
- Tempo de deslocamento
- Prioridade assistencial
---

## Regras Gerais de Negócio (fundidas de REGRAS_NEGOCIO.md)

>
> Legenda original: 🟢 CONFIRMADO · 🟡 INFERIDO · 🔴 A VALIDAR NO CÓDIGO
>
> O domínio detalhado nas memórias disponíveis à época do levantamento original era
> **exclusivamente o módulo Escala**. Regras de negócio dos demais módulos (Financeiro,
> Contratos, Equipamentos, Faturamento, Pacientes, Profissionais) não foram registradas
> nesta seção e precisam ser levantadas diretamente no código/conversas com o usuário.

### 1. Princípio Operacional Central: Centrado no Paciente 🟢

Em home care, a escala deve ser organizada **a partir do paciente**, não do
profissional. Esta foi uma correção deliberada de design depois de feedback
operacional real — a primeira versão do módulo Escala era centrada em profissionais e
isso não refletia como gestores de home care pensam a operação no dia a dia.

Implicações concretas já implementadas:

- **Calendário**: cada paciente é o elemento visual primário do dia; profissionais
 diurno (☀) e noturno (🌙) aparecem como informação subordinada ao paciente, não o
 inverso.
- **Lista**: uma linha por **atendimento** (não por profissional), com colunas
 `Data | Paciente | Profissional Diurno | Profissional Noturno | Cobertura | Status`.

### 2. Cobertura de Turnos (Diurno / Noturno) 🟢

Cada atendimento de paciente é avaliado por turno:

- **Diurno** — profissional designado para o turno do dia.
- **Noturno** — profissional designado para o turno da noite.

A combinação de presença/ausência de profissional em cada turno determina a
**classificação de cobertura** do atendimento, calculada centralmente pela função
`classificarAtendimento()` em `escalaShared.js`:

| Classificação | Significado (inferido do nome e contexto) |
|---|---|
| **Completa** | Ambos os turnos (diurno e noturno) cobertos por profissional 🟡 |
| **Parcial** | Apenas um dos turnos coberto 🟡 |
| **Sem Cobertura** | Nenhum turno coberto 🟡 |

🔴 **A validar:** a regra exata de transição entre os três estados (ex.: o que conta
como "coberto" — presença confirmada vs. apenas escalado; tratamento de substituições)
deve ser conferida diretamente no corpo de `classificarAtendimento()`.

### 3. Substituições de Profissional 🟢

Existe um conceito de **profissional substituto** por turno. O ícone de substituto é
**contextual por célula de turno** — ou seja, aparece vinculado especificamente ao
turno (diurno ou noturno) em que há substituição, não ao atendimento como um todo.

🔴 **A validar:** regras de quando uma substituição é permitida, se requer aprovação,
e se impacta o cálculo de faturamento/financeiro (módulo Financeiro não documentado).

### 4. Classificação Profissional 🟢

O sistema possui um campo `profissao` que classifica o tipo de profissional de saúde.
Valores confirmados como devendo existir na coleção (PocketBase):

- `fisioterapeuta`
- `nutricionista`
- (mais valores existentes pré-bugfix, não enumerados nas memórias) 🔴

Ver `BANCO_DADOS.md` para o histórico do bug relacionado a este campo.

### 5. Observações por Paciente/Dia 🟢

No `DiaPacientesModal.jsx`, ao clicar em um dia do calendário, o sistema exibe todos os
pacientes daquele dia **junto com suas observações** — ou seja, observações são uma
informação de primeira classe na visão diária, não um detalhe secundário.

### 6. Mapa de Cobertura (futuro) 🟡

Está prevista uma view adicional, **Mapa de Cobertura**, cuja estrutura de dados já foi
preparada em `escalaShared.js` mas ainda **não implementada**. Pelo nome e pelo contexto
do módulo, presume-se que essa view deve oferecer uma visão agregada/macro da cobertura
de escala (provavelmente por período, equipe ou região), em contraste com a Lista
(detalhe por atendimento) e o Calendário (detalhe por dia/paciente).

🔴 **A validar:** requisitos funcionais exatos da Mapa de Cobertura precisam ser
levantados com o usuário antes da implementação — não foram detalhados além da
preparação estrutural.

### 7. Regras Transversais de Avaliação de Impacto (diretriz do projeto) 🟢

Por diretriz permanente do projeto, toda nova funcionalidade de Home Care deve ser
avaliada quanto a:

- Impacto operacional
- Impacto financeiro
- Impacto nas escalas
- Impacto contratual
- Impacto na auditoria

Isso vale especialmente para mudanças no módulo Escala, dado que ele intersecciona
diretamente com Financeiro (faturamento por turno coberto) e Contratos (SLA de
cobertura), ainda que essas integrações não estejam documentadas em código nesta sessão.

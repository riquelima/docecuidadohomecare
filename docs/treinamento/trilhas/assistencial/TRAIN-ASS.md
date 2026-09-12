# TRILHA ASSISTENCIAL — TRAIN-ASS (módulos 01–02 + guias)

| Metadados | |
|---|---|
| Código / Versão / Data | TRAIN-ASS · 1.1.0 · 28/08/2026 (correção ACAD-CONT-001/002/003 — ver changelog) |
| Perfil | enfermagem (executa) · coordenacao · admin |
| Pré-requisitos | Trilha 00 · TRAIN-OPS-01/02 (leitura: Pacientes e Workspace) |
| Avaliação | [AVAL-ASS](../../avaliacoes/AVAL-ASS.md) · [EX-ASS](../../exercicios/EX-ASS.md) |

## TRAIN-ASS-01 — PAD (Plano Assistencial) (1h30)

**Tela:** `Assistência → PAD` (`/plano-assistencial`, SCR-ASS-001).

O PAD é o plano de cuidado formal do paciente. Ele nasce automaticamente na
**Ativação do Contrato** e evolui por **versões com vigência única**: rascunho →
**vigente** → substituído/encerrado. O PAD vigente pode **gerar escala** (modo "a
partir do PAD" na tela Escala) — é a ponte assistencial→operacional.

### GUIA-ASS-001 — Elaborar e ativar uma versão do PAD
1. `Assistência → PAD` → selecione o paciente (ou parta do Workspace, aba
 Assistencial).
2. Revise/edite a versão em elaboração: itens do plano (procedimentos, frequência,
 orientações), equipe/responsáveis.
3. **Ativar a versão** → ela vira **vigente**; a anterior é marcada substituída
 (histórico preservado).
4. Revisão periódica ou mudança clínica → **nova versão** (nunca editar a vigente
 por cima) → ativar.
 **Efeito contratual automático:** substituir o PAD vigente de um contrato
 **Vigente** gera **Aditivo em rascunho** no contrato — avise o comercial para
 formalizar (é proteção jurídica, não burocracia).
 *Não fazer:* deixar paciente ativo **sem PAD vigente** (aparece em Pendências/
 Saúde e trava a geração de escala por plano); "ajustar" a vigente sem versão.

## TRAIN-ASS-02 — Reabilitação: prescrições e agenda (45 min)

**Tela:** `Assistência → Reabilitação` (`/eventos-assistenciais`, SCR-ASS-002) —
duas abas na mesma tela: **`Prescrições`** e **`Agenda`** (os filtros da Agenda
exigem seleção antes de listar).

⚠️ **O que esta tela NÃO é.** Ela não é diário clínico. **Não há campo de evolução
nem de intercorrência** no evento assistencial — evolução do dia e intercorrência
não são dado estruturado em lugar nenhum do sistema. E os **modelos de objetivo de
atendimento** não pertencem aqui: são um catálogo consumido **exclusivamente em
`/leads`** (Comercial), no complemento do Lead.

**O que o "evento assistencial" é:** uma **regra recorrente de prescrição** de
cuidado especializado — supervisão de enfermagem, fisioterapia, nutrição,
fonoaudiologia, psicologia, terapia ocupacional — com **frequência**,
**profissional**, **valor/sessão** e **vigência**. É o que faz a sessão aparecer na
Agenda e entrar no custo.

### GUIA-ASS-002 — Prescrever e acompanhar
1. Aba **`Prescrições`** → ação **"Novo Evento"** → modal **"Novo Evento
 Assistencial"**: escolha a especialidade, a frequência, a profissional, o
 valor/sessão e a vigência. Salve.
2. Aba **`Agenda`**: selecione paciente/período no filtro para ver o programado do
 período.
3. Precisa registrar um **fato pontual** (intercorrência, evolução do dia)? Não é
 aqui — e nem no Workspace, que não tem formulário de ocorrência. O caminho é
 **Workspace → Gerar Documento → "Registro de Intercorrência"**, ou a observação
 do atendimento na Escala.
 *Nota de cobertura:* esta tela está funcional e foi validada em navegação real
 nesta auditoria; ela não fez parte do escopo exercitado pela certificação
 GL-002 — reporte qualquer comportamento estranho ao administrador
 (classificação ◐ na Matriz Mestra).

**Boas práticas assistenciais no sistema:** linguagem objetiva e factual (o
registro é documento); dados clínicos apenas nos campos próprios; documentos
clínicos (fichas, planos) gerados pela Central de Documentos ficam vinculados e
versionados.

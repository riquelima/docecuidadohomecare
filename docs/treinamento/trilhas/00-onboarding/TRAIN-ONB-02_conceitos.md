# TRAIN-ONB-02 — Conceitos fundamentais

| Metadados | |
|---|---|
| Código / Versão / Data | TRAIN-ONB-02 · 1.1.0 · 28/08/2026 (correção ACAD-CONT-001/002/003 — ver changelog) |
| Perfil | Todos · Nível: introdutório · Carga: 45 min |
| Pré-requisito | TRAIN-ONB-01 |
| Referência completa | [Glossário oficial](../../glossario/GLOSSARIO.md) |

Dez conceitos que sustentam todo o resto. Entenda-os antes de decorar telas.

## 1. Paciente ≠ Cliente

O **paciente** recebe o cuidado; o **cliente** contrata e paga (em geral, a
família). O sistema separa os dois porque a relação comercial (cliente) continua
mesmo quando um atendimento termina. Ambos nascem oficialmente na **Ativação do
Contrato** — não se cadastra cliente/paciente "por fora" para um contrato em
andamento.

## 2. Profissional (Cuidadora)

Quem executa os plantões: cuidador(a), técnico(a) de enfermagem, enfermeiro(a),
fisioterapeuta, nutricionista. Cadastro no menu **Assistência → Profissionais**,
com status próprio (ativo, inativo…). Profissional **inativo não deve ser
escalado** — o sistema hoje não bloqueia isso sozinho (ressalva), a checagem é sua.

## 3. Plantão — a regra de ouro

> **1 plantão = Cuidadora + Data + Turno.**

É a unidade real de trabalho e de pagamento. Se a Maria atende 3 pacientes no mesmo
dia/turno, isso é **1 plantão** da Maria (com 3 atendimentos de pacientes). Nunca
conte plantões pela quantidade de registros de pacientes — todo o financeiro parte
do plantão real.

## 4. Atendimento

O registro operacional: **1 paciente em 1 dia**, com até dois turnos (☀ diurno /
🌙 noturno), a classificação de cobertura e os valores do dia. A tela **Escala**
lista, gera e edita atendimentos.

## 5. Escala e Modalidade

**Modalidade** é o padrão contratado do paciente (12 Horas Diário, 24 Horas,
Segunda a Sexta, Segunda a Sábado, Finais de Semana, Dias Personalizados,
Quantidade Personalizada). **Gerar escala** = transformar a modalidade/grade/PAD do
paciente nos atendimentos do período. Modalidade errada ⇒ escala e faturamento
errados em cascata.

## 6. Contrato e Aditivo

O **contrato** formaliza juridicamente o serviço (rascunho → enviado → assinado →
**vigente**). Depois de assinado, mudança de escopo é sempre **Aditivo** — nunca
edição direta. A **Ativação** do contrato é o momento-ponte: cria Cliente,
Paciente, PAD inicial e a regra financeira, e congela o Lead como `ganho`.

## 7. Competência

A janela financeira do período, de um único tipo: **faturamento** (o que cobrar dos
clientes) ou **pagamento** (o que pagar às profissionais). Vive o ciclo
`aberta → em apuração → fechada`; fechar **congela o valor** (snapshot imutável) e
permite gerar os lançamentos. Fechar **não** significa que o dinheiro entrou — a
quitação corre nos Recebimentos/Pagamentos.

## 8. Documento

Todo documento oficial nasce de um **modelo** (Document Studio) preenchido com
dados reais de uma entidade pelo wizard **Documentos → Novo**, e fica arquivado em
**Gerados** com um código único. Arquivos avulsos (RG, comprovantes, laudos)
entram por **Anexos**, vinculados à entidade certa.

## 9. Pendência × Alerta

**Pendências** (tela própria) são problemas de dados/operação detectados por um
motor confiável e deduplicado — trate-as como fila de trabalho. **Alertas** são
avisos automáticos (cobertura, vencimentos, margem) — úteis como apoio, mas com
limitações conhecidas hoje (não se resolvem sozinhos; certos casos não disparam).
A fonte da verdade de cobertura é a tela **Escala → Cobertura**.

## 10. Timeline — e o que "Ocorrência" NÃO é

**Timeline** é a trilha de eventos de uma entidade — a memória auditável de quem
fez o quê, quando. Ela funciona onde os workflows a escrevem: lead, proposta,
contrato, competência, **atendimento** (cancelar, encerrar).

⚠️ **Duas coisas que o material antigo prometia e o sistema não faz:**
- **A aba Timeline do PACIENTE nunca recebe eventos.** Nenhum ponto do sistema
 escreve timeline para o paciente — a aba existe e fica vazia.
- **Não existe "ocorrência do paciente".** Não há formulário nem cadastro de
 ocorrência em tela alguma. O botão **"Nova Ocorrência"** do Workspace é
 **atalho de navegação** para a tela **Reabilitação** (`/eventos-assistenciais`).

**Onde um fato pontual fica registrado de verdade:** **Gerar Documento →
"Registro de Intercorrência"** (documento oficial, versionado, na aba Documentos)
ou a **observação do atendimento** do dia.

---

### Auto-checagem (responda antes do quiz)

1. Maria cobre o plantão noturno de 2 pacientes na mesma noite. Quantos plantões?
2. O cliente quer mudar de 12h diurno para 24h num contrato vigente. Qual o caminho?
3. A competência de agosto foi fechada e o cliente ainda não pagou. Isso é um erro?
4. Onde você confere se algum paciente ficará descoberto amanhã?

*(Respostas: 1 plantão; Aditivo — substituindo o PAD, o sistema já abre o aditivo
em rascunho; não — quitação é independente do fechamento; Escala → visão Cobertura.)*

# TRAIN-ONB-04 — Como o Salutis Care OS funciona

| Metadados | |
|---|---|
| Código / Versão / Data | TRAIN-ONB-04 · 1.1.0 · 28/08/2026 (correção ACAD-CONT-001/002/003 — ver changelog) |
| Perfil | Todos · Nível: introdutório · Carga: 45 min |
| Pré-requisito | TRAIN-ONB-02 |
| Vídeo | VIDEO-ONB-003 |

## O mapa em uma tela

```
 COMERCIAL Lead → Estudo Comercial (Cenários) → Proposta → Aceite
 │ │
 ▼ ▼
 CONTRATO rascunho → enviado → assinado → VIGENTE (decisão congelada)
 │
 ▼ ATIVAÇÃO (automática, um clique):
 │ cria Cliente + Paciente + PAD inicial + Regra de Faturamento
 │ e congela o Lead como "ganho"
 ▼
 OPERAÇÃO Paciente → PAD → Escala (atendimentos por dia/turno)
 │ plantão real = Cuidadora + Data + Turno
 │ cobertura (diagnóstico), substituição manual, pendências
 ▼
 FINANCEIRO Competência do período → Apuração (dos atendimentos reais)
 │ → Conferência → Fechamento (valor congelado)
 │ → Recebimentos (clientes) + Pagamentos (profissionais)
 ▼
 DOCUMENTOS contratos, propostas, recibos, fichas — gerados de modelos,
 │ arquivados com código, anexos por entidade
 ▼
 GESTÃO Dashboard, Relatórios, Histórico, Alertas, Saúde, Pendências
```

## A ideia central: o dado anda para frente, congelando

O Salutis não é um conjunto de telas soltas — é uma **esteira integrada** em que
cada etapa entrega um resultado **congelado** para a próxima:

1. O **cenário aprovado** pelo cliente é copiado para a **proposta** (snapshot).
 Mudou a negociação? Nova **versão** da proposta — a anterior vira histórico.
2. A **proposta aprovada** é espelhada no **contrato**. Mudou depois de assinado?
 **Aditivo** — nunca edição.
3. A **ativação** transforma a decisão comercial em estrutura operacional — sem
 redigitar nada (é por isso que não se cadastra paciente "por fora").
4. A **operação** produz o fato bruto: atendimentos/plantões reais.
5. O **financeiro** apura em cima do fato real e **congela** o período
 (snapshot da competência) antes de gerar cobranças e pagamentos.
6. **Documentos** materializam cada formalização, com versão e código.
7. A **gestão** enxerga tudo em painéis — sem pedir planilha para ninguém.

## Consequências práticas (por que isso importa para VOCÊ)

- **Um erro na origem viaja longe.** Modalidade errada no paciente ⇒ escala errada
 ⇒ faturamento errado. Por isso o treinamento insiste em conferências nos pontos
 de passagem (cenário escolhido antes da proposta; conferência antes de fechar a
 competência).
- **Consertar nunca é voltar atrás por cima.** É criar a correção pelo caminho
 oficial (versão, aditivo, reabertura auditada, ajuste). O sistema protege o
 histórico — auditores e a própria empresa dependem disso.
- **Cada área vê o reflexo do trabalho da outra.** A coordenação vê o que o
 comercial ativou; o financeiro vê o que a operação executou; a direção vê tudo.
 Registrar bem não é burocracia: é o que faz o próximo elo funcionar sem retrabalho.

## Situação atual do sistema (transparência)

O Salutis Care OS está em **homologação final** (pré-Go-Live): a base funcional é
certificada, e existe uma lista curta e conhecida de comportamentos com ressalva —
sempre sinalizados neste treinamento com ⚠️ e o contorno correto. Quando uma
ressalva for corrigida, o material é atualizado (ver
CHANGELOG).

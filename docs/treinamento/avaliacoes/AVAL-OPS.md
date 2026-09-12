# QUIZ — Operação (AVAL-OPS) · aprovação ≥ 8/10 + as 3 de ressalva + prática

| Código / Versão / Data | AVAL-OPS · 1.1.0 · 28/08/2026 (correção ACAD-CONT-001/002/003 — ver changelog) |
|---|---|

> Posição das respostas padronizada em **b** no material-fonte; embaralhar na aplicação.

1. A entrada oficial de um paciente novo com contrato é: a) cadastro manual
 b) **a Ativação do Contrato** c) importação d) o financeiro
2. Os campos do paciente que dirigem escala e faturamento: a) CEP e e-mail
 b) **modalidade (tipo de atendimento) e dias da semana** c) convênio d) foto
3. As 4 visões da Escala: a) dia/semana/mês/ano b) **Lista, Calendário, Cobertura,
 Por Profissional** c) kanban/lista d) mapa/tabela
4. A fonte da verdade para "quem está descoberto amanhã": a) sino de alertas
 b) **visão Cobertura da Escala (rotina diária)** c) WhatsApp d) memória
5. O gerador de escala: a) duplica períodos b) **pula o que já existe e recusa
 conflito de profissional (também no servidor)** c) ignora grades d) só 24h
6. As 3 checagens humanas antes de salvar plantão manual: a) cor/tema/fonte
 b) **profissional ativa? paciente ativo? não é 24h em duas casas?** c) CPF
 d) nenhuma — o sistema faz tudo
7. Falta de profissional se resolve: a) pelo botão "Solicitar Cobertura", que
 rankeia candidatas b) **visão Cobertura para diagnosticar → visão Lista → botão
 ⟳ do turno → modal "🔄 Substituir Profissional(is)" → escolher a `Substituta`
 na lista alfabética de ativas (as 3 checagens são humanas) → Salvar
 Atendimento** c) editando sem registro d) trocando no papel
8. Alta/óbito/suspensão: a) só mudam o status b) **mudam o status E cancelam os
 atendimentos futuros; novo lançamento manual pós-óbito é proibido (o sistema
 hoje aceitaria)** c) apagam o paciente d) travam o sistema
9. Atendimento de competência fechada: a) edita-se normal b) **campos financeiros
 bloqueados no servidor — correção via ajuste/reabertura auditada** c) exclui-se
 d) reabre sozinho
10. Sobre Pendências e Alertas: a) são a mesma coisa b) **Pendências = motor
 idempotente e confiável; Alertas = apoio com limitações ativas (não
 auto-resolvem; descoberto isolado não alerta; contadores >500 erram)**
 c) alertas são infalíveis d) pendências duplicam

**Gabarito:** todas b (embaralhar). **Prática:** EX-OPS-01 a 05 + SIM-B.

### Questões de ressalva (⚠️ obrigatórias — erro aqui exige reciclagem)

11. Depois de salvar uma substituição pela tela, o rastro fica: a) na timeline do
 paciente b) **em lugar nenhum automaticamente — é um UPDATE direto, sem
 timeline e sem auditoria; o rastro é o que você escrever nas observações**
 c) na auditoria do sistema d) num e-mail
12. O turno estava **vazio** e você atribuiu alguém por ⟳. O registro é gravado
 como: a) `substituicao` b) **`titular` — o sistema não registra que houve
 substituição** c) `cobertura` d) `pendente`
13. A aba **Timeline do paciente**: a) mostra ocorrências registradas
 b) **nunca recebe eventos — nenhum ponto do sistema a alimenta**
 c) mostra a escala d) mostra o financeiro

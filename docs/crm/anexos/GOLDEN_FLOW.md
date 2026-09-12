# Golden Flow Comercial — referência oficial

> Teste permanente:. Se ele quebra, a release do Comercial NÃO sai — sem exceções (ver `RELEASE_CHECKLIST_COMERCIAL.md`).

## Passo a passo (estado atual, 2026-07-21)

1. **Lead** — cadastro mínimo (nome + telefone).
2. **Estudo Comercial + Cenário + Proposta** — abertos dentro do MESMO modal "Gerar Proposta" (ver nota de adaptação abaixo):
 - Cenário Base nasce em memória, espelhando o formulário.
 - **Criar** — "Novo cenário em branco".
 - **Duplicar** — "Duplicar cenário atual".
 - **Editar** — renomear via menu ⋮ do card.
 - **Excluir** — remove o cenário (nunca o Base).
 - **Salvar** — persiste Proposta + Estudo Comercial + Cenários de uma vez.
3. **Reabrir** (Pencil = editar) — confirma que os Cenários sobreviveram ao Save.
4. **Editar Proposta** — altera um campo administrativo (Observações — nunca dispara nova versão, DEC-005) → **Salvar** → **Fechar**.
5. **Reabrir** (clique no card = visualizar, `PropostaViewModal`) — confirma que a edição sobreviveu ao ciclo fechar/reabrir.
6. **Enviar** — diálogo de auditoria de canal (C3).
7. **Negociação**.
8. **Aceitar** — por cards (E1, neutro): exige escolha explícita do cenário vencedor, botão fica desabilitado até escolher.
9. **Exportar** — Gerar PDF e Gerar Word, duas vezes cada — confirma no Document Center que existe **1 único Documento Lógico** para a proposta (Item 6 — idempotência).
10. **Gerar Contrato** — conversão.
11. **Ativar** — cria Cliente + Paciente + PAD + Config de Faturamento.
12. **Paciente** — nasce do cenário aprovado.
13. **Care Plan** — PAD nasce do cenário aprovado.
14. **Escala** / **Competência** — `test.fixme` (aguardam suíte base de Escalas/Financeiro; degrau mantido de propósito, nunca remover o fixme sem implementar).

## Nota de adaptação (idealizado vs. real)

O roteiro original pede "Estudo Comercial → Criar Cenário →... → Salvar → Reabrir → **Gerar Proposta**" como degraus separados — como se existisse uma tela de Cenário isolada, anterior à Proposta. Na arquitetura real (EPIC CRM-002), o CRUD de Cenário vive **dentro** do mesmo modal de Proposta (`CenariosSection` em `PropostaFormModal.jsx`): não existe uma tela de Cenário sem uma Proposta (ainda que em memória) por trás. O Golden Flow foi adaptado para a ordem que a UI real permite, preservando todos os verbos pedidos (criar, duplicar, editar, excluir, salvar, reabrir) — só a ordem textual mudou, nunca a cobertura.

## Cobertura explícita de bugs corrigidos nesta janela de trabalho

- Item 1 (CPF sem máscara) — coberto por unit test (`inputFormatters` já tinha `formatCPF`/`isCPFValido` testados indiretamente; falta E2E dedicado, ver `TEST_MATRIX.md`).
- Item 5/7/8 (Cenário não persistia / Duplicar preso em disabled) —.
- Item 6 (duplicação de documento) — + unit test `documentoLogicoWritePath.test.js`.
- Item 3 (scroll do modal) — coberto por component test (`BaseModal.scrollReset.test.jsx`), sem E2E dedicado ainda (candidato natural para).

## Execução

```
npm run seed:e2e # dados determinísticos (homologacao/seed-e2e.js)
npm run test:e2e # roda toda a suíte (raiz do monorepo)
npm run test:e2e -- crm/golden-commercial-flow # só o Golden Flow
```

Exige `apps/web/.env.e2e` preenchido (ver `apps/web/.env.e2e.example`) e PocketBase local com as migrations aplicadas. **Nunca executado neste ambiente de trabalho (sandbox) — ver `HOMOLOGACAO_COMERCIAL.md`, seção 1.**

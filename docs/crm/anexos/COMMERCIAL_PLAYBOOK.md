# Commercial Playbook — como testar e evoluir o módulo Comercial

## Rodar a suíte

```bash
# 1. Preencher credenciais de homologação (uma vez só)
cp apps/web/.env.e2e.example apps/web/.env.e2e
# editar apps/web/.env.e2e com E2E_EMAIL / E2E_PASSWORD reais

# 2. Seed determinístico (dados previsíveis para specs que dependem de fixtures, ex.: workspace-paciente)
npm run seed:e2e

# 3. Rodar tudo
npm run test:e2e

# 3b. Rodar só o Comercial
npm run test:e2e -- crm propostas

# 3c. Modo UI (interativo, ótimo para depurar seletor)
npm run test:e2e:ui

# 4. Ver o relatório HTML da última execução
npm run test:e2e:report
```

Pré-requisito: PocketBase local rodando com as migrations aplicadas (`npm run dev` na raiz sobe os dois via `concurrently`; o `webServer` do Playwright só cuida do frontend, sempre em porta própria — 3011 — nunca reaproveita o `npm run dev` de 3001).

## Regras de ouro desta suíte (não quebrar)

1. **Nunca** importar `@playwright/test` diretamente em um spec do Comercial — sempre `test`/`expect` de `../fixtures/auth.fixture` (login automático).
2. **Nunca** duplicar um fluxo já coberto pelo Golden Flow — se a dúvida é "esse caminho já passa em algum teste?", ver `TEST_MATRIX.md` antes de escrever.
3. Todo bug corrigido precisa de um teste permanente (unit, component ou E2E — o nível mais barato que prova a causa raiz) — registrar em `BUG_LOG.md` e `REGRESSION_HISTORY.md`.
4. Seletores por **texto oficial da UI** (label, título de botão, toast) — nunca por classe CSS genérica ou índice de posição. Quando não há alternativa melhor, `getByTestId` é aceitável (ver `LoginPage.jsx`).
5. Primeira execução de qualquer spec novo deve ser assistida — textos de UI mudam; corrigir o seletor no spec, nunca contornar com um seletor genérico que mascara divergência real.
6. `test.fixme(true, '...')` é aceitável só com uma frase explicando o que falta e nunca deve ser removido silenciosamente — só quando o pré-requisito citado for implementado.

## Onde adicionar um teste novo

| Você quer testar... | Vai em... |
|---|---|
| Um passo novo do funil Lead→Contrato | (expandir o único teste serial existente) |
| Um bug específico de Cenário | |
| Um tipo de precificação/versionamento/aditivo de Proposta | |
| Geração/exportação de documento | |
| Comportamento do WizardLayout (qualquer wizard, não só Lead) | |
| Contrato (rascunho/envio/assinatura/ativação/aditivo) | `tests/contratos/` (ainda sem spec — primeira spec deste diretório) |

## Convenção de nomenclatura de clientes/leads em teste

`` `${Modulo} ${sufixo}` `` onde `sufixo = Date.now.toString.slice(-6)` — garante unicidade entre execuções sem depender de limpeza de banco entre runs.

## Debugging rápido de um spec que quebrou

1. Rodar só ele: `npm run test:e2e -- --grep "nome do teste"`.
2. Ver o trace: `npm run test:e2e:report` (trace/screenshot/vídeo só em falha, já configurado em `playwright.config.ts`).
3. Se o seletor mudou de texto: corrigir no spec (nunca no app só para o teste passar).
4. Se é bug real: seguir o ciclo completo da Fase 6 — reproduzir → causa raiz → corrigir → teste permanente → rodar de novo (unit + integração + Playwright) → registrar em `BUG_LOG.md`/`REGRESSION_HISTORY.md`.

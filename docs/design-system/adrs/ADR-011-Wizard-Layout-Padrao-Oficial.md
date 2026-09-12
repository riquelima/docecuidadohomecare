# ADR-011 — WizardLayout como padrão oficial de fluxos multi-etapa

**Data**: 2026-07-14
**Status**: ✅ Aceito (arquitetura validada; implementação pendente de execução)

## Contexto

O cadastro de Leads (`LeadFormModal.jsx`) cresceu organicamente em 7 abas
dentro de um `BaseModal` comum, cada uma com quantidade de campos muito
diferente. Como `BaseModal` usa `max-h-[90vh]` (teto, não altura fixa), o
modal varia de tamanho a cada troca de aba — sensação de instabilidade
visual. Ao mesmo tempo, já existe um wizard real e funcional em produção
(`VisitaTecnicaWizard.jsx`, EPIC-CRM-003) resolvendo progress bar,
navegação Voltar/Avançar e auto-save por passo — mas como implementação
única, não generalizada, em tela cheia.

Análise completa em `WIZARD_DESIGN_SYSTEM.md`.

## Decisão

1. Criar `WizardLayout`, um componente que generaliza o padrão já provado
 pelo `VisitaTecnicaWizard`, com duas variantes de contêiner
 (`variant="modal"`, construído sobre `BaseModal`; `variant="fullscreen"`,
 equivalente ao padrão atual do `VisitaTecnicaWizard`).
2. `BaseModal.jsx` recebe uma única prop nova e aditiva: `fixedHeight`
 (default `false`, preservando 100% do comportamento atual de todos os
 demais modais do sistema). Quando `true`, troca `max-h-[90vh]` por
 `h-[90vh]` — altura verdadeiramente fixa, nunca varia por conteúdo.
3. Nenhum novo primitivo de Modal é criado — `WizardLayout` compõe
 `BaseModal` + primitivos já existentes (`Progress`, `Badge`, `Button`),
 respeitando o Design System congelado.
4. `LeadFormModal.jsx` é a primeira e, por ora, única implementação de
 referência (Fase 1). Demais telas com abas (`PacienteFormModal.jsx`)
 ficam catalogadas como candidatas futuras, não migradas nesta EPIC.

## Consequências

- Elimina a variação de altura do modal do Lead (e de qualquer wizard
 futuro que adote `fixedHeight`).
- Nenhuma regressão nos ~30 modais existentes — `fixedHeight` é opt-in.
- `VisitaTecnicaWizard.jsx` passa a ser candidato a refatorar sobre
 `WizardLayout variant="fullscreen"` em uma sprint futura (não faz parte
 desta EPIC — troca de implementação de um componente já em produção e
 estável tem seu próprio risco, avaliado separadamente).

## Exceções

Nenhuma esperada. Qualquer novo formulário multi-etapa do sistema deve usar
`WizardLayout` — não reimplementar Header/Steps/Footer/scroll manualmente.

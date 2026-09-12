# REUSABLE_FORMS.md — Convenção de Formulários Reutilizáveis

> Criada durante a Fase A de, a
> partir da extração de `EscalaPadraoForm` e `PlanoForm`. Aplica-se a
> qualquer formulário futuro que precise ser usado tanto num modal
> (`BaseModal`) quanto num wizard (`WizardLayout`) — ou em qualquer outro
> container futuro (painel lateral, página cheia, etc.).
>
> Versão: 1.0.0 · Criado em: 2026-07-14

## Onde vivem

`apps/web/src/components/forms/`, com barrel `components/forms/index.js`.
Mesmo padrão já usado por `components/wizard/` (Wizard Design System) —
uma pasta dedicada por família de peça reutilizável, não uma pasta
genérica de "utils".

## Convenção de nomeação

`<Domínio>Form.jsx` — ex.: `EscalaPadraoForm`, `PlanoForm`. Nunca sufixo
`Modal` (isso é papel do container, não do form).

## Contrato obrigatório

Todo form em `components/forms/` deve:

1. **Nunca renderizar o próprio container.** Sem `BaseModal`, sem
 `WizardLayout`, sem `Dialog`. Só o corpo do formulário (estado, efeitos,
 JSX de campos). Quem decide "modal ou wizard" é o consumidor.
2. **Expor `submit` via `forwardRef` + `useImperativeHandle`**:
 `{ submit: Promise<boolean> }`. Retorna `true` em sucesso (já
 persistiu, já disparou o `toast`), `false` em falha (o form já mostrou
 o motivo via `toast`/validação própria — o container não precisa saber
 o motivo específico).
3. **Props mínimas**: `isOpen` (default `true` — guarda o efeito de
 carregamento, útil quando o container mantém o form montado mas oculto,
 como um `BaseModal`), `initialData`/dados de domínio equivalentes,
 `onSaved` (o form nunca fecha nada sozinho — só avisa que salvou),
 `onStateChange` (`({ loading, saving/carregando, podeSalvar }) => void`,
 para o container espelhar em seu próprio footer/botão).
4. **Delegar 100% da regra de negócio** a hooks/services já existentes
 (`useEscalaPadrao`, `usePlanoAssistencial`, `*Service.js`,
 `*EngineService.js`). Um form em `components/forms/` nunca é o lugar
 onde uma regra nova nasce — só onde ela é apresentada.
5. **Nenhuma duplicação entre form e container**: o container (modal ou
 step do wizard) só resolve chrome (título, botões, navegação) e chama
 `ref.current.submit`.

## Consumidores atuais

| Form | Modal (`components/*Modal.jsx`) | Wizard (`WizardConfiguracaoOperacional.jsx`) |
|---|---|---|
| `EscalaPadraoForm` | `EscalaPadraoModal.jsx` | etapa "Escala e Equipe" |
| `PlanoForm` | `PlanoFormModal.jsx` | etapa "Plano Assistencial" |

Cada form já tem 2 consumidores reais desde a extração — condição que a
Fase 3 do Wizard Design System (`DEC-008`) já exige para qualquer
abstração nova: nada é extraído "por via das dúvidas", só quando um
segundo consumidor real já existe ou está sendo construído no mesmo
trabalho.

## Quando NÃO extrair

Se um formulário só é usado em um único lugar hoje e não há um segundo
consumidor concreto no horizonte imediato, ele **não** deve ser movido
para `components/forms/` — fica onde está, dentro do seu modal/página,
até que a necessidade real apareça (mesmo critério de `DEC-008`: 2+
consumidores reais ou benefício arquitetural comprovado).

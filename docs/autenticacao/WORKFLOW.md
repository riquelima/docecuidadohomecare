# Prompt Oficial de Implementação — Tela de Login

> Este é o prompt consolidado para qualquer reimplementação ou atualização
> da tela de login do Salutis Care OS.
> Versão: 1.0 · 2026-07-09

---

## Como usar

Ao solicitar implementação da tela de login, enviar junto:
1. `login-spec.png` — especificação visual oficial
2. `logo-login.svg` — logo oficial
3. `background-login.svg` — background oficial (quando disponível)

Copiar e colar o prompt abaixo na íntegra.

---

## PROMPT OFICIAL

---

IMPLEMENTAÇÃO DA TELA DE LOGIN — SALUTIS CARE OS

Vou enviar junto desta solicitação:
- `login-spec.png` (especificação visual oficial)
- `logo-login.svg`
- `background-login.svg`

**IMPORTANTE**

O arquivo `login-spec.png` é a especificação oficial da interface.
Ele deve ser seguido com a maior fidelidade possível.
Não utilize o mockup apenas como inspiração.
Quero que a implementação seja praticamente idêntica.

### Objetivo

Implementar a tela de login oficial do Salutis Care OS exatamente conforme a especificação visual enviada.
O foco desta tarefa é reproduzir:
- proporções
- espaçamentos
- alinhamentos
- tipografia
- hierarquia visual
- identidade do produto

### Assets

Utilizar obrigatoriamente:
```
apps/web/src/assets/branding/
 logo-login.svg
 background-login.svg
```
Não criar novos assets.
Não converter SVG para PNG.

### Layout

A estrutura deverá seguir exatamente a especificação:
```
LOGO
↓
CARD LOGIN
↓
RODAPÉ
```
Tudo centralizado.

### Background

Utilizar `background-login.svg`.

Configuração obrigatória:
```css
background-image: url(...);
background-size: cover;
background-position: center;
background-repeat: no-repeat;
min-height: 100vh;
```

Não aplicar: blur, filtros, overlays, escurecimento.
O SVG já contém toda a identidade visual.

### Branding

Utilizar exclusivamente `logo-login.svg`.

Configuração:
```css
max-width: 340px;
width: 100%;
height: auto;
object-fit: contain;
```

Nunca deformar. Nunca alterar cores. Nunca adicionar efeitos.
O tamanho do branding deve reproduzir o mockup.

### Card

Reproduzir exatamente.
Características:
- fundo branco
- bordas arredondadas
- sombra suave
- largura conforme especificação
- padding conforme especificação

Não improvisar medidas. Seguir o mockup.

### Campos

Utilizar os componentes existentes.
Seguir exatamente: altura, espaçamentos, labels, ícones, alinhamentos conforme a especificação.

### Botão

Utilizar o botão institucional.
Características:
- largura total
- altura conforme mockup
- mesma cor institucional
- hover suave
- transição discreta

Durante login:
- mostrar spinner
- texto "Entrando..."
- impedir múltiplos cliques

### Rodapé

Seguir exatamente a especificação.
Hierarquia:
```
Powered by ISA
↓
Utilizado pela Doce Cuidado Home Care
```
Sem logotipo da Doce Cuidado. Apenas texto.

### Responsividade

Desktop / Notebook / Tablet / Mobile.
A identidade visual deve permanecer consistente.
O card nunca poderá encostar nas bordas.

### Microinterações

Adicionar apenas animações discretas:
- Logo: fade + translateY
- Card: fade
- Botão: hover + focus

Nada chamativo.

### Não alterar

Não modificar: autenticação, Context, Hooks, Providers, Configuration Engine,
Rotas, Services, Validações. Somente UI.

### Fidelidade ao Design

Durante a implementação compare continuamente a interface com o arquivo `login-spec.png`.
Não faça aproximações quando o mockup definir claramente:
posição, tamanho, alinhamento, espaçamento, proporções.

O objetivo é obter uma reprodução visual praticamente idêntica.

### Critérios de aceite

A implementação será considerada concluída somente quando:
- [ ] A tela implementada for visualmente equivalente ao mockup
- [ ] O branding estiver perfeitamente proporcional
- [ ] O background SVG ocupar toda a tela sem distorção
- [ ] O card estiver alinhado exatamente como na especificação
- [ ] Tipografia, espaçamentos e hierarquia visual seguirem o documento
- [ ] A experiência transmitir a identidade de um software SaaS premium

### Validação obrigatória

Antes de concluir:
1. Comparar lado a lado a implementação com `login-spec.png`
2. Ajustar diferenças de: espaçamento, alinhamento, proporção, tamanho, tipografia
3. Anexar capturas de tela da implementação final
4. Informar quaisquer diferenças que não puderam ser reproduzidas tecnicamente e justificar cada uma delas

**Objetivo final:** a tela implementada deve parecer uma reprodução fiel da especificação
visual oficial do Salutis Care OS, e não apenas uma interpretação do layout.

---

## Assets necessários antes de usar este prompt

| Asset | Local | Status |
|-----------------------|------------------------------------------|-------------|
| `login-spec.png` | `apps/web/src/assets/branding/login-spec.png` | ✅ Pronto |
| `logo-login.svg` | `apps/web/src/assets/branding/logo-login.svg` | ✅ Pronto |
| `background-login.svg`| `apps/web/src/assets/branding/background-login.svg` | ✅ Pronto |

## Status da implementação atual

A tela de login (`apps/web/src/pages/LoginPage.jsx`) já está implementada
utilizando `background-login.svg` como fundo — a versão "sem background
SVG" descrita anteriormente neste documento não corresponde mais ao
código atual.
Especificações completas em:, `colors.md`, `typography.md`.

> **Estado atual do código.** Correção
> objetiva: os 3 assets antes marcados "Pendente"/com caminho antigo já
> existem no repositório em `apps/web/src/assets/branding/` e estão em uso
> por `LoginPage.jsx`/`LoginBrand.jsx`. Demais divergências entre este
> prompt (ex.: rodapé "Powered by ISA", ausência de desafio de
> segurança/captcha e de badge TLS) e a implementação atual de
> `LoginPage.jsx` (rodapé "Licenciado para {organização}", componente
> `SecurityChallenge`/Turnstile, badge "Conexão protegida por criptografia
> TLS 1.3") não foram alteradas aqui por envolverem decisão de
> negócio/produto sobre qual versão é a oficial — registradas como
> pendência para o PO.

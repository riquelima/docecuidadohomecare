# Login — Especificação de Arquitetura Visual

> Documento mestre do módulo `autenticacao`. Consolida a especificação visual e
> funcional oficial da tela de login do Salutis Care OS (paleta de cores,
> tipografia, espaçamentos, acessibilidade, interações/estados e critérios de
> aceite), anteriormente distribuída em 6 arquivos separados.

> **Estado atual do código.** A seção
> "Acessibilidade" foi conferida linha a linha contra
> `apps/web/src/pages/LoginPage.jsx` e permanece fiel (labels com
> `htmlFor`/`id`, `autoComplete`, `required`, `role="alert"` no erro,
> `aria-label`/`tabIndex={-1}` no botão de mostrar senha, `disabled`
> durante `loading`, `<form onSubmit>`). Foram identificadas divergências
> objetivas de conteúdo/layout entre este documento e a implementação
> atual (fundo com imagem `background-login.svg` em vez de gradiente CSS;
> rodapé "Licenciado para {organização}" em vez de "Powered by ISA" /
> "Utilizado pela Doce Cuidado Home Care"; presença de desafio de
> segurança `SecurityChallenge`/Turnstile e de badge "Conexão protegida
> por criptografia TLS 1.3" não descritos aqui; larguras/paddings
> diferentes dos listados nas tabelas de Espaçamentos). Por envolverem
> decisão de design/produto sobre qual versão é a oficial, os valores não
> foram sobrescritos aqui — registrados como pendência para o PO.

---

## Paleta de Cores

> Referência oficial para a tela de login do Salutis Care OS.

### Fundo

| Elemento | Valor |
|-------------------|------------------------------------------------|
| Gradiente de fundo | `linear-gradient(180deg, #FFFFFF 0%, #F7FAFC 55%, #F4F8FB 100%)` |

### Card

| Elemento | Token / Valor |
|-----------------|--------------------------------------|
| Background | `bg-card` (branco do tema) |
| Borda | `border-border` (1px, tema) |
| Sombra | `0 4px 28px rgba(0,0,0,0.07), 0 1px 6px rgba(0,0,0,0.04)` |

### Tipografia (cores)

| Elemento | Cor |
|----------------------------|------------------------------|
| Labels (Email / Senha) | `#374151` |
| Placeholder | `text-muted-foreground` |
| Erro | `text-destructive` |
| Fundo erro | `bg-destructive/10` |

### Botão principal

| Estado | Cor |
|-----------|--------------------------------------------------|
| Default | `bg-primary` (teal institucional do tema) |
| Hover | `hover:bg-primary/90` |
| Disabled | `opacity-50` |
| Texto | Branco |

### Rodapé

| Elemento | Cor |
|---------------------------------|------------------------------------|
| "Powered by ISA" | `text-muted-foreground/60` |
| "Utilizado pela Doce Cuidado" | `text-muted-foreground/40` |
| Logo Doce Cuidado | `opacity-50` |

### Identidade de marca (Salutis Care OS)

| Elemento | Cor hex | Uso |
|-----------------------|------------|------------------------------------------|
| Navy principal | `#1B3C6F` | Arco superior do símbolo S |
| Teal principal | `#48B0AB` | Arco inferior + cruz médica |
| Texto "Salutis Care OS" | `#2D6A6C` | Nome no logo SVG |
| Subtítulo slogan | `#7AACAD` | "INTELIGÊNCIA EM CUIDAR" no logo SVG |
| "powered by ISA" | `#BBBBBB` | Assinatura técnica no logo SVG |

---

## Tipografia

> Referência oficial para a tela de login do Salutis Care OS.

### Logo (SVG oficial)

| Elemento | Fonte | Peso | Tamanho relativo |
|------------------------|-----------------------------------------|------|------------------|
| "Salutis Care OS" | Segoe UI / Helvetica Neue / Arial | 600 | ~38px no SVG |
| "INTELIGÊNCIA EM CUIDAR" | Segoe UI / Helvetica Neue / Arial | 400 | ~11px · letter-spacing 3.5 |
| "powered by ISA" | Georgia / Times New Roman (serif) | 400 | ~15px · italic |

### Campos do formulário

| Elemento | Fonte | Peso | Tamanho | Cor |
|-------------------|-------------------|------|---------|---------------|
| Label (Email/Senha) | Herança do tema | 500 | 14px | `#374151` |
| Input (placeholder) | Herança do tema | 400 | 14px | muted |
| Input (valor) | Herança do tema | 400 | 14px | foreground |

### Botão

| Estado | Fonte | Peso | Tamanho |
|----------|-------------------|------|---------|
| Default | Herança do tema | 500 | 16px (text-base) |
| Loading | Herança do tema | 500 | 16px + ícone Loader2 |

### Rodapé

| Linha | Tamanho | Peso | Cor |
|-----------------------------------|---------|------|----------------------------|
| "Powered by ISA" | 11px | 500 | `text-muted-foreground/60` · tracking-wide |
| "Utilizado pela Doce Cuidado..." | 10px | 400 | `text-muted-foreground/40` |

### Nota sobre o logo

O logo oficial (`logo-salutis-care-os.svg`) contém toda a tipografia de branding
embutida no vetor. Nunca adicionar textos HTML abaixo ou em cima do logo —
toda a identidade textual já está na imagem.

---

## Espaçamentos e Layout

> Referência oficial para a tela de login do Salutis Care OS.

### Estrutura da página

```
┌─────────────────────────────────────┐
│ FUNDO GRADIENTE │
│ │
│ ┌─────────────────┐ │
│ │ LOGO (SVG) │ │ maxWidth: 375px
│ │ │ │ maxHeight: 212px
│ └─────────────────┘ │
│ ↓ 12px (mb-3) │
│ ┌─────────────────┐ │
│ │ CARD │ │ maxWidth: 560px
│ │ │ │ padding: 32px 40px (py-8 px-10)
│ │ [Email] │ │ height: 48px (h-12)
│ │ [Senha] │ │ height: 48px (h-12)
│ │ [Entrar] │ │ height: 48px (h-12)
│ └─────────────────┘ │
│ ↓ 20px (mt-5) │
│ ┌─────────────────┐ │
│ │ RODAPÉ │ │
│ │ Powered by ISA │ │
│ │ Utilizado... │ │
│ └─────────────────┘ │
│ │
└─────────────────────────────────────┘
```

### Valores exatos

| Elemento | Propriedade | Valor |
|----------------------------------|---------------------|--------------------|
| Container externo | padding top/bottom | `py-10` (40px) |
| Container externo | padding left/right | `px-4` (16px) |
| Wrapper interno | max-width | `560px` |
| Wrapper interno | margin-top | `-28px` (sobe o bloco) |
| Logo | max-width | `375px` |
| Logo | max-height | `212px` |
| Espaço logo → card | margin-bottom | `12px` (mb-3) |
| Card — padding horizontal | | `40px` (px-10) |
| Card — padding vertical | | `32px` (py-8) |
| Card — border-radius | | `16px` (rounded-2xl) |
| Espaçamento entre campos | gap | `20px` (space-y-5) |
| Altura dos inputs | height | `48px` (h-12) |
| Altura do botão | height | `48px` (h-12) |
| Espaço card → rodapé | margin-top | `20px` (mt-5) |
| Espaço interno rodapé | gap | `4px` (gap-1) |

### Responsividade

| Breakpoint | Comportamento |
|--------------|---------------------------------------------------------|
| Desktop | Layout completo, card 560px centrado |
| Notebook | Igual ao desktop, px-4 garante margem lateral |
| Tablet | Card ocupa ~90% da largura, logo se adapta ao max-width |
| Mobile | Card ocupa 100% - px-4, logo reduz proporcionalmente |

### Micro-animações (CSS keyframes)

| Elemento | Animação | Delay | Duração |
|------------|--------------------|---------|---------|
| Logo | fade-scale (↑8px) | 0ms | 250ms |
| Card | fade-up (↑8px) | 60ms | 220ms |
| Campo 1 | fade-up (↑8px) | 120ms | 200ms |
| Campo 2 | fade-up (↑8px) | 170ms | 200ms |
| Botão | fade-up (↑8px) | 220ms | 200ms |
| Rodapé | fade-up (↑8px) | 280ms | 200ms |

Todas as animações usam `ease-out` e `animation-fill-mode: both`.

---

## Acessibilidade

### Checklist de conformidade

| Item | Status | Implementação |
|-----------------------------------|--------|----------------------------------------|
| `lang="pt-BR"` no HTML | ✅ | `index.html` |
| `<title>` descritivo | ✅ | Helmet: "Login — Salutis Care OS" |
| `alt` no logo | ✅ | `alt={PLATFORM_NAME}` |
| `alt` no logo Doce Cuidado | ✅ | `alt={COMPANY_NAME}` |
| `htmlFor` + `id` nos campos | ✅ | `Label htmlFor="email"` / `id="email"` |
| `autoComplete` nos campos | ✅ | `email` e `current-password` |
| `required` nos campos | ✅ | Ambos os campos |
| `role="alert"` no erro | ✅ | `<div role="alert">` |
| `aria-label` no botão Eye | ✅ | "Mostrar senha" / "Ocultar senha" |
| `tabIndex={-1}` no botão Eye | ✅ | Não entra no fluxo de Tab |
| `disabled` no botão durante load | ✅ | `disabled={loading}` |
| Contraste mínimo AA (WCAG 2.1) | ✅ | Labels #374151 sobre fundo branco |
| Navegação por teclado | ✅ | Tab → Email → Senha → Entrar |
| Enter submete o formulário | ✅ | `<form onSubmit>` |

### Ordem de foco (Tab)

```
1. Email
2. Senha
3. Entrar (submit)
```

O botão Eye (mostrar/ocultar senha) tem `tabIndex={-1}` — não interrompe o fluxo.

### Padrões que NÃO devem ser violados

- ❌ Nunca remover o outline de foco (`:focus-visible`)
- ❌ Nunca usar apenas cor para transmitir erro (sempre acompanhar com texto)
- ❌ Nunca exibir mensagem técnica ao usuário (exception, stack trace)
- ❌ Nunca desabilitar `autoComplete` sem motivo justificado

---

## Interações e Estados

### Fluxo principal

```
Usuário acessa /login
 ↓
Página carrega com micro-animações (logo → card → campos → botão)
 ↓
Usuário preenche Email + Senha
 ↓
Clica em "Entrar"
 ↓
Botão muda para "Entrando..." + spinner (loading=true)
 ↓
 ┌────┴────┐
Sucesso Erro
 ↓ ↓
/dashboard Mensagem de erro aparece
 Botão volta ao estado normal
```

### Estados do botão

| Estado | Texto | Ícone | Disabled |
|-----------|-------------|------------------|----------|
| Default | Entrar | — | false |
| Loading | Entrando... | Loader2 (spin) | true |
| Erro | Entrar | — | false |

**Regra anti-duplo-clique:** `if (loading) return` no handleSubmit.

### Campo de senha

| Ação | Resultado |
|--------------------------|----------------------------------|
| Clique no ícone Eye | Alterna `type="password"` ↔ `type="text"` |
| Ícone `EyeOff` | Senha visível |
| Ícone `Eye` | Senha oculta |
| `tabIndex={-1}` no botão | Não entra no fluxo de Tab |

### Tratamento de erros

> **Atualizado em 08/08/2026 (S-005-FINAL-001).** Até esta data, `LoginPage.jsx`
> mostrava a mesma mensagem genérica para QUALQUER erro — inclusive falha de
> CAPTCHA ou servidor fora do ar — o que mascarou o incidente real do S-005
> (login bloqueado por `TURNSTILE_SECRET_KEY` ausente, exibido ao usuário como
> "senha incorreta"). A tabela abaixo reflete o comportamento corrigido, via
> `classifyLoginError()` em `apps/web/src/pages/loginErrorMessage.js`.

| Cenário | Mensagem exibida |
|---------------------------------------|----------------------------------------------------------------------------|
| Credenciais inválidas (status 400/401/403) | "Email ou senha incorretos. Tente novamente." |
| CAPTCHA recusado | "Não foi possível confirmar o desafio de segurança. Atualize a página e tente novamente." |
| Servidor inalcançável / erro de rede (status 0, abort, `TypeError`) | "Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente." |
| Erro do servidor (status ≥ 500) | "O servidor está indisponível no momento. Tente novamente em instantes." |
| Erro não classificado | "Não foi possível entrar. Tente novamente." |
| Campo vazio | Validação nativa do browser (`required`) |
| Email inválido | Validação nativa do browser (`type="email"`) |

**Regra de voz (inalterada):** nenhuma categoria acima expõe stack trace, exception ou mensagem técnica de baixo nível — apenas a causa em linguagem de usuário.

### Micro-animações na entrada

| Elemento | Animação | Delay | Duração |
|----------|-----------------------|--------|---------|
| Logo | fade-scale (↑10px) | 0ms | 250ms |
| Card | fade-up (↑8px) | 60ms | 220ms |
| Email | fade-up (↑8px) | 120ms | 200ms |
| Senha | fade-up (↑8px) | 170ms | 200ms |
| Botão | fade-up (↑8px) | 220ms | 200ms |
| Rodapé | fade-up (↑8px) | 280ms | 200ms |

Todas com `ease-out` e `animation-fill-mode: both`.
Sem re-trigger ao re-renderizar (animação é de entrada, não loop).

---

## Critérios de Aceite

> Uma tela está **aprovada** quando todos os itens abaixo estiverem ✅.

### Branding

- [ ] Logo nítido, sem distorção, sem pixelização
- [ ] Logo centralizado horizontalmente
- [ ] Logo com proporção preservada (`object-contain`)
- [ ] Logo acima do card (não dentro)
- [ ] Sem textos HTML duplicando o que já está no logo

### Layout

- [ ] Card com max-width ~560px
- [ ] Card centralizado na tela
- [ ] Card nunca encosta nas bordas em nenhum breakpoint
- [ ] Fundo com gradiente suave (não branco puro, não colorido)
- [ ] Espaçamento visual proporcional entre logo, card e rodapé

### Formulário

- [ ] Campo Email com altura 48px e ícone à esquerda
- [ ] Campo Senha com altura 48px, ícone à esquerda e toggle à direita
- [ ] Labels com font-weight 500, cor #374151
- [ ] Botão com altura 48px, cor institucional, largura 100%

### Interação

- [ ] Botão exibe "Entrando..." + spinner durante o loading
- [ ] Botão fica desabilitado durante o loading
- [ ] Duplo clique no botão não dispara duas requisições
- [ ] Mensagem de erro aparece abaixo dos campos (role="alert")
- [ ] Toggle de senha funciona corretamente
- [ ] Enter no campo de senha submete o formulário

### Rodapé

- [ ] "Powered by ISA" em destaque (linha 1)
- [ ] "Utilizado pela Doce Cuidado Home Care" em fonte menor (linha 2)
- [ ] Logo Doce Cuidado discreto ao lado do texto

### Animações

- [ ] Logo entra com fade + scale suave
- [ ] Card e campos entram com fade + slide sequencial
- [ ] Animações duram no máximo 300ms
- [ ] Sem piscadas ou flashes durante a carga

### Acessibilidade

- [ ] Navegação 100% por teclado (Tab → Enter)
- [ ] `aria-label` no botão Eye
- [ ] `role="alert"` no erro
- [ ] `lang="pt-BR"` no HTML
- [ ] Sem mensagens técnicas exibidas ao usuário

### Responsividade

- [ ] Desktop (1440px): layout completo ✅
- [ ] Notebook (1280px): layout completo ✅
- [ ] Tablet (768px): card reduz, logo se adapta ✅
- [ ] Mobile (375px): card 100% - margens, logo proporcional ✅


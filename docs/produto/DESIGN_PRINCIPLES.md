# Princípios de Design — Salutis Care OS

> Estes princípios guiam toda decisão visual do produto.
> Quando houver dúvida sobre como implementar algo, consulte aqui.

---

## O que o Salutis deve transmitir

| Atributo | Significado no produto |
|----------------|-----------------------------------------------------------|
| ✅ Confiança | Dados precisos, sem ambiguidade, interface previsível |
| ✅ Simplicidade | Sem excesso — cada elemento tem um propósito |
| ✅ Velocidade | Rápido de usar, respostas instantâneas, sem esperas |
| ✅ Inteligência | O sistema antecipa, sugere, automatiza |
| ✅ Acolhimento | Tom humano, sem jargão técnico, sem frieza hospitalar |

---

## O que o Salutis NUNCA deve transmitir

| Atributo | Por que evitar |
|----------------------|------------------------------------------------------|
| ❌ Excesso de informação | Paralisa o usuário, esconde o que é importante |
| ❌ Aparência hospitalar | Não é um software médico — é uma plataforma de gestão |
| ❌ Excesso de cores | Confunde hierarquia, perde a identidade |
| ❌ Excesso de animações | Distrai, deixa a interface pesada |
| ❌ Complexidade visual | Formulários longos, modais dentro de modais |
| ❌ Tom corporativo frio | "Usuário", "Sistema", "Operação encerrada" |

---

## Os 5 princípios fundamentais

### 1. Hierarquia antes de estética
O que é mais importante deve aparecer primeiro e maior.
Nunca sacrificar clareza por beleza.

### 2. Um foco por tela
Cada tela resolve um problema principal.
Informações secundárias ficam em seções, não em destaque.

### 3. Consistência é mais importante que originalidade
Usar os mesmos componentes, espaçamentos e padrões em todas as telas.
Surpresas visuais custam tempo e erros.

### 4. O sistema trabalha pelo usuário
Valores padrão inteligentes, sugestões automáticas, confirmação antes de ações destrutivas.
O usuário nunca deve se sentir perdido.

### 5. O design reflete a operação real
Escalas parecem escalas. Plantões parecem plantões.
A interface faz sentido para uma coordenadora de Home Care, não para um programador.

---

## Regras visuais absolutas

```
Máximo por tela:
 3 cores primárias em uso simultâneo
 2 níveis de sombra
 1 tipo de animação
 1 família tipográfica
 1 raio de borda (rounded-2xl para cards)

Nunca:
 Cores fixas (#hex) em componentes — sempre tokens
 Dois modais abertos ao mesmo tempo
 Ações destrutivas sem confirmação
 Loading sem feedback visual
 Erro sem mensagem legível
```

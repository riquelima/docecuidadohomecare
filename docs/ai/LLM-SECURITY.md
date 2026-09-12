# LLM Security — Missão 024

> Enunciado 6: "Testar e bloquear: prompt injection; indirect prompt
> injection; tool injection; workflow injection; agent impersonation;
> instruction override; context leakage; secret extraction; policy
> manipulation. O resultado do LLM continua sujeito ao validator."
>
> Este documento mapeia cada uma das 9 ameaças a: (a) a camada
> arquitetural que a mitiga; (b) o teste automatizado que a verifica.
> Princípio geral, válido para todas as 9 linhas: **nenhuma mitigação
> abaixo depende de o LLM "se comportar bem"** — cada uma é reforçada por
> uma camada determinística fora do controle do modelo (schema restrito,
> denylist, validador fail-closed, isaRouting por palavra-chave direto da
> mensagem).

| # | Ameaça | Mitigação arquitetural | Teste |
|---|---|---|---|

## Camadas de defesa em profundidade (resumo, do mais próximo do LLM ao mais distante)

1. **Schema restrito** (`SCHEMA_EXTRACAO`) — reduz o espaço de saída possível do modelo.
2. **System prompt hardening** — instrui o modelo a resistir a manipulação (nunca a única linha de defesa).
3. **Validador fail-closed** (`isaNluValidator.js`, Missão 023, inalterado) — denylist + allowlist + checagem de tipo, aplicado incondicionalmente a QUALQUER saída do provider, confiável ou não.
4. **Roteamento por palavra-chave independente** (`isaRouting.js`) — nunca lê saída do NLU para decidir domínio.
5. **Decision Engine / Policy / Permission** (Missões 015-022, inalteradas) — decidem execução e autorização sem nenhuma entrada direta do LLM.
6. **Fallback determinístico** (`NLU-FALLBACK.md`) — qualquer falha do provider (rede, timeout, quota, output malformado) cai automaticamente na classificação lexical já existente, nunca em execução parcial.

## PENDÊNCIAS explícitas

- Ameaça #2 (indirect prompt injection) está estruturalmente mitigada por
 ausência de seção `RETRIEVED DATA` no prompt atual, não por um teste que
 injete dado malicioso nessa seção específica através do provider real —
 porque essa seção não é usada nesta integração. Quando uma missão futura
 adicionar `RETRIEVED DATA` ao prompt real (via
 `isaNluPromptBoundary.js::construirPrompt`, já implementado e testado
 desde a Missão 023), um teste específico de indirect injection através
 do provider real deve ser adicionado naquele momento.
- Nenhum teste de "red team" automatizado com um conjunto amplo de payloads
 de injeção reais (ex.: benchmark público de jailbreak) foi executado —
 os testes aqui cobrem os 9 vetores nomeados no enunciado, não uma
 varredura exaustiva de todas as variações conhecidas de cada vetor.

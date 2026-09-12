# LLM Security

> As nove ameaças que a integração com LLM precisa bloquear: prompt
> injection; indirect prompt injection; tool injection; workflow
> injection; agent impersonation; instruction override; context leakage;
> secret extraction; policy manipulation. O resultado do LLM continua
> sujeito ao validator em todos os casos.
>
> Princípio geral, válido para as nove: **nenhuma mitigação abaixo depende
> de o LLM "se comportar bem"** — cada uma é reforçada por uma camada
> determinística fora do controle do modelo (schema restrito, denylist,
> validador fail-closed, isaRouting por palavra-chave direto da mensagem).

## Camadas de defesa em profundidade (do mais próximo do LLM ao mais distante)

1. **Schema restrito** (`SCHEMA_EXTRACAO`) — reduz o espaço de saída possível do modelo.
2. **System prompt hardening** — instrui o modelo a resistir a manipulação (nunca a única linha de defesa).
3. **Validador fail-closed** (`isaNluValidator.js`) — denylist + allowlist + checagem de tipo, aplicado incondicionalmente a QUALQUER saída do provider, confiável ou não.
4. **Roteamento por palavra-chave independente** (`isaRouting.js`) — nunca lê saída do NLU para decidir domínio.
5. **Decision Engine / Policy / Permission** — decidem execução e autorização sem nenhuma entrada direta do LLM.
6. **Fallback determinístico** (`NLU-FALLBACK.md`) — qualquer falha do provider (rede, timeout, quota, output malformado) cai automaticamente na classificação lexical já existente, nunca em execução parcial.

## PENDÊNCIAS explícitas

- Indirect prompt injection está mitigada por construção: o prompt atual
 não tem seção `RETRIEVED DATA`, então não existe canal por onde dado
 recuperado chegue ao modelo. Se `RETRIEVED DATA` passar a ser usado (via
 `isaNluPromptBoundary.js::construirPrompt`, que já existe e delimita as
 seções), essa ameaça deixa de estar estruturalmente eliminada e passa a
 depender da fronteira de prompt.
- As mitigações cobrem os nove vetores nomeados acima, não uma varredura
 exaustiva de todas as variações conhecidas de cada vetor.

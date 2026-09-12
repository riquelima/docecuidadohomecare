# Base Zero — Colapso do Histórico de Versões da Plataforma Documental

> Mudança de decisão arquitetural, conforme instruído: a Plataforma Documental passa a ser tratada como Base Zero — sem ambiente de produção anterior a preservar. O backup pré-reset serviu apenas como fonte de leitura do conteúdo final aprovado; o histórico de desenvolvimento anterior foi removido.

## Templates atualizados
**56/56** — todos os templates da biblioteca (55 `publicado` + 1 `arquivado`, preservados fielmente como estavam).

## Total de versões removidas
**236** — todo o histórico anterior de `sdp_template_versoes` (Lote 1: 28 + Ondas 2–4: 208).

## Total de versões finais criadas
**56** — exatamente 1 versão (v1) por template, com o mesmo conteúdo (`arvore`) que cada template já tinha (nenhum conteúdo reconstruído, recriado ou sintetizado — apenas o histórico de revisões anteriores foi descartado).

## Validações executadas
- **Integridade byte a byte dos campos imutáveis**: `registry_id`, `codigo`, `nome`, `categoria`, `estado`, `versao_dds`, `arvore`, `componentes`, `placeholders`, `permissoes`, `autor`, `criado_em`, `atualizado_em` — 0 divergências em nenhum dos 56 templates; apenas `versao_atual` mudou (para `1`, em todos).
- **Byte-identidade de cada nova versão v1** contra a `arvore` atual do respectivo template — 56/56 idênticas.
- **`PRAGMA integrity_check`**: `ok`, antes e depois da escrita.
- **Hash-diff por tabela** (78 tabelas comparadas): escopo da mudança confirmado como exatamente `sdp_templates`, `sdp_template_versoes` e `_migrations` (a 3ª só pela linha de bookkeeping da migration 164) — nenhuma outra tabela (incluindo `users`, `organization_settings`, `_collections`, e todas as tabelas de negócio) foi tocada. *(Uma primeira tentativa de hash-diff havia acusado, incorretamente, dezenas de tabelas "alteradas" — investigado antes de prosseguir: era um falso positivo do script de comparação, não uma divergência real. Corrigido e reexecutado com sucesso antes de qualquer escrita em produção.)*
- **Migration de auditoria** `1782900750_164_base_zero_colapso_historico_versoes.js` criada, com `down()` explicitamente documentado como não-reversível por design (o objetivo da mudança é justamente descartar o histórico) — validada por checagem de sintaxe (parser real do Node) e por dry-run funcional com `app`/`Record` mockados, cobrindo inclusive o caso idempotente (template já colapsado → nenhuma operação).
- **Backup de segurança** `backups_pre_reset/FASE6_BASEZERO_data_backup_pre_migration_20260723.db`, hash-verificado idêntico ao `data.db` real antes da escrita.
- **Pipeline completo revalidado com código de produção real** (não simulado — mesma técnica da Validação 2 do Lote 1, contra o código de produção):
 - **Registry**: 56/56 templates hidratam corretamente; 56/56 com histórico de exatamente 1 versão (`versao: 1`); 56/56 com `versaoAtual === 1`.
 - **Publisher** (gate de estado): 55 `publicado` + 1 `arquivado` — idêntico ao estado anterior.
 - **Document Center** (`templatesAtivos`): 55/56 visíveis (arquivado corretamente oculto).
 - **Gerar Documento**: amostra de 8 templates publicados testada via `SDP.generate` real — todos corretamente rejeitados por `ERR_BRAND_AUSENTE` (nenhuma marca/tema de empresa foi fornecido neste teste isolado, propositalmente sem dado de organização) — confirma que o *gate* de marca (endurecido na Fase 6) continua ativo e funcional após a mudança; não é uma regressão, é o comportamento fail-closed esperado sem `marca` no teste.

## Confirmação
**Todos os 56 templates iniciam oficialmente na versão 1.** Verificado tanto diretamente no banco (`versao_atual` distinto = `[(1, 56)]`; `versao` distinto em `sdp_template_versoes` = `[(1, 56)]`; cada template com exatamente 1 linha de versão) quanto pelo Registry real hidratado em memória (`historico.length === 1 && historico[0].versao === 1` e `versaoAtual === 1` para 56/56).

---

Nenhuma alteração estrutural foi feita: nenhuma coluna, tabela, regra de acesso, componente, DDS ou motor de renderização foi tocado — apenas dados (`sdp_templates.versao_atual` e o conteúdo de `sdp_template_versoes`), exatamente conforme especificado.

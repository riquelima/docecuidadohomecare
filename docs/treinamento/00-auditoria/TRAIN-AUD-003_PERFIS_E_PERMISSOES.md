# TRAIN-AUD-003 — Perfis, Permissões e Responsabilidades

| | |
|---|---|
| **Código / Versão / Data** | TRAIN-AUD-003 · 1.0.0 · 21/08/2026 |
| **Fontes** | `apps/web/src/lib/permissions.js` (fonte única de autorização por módulo) · `apps/web/src/lib/roles.js` (`ROUTE_ROLES`, acesso por rota) · migration 019 (regras de API) · GL-002 §8 (verificação com dados reais) |

## 1. Os 8 perfis do sistema (descrições oficiais)

| Perfil (código) | Rótulo | Descrição oficial (exibida em Configurações → Usuários) |
|---|---|---|
| `admin` | Administrador | Acesso total ao sistema, incluindo usuários, configurações, backup e todas as operações. |
| `financeiro` | Financeiro | Acessa pagamentos, adiantamentos, despesas, recebimentos, fluxo de caixa e relatórios. Sem acesso a escalas ou configurações. |
| `coordenacao` | Coordenação | Gestão operacional completa: escalas, pacientes, alertas, pendências e profissionais. Leitura financeira sem escrita. Também supervisiona o Pipeline Comercial (decisão registrada em permissions.js). |
| `enfermagem` | Enfermagem | Gestão de planos assistenciais, eventos e agenda clínica. Leitura de pacientes e profissionais. |
| `comercial` | Comercial | Gestão de propostas comerciais e criação de novos pacientes a partir de conversão de proposta. CRM de Leads completo. |
| `rh` | RH | Gestão de profissionais, documentos e módulo de RH. Sem acesso financeiro. |
| `cuidador` | Profissional | Acesso ao dashboard. Módulo específico do profissional em desenvolvimento para versão futura. |
| `visualizacao` | Visualização | Somente leitura — pacientes, dashboard e CRM. Sem dados financeiros, escalas ou configurações. |

## 2. Matriz módulo funcional × ação (fonte única: `PERMISSIONS`)

Ações: **T** = total (ler/criar/editar/excluir) · **E** = escrever sem excluir · **L** = só leitura · — = sem acesso.

| Módulo funcional | admin | financeiro | coordenacao | enfermagem | comercial | rh | cuidador | visualizacao |
|---|---|---|---|---|---|---|---|---|
| Configurações | T | — | — | — | — | — | — | — |
| Financeiro | T | T | L | — | — | — | — | — |
| Operacional (escalas, atendimentos, alertas, pendências) | T | L | T | L | — | — | — | — |
| Pacientes | T | L | T | L | E | L | — | L |
| Cuidadoras/Profissionais | T | L | T | L | — | T | — | — |
| Comercial (propostas/contratos) | T | L | L | L | T | — | — | — |
| Assistencial (PAD, eventos, agenda) | T | L | L | T | L | — | — | — |
| RH | T | L | L | L | — | T | — | — |
| Relatórios | T | T | L | L | — | — | — | — |
| Dashboard | T | L | L | L | L | L | L | L |
| CRM (Leads) | T | L | T | — | T | — | — | L |

## 3. Acesso por rota (fonte: `ROUTE_ROLES` — admin sempre acessa tudo)

| Rota | Perfis com acesso |
|---|---|
| `/configuracoes` · `/financeiro-config` · `/saude-sistema` | admin |
| `/pendencias` · `/alertas` · `/escala` | admin, coordenacao |
| `/eventos-assistenciais` · `/plano-assistencial` | admin, coordenacao, enfermagem |
| `/leads` | admin, coordenacao, comercial, financeiro, visualizacao |
| `/propostas` · `/contratos` | admin, coordenacao, comercial |
| `/adiantamentos` · `/despesas` · `/fluxo-caixa` | admin, financeiro |
| `/pagamentos` · `/recebimentos` · `/competencias` · `/conferencia-competencia` · `/historico` · `/relatorios` | admin, financeiro, coordenacao |
| `/cuidadoras` | admin, coordenacao, rh |
| `/documentos-central` (+`?gerar=1`, `/todos`) · `/document-studio` | admin, financeiro, coordenacao, rh, comercial, enfermagem |
| `/documentos-central/anexos` · `/biblioteca-componentes` | admin, coordenacao, rh |
| `/pacientes` | admin, coordenacao, financeiro, enfermagem, comercial, rh, visualizacao |
| `/dashboard` | todos os 8 perfis |

Regra de fallback documentada no código: rota **não mapeada** é acessível a qualquer
autenticado (SEC-006 — mudança para fail-closed aguarda decisão do PO). Dentro de
"Modelos" (`/document-studio`), o que cada perfil pode fazer vem de
`capacidadesModelos()`: **gestão completa** (criar/editar/versionar/publicar/arquivar)
= admin, coordenacao, rh; **ver histórico de versões** = + financeiro, comercial;
**preview/gerar exemplo** = + enfermagem.

## 4. Divergências conhecidas (GL-002 §8 — o treinamento não deve prometer o contrário)

- **Leitura mais permissiva que a matriz** em algumas coleções (ex.: `visualizacao`
 lê cuidadoras/atendimentos/alertas/propostas/planos via API; todos leem
 `company_settings`) — GL002-SEC-001, aberto.
- **Leitura mais restritiva que a matriz**: `enfermagem` não consegue ler
 propostas/contratos e `comercial` não lê contratos/planos pela API — telas podem
 abrir **vazias** para esses perfis (GL002-SEC-004). O treinamento orienta: se uma
 tela permitida abrir vazia, confirmar com o administrador (não é "falta de dados").
- `coordenacao` consegue criar/editar propostas pela API (matriz diz leitura) —
 GL002-SEC-003.
- Escrita e escalonamento de privilégio estão corretos e testados (47/48 e 54/56;
 role-guard server-side impede auto-promoção a admin).

## 5. Responsabilidades por perfil (base das trilhas)

| Perfil | Responsabilidades no processo | Trilha |
|---|---|---|
| admin | Governança do sistema: usuários, parâmetros, backup, saúde de dados, auditoria; visão integral | TRAIN-ADM + TRAIN-GES |
| comercial | Da captação do Lead à ativação do contrato; documentos comerciais | TRAIN-COM |
| coordenacao | Operação diária: pacientes, profissionais, escala, cobertura, pendências/alertas; supervisão do CRM; leitura financeira | TRAIN-OPS (+ TRAIN-COM 01–04 leitura) |
| enfermagem | PAD e Reabilitação (eventos/agenda); leitura operacional | TRAIN-ASS |
| financeiro | Configuração financeira → competências → conferência → fechamento → recebimentos/pagamentos → fluxo de caixa; relatórios | TRAIN-FIN |
| rh | Cadastro e documentos de profissionais; modelos documentais | TRAIN-RH |
| visualizacao | Consulta (dashboard, pacientes, leads) | TRAIN-GES (leitura) |
| cuidador | Dashboard (até o módulo próprio existir) | nota no Onboarding |

**Boas práticas ensinadas em Governança (todas as trilhas):** nunca compartilhar
credenciais; cada colaborador tem seu usuário nominal (trilha de auditoria);
princípio do menor privilégio (pedir o perfil da função, não admin); dados de
pacientes são dados sensíveis (LGPD) — ver TRAIN-ONB-03.

# ADR_INDEX.md — Catálogo de Decisões Arquiteturais

> Criado pela EPIC-ARCH-001 (2026-07-04). Relaciona cada decisão
> arquitetural importante ao documento onde foi formalmente registrada e
> às EPICs/TASKs que a implementaram. Três séries coexistem no projeto:
> `DA-xxx` (`docs/governanca/DECISOES_ARQUITETURAIS.md`), `DEC-xxx`
>, e decisões registradas apenas dentro
> de relatórios de EPIC/TASK (sem numeração formal até este índice —
> numeradas aqui como `ADR-Dxxx` por conveniência de referência).

## Decisões formais — série ADR (docs/architecture/ADR-*.md)

| ID | Decisão | Data | Status |
|---|---|---|---|
| ADR-001 | Configuration Engine como padrão oficial para toda configuração do sistema | 2026-07-09 | ✅ Aceito |
| ADR-008 | Biblioteca Corporativa Documental como fonte única de componentes documentais reutilizáveis da plataforma (Propostas, Contratos, Aditivos, Distratos, Atas, PAD, Evoluções, Relatórios, RH, Financeiro, Administrativo, ISA) — nenhum Template novo deve conter conteúdo reutilizável exclusivo; DocumentEngine, placeholderResolver e versionamento do Documento Vivo permanecem inalterados | 2026-07-12 | ✅ Aceito |
| ADR-009 | Depreciação do workflow APROVACAO_SIMULACAO (WF-020) — dormante e paralelo ao caminho oficial GERAR_PROPOSTA_RASCUNHO (mapeamento: zero chamadores/eventos/testes). Rev. 2: código PRESERVADO até o pós-Go-Live com `deprecated: true`, porém FORA do fluxo ativo (sem entrada em WORKFLOW_DEFINITIONS → executar devolve WFE001); `simulacaoService` preservado para a evolução multi-cenários (C2) | 2026-07-13 | ✅ Aceito (Rev. 2) |
| ADR-010 | Layout Resolution — único caminho de leitura agregada de layouts (`DocumentEngine.verificarLayouts` → `LayoutService` [cache TTL + dedupe] → `LayoutRepository` → `layoutsDocumentoService` → PocketBase); único validador (`avaliarLayout`, função pura); única invalidação (`DocumentEngine.invalidateLayouts`); exceções expressamente aceitas de acesso direto ao DAL: `layoutsDocumentoService.js` e `TemplateFormModal.jsx` (dropdown administrativo). Elimina a classe de bug do alerta intermitente "Configuração documental inconsistente" (side effect de import + cache sem dono) | 2026-07-13 | ✅ Aceito |
| ADR-DS-001 | Decisões para início da Component Library v1.0 — nomenclatura das cores de texto (D1), decomposição da escala tipográfica (D2), namespace aditivo `ds-*` no Tailwind com proibição de sobrescrever escala nativa (D3), precedência Turno 4 > Turno 3 (D4), IBM Plex no import existente (D5), dois modos oficiais de operação — Institucional literal e White-label derivado opt-in (D6), `neutral-200/300` reutilizando os cinzas estruturais (D7), escopo fechado da Fase 0 (D8) e versionamento dos tokens com ADR obrigatório para qualquer alteração (D21). Série própria do Design System, numeração independente | 2026-07-26 | ✅ Aceito |
| ADR-DS-002 | Theme Global como editor oficial de Design Tokens — reinterpretação do Princípio 7 (D22), três camadas de token com o Theme Global atuando só sobre a camada de componentes (D23), validação em semáforo sem bloqueio e com a decisão final do administrador (D24), definição congelada × valor configurável (D25), ponte declarativa legado↔DS (D26), semânticos sem campo novo (D27), Header/Sidebar migrados em fase posterior (D28). Reverte D13. Emenda ADR-DS-001 | 2026-07-26 | ✅ Aceito |
| ADR-DS-003 | Escala categórica e evolução pós-Wave 1 — vocabulário categórico independente dos cinco papéis semânticos, ordinal de oito degraus, fixo entre tenants e materializado na quinta forma da família Badges, `Tag` (D38); `Card.Header` ganha `description` como segunda forma alternativa, sem tocar na faixa de 36 do cabeçalho simples (D39); `Button.attention` **recusado** — `tone` e `variant` são eixos distintos por D37, e restaurar backup é `danger`, não âmbar (D40); `Badge` aceita ícone decorativo `aria-hidden`, opcional e MINOR (D41). `category` entra como quarto qualificador pelo caminho que D37 previa. Emendas E-03, E-04 e a proposta E-05 (`actions` no plural, **não implementada** por falta de uso medido). Emenda ADR-DS-002 | 2026-07-27 | ✅ Aceito |
| ADR-DS-004 | Família Select — **um select é um campo**: o controle não tem token, classe nem componente de casca próprios, reusa `INVOLUCRO_BASE`/`classesDoCampo`/`resolverEstado` da família Campos, e por isso nasce integrado ao Theme Global sem campo novo no editor (D42); listbox custom em vez de `<select>` nativo, porque `emptyState`/`loadingState`/`description` não cabem num `<option>` — **Searchable Select recusado**, busca no painel é `Autocomplete`, família e fase próprias (D43); infraestrutura de abertura é um hook **interno** que deliberadamente não usa portal, não prende foco e não posiciona no viewport — tudo isso é Overlay/Fase 9 (D44); `loading` não bloqueia a abertura, divergindo do `Input` de propósito (D45); `helpText` só existe fora de um `Field` (D46); painel em `div` porque `ul`/`li` conflitava com `role="group"` no axe (D47); CT-DS-02 aprende `cursor` — ampliação, nunca exceção, conforme D34 (D48). Antecipa `Select` da Fase 10 para a 7 por ser o bloqueador mais frequente do ERP. Emenda ADR-DS-002 · D23 | 2026-07-28 | ✅ Aceito |
| ADR-DS-005 | Infraestrutura de Overlay — paga a dívida declarada em ADR-DS-004 · D44, motivada por um caso REAL da Wave 3 (Select dentro de NodeView do TipTap, onde o painel virava conteúdo `contenteditable`). Sete módulos **inteiramente internos**: nenhum sai por `index.js` nem por `internal.js`, e a superfície pública continua em 51 exports (D49) — publicar portal criaria uma segunda maneira de fazer overlay no produto. Contêiner de portal único no `<body>`, e **a ordem do DOM decide o empilhamento** em vez de aritmética de z-index, que inventaria valores que a Fundação não tem (D50). Pilha existe só para decidir quem consome `Esc` (D51). O portal CRIA um defeito de descarte — a camada deixa de ser descendente da âncora, e um clique nela vira "clique fora" —, e é por isso que descarte virou infraestrutura em vez de ficar por componente (D52). Devolução de foco **não é armadilha de foco**: só age se o foco ficou órfão (D53). Bloqueio de rolagem existe e nenhuma camada de hoje usa — dropdown não prende página; é contador, não booleano (D54). Posicionamento faz ancorar, inverter e seguir, e nada além (D55). `useListbox` devolveu tudo que não era comportamento de lista (D56). Zero tokens e zero exports novos | 2026-07-28 | ✅ Aceito |
| ADR-DS-006 | Família Dialog — primeira a consumir a infraestrutura de camada da Fase 8; NÃO tem infraestrutura própria, só a armadilha de foco, que é propriedade do que é modal (D57). API composta de nove componentes, com `Dialog.Trigger` e `Dialog.Close` clonando o filho para o botão continuar sendo o do Design System (D58). **Modal fecha no PRÓPRIO VÉU**, não em qualquer coisa fora do painel — decisão vinda de defeito real: um Select legado (Radix) dentro de um diálogo renderiza no portal dele, e a regra genérica fechava o diálogo antes da escolha (D59). As cinco larguras são as do `BaseModal.SIZE_MAP` já em produção, para a migração não mudar nenhum modal (D60). Véu e palco são irmãos, senão o diálogo herda a opacidade (D61). `aria-describedby` só quando há descrição, registrada em efeito para sobreviver ao StrictMode (D62). `BaseModal` reescrito por dentro com a API intacta — migra ~50 telas numa alteração de um arquivo, com o X explícito porque o Radix o desenhava sozinho (D63). 51 → 60 exports, todos aditivos | 2026-07-28 | ✅ Aceito |
| [ADR-DS-007](../design-system/adrs/ADR-DS-007-Convencao-Tipografica.md) | Convenção tipográfica na Fundação — a capitalização do texto exibido passa a ser regra do sistema, com régua por PAPEL: Title Case para o que **nomeia** (rótulo, título, cabeçalho, menu), Sentence case para o que **manda** (botão e `aria-label`), CAIXA ALTA só onde o texto **é o dado** (`Badge`, `Counter` — exceção em lista de um item, herdada de E-01). Nasce de três defeitos com a mesma raiz: o sistema tinha regra para a FORMA do texto (`*.classes.js`) e nenhuma para o CONTEÚDO, então cada tela decidia sozinha. Três exceções permanentes acompanham a régua para que ela não recuse o que manda escrever — siglas intactas, palavras de ligação minúsculas fora da primeira posição, e frase de apoio (parêntese/dois-pontos/travessão) fora do julgamento de título. Verificada por varredura estática do ERP a cada execução, com casos-espelho das três exceções. **Descartadas:** convenção única (transformaria todo botão em nome de relatório) e normalização em tempo de execução (esconderia o texto real do código). 133 textos normalizados; zero tokens e zero exports novos | 2026-07-28 | ✅ Aceito |
| ADR-DS-008 · ADR-DS-009 · ADR-DS-010 | *(gap de indexação encontrado nesta atualização — 2026-07-30: os três arquivos já existem em `docs/design/ADR_DS_00{8,9,10}_*.md` — DatePicker Overlay, Currency Máscara Não-Live, Controles Nativos sem Radix — mas nunca tinham sido catalogados aqui. Fora do escopo desta atualização (que só registra a ADR-DS-011 pedida); recomenda-se indexar os três numa próxima revisão deste catálogo.)* | 2026-07-29 | ⚠️ Não indexado até 2026-07-30 |
| [ADR-DS-011](../design-system/adrs/ADR_DS_011_FIELD_MODALFIELD_CONVENCAO.md) | `Field` (Design System) é o padrão único de rótulo de formulário — geral, página, filtro, e também Modal/Dialog/Drawer/Wizard/Stepper. `ModalField` (`components/BaseModal.jsx`) é reclassificado como wrapper **legado de escopo fechado**, mantido apenas nos 7 arquivos do cluster Lead/Proposta/Contrato/Aditivo que já o usavam (correção de acessibilidade pontual de 2026-07-27) — nenhum arquivo novo deve importá-lo. Hipótese inicial ("ModalField para todo Modal/Dialog/Wizard") **refutada** por levantamento real de uso (17 arquivos usam `Field` diretamente dentro de `BaseModal` contra 7 com `ModalField`; todo Wizard real do app usa `Field`; a Wave 7 já tinha migrado `LeadFollowupModal.jsx` de `ModalField` para `Field`, na mesma direção desta decisão). Migração por domínio funcional (Comercial concluído) passa a aplicar `Field` por padrão, sem reavaliação arquivo a arquivo. Zero alteração de API pública | 2026-07-30 | ✅ Aceito |
| ADR-011 | WizardLayout como padrão oficial de fluxos multi-etapa — generaliza o padrão já em produção do `VisitaTecnicaWizard.jsx` (não reinventa), construído sobre `BaseModal` (nova prop aditiva `fixedHeight`, default `false`, zero regressão nos demais modais) para a variante em modal, e equivalente ao padrão atual para a variante em tela cheia. `LeadFormModal.jsx` é a primeira implementação de referência (Fase 1); demais telas com abas ficam catalogadas, não migradas. Ver `WIZARD_DESIGN_SYSTEM.md` e `DEC-007` (adiamento da modelagem Pessoa/papéis) | 2026-07-14 | ✅ Aceito (arquitetura; implementação pendente de execução) |

## Decisões formais — série ADR · Document Platform / SDP (docs/architecture/document-platform/13_ADR/ADR-*.md)

> Série distinta da anterior — mesma convenção de nome `ADR-xxx`, numeração e pasta próprias, específicas da Salutis Document Platform (SDP). O mapa completo desta série (ADR-001 a ADR-020) já vive em `document-platform/ARCHITECTURE_OVERVIEW.md` §7; este índice central passa a rastreá-la a partir da ADR-021, por ser a primeira com efeito de roadmap/governança de produto, além da própria arquitetura da SDP.
>
> **Observação:** a série de ADRs da Salutis Document Platform possui numeração independente da série corporativa catalogada na tabela anterior (`docs/architecture/ADR-*.md`). Embora ambas utilizem o prefixo `ADR-`, tratam de domínios arquiteturais distintos e são mantidas separadamente — por desenho, não por lacuna de organização — para evitar conflito histórico de numeração e de governança entre os dois domínios.

| ID | Decisão | Data | Status |
|---|---|---|---|
| ADR-021 | Roadmap Pós-Cutover — formaliza a sequência `SDP Cutover Final → EPIC-021 (Document Studio Activation) → EPIC-022 (SDP Generator Migration) → EPIC-023 (Legacy Removal)`, com objetivo, não-objetivo e critério de saída (gate) explícito entre cada etapa; nenhuma etapa avança sem o gate da anterior verificado e documentado | 2026-07-22 | ✅ Aceito |

## Decisões formais — série ADR-LIFECYCLE (ciclo de vida de atendimentos, raiz do repositório)

> Série própria, fora de `docs/architecture/ADR-*.md` — nasceu de OPS-LIFECYCLE-001/BPS-ENC-001 (07/08/2026) e ainda não foi movida fisicamente para dentro de `docs/` (ver `MODULE_INDEX.md`, nota sobre migração pendente). Adicionada a este índice em 08/08/2026 (GO-LIVE-READINESS-001, Etapa 5 — Sincronização de Governança) para eliminar a divergência de o documento existir e nunca ter sido catalogado aqui.

| ID | Decisão | Data | Status |
|---|---|---|---|
| ADR-LIFECYCLE-001 | **`atendimentos.estado` como fonte única de verdade do ciclo de vida do atendimento** (6 valores oficiais, vocabulário formal) — unifica as duas rotas paralelas de estado que existiam antes (campo legado `status` e verificações ad-hoc espalhadas pelo código). Religa `OperationalStateEngine`, Competência (`_atendimentoCancelado`), Domain Events, Timeline/Auditoria em todas as transições, e introduz duas capacidades de negócio novas: cancelamento avulso de atendimento e encerramento manual. Backfill de atendimentos históricos executado; 38 cenários novos + regressão real-integração e mockada sem regressão nova | 2026-08-07 | ✅ Aceito e implementado (`RELATORIO_FINAL_ADR-LIFECYCLE-001_2026-08-07.md`) |

## Decisões formais — série DA (docs/governanca/DECISOES_ARQUITETURAIS.md)

| ID | Decisão | Data | Status |
|---|---|---|---|
| DA-001 | Nome oficial da plataforma: **Salutis Care OS** | 2026-06-22 | Aprovado |
| DA-002 | IA oficial definida como **ISA** (Inteligência Salutis Assistencial) | 2026-06-22 | Aprovado |
| DA-003 | Versionamento obrigatório via Git e GitHub | 2026-06-22 | Aprovado |
| DA-004 | Toda alteração estrutural deve ser registrada em CHANGELOG | 2026-06-22 | Aprovado |

## Decisões formais — série DEC (docs/engineering/DECISIONS.md)

| ID | Decisão | Data | Implementada em |
|---|---|---|---|
| DEC-003 | Política de Persistência: falha deve ser visível, nunca mascarada por salvamento parcial (nenhum fallback de segunda tentativa que esconda erro real) | 2026-07-03 | BUG-003 (`PacienteFormModal.jsx`) |
| DEC-004 | Fonte oficial dos valores históricos em cálculos financeiros: sempre o snapshot do Atendimento, nunca o cadastro ao vivo da cuidadora | 2026-07-03 | BUG-004 (`useAdiantamentos.js`), consolidada depois por TASK-PAG-001/002/003 |
| DEC-007 | Modelagem "Pessoa com papéis" adiada; solução intermediária de busca por pessoa conhecida no Wizard de Leads, sem nova collection | 2026-07-14 | `WIZARD_DESIGN_SYSTEM.md` (ADR-011) |
| DEC-008 | Wizard Design System Fase 3 — 9 abstrações candidatas (Provider/Context, Strategy, Sidebar por seções, StorageAdapter de servidor, Step Definition rica, Registry, Lifecycle, Event Bus, Analytics) avaliadas e adiadas: nenhuma tinha 2+ consumidores reais hoje | 2026-07-14 | `WIZARD_DESIGN_SYSTEM.md` §Fase 3 |
| DEC-009 | Fonte Oficial do Responsável Financeiro do Paciente: `clientes` é a Fonte Oficial de cadastro/contato (nome, CPF/CNPJ, telefone, whatsapp, email); `pacientes.responsavel_financeiro/cpf_responsavel/telefone_responsavel/whatsapp_responsavel/email_responsavel` viram cópia legada congelada com fallback. `contratos` mantém Snapshot Jurídico próprio (ex.: `cpf_responsavel_financeiro`) para documentos já emitidos — alterações futuras no Cliente nunca retroagem sobre documentos/contratos já gerados (mesmo princípio de ADR-D021) | 2026-07-14 | (Grupo 3) |
| DEC-010 | `pacientes.status_contrato` × `contratos.status`: investigação (origem estrutural, consumidores reais, tratamento de "renovação") refutou a hipótese de domínios distintos (assistencial × jurídico) — são o mesmo domínio contratual. `contratos.status` é a Fonte Oficial; `status_contrato` congela como cópia legada nunca sincronizada. `renovacao` não vira estado novo — é um **evento** do ciclo de vida contratual, já implementado pelo WF-018 (Renovação Contratual), não um estado persistente do domínio | 2026-07-14 | (Grupo 5) |
| DEC-011 | Funil Comercial com Gates progressivos, um por transição, sem duplicação de validação: Gate 1 (Lead→Proposta) exige contato; Gate 2 (Proposta→Contrato) exige dados comerciais mínimos; Gate 3 (Contrato→Ativação, CL002) rebaixado a defesa de integridade; Gate 4 (Paciente→Config. Operacional) inalterado; Gate 5 (Config. Operacional→Operação) é indicador visual não-bloqueante, preservando a decisão de `JORNADA_PACIENTE.md` (sem novo status de Paciente) | 2026-07-16 | `docs/crm/anexos/FUNIL_COMERCIAL_GATES.md` |

## Decisões arquiteturais registradas em EPIC/TASK (catalogadas nesta EPIC)

Estas decisões foram tomadas e documentadas dentro de relatórios de
EPIC/TASK ao longo da sprint, mas nunca formalizadas como `DA-xxx`/
`DEC-xxx`. Catalogadas aqui pela primeira vez, com numeração de
conveniência `ADR-Dxxx` — recomenda-se que decisões futuras sejam
registradas diretamente em (série `DEC`)
para evitar esta dupla numeração.

| ID | Decisão | Documento de origem | Implementada em |
|---|---|---|---|
| ADR-D001 | Existe apenas um Pricing Engine — toda precificação comercial passa exclusivamente por `pricingEngine`/`pricingService` | `EPIC-COM-002_MOTOR_PRECIFICACAO_COMERCIAL.md` | EPIC-COM-002, TASK-COM-003 |
| ADR-D002 | `tipo_precificacao` é um campo novo, distinto de `tipo_atendimento` — precificação (Comercial) nunca reaproveita o vocabulário de atendimento (Operação/Escala) | `TASK-COM-003_INTEGRACAO_PRICING_PROPOSTAS.md` | TASK-COM-003 |
| ADR-D003 | `valor_mensal_estimado` (input manual) eliminado — substituído por `valor_mensal` (resultado oficial do motor, não editável) | `TASK-COM-003_INTEGRACAO_PRICING_PROPOSTAS.md` | TASK-COM-003 |
| ADR-D004 | Existe apenas um Dashboard Engine — indicadores executivos são 100% leitura de dados já persistidos, nunca recalculam/geram/apuram/fecham | `EPIC-DASH-001_DASHBOARD_EXECUTIVO.md` | EPIC-DASH-001 |
| ADR-D005 | Fluxo de Caixa do Dashboard reaproveita `calcFluxoCaixaMes`/`calcFluxoCaixaAcumulado` de `financialEngine` (via fachada pública `index.js`) — nunca reimplementado | `EPIC-DASH-001_DASHBOARD_EXECUTIVO.md` | EPIC-DASH-001 |
| ADR-D006 | Receita "prevista"/"realizada"/"recebida" e Margem "bruta"/"operacional" são interpretações de apresentação documentadas — prevista=`valor_receber` total; realizada=`valor_receber` de competências já FECHADAS; recebida=`total_recebido`; margem bruta=receita recebida−valor pago; operacional=bruta−despesas−adiantamentos | `EPIC-DASH-001_DASHBOARD_EXECUTIVO.md` | EPIC-DASH-001 |
| ADR-D007 | Existe apenas uma Plataforma Oficial de Dashboards — layouts (Executivo/Operacional/Minha Empresa Hoje) são configuração pura sobre o mesmo `dashboardEngine`, nunca páginas/rotas duplicadas | `TASK-DASH-002_CONSOLIDACAO_PLATAFORMA_DASHBOARD.md` | TASK-DASH-002 |
| ADR-D008 | Cache do Dashboard é desacoplado via `dashboardCache/provider.js` — `dashboardService` nunca depende de `memoryProvider.js` diretamente; troca futura para Redis é 1 linha em `provider.js` | `TASK-DASH-002_CONSOLIDACAO_PLATAFORMA_DASHBOARD.md` | TASK-DASH-002 |
| ADR-D009 | Custo de cuidadora tem implementação única em `financialEngine/calculator.js` (`resolverCustoPlantao`/`custoDoVinculo`/`acharVinculo`); `escalaShared.js` apenas reexporta | `CHANGELOG_INTERNO.md` (TASK-PAG-001) | TASK-PAG-001 |
| ADR-D010 | Vínculo profissional×paciente prevalece sobre o cadastro-base da cuidadora ao calcular custo de plantão, com elegibilidade por vigência (`data_inicio`/`data_fim`) e erro explícito (`FE007`) em caso de duplicidade — nunca escolhido silenciosamente | `CHANGELOG_INTERNO.md` (TASK-PAG-002) | TASK-PAG-002 |
| ADR-D011 | Pagamentos/Relatórios usam a mesma cadeia oficial de resolução de custo (`resolverVinculoAtivo`→`resolverCustoPlantaoDetalhado`→`resolverCustoPlantao`) que Escala/Workflow — elimina a última divergência de fórmula de custo de cuidadora no sistema | `CHANGELOG_INTERNO.md` (TASK-PAG-003) | TASK-PAG-003 |
| ADR-D012 | `comercialEngine` é a única implementação de criação/atualização de Contrato+Config Faturamento — substitui as 3 implementações paralelas que existiam (ConfigFinanceiraPage, workflowExecutor, PacienteFormModal) | `CHANGELOG_INTERNO.md` (TASK-COMERCIAL-002) | TASK-COMERCIAL-002 |
| ADR-D013 | Existe apenas um Fluxo Oficial de Competências: aberta→em_apuração→fechada (com reabertura/cancelamento), e Recebimentos/Pagamentos nascem exclusivamente da Competência via `competenciaGeracaoFinanceiraService` | `EPIC-FIN-001_ARQUITETURA_COMPETENCIAS.md` a `TASK-FIN-026_MIGRACAO_FLUXO_CAIXA.md` | EPIC-FIN-001..004, TASK-FIN-021..026 |
| ADR-D014 | Snapshot de Competência é imutável — uma vez gerado, nunca é recalculado in-place; nova apuração gera nova versão de snapshot | `TASK-FIN-023_SNAPSHOT_COMPETENCIA.md` | TASK-FIN-023 |
| ADR-D015 | Workflow nunca implementa cálculo financeiro — sempre delega a `financialEngine`; Engines nunca importam o arquivo interno (`calculator.js`/`resolver.js`) de outro Engine, sempre o `index.js` público | §6.3 (confirmado por auditoria, sem violação encontrada) | Convenção preservada desde o início; formalizada nesta EPIC |
| ADR-D016 | `regras_negocio` (collection citada pelo `businessRulesEngine`) nunca foi provisionada — o BRE roda hoje 100% sobre `registry.js` local; registrado como item de arquitetura evolutiva, não uma falha a corrigir silenciosamente | Auditoria de código desta EPIC-ARCH-001 | Identificado, não implementado |
| ADR-D017 | **UI nunca acessa Engines diretamente.** Toda Page/Component/Hook deve consumir exclusivamente um Service (`@/services/*`); nenhum Engine (`@/lib/*Engine`) pode ser importado fora de `lib/` ou `services/`. Ver detalhamento abaixo. | | TASK-ARCH-002 |
| ADR-D018 | **`tipo_atendimento` (Escala/Operação) e `tipo_precificacao` (Pricing/Comercial) permanecem vocabulários independentes — reafirma ADR-D002.** Nunca criar tradução automática entre eles. A ponte entre os dois é uma futura entidade explícita "Configuração Comercial" (1:1 por padrão, com exceções para pacotes fechados/promoções/negociações especiais), sem alterar Plano Assistencial nem Pricing Engine. Ver detalhamento abaixo. | | TASK-OPS-001A |
| ADR-D019 | **Existe uma única definição oficial da jornada do cliente** (`docs/crm/anexos/USER_JOURNEYS.md`). Toda implementação futura de CRM/Comercial/Contratos/Implantação/IA/WhatsApp/Operação deve segui-la exclusivamente — nenhuma decisão estrutural relevante deve ser tomada ad-hoc numa EPIC futura sem primeiro reconciliar com este documento. Ver detalhamento abaixo. | `docs/crm/anexos/USER_JOURNEYS.md` | EPIC-DES-001 |
| ADR-D020 | **"Estudo Comercial" (`estudos_comerciais`) é o núcleo comercial único** — concentra Lead/Avaliação/Plano-estudo/Simulações/Pricing/Memória de Cálculo. Nenhum outro módulo (Proposta, Paciente, Assistente de Implantação) pode calcular precificação ou originar a memória de cálculo — todos consomem o resultado já persistido aqui. Ver detalhamento abaixo. | `docs/crm/anexos/ESTUDO_COMERCIAL.md` | EPIC-CORE-001 |
| ADR-D021 | **Os campos de precificação em `propostas` são oficialmente "Snapshot Comercial"** — uma cópia congelada e imutável de uma versão do Estudo Comercial, existente exclusivamente para impressão/auditoria/versionamento/pré-preenchimento de conversão. Não é débito de compatibilidade nem modelo transitório — é design permanente e deliberado (o sistema não tem dados em produção; não há necessidade de compatibilidade legada). Nenhuma regra de negócio usa o Snapshot como fonte oficial de cálculo. Ver detalhamento abaixo. | `docs/crm/anexos/ESTUDO_COMERCIAL.md` §10 | EPIC-CORE-001 (revisão 2) |
| ADR-D022 | **`leads` é a porta única e oficial de entrada da Jornada Comercial** — nenhum Paciente/Contrato/Proposta/Estudo Comercial pode nascer fora dela. A única conversão permitida é Lead→Estudo Comercial, delegada 100% a `estudoComercialService` (nunca lógica própria), e é **sempre uma ação explícita do usuário**, nunca um efeito colateral automático de mudança de status (mesmo `status='qualificado'` não dispara a conversão sozinho — apenas publica o evento informativo `LeadQualificado`). Origem/Temperatura/Status são catálogos configuráveis (`leads_catalogos`), nunca hardcoded; Temperatura é usada exclusivamente para acompanhamento, nunca como regra automática. Ver detalhamento abaixo. | `docs/crm/anexos/LEADS_ARCHITECTURE.md` | EPIC-CRM-001 |
| ADR-D023 | **Lead qualifica para Cliente — não converte.** O Lead permanece como registro histórico somente-leitura após atingir status `ganho`. Um novo registro de Cliente é criado a partir dos dados do Lead. O Lead nunca é deletado, atualizado para Cliente, nem reutilizado — toda operação futura ocorre na entidade Cliente. | §1.1 | EPIC-CRM-002 |
| ADR-D024 | ~~**Cliente nasce exclusivamente no aceite da Proposta**~~ | §4 | EPIC-CRM-002 — **REVOGADA pela ADR-D031 (TASK-HML-004, 2026-07-07)** |
| ADR-D025 | **Timeline é collection própria (`timeline_events`)**, não JSON embutido. Genérica (`entity_type` + `entity_id`), reutilizável por qualquer entidade do sistema. Permite filtros, auditoria, busca, IA, notificações. | §"Timeline Events" | EPIC-CRM-002 |
| ADR-D026 | **Simulações são collection própria (`estudos_comerciais_simulacoes`)**, não JSON. Cada cenário é um registro auditável com status, autor, data, resultado de pricing. Suporta histórico, comparações, IA, dashboard. | §"Simulações" | EPIC-CRM-002 |
| ADR-D027 | **Princípio da Fonte Oficial Única**: nenhuma informação pode ter duas Fontes Oficiais. Se um dado existe em mais de um lugar, apenas um é a Fonte Oficial — os demais são cópias (Snapshots) ou referências (relations). Alterações ocorrem exclusivamente na Fonte Oficial. | §3 | EPIC-CRM-002 |
| ADR-D028 | **Nenhuma nova collection, engine, service ou workflow pode ser implementado sem EPIC de arquitetura prévia aprovada.** Regra de governança aplicável a todo o Salutis Care OS a partir da EPIC-CRM-002. | §10, `MASTER_ARCHITECTURE.md` §16 | EPIC-CRM-002 |
| ADR-D030 | **Padrão Oficial de Identificação das Entidades**: formato `PREFIXO-DDMMAAAA-SEQUENCIAL`. Prefixos: LD (Lead), EC (Estudo Comercial), SM (Simulação), PR (Proposta), CT (Contrato), CL (Cliente), PA (Paciente), PL (Plano Assistencial). Geração exclusivamente no Service. Sequencial diário ou global conforme entidade. Tooltip obrigatório. Breadcrumb clicável entre entidades vinculadas. | `TASK-HML-004` | TASK-HML-004 |
| ADR-D031 | **Cliente nasce quando Contrato muda para status "Vigente"** — não mais no aceite da Proposta. O aceite gera Contrato (Rascunho). A assinatura/ativação gera Cliente + Paciente + Plano. Motivo: o aceite comercial não garante vínculo jurídico; somente um contrato vigente o faz. **Revoga ADR-D024.** | `TASK-HML-004` | TASK-HML-004 |
| ADR-D032 | **Ordem oficial do fluxo comercial (revisada)**: Lead → EC → Simulações → Proposta → Aceite → Contrato(Rascunho) → Revisão → Assinatura → Contrato(Vigente) → Cliente → Paciente → Plano Assistencial → Escalas → Operação. Contrato é a **Fonte Oficial Jurídica**. Cliente é cadastro administrativo derivado do Contrato. | `TASK-HML-004` | TASK-HML-004 |
| ADR-D029 | **Nenhum Workflow pode acessar `pb.collection(...)` diretamente.** Todo acesso ao banco ocorre exclusivamente através dos respectivos Services. Workflows orquestram Services — nunca IO direto. Preserva a separação Engine→Service→IO e impede que Workflows se tornem uma segunda camada de acesso a dados. | §10 | EPIC-CRM-002 (Fase 4) |
| ADR-D033 | **Workflow por Estados + Operações Idempotentes substitui "rollback" em qualquer operação multi-collection crítica** (Propostas, e futuramente Contratos/Financeiro/Implantação) — o PocketBase não tem transação multi-collection; em vez de simular rollback best-effort, o registro em progresso fica num status intermediário explícito (`processando_X`), com etapa/erro registrados, e a recuperação é uma ação explícita do usuário (Continuar/Cancelar), nunca uma tentativa automática e silenciosa de desfazer. Texto completo em `DEC-005`. | (DEC-005) | TASK-HML-007 |
| ADR-D035 | **Conceito de Workspace**: página central de operação de uma entidade que é o centro operacional de um processo (não um formulário) — rota dedicada, Barra de Ações Operacionais, Faixa de KPIs, abas priorizadas por uso diário, coluna lateral de Alertas + Timeline clicável, navegação com preservação de contexto de origem via `location.state`. Workspace do Paciente é o primeiro e a referência estrutural para futuros Workspaces (Profissional, Contrato, PAD, ISA) — nenhum código é compartilhado entre eles até haver 2+ consumidores reais. | `docs/design-system/anexos/WORKSPACE_PATTERN.md` | JORNADA_PACIENTE (Fase B) |
| ADR-D034 | **Lead congela em `ganho` no Contrato Vigente, não na aprovação da Proposta.** `leadEngine.determinarTransicaoAutomatica(..., 'proposta_aceita')` já existe/testado mas é código morto hoje (nenhum service o chama). Quando a Automação de Contrato (pendência #26) for implementada, deve disparar essa transição a partir do workflow de Contrato→Vigente (padrão ADR-D033), nunca na aprovação da Proposta (ainda reversível). Consistente com ADR-D023 (Lead congela, não converte) e ADR-D031/D032 (Cliente também nasce só no Contrato Vigente). Texto completo em `DEC-006`. | (DEC-006) | Pendência #26 |

### ADR-D017 — detalhamento

**Motivação**: auditoria da EPIC-ARCH-001 encontrou 47 ocorrências de
import direto de Engine em 27 arquivos de UI/Hooks (7 dos 11 Engines
afetados) — a UI conhecia detalhes de implementação (nomes de função do
motor, estrutura interna) que deveriam estar atrás de um contrato estável
de Service, dificultando manutenção futura e permitindo divergência de
comportamento entre consumidores do mesmo Engine.

**Consequências**: criadas 7 fachadas de Service
(`comercialService.js`, `financialService.js`, `escalaEngineService.js`,
`coverageService.js`, `operationalStateService.js`,
`documentEngineService.js`, `workflowService.js`), hoje implementadas como
barrels puros (`export * from '@/lib/xEngine'`) — zero lógica nova, zero
mudança de comportamento/cálculo/regra. Todos os 27 arquivos consumidores
migrados para importar exclusivamente do Service correspondente.

**Benefícios**: camada de UI passa a depender apenas de um contrato
(`@/services/*`) que pode evoluir/validar/compor no futuro sem exigir
alteração em nenhuma Page/Component/Hook; auditoria de "quem usa qual
Engine" fica trivial (basta grep em `services/`); caminho aberto para, no
futuro, enriquecer cada fachada com validação ou composição própria.

**Exceções**: **nenhuma esperada**. A auditoria final da TASK-ARCH-002
confirmou zero import de `@/lib/*Engine` restante em `pages/`,
`components/` ou `hooks/`.

### ADR-D018 — detalhamento

**Motivação**: a TASK-OPS-001A propôs inicialmente unificar o vocabulário de
`tipo_atendimento` (Escala/Operação, 12 valores: `diurno_todos_dias`,
`noturno_todos_dias`, `24_horas`, `seg_sex`, `fins_semana`, `12x36_diurno`,
`12x36_noturno`, `3_dias`, `4_dias`, `5_dias`, `avulsos`, `personalizado`)
com o de `tipo_precificacao` (Comercial/Pricing, 7 valores:
`doze_horas_diario`, `vinte_quatro_horas`, `segunda_a_sexta`,
`segunda_a_sabado`, `finais_de_semana`, `dias_personalizados`,
`quantidade_personalizada`). Auditoria de Fase 0 encontrou **zero
sobreposição literal** entre os dois vocabulários e confirmou que isso
contradiz diretamente a ADR-D002 (já aprovada nesta mesma sprint). O
usuário foi consultado e decidiu manter os dois conceitos separados: são
perguntas diferentes — "como o paciente será atendido" (operacional) não
determina obrigatoriamente "como esse atendimento será precificado"
(comercial). Exemplos concretos que motivam a separação: atendimento 24h
pode ter pacote fechado promocional sem relação com contagem de plantões;
atendimento segunda-a-sexta pode ter cobrança quinzenal com preço
negociado.

**Consequências**: `tipo_atendimento` e `tipo_precificacao` continuam
como campos/vocabulários totalmente independentes, cada um com seu único
catálogo oficial dentro do próprio domínio (Escala e Pricing,
respectivamente — nenhum dos dois foi alterado por esta TASK). Fica
registrada como arquitetura evolutiva (preparada, não implementada nesta
TASK) uma futura entidade "Configuração Comercial": um mapeamento
explícito e auditável de `tipo_atendimento` → `tipo_precificacao`, 1:1 por
padrão, com suporte a exceções (pacotes fechados, promoções, contratos
personalizados, negociações especiais). Quando implementada, essa
configuração será o único ponto autorizado de tradução entre os dois
domínios — nenhum outro código (CRM, Plano Assistencial, Dashboard) pode
inventar sua própria tradução ad-hoc.

**Benefícios**: preserva a separação de responsabilidades entre Operação
e Comercial; evita acoplamento desnecessário; mantém flexibilidade para
cenários comerciais futuros sem forçar o vocabulário operacional a carregar
semântica de precificação (e vice-versa).

**Exceções**: nenhuma. Nenhum código de Escala deve ler/gravar
`tipo_precificacao` e nenhum código de Pricing deve ler/gravar
`tipo_atendimento`, hoje ou no futuro — qualquer necessidade de ligação
passa exclusivamente pela futura Configuração Comercial.

### ADR-D019 — detalhamento

**Motivação**: antes da EPIC-DES-001, não existia nenhuma modelagem
formal da jornada entre "primeiro contato" e "proposta comercial" — a
auditoria de Fase 0 confirmou zero collection/código para Lead,
Pré-triagem, Avaliação Inicial ou Simulação Comercial. Pior: encontrou-se
que **dois caminhos divergentes já existem** para criar um paciente
(`PacienteFormModal.jsx` direto, e `AssistenteImplantacaoPage.jsx` via
wizard), nenhum passando por Proposta/Contrato, enquanto o workflow
`CONVERSAO_PROPOSTA` já implementa essa cadeia oficial. Sem uma definição
única, EPICs futuras corriam o risco de criar um terceiro caminho, ou de
reinventar o que `CONVERSAO_PROPOSTA` já faz.
> **Correção (EPIC-CORE-001)**: a auditoria original desta EPIC registrou
> aqui que `CONVERSAO_PROPOSTA` nunca era acionado — isso estava incorreto;
> `PropostaConverterModal.jsx` já o aciona. A duplicação real é de dois
> caminhos de paciente, não três. Ver ADR-D020 e `ESTUDO_COMERCIAL.md`.

**Consequências**: `docs/crm/anexos/USER_JOURNEYS.md` passa a ser a
fonte primária da jornada (11 etapas, cada uma marcada com status real:
já implementado / parcial-desconectado / planejado). Documentos-satélite
(`CRM_ARCHITECTURE.md`, `STATE_MACHINE_CRM.md`, `DOMAIN_EVENTS_CRM.md`,
`AUTOMATION_BLUEPRINT.md`, `ROADMAP_CRM.md`) detalham cada aspecto sem
duplicar a jornada em si. `AssistenteImplantacaoPage.jsx` está marcado
para realinhamento futuro (consumir Contrato/Plano em vez de criar
paciente do zero) — decisão de produto pendente de confirmação, não
executada por esta EPIC.

**Benefícios**: qualquer EPIC futura de CRM/Comercial/Implantação tem uma
única referência a consultar na sua própria Fase 0, evitando divergência
entre implementações e reaproveitando o que já existe (`CONVERSAO_PROPOSTA`,
versionamento de Plano Assistencial, Pricing Engine, `dashboardEngine`
já calculando `taxaConversao`/funil de propostas).

**Exceções**: nenhuma. Qualquer nova modelagem de etapa da jornada deve
atualizar `USER_JOURNEYS.md` na mesma EPIC que a introduzir — nunca deixar
a jornada real divergir do documento, mesmo débito que motivou esta EPIC.

### ADR-D020 — detalhamento

**Motivação**: EPIC-DES-001 apenas modelou a jornada comercial (documentação
pura); EPIC-CORE-001 exigiu a implementação real de um núcleo único para
eliminar a duplicação de fluxo/precificação/plano assistencial/conversão
identificada. Antes desta EPIC, um valor de precificação podia, em tese, ser
calculado ou digitado em pelo menos 3 lugares diferentes (Proposta via
Pricing Engine, Paciente via campos manuais, Assistente de Implantação via
`valor_diario` manual) sem nenhum ponto de consolidação.

**Consequências**: `estudos_comerciais` passa a ser o único lugar onde
`pricing_atual`/`memoria_calculo` são gerados e persistidos
(`estudoComercialEngine` → `pricingEngine`, nunca duplica a fórmula).
`propostas` ganha `estudo_comercial_id`/`estudo_versao` e passa a ser uma
"publicação" do Estudo, não mais o centro do cálculo — em regime
transitório de dupla escrita para compatibilidade de leitura (ver
`ESTUDO_COMERCIAL.md` §3). O botão "Novo Paciente" (`PacientesSection.jsx`)
passa a abrir `EstudoComercialFormModal` em vez de criar um `pacientes`
direto; `PacienteFormModal.jsx` fica restrito à edição. `AssistenteImplantacaoPage.jsx`
não foi alterado nesta EPIC (decisão explícita do usuário — arquitetura
preparada, execução adiada para `EPIC-IMPL-001`).

**Benefícios**: qualquer módulo futuro (Dashboard Comercial, WhatsApp, IA,
Portal do Cliente) tem exatamente um objeto a consultar para saber "qual é
o valor calculado e por quê" — nunca precisa comparar 2-3 fontes
divergentes. Versionamento auditável (mesmo mecanismo comprovado em
`planos_assistenciais`).

**Exceções**: os campos de precificação já existentes em `propostas`
(migration 031) continuam sendo gravados — formalizados como Snapshot
Comercial (ver ADR-D021), não mais tratados como exceção temporária.

### ADR-D021 — detalhamento

**Motivação**: a revisão 2 de EPIC-CORE-001 (2026-07-05) determinou
explicitamente que o sistema não possui dados em produção e não há
necessidade de manter compatibilidade com estruturas legadas — o que
tornava sem sentido continuar chamando os campos de precificação em
`propostas` de "modelo transitório" ou "compatibilidade de leitura"
(nomenclatura usada na revisão 1 desta EPIC). Auditoria desta revisão
encontrou, adicionalmente, que `PropostaConverterModal.jsx` usa
`proposta.valor_mensal` para pré-preencher a configuração do Contrato
(`base_calculo`/`valor_fixo`) — um uso legítimo e que deveria permanecer,
mas que não estava documentado com precisão suficiente.

**Consequências**: os campos passam a ter nome e papel oficiais — "Snapshot
Comercial" — com ciclo de vida, responsabilidades e limites documentados em
`ESTUDO_COMERCIAL.md` §10. Nenhum código foi alterado por este ADR — é uma
formalização conceitual e de nomenclatura sobre um comportamento que já
existia e permanece correto.

**Benefícios**: elimina a ambiguidade de tratar como "dívida a resolver"
algo que é, na verdade, requisito funcional (impressão/auditoria de uma
Proposta não pode depender de um Estudo Comercial que pode evoluir depois).
Facilita a Fase 0 de EPICs futuras, que não precisam mais reavaliar se o
Snapshot "deveria ser removido".

**Exceções**: nenhuma regra de negócio pode passar a usar o Snapshot como
fonte de cálculo — se isso for encontrado no futuro, é uma violação deste
ADR, não uma evolução aceitável.

### ADR-D022 — detalhamento

**Motivação**: EPIC-CRM-001 exigiu explicitamente que "nenhum paciente
possa nascer fora da Jornada Oficial" — antes desta EPIC, o ponto de
entrada real mais próximo disso era o Estudo Comercial (EPIC-CORE-001),
mas nada capturava a etapa anterior (de onde veio o contato, quem é
responsável, follow-up). Sem uma collection própria de Lead, cada
implementação futura corria o risco de inventar seu próprio ponto de
entrada informal (uma planilha, um campo solto em outra tela), fragmentando
a jornada que `USER_JOURNEYS.md` já havia formalizado como única.

**Consequências**: `leads`/`lead_followups`/`leads_catalogos` passam a
existir como a primeira etapa obrigatória e rastreável da Jornada
Comercial. `leadService.converterParaEstudoComercial` é a única função que
cria um Estudo Comercial a partir de um Lead, sempre por clique explícito
do usuário — nunca por transição automática de status (decisão de design
equivalente à já validada para `CONVERSAO_PROPOSTA`, que também exige ação
humana explícita para converter Proposta em Contrato). `leads.origem`/
`status`/`temperatura` são campos `text` (não `select`), com o vocabulário
vivo em `leads_catalogos` — editável pelo usuário sem deploy.

**Benefícios**: garante rastreabilidade desde o primeiro contato; evita um
segundo "Estudo Comercial nasce do nada" análogo ao problema que motivou
ADR-D020; Origem/Temperatura/Status configuráveis evitam que o Pipeline
Comercial fique engessado por decisão de schema.

**Exceções**: nenhuma regra de negócio pode criar um Estudo Comercial,
Paciente, Contrato ou Proposta sem antes passar por um `leads` (exceto o
histórico já existente antes desta EPIC, que continua válido e não é
retroativamente migrado); nenhuma automação futura (mesmo quando
`LeadQualificado` ganhar um consumidor real) pode criar o Estudo Comercial
silenciosamente — no máximo, sugerir/notificar (ver
`AUTOMATION_BLUEPRINT.md`, gatilho #13).

## Decisões de nomenclatura/produto (referenciadas, não numeradas)

- Rebranding completo "Doce Cuidado" → "Salutis Care OS" (DA-001, Sprint 0).
- IA oficial "ISA" prevista para WhatsApp/Evolution API/n8n (DA-002, ver
 `MASTER_ARCHITECTURE.md` §12).

## Como registrar uma nova decisão

Toda nova decisão arquitetural relevante deve ser registrada em
 (série `DEC-xxx`, próximo número livre:
`DEC-005`) e referenciada de volta neste índice na mesma sprint em que for
tomada — nunca deixar uma decisão "solta" apenas dentro de um relatório de
EPIC/TASK, para não repetir a lacuna que esta EPIC precisou preencher
retroativamente (16 decisões `ADR-Dxxx` registradas aqui pela primeira
vez).

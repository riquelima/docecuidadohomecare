# ADR-CRM-004 — Encerramento Oficial

> **Natureza deste documento**: encerramento e consolidação final — **100% somente leitura/síntese**.
> Nenhum código, teste, banco de dados, coleção, migration ou decisão arquitetural foi alterado nesta sprint.
>
> **Data de encerramento**: 03/08/2026
> **Documento normativo permanente** — a partir deste ponto, a ADR-CRM-004 é histórica e congelada.

---

## Índice documental da ADR-CRM-004 (Etapa 5 — revisão de consistência)

| Fase | Documento | Arquivo | Nota de consistência |
|---|---|---|---|
| 1 | Auditoria Funcional e Decisão Arquitetural | `ADR-CRM-004_AUDITORIA_FUNCIONAL_DECISAO_ARQUITETURAL.md` | OK |
| 2 | Reconstrução do Modelo de Domínio | `ADR-CRM-004_FASE2_RECONSTRUCAO_MODELO_DOMINIO.md` | OK |
| 3 | Simulação Operacional Completa | `ADR-CRM-004_FASE3_SIMULACAO_OPERACIONAL_COMPLETA.md` | OK |
| 4 | Stress Test Operacional (Digital Twin) | `ADR-CRM-004_FASE4_STRESS_TEST_DIGITAL_TWIN.md` | OK |
| 5 | Consolidação do Fluxo Oficial ("Constituição do Domínio") | `CRM_CONSTITUICAO_DOMINIO_FASE5.md` | **Inconsistência de nomenclatura identificada e corrigida aqui**: este arquivo foi entregue com o nome `CRM_CONSTITUICAO_DOMINIO_FASE5.md` em vez do padrão `ADR-CRM-004_FASE5_...md` usado pelas demais fases. O conteúdo está correto e não é alterado — apenas registro, neste índice de encerramento, o alias oficial **"Fase 5 da ADR-CRM-004 = CRM_CONSTITUICAO_DOMINIO_FASE5.md"**, para que qualquer busca futura por "Fase 5" encontre o documento certo apesar do nome de arquivo divergente. |
| 6 | Investigação do Agregado Central | `ADR-CRM-004_FASE6_INVESTIGACAO_AGREGADO_CENTRAL.md` | OK |
| — | Encerramento Oficial (este documento) | `ADR-CRM-004_ENCERRAMENTO_OFICIAL.md` | — |

**Revisão de terminologia entre documentos**: os termos "agregado", "estado", "evento", "workflow", "Timeline", "Auditoria" e "Aditivo" são usados de forma consistente em todas as seis fases, sem redefinição contraditória entre documentos. A numeração de gaps (G1-G22) é contínua e sem colisão entre a Fase 3 (G1-G14) e a Fase 4 (G15-G22). A numeração de regras de negócio (RN-COM/OPS/FIN/JUR/ASS/DOC) introduzida na Fase 5 não é usada nas fases anteriores (que ainda não tinham catálogo formal) nem precisa ser retroaplicada — cada fase é datada e reflete o estágio de consolidação do conhecimento no momento em que foi escrita, o que é esperado e não constitui inconsistência. Nenhuma correção adicional de documentação foi necessária além da nota de nomenclatura acima.

---

# 1. Objetivo Original da ADR

A ADR-CRM-004 nasceu (documento pré-existente, `docs/crm/adrs/ADR-CRM-004-Separacao-Pipeline-Comercial-e-Workflow-Operacional.md`, datado de 27/07/2026) para responder a uma pergunta específica: por que `leadEngine.STATUS_LEAD` (11 estados) e `PIPELINE_COMERCIAL.md` (8 estados) divergiam, e qual dos dois era a fonte de verdade correta. O objetivo evoluiu, ao longo das seis fases conduzidas nesta sessão, de uma correção pontual de divergência de estados para uma reconstrução completa e validada do modelo de domínio comercial do Salutis Care OS — sempre em regime estritamente investigativo, nunca de implementação.

---

# 2. Linha do Tempo das Fases

| Fase | Nome | Pergunta central | Resultado |
|---|---|---|---|
| Pré-ADR | Cleanup & Test Stabilization | (sprint técnica anterior, não faz parte da investigação de domínio) | Base de testes estabilizada, Lead Engine preservado intacto |
| 1 | Auditoria Funcional e Decisão Arquitetural | 8, 11 ou 16 estados — qual é a fonte de verdade do Lead? | Confirmado que `leadEngine` tem 3 estados emprestados de Proposta/Contrato; descoberta adicional dos 8 códigos órfãos da Jornada Guiada |
| 2 | Reconstrução do Modelo de Domínio | Qual é o Modelo de Domínio correto (não só a contagem de estados)? | 7+ agregados identificados, cada um com seu próprio estado; 14 das 16 etapas da Jornada Guiada reclassificadas para fora do Lead |
| 3 | Simulação Operacional Completa | O modelo suporta a operação real da Doce Cuidado? | 14 gaps (G1-G14) identificados; confirmado que `propostaVersioningEngine` e `estudoComercialEngine` são exemplares de bom design |
| 4 | Stress Test Operacional (Digital Twin) | O modelo suporta anos de operação, com personas e exceções reais? | G13 e G11 confirmados por leitura direta de código; 8 novos gaps (G15-G22); avaliação ampliada a jurídico/fiscal/financeiro |
| 5 | Consolidação do Fluxo Oficial (Constituição) | Qual é o único fluxo oficial, sem duplicidade? | Máquina de estados oficial por agregado; catálogo de 22 regras de negócio; 14 pendências formais para o PO |
| 6 | Investigação do Agregado Central | Existe um agregado central mais fundamental (hipótese "Solicitação")? | Confirmado que não há um único centro de estado; identificada a necessidade de uma camada de orquestração (Process Manager), sem substituir o modelo policêntrico já consolidado |
| Encerramento | Encerramento Oficial | — | Este documento |

---

# 3. Principais Descobertas

- Os 3 estados "emprestados" de Proposta/Contrato dentro de `leadEngine.STATUS_LEAD` (achado original, confirmado).
- Os 8 códigos órfãos da Jornada Comercial Guiada de 16 etapas, sem suporte em `leadEngine`/`TRANSICOES_PERMITIDAS` (achado novo da Fase 1).
- Das 16 etapas da Jornada Guiada, apenas 2 são genuinamente estados do Lead — as outras 14 pertencem a 6 agregados diferentes (Fase 2).
- Dois motores de versionamento maduros e corretos, mas com filosofias diferentes entre si: `propostaVersioningEngine` (idempotente) e o versionamento nativo do Estudo Comercial (sempre versiona) (Fase 3/5).
- `Lead.cancelado` é terminal absoluto sem reabertura, diferente de `perdido` — risco de duplicação de Lead em retorno de cliente (Fase 3, G1).
- **Confirmado por leitura direta de código**: alteração de Plano Assistencial de paciente ativo não gera Aditivo Contratual (Fase 4, G13) — o achado de maior risco financeiro/jurídico de toda a investigação.
- Ausência de histórico de titularidade de responsável financeiro (Fase 4, G16).
- O padrão "Solicitação" já existe parcialmente no código (`atividadeEngine`, `SOLICITACAO_COBERTURA`), mas nunca foi generalizado ao domínio comercial (Fase 6).
- Drift de documentação vs. código identificado em pelo menos 3 pontos ao longo da investigação (`STATE_MACHINE_CRM.md` vs. `contratosShared.js`; `ESTUDO_COMERCIAL.md` §1 vs. `STATUS_ESTUDO_COMERCIAL`; ADR-CRM-004 nunca listada em `ADR_INDEX.md`).

---

# 4. Principais Decisões Arquiteturais

1. Alternativa C do ADR-CRM-004 original (máquinas de estado independentes por agregado + comunicação via Timeline/Evento/FK) **adotada como princípio constitucional**, estendida a todos os agregados identificados, não só Proposta/Contrato (Fase 2/5).
2. Jornada Comercial Guiada de 16 etapas **mantida como conceito de produto aprovado**, mas reclassificada como camada de leitura/apresentação, nunca fonte de escrita de estado (Fase 2/5).
3. Cliente é a única entidade reaproveitada entre jornadas comerciais sucessivas da mesma família; Lead/EC/Proposta/Contrato são sempre recriados (Fase 3/5).
4. Catálogo orientado a dados (padrão `estados_paciente`/`operationalStateEngine`) adotado como padrão obrigatório para qualquer novo agregado de estado futuro (Fase 4/5).
5. Workflow nunca decide estado de negócio diretamente — sempre delega às engines dos agregados; o step `avancar_lead_proposta` (cross-write de Proposta em Lead) é formalmente identificado como violação a corrigir (Fase 3/5).
6. Solicitação é reconhecida como conceito arquitetural necessário, mas desenhada como Process Manager leve — nunca como Aggregate Root competindo pela posse de estado de negócio (Fase 6).

---

# 5. Hipóteses Descartadas

| Hipótese | Onde foi descartada | Por quê |
|---|---|---|
| `STATE_MACHINE_CRM.md` (10 estados de Lead) como modelo de referência | Fase 1/5 | Nunca implementado, marcado "planejado", superado de fato pelo modelo de 8 estados |
| Jornada Guiada como fonte de escrita de estado do Lead | Fase 2 | 14 de 16 etapas pertencem a outros agregados |
| Lead como agregado central do domínio | Fase 6 | Centralidade histórica/acidental, não deliberada; já provado incorreto nas Fases 1-2 |
| Cliente como agregado central | Fase 6 | Passivo — nunca inicia ações, sempre referenciado |
| "Processo Comercial" como agregado de dado próprio | Fase 6 | Não é uma abstração de dado válida — mesma tentativa e mesmo erro já visto na Jornada Guiada |
| Contrato como agregado central | Fase 6 | É desfecho formal, nunca origem |
| Solicitação como Aggregate Root tradicional (pesado, dono de estado) | Fase 6 | Não tem invariantes de negócio próprias — recriaria o erro estrutural original do Lead |
| Aplicar a `CAMPOS_COMERCIAIS`/idempotência da Proposta também ao Estudo Comercial | Fase 3 | Sem evidência de necessidade real — descartado como correção não solicitada, registrado como decisão pendente do PO |

---

# 6. Princípios Consolidados

1. **Um agregado, um estado** — nenhum agregado reflete ou copia o estado de outro.
2. **Workflow orquestra, nunca decide estado de negócio por conta própria.**
3. **Timeline registra história, não decide nada.**
4. **Evento é fato imutável já ocorrido; Estado é onde a entidade está agora — nunca confundidos.**
5. **Catálogo orientado a dados é preferível a enum hardcoded** para qualquer novo estado de agregado.
6. **Documento formal voltado ao cliente (Proposta, Contrato) versiona com idempotência; documento de trabalho interno (Estudo Comercial) versiona sempre.**
7. **Cliente é a única entidade que atravessa múltiplas jornadas comerciais da mesma família — todo o resto nasce de novo a cada jornada.**
8. **Mudança pós-Contrato-vigente é sempre via Aditivo, nunca edição direta do Contrato ou do que ele formaliza** (princípio já parcialmente violado hoje — G13 — e reconhecido como a maior prioridade de correção).
9. **Solicitação/intenção de mudança deve ser rastreável e, quando necessário, aprovável, antes da execução** — princípio novo, identificado na Fase 6, ainda sem materialização em código.

---

# 7. Arquitetura Final Aprovada (nível conceitual)

```
Lead → Visita Técnica → Estudo Comercial → Proposta → Contrato →
 { Cliente, Paciente → Plano Assistencial → Atendimento }
 ↕ (pós-vigência)
 Aditivo Contratual

Camada transversal de orquestração (reconhecida, não implementada):
 Solicitação (Process Manager) — intermedeia toda mudança pós-venda
 relevante entre a comunicação externa e a execução nos agregados acima.

Mecanismos transversais:
 Timeline (histórico) · DomainEventBus (eventos) · Workflow Engine (orquestração de passos)
```

Cada agregado nomeado acima mantém o motor/schema que já existe hoje e já está correto (`leadEngine`, `estudoComercialEngine`, `propostasShared`, `contratosShared`, `clienteEngine`, `operationalStateEngine`, `aditivosShared`) — nenhum precisa ser reescrito do zero; a implementação futura desacopla e corrige pontos de acoplamento indevido, não substitui o que já funciona.

---

# 8. Regras de Negócio Consolidadas

Catálogo completo de 22 regras (RN-COM-001 a RN-DOC-002), com ID, descrição, justificativa, origem, impacto, agregados e classificação (Comercial/Operação/Financeiro/Jurídico/Assistencial/Documental), está integralmente registrado na **Fase 5 (`CRM_CONSTITUICAO_DOMINIO_FASE5.md`, seção 6)** — não duplicado aqui para preservar esse documento como fonte única. Destaques que permanecem como maior prioridade de correção futura: RN-OPS-002 (Aditivo obrigatório em mudança de Plano Assistencial, hoje não implementada) e RN-JUR-003 (histórico de titularidade, hoje não implementada).

---

# 9. Limites dos Agregados

Catálogo completo (responsabilidades, limites, quem altera, quem não altera, eventos aceitos/emitidos) está consolidado na **Fase 5, seção 7**. Resumo dos limites mais relevantes para governança futura: nenhum workflow de Proposta pode escrever `Lead.status`; nenhuma tela pode editar `Contrato.status='vigente'` diretamente; nenhuma alteração de Plano Assistencial pós-Contrato-vigente deveria ocorrer sem o Aditivo correspondente (regra reconhecida, ainda não aplicada em código).

---

# 10. Responsabilidades dos Módulos

Mapa completo por área (Comercial, Operação, Financeiro, Jurídico, Assistencial, Documentação, Gestão — com onde cada uma começa e termina) está consolidado na **Fase 5, seção 8**. Zona cinzenta identificada e preservada para decisão futura: a fronteira entre Operação e Financeiro/Jurídico na alteração de Plano Assistencial, onde hoje um Coordenador Operacional pode, sozinho, tomar uma decisão com efeito financeiro/jurídico sem acionamento formal das outras áreas.

---

# 11. Lições Aprendidas

- **Um erro estrutural pequeno, se não formalizado como princípio, tende a se repetir em escala maior.** Os 3 estados emprestados originais (Fase 1) e os 8 códigos órfãos da Jornada Guiada (também Fase 1/2) são a mesma causa raiz, cometida duas vezes, um mês de diferença, porque o primeiro diagnóstico nunca chegou a virar um princípio documentado e registrado no índice central de ADRs.
- **Motores puros (zero IO) com regras explícitas e testadas são o padrão de maior qualidade encontrado no projeto** — `propostaVersioningEngine`, `estudoComercialEngine` e `operationalStateEngine` foram citados repetidamente, em fases diferentes, como exemplares a replicar.
- **A simulação operacional (personas, um ano de operação) revelou gaps que a auditoria puramente técnica não teria encontrado sozinha** — G13, o achado de maior risco de toda a investigação, só emergiu ao simular um ciclo completo de vida de paciente, não ao ler o código isoladamente.
- **Nomear um padrão já existente no código, mesmo que implementado apenas parcialmente (`atividadeEngine`, `SOLICITACAO_COBERTURA`), é mais valioso do que propor um conceito do zero** — a Fase 6 mostrou que a arquitetura já continha o embrião da resposta à sua própria pergunta mais ambiciosa.
- **Separar rigorosamente investigação de implementação (constraint mantida em todas as seis fases) permitiu uma profundidade de análise que uma sprint mista não teria alcançado** — nenhuma decisão foi apressada por pressão de "já corrigir enquanto se está ali".

---

# 12. Critérios para Futuras Evoluções

Qualquer evolução futura do domínio comercial deve:

1. Respeitar os 9 princípios consolidados (seção 6) como restrição de design, não como sugestão.
2. Resolver as pendências formais do PO (14 itens, listadas na Fase 5, seção 12, mais o item novo da Fase 6 — camada de Solicitação) antes de expandir o escopo além delas.
3. Seguir o padrão de catálogo orientado a dados para qualquer novo agregado de estado (não introduzir novo enum hardcoded).
4. Registrar-se formalmente no `ADR_INDEX.md` central — a ausência desse registro foi, em si, apontada como causa contribuinte da repetição do erro estrutural original.
5. Tratar toda ideia de nova funcionalidade que emergir de uma auditoria futura como candidata a um **Programa de Implementação separado**, nunca como uma reabertura desta ADR.

**Registro de ideias para evolução futura (não detalhadas, apenas listadas, conforme restrição desta sprint)**: Fase 0 de eventos (cadastro dos ~10 eventos hoje prometidos e não catalogados); desacoplamento Proposta/Contrato do Lead; vínculo obrigatório Plano Assistencial↔Aditivo; Visita Técnica e Implantação como agregados de primeira classe; histórico de titularidade de Cliente; camada de Solicitação/Process Manager.

---

# 13. Conclusão Oficial

A ADR-CRM-004 cumpriu integralmente o objetivo para o qual foi aberta e ampliada ao longo de seis fases de investigação estritamente não-implementativas. O domínio comercial do Salutis Care OS está, pela primeira vez, documentado como um modelo único, consistente e validado contra a operação real da empresa — substituindo três fontes de verdade divergentes (`leadEngine`, `PIPELINE_COMERCIAL.md`, `leads_catalogos`) por uma Constituição consolidada (Fase 5) e uma investigação de completude (Fase 6) que confirma não haver lacuna conceitual maior ainda por descobrir dentro do escopo desta ADR.

## Resumo Executivo

- **Fases executadas**: 6 (mais o encerramento).
- **Objetivos alcançados**: fonte única de verdade para os estados do Lead definida; modelo de domínio completo reconstruído (7+ agregados); operação real validada via simulação e stress test; fluxo oficial e regras de negócio consolidados; hipótese de agregado central investigada e respondida com evidência.
- **Problemas resolvidos** (nesta camada de conhecimento — a correção em código permanece pendente de um futuro Programa de Implementação): ambiguidade sobre o número correto de estados do Lead; confusão entre Estado/Evento/Timeline/Auditoria/Jornada; ausência de um catálogo de regras de negócio explícito.
- **Riscos eliminados da incerteza** (identificados e agora conhecidos, não corrigidos): G13 (Plano Assistencial sem Aditivo) — o de maior risco financeiro/jurídico; G16 (sem histórico de titularidade); G1 (Lead cancelado sem reabertura).
- **Ganhos arquiteturais**: um vocabulário e um conjunto de princípios comuns para toda futura decisão de domínio comercial; um índice cruzado de 6 documentos que qualquer novo colaborador pode consultar em vez de reconstruir esse conhecimento do zero.
- **Recomendações finais**: abrir um Programa de Implementação separado desta ADR, começando pelas pendências P0/P1 já listadas na Fase 5, antes de qualquer nova funcionalidade no domínio comercial.

## Declaração de Não-Implementação (Etapa 4)

**A ADR-CRM-004 não contempla, e nunca contemplou, nenhuma implementação.** Todas as seis fases desta investigação foram conduzidas em regime estritamente de leitura e síntese — nenhum código, teste, migration, coleção ou registro de banco de dados foi criado ou alterado em nenhum momento desta ADR. A partir deste encerramento, qualquer desenvolvimento que decida agir sobre as descobertas aqui registradas deverá ocorrer em um **novo Programa de Implementação, formalmente independente desta ADR**, preservando integralmente as decisões e princípios aqui consolidados como sua especificação de entrada.

## Declaração Final

**A ADR-CRM-004 encontra-se oficialmente encerrada. As decisões arquiteturais foram consolidadas e congeladas. Novas evoluções deverão ocorrer exclusivamente por meio de um novo programa de implementação, preservando integralmente as decisões registradas nesta ADR.**

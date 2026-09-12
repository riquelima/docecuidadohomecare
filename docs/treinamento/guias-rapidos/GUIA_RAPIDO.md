# GUIA RÁPIDO — Salutis Care OS (consulta de 1 página por área)

| Código / Versão / Data | TRAIN-GR-001 · 1.1.0 · 28/08/2026 (correção ACAD-CONT-001/002/003 — ver changelog) |
|---|---|

**Atalhos universais:** Ctrl+K = Busca Global · "?" ao lado do título = ajuda da
tela · ícone Início = Dashboard · seu nome → Sair.
**Regra de ouro:** 1 plantão = Cuidadora + Data + Turno.
**Tela zerou do nada?** Sessão expirada → sair e entrar.

## Comercial (do contato ao contrato ativo)

| Preciso… | Caminho |
|---|---|
| Registrar interessado | Leads → **+ Novo Lead** (Ctrl+K antes, contra duplicado) |
| Registrar contato/visita | Lead → Follow-ups / **Iniciar Visita Técnica** |
| Numerar a oportunidade | Lead → **Criar Estudo Comercial** |
| Montar opções de preço | Proposta → seção **CENÁRIOS** (Base + alternativos; calcular; nunca editar enviado — versionar) |
| Formalizar oferta | Lead/EC → **Gerar Proposta Rascunho** (valor do plantão + modalidade) → registrar envio |
| Registrar decisão | Proposta → **Aceite** (forma/data + cenário vencedor) — imutável; conferir o cenário marcado antes ⚠️ |
| Virar contrato | Proposta aprovada → **Converter** → revisar rascunho → envio → assinatura |
| Ligar a operação | Contrato assinado → **Ativar** (cria Cliente+Paciente+PAD+Config. de faturamento) → **conferir** modalidade e config ⚠️ |
| Mudar escopo depois | **Aditivo** (substituiu PAD vigente? o rascunho do aditivo já nasce sozinho) |

## Operação (dia a dia da coordenação)

| Preciso… | Caminho |
|---|---|
| Ver buracos de hoje/amanhã | Escala → visão **Cobertura** — só diagnostica (Coberto/Parcialmente/Sem Cobertura/Sem Configuração); ⚠️ sem botões e sem linha clicável; rotina diária, não confie só em alertas ⚠️ |
| Gerar o mês | Escala → **Gerar Escala** (padrão / alocações / a partir do PAD) |
| Plantão avulso/editar | Escala → **Adicionar Atendimento** / ✏ (conferir status do profissional e do paciente ⚠️) |
| Substituir falta | Escala → visão **Lista** → botão **⟳** na célula do turno ("Substituir diurno" / "Atribuir diurno") → modal **"🔄 Substituir Profissional(is)"** → campo **`Substituta`** (lista alfabética de ativas; ⚠️ sem ranking — as 3 checagens são suas) → **Salvar Atendimento**. ⚠️ Não gera timeline; turno que estava vazio grava como `titular` |
| Cancelar/encerrar plantão | Ações do atendimento (nunca apagar) |
| Alta/óbito/suspensão/internação | Workspace do paciente → evento correspondente (cancela futuros; depois revisar Cobertura) |
| Prontuário operacional | Paciente → **Workspace** (KPIs, 7 abas, Gerar Documento). ⚠️ "Nova Ocorrência" só **navega** para Reabilitação; a aba **Timeline nunca recebe eventos** |
| Registrar um fato pontual do caso | Workspace → **Gerar Documento → "Registro de Intercorrência"**, ou observação no atendimento (⚠️ não existe formulário de ocorrência) |
| Fila de qualidade de dados | **Pendências** → Gerar Pendências (idempotente) → tratar |

## Financeiro (ciclo mensal)

| Passo | Caminho |
|---|---|
| 0. Regras em dia | Financeiro → **Configuração** (base de cálculo COMPLETA ⚠️; config de pagamento por profissional) |
| 1. Criar competências | Configuração → aba **Competências**: Faturamento **e** Pagamento do período (conferir datas no calendário ⚠️) |
| 2. Apurar | Competências → **Iniciar Apuração** |
| 3. Snapshot | **Gerar Snapshot** |
| 4. CONFERIR | **Conferência**: total × contratado, exclusões, inconsistências (contrato fixo: obrigatório ⚠️ P0) |
| 5. Fechar | **Fechar Competência** (congela; só volta por reabertura auditada) |
| 6. Gerar | **Gerar Financeiro** (recebimento por cliente / pagamento por profissional, adiantamentos abatidos; idempotente) |
| 7. Completar vencimentos | Recebimentos recém-gerados → preencher **data de vencimento** ⚠️ |
| 8. Baixas | Recebimentos/Pagamentos (parcial→total) · Recibo pela Central de Documentos |
| 9. Acompanhar | **Fluxo de Caixa** (não o ticker do topo ⚠️) · Histórico · Dashboard |
| Atrasado pós-fechamento | **Competência de ajuste** (não reabrir por rotina) |

## Documentos

| Preciso… | Caminho |
|---|---|
| Gerar documento oficial | Documentos → **Novo** → modelo publicado → entidade → **conferir antes** (sem preview ⚠️) → gerar |
| Achar um documento | Documentos → **Gerados** (código TIPO-AAAA-NNNNN) ou aba Documentos do Workspace |
| Guardar arquivo (RG, laudo…) | Documentos → **Anexos** → entidade certa + categoria |
| Manter modelos | Documentos → **Modelos** (Studio): editar → versionar → publicar · aposentar = **Arquivar** |

## Administração

| Preciso… | Caminho |
|---|---|
| Novo colaborador | Configurações → **Usuários** (perfil = menor privilégio) |
| Desligamento | **Desativar** usuário (nunca excluir) |
| Identidade visual | Configurações → **Sistema** (Tema Global) |
| Catálogos da escala | Configurações → **Motor de Escalas** (24x48 não usar ⚠️) |
| Backup | Configurações → **Backup/Restauração** (rotina + antes de operações de risco) |
| Integridade de dados | **Saúde do Sistema** (semanal; audita dados, não servidor) |
| Quem fez o quê | Configurações → **Auditoria** |

⚠️ = comportamento com ressalva ativa documentada — detalhe na trilha correspondente
e na [matriz de cobertura](../MATRIZ_FUNCIONALIDADES_TREINAMENTO.md).

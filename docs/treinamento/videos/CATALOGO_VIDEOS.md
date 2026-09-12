# CATÁLOGO DE VÍDEOS — Academia Salutis Care OS

| Código / Versão / Data | TRAIN-CAT-001 · 1.2.0 · 28/08/2026 (roteiros alinhados às aulas corrigidas — ACAD-CONT-004 a 020; ver changelog 2.2.0) |
|---|---|
| Estado | 32 vídeos **roteirizados** (roteiro completo + narração em [roteiros/](roteiros/)); gravação = etapa de produção posterior, usando o sistema real com dados fictícios de homologação |
| Padrão | 3–8 min · um objetivo por vídeo · demonstração real (sem mockup) · estrutura de 8 seções · narração explica o porquê, nunca só o clique |

| Código | Título | Módulo | Perfil | Duração | Nível | Pré-req. | Objetivo (uma frase) |
|---|---|---|---|---|---|---|---|
| VIDEO-ONB-001 | Login e primeiro acesso | Onboarding | todos | 3 min | Básico | — | Entrar com segurança e reconhecer sessão expirada |
| VIDEO-ONB-002 | Navegação, busca e ajuda | Onboarding | todos | 5 min | Básico | ONB-001 | Dominar menu, Ctrl+K, header e ajuda contextual |
| VIDEO-ONB-003 | Como o Salutis funciona | Onboarding | todos | 6 min | Básico | ONB-002 | Entender a esteira integrada e o dado que congela |
| VIDEO-GES-001 | Dashboard em 3 visões | Gestão | admin/visualizacao | 5 min | Básico | ONB | Ler Executivo/Operacional/Minha Empresa Hoje em 5 min diários |
| VIDEO-GES-002 | Relatórios e Histórico | Gestão | admin/fin/coord | 4 min | Básico | GES-001 | Emitir os 3 relatórios pelos nomes reais (Resumo Mensal (Executivo) · Operacional por Paciente · Extrato por Profissional) e ler o Histórico |
| VIDEO-COM-001 | Criar e qualificar um Lead | Comercial | comercial | 4 min | Básico | ONB | Registrar oportunidade sem duplicar e com funil legível |
| VIDEO-COM-002 | Funil: atividades e visita técnica | Comercial | comercial | 5 min | Básico | COM-001 | Conduzir o lead com follow-ups, timeline e visita técnica |
| VIDEO-COM-003 | Estudo Comercial e Cenários | Comercial | comercial | 7 min | Intermed. | COM-002 | Criar EC e trabalhar cenários (Base, imutabilidade, escolha do cliente) |
| VIDEO-COM-004 | Gerar e enviar a Proposta | Comercial | comercial | 5 min | Intermed. | COM-003 | Gerar a PR-V1 (valor do plantão + modalidade) e registrar envio |
| VIDEO-COM-005 | Negociação, aceite e conversão | Comercial | comercial | 6 min | Intermed. | COM-004 | Versionar, registrar o aceite com vencedor e converter |
| VIDEO-COM-006 | Ativação do contrato | Comercial | comercial/coord | 6 min | Intermed. | COM-005 | Ativar e conferir o que a ativação criou |
| VIDEO-OPS-001 | Pacientes: cadastro correto | Operação | coordenacao | 4 min | Básico | ONB | Cadastrar/editar com modalidade e dias certos; ⚠️ o cadastro direto é `Cadastrar Paciente Existente` — `Novo Paciente` abre o modal "Novo Estudo Comercial" |
| VIDEO-OPS-002 | Workspace do Paciente | Operação | coordenacao | 5 min | Básico | OPS-001 | Usar KPIs, 7 abas e alertas do paciente; ⚠️ a aba `Resumo` não carrega (o cabeçalho, sim), "Nova Ocorrência" só navega para Reabilitação e a Timeline do paciente fica vazia — fato pontual vai em "Registro de Intercorrência" |
| VIDEO-OPS-003 | Escala: as 4 visões | Operação | coordenacao | 5 min | Básico | OPS-001 | Ler Lista/Calendário/Cobertura/Por Profissional e os 10 KPIs do topo da tela Escala (não confundir com os widgets do Smart Header) |
| VIDEO-OPS-004 | Gerar escala e atendimento manual | Operação | coordenacao | 7 min | Intermed. | OPS-003 | Gerar o período pelas 3 opções de `Origem da Escala` e editar com as 3 checagens humanas; ⚠️ o modal manual não tem campo titular/substituta |
| VIDEO-OPS-005 | Cobertura e substituição | Operação | coordenacao | 6 min | Intermed. | OPS-004 | Diagnosticar na visão Cobertura e substituir manualmente pela visão Lista (⟳ → modal "🔄 Substituir Profissional(is)"); ⚠️ sem ranking, sem timeline, e turno vazio grava como `titular` |
| VIDEO-OPS-006 | Pendências e Alertas | Operação | coordenacao | 5 min | Intermed. | OPS-003 | Rotina de pendências e leitura correta dos alertas |
| VIDEO-ASS-001 | PAD: versões e vigência | Assistencial | enfermagem | 6 min | Intermed. | OPS-002 | Elaborar/ativar versões, entender o aditivo automático e prescrever na Reabilitação (abas `Prescrições` e `Agenda`); ⚠️ o modal TEM `Título *` e `Descrição / Detalhamento Clínico` — mas ela descreve a regra, não o dia |
| VIDEO-FIN-001 | Configuração financeira sem armadilhas | Financeiro | financeiro/admin | 6 min | Intermed. | ONB | Conferir/completar configs (checklist anti-R$ 0,00) |
| VIDEO-FIN-002 | Criar competências e apurar | Financeiro | financeiro | 6 min | Intermed. | FIN-001 | Criar o par de competências e iniciar a apuração |
| VIDEO-FIN-003 | Conferência antes de fechar | Financeiro | financeiro | 5 min | Avançado | FIN-002 | Validar composição × contratado (mitigação do P0) |
| VIDEO-FIN-004 | Fechar e gerar o financeiro | Financeiro | financeiro | 6 min | Avançado | FIN-003 | Snapshot, fechamento, geração e vencimentos |
| VIDEO-FIN-005 | Recebimentos, pagamentos e adiantamentos | Financeiro | financeiro | 6 min | Intermed. | FIN-004 | Baixas parciais/totais e abatimento de adiantamentos |
| VIDEO-FIN-006 | Fluxo de caixa e despesas | Financeiro | financeiro | 4 min | Básico | FIN-005 | Ler o caixa (janela fixa de 6 meses, sem seletor de período) e lançar despesas; ⚠️ o modal `Nova Despesa` não expõe recorrência — o controle das fixas é externo |
| VIDEO-DOC-001 | Gerar um documento oficial | Documentos | 6 perfis | 5 min | Básico | ONB | Wizard Novo na ordem real (`Origem do Documento *` → registro → `Tipo de Documento *`), com conferência antes de gerar |
| VIDEO-DOC-002 | Gerados e Anexos | Documentos | 6 perfis | 4 min | Básico | DOC-001 | Arquivo oficial e dossiês por entidade |
| VIDEO-DOC-003 | Modelos: Studio e Biblioteca | Documentos | admin/coord/rh | 6 min | Avançado | DOC-001 | Editar, versionar, publicar e arquivar modelos |
| VIDEO-RH-001 | Cadastro do profissional | RH | rh | 4 min | Básico | ONB | Cadastrar com profissão, `Classificação na Escala` e status corretos; ⚠️ `Valor Plantão (R$) *` bloqueia o salvamento |
| VIDEO-ADM-001 | Usuários e perfis | Administração | admin | 5 min | Intermed. | ONB | Criar usuários com os 5 obrigatórios (inclui `CPF *`, `Celular *` e `Cargo *`) e menor privilégio; desativar no desligamento |
| VIDEO-ADM-002 | Sistema e Motor de Escalas | Administração | admin | 6 min | Avançado | ADM-001 | Tema global, perfis/módulos e catálogos estruturais |
| VIDEO-ADM-003 | Backup, Auditoria e Saúde | Administração | admin | 6 min | Avançado | ADM-001 | Rotina de backup, leitura da Saúde e o que a Auditoria cobre; ⚠️ criar/editar usuário não deixa rastro na aba Auditoria |
| VIDEO-FIM-001 | Jornada completa: do lead ao caixa | Integração | todos | 8 min | Síntese | trilha do perfil | Ver a esteira inteira funcionando de ponta a ponta |

**Roteiros:** [roteiros/](roteiros/) — um arquivo por área (`ROTEIROS-<ÁREA>.md`),
uma seção completa por vídeo (metadados, 8 seções, narração destacada).

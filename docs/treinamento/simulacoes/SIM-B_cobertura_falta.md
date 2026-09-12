# SIMULAÇÃO B — FALTA E COBERTURA SOB PRESSÃO

| Código / Versão / Data | SIM-B · 1.1.0 · 28/08/2026 (correção ACAD-CONT-001/002/003 — ver changelog) |
|---|---|
| Papel | coordenacao · Duração ~45 min · Ambiente: homologação |

## Enredo

Sexta-feira, 6h40. A cuidadora titular do plantão **diurno de hoje** do sr.
Antônio avisa que não vem (atestado). À noite, a titular **noturna** de dona
Helena também não poderá ir. Ainda hoje, chega a notícia de que o sr. José foi
**internado** e ficará 10 dias no hospital.

*(Preparação do instrutor: remover a diurna de hoje do paciente A — deixando o
turno **vazio**, para exercitar a armadilha do `titular` da tarefa 6; e trocar a
noturna de hoje do paciente B por outra titular, para que o caso 2 seja uma
substituição com titular presente.)*

## Roteiro do aluno

> **Aviso ao instrutor e ao aluno.** Esta simulação NÃO tem um botão mágico. O
> sistema **não oferece** "Solicitar Cobertura", ranking de candidatas nem modo
> automático/assistido: a coordenação **diagnostica** numa visão e **age** noutra,
> escolhendo a substituta com a própria cabeça. O que se avalia aqui é justamente
> isso — o julgamento humano e o registro manual do que o sistema não registra.

| # | Tarefa | Critério |
|---|---|---|
| 1 | Abrir **Escala → visão Cobertura** e identificar os 2 buracos do dia, dizendo em que classe cada paciente caiu (**Coberto / Parcialmente Coberto / Sem Cobertura / Sem Configuração**) | Ambos localizados sem ajuda (sem depender do sino ⚠️); classes nomeadas corretamente |
| 2 | Constatar em voz alta que a visão Cobertura **não tem botão de ação e não tem linha clicável**, e anotar paciente + data para agir na visão **Lista** | Diz sem hesitar que ali só se diagnostica; não fica procurando botão inexistente |
| 3 | Na visão **Lista**, acionar o botão **⟳** da célula do **diurno** do sr. Antônio (tooltip **"Substituir diurno"**) e, no modal **"🔄 Substituir Profissional(is)"**, escolher a `Substituta` — verbalizando as 3 checagens humanas (ativa? sem conflito no dia/turno? sem 24h em duas casas?) → **`Salvar Atendimento`** | Escolha justificada pelo aluno, não pelo sistema; ⚠️ a lista é alfabética e traz **todas as ativas** — nenhum score |
| 4 | Repetir no **noturno** de dona Helena, checando antes que a escolhida **não** está em outra casa naquela noite | Sem conflito; se o servidor recusar no salvamento, trocar candidata (não insistir) |
| 5 | Abrir a aba **Timeline** de um dos dois pacientes e constatar que **nada foi registrado**; escrever a substituição nas **observações do atendimento** | Constata a ausência de rastro sem ser induzido; observação escrita e objetiva |
| 6 | Se algum dos turnos estava **vazio** (não apenas sem titular presente), mostrar que o registro ficou como **`titular`** e não como `substituicao` | ⚠️ Armadilha identificada e compensada por escrito |
| 7 | Registrar a **Internação** do sr. José (Workspace → evento) | Status `internado`; atendimentos futuros cancelados |
| 8 | Conferir na visão Cobertura o efeito da internação e a agenda liberada das profissionais dele | Leitura correta; nenhuma realocação "de cabeça" |
| 9 | Registrar o resumo do dia dos pacientes afetados pelo caminho que existe: **Workspace → Gerar Documento → "Registro de Intercorrência"** (ou observação no atendimento) | Texto objetivo e profissional; ⚠️ o aluno sabe que **não existe** formulário de "Ocorrência" e que o botão **Nova Ocorrência** apenas navega para **Reabilitação** |
| 10 | Rodar **Pendências** e higienizar a Central de **Alertas** relacionados já resolvidos | Pendências tratadas; alertas obsoletos justificados (⚠️ não somem sozinhos) |

## Perguntas do avaliador

1. A substituição feita pela tela deixa rastro no sistema? Onde fica, então, a
 prova de que a titular faltou e quem cobriu — e de quem é essa
 responsabilidade?
2. O que o sistema **não** faz por você na hora de escolher a substituta? (Espera-se:
 não rankeia, não filtra por disponibilidade, não checa status — a lista é
 alfabética com todas as ativas.)
3. O alerta de escala avisaria destes buracos? Por quê (limitação ativa)?
4. O que impede — e o que NÃO impede — o sistema quando você tenta escalar alguém
 em conflito? Quais são as 3 checagens humanas?
5. O turno estava vazio e você atribuiu alguém. Como o registro é gravado, e que
 consequência isso tem para quem for auditar o mês?
6. Quando o sr. José voltar, qual ação retorna a operação (Reativação) e o que
 você confere em seguida?

**Aprovação:** 10 tarefas concluídas pelo caminho que existe em tela + respostas
corretas às 6 perguntas. **Reprova automaticamente** quem procurar (ou afirmar que
existe) um botão "Solicitar Cobertura"/ranking, ou quem disser que a substituição
"ficou na timeline".

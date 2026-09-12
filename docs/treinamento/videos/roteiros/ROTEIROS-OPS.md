# ROTEIROS — Operação (VIDEO-OPS-001 a 006)

> Convenções: ver ROTEIROS-ONB.md.

---

## VIDEO-OPS-001 — Pacientes: cadastro correto (4 min · coordenação · Básico)

**Telas:** SCR-OPS-001/002.

1. **Introdução** — NARRAÇÃO: "O cadastro do paciente é o alicerce: modalidade e
 dias errados aqui viram escala e fatura erradas ali na frente."
2. **Aprendizado** — Quando cadastrar direto (e quando NÃO); qual botão abre de
 fato o cadastro; os campos que dirigem escala e faturamento.
3. **Contexto** — NARRAÇÃO: "O caminho oficial de entrada é a ativação do
 contrato — ela já cria o paciente. O cadastro direto serve a correções e casos
 administrativos; usá-lo para 'adiantar' um contrato em andamento gera
 duplicidade."
4. **Navegação** — [TELA: Assistência → Pacientes; lista, filtros, status; parar
 nos três botões do topo: **`Novo Paciente`**, **`Cadastrar Paciente Existente`** e
 **`Importar via Excel`**] ⚠️ NARRAÇÃO: "Antes do primeiro clique, o aviso que
 economiza uma tarde: o botão **Novo Paciente** não cadastra paciente. Ele abre o
 modal **'Novo Estudo Comercial'** — e o próprio modal avisa que o cadastro de
 Paciente só é criado depois do fluxo oficial: Estudo Comercial, Proposta,
 Conversão. Quem quer cadastrar agora clica em **Cadastrar Paciente Existente**,
 ao lado de Importar via Excel." [TELA: clicar em **Novo Paciente**, deixar o
 modal **"Novo Estudo Comercial"** abrir, fechar sem salvar].
5. **Execução** — [TELA: **`Cadastrar Paciente Existente`** → modal **"Novo
 Paciente"**; aba **Dados**: `Nome Completo *` (o único obrigatório) e o restante
 da identificação; aba **Escala Cliente**: destacar **`Tipo de Atendimento
 Contratado`** e a **`Grade Semanal de Atendimento`** — Diurno, Noturno, 24h ou
 Folga em cada dia; aba **Financeiro**: forma de cobrança e responsável
 financeiro; **`Cadastrar Paciente`**; localizar pela busca] NARRAÇÃO: "Salvar não
 é confirmar: a confirmação é achar o paciente na lista pela busca — é ali que se
 descobre, por exemplo, que criou um segundo registro para quem já existia."
6. **Resultado** — Paciente localizável, com modalidade que gera escala correta.
7. **Erros comuns** — ⚠️ NARRAÇÃO: "Dois erros que este vídeo existe para evitar.
 O primeiro: clicar em Novo Paciente e preencher um Estudo Comercial inteiro
 achando que cadastrou o paciente — a lista continua sem ele. O segundo: trocar o
 responsável financeiro sem registrar. Essa troca não guarda histórico hoje;
 escreva nas observações quem era, quem passa a ser e a data."
8. **Encerramento** — "Cadastro sólido. Agora, o cockpit de cada caso."

## VIDEO-OPS-002 — Workspace do Paciente (5 min · coordenação · Básico)

**Telas:** SCR-OPS-003/004.

1. **Introdução** — NARRAÇÃO: "Uma tela, o caso inteiro."
2. **Aprendizado** — KPIs do cabeçalho; 7 abas — e as duas que não entregam o que
 o nome promete; ações rápidas; alertas do paciente.
3. **Contexto** — NARRAÇÃO: "Receita e margem do mês, próxima supervisão, próximo
 faturamento e a escala de hoje — o cabeçalho responde 'como está este caso?'
 antes de qualquer clique."
4. **Navegação** — [TELA: clicar no paciente; abrir a aba **Resumo** e **deixar o
 erro aparecer** — "Erro ao carregar dados / Não foi possível carregar o resumo
 deste paciente", com o botão **Tentar novamente**; clicar nele e mostrar que não
 resolve] ⚠️ NARRAÇÃO: "Comece sabendo disto: a aba Resumo não carrega. Não é este
 paciente, não é a sua permissão e não é o Workspace fora do ar — logo acima, o
 cabeçalho, o painel de alertas e a Atividade Recente estão de pé, porque ficam
 fora das abas. A rotina, então, é esta: ler o cabeçalho e ir direto à aba do
 assunto." [TELA: percorrer Assistencial → Operacional → Comercial → Financeiro →
 Documentos → Timeline].
5. **Execução** — [TELA: painel de alertas do paciente com 'Concluir configuração']
 NARRAÇÃO: "O painel de alertas aponta o que falta configurar — escala padrão,
 plano assistencial — com atalho direto."
 [TELA: clicar em **Nova Ocorrência** e **deixar a navegação acontecer** até a
 tela **Reabilitação** (`/eventos-assistenciais`)] ⚠️ NARRAÇÃO: "Repare no que
 acabou de acontecer. 'Nova Ocorrência' não abriu formulário nenhum: é um atalho
 de navegação, e ele nos trouxe para a Reabilitação. Não existe cadastro de
 ocorrência no sistema."
 [TELA: voltar ao Workspace e abrir a aba **Timeline**, mostrando-a **vazia**]
 ⚠️ NARRAÇÃO: "E esta aba, a Timeline do paciente, nunca recebe eventos. Nenhum
 ponto do sistema escreve nela. Ela vai continuar assim com o caso inteiro
 rodando — então nunca diga a ninguém que 'ficou registrado na timeline'."
 [TELA: **Gerar Documento** → modelo **"Registro de Intercorrência"** → documento
 gerado aparecendo na aba **Documentos**] NARRAÇÃO: "O caminho que realmente
 grava um fato pontual é este: Gerar Documento, modelo Registro de
 Intercorrência. Fica oficial, versionado e arquivado na aba Documentos. A
 alternativa rápida é a observação do atendimento do dia, na Escala."
6. **Resultado** — Leitura completa do caso em menos de um minuto, e o fato do dia
 guardado onde ele de fato fica.
7. **Erros comuns** — Ignorar o painel de alertas do paciente; procurar um
 formulário de ocorrência que não existe; ⚠️ prometer rastro na Timeline do
 paciente; ⚠️ abrir chamado dizendo que "o Workspace está fora do ar" ao ver o
 erro da aba Resumo — o defeito é conhecido e localizado nessa aba; registrar fato
 relevante só no WhatsApp.
8. **Encerramento** — "Caso na mão. Próximo: a tela onde a operação acontece."

## VIDEO-OPS-003 — Escala: as 4 visões (5 min · coordenação · Básico)

**Telas:** SCR-OPS-006/007/008/009.

1. **Introdução** — NARRAÇÃO: "A Escala tem quatro lentes — cada pergunta do dia
 tem a sua."
2. **Aprendizado** — Lista, Calendário, Cobertura, Por Profissional; os 10 KPIs do
 período; os períodos disponíveis.
3. **Contexto** — NARRAÇÃO: "Primeiro, o de que estamos falando: os **KPIs do topo
 da própria tela Escala** — não os widgets da faixa do topo do sistema, que têm
 ressalva própria e não entram aqui. São **dez**, e falam a língua do plantão
 real: Turnos previstos, Turnos cobertos, Turnos descobertos, Cobertura, Total de
 Atendimentos, Profissionais Escalados, Pacientes Cobertos, Pacientes Sem
 Cobertura, Horas Programadas e Plantões Programados — cuidadora, data e turno,
 nunca contagem de registros."
4. **Navegação** — [TELA: alternar as 4 visões; abrir o seletor de período e mostrar
 **Dia · Mês · Ano · 60 · 90 · 120 dias · personalizado**; apontar a linha
 **"Calculado para <data> a <data>"** logo abaixo dos KPIs] NARRAÇÃO: "Leia essa
 linha antes de citar qualquer número: sem período definido, a tela calcula sobre
 o mês atual — e é fácil apresentar como 'do trimestre' um número que é do mês."
5. **Execução** — NARRAÇÃO por visão: "Lista: uma linha por atendimento — data,
 paciente, diurno, noturno, cobertura, status. Calendário: o mês centrado no
 paciente — sol para diurno, lua para noturno; clique no dia e veja todos os
 pacientes com observações. Cobertura: onde estão os buracos — ela classifica cada
 paciente em Coberto, Parcialmente Coberto, Sem Cobertura e Sem Configuração, e é
 a sua tela de rotina diária. Por Profissional: a agenda de cada cuidadora — a
 visão que responde se a pessoa já tem plantão naquele dia."
6. **Resultado** — Você escolhe a lente certa em vez de caçar informação.
7. **Erros comuns** — Viver só na Lista; conferir cobertura pelo sino de alertas
 (⚠️ plantão descoberto isolado não alerta — a fonte é a visão Cobertura).
8. **Encerramento** — "Lentes dominadas. Vamos gerar o período."

## VIDEO-OPS-004 — Gerar escala e atendimento manual (7 min · coordenação · Intermediário)

**Telas:** SCR-OPS-010/011.

1. **Introdução** — NARRAÇÃO: "Gerar escala é materializar o combinado do contrato
 em plantões reais — sem duplicar e sem conflito."
2. **Aprendizado** — As 3 origens da geração; edição pontual; as 3 checagens
 humanas.
3. **Contexto** — NARRAÇÃO: "O gerador respeita duas travas do sistema: não
 duplica período já gerado e recusa conflito — a mesma profissional não fica em
 dois lugares no mesmo dia e turno, nem pela tela, nem por fora dela."
4. **Navegação** — [TELA: Escala → **`Gerar Escala`**; modal com **`Paciente`**,
 **`Origem da Escala`**, **`Período`** e as datas **`Data de Início`** /
 **`Data de Fim`** (a de fim só editável no período personalizado)] NARRAÇÃO: "O
 campo que decide tudo chama-se **Origem da Escala**, e tem três opções: **Pelo
 PAD (modalidades)**, que gera os turnos das modalidades SEM atribuir profissional;
 **Pelas Alocações (profissional × paciente)**, para o paciente que já tem equipe
 fixa; e **Pela Escala Padrão do paciente**, o caminho dos casos já configurados
 assim. O texto abaixo do campo explica o que cada uma usa. E é um paciente por
 vez: o modal não gera para vários de uma só passada."
5. **Execução** — [TELA: **`Gerar Escala`** → ler o resultado na tela: quantos
 atendimentos foram gerados, quantos dias foram pulados e a lista de conflitos;
 conferir na visão Cobertura] ⚠️ NARRAÇÃO: "Se a origem foi **Pelo PAD
 (modalidades)**, o período nasce inteiro descoberto — de propósito, porque a
 alocação será decidida depois pela coordenação. Não é falha da geração: é a
 origem que você escolheu. Quem espera a escala pronta e não abre a Cobertura
 descobre isso na véspera do primeiro plantão."
 [TELA: **`Adicionar Atendimento`** → percorrer o modal inteiro: `Data *`,
 `Paciente *`, o bloco **☀️ Diurno** com Profissional e Observações próprios, o
 bloco **🌙 Noturno** igual, e o resumo **Faturamento / Custo / Lucro** calculado
 sozinho; **`Salvar Atendimento`**] ⚠️ NARRAÇÃO: "Repare no que este modal **não**
 tem: nenhum campo para declarar se a pessoa entra como titular ou como
 substituta. Esse rótulo só aparece no outro caminho — o botão ⟳ da célula do
 turno, tema do próximo vídeo. E as Observações são de cada turno, não do dia: o
 que você escreve no bloco Diurno não aparece no Noturno. Antes de salvar, três
 conferências que o sistema hoje NÃO faz por você: ⚠️ a profissional está ativa?
 ⚠️ o paciente está ativo? ⚠️ e ela não está fazendo 24 horas em duas casas —
 diurno numa, noturno noutra? O sistema aceita os três; a responsabilidade é do
 operador. Conflito real de agenda, esse sim, é recusado com mensagem clara."
6. **Resultado** — Período gerado, buracos visíveis, edições auditadas.
7. **Erros comuns** — ⚠️ NARRAÇÃO: "Mais duas ressalvas ativas: a variante 24x48
 do catálogo não gera atendimentos — use 24 horas ou 24x24; e a exportação para
 Excel hoje ignora o filtro de período — confira o arquivo exportado."
8. **Encerramento** — "Escala de pé. E quando alguém falta? Próximo vídeo."

## VIDEO-OPS-005 — Cobertura e substituição (6 min · coordenação · Intermediário)

**Telas:** SCR-OPS-008/011.

1. **Introdução** — NARRAÇÃO: "Falta acontece. E aqui vai a primeira verdade deste
 vídeo: o sistema não resolve a falta por você. Ele mostra onde está o buraco —
 quem escolhe quem cobre é você."
2. **Aprendizado** — Visão Cobertura como diagnóstico; substituição manual pela
 visão Lista; o que o sistema NÃO faz (ranking, timeline, marcação de
 substituição).
3. **Contexto** — ⚠️ NARRAÇÃO: "Antes de qualquer clique, o que não existe: não há
 botão 'Solicitar Cobertura', não há lista de candidatas com nota, não há modo
 automático nem assistido, e não há configuração da empresa para isso. O motor
 que faria essa escolha existe no back-end do produto, mas nenhuma tela o aciona.
 Se você já ouviu falar desse fluxo, esqueça: ele não está no seu dia a dia. O
 que existe são duas visões com papéis diferentes — a Cobertura diagnostica, a
 Lista age."
4. **Navegação** — [TELA: Escala → visão **Cobertura**; mostrar os 4 contadores
 **Coberto · Parcialmente Coberto · Sem Cobertura · Sem Configuração** e clicar
 em um deles para filtrar; percorrer a tabela **Paciente | Cobertura | Turnos
 Cobertos / Esperados no Mês**] ⚠️ NARRAÇÃO: "Repare no que esta tela **não**
 tem: nenhum botão de ação, e as linhas não são clicáveis. Ela responde 'quem
 está descoberto', e só. Anote o paciente e o dia." [TELA: tentar clicar numa
 linha e nada acontecer — mostrar de propósito].
5. **Execução** — [TELA: voltar para a visão **Lista**; localizar a linha do
 paciente na data; **passar o mouse na célula do turno** até aparecer o botão só
 de ícone **⟳** e o tooltip **"Substituir diurno"**] NARRAÇÃO: "A ação mora
 aqui: um botão de ícone, sem texto, dentro da célula do turno. Quando há
 titular, o tooltip diz 'Substituir diurno'. Quando o turno está vazio, diz
 'Atribuir diurno'." [TELA: clicar em ⟳ → modal **"🔄 Substituir
 Profissional(is)"**; percorrer `Data *`, `Paciente *`, o bloco **☀️ Diurno** com
 a linha **"Titular — <nome> · Custo cadastrado: R$ …"**, o campo **`Substituta`**,
 o bloco **🌙 Noturno**, e os campos de Faturamento / Custo / Lucro] [TELA: abrir
 o select `Substituta` e **rolar a lista inteira**, mostrando que ela vem em
 ordem alfabética e sem nenhuma marca de disponibilidade] ⚠️ NARRAÇÃO: "Esta
 lista é simplesmente todas as profissionais ativas, em ordem alfabética. Sem
 nota, sem ranking, sem filtro de quem está livre. As três checagens são suas, em
 voz alta, antes de escolher: ela está ativa? Ela já não está escalada neste dia
 e turno? E ela não vai fazer vinte e quatro horas em duas casas? O servidor
 recusa o conflito real no salvamento — se recusar, troque a candidata, não
 insista." [TELA: escolher a substituta → **`Salvar Atendimento`** → a linha da
 Lista atualizada com o novo nome no turno].
 [TELA: abrir a aba **Timeline** do paciente e mostrá-la **vazia**] ⚠️ NARRAÇÃO:
 "E agora a parte que protege você: essa troca **não** gerou timeline e **não**
 gerou registro de auditoria. Foi uma atualização direta no atendimento. O único
 rastro de que houve substituição é o que você escrever nas observações — escreva."
 ⚠️ NARRAÇÃO (sobre a tela do atendimento salvo): "Mais uma armadilha: se o turno
 estava **vazio** e você atribuiu alguém, o sistema grava essa pessoa como
 **titular** — não como substituição. Para o sistema, nunca houve troca. Se isso
 importa para o pagamento ou para a conversa com a família, registre por escrito."
6. **Resultado** — Buraco diagnosticado na Cobertura, turno preenchido pela Lista,
 e a troca documentada por escrito porque o sistema não a documenta.
7. **Erros comuns** — ⚠️ NARRAÇÃO: "Três erros que este vídeo existe para evitar:
 procurar na tela um botão 'Solicitar Cobertura' que não existe; dizer à família
 ou ao financeiro que 'está na timeline' quando não está; e atribuir alguém a um
 turno vazio achando que ficou registrado como substituição. E o de sempre:
 resolver no telefone e não lançar no sistema."
8. **Encerramento** — "Cobertura sob controle — com as mãos, e com o registro que
 você mesmo faz. Falta a rotina de vigilância."

## VIDEO-OPS-006 — Pendências e Alertas (5 min · coordenação · Intermediário)

**Telas:** SCR-OPS-012/013.

1. **Introdução** — NARRAÇÃO: "Duas ferramentas de vigilância — e é crucial saber
 o que cada uma enxerga."
2. **Aprendizado** — Rotina de Pendências; origem real de cada alerta; limitações
 atuais.
3. **Contexto** — NARRAÇÃO: "Pendências é um motor confiável e sem duplicatas:
 pode gerar quantas vezes quiser. Alertas nascem de automações no servidor —
 úteis, mas com limites conhecidos nesta versão."
4. **Navegação** — [TELA: Administração → Pendências → **`Gerar Pendências`** → a
 lista, com os cards de severidade] [TELA: Gerencial → Alertas; o filtro
 **`Tipo de Alerta`** com os seis tipos e os cards de contador].
5. **Execução** — NARRAÇÃO: "Trate cada pendência como item de fila: recebimento
 com valor zero, profissional inativo em atendimento futuro — resolva e
 registre. Nos alertas, saiba ler: ⚠️ um plantão descoberto isolado não dispara
 alerta; ⚠️ um recebimento sem data de vencimento nasce como 'vencido'; ⚠️ e
 nenhum alerta se resolve sozinho quando a causa é resolvida — higienize ao
 tratar. Acima de quinhentos ativos, os contadores por tipo erram."
 [TELA: parar no card **Documentos dos Profissionais**, marcando **zero**]
 ⚠️ NARRAÇÃO: "E este card, o sétimo: ele existe na tela e nunca sai de zero,
 porque nada no sistema gera esse tipo de alerta hoje. Zero aqui não é informação
 sobre a documentação da equipe."
6. **Resultado** — Vigilância com as expectativas corretas.
7. **Erros comuns** — Usar alertas como fonte única; deixar a Central acumular
 ruído sem higiene.
8. **Encerramento** — "Operação vigiada. O que a operação produz, o financeiro
 apura — trilha Financeiro."

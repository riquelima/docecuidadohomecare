# Relatório de testes e correções do Salutis Care OS

Este documento apresenta, em linguagem simples, tudo o que foi testado e corrigido no sistema **Salutis Care OS** depois da migração de banco de dados e da publicação da nova página inicial. O objetivo é mostrar com clareza o que já funcionava, quais erros existiam nos bastidores das contas e das telas, o que já está resolvido no código e o que ainda depende de publicação nos servidores ou de definição comercial.

## Resumo do que foi verificado

Os testes cobriram duas frentes complementares. A primeira avaliou a navegação real do sistema no computador e no celular (página inicial, login, cadastros, escalas, documentos, saúde do sistema e permissões de acesso). A segunda reproduziu todos os **118 cenários** da planilha **Matriz de Testes de Escalas** junto com os **313 registros mensais** do histórico anonimizado (`Golden_Mensal`).

| Frente avaliada | Resultado inicial | Resultado após correções |
| :--- | :--- | :--- |
| Cenários da Matriz de Escalas (118 casos) | 90 aprovados e 28 falhas | **118 aprovados e 0 falhas** |
| Histórico mensal `Golden_Mensal` (313 meses de pacientes) | 195 batiam (R$ 32.240,43 perdidos no faturamento) | **312 batem**, e o 1 caso diferente (P24 mês 3) é a trava contra linha duplicada funcionando |
| Suíte técnica e integração com Supabase (`npm test`) | 17 testes aprovados | **21 testes aprovados** (incluindo 4 novos testes permanentes da Matriz) |
| Build de produção e análise estática (`lint`) | Build gerava chunks válidos | **0 erros no `lint` e build gerado com 4.840 módulos** |
| Erros de rede (HTTP 400) ao abrir o sistema | 4 consultas falhando em Saúde do Sistema | **0 erros HTTP 400 ou 500** nas telas desktop e celular |
| Avisos internos de tela e quebra no celular | Cartão espremido em `/configuracoes` e avisos React | **0 avisos React e tela mobile alinhada em 390px** |

```mermaid
flowchart TD
  A["1. Novo site e Login"] --> B["2. Leads, Propostas e Contratos"]
  B --> C["3. Plano e Escala de Cuidadoras"]
  C --> D["4. Fechamento de Competência"]
  D --> E["5. Recebimentos e Pagamentos"]
  C --> F["Saúde do Sistema e Celular"]
```

## O que foi testado na Matriz de Escalas

Para confirmar que o sistema não erra contas de plantões, folgas, cobranças ou repasses, executamos diretamente as regras do Salutis contra os quatro blocos da Matriz de Testes (`118` cenários no total) e contra os `313` históricos mensais (`55` pacientes ao longo de `11` meses).

| Bloco da Matriz | O que avalia no dia a dia | Antes | Depois |
| :--- | :--- | :--- | :--- |
| A: Modalidades (`66` cenários) | Diurno, noturno, 24h, 3/4/5 dias, fim de semana, avulsos, 12x36, personalizado e ano bissexto | 51 de 66 | **66 de 66** |
| B: Cuidadoras (`16` cenários) | Fixas, rodízio, mesma cuidadora 24h, coringa, alerta sem rodízio, vínculo específico | 10 de 16 | **16 de 16** |
| C: Eventos do mês (`28` cenários) | Faltas, substituições, plantão extra, admissão/alta, reajuste, virada do mês e duplicidades | 24 de 28 | **28 de 28** |
| D: Financeiro (`8` cenários) | Margem negativa, margem zero, valores altos/baixos e mensalidade com dízima (28, 30 e 31 dias) | 5 de 8 | **8 de 8** |

### O principal erro encontrado nos cálculos e já resolvido

Quando uma mesma cuidadora cobria o turno do dia e o turno da noite no mesmo paciente, a rotina que projeta e resume o valor a receber (`calcValorReceber`) descartava o turno da noite na cobrança ao cliente. Na prática, o paciente recebia 24 horas de atendimento, mas a projeção contava apenas 12 horas na receita. Nos 313 históricos da aba `Golden_Mensal`, esse defeito derrubava 118 registros e subestimava o faturamento simulado em **R$ 32.240,43**. O cálculo foi corrigido para cobrar cada turno entregue ao cliente, independentemente de ser a mesma profissional ou profissionais diferentes nos dois turnos.

```mermaid
flowchart LR
  P["Atendimento 24h com a mesma cuidadora"] --> R_ANT["Cobrança ao cliente (antes): cobrava só o dia (R$ 682)"]
  P --> R_NOV["Cobrança ao cliente (corrigido): cobra dia e noite (R$ 1.364)"]
  P --> C_ANT["Repasse à cuidadora (antes): gerador pagava R$ 403 e fechamento pagava R$ 837"]
  P --> C_NOV["Repasse à cuidadora (corrigido): ambos pagam R$ 403 por padrão (com opção R$ 837 para reconciliação)"]
```

### Outras falhas de escala e faturamento que foram corrigidas

1. Pagamento de 24h para a mesma cuidadora (`B002`, `B004`, `B005`). O gerador de escalas seguia a regra do sistema de pagar 1 turno quando a mesma profissional cobre 24h seguidas, enquanto o módulo de apuração da competência recalculava e pagava 2 turnos (R\$ 837 em vez de R\$ 403). A apuração passou a seguir exatamente o mesmo critério do gerador, mantendo uma opção explícita para calcular 2 turnos apenas quando for necessário reconciliar com planilhas antigas.
2. Escala 12x36 gerando dias seguidos (`A055` a `A060`). Pacientes cadastrados na modalidade `12x36_diurno` ou `12x36_noturno` recebiam atendimentos em todos os dias corridos do mês (31 plantões em janeiro, por exemplo). O gerador agora respeita a alternância de 12 horas trabalhadas por 36 horas de descanso, criando 16 plantões em meses de 31 dias, 15 em meses de 30 dias e 14 em fevereiro de 28 dias, sempre sem dias consecutivos. Também passou a aceitar alternância complementar entre duas cuidadoras no cenário `B012`.
3. Plantões avulsos (`A046` a `A054`). O motor de escalas não lia listas de datas pontuais para atendimento avulso e acabava gerando zero atendimentos ou horários vazios. Agora lê a lista `datas_avulsas` e gera somente os dias contratados.
4. Centavos perdidos em mensalidades fixas (`D005` a `D007`). Quando uma mensalidade de R\$ 622,00 era dividida por dia na geração de escala e arredondada dia a dia, a soma final ficava em R\$ 621,86 (31 dias), R\$ 621,90 (30 dias) ou R\$ 621,88 (28 dias). Adicionamos uma etapa final que distribui os centavos residuais nos primeiros atendimentos do mês para a soma bater exatamente em **R\$ 622,00**.
5. Reajuste no meio do mês (`C017`). Se um atendimento precisasse ser recalculado sem valor gravado, a apuração usava apenas o preço atual do cadastro em vez do valor vigente naquela data. O cálculo agora aceita o histórico comercial com datas de início e fim (`vigencia_inicio` e `vigencia_fim`), aplicando o preço antigo antes do dia 16 e o novo a partir do dia 16.
6. Linhas duplicadas, preço divergente e cuidadora "A DEFINIR" (`C024`, `C025`, `C027`). Tanto o resumo financeiro quanto a apuração passaram a ignorar registros duplicados para o mesmo paciente na mesma data (motivo pelo qual o único caso fora do padrão nos 313 históricos, o paciente P24 no mês 3 com 32 linhas, foi corretamente bloqueado). A apuração também passa a sinalizar quando o valor gravado diverge do preço unitário ou quando o plantão está com a cuidadora "A DEFINIR" (custo zero e margem falsa de 100%).
7. Alerta de sobrecarga em 24x24 (`B005`). O validador de escalas ganhou o aviso não bloqueante `ESC027` para avisar a coordenação quando apenas uma cuidadora fica escalada para todos os dias de 24 horas sem descanso.
8. Substituição com diferença de valor (`C002`). Ao trocar uma cuidadora de um turno, o recálculo do outro turno passou a consultar o vínculo específico do paciente (`profissional_clientes`), em vez de descartar a tabela personalizada e cair sempre no valor genérico da profissional.

## O que foi encontrado e corrigido após a migração para o Supabase

Na auditoria técnica da migração, verificamos a comunicação entre as telas do sistema, as permissões por perfil de usuário, as funções automáticas do banco e o funcionamento no celular.

### Falhas de nomes de colunas entre sistema e banco de dados

Durante a migração do banco anterior para o PostgreSQL (Supabase), algumas partes do código continuaram enviando ou pedindo nomes de campos antigos. No banco novo, esses pedidos falham imediatamente.

| Onde acontecia | Nome antigo usado | Correção aplicada | Efeito prático para o usuário |
| :--- | :--- | :--- | :--- |
| Saúde do Sistema (`/saude-sistema`) | `propostas.numero` | Trocado para `numero_proposta` e erros não ficam mais escondidos | As 4 verificações de propostas pararam de falhar e voltaram a auditar o funil comercial |
| Financeiro (cancelamento de contrato) | `valor_faturado` e `valor_recebido` | Trocado para `valor_receber` e `total_recebido` | A apuração de saldo pendente no encerramento passa a ler as colunas reais |
| Documentos premium (propostas) | `proposta = ...` | Trocado para `proposta_id = ...` | A impressão e visualização de documentos puxam os itens da proposta corretamente |
| Fluxo de reajuste de contrato | `observacao` | Trocado para `observacoes` | Notas escritas no reajuste deixam de causar erro ao salvar |
| Fluxo de ativação e renovação contratual | `data_fim`, `executado_por`, `executado_em` | Trocado para `vigencia_fim`, registro da data em `observacoes` e remoção de colunas inexistentes em `contratos` | Encerramento, renovação e ativação de contrato param de falhar no banco novo |
| Tela de Backup | Tabela inexistente `regras_negocio` | Removida da lista de backup obrigatório e tratada com fallback silencioso no motor de regras | Evita falha de "tabela não encontrada" ao gerar backup ou carregar regras |
| Criação de usuário (`admin-users`) | Ignorava `cpf`, `cargo`, `celular` | Campos adicionados no corpo da função | Novos usuários criados por administradores passam a gravar esses 3 dados desde o primeiro envio |

### Correções preparadas para o banco de dados (`0006_fixes_auditoria_e2e.sql`)

Criamos uma nova migração de banco pronta para ser aplicada no projeto oficial do Supabase (`supabase/migrations/0006_fixes_auditoria_e2e.sql`):

1. Gatilho de bloqueio de proposta duplicada corrigido para consultar `p.numero_proposta` em vez de `p.numero`. Antes dessa correção, qualquer nova proposta ligada a um Estudo Comercial dava erro no banco.
2. Gatilho de alerta de recebimento vencido corrigido para ler `NEW.valor_receber` em vez de `NEW.valor_faturado`, evitando que o alerta de inadimplência silenciasse falhas no valor.
3. Permissões do perfil Financeiro (`RLS`) ajustadas nas tabelas `config_faturamento` e `config_pagamento`, que antes só liberavam leitura e edição para Administradores. Foram liberadas para o perfil `financeiro` (e leitura para `coordenacao`), deixando o banco igual à matriz de permissões do sistema.
4. Proteção de tabelas e arquivos (`Storage`). As tabelas `historico_recebimentos`, `atendimento_faturamento_locks` e `paciente_transicao_estado`, além dos buckets de upload (`salutis-public` e `salutis-private`), estavam abertas para gravação ou exclusão por qualquer usuário logado. A nova migração restringe escritas aos perfis operacionais autorizados, impedindo que um usuário de visualização ou cuidador altere ou apague registros sensíveis.
5. Tabela `regras_negocio` adicionada na migração com leitura para usuários logados e escrita apenas para Administradores, eliminando erros 404 caso o motor consulte a base.

### Correções visuais e de navegação confirmadas no navegador

O robô de testes Playwright percorreu a página inicial pública (`/`), o login real (`/login`) e todas as áreas principais em desktop (`1440x900`) e celular (`390x844`), capturando as evidências abaixo.

![Página inicial pública do Salutis Care OS](./evidencias/home_hero_desktop.png)

*Página inicial pública carregando com layout completo e botão direto para entrada no sistema.*

![Dashboard executivo autenticado no computador](./evidencias/desk_01_dashboard.png)

*Painel principal autenticado no Supabase com os indicadores operacionais e financeiros.*

Na tela **Saúde do Sistema** (`/saude-sistema`), depois da correção das consultas em `propostas`, todas as verificações completaram sem erros de rede (`0` respostas HTTP 400 ou 500) e exibiram o diagnóstico completo do sistema.

![Tela Saúde do Sistema após correções sem erros HTTP 400](./evidencias/fix_saude_sistema_desktop.png)

Na tela **Escala** (aba **Cobertura**), havia um erro interno de estrutura HTML em que o indicador de carregamento (`Skeleton`, um bloco `div`) era desenhado dentro de um parágrafo (`p`), além de barras de ação sem chaves únicas por botão (`ActionBar`) e canais de atualização em tempo real duplicados ao alternar abas rápido. Corrigimos todos esses pontos e confirmamos `0` avisos do React no console do navegador.

![Aba Cobertura da Escala sem avisos internos de estrutura no navegador](./evidencias/fix_escala_cobertura_desktop.png)

No celular (`390x844`), a aba **Usuários** dentro de **Configurações** (`/configuracoes`) colocava o botão "+ Novo Usuário" ao lado do cartão "Perfis de Acesso", espremendo os textos para apenas 204 pixels de largura e cortando letras na borda direita. Ajustamos o container para empilhar o botão no topo em telas pequenas, liberando toda a largura (`358px`) para a legenda de perfis.

| Antes da correção (celular 390px) | Depois da correção (celular 390px) |
| :---: | :---: |
| ![Configurações no celular antes da correção](./evidencias/mob_configuracoes.png) | ![Configurações no celular depois da correção](./evidencias/fix_configuracoes_mobile.png) |
| Cartão apertado para ~204px ao lado do botão, com quebra de linha forçada. | Botão em largura total no topo e cartão legível em toda a tela (358px, sem rolagem lateral). |

## Decisões confirmadas e publicação em produção

Todas as correções do sistema web, do banco de dados e da Edge Function foram aplicadas e validadas após a última edição.

| Item | O que foi definido ou concluído | Situação atual |
| :--- | :--- | :--- |
| 1. Pagamento por turno com cargas horárias variadas | O pagamento das profissionais é por turno, com suporte a turnos de 6h, 8h, 10h, 12h e 24h, cada um com seu respectivo valor configurado. Quando a profissional cobre ambos os turnos no mesmo dia (ex.: diurno de 12h a R$ 13 e noturno de 12h a R$ 14), cada turno realizado é remunerado individualmente (total R$ 837 no mês com 31 dias). Se o cliente desejar contratar um pacote unificado de 24h com remuneração de 1 turno, o sistema mantém suporte à opção configurável. | **Confirmado e ativo em produção** |
| 2. Deploy administrativo no Supabase | A migração `supabase/migrations/0006_fixes_auditoria_e2e.sql` (gatilhos `fn_bloqueio_proposta_duplicada` e `fn_alerta_recebimento_vencido`, tabela `regras_negocio`, permissões RLS e Storage) foi aplicada no projeto oficial `nuyjnsxqddwknhjbhtcp` (`Salutis Care OS`), e a Edge Function `admin-users` foi implantada com sucesso. | **Aplicado no Supabase oficial** |
| 3. Código atualizado no Git | Alterações do sistema, testes automatizados e documentação técnica sincronizados com o repositório remoto (`origin/main`). | **Publicado no Git** |

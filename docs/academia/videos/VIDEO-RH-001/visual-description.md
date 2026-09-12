# Descrição visual — VIDEO-RH-001

| Campo | Valor |
|---|---|
| Vídeo | `VIDEO-RH-001` |
| Título | Cadastrar um profissional que salva na primeira tentativa |
| Objetivo | Cadastrar um profissional conhecendo os cinco campos que o sistema exige — inclusive o que ninguém espera — e o campo que decide se ele aparece na escala. |
| Público | RH · Coordenação · Administração |
| Curso | `TRAIN-RH-01` |
| Aulas | `aula.rh.cadastrar` |
| Pré-requisitos | VIDEO-ONB-002 — O mapa do sistema |
| Rotas | `/cuidadoras` |

Este documento descreve o vídeo cena a cena para quem for gravar a narração
humana e para quem precisar do conteúdo sem depender do áudio (§28, §43).

### Cena 1 — Profissionais — a lista e o que ela mostra (00:05.4 → 00:31.0)

**O que aparece.** A lista com as colunas Nome, Profissão, Valor Plantão, Status, Observações e Cadastro, e os filtros por status, profissão, classificação e disponibilidade.

**O que acontece.** Abrir a tela pelo menu e ler as colunas.

**O que o aluno deve observar.** que Valor Plantão é uma coluna da lista, não um detalhe escondido

**Informação que importa.** A lista já revela o que o cadastro considera essencial.

**Texto na tela.** “A lista antecipa o cadastro” — posicionado por `espaco-vazio` em (1602, 930), sem cobrir a interface

**Reservado para a voz.** Esta é a tela de Profissionais. Antes de cadastrar, olhe as colunas: nome, profissão, valor do plantão, status. A lista está dizendo o que o sistema considera essencial sobre uma profissional — e repare que valor do plantão está ali, ao lado do nome, e não escondido numa aba financeira. Guarde isso, porque daqui a pouco vai fazer diferença.

### Cena 2 — Modal "Novo Profissional" — a anatomia (00:31.0 → 00:51.0)

**O que aparece.** Um formulário longo, com dados pessoais, endereço, dados profissionais e, no fim, os campos de remuneração.

**O que acontece.** Abrir o cadastro e percorrer o formulário.

**O que o aluno deve observar.** que os asteriscos estão espalhados, e o último fica lá embaixo

**Informação que importa.** São cinco campos obrigatórios, e eles não estão agrupados.

**Texto na tela.** “Cinco obrigatórios, espalhados” — posicionado por `espaco-vazio` em (1607, 1010), sem cobrir a interface

**Reservado para a voz.** O formulário é longo: vinte e dois campos, entre dados pessoais, endereço, informação profissional e remuneração. Mas só cinco são obrigatórios, e o detalhe que causa retrabalho é que eles não estão juntos. Estão espalhados pelo formulário, e o último deles fica lá no fim.

### Cena 3 — Modal — os cinco campos que o sistema exige (00:51.0 → 01:15.0)

**O que aparece.** Nome Completo, Profissão, Tipo de Contrato e Status sendo preenchidos.

**O que acontece.** Preencher nome, profissão, tipo de contrato e status.

**O que o aluno deve observar.** os asteriscos em Nome Completo, Profissão, Tipo de Contrato e Status

**Informação que importa.** Quatro dos cinco obrigatórios estão na parte de cima.

**Texto na tela.** “Nome · Profissão · Contrato · Status” — posicionado por `espaco-vazio` em (1575, 1010), sem cobrir a interface

**Reservado para a voz.** Vamos aos cinco. Nome completo. Profissão, que vem de uma lista fechada e não é campo livre — técnica de enfermagem, cuidadora, enfermeira, e assim por diante. Tipo de contrato, que separa CLT de autônoma e muda como essa pessoa vai ser paga. E status, que começa como ativo. Quatro deles estão aqui em cima.

### Cena 4 — Modal — Classificação na Escala (01:15.0 → 01:42.2)

**O que aparece.** O campo Classificação na Escala, sem asterisco.

**O que acontece.** Preencher a classificação na escala.

**O que o aluno deve observar.** que este campo NÃO tem asterisco

**Informação que importa.** Sem classificação, a profissional não aparece para alocação na escala.

**Texto na tela.** “Sem asterisco, mas decisivo” — posicionado por `espaco-vazio` em (1510, 1010), sem cobrir a interface

**Reservado para a voz.** E agora um campo que merece atenção justamente por não ter asterisco: Classificação na Escala. É ele que diz se a pessoa é diurna, noturna, folguista ou plantonista. O sistema deixa você salvar sem preencher — mas quem faz a escala não vai encontrar essa profissional para alocar. Ou seja: o cadastro fica salvo e a operação não enxerga a pessoa. Preencha sempre.

### Cena 5 — Modal — Valor Plantão (R$) (01:42.2 → 02:10.6)

**O que aparece.** O campo Valor Plantão (R$), com asterisco, no fim do formulário.

**O que acontece.** Preencher o quinto obrigatório.

**O que o aluno deve observar.** o asterisco no Valor Plantão — o quinto obrigatório

**Informação que importa.** Sem Valor Plantão o cadastro não salva, e o sistema não explica.

**Texto na tela.** “O obrigatório que ninguém espera” — posicionado por `espaco-vazio` em (1565, 1010), sem cobrir a interface

**Reservado para a voz.** E aqui está o quinto, o que causa mais retrabalho nesta tela: Valor Plantão. Repare no asterisco. Ele parece assunto do financeiro, está no fim do formulário, e sem ele o cadastro simplesmente não conclui — o modal não fecha e você fica olhando para vinte campos preenchidos sem entender o que faltou. Preencha o valor do plantão junto com o nome, e não no fim.

### Cena 6 — Modal — conclusão (02:10.6 → 02:23.8)

**O que aparece.** O botão Cadastrar e o fechamento do modal.

**O que acontece.** Concluir o cadastro.

**O que o aluno deve observar.** o modal fechando — o sinal de que passou na validação

**Informação que importa.** O modal fechar é a confirmação de que o cadastro foi aceito.

**Texto na tela.** “Cadastrar” — posicionado por `espaco-vazio` em (1577, 1010), sem cobrir a interface

**Reservado para a voz.** Com os cinco preenchidos, é só cadastrar. E o sinal de que deu certo é o modal fechar: enquanto ele continuar aberto, alguma coisa obrigatória ficou para trás.

### Cena 7 — Profissionais — lista atualizada (02:23.8 → 02:53.0)

**O que aparece.** A nova linha na lista, com profissão, valor do plantão e status.

**O que acontece.** Localizar a profissional recém-cadastrada.

**O que o aluno deve observar.** a linha nova e o valor do plantão preenchido

**Informação que importa.** Cadastrou e apareceu — mas ainda falta a configuração de pagamento.

**Texto na tela.** “Cadastrada, mas ainda não pagável” — posicionado por `espaco-vazio` em (1566, 1010), sem cobrir a interface

**Reservado para a voz.** E lá está ela, com profissão, valor de plantão e status. Um último aviso, que é o assunto da próxima aula: cadastrada não quer dizer pagável. O valor do plantão que você acabou de informar é a referência, mas a regra de pagamento — o ciclo, a data, o centro de custo — vive numa configuração à parte. Sem ela, essa profissional trabalha e não entra na apuração.

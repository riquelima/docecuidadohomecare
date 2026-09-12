/**
 * onboarding.js — Trilha 00, obrigatória para todos os perfis.
 * ============================================================================
 * ACADEMIA-001. Conteúdo derivado dos materiais auditados
 * (`docs/treinamento/trilhas/00-onboarding/`), que por sua vez saíram da
 * auditoria TRAIN-AUD-001/002 — nenhuma funcionalidade aqui é presumida.
 *
 * Convenção de IDs (estáveis, nunca renomeados):
 *   curso.<area>.<slug>   ·   aula.<area>.<slug>
 */

import { curso, modulo, aula, NIVEL, TIPO_BLOCO as T } from '../schema.js';

const cursoNavegacao = curso({
  id: 'curso.onb.navegacao',
  codigo: 'TRAIN-ONB-01',
  titulo: 'Primeiro acesso e navegação',
  objetivo: 'Entrar no sistema com segurança, reconhecer as áreas da tela e encontrar qualquer registro em segundos.',
  perfis: ['admin', 'financeiro', 'coordenacao', 'enfermagem', 'comercial', 'rh', 'cuidador', 'visualizacao'],
  nivel: NIVEL.BASICO,
  ordem: 1,
  avaliacaoId: 'aval.onb',
  // EX-ONB-01/02 são a prática presencial deste curso (docs/treinamento/exercicios/EX-ONB.md).
  exerciciosObrigatorios: ['ex.onb.01', 'ex.onb.02'],
  modulos: [
    modulo({
      id: 'mod.onb.acesso',
      titulo: 'Acesso',
      aulas: [
        aula({
          id: 'aula.onb.boas_vindas',
          titulo: 'Bem-vindo ao Salutis Care OS',
          objetivo: 'Entender o que é o sistema, por que a empresa o utiliza e quais princípios regem seu uso.',
          duracaoMin: 6,
          features: ['shell.navegacao'],
          videoCodigo: 'VIDEO-ONB-001',
          conteudo: [
            { tipo: T.TEXTO, texto: 'O Salutis Care OS é o sistema de gestão da Doce Cuidado Home Care: comercial, operação assistencial, financeiro, documentos e gestão em uma única plataforma integrada.' },
            { tipo: T.TEXTO, texto: 'A empresa o utiliza para que cada informação exista uma única vez e flua entre as áreas sem redigitação — o contrato aprovado vira operação, a operação vira faturamento, tudo com rastreabilidade.' },
            { tipo: T.CITACAO, texto: 'Princípio de uso: o que não está no sistema não aconteceu. Registre no sistema, use o SEU usuário e siga os fluxos oficiais em vez de atalhos.' },
          ],
        }),
        aula({
          id: 'aula.onb.login',
          exercicioId: 'ex.onb.01',
          titulo: 'Login e sessão',
          objetivo: 'Fazer o primeiro acesso com segurança e reconhecer quando a sessão expirou.',
          duracaoMin: 4,
          features: ['acesso.login'],
          videoCodigo: 'VIDEO-ONB-001',
          screenshots: ['SCR-ONB-001_login.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'Sua conta é pessoal e intransferível. Tudo o que você faz fica registrado em seu nome — é assim que a empresa garante rastreabilidade e protege você.' },
            { tipo: T.PASSOS, itens: [
              'Acesse o endereço do sistema e informe seu e-mail e senha pessoais.',
              'Aguarde a verificação de segurança concluir.',
              'Clique em Entrar — você chega ao Dashboard.',
              'Para sair: clique no seu nome (canto superior direito) e escolha Sair.',
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-ONB-001_login.png', legenda: 'Tela de login real do sistema.' },
            { tipo: T.ALERTA, texto: 'Comportamento atual conhecido: se as telas passarem a mostrar tudo zerado, sem mensagem de erro, sua sessão pode ter expirado — o sistema hoje não avisa nem redireciona. Saia e entre novamente ANTES de lançar qualquer dado.' },
          ],
        }),
      ],
    }),
    modulo({
      id: 'mod.onb.navegar',
      titulo: 'Navegação',
      aulas: [
        aula({
          id: 'aula.onb.navegacao',
          titulo: 'Menu, header e anatomia da tela',
          objetivo: 'Localizar qualquer módulo em dois cliques e entender o que o topo da tela informa.',
          duracaoMin: 7,
          features: ['shell.navegacao', 'shell.smart_header'],
          videoCodigo: 'VIDEO-ONB-002',
          screenshots: ['SCR-GES-001_dashboard_executivo.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'O menu lateral segue o fluxo do negócio, em 6 grupos. Você só enxerga o que o seu perfil permite — se um item não aparece, não é defeito: é permissão.' },
            { tipo: T.TABELA, colunas: ['Grupo', 'O que vive nele'], linhas: [
              ['Comercial', 'Leads · Propostas · Contratos'],
              ['Documentos', 'Novo · Modelos · Gerados · Anexos'],
              ['Assistência', 'Pacientes · Profissionais · PAD · Reabilitação · Escala'],
              ['Financeiro', 'Recebimentos · Pagamentos · Adiantamentos · Despesas · Fluxo de Caixa · Competências · Conferência · Configuração'],
              ['Gerencial', 'Dashboard · Relatórios · Histórico · Alertas'],
              ['Administração', 'Configurações · Saúde do Sistema · Pendências'],
            ] },
            { tipo: T.TEXTO, texto: 'No topo: ícone Início (volta ao Dashboard), Smart Header (faixa central com informações rotativas), busca, escudo de Saúde, sino de Alertas e o seu perfil.' },
            { tipo: T.ALERTA, texto: 'Os widgets "Recebimentos/Pagamentos previstos" do topo mostram, no comportamento atual, o realizado dos lançamentos criados hoje — não uma previsão. Para previsão de caixa use Financeiro → Fluxo de Caixa. O sino satura em "9+": o número exato está na tela Alertas.' },
          ],
        }),
        aula({
          id: 'aula.onb.busca_ajuda',
          exercicioId: 'ex.onb.02',
          titulo: 'Busca Global e ajuda contextual',
          objetivo: 'Encontrar qualquer registro pelo teclado e usar a ajuda da própria tela antes de pedir suporte.',
          duracaoMin: 5,
          features: ['shell.busca_global'],
          videoCodigo: 'VIDEO-ONB-002',
          screenshots: ['SCR-ONB-004_busca_global.png', 'SCR-ONB-005_ajuda_contextual.png'],
          conteudo: [
            { tipo: T.PASSOS, itens: [
              'Pressione Ctrl+K (ou clique na lupa) em qualquer tela.',
              'Digite parte do nome — paciente, profissional, lead, contrato, documento.',
              'Clique no resultado para ir direto ao registro.',
            ] },
            { tipo: T.DICA, texto: 'Use a Busca Global ANTES de cadastrar alguém: é a checagem que evita duplicidade — o erro mais caro de cadastro.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-ONB-005_ajuda_contextual.png', legenda: 'Ajuda contextual: cada tela explica quando usar, como usar e erros comuns.' },
          ],
        }),
      ],
    }),
  ],
});

const cursoConceitos = curso({
  id: 'curso.onb.conceitos',
  codigo: 'TRAIN-ONB-02',
  titulo: 'Conceitos fundamentais',
  objetivo: 'Dominar o vocabulário do Home Care no sistema — especialmente a regra de ouro do plantão.',
  perfis: ['admin', 'financeiro', 'coordenacao', 'enfermagem', 'comercial', 'rh', 'cuidador', 'visualizacao'],
  nivel: NIVEL.BASICO,
  ordem: 2,
  avaliacaoId: 'aval.onb',
  modulos: [
    modulo({
      id: 'mod.onb.vocabulario',
      titulo: 'O vocabulário da operação',
      aulas: [
        aula({
          id: 'aula.onb.pessoas',
          titulo: 'Paciente, cliente e profissional',
          objetivo: 'Distinguir quem recebe o cuidado, quem paga e quem executa — e por que o sistema os separa.',
          duracaoMin: 5,
          features: ['operacao.pacientes', 'operacao.profissionais'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'O paciente recebe o cuidado; o cliente contrata e paga (em geral, a família). O sistema separa os dois porque a relação comercial continua mesmo quando um atendimento termina.' },
            { tipo: T.TEXTO, texto: 'Ambos nascem oficialmente na Ativação do Contrato — não se cadastra cliente/paciente "por fora" para um contrato em andamento.' },
            { tipo: T.TEXTO, texto: 'Profissional (no menu, "Profissionais") é quem executa os plantões: cuidador(a), técnico(a) de enfermagem, enfermeiro(a), fisioterapeuta, nutricionista.' },
            { tipo: T.NAO_FAZER, texto: 'Não escale profissional inativo. O sistema hoje aceita — a checagem é sua.' },
          ],
        }),
        aula({
          id: 'aula.onb.plantao',
          titulo: 'Plantão: a regra de ouro',
          objetivo: 'Contar plantões corretamente — a base de todo o financeiro do sistema.',
          duracaoMin: 6,
          features: ['operacao.escala', 'financeiro.competencias'],
          videoCodigo: 'VIDEO-ONB-003',
          conteudo: [
            { tipo: T.CITACAO, texto: '1 plantão = Cuidadora + Data + Turno.' },
            { tipo: T.TEXTO, texto: 'É a unidade real de trabalho e de pagamento. Se a Maria atende 3 pacientes no mesmo dia e turno, isso é 1 plantão da Maria — com 3 registros de atendimento de pacientes.' },
            { tipo: T.NAO_FAZER, texto: 'Nunca conte plantões pela quantidade de registros de pacientes, por disponibilidade ou por registros duplicados. Todo o cálculo financeiro parte do plantão real.' },
            { tipo: T.TEXTO, texto: 'O registro operacional chama-se atendimento: 1 paciente em 1 dia, com até dois turnos (diurno ☀ e noturno 🌙), classificação de cobertura e os valores do dia.' },
          ],
        }),
        aula({
          id: 'aula.onb.ciclo_documentos',
          titulo: 'Contrato, competência, documento e pendência',
          objetivo: 'Entender os quatro conceitos que ligam as áreas entre si.',
          duracaoMin: 6,
          features: ['crm.contratos', 'financeiro.competencias', 'documentos.gerar', 'operacao.pendencias'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'Contrato formaliza juridicamente o serviço. Depois de assinado, mudança de escopo é sempre Aditivo — nunca edição direta.' },
            { tipo: T.TEXTO, texto: 'Competência é a janela financeira do período (faturamento ou pagamento). Fechar congela o valor apurado — não significa que o dinheiro entrou.' },
            { tipo: T.TEXTO, texto: 'Documento oficial nasce de um modelo preenchido com dados reais e fica arquivado com código único. Arquivos avulsos entram por Anexos.' },
            { tipo: T.TEXTO, texto: 'Pendências são problemas de dados detectados por um motor confiável e sem duplicatas — trate como fila de trabalho. Alertas são avisos automáticos, úteis como apoio, com limitações conhecidas.' },
          ],
        }),
      ],
    }),
  ],
});

const cursoGovernanca = curso({
  id: 'curso.onb.governanca',
  codigo: 'TRAIN-ONB-03',
  titulo: 'Governança, segurança e LGPD',
  objetivo: 'Operar com credencial pessoal, menor privilégio e proteção de dados sensíveis de pacientes.',
  perfis: ['admin', 'financeiro', 'coordenacao', 'enfermagem', 'comercial', 'rh', 'cuidador', 'visualizacao'],
  nivel: NIVEL.BASICO,
  ordem: 3,
  avaliacaoId: 'aval.onb',
  modulos: [
    modulo({
      id: 'mod.onb.seguranca',
      titulo: 'Responsabilidade de quem opera',
      aulas: [
        aula({
          id: 'aula.onb.credencial',
          titulo: 'Credencial pessoal e menor privilégio',
          objetivo: 'Compreender por que o acesso é nominal e como pedir o acesso certo.',
          duracaoMin: 5,
          features: ['admin.usuarios'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'Cada colaborador tem um usuário nominal com o perfil da sua função. Toda ação relevante fica registrada (auditoria, timelines, "criado por").' },
            { tipo: T.NAO_FAZER, texto: 'Nunca compartilhe sua senha, nem com colegas nem com a chefia. Nunca use o usuário de outra pessoa "só para adiantar". Precisa de um acesso que não tem? Peça o perfil correto ao administrador — nunca contorne uma permissão.' },
            { tipo: T.DICA, texto: 'Ao se ausentar da estação: bloqueie a tela e, ao fim do expediente, saia do sistema pelo menu do seu nome.' },
          ],
        }),
        aula({
          id: 'aula.onb.lgpd',
          titulo: 'Dados de pacientes e LGPD',
          objetivo: 'Tratar dados pessoais e de saúde conforme a lei e a política da empresa.',
          duracaoMin: 6,
          features: ['operacao.pacientes', 'documentos.anexos'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'O sistema trata dados pessoais e de saúde — a categoria mais protegida da LGPD.' },
            { tipo: T.PASSOS, itens: [
              'Acesse apenas os dados necessários à sua tarefa (need-to-know).',
              'Não exporte, imprima ou fotografe dados de pacientes para uso fora do sistema.',
              'Documentos com dados de pacientes ficam no sistema (Gerados/Anexos), nunca em pastas pessoais.',
              'Informações a familiares: somente ao responsável registrado, pelos canais oficiais.',
              'Suspeita de vazamento ou acesso indevido: comunique imediatamente o administrador.',
            ] },
            { tipo: T.NAO_FAZER, texto: 'Não envie planilhas com dados de pacientes por WhatsApp ou e-mail pessoal — nem "só desta vez", nem para agilizar.' },
          ],
        }),
        aula({
          id: 'aula.onb.rastreabilidade',
          titulo: 'Rastreabilidade e como corrigir sem apagar',
          objetivo: 'Usar os caminhos oficiais de correção em vez de destruir histórico.',
          duracaoMin: 5,
          features: ['crm.propostas', 'financeiro.competencias', 'admin.backup_auditoria'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'O sistema protege o histórico por desenho: documentos versionam, propostas versionam, competências fechadas congelam, aditivos registram mudanças.' },
            { tipo: T.TABELA, colunas: ['Situação', 'Caminho oficial'], linhas: [
              ['Proposta já comunicada mudou', 'Nova versão (a anterior vira histórica)'],
              ['Contrato vigente mudou de escopo', 'Aditivo'],
              ['Competência fechada com erro', 'Reabertura auditada (motivo obrigatório) ou competência de ajuste'],
              ['Modelo de documento aposentado', 'Arquivar (não existe exclusão definitiva)'],
            ] },
            { tipo: T.NAO_FAZER, texto: 'Não apague e recrie registros para "consertar" — isso destrói a trilha de auditoria de que a empresa depende.' },
            { tipo: T.ALERTA, texto: 'Duas pessoas editando o mesmo cadastro ao mesmo tempo: o último salvamento sobrescreve o anterior (sem trava de edição). Combine quem edita e recarregue antes de alterar.' },
          ],
        }),
      ],
    }),
  ],
});

const cursoArquitetura = curso({
  id: 'curso.onb.como_funciona',
  codigo: 'TRAIN-ONB-04',
  titulo: 'Como o Salutis Care OS funciona',
  objetivo: 'Enxergar o sistema como uma esteira integrada e entender por que corrigir nunca é "editar por cima".',
  perfis: ['admin', 'financeiro', 'coordenacao', 'enfermagem', 'comercial', 'rh', 'cuidador', 'visualizacao'],
  nivel: NIVEL.BASICO,
  ordem: 4,
  avaliacaoId: 'aval.onb',
  modulos: [
    modulo({
      id: 'mod.onb.esteira',
      titulo: 'A esteira integrada',
      aulas: [
        aula({
          id: 'aula.onb.esteira',
          titulo: 'Do comercial ao caixa: o dado que congela',
          objetivo: 'Compreender como cada etapa entrega um resultado congelado para a próxima.',
          duracaoMin: 8,
          features: ['crm.ativacao', 'operacao.escala', 'financeiro.competencias', 'gestao.dashboard'],
          videoCodigo: 'VIDEO-ONB-003',
          conteudo: [
            { tipo: T.TEXTO, texto: 'O Salutis não é um conjunto de telas soltas: é uma esteira. Comercial → Contrato → Ativação → Operação → Financeiro → Documentos → Gestão.' },
            { tipo: T.PASSOS, itens: [
              'O cenário aprovado pelo cliente é copiado para a proposta (snapshot).',
              'A proposta aprovada é espelhada no contrato.',
              'A Ativação cria Cliente, Paciente, PAD inicial e a regra de faturamento — sem redigitar nada.',
              'A operação produz o fato bruto: os plantões reais.',
              'O financeiro apura sobre o fato real e congela o período antes de cobrar e pagar.',
              'Documentos materializam cada formalização; a gestão enxerga tudo em painéis.',
            ] },
            { tipo: T.DICA, texto: 'Consequência prática: um erro na origem viaja longe. Modalidade errada no paciente gera escala errada e faturamento errado — por isso existem pontos de conferência entre as etapas.' },
            { tipo: T.CITACAO, texto: 'Situação atual: o sistema está em homologação final (pré-Go-Live). Onde há comportamento com ressalva conhecida, o treinamento sinaliza e ensina o contorno correto.' },
          ],
        }),
      ],
    }),
  ],
});

export const CURSOS_ONBOARDING = Object.freeze([
  cursoNavegacao, cursoConceitos, cursoGovernanca, cursoArquitetura,
]);

export default CURSOS_ONBOARDING;

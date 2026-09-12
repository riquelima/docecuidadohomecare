/**
 * administracao.js — Trilha Administração (TRAIN-ADM), perfil admin exclusivo.
 * ============================================================================
 * ACADEMIA-001. Conteúdo derivado do material auditado
 * (`docs/treinamento/trilhas/administracao/TRAIN-ADM.md`, v1.0.0 · 21/08/2026),
 * que por sua vez saiu da auditoria TRAIN-AUD-001/002 — nenhuma funcionalidade
 * aqui é presumida. Nomes de tela e de aba são os da UI real.
 *
 * Um curso por módulo auditado (TRAIN-ADM-01/02/03). A tela-mãe é
 * Administração → Configurações, com oito abas; Saúde do Sistema e Pendências
 * são complementos. O material fecha com uma lista consolidada de "o que NÃO
 * fazer" — ela vira a aula de fechamento da trilha, não uma nota de rodapé.
 *
 * Ressalvas convertidas em ALERTA, sem mascarar:
 *   · OPS-005 — variante 24x48 existe no catálogo e o gerador não a implementa.
 *   · GL002-SAU-001 — Saúde do Sistema audita dados, não infraestrutura.
 *   · SAU-003 / SAU-004 — cada verificação subconta acima de 500 registros.
 *   · ACAD-CONT-009 (28/08/2026) — a aba Auditoria registra apenas ALTERAÇÕES DE
 *     CONFIGURAÇÃO: `logAudit` nunca é chamado por `usuariosService`, então criar,
 *     editar ou excluir usuário não deixa rastro nenhum. Ver TRAIN-AUD-002 §7.
 *
 * Convenção de IDs (estáveis, nunca renomeados):
 *   curso.<area>.<slug>   ·   mod.<area>.<slug>   ·   aula.<area>.<slug>
 */

import { curso, modulo, aula, NIVEL, TIPO_BLOCO as T } from '../schema.js';

const PERFIS_ADM = ['admin'];

/* ─────────────────────────────────────────────────────────────────────────────
 * TRAIN-ADM-01 — Usuários e perfis
 * ────────────────────────────────────────────────────────────────────────── */
const cursoUsuarios = curso({
  id: 'curso.adm.usuarios',
  codigo: 'TRAIN-ADM-01',
  titulo: 'Usuários e perfis',
  objetivo: 'Conceder acesso pelo menor privilégio, conduzir troca de papel como ato formal e revogar acesso sem apagar autoria.',
  perfis: PERFIS_ADM,
  nivel: NIVEL.INTERMEDIARIO,
  ordem: 1,
  avaliacaoId: 'aval.adm',
  exerciciosObrigatorios: ['ex.adm.01'],
  modulos: [
    modulo({
      id: 'mod.adm.usuarios',
      titulo: 'Conceder e revogar acesso',
      descricao: 'A aba Usuários é onde o acesso ao sistema nasce e termina — e onde o menor privilégio deixa de ser discurso.',
      aulas: [
        aula({
          id: 'aula.adm.configuracoes_visao_geral',
          titulo: 'A tela-mãe: Configurações e suas oito abas',
          objetivo: 'Localizar cada assunto da administração na aba correta antes de mexer em qualquer parâmetro.',
          duracaoMin: 5,
          features: ['admin.configuracoes'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'Quase toda a administração do sistema vive em uma tela só: Administração → Configurações, dividida em oito abas. Saber qual aba responde a qual pergunta evita o pior hábito do administrador, que é procurar um parâmetro clicando por toda parte.' },
            { tipo: T.TABELA, colunas: ['Aba', 'O que se resolve nela'], linhas: [
              ['Usuários', 'Criar, editar, definir perfil e ativar/desativar contas'],
              ['Sistema', 'Dados da empresa e Tema Global (identidade visual)'],
              ['Perfis', 'Permissões, módulos e comportamentos operacionais por papel'],
              ['Módulos', 'Ligar e desligar módulos da instalação'],
              ['Auditoria', 'Trilha das ações administrativas'],
              ['Backup/Restauração', 'Gerar backup e restaurar'],
              ['Motor de Escalas', 'Catálogos estruturais da operação'],
              ['Personalizar', 'Conforto visual individual de cada usuário'],
            ] },
            { tipo: T.TEXTO, texto: 'Fora dessa tela, dois complementos fecham o quadro: Saúde do Sistema (Administração → Saúde do Sistema) e Pendências, assunto da trilha de Operação.' },
          ],
        }),
        aula({
          id: 'aula.adm.criar_usuario',
          titulo: 'Criar um usuário',
          objetivo: 'Cadastrar um usuário com todos os campos obrigatórios do formulário — inclusive CPF, Celular e Cargo — escolhendo o perfil pela função real.',
          duracaoMin: 7,
          features: ['admin.usuarios'],
          videoCodigo: 'VIDEO-ADM-001',
          screenshots: ['SCR-ADM-001_config_usuarios.png'],
          exercicioId: 'ex.adm.01',
          conteudo: [
            { tipo: T.TEXTO, texto: 'Cada colaborador tem um usuário nominal. É esse usuário que assina tudo o que acontece no sistema — por isso conceder acesso é um ato administrativo, não um favor operacional.' },
            // ACAD-CONT-019 (28/08/2026): os passos citavam só nome, e-mail e senha.
            // Conferido no modal "Novo Usuário": CPF *, Celular * e Cargo * também
            // são obrigatórios e bloqueiam o salvamento (ConfiguracoesPage.jsx:146).
            // O botão chama-se "Novo Usuário" (maiúscula), e o de salvar, "Criar Usuário".
            { tipo: T.PASSOS, itens: [
              'Abra Configurações → aba Usuários.',
              'Clique em Novo Usuário.',
              'Preencha os cinco campos obrigatórios do cadastro: Nome *, CPF *, Celular *, Cargo * e E-mail *. CPF e Celular são formatados enquanto você digita.',
              'Informe a Senha * — obrigatória na criação (mínimo 8 caracteres). Na edição de um usuário existente o campo vira "Nova Senha (deixe em branco para não alterar)" e é opcional.',
              'Escolha o Perfil de Acesso — a descrição oficial do papel aparece logo abaixo do campo, no próprio formulário. O padrão é Visualização, o menor privilégio: elevar é decisão consciente.',
              'Clique em Criar Usuário e confirme com a pessoa que o acesso funciona.',
            ] },
            { tipo: T.TEXTO, texto: 'Se faltar qualquer um dos cinco, o sistema recusa com a mensagem "Nome completo, CPF, Cargo, Celular e E-mail são obrigatórios." e nada é gravado — o formulário permanece aberto com o que você digitou. Não é validação decorativa: Cargo é o campo que documenta, dentro do sistema, por que aquele perfil foi concedido.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-ADM-001_config_usuarios.png', legenda: 'Configurações → aba Usuários: onde o acesso ao sistema é concedido.' },
            { tipo: T.DICA, texto: 'Junte CPF, celular e cargo ANTES de abrir o formulário. Sem eles o cadastro não é salvo, e sair para pedir os dados no meio do preenchimento é como se perde o que já foi digitado.' },
            { tipo: T.NAO_FAZER, texto: 'Nunca compartilhe credenciais — nem a sua de administrador, nem a de qualquer usuário, com ninguém, por nenhum motivo. Conta compartilhada destrói a autoria de tudo o que for feito com ela, e a auditoria deixa de responder a pergunta que existe para responder: quem fez.' },
          ],
        }),
        aula({
          id: 'aula.adm.menor_privilegio',
          titulo: 'Menor privilégio na prática',
          objetivo: 'Escolher o perfil da função em vez do perfil confortável e reconhecer os casos especiais do sistema.',
          duracaoMin: 6,
          features: ['admin.usuarios'],
          videoCodigo: 'VIDEO-ADM-001',
          conteudo: [
            { tipo: T.TEXTO, texto: 'A regra é uma só: o perfil da função, nunca "admin por conveniência". Todo acesso concedido a mais é um risco permanente, porque ninguém volta depois para tirá-lo.' },
            { tipo: T.TABELA, colunas: ['Caso especial', 'Como tratar'], linhas: [
              ['Diretoria e apoio que só precisam consultar', 'Perfil visualizacao'],
              ['Perfil cuidador', 'Hoje vê apenas o Dashboard — o módulo próprio ainda não foi implementado'],
            ] },
            // ACAD-CONT-009: o guard server-side é real; o "fica registrada", não.
            { tipo: T.TEXTO, texto: 'O sistema também protege a si mesmo: o guard do servidor impede auto-promoção de perfil, e só um administrador altera papéis. O que ele não faz é guardar a alteração — a aba Auditoria não recebe nada sobre usuários, então o registro de quem promoveu quem depende inteiramente do controle externo.' },
            { tipo: T.NAO_FAZER, texto: 'Nunca eleve o perfil de alguém para "resolver" um bloqueio. Se um usuário não consegue fazer algo, a pergunta certa é se aquilo pertence à função dele — e não como dar admin "só por hoje". Acesso concedido como atalho vira acesso permanente.' },
          ],
        }),
        aula({
          id: 'aula.adm.desligamento_papel',
          titulo: 'Troca de papel e desligamento',
          objetivo: 'Desativar o acesso de quem sai preservando a autoria histórica e tratar mudança de papel como mudança de função.',
          duracaoMin: 5,
          features: ['admin.usuarios'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'Desligamento é ação imediata: desative o usuário assim que o desligamento for comunicado. Desativar mantém tudo o que a pessoa fez assinado por ela — a autoria histórica se preserva.' },
            // ACAD-CONT-009: a mudança de perfil NÃO fica na auditoria — o serviço
            // de usuários nunca chama logAudit. A formalização é externa.
            { tipo: T.TEXTO, texto: 'Troca de papel não é ajuste de tela: é mudança de função formalizada. Quem muda de área muda de perfil — e, como a aba Auditoria não registra alterações de usuário, o único registro dessa mudança é o que você fizer fora do sistema: quem autorizou, quando e por quê.' },
            { tipo: T.NAO_FAZER, texto: 'Não exclua usuários com histórico. Excluir para "limpar a lista" apaga a autoria de registros que continuam valendo — e nenhuma trilha de auditoria sobrevive a isso. Desative.' },
          ],
        }),
      ],
    }),
  ],
});

/* ─────────────────────────────────────────────────────────────────────────────
 * TRAIN-ADM-02 — Configurações do sistema
 * ────────────────────────────────────────────────────────────────────────── */
const cursoConfiguracoes = curso({
  id: 'curso.adm.configuracoes',
  codigo: 'TRAIN-ADM-02',
  titulo: 'Configurações do sistema',
  objetivo: 'Ajustar identidade visual, permissões e módulos com segurança, e tratar os catálogos do Motor de Escalas como mudança de processo.',
  perfis: PERFIS_ADM,
  nivel: NIVEL.AVANCADO,
  ordem: 2,
  avaliacaoId: 'aval.adm',
  exerciciosObrigatorios: ['ex.adm.02'],
  modulos: [
    modulo({
      id: 'mod.adm.identidade',
      titulo: 'Identidade, permissões e módulos',
      descricao: 'Abas Sistema, Perfis e Módulos — o que vale para a empresa inteira e o que é preferência de cada um.',
      aulas: [
        aula({
          id: 'aula.adm.aba_sistema',
          titulo: 'Aba Sistema: dados da empresa e Tema Global',
          objetivo: 'Distinguir o Tema Global, que é identidade da empresa, do Personalizar, que é conforto individual.',
          duracaoMin: 6,
          features: ['admin.configuracoes'],
          videoCodigo: 'VIDEO-ADM-002',
          screenshots: ['SCR-ADM-002_config_sistema.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'A aba Sistema guarda os dados da empresa e o Tema Global: cores, tipografia e sidebar. É identidade visual única — o que se define ali vale para todos os usuários.' },
            { tipo: T.TABELA, colunas: ['Ajuste', 'Quem define', 'Alcance'], linhas: [
              ['Tema Global (aba Sistema)', 'Administrador', 'Branding: vale para a empresa inteira'],
              ['Personalizar', 'Cada usuário', 'Conforto individual, apenas para quem ajustou'],
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-ADM-002_config_sistema.png', legenda: 'Configurações → aba Sistema: dados da empresa e Tema Global.' },
            { tipo: T.DICA, texto: 'Preferência individual nunca muda a identidade da empresa. Se um usuário reclama que "o sistema mudou de cor para ele", a resposta está no Personalizar dele, não no Tema Global.' },
          ],
        }),
        aula({
          id: 'aula.adm.perfis_modulos',
          titulo: 'Abas Perfis e Módulos',
          objetivo: 'Localizar onde se ajustam permissões por papel e onde módulos inteiros são ligados ou desligados na instalação.',
          duracaoMin: 6,
          features: ['admin.configuracoes', 'admin.usuarios'],
          videoCodigo: 'VIDEO-ADM-002',
          screenshots: ['SCR-ADM-003_config_perfis.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'A aba Perfis define permissões, módulos e comportamentos operacionais por papel. Ela não controla tema — identidade visual é assunto da aba Sistema.' },
            { tipo: T.TEXTO, texto: 'A aba Módulos liga e desliga módulos da instalação. É o ajuste de maior alcance da tela: desligar um módulo remove um caminho de trabalho inteiro para todo mundo.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-ADM-003_config_perfis.png', legenda: 'Configurações → aba Perfis: permissões, módulos e comportamentos por papel.' },
            { tipo: T.DICA, texto: 'Quando alguém relata que uma tela "sumiu", verifique a aba Perfis antes de suspeitar de defeito: item que não aparece costuma ser permissão, não erro.' },
          ],
        }),
      ],
    }),
    modulo({
      id: 'mod.adm.motor_escalas',
      titulo: 'Motor de Escalas',
      descricao: 'Os catálogos estruturais da operação — mudar aqui muda a geração de escala da empresa inteira.',
      aulas: [
        aula({
          id: 'aula.adm.motor_escalas',
          titulo: 'Os catálogos estruturais da operação',
          objetivo: 'Reconhecer os quatro catálogos do Motor de Escalas e aplicar o protocolo de mudança antes de alterar qualquer um.',
          duracaoMin: 8,
          features: ['admin.configuracoes'],
          videoCodigo: 'VIDEO-ADM-002',
          screenshots: ['SCR-ADM-006_motor_escalas.png'],
          exercicioId: 'ex.adm.02',
          conteudo: [
            { tipo: T.TEXTO, texto: 'A aba Motor de Escalas guarda quatro catálogos estruturais da operação: turnos, tipos de atendimento (as modalidades), tipos de escala e regras de escala.' },
            { tipo: T.TEXTO, texto: 'Mudanças aqui não afetam um paciente ou um contrato: alteram o comportamento da geração de escala para a empresa inteira. Por isso a mudança é tratada como mudança de processo, com comunicação e treinamento antes.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-ADM-006_motor_escalas.png', legenda: 'Configurações → aba Motor de Escalas: turnos, tipos de atendimento, tipos e regras de escala.' },
            { tipo: T.ALERTA, texto: 'Ressalva conhecida OPS-005: a variante 24x48 existe no catálogo, mas o gerador não a implementa. Consequência real: um paciente configurado com 24x48 não recebe atendimentos gerados, e a falha só aparece quando a escala do período sai vazia. Contorno oficial: não utilize nem ofereça a variante 24x48 até a correção.' },
            { tipo: T.NAO_FAZER, texto: 'Não altere um catálogo do Motor de Escalas sem comunicar e treinar a operação antes. A coordenação continuará gerando escala com a mesma rotina de ontem, sobre regras que mudaram sem aviso — e a divergência vai aparecer como cobertura errada, não como erro de configuração.' },
          ],
        }),
      ],
    }),
  ],
});

/* ─────────────────────────────────────────────────────────────────────────────
 * TRAIN-ADM-03 — Auditoria, Backup e Saúde do Sistema
 * ────────────────────────────────────────────────────────────────────────── */
const cursoGovernanca = curso({
  id: 'curso.adm.governanca',
  codigo: 'TRAIN-ADM-03',
  titulo: 'Auditoria, Backup e Saúde do Sistema',
  objetivo: 'Executar a rotina de governança técnica: revisar a trilha administrativa, manter backups confiáveis e ler a Saúde do Sistema pelo que ela é.',
  perfis: PERFIS_ADM,
  nivel: NIVEL.AVANCADO,
  ordem: 3,
  avaliacaoId: 'aval.adm',
  exerciciosObrigatorios: ['ex.adm.03'],
  modulos: [
    modulo({
      id: 'mod.adm.governanca',
      titulo: 'A rotina de governança técnica',
      descricao: 'Auditoria, Backup/Restauração e Saúde do Sistema — as três frentes que sustentam a confiança nos dados.',
      aulas: [
        // ACAD-CONT-009 (28/08/2026): aula corrigida. Ela afirmava que a Auditoria
        // registra "quem criou ou alterou usuários" — `logAudit` NUNCA é chamado por
        // `usuariosService`: os únicos call sites estão em ConfiguracoesPage.jsx e
        // são todos de alteração de configuração (empresa, tema global, preferências
        // por perfil, reset, importação). A origem "Usuário" existe no enum e no
        // filtro da aba, e nunca é escrita. Ver TRAIN-AUD-002 §7.
        aula({
          id: 'aula.adm.auditoria',
          titulo: 'Aba Auditoria: o que ela registra — e o que ela não registra',
          objetivo: 'Revisar periodicamente a trilha de alterações de configuração e saber que a gestão de usuários fica fora dela.',
          duracaoMin: 6,
          features: ['admin.backup_auditoria'],
          videoCodigo: 'VIDEO-ADM-003',
          screenshots: ['SCR-ADM-004_config_auditoria.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'A aba Auditoria mostra o painel "Log de alterações": quem mudou o quê nas configurações do sistema, com valor anterior e valor novo. Ela não é log de servidor — e também não é o histórico de todos os atos de administração.' },
            { tipo: T.ALERTA, texto: 'Ressalva conhecida ACAD-CONT-009: criar, editar ou excluir usuário NÃO gera registro de auditoria. O serviço que grava usuários nunca chama o registrador de auditoria; a origem Usuário aparece no filtro da aba, mas nenhuma ação a escreve. Consequência real: depois de uma promoção indevida de perfil, a aba Auditoria não responde quem concedeu, quando nem a partir de qual perfil — e essa é justamente a pergunta que se faz depois de um incidente de acesso. Contorno oficial: registrar a concessão e a revogação de acesso fora do sistema (chamado, e-mail formal ou planilha de controle), com data, autorizador e motivo, e usar o campo Cargo do próprio usuário para deixar registrada a função que justificou o perfil.' },
            { tipo: T.TABELA, colunas: ['Origem no filtro "Filtrar por tipo"', 'É escrita hoje?', 'O que cai nela'], linhas: [
              ['Sistema', 'Sim', 'Dados da empresa e tema global (branding)'],
              ['Perfil', 'Sim', 'Página inicial e sidebar por papel, e o reset dessas preferências'],
              ['Reset', 'Sim', 'Reset de tema/conforto e de preferências de perfil'],
              ['Importação', 'Sim', 'Importação de preferências'],
              ['Usuário', 'Não — nunca escrita', 'A origem existe no filtro; nenhuma ação do sistema a grava'],
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-ADM-004_config_auditoria.png', legenda: 'Configurações → aba Auditoria: o painel "Log de alterações", com o filtro por tipo de origem.' },
            { tipo: T.DICA, texto: 'Revise a trilha periodicamente, e não apenas quando houver suspeita. Uma auditoria consultada só depois do incidente serve para o relatório; consultada em rotina, serve para evitá-lo.' },
            { tipo: T.NAO_FAZER, texto: 'Não filtre a Auditoria pela origem Usuário esperando a lista de acessos concedidos, e não conclua que "ninguém mexeu em usuário" porque a lista voltou vazia. Ela volta vazia sempre — a ausência ali não é informação.' },
          ],
        }),
        aula({
          id: 'aula.adm.backup',
          titulo: 'Backup e restauração',
          objetivo: 'Manter a rotina de backup, testar a restauração em homologação e tratar a restauração real como ação destrutiva.',
          duracaoMin: 7,
          features: ['admin.backup_auditoria'],
          videoCodigo: 'VIDEO-ADM-003',
          screenshots: ['SCR-ADM-005_config_backup.png'],
          exercicioId: 'ex.adm.03',
          conteudo: [
            { tipo: T.TEXTO, texto: 'O procedimento completo de backup e restauração foi certificado — backup e restore reais foram executados na certificação. O que resta ao administrador é o hábito.' },
            { tipo: T.PASSOS, itens: [
              'Gere backups regularmente pela aba Backup/Restauração.',
              'Antes de qualquer operação de risco (reset, migração), gere o backup primeiro.',
              'Mantenha o hábito de testar a restauração em ambiente de homologação.',
              'Restauração em ambiente real: somente com plano definido e janela combinada.',
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-ADM-005_config_backup.png', legenda: 'Configurações → aba Backup/Restauração.' },
            { tipo: T.NAO_FAZER, texto: 'Não restaure um backup fora de janela e de plano. Restauração é ação destrutiva: ela substitui o estado atual, e o trabalho feito depois do ponto restaurado desaparece. Backup que nunca foi testado em homologação também não é backup — é uma suposição.' },
          ],
        }),
        aula({
          id: 'aula.adm.saude_sistema',
          titulo: 'Saúde do Sistema: o que ela audita e o que ela não faz',
          objetivo: 'Rodar as verificações de integridade, encaminhar achados às áreas e interpretar os números dentro do escopo real.',
          duracaoMin: 8,
          features: ['admin.saude_sistema'],
          videoCodigo: 'VIDEO-ADM-003',
          screenshots: ['SCR-ADM-007_saude_sistema.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'Administração → Saúde do Sistema é um motor de 17 verificações de integridade de dados — contratos sem configuração, registros órfãos, inconsistências — cada achado com sua severidade.' },
            { tipo: T.PASSOS, itens: [
              'Rode as verificações semanalmente e depois de grandes movimentações.',
              'Leia os achados pela severidade, não pela ordem da tela.',
              'Encaminhe cada achado à área responsável, tratando pelo caminho de Pendências.',
              'Confirme na rodada seguinte que o achado saiu da lista.',
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-ADM-007_saude_sistema.png', legenda: 'Administração → Saúde do Sistema: verificações de integridade de dados com severidade.' },
            { tipo: T.ALERTA, texto: 'Ressalva conhecida GL002-SAU-001: a Saúde do Sistema é auditora de DADOS, não monitor de infraestrutura — ela não observa servidor, rede ou disponibilidade. Consequência real: tela verde não significa sistema no ar. Contorno oficial: use-a para integridade de dados e trate disponibilidade por outros meios.' },
            { tipo: T.ALERTA, texto: 'Ressalvas conhecidas SAU-003 e SAU-004: cada verificação subconta acima de 500 registros. Consequência real: em base grande, o número exibido é menor que o real. Contorno oficial: trate os números como amostra sinalizadora, não como censo — a existência do achado importa mais que a contagem.' },
          ],
        }),
      ],
    }),
    modulo({
      id: 'mod.adm.fechamento',
      titulo: 'Fechamento da trilha',
      descricao: 'A lista consolidada do que não se faz na administração do sistema.',
      aulas: [
        aula({
          id: 'aula.adm.nao_fazer_consolidado',
          titulo: 'O que NÃO fazer na administração',
          objetivo: 'Revisar em uma página as recusas que sustentam a governança do sistema.',
          duracaoMin: 6,
          features: ['admin.usuarios', 'admin.configuracoes', 'admin.backup_auditoria', 'admin.saude_sistema'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'Fechamento da trilha. O administrador é o único perfil sem ninguém acima para barrar um erro: esta lista é a trava que resta.' },
            { tipo: T.NAO_FAZER, texto: '1. Conceder admin como atalho ("depois eu tiro"). 2. Excluir usuários com histórico — desative. 3. Alterar catálogos do Motor de Escalas sem comunicar e treinar a operação. 4. Restaurar backup fora de janela e de plano. 5. Tratar a Saúde do Sistema como monitor de servidor — ela audita integridade de dados. 6. Compartilhar a credencial de admin, nunca, com ninguém. 7. Conceder ou revogar acesso sem registrar fora do sistema quem autorizou, quando e por quê — a aba Auditoria não guarda nada sobre usuários.' },
            { tipo: T.NAO_FAZER, texto: 'Nunca eleve o perfil de um usuário para "resolver" um bloqueio, nem se promova para concluir uma tarefa. Bloqueio é resposta do sistema a uma permissão que a função não tem: a saída é revisar a função, não o perfil.' },
            { tipo: T.NAO_FAZER, texto: 'Nunca use dados reais de paciente em demonstração, treinamento ou teste. Exercício e demonstração rodam em homologação, com dados fictícios — nunca em produção. Dado de saúde é a categoria mais protegida da LGPD, e uma tela de demonstração é uma tela pública.' },
            { tipo: T.CITACAO, texto: 'Menor privilégio, autoria preservada e backup testado: as três decisões administrativas de que todo o resto depende.' },
          ],
        }),
      ],
    }),
  ],
});

export const CURSOS_ADMINISTRACAO = Object.freeze([
  cursoUsuarios, cursoConfiguracoes, cursoGovernanca,
]);

export default CURSOS_ADMINISTRACAO;

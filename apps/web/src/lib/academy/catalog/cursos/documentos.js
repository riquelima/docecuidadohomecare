/**
 * documentos.js — Trilha Documentos (TRAIN-DOC), transversal aos 6 perfis documentais.
 * ============================================================================
 * ACADEMIA-001. Conteúdo derivado do material auditado
 * (`docs/treinamento/trilhas/documentos/TRAIN-DOC.md`, v1.0.0 · 21/08/2026), que
 * por sua vez saiu da auditoria TRAIN-AUD-001/002 — nenhuma funcionalidade aqui é
 * presumida. Nomes de tela, de aba e de botão são os da UI real.
 *
 * Um curso por módulo auditado (TRAIN-DOC-01/02/03). As ressalvas ativas do doc
 * viram blocos ALERTA com a consequência real e o contorno oficial:
 *   · GL002-UX-003 — o wizard não mostra preview antes de gerar e o seletor de
 *     contrato exibe apenas o número, sem o nome do paciente.
 *   · DOC-004 — o PDF é gerado por rasterização (fidelidade menor que o DOCX).
 *   · DOC-001 — a assinatura no documento é bloco visual, sem validade de
 *     assinatura eletrônica.
 *   · DOC-002 — edição simultânea do mesmo modelo pode sobrescrever em silêncio.
 *
 * Anexos é módulo crítico de LGPD: dado de paciente e de profissional vive no
 * sistema, nunca em pasta pessoal (regra herdada de TRAIN-ONB-03).
 *
 * Convenção de IDs (estáveis, nunca renomeados):
 *   curso.<area>.<slug>   ·   mod.<area>.<slug>   ·   aula.<area>.<slug>
 */

import { curso, modulo, aula, NIVEL, TIPO_BLOCO as T } from '../schema.js';

/** Os 6 perfis documentais do material auditado: todos entram nas telas de
 *  Documentos; o que muda são as capacidades dentro delas. */
const PERFIS_DOC = ['admin', 'coordenacao', 'rh', 'financeiro', 'comercial', 'enfermagem'];

// ─────────────────────────────────────────────────────────────────────────────
// TRAIN-DOC-01 — Gerar documentos
// ─────────────────────────────────────────────────────────────────────────────
const cursoGerar = curso({
  id: 'curso.doc.gerar',
  codigo: 'TRAIN-DOC-01',
  titulo: 'Gerar documentos',
  objetivo: 'Gerar um documento oficial a partir do modelo e dos dados reais da entidade, conferindo antes de confirmar, e localizá-lo depois em Gerados.',
  perfis: PERFIS_DOC,
  nivel: NIVEL.BASICO,
  ordem: 1,
  avaliacaoId: 'aval.doc',
  exerciciosObrigatorios: ['ex.doc.01'],
  modulos: [
    modulo({
      id: 'mod.doc.ecossistema',
      titulo: 'O ecossistema documental',
      descricao: 'Um único caminho para documento no sistema — e o que vive em cada item do menu.',
      aulas: [
        aula({
          id: 'aula.doc.central',
          titulo: 'Central de Documentos: Novo, Modelos, Gerados e Anexos',
          objetivo: 'Reconhecer os quatro itens do menu Documentos e escolher o caminho certo para cada necessidade.',
          duracaoMin: 5,
          features: ['documentos.gerar', 'documentos.gerados', 'documentos.anexos', 'documentos.modelos'],
          screenshots: ['SCR-DOC-001_central_painel.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'O menu Documentos é o ecossistema documental único do sistema. Não existem caminhos paralelos: todo documento oficial e todo arquivo da empresa passam por aqui.' },
            { tipo: T.TABELA, colunas: ['Item do menu', 'Para que serve'], linhas: [
              ['Novo', 'Gerar um documento oficial a partir de um modelo publicado e de uma entidade real'],
              ['Modelos', 'Document Studio: criar, editar, versionar, publicar e arquivar modelos'],
              ['Gerados', 'O arquivo dos documentos já emitidos, cada um com código único'],
              ['Anexos', 'Arquivos enviados e vinculados a entidades (pacientes, profissionais, contratos), classificados por Tipo de Documento e com Data de Validade opcional'],
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-DOC-001_central_painel.png', legenda: 'Painel da Central de Documentos, ponto de entrada dos quatro caminhos.' },
            { tipo: T.DICA, texto: 'A pergunta que resolve a escolha: o arquivo nasce do sistema ou vem de fora? Nasceu aqui, a partir de um modelo, é Novo e fica em Gerados. Veio de fora (um RG, um certificado, um laudo em papel digitalizado), é Anexos.' },
          ],
        }),
      ],
    }),
    modulo({
      id: 'mod.doc.gerar',
      titulo: 'Gerar e arquivar',
      descricao: 'O wizard, a conferência que o sistema ainda não faz por você e o que acontece depois da geração.',
      aulas: [
        aula({
          id: 'aula.doc.wizard',
          titulo: 'GUIA-DOC-001: gerar um documento oficial',
          objetivo: 'Percorrer o wizard na ordem que ele impõe — origem, registro e só então tipo de documento — conferindo o registro antes de confirmar.',
          duracaoMin: 8,
          features: ['documentos.gerar'],
          videoCodigo: 'VIDEO-DOC-001',
          screenshots: ['SCR-DOC-002_wizard_novo.png'],
          exercicioId: 'ex.doc.01',
          conteudo: [
            // ACAD-CONT-016 (28/08/2026): os passos estavam na ordem invertida —
            // mandavam escolher o MODELO primeiro e a entidade depois. Conferido no
            // wizard "Gerar Documento": a etapa 1 (Origem) começa por
            // `Origem do Documento *`, depois pede o REGISTRO e só então, na origem
            // Contrato, o `Tipo de Documento *`. Sem a origem, nenhum outro campo
            // aparece (GerarDocumentoWizard.jsx:593).
            { tipo: T.PASSOS, itens: [
              'Abra Documentos → Novo: o wizard "Gerar Documento" abre na Etapa 1 de 3 — Origem (as três etapas são Origem, Detalhes e Confirmação).',
              'Comece por Origem do Documento *, o primeiro e único campo visível: Contrato, Proposta ou Em branco (preenchimento manual). É a escolha que determina quais campos aparecem em seguida.',
              'Escolha o registro: Contrato * ou Proposta *, conforme a origem. (Na origem Em branco não há registro — o wizard pede direto o Modelo *, e o documento sai com os campos vazios para preencher à mão depois de imprimir.)',
              'Na origem Contrato, escolha por último o Tipo de Documento * — a lista traz só os modelos publicados da categoria contrato. A origem Proposta não tem essa terceira escolha: o modelo é determinado pela própria origem.',
              'Confira o registro escolhido com atenção e clique em Próximo para a etapa Detalhes; ali estão o Título do Documento (opcional, com título automático se ficar em branco) e os campos extras do modelo.',
              'Na etapa Confirmação, revise e gere.',
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-DOC-002_wizard_novo.png', legenda: 'Wizard Gerar Documento, etapa Origem: primeiro a Origem do Documento, depois o registro, e só então o tipo.' },
            { tipo: T.DICA, texto: 'Se o campo que você procura não aparece, quase sempre é porque a Origem do Documento ainda não foi escolhida — o wizard revela os campos seguintes conforme a origem, e não o contrário. Escolher a origem primeiro não é preferência de ordem: é o que faz o resto do formulário existir.' },
            { tipo: T.ALERTA, texto: 'GL002-UX-003 (ressalva ativa): o assistente não mostra preview antes de gerar, e o seletor de contrato exibe apenas o número, sem o nome do paciente. Na prática, você confirma às cegas. Contorno oficial: confira o número da entidade contra a origem (o contrato ou a ficha do paciente que motivou o documento) ANTES de confirmar — no exercício EX-DOC-01 essa conferência é feita em voz alta, exatamente para criar o hábito.' },
            { tipo: T.TEXTO, texto: 'Ao confirmar, o documento nasce com código único no formato TIPO-AAAA-NNNNN e passa a viver em Gerados. Duplo clique no botão não gera duas vias: a ação é protegida contra duplicação.' },
            { tipo: T.DICA, texto: 'Anote o código gerado assim que o documento sair: é por ele que você localiza o documento em segundos, em vez de rolar a lista de Gerados.' },
            { tipo: T.NAO_FAZER, texto: 'Não gere o documento "para ver como fica" e deixe o errado no arquivo: sem preview, cada geração equivocada vira um documento oficial com código próprio em Gerados. Confira a entidade antes, não depois.' },
          ],
        }),
        aula({
          id: 'aula.doc.gerados',
          titulo: 'Gerados: localizar, exportar e conhecer os limites',
          objetivo: 'Encontrar um documento emitido e explicar corretamente a diferença entre DOCX nativo e PDF rasterizado e o status da assinatura.',
          duracaoMin: 7,
          features: ['documentos.gerados'],
          videoCodigo: 'VIDEO-DOC-002',
          screenshots: ['SCR-DOC-003_documentos_gerados.png'],
          exercicioId: 'ex.doc.01',
          conteudo: [
            { tipo: T.TEXTO, texto: 'Documentos → Gerados é o arquivo oficial: todo documento emitido fica ali, com seu código único, disponível para visualizar, imprimir e exportar.' },
            { tipo: T.PASSOS, itens: [
              'Abra Documentos → Gerados.',
              'Localize o documento pela busca ou pelos filtros — o código único é o caminho mais rápido.',
              'Visualize, imprima ou exporte conforme a necessidade.',
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-DOC-003_documentos_gerados.png', legenda: 'Documentos gerados: o arquivo oficial, com busca e filtros.' },
            { tipo: T.TABELA, colunas: ['Formato', 'Como é produzido', 'Quando usar'], linhas: [
              ['DOCX', 'Geração nativa', 'Sempre que a fidelidade do layout importar'],
              ['PDF', 'Rasterização (DOC-004): fidelidade menor que o DOCX', 'Quando o destinatário exigir PDF, conferindo o resultado antes de enviar'],
            ] },
            { tipo: T.ALERTA, texto: 'DOC-004 (ressalva ativa): o PDF não é gerado nativamente — ele vem de rasterização, com fidelidade menor que o DOCX. Contorno oficial: quando o layout importar, exporte em DOCX; se o PDF for exigido pelo destinatário, abra o arquivo e confira o resultado antes de enviar.' },
            { tipo: T.ALERTA, texto: 'DOC-001 (ressalva ativa): a assinatura que aparece no documento é um bloco visual — não tem validade de assinatura eletrônica. Contorno oficial: assinaturas reais seguem o processo externo da empresa; o bloco no documento serve à formatação, não à validade jurídica.' },
            { tipo: T.NAO_FAZER, texto: 'Não apresente a um cliente, a um profissional ou a um órgão um documento com o bloco visual de assinatura como se fosse documento assinado eletronicamente. E não envie o PDF rasterizado sem antes conferir se o layout resistiu à conversão.' },
          ],
        }),
        aula({
          id: 'aula.doc.processos',
          titulo: 'Onde os documentos encontram os processos',
          objetivo: 'Saber, para cada momento do negócio, qual documento é o típico e por qual caminho ele sai.',
          duracaoMin: 5,
          features: ['documentos.gerar', 'documentos.anexos'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'Documento não é uma atividade separada: cada formalização do negócio tem um documento típico e um caminho definido.' },
            { tipo: T.TABELA, colunas: ['Processo', 'Documento típico', 'Caminho'], linhas: [
              ['Proposta enviada', 'Documento da proposta', 'Novo (modelo comercial), a partir da proposta'],
              ['Contrato assinado', 'Contrato de prestação de serviços', 'Novo (modelo contratual), a partir do contrato; também na aba Documentos do contrato'],
              ['PAD vigente', 'Plano assistencial formal', 'Novo (modelo assistencial), a partir do paciente'],
              ['Recebimento baixado', 'Recibo', 'Novo (modelo financeiro)'],
              ['Dossiê do profissional', 'RG, certificados, termos', 'Anexos (entidade Profissionais)'],
            ] },
            { tipo: T.DICA, texto: 'Sempre que o documento nasce de um registro do sistema, gere-o a partir daquele registro: é assim que os dados vêm preenchidos e o vínculo fica rastreável.' },
          ],
        }),
      ],
    }),
  ],
});

// ─────────────────────────────────────────────────────────────────────────────
// TRAIN-DOC-02 — Modelos: Document Studio e Biblioteca
// ─────────────────────────────────────────────────────────────────────────────
const cursoModelos = curso({
  id: 'curso.doc.modelos',
  codigo: 'TRAIN-DOC-02',
  titulo: 'Modelos: Document Studio e Biblioteca',
  objetivo: 'Operar o ciclo de vida do modelo com governança — criar, versionar, publicar e arquivar — e entender o alcance dos componentes reutilizáveis.',
  perfis: PERFIS_DOC,
  nivel: NIVEL.AVANCADO,
  ordem: 2,
  avaliacaoId: 'aval.doc',
  exerciciosObrigatorios: ['ex.doc.02'],
  modulos: [
    modulo({
      id: 'mod.doc.studio',
      titulo: 'Document Studio',
      descricao: 'A mesma tela para os 6 perfis documentais; o que muda são as capacidades.',
      aulas: [
        aula({
          id: 'aula.doc.capacidades',
          titulo: 'Quem pode o quê na tela de Modelos',
          objetivo: 'Identificar a própria capacidade na tela de Modelos e não confundir permissão com defeito.',
          duracaoMin: 5,
          features: ['documentos.modelos'],
          screenshots: ['SCR-DOC-005_document_studio.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'Todos os 6 perfis documentais entram na MESMA tela de Modelos. O que muda entre eles não é o acesso à tela, e sim o que cada um pode fazer nela.' },
            { tipo: T.TABELA, colunas: ['Capacidade', 'Perfis'], linhas: [
              ['Gestão completa: criar, editar, versionar, publicar e arquivar', 'admin, coordenacao, rh'],
              ['Ver o histórico de versões', 'admin, coordenacao, rh, financeiro, comercial'],
              ['Preview: preencher o formulário e gerar um exemplo', 'admin, coordenacao, rh, financeiro, comercial, enfermagem'],
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-DOC-005_document_studio.png', legenda: 'Document Studio: a tela de Modelos, comum aos perfis documentais.' },
            { tipo: T.DICA, texto: 'Se uma ação não aparece para você na tela de Modelos, não é falha do sistema: é a capacidade do seu perfil. Precisa dela para a sua função? Peça o perfil correto ao administrador, nunca use a credencial de outra pessoa.' },
          ],
        }),
        aula({
          id: 'aula.doc.manter_modelos',
          titulo: 'GUIA-DOC-003: manter modelos com governança',
          objetivo: 'Percorrer o ciclo rascunho, versão, publicação e arquivamento sem quebrar o que já está em uso.',
          duracaoMin: 8,
          nivel: NIVEL.AVANCADO,
          features: ['documentos.modelos'],
          videoCodigo: 'VIDEO-DOC-003',
          screenshots: ['SCR-DOC-005_document_studio.png'],
          exercicioId: 'ex.doc.02',
          conteudo: [
            { tipo: T.PASSOS, itens: [
              'Crie ou edite o modelo no Studio: conteúdo mais os placeholders de dados.',
              'Salve: alterações relevantes geram uma nova versão, e o histórico fica consultável.',
              'Publique para disponibilizar o modelo no assistente Novo.',
              'Ao aposentar um modelo, use Arquivar para retirá-lo de uso.',
            ] },
            { tipo: T.CITACAO, texto: 'Não existe exclusão definitiva de modelo. Arquivar é o caminho — o histórico dos documentos já gerados depende do modelo continuar existindo.' },
            { tipo: T.ALERTA, texto: 'DOC-002 (ressalva ativa): duas pessoas editando o mesmo modelo ao mesmo tempo podem sobrescrever o trabalho uma da outra silenciosamente — sem aviso, sem conflito, sem recuperação automática. Contorno oficial: combine previamente quem edita cada modelo e recarregue a tela antes de começar a alterar.' },
            { tipo: T.NAO_FAZER, texto: 'Não despublique nem arquive um modelo em uso sem avisar as áreas que dependem dele: o modelo simplesmente deixa de aparecer no assistente Novo e a área descobre no pior momento. Não crie modelos duplicados para "não mexer no original" — o mecanismo previsto para isso é versionar.' },
          ],
        }),
        aula({
          id: 'aula.doc.biblioteca',
          titulo: 'Biblioteca de Componentes',
          objetivo: 'Entender que blocos reutilizáveis são consumidos por vários modelos e editá-los com essa consciência.',
          duracaoMin: 5,
          nivel: NIVEL.AVANCADO,
          features: ['documentos.modelos'],
          videoCodigo: 'VIDEO-DOC-003',
          screenshots: ['SCR-DOC-006_biblioteca_componentes.png'],
          exercicioId: 'ex.doc.02',
          conteudo: [
            { tipo: T.TEXTO, texto: 'A Biblioteca de Componentes guarda os blocos reutilizáveis usados pelos modelos: cabeçalhos, cláusulas e assinaturas. O acesso é pelo próprio Studio ou por link direto.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-DOC-006_biblioteca_componentes.png', legenda: 'Biblioteca de Componentes: os blocos que vários modelos consomem.' },
            { tipo: T.ALERTA, texto: 'Um mesmo bloco pode ser consumido por vários modelos ao mesmo tempo. Editar um componente não altera um documento: altera todos os modelos que o utilizam. Antes de mudar um bloco compartilhado, identifique quem o usa.' },
            { tipo: T.DICA, texto: 'No exercício EX-DOC-02, localizar um bloco realmente usado por modelos é a forma prática de enxergar esse alcance antes de precisar dele numa situação real.' },
          ],
        }),
      ],
    }),
  ],
});

// ─────────────────────────────────────────────────────────────────────────────
// TRAIN-DOC-03 — Anexos
// ─────────────────────────────────────────────────────────────────────────────
const cursoAnexos = curso({
  id: 'curso.doc.anexos',
  codigo: 'TRAIN-DOC-03',
  titulo: 'Anexos',
  objetivo: 'Vincular arquivos à entidade certa, com o Tipo de Documento correto e a validade registrada, mantendo dados de pacientes e profissionais dentro do sistema.',
  perfis: PERFIS_DOC,
  nivel: NIVEL.BASICO,
  ordem: 3,
  avaliacaoId: 'aval.doc',
  modulos: [
    modulo({
      id: 'mod.doc.anexos',
      titulo: 'O DMS do sistema',
      descricao: 'Arquivos que vêm de fora, vinculados à entidade a que pertencem — e a regra de LGPD que os mantém aqui.',
      aulas: [
        aula({
          id: 'aula.doc.anexar',
          titulo: 'GUIA-DOC-002: anexar corretamente',
          objetivo: 'Enviar um arquivo para o vínculo e o Tipo de Documento corretos, com título e data de validade que sirvam a quem for consultar depois.',
          duracaoMin: 6,
          features: ['documentos.anexos'],
          videoCodigo: 'VIDEO-DOC-002',
          screenshots: ['SCR-DOC-004_anexos.png'],
          conteudo: [
            // ACAD-CONT-017 (28/08/2026): rótulos conferidos no modal "Novo Anexo".
            // O que o material chamava de "categoria" é `Tipo de Documento *`; e o
            // modal TEM `Data de Validade`, que nenhuma aula citava.
            { tipo: T.TEXTO, texto: 'Documentos → Anexos é o DMS do sistema: arquivos enviados por upload e vinculados a entidades — pacientes, profissionais, contratos — classificados por tipo de documento.' },
            { tipo: T.PASSOS, itens: [
              'Abra Documentos → Anexos e clique em Novo Anexo.',
              'Escolha Tipo de Vínculo * (a entidade: paciente, profissional, contrato…) e depois Registro * — a pessoa ou o contrato específico a que o arquivo pertence.',
              'Escolha Tipo de Documento * — é o campo que o material antigo chamava de "categoria".',
              'Escreva o Título *: curto e específico, para identificar o conteúdo sem abrir o arquivo.',
              'Preencha a Data de Validade quando o documento vencer (certificado, ASO, CNH, apólice). O campo é opcional, mas é o único lugar onde a vigência fica registrada.',
              'Anexe o Arquivo (PDF, imagem ou Word — até 10MB) * e salve.',
            ] },
            { tipo: T.TEXTO, texto: 'Para substituir um documento vencido, use a nova versão em vez de subir um anexo novo: o modal pede o Motivo da Nova Versão * e preserva a versão anterior no histórico, em vez de deixar duas cópias soltas na pasta.' },
            { tipo: T.ALERTA, texto: 'A Data de Validade é registro, não vigilância: preencher o campo não gera alerta, não aparece na Central de Alertas e não bloqueia nada quando a data passa. O card "Documentos dos Profissionais" da Central existe e nunca sai de zero. Consequência real: um documento vencido continua no dossiê, sem nenhum aviso. Contorno oficial: preencher a validade sempre que houver, e conferir os vencimentos por rotina — a checagem é humana.' },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-DOC-004_anexos.png', legenda: 'Modal Novo Anexo: vínculo, registro, Tipo de Documento, Título, Data de Validade e o arquivo.' },
            { tipo: T.NAO_FAZER, texto: 'Não anexe na entidade errada. Um documento do profissional colocado no paciente (ou o contrário) some do dossiê de quem precisa dele e aparece no dossiê de quem não deveria vê-lo — o erro é ao mesmo tempo de organização e de privacidade.' },
          ],
        }),
        aula({
          id: 'aula.doc.dossie_lgpd',
          titulo: 'Consultar o dossiê e proteger o dado',
          objetivo: 'Localizar os anexos de uma entidade e aplicar a regra de LGPD que mantém dado de paciente dentro do sistema.',
          duracaoMin: 6,
          features: ['documentos.anexos', 'operacao.workspace_paciente'],
          videoCodigo: 'VIDEO-DOC-002',
          screenshots: ['SCR-DOC-004_anexos.png'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'A consulta posterior tem dois caminhos: a própria tela de Anexos, filtrando pela entidade, ou a aba Documentos do Workspace do paciente, que reúne o que está vinculado àquele paciente.' },
            { tipo: T.TEXTO, texto: 'Anexos guardam a categoria mais protegida da LGPD: dados pessoais e de saúde. A regra da trilha de Onboarding (TRAIN-ONB-03) vale integralmente aqui, e é neste módulo que ela é posta em prática todo dia.' },
            { tipo: T.NAO_FAZER, texto: 'Não guarde documentos de pacientes ou de profissionais em pastas pessoais, no desktop, no e-mail pessoal ou em drives particulares — nem "só para agilizar", nem "só até anexar depois". O lugar do arquivo com dado de paciente é o Anexos da entidade correta, dentro do sistema.' },
            { tipo: T.NAO_FAZER, texto: 'Não envie anexo com dado de paciente por WhatsApp ou e-mail pessoal, e não baixe o dossiê para levar em pen drive. Se precisar compartilhar, o caminho é o acesso da pessoa ao sistema, não uma cópia do arquivo.' },
            { tipo: T.CITACAO, texto: 'Acesse apenas os dados necessários à sua tarefa. Suspeita de vazamento ou de acesso indevido é comunicada imediatamente ao administrador.' },
            { tipo: T.DICA, texto: 'Título curto e Tipo de Documento certo não são burocracia: são o que evita que alguém abra cinco arquivos de um paciente para achar um — cada abertura desnecessária é um acesso a dado sensível.' },
          ],
        }),
      ],
    }),
  ],
});

export const CURSOS_DOCUMENTOS = Object.freeze([
  cursoGerar,
  cursoModelos,
  cursoAnexos,
]);

export default CURSOS_DOCUMENTOS;

/**
 * rh.js — Trilha RH (TRAIN-RH), perfis rh/admin.
 * ============================================================================
 * ACADEMIA-001. Conteúdo derivado do material auditado
 * (`docs/treinamento/trilhas/rh/TRAIN-RH.md`, v1.0.0 · 21/08/2026), que por sua
 * vez saiu da auditoria TRAIN-AUD-001/002 — nenhuma funcionalidade aqui é
 * presumida. Nomes de tela, de aba e de campo são os da UI real.
 *
 * Um curso por módulo auditado (TRAIN-RH-01/02). O RH não tem módulo próprio no
 * sistema: opera as telas Profissionais (Assistência) e Anexos/Novo
 * (Documentos) — o material é explícito quanto a isso ("não há módulo paralelo")
 * e o catálogo não inventa telas de RH.
 *
 * Ressalvas convertidas em ALERTA, sem mascarar:
 *   · GL002-OPS-002 — profissional inativo continua escalável pelo sistema.
 *   · DOC-001 — assinatura digital é bloco visual, sem validade jurídica.
 *   · OPS-007 (TRAIN-AUD-002 §7) — férias/afastamentos não têm registro próprio.
 *
 * Convenção de IDs (estáveis, nunca renomeados):
 *   curso.<area>.<slug>   ·   mod.<area>.<slug>   ·   aula.<area>.<slug>
 */

import { curso, modulo, aula, NIVEL, TIPO_BLOCO as T } from '../schema.js';

const PERFIS_RH = ['rh', 'coordenacao', 'admin']; // cabeçalho de TRAIN-RH.md: rh (executa) · coordenacao · admin

/* ─────────────────────────────────────────────────────────────────────────────
 * TRAIN-RH-01 — Cadastro e ciclo do profissional
 * ────────────────────────────────────────────────────────────────────────── */
const cursoProfissional = curso({
  id: 'curso.rh.profissional',
  codigo: 'TRAIN-RH-01',
  titulo: 'Cadastro e ciclo do profissional',
  objetivo: 'Cadastrar um profissional operável e pagável, e conduzir o ciclo dele — inclusive o desligamento — sem destruir histórico.',
  perfis: PERFIS_RH,
  nivel: NIVEL.BASICO,
  ordem: 1,
  avaliacaoId: 'aval.rh',
  exerciciosObrigatorios: ['ex.rh.01'],
  modulos: [
    modulo({
      id: 'mod.rh.cadastro',
      titulo: 'O cadastro que a operação e o financeiro consomem',
      descricao: 'A tela Profissionais é a origem do dado: o que o RH digita aqui vira alocação na escala e pagamento no período.',
      aulas: [
        aula({
          id: 'aula.rh.cadastrar',
          titulo: 'Cadastrar e atualizar um profissional',
          objetivo: 'Criar o cadastro completo em Assistência → Profissionais, preenchendo os campos de que a escala e o financeiro dependem.',
          duracaoMin: 8,
          features: ['operacao.profissionais'],
          videoCodigo: 'VIDEO-RH-001',
          screenshots: ['SCR-OPS-005_profissionais_lista.png'],
          exercicioId: 'ex.rh.01',
          conteudo: [
            { tipo: T.TEXTO, texto: 'O cadastro do profissional vive em Assistência → Profissionais. Ele não é um arquivo de RH: é o dado que a coordenação usa para escalar e o financeiro usa para pagar. Campo mal preenchido aqui reaparece como alocação errada na escala e como pagamento que não calcula no fechamento.' },
            // ACAD-CONT-010 (28/08/2026): os passos não citavam o campo obrigatório
            // que efetivamente barra o salvamento. Conferido no modal "Novo
            // Profissional" e em CuidadoraFormModal.jsx:473 — sem `nome`,
            // `profissao`, `tipo_contrato` OU `valor_plantao` o formulário recusa
            // com "Preencha todos os campos obrigatórios." e nada é gravado. O
            // rótulo da classificação é `Classificação na Escala`.
            { tipo: T.PASSOS, itens: [
              'Antes de tudo, pressione Ctrl+K e busque a pessoa pelo nome: é a checagem contra duplicidade.',
              'Clique em Novo Profissional (ou no lápis da linha, para atualizar um cadastro existente).',
              'Preencha Nome Completo * e os dados pessoais e de contato.',
              'Em DADOS PROFISSIONAIS, informe Profissão * e Classificação na Escala — são os campos que orientam a alocação.',
              'Informe Tipo de Contrato * e confira o Status * (já nasce Ativo).',
              'Preencha Valor Plantão (R$) * — é obrigatório e é o que mais derruba o cadastro de quem não esperava por ele. Preencha também Encargos (%) quando houver: a tela calcula e mostra o custo efetivo por plantão.',
              'Clique em Cadastrar e confira o resultado pela busca.',
            ] },
            { tipo: T.ALERTA, texto: 'Quatro campos bloqueiam o salvamento: Nome Completo *, Profissão *, Tipo de Contrato * e Valor Plantão (R$) *. Se faltar qualquer um, o sistema responde "Preencha todos os campos obrigatórios." e descarta a tentativa — inclusive o valor do plantão, que é dado do financeiro e nem sempre está à mão do RH na hora do cadastro. Contorno oficial: obter o valor do plantão com o financeiro ANTES de abrir o formulário. O Status * também é marcado como obrigatório, mas já vem preenchido com Ativo, então nunca é ele que barra.' },
            { tipo: T.TABELA, colunas: ['Campo (rótulo em tela)', 'Valores do sistema', 'Quem consome'], linhas: [
              ['Profissão *', 'Cuidador, técnico de enfermagem, enfermeiro, fisioterapeuta, nutricionista', 'Escala (quem pode atender o quê)'],
              ['Classificação na Escala', 'Diurno, Noturno, Folguista, Plantonista', 'Escala (para que turno a pessoa entra)'],
              ['Tipo de Contrato *', 'CLT, Autônomo, PJ', 'RH e financeiro'],
              ['Valor Plantão (R$) *', 'Valor em reais', 'Financeiro — e bloqueia o cadastro se faltar'],
              ['Status *', 'Ativo ou Inativo', 'Escala — inativo não deve ser escalado'],
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-OPS-005_profissionais_lista.png', legenda: 'Assistência → Profissionais: a lista real de onde nascem e se atualizam os cadastros.' },
            { tipo: T.NAO_FAZER, texto: 'Não crie um segundo cadastro para a mesma pessoa — a busca (Ctrl+K) existe justamente para evitar isso, e cadastro duplicado quebra a contagem de plantões e o pagamento. E não tente "excluir" um profissional que já tem histórico: o histórico de plantões e pagamentos é patrimônio da empresa.' },
          ],
        }),
        aula({
          id: 'aula.rh.status_ciclo',
          titulo: 'Status, desligamento e o que o sistema não trava',
          objetivo: 'Conduzir a inativação de um profissional pelo caminho correto e avisar quem precisa agir na escala futura.',
          duracaoMin: 7,
          features: ['operacao.profissionais'],
          videoCodigo: 'VIDEO-RH-001',
          conteudo: [
            { tipo: T.TEXTO, texto: 'O status é a chave do ciclo: profissional inativo não deve ser escalado. Mas essa regra, hoje, é de processo — não é uma trava do sistema.' },
            { tipo: T.ALERTA, texto: 'Ressalva conhecida GL002-OPS-002: o sistema aceita escalar profissional com status inativo. Consequência real: alguém que não pode mais trabalhar continua com plantões programados, e o problema só aparece no dia. Contorno oficial: ao inativar, avise imediatamente a coordenação para revisar a escala futura daquela pessoa.' },
            { tipo: T.PASSOS, itens: [
              'Desligamento: abra o cadastro e mude o status para inativo — nunca exclua o registro.',
              'Comunique a coordenação, nominalmente, para revisar a escala futura da pessoa.',
              'Confirme com a coordenação que os plantões já programados foram redistribuídos.',
            ] },
            { tipo: T.ALERTA, texto: 'Férias e afastamentos não têm registro próprio no sistema (item declarado não implementado na matriz de auditoria, OPS-007). Ausência programada não some da escala sozinha: o controle é externo e a comunicação com a coordenação é obrigatória.' },
            { tipo: T.NAO_FAZER, texto: 'Não inative e siga em frente. Inativar sem avisar a coordenação deixa plantões futuros no nome de quem saiu — o sistema não vai corrigir isso por você.' },
          ],
        }),
        aula({
          id: 'aula.rh.config_pagamento',
          titulo: 'O profissional pagável: a configuração de pagamento',
          objetivo: 'Garantir com o financeiro a configuração de pagamento e saber explicar o que acontece sem ela.',
          duracaoMin: 5,
          features: ['operacao.profissionais'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'Cadastrar não basta para pagar. Cada profissional precisa de uma configuração de pagamento (valor por plantão ou por hora), que é responsabilidade do financeiro — o RH garante que ela exista antes de a pessoa entrar em escala.' },
            { tipo: T.TEXTO, texto: 'Sem essa configuração, o profissional passa a aparecer na Saúde do Sistema e o pagamento do período simplesmente não calcula para ele. O erro só é descoberto no fechamento, quando corrigir custa caro.' },
            { tipo: T.PASSOS, itens: [
              'Concluiu o cadastro: acione o financeiro para criar a configuração de pagamento da pessoa.',
              'Confirme que ela existe antes do primeiro plantão do profissional.',
              'Se o nome aparecer na Saúde do Sistema por falta de configuração, trate como pendência de fechamento, não como aviso decorativo.',
            ] },
            { tipo: T.NAO_FAZER, texto: 'Não libere um profissional para a escala partindo do princípio de que "o financeiro resolve depois". Sem configuração de pagamento, o plantão é executado e não entra no cálculo do período.' },
          ],
        }),
      ],
    }),
  ],
});

/* ─────────────────────────────────────────────────────────────────────────────
 * TRAIN-RH-02 — Documentos do profissional
 * ────────────────────────────────────────────────────────────────────────── */
const cursoDocumentos = curso({
  id: 'curso.rh.documentos',
  codigo: 'TRAIN-RH-02',
  titulo: 'Documentos do profissional',
  objetivo: 'Montar e manter o dossiê digital do profissional dentro do ecossistema documental único do sistema, com proteção de dados pessoais.',
  perfis: PERFIS_RH,
  nivel: NIVEL.BASICO,
  ordem: 2,
  avaliacaoId: 'aval.rh',
  exerciciosObrigatorios: ['ex.rh.02'],
  modulos: [
    modulo({
      id: 'mod.rh.dossie',
      titulo: 'O dossiê digital e os documentos institucionais',
      descricao: 'O RH usa as mesmas telas de Documentos que o resto da empresa — não existe módulo de RH paralelo.',
      aulas: [
        aula({
          id: 'aula.rh.anexos',
          titulo: 'Anexos: o dossiê digital do profissional',
          objetivo: 'Anexar arquivos do profissional no vínculo e no Tipo de Documento certos, com a validade registrada, e localizá-los depois.',
          duracaoMin: 7,
          features: ['documentos.anexos'],
          screenshots: ['SCR-DOC-004_anexos.png'],
          exercicioId: 'ex.rh.02',
          conteudo: [
            { tipo: T.TEXTO, texto: 'Arquivos do profissional — RG, certificados, comprovantes, contratos assinados digitalizados — moram em Documentos → Anexos, na entidade Profissionais. É esse conjunto que forma o dossiê digital da pessoa.' },
            // ACAD-CONT-017 (28/08/2026): o material afirmava que "não há controle de
            // validade em Anexos". Conferido no modal "Novo Anexo": existe o campo
            // `Data de Validade`. O que NÃO existe é vigilância sobre ele — nenhum
            // alerta, nenhum bloqueio. E "categoria" chama-se `Tipo de Documento *`.
            { tipo: T.PASSOS, itens: [
              'Abra Documentos → Anexos e clique em Novo Anexo.',
              'Em Tipo de Vínculo *, escolha Profissionais; em Registro *, selecione a pessoa.',
              'Escolha o Tipo de Documento * e escreva o Título *.',
              'Preencha a Data de Validade sempre que o documento tiver vencimento (certificado, ASO, registro de conselho): é o campo onde a vigência do dossiê fica registrada.',
              'Anexe o arquivo e salve. Para trocar um documento vencido, use a nova versão (com Motivo da Nova Versão *) em vez de subir um segundo anexo.',
              'Para consultar depois, volte pelo próprio Anexos, filtrando pela pessoa.',
            ] },
            { tipo: T.SCREENSHOT, arquivo: 'SCR-DOC-004_anexos.png', legenda: 'Modal Novo Anexo: vínculo, registro, Tipo de Documento, Título e Data de Validade.' },
            { tipo: T.ALERTA, texto: 'A Data de Validade é registro, não vigilância. Preenchê-la não gera alerta quando a data passa, não aparece na Central de Alertas e não impede que a pessoa continue sendo escalada — o card "Documentos dos Profissionais" da Central existe e nunca sai de zero. Consequência real: um documento vencido continua no dossiê, e ninguém é avisado. Contorno oficial: preencher sempre a validade e revisar os vencimentos por rotina do RH, com uma varredura periódica dos anexos da equipe.' },
            { tipo: T.NAO_FAZER, texto: 'Não trate o dossiê como se ele se atualizasse sozinho: anexe a versão vigente de cada documento (certificado, comprovante, contrato assinado) com o Tipo de Documento correto assim que ela mudar, e não deixe um documento vencido como única versão da pasta. Preencher a Data de Validade ajuda a conferir depois — mas conferir continua sendo trabalho seu, porque o sistema não avisa.' },
            { tipo: T.NAO_FAZER, texto: 'Não anexe na entidade errada. Um RG de profissional pendurado em um paciente ou em um contrato transforma o dossiê em labirinto e vira exposição indevida de dado pessoal.' },
          ],
        }),
        aula({
          id: 'aula.rh.gerar_documento',
          titulo: 'Gerar documentos institucionais de RH',
          objetivo: 'Emitir declarações e termos a partir de modelos publicados, pelo wizard, e saber o que a assinatura do sistema não faz.',
          duracaoMin: 6,
          features: ['documentos.gerar'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'Documentos institucionais de RH — declarações, termos — não se escrevem em editor avulso: nascem de um modelo publicado, preenchido com dados reais pelo assistente de geração.' },
            { tipo: T.PASSOS, itens: [
              'Abra Documentos → Novo — o assistente de geração abre.',
              'Escolha o modelo (apenas modelos publicados aparecem).',
              'Confira os dados apresentados antes de confirmar.',
              'Gere: o documento fica em Gerados, com código único.',
            ] },
            { tipo: T.ALERTA, texto: 'Ressalva conhecida DOC-001: a assinatura digital com validade jurídica não está implementada — o bloco de assinatura do documento é apenas visual. Consequência real: um documento gerado e "assinado" na tela não tem valor de assinatura eletrônica. Contorno oficial: colha a assinatura pelo processo físico ou externo da empresa e anexe o comprovante assinado em Anexos.' },
            { tipo: T.DICA, texto: 'O perfil rh tem gestão completa dos modelos no Document Studio (criar, editar, versionar, publicar, arquivar). Esse é o assunto da trilha de Documentos — aqui basta saber que só o que está publicado aparece no assistente.' },
          ],
        }),
        aula({
          id: 'aula.rh.lgpd',
          titulo: 'LGPD no RH: dados de profissionais também são dados pessoais',
          objetivo: 'Aplicar as regras de proteção de dados ao dossiê e à rotina do RH.',
          duracaoMin: 5,
          features: ['documentos.anexos', 'operacao.profissionais'],
          conteudo: [
            { tipo: T.TEXTO, texto: 'O treinamento de Onboarding trata a proteção de dados de pacientes. A regra é a mesma para profissionais: nome, documentos, contatos e contratos são dados pessoais, e o dossiê digital concentra tudo isso em um lugar só.' },
            { tipo: T.PASSOS, itens: [
              'Acesse apenas os dados necessários à sua tarefa.',
              'Mantenha os arquivos no sistema, na entidade correta.',
              'Compartilhe informação de profissional apenas pelos canais oficiais e com quem tem função para recebê-la.',
              'Suspeita de acesso indevido ou vazamento: comunique imediatamente o administrador.',
            ] },
            { tipo: T.NAO_FAZER, texto: 'Não guarde documentos de profissionais em pastas pessoais, e-mail pessoal ou WhatsApp — nem "só desta vez", nem para adiantar. Cópia fora do sistema é dado pessoal fora de controle, e o dossiê oficial passa a não ser mais a fonte da verdade.' },
            { tipo: T.CITACAO, texto: 'O que não está no sistema não aconteceu — e o que está fora dele não está protegido.' },
          ],
        }),
      ],
    }),
  ],
});

export const CURSOS_RH = Object.freeze([
  cursoProfissional, cursoDocumentos,
]);

export default CURSOS_RH;

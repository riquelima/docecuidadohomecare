/**
 * academiaService.js — DAL da Academia (A0.3 Data Access Layer).
 * ============================================================================
 * ACADEMIA-001.
 *
 * Responsabilidade: as 6 coleções da Academia. Sem regra de negócio — o cálculo
 * de progresso, correção de avaliação e elegibilidade de certificado vive nos
 * motores puros de `lib/academy/`, que são testáveis sem backend.
 *
 * FRONTEIRA DE DADOS (decisão do mandato §7 e §11)
 * ------------------------------------------------
 *   catálogo (trilhas/cursos/aulas/avaliações/exercícios) → CÓDIGO, versionado
 *                                                            em git
 *   dado por usuário (matrícula, progresso, tentativa, certificado) → PocketBase
 *   status editorial de conteúdo (publicar/despublicar/desatualizado) → PocketBase
 *   vídeo e material                                → metadados no banco,
 *                                                     BINÁRIO no storage
 *
 * O binário do vídeo NUNCA entra no banco: `academia_assets.arquivo` é um campo
 * `file` do PocketBase, que grava em `pb_data/storage` e devolve uma URL. O
 * registro guarda referência, duração, tamanho, versão e thumbnail.
 *
 * SEGURANÇA
 * ---------
 * As regras de acesso já estão nas coleções (migration 228): progresso e
 * tentativas são "dono ou admin"; tentativas são append-only para o aluno
 * (update/delete só admin), para que ninguém edite a própria nota. Este
 * serviço NÃO tenta reimplementar essas regras no cliente — ele apenas evita
 * consultas que o backend recusaria.
 */

import pb from '@/lib/pocketbaseClient';
import { listaLimitada, primeiro, contar } from '@/lib/pbClient';

const COL_MATRICULAS = 'academia_matriculas';
const COL_PROGRESSO = 'academia_progresso';
const COL_TENTATIVAS = 'academia_avaliacao_tentativas';
const COL_CERTIFICADOS = 'academia_certificados';
const COL_ASSETS = 'academia_assets';
const COL_STATUS = 'academia_conteudo_status';

/** Teto de registros por consulta. Um aluno tem ~102 aulas; 500 é folga larga. */
const LIMITE = 500;

/** Usuário autenticado no momento da chamada (mesmo padrão de useDocumentFavoritos). */
export const usuarioAtualId = () => pb.authStore.model?.id || null;
export const usuarioAtualNome = () =>
  pb.authStore.model?.name || pb.authStore.model?.email || null;
export const usuarioAtualPerfil = () => pb.authStore.model?.role || null;

/** Filtro por dono — escapado pelo SDK, nunca por concatenação crua. */
const doUsuario = (usuarioId) => pb.filter('usuario_id = {:uid}', { uid: usuarioId });

// ── Matrículas ──────────────────────────────────────────────────────────────

export const matriculas = {
  /** Matrículas do usuário (todas as trilhas em que ele entrou). */
  async listar(usuarioId = usuarioAtualId()) {
    if (!usuarioId) return [];
    return listaLimitada(COL_MATRICULAS, LIMITE, {
      filter: doUsuario(usuarioId), sort: '-created', $autoCancel: false,
    });
  },

  async buscar(trilhaId, usuarioId = usuarioAtualId()) {
    if (!usuarioId || !trilhaId) return null;
    return primeiro(COL_MATRICULAS, {
      filter: pb.filter('usuario_id = {:uid} && trilha_id = {:tid}', { uid: usuarioId, tid: trilhaId }),
      $autoCancel: false,
    });
  },

  /**
   * Matricula o usuário numa trilha, se ainda não estiver.
   *
   * Idempotente por decisão: o índice único (usuario_id, trilha_id) já impede a
   * duplicata no banco, mas a UI chama isto ao abrir a trilha — devolver a
   * matrícula existente evita transformar navegação normal em erro na tela.
   */
  // ACAD-QA-006: o valor default era 'auto', que NÃO existe no select da
  // collection (auto_perfil | manual | admin) — o create seria recusado com
  // 400 e a matrícula nunca gravaria. 'auto_perfil' é o caso real: a trilha
  // é oferecida por causa do perfil do usuário, sem ninguém matriculá-lo.
  async garantir(trilhaId, { origem = 'auto_perfil', versaoCatalogo = null } = {}, usuarioId = usuarioAtualId()) {
    if (!usuarioId || !trilhaId) return null;
    const existente = await this.buscar(trilhaId, usuarioId);
    if (existente) return existente;
    try {
      return await pb.collection(COL_MATRICULAS).create({
        usuario_id: usuarioId,
        trilha_id: trilhaId,
        status: 'em_andamento',
        origem,
        iniciada_em: new Date().toISOString(),
        versao_catalogo: versaoCatalogo,
      }, { $autoCancel: false });
    } catch (e) {
      // Corrida entre duas abas: o índice único venceu — devolve o vencedor.
      if (e?.status === 400) return this.buscar(trilhaId, usuarioId);
      throw e;
    }
  },

  async concluir(matriculaId) {
    return pb.collection(COL_MATRICULAS).update(matriculaId, {
      status: 'concluida', concluida_em: new Date().toISOString(),
    }, { $autoCancel: false });
  },
};

// ── Progresso ───────────────────────────────────────────────────────────────

/**
 * Mescla um estado novo sobre o registro já persistido SEM rebaixar progresso.
 *
 * A guarda de não-rebaixamento do `progressEngine` age sobre o registro que o
 * cliente tinha em memória. Quando duas escritas competem, os dois lados podem
 * ter lido "não existe" — e aí a guarda não protege ninguém. Esta é a mesma
 * regra aplicada na fronteira de persistência, onde o vencedor real é conhecido.
 *
 * Regra: concluído nunca vira não-concluído; percentual nunca diminui; a data de
 * conclusão original é preservada (é ela que vale para o certificado).
 */
const mesclarSemRebaixar = (persistido, novo) => {
  if (!persistido) return novo;
  const traz = (campo) => Object.hasOwn(novo, campo);
  const mesclado = { ...novo };

  // Só mescla o que o payload REALMENTE traz. Um payload parcial — como o da
  // simples visita a uma aula já registrada — não afirma nada sobre status,
  // percentual ou data de conclusão, e reinjetar esses campos calculados a
  // partir de um retrato obsoleto era pior que omiti-los: media-se
  // `percentual: 1` chegando ao banco justamente na escrita que fora enxugada
  // para não carregar percentual nenhum, anulando o complemento que protege a
  // corrida "abrir × concluir".
  if (traz('status') && persistido.status === 'concluido') mesclado.status = 'concluido';
  if (traz('percentual')) {
    mesclado.percentual = Math.max(Number(persistido.percentual) || 0, Number(novo.percentual) || 0);
  }
  if (traz('concluido_em')) {
    mesclado.concluido_em = persistido.concluido_em || novo.concluido_em || null;
  }
  return mesclado;
};

export const progresso = {
  /** Todo o progresso do usuário — a Academia carrega isto uma vez por sessão. */
  async listar(usuarioId = usuarioAtualId()) {
    if (!usuarioId) return [];
    return listaLimitada(COL_PROGRESSO, LIMITE, {
      filter: doUsuario(usuarioId), $autoCancel: false,
    });
  },

  async buscar(conteudoId, usuarioId = usuarioAtualId()) {
    if (!usuarioId || !conteudoId) return null;
    return primeiro(COL_PROGRESSO, {
      filter: pb.filter('usuario_id = {:uid} && conteudo_id = {:cid}', { uid: usuarioId, cid: conteudoId }),
      $autoCancel: false,
    });
  },

  /**
   * Grava o estado calculado pelo progressEngine (upsert por conteúdo).
   *
   * O ESTADO É CALCULADO FORA daqui, de propósito: `proximoEstadoDaAula()` é
   * função pura e testada, e é ela que garante que uma aula concluída nunca
   * regride para "em andamento" quando o aluno reabre a página.
   */
  /**
   * @param {object} estado — o próximo estado, calculado por um motor puro.
   * @param {string} usuarioId
   * @param {object} [opcoes]
   * @param {boolean} [opcoes.rebaixamentoIntencional=false] — ver nota abaixo.
   *
   * REBAIXAMENTO INTENCIONAL × ESCRITA OBSOLETA (ACAD-QA-024)
   * ---------------------------------------------------------
   * A guarda de não-rebaixamento existe para o caso em que DUAS escritas
   * competem e a perdedora carrega um estado velho. Ela não sabe distinguir
   * isso de um pedido explícito do usuário para voltar atrás — e o produto tem
   * exatamente um: desmarcar a autodeclaração de um exercício feita por engano
   * (`marcarExercicio(id, false)`). Sem esta porta, o checkbox voltava sozinho
   * para marcado e a declaração equivocada virava irreversível.
   *
   * Só quem tem intenção declarada passa por aqui. Abertura de aula e progresso
   * de vídeo continuam sem a porta: são os casos em que o rebaixamento é sempre
   * acidente.
   */
  async salvar(estado, usuarioId = usuarioAtualId(), { rebaixamentoIntencional = false } = {}) {
    if (!usuarioId || !estado?.conteudo_id) return null;
    const existente = await this.buscar(estado.conteudo_id, usuarioId);
    const dados = { ...estado, usuario_id: usuarioId };
    const aplicar = (persistido) => (rebaixamentoIntencional ? dados : mesclarSemRebaixar(persistido, dados));

    if (existente) {
      // ACAD-NEW-001 — a mescla aqui é OTIMIZAÇÃO, não garantia.
      //
      // Ela evita escrita inútil no caso comum (um só escritor), mas NÃO fecha
      // a corrida entre dois: medido, a releitura do perdedor ainda precede o
      // PATCH do vencedor, e nenhuma verificação no cliente pode detectar a
      // perda — o perdedor jamais observa `concluido`, nem na leitura, nem na
      // resposta do próprio PATCH. Duas tentativas de defesa client-side foram
      // instrumentadas e falharam (19 perdas em 20).
      //
      // A garantia real é do servidor: `pb_hooks/academia-progresso-monotonico.pb.js`
      // corrige qualquer escrita que rebaixe status, percentual ou data de
      // conclusão — é o único ponto que enxerga a ordenação entre clientes
      // independentes. `rebaixamento_intencional` viaja no corpo para que o
      // desmarcar-exercício (ato deliberado do aluno) continue passando; o hook
      // consome o campo e não o persiste.
      const payload = aplicar(existente);
      if (rebaixamentoIntencional) payload.rebaixamento_intencional = true;
      return pb.collection(COL_PROGRESSO).update(existente.id, payload, { $autoCancel: false });
    }
    try {
      return await pb.collection(COL_PROGRESSO).create(dados, { $autoCancel: false });
    } catch (e) {
      // ACAD-QA-020: o índice único (usuario_id, conteudo_id) recusou o create
      // porque OUTRA escrita chegou primeiro. A versão anterior gravava por cima
      // o payload de quem PERDEU a corrida — calculado a partir de um registro
      // que já estava obsoleto. Cenário real: o efeito de abertura da aula e o
      // clique em "Marcar como concluída" disparam quase juntos; se o `concluir`
      // vence, o `abrir` reescrevia a linha de volta para "em andamento" e a
      // CONCLUSÃO SUMIA do banco, silenciosamente, com a UI otimista ainda
      // mostrando "Concluída". Vale igualmente entre duas abas.
      //
      // Agora a recuperação relê o vencedor e MESCLA sem rebaixar — mesma regra
      // do progressEngine, aplicada na fronteira de persistência.
      if (e?.status === 400) {
        const vencedor = await this.buscar(estado.conteudo_id, usuarioId);
        if (vencedor) {
          return pb.collection(COL_PROGRESSO).update(vencedor.id, aplicar(vencedor), { $autoCancel: false });
        }
      }
      throw e;
    }
  },

  /** Progresso de uma equipe inteira (área administrativa). Só admin passa nas regras. */
  async listarDaEquipe({ trilhaId = null, limite = LIMITE } = {}) {
    const filtro = trilhaId ? pb.filter('trilha_id = {:tid}', { tid: trilhaId }) : '';
    return listaLimitada(COL_PROGRESSO, limite, {
      ...(filtro ? { filter: filtro } : {}),
      expand: 'usuario_id', sort: '-updated', $autoCancel: false,
    });
  },
};

// ── Tentativas de avaliação ─────────────────────────────────────────────────

export const tentativas = {
  async listar(usuarioId = usuarioAtualId()) {
    if (!usuarioId) return [];
    return listaLimitada(COL_TENTATIVAS, LIMITE, {
      filter: doUsuario(usuarioId), sort: '-realizada_em', $autoCancel: false,
    });
  },

  async listarDaAvaliacao(avaliacaoId, usuarioId = usuarioAtualId()) {
    if (!usuarioId || !avaliacaoId) return [];
    return listaLimitada(COL_TENTATIVAS, 50, {
      filter: pb.filter('usuario_id = {:uid} && avaliacao_id = {:aid}', { uid: usuarioId, aid: avaliacaoId }),
      sort: 'tentativa', $autoCancel: false,
    });
  },

  /**
   * Registra uma tentativa. APPEND-ONLY: nunca existe update aqui.
   *
   * A coleção recusa update/delete para não-admin (migration 228). Se um dia
   * alguém precisar "refazer" uma tentativa, o caminho correto é uma nova
   * tentativa — o histórico de quem errou o quê é evidência de certificação.
   */
  async registrar(tentativa, usuarioId = usuarioAtualId()) {
    if (!usuarioId) throw new Error('[academia] tentativa sem usuário autenticado.');
    return pb.collection(COL_TENTATIVAS).create({
      ...tentativa,
      usuario_id: usuarioId,
      realizada_em: tentativa.realizada_em || new Date().toISOString(),
    }, { $autoCancel: false });
  },
};

// ── Certificados ────────────────────────────────────────────────────────────

export const certificados = {
  async listar(usuarioId = usuarioAtualId()) {
    if (!usuarioId) return [];
    return listaLimitada(COL_CERTIFICADOS, 100, {
      filter: doUsuario(usuarioId), sort: '-emitido_em', $autoCancel: false,
    });
  },

  /**
   * Busca por código — verificação de um certificado APRESENTADO.
   *
   * ACAD-QA-022: o comentário anterior dizia "consulta pública". Medido: anônimo
   * e qualquer outro colaborador recebem `totalItems: 0`; só o próprio dono (ou
   * admin) encontra o registro, porque a `listRule` é dono-ou-admin. Ou seja, a
   * única pessoa que consegue "verificar" o certificado é justamente quem o
   * apresenta — o oposto de verificação.
   *
   * A promessa foi corrigida em vez de a regra ser relaxada: abrir a `listRule`
   * exporia `nota_final` e `evidencias` de toda a equipe. Verificação por
   * terceiro externo exigiria uma rota pública dedicada em `pb_hooks`, devolvendo
   * só código, trilha, nome, status e validade — registrado como pendência
   * (ACAD-PEND-003), não implementado.
   */
  async buscarPorCodigo(codigo) {
    if (!codigo) return null;
    return primeiro(COL_CERTIFICADOS, {
      filter: pb.filter('codigo = {:c}', { c: codigo }), $autoCancel: false,
    });
  },

  /** Emite. O certificado já vem MONTADO e validado pelo certificationEngine. */
  async emitir(certificado, usuarioId = usuarioAtualId()) {
    if (!usuarioId) throw new Error('[academia] certificado sem usuário autenticado.');
    return pb.collection(COL_CERTIFICADOS).create({ ...certificado, usuario_id: usuarioId }, { $autoCancel: false });
  },

  async listarTodos(limite = LIMITE) {
    return listaLimitada(COL_CERTIFICADOS, limite, {
      expand: 'usuario_id', sort: '-emitido_em', $autoCancel: false,
    });
  },
};

// ── Assets (vídeo / material) ───────────────────────────────────────────────

export const assets = {
  /** Todos os assets publicados — a Academia resolve `videoCodigo` por aqui. */
  async listarPublicados() {
    return listaLimitada(COL_ASSETS, LIMITE, {
      filter: 'status = "publicado"', sort: 'codigo', $autoCancel: false,
    });
  },

  async listarTodos() {
    return listaLimitada(COL_ASSETS, LIMITE, { sort: 'codigo', $autoCancel: false });
  },

  async buscarPorCodigo(codigo) {
    if (!codigo) return null;
    return primeiro(COL_ASSETS, {
      filter: pb.filter('codigo = {:c} && status = "publicado"', { c: codigo }),
      sort: '-versao', $autoCancel: false,
    });
  },

  /**
   * URL de reprodução de um asset.
   *
   * Dois caminhos, ambos sem binário no banco: arquivo no storage do
   * PocketBase (`pb.files.getURL`) ou `url_externa` para vídeo hospedado fora.
   * Se nenhum dos dois existe, o asset está em `ready_for_recording` — a UI
   * mostra "roteiro pronto, gravação pendente" em vez de um player quebrado.
   */
  urlDoAsset(asset) {
    if (!asset) return null;
    if (asset.arquivo) return pb.files.getURL(asset, asset.arquivo);
    return asset.url_externa || null;
  },

  /**
   * URL de reprodução COM token de arquivo — obrigatória desde a migration 230.
   *
   * ACAD-SEC-004: `academia_assets.arquivo` era `protected: false`. O REGISTRO
   * exigia autenticação, mas o BINÁRIO não: `GET /api/files/academia_assets/
   * <id>/<arquivo>.mp4` devolvia 200 para anônimo. Qualquer autenticado lia id e
   * nome do arquivo e montava uma URL permanente e pública para conteúdo que
   * mostra telas reais e procedimentos internos da operação.
   *
   * Com `protected: true`, o PocketBase passa a exigir um token de curta duração.
   * `urlDoAsset` continua existindo para o caso `url_externa` (vídeo hospedado
   * fora, que não passa pelo storage) e para thumbnail, que segue pública por
   * ser capa e não conteúdo.
   */
  async urlProtegidaDoAsset(asset) {
    if (!asset) return null;
    if (!asset.arquivo) return asset.url_externa || null;
    try {
      const token = await pb.files.getToken();
      return pb.files.getURL(asset, asset.arquivo, { token });
    } catch {
      // Sem token não há reprodução — melhor devolver null e a UI dizer que não
      // conseguiu carregar do que servir uma URL que responderá 404.
      return null;
    }
  },

  /**
   * URL do WebVTT do vídeo, com token — a legenda é `protected` pelo mesmo
   * motivo que o binário (migration 259): ela é a TRANSCRIÇÃO do conteúdo, e
   * deixá-la pública contornaria por um arquivo de texto a proteção posta no
   * vídeo pela migration 230.
   *
   * Devolve `null` quando o asset não tem legenda — e é isso que faz o
   * `PlayerVideo` simplesmente não renderizar `<track>`, em vez de apontar
   * para um `.vtt` inexistente e provocar erro de rede silencioso.
   */
  async urlProtegidaDaLegenda(asset) {
    if (!asset?.legenda) return null;
    return (await assets.urlsProtegidas(asset)).legenda;
  },

  /**
   * Vídeo e legenda a partir de UM ÚNICO token.
   *
   * Não é otimização: é correção. `pb.files.getToken()` usa sempre a mesma
   * chave de requisição interna, e o SDK do PocketBase cancela a chamada
   * anterior quando outra igual entra em voo. Pedir o token duas vezes em
   * paralelo — uma para o vídeo, outra para a legenda — matava a primeira com
   * `AbortError: signal is aborted without reason`, e o player anunciava
   * "não foi possível carregar o vídeo" com os dois arquivos intactos no
   * servidor, respondendo 200 a quem pedisse com token.
   *
   * O defeito só apareceu ao abrir a aula no navegador: em Node, sem
   * concorrência, as duas chamadas passavam. É a razão de a cadeia de legendas
   * precisar ser testada no produto, e não apenas montada.
   */
  async urlsProtegidas(asset) {
    if (!asset) return { video: null, legenda: null };
    const temArquivo = Boolean(asset.arquivo);
    if (!temArquivo && !asset.legenda) {
      return { video: asset.url_externa || null, legenda: null };
    }
    try {
      const token = await pb.files.getToken();
      return {
        video: temArquivo ? pb.files.getURL(asset, asset.arquivo, { token }) : (asset.url_externa || null),
        legenda: asset.legenda ? pb.files.getURL(asset, asset.legenda, { token }) : null,
      };
    } catch {
      return { video: null, legenda: null };
    }
  },

  urlDaThumbnail(asset) {
    if (!asset?.thumbnail) return null;
    return pb.files.getURL(asset, asset.thumbnail, { thumb: '320x180' });
  },

  async criar(dados) { return pb.collection(COL_ASSETS).create(dados, { $autoCancel: false }); },
  async atualizar(id, dados) { return pb.collection(COL_ASSETS).update(id, dados, { $autoCancel: false }); },
};

// ── Status editorial de conteúdo ────────────────────────────────────────────

export const conteudoStatus = {
  /** Overrides ativos → mapa `{ conteudoId: status }` para o catálogo aplicar. */
  async mapa() {
    const registros = await listaLimitada(COL_STATUS, LIMITE, { $autoCancel: false });
    return Object.fromEntries(registros.map((r) => [r.conteudo_id, r.status]));
  },

  async listar() {
    return listaLimitada(COL_STATUS, LIMITE, { sort: 'conteudo_id', $autoCancel: false });
  },

  async listarPendentesDeRevisao() {
    return listaLimitada(COL_STATUS, LIMITE, {
      filter: 'revisao_necessaria = true', sort: '-updated', $autoCancel: false,
    });
  },

  async buscar(conteudoId) {
    if (!conteudoId) return null;
    return primeiro(COL_STATUS, {
      filter: pb.filter('conteudo_id = {:cid}', { cid: conteudoId }), $autoCancel: false,
    });
  },

  /** Upsert do status editorial de um conteúdo do catálogo. */
  async definir(conteudoId, dados) {
    const existente = await this.buscar(conteudoId);
    const payload = {
      conteudo_id: conteudoId,
      atualizado_por: usuarioAtualNome(),
      ...dados,
    };
    if (existente) return pb.collection(COL_STATUS).update(existente.id, payload, { $autoCancel: false });
    try {
      return await pb.collection(COL_STATUS).create(payload, { $autoCancel: false });
    } catch (e) {
      // ACAD-QA-023: `conteudo_id` é UNIQUE. Dois administradores marcando o
      // mesmo conteúdo em paralelo faziam o segundo receber um 400 que subia
      // até a tela como "verifique se a sessão continua com perfil admin" —
      // culpando o que não era a causa. Os outros dois upserts do serviço já
      // tratavam esse caso; este era o único que não tratava.
      if (e?.status === 400) {
        const vencedor = await this.buscar(conteudoId);
        if (vencedor) return pb.collection(COL_STATUS).update(vencedor.id, payload, { $autoCancel: false });
      }
      throw e;
    }
  },

  /**
   * Marca conteúdo para revisão porque uma funcionalidade mudou.
   *
   * É o mecanismo de "conteúdo desatualizado" do mandato §24: quem corrige um
   * defeito do produto marca a Feature ID afetada, e todo conteúdo ligado a ela
   * aparece na fila de revisão da Academia — em vez de envelhecer em silêncio.
   */
  async marcarParaRevisao(conteudoId, { motivo, featuresAfetadas = [], tipoConteudo = 'aula' }) {
    return this.definir(conteudoId, {
      tipo_conteudo: tipoConteudo,
      status: 'outdated',
      revisao_necessaria: true,
      motivo_revisao: motivo,
      features_afetadas: featuresAfetadas,
      revisado_em: null,
    });
  },

  /**
   * ACAD-QA-007: `versaoConteudo` era opcional e a tela não a informava, então
   * `versao_conteudo` ficava permanentemente vazio — justo o campo que diz em
   * que versão do conteúdo a revisão foi dada. O default agora é a versão
   * corrente do catálogo, passada pelo chamador; sem ela, o registro guardaria
   * uma revisão sem referência, que é o mesmo que não guardar.
   */
  async concluirRevisao(conteudoId, { versaoConteudo = null } = {}) {
    return this.definir(conteudoId, {
      status: 'published',
      revisao_necessaria: false,
      motivo_revisao: '',
      revisado_em: new Date().toISOString(),
      ...(versaoConteudo ? { versao_conteudo: versaoConteudo } : {}),
    });
  },
};

/** Contagens para o painel administrativo. */
export const estatisticas = {
  async resumo() {
    const [totalMatriculas, totalCertificados, revisoesPendentes] = await Promise.all([
      contar(COL_MATRICULAS, { $autoCancel: false }),
      // ACAD-QA-003: o vocabulário do status é vigente|revogado|expirado
      // (certificationEngine.STATUS_CERTIFICADO e a própria collection). Um
      // filtro por "valido" contava sempre zero — corrigido antes do deploy.
      // ACAD-QA-021: contar só por `status` conta como vigente um certificado já
      // vencido pela data — nada no sistema grava `expirado` quando os 12 meses
      // passam (não há job nem hook para isso). O aluno via "Expirado" na tela
      // dele e o administrador via "equipe 100% certificada" no painel: duas
      // leituras opostas do mesmo registro. A régua passa a ser a mesma das duas
      // telas — status vigente E dentro da validade.
      contar(COL_CERTIFICADOS, {
        filter: pb.filter('status = "vigente" && valido_ate >= {:agora}', { agora: new Date().toISOString() }),
        $autoCancel: false,
      }),
      contar(COL_STATUS, { filter: 'revisao_necessaria = true', $autoCancel: false }),
    ]);
    return { totalMatriculas, totalCertificados, revisoesPendentes };
  },
};

export default {
  matriculas, progresso, tentativas, certificados, assets, conteudoStatus, estatisticas,
  usuarioAtualId, usuarioAtualNome, usuarioAtualPerfil,
};

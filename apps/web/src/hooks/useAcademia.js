/**
 * useAcademia.js — estado da Academia no cliente.
 * ============================================================================
 * ACADEMIA-001.
 *
 * Camada fina entre a UI e as duas fontes:
 *   • catálogo (código, síncrono, `@/lib/academy`)
 *   • dado do aluno (PocketBase, assíncrono, `@/services/academiaService`)
 *
 * Toda a regra fica nos motores puros; aqui há apenas orquestração, cache de
 * sessão e tratamento de erro. Isso mantém a lógica testável sem React e sem
 * backend — e é o que permite que a suíte de testes da Academia rode em
 * `environment: 'node'`, como o resto do projeto.
 *
 * CARREGAMENTO EM UMA VIAGEM
 * --------------------------
 * `useAcademia()` busca progresso + tentativas + certificados + matrículas +
 * overrides de status em paralelo, uma vez, e deriva tudo o mais em memória.
 * Um aluno tem no máximo ~102 registros de progresso — carregar tudo é mais
 * barato (e muito mais simples) do que paginar por curso, e elimina o
 * "pisca-pisca" de progresso ao navegar entre aulas.
 */

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  trilhasParaPerfil, cursoCompleto, aulaCompleta,
  TRILHAS_POR_ID, CURSOS_POR_ID, AULAS_POR_ID,
  AVALIACOES_POR_ID, EXERCICIOS_POR_ID,
  indexarProgresso, progressoDoCurso, progressoDaTrilha, proximoEstadoDaAula, resumoDoAluno,
  corrigirAvaliacao, podeTentar, tentativasDaAvaliacao, montarTentativa, melhorTentativa,
  avaliarElegibilidade, montarCertificado, estaExpirado, STATUS_CERTIFICADO,
} from '@/lib/academy';
import * as academiaSvc from '@/services/academiaService';

/** Versão do catálogo gravada junto com progresso/certificado (rastreabilidade). */
export const VERSAO_CATALOGO = '1.0.0';

const agora = () => new Date().toISOString();

/**
 * ACAD-QA-012 (2026-08-28) — um certificado só vale se NÃO foi revogado E
 * ainda não venceu.
 *
 * `certificadoVigente` só olhava `estaExpirado`, enquanto a tela de
 * certificados trata `status: 'revogado'` com precedência (decisão 3 do
 * cabeçalho dela). Um certificado revogado continuava contando no KPI de
 * `/academia` e ostentando o badge verde no `CardTrilha`, enquanto a tela de
 * certificados o mostrava como "Revogado" — as duas telas discordando sobre o
 * mesmo registro.
 */
const certificadoValido = (certificado, agoraISO) => Boolean(certificado)
  && certificado.status !== STATUS_CERTIFICADO.REVOGADO
  && !estaExpirado(certificado, agoraISO);

/**
 * O mais recente por `emitido_em` (ISO ordena lexicograficamente).
 *
 * ACAD-QA-012: `find` devolvia o PRIMEIRO da trilha. Com um revogado antes do
 * bom na lista, o certificado realmente válido era rotulado "Expirado" na tela
 * de certificados, porque `situacaoDo` compara identidade com o que este
 * seletor devolve.
 */
const maisRecente = (lista) => lista.reduce(
  (melhor, c) => (!melhor || String(c.emitido_em || '') > String(melhor.emitido_em || '') ? c : melhor),
  null,
);

/**
 * ACAD-QA-010 (2026-08-28) — número da próxima tentativa.
 *
 * `anteriores.length + 1` colide sempre que houver buraco na sequência (ex.:
 * tentativa 1 e 3 gravadas, 2 apagada por admin) — e o índice único
 * (usuario_id, avaliacao_id, tentativa) recusa a duplicata com 400. Derivar do
 * MAIOR número já gravado (com o tamanho da lista como piso, para dado velho
 * sem `tentativa`) não colide em nenhum dos dois casos.
 */
const proximoNumeroDeTentativa = (anteriores = []) => anteriores.reduce(
  (maior, t) => Math.max(maior, Number(t?.tentativa) || 0),
  anteriores.length,
) + 1;

/** Mensagem de recusa persistente na gravação de tentativa (ACAD-QA-010). */
const ERRO_TENTATIVA_RECUSADA = 'O servidor recusou o número desta tentativa duas vezes seguidas — '
  + 'provavelmente esta avaliação está aberta em outra aba. Recarregue a página e envie de novo; '
  + 'suas respostas continuam nesta tela.';

/**
 * Estado global da Academia para o usuário autenticado.
 *
 * @returns dados do aluno + ações que gravam progresso, avaliações e certificados.
 */
export const useAcademia = () => {
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [progressoBruto, setProgressoBruto] = useState([]);
  const [tentativas, setTentativas] = useState([]);
  const [certificados, setCertificados] = useState([]);
  const [matriculas, setMatriculas] = useState([]);
  const [statusOverrides, setStatusOverrides] = useState({});
  /** Exercícios com gravação em voo — ACAD-QA-017 (ver `marcarExercicio`). */
  const [exerciciosSalvando, setExerciciosSalvando] = useState([]);
  const exerciciosEmVoo = useRef(new Set());
  /** Matrículas já encerradas nesta sessão — ACAD-QA-019 (ver efeito abaixo). */
  const matriculasEncerradas = useRef(new Set());
  const montado = useRef(true);

  const usuarioId = academiaSvc.usuarioAtualId();
  const perfil = academiaSvc.usuarioAtualPerfil();

  const carregar = useCallback(async () => {
    if (!usuarioId) { setCarregando(false); return; }
    setCarregando(true); setErro(null);
    try {
      // Promise.allSettled e não all: uma coleção indisponível (ex.: overrides
      // de status ainda vazios) não pode derrubar a Academia inteira.
      const [prog, tent, certs, mats, over] = await Promise.allSettled([
        academiaSvc.progresso.listar(usuarioId),
        academiaSvc.tentativas.listar(usuarioId),
        academiaSvc.certificados.listar(usuarioId),
        academiaSvc.matriculas.listar(usuarioId),
        academiaSvc.conteudoStatus.mapa(),
      ]);
      if (!montado.current) return;
      setProgressoBruto(prog.status === 'fulfilled' ? prog.value : []);
      setTentativas(tent.status === 'fulfilled' ? tent.value : []);
      setCertificados(certs.status === 'fulfilled' ? certs.value : []);
      setMatriculas(mats.status === 'fulfilled' ? mats.value : []);
      setStatusOverrides(over.status === 'fulfilled' ? over.value : {});
      const falhaCritica = prog.status === 'rejected' ? prog.reason : null;
      if (falhaCritica) setErro(falhaCritica);
    } catch (e) {
      if (montado.current) setErro(e);
    } finally {
      if (montado.current) setCarregando(false);
    }
  }, [usuarioId]);

  useEffect(() => {
    montado.current = true;
    carregar();
    return () => { montado.current = false; };
  }, [carregar]);

  const mapaProgresso = useMemo(() => indexarProgresso(progressoBruto), [progressoBruto]);

  /** Trilhas do perfil, com cursos resolvidos e filtrados por visibilidade. */
  const trilhas = useMemo(
    () => (perfil ? trilhasParaPerfil(perfil, statusOverrides) : []),
    [perfil, statusOverrides],
  );

  const resumo = useMemo(
    () => resumoDoAluno(
      trilhas.map((t) => ({ trilha: t, cursos: t.cursosResolvidos })),
      mapaProgresso,
    ),
    [trilhas, mapaProgresso],
  );

  /**
   * ACAD-QA-013 (2026-08-28) — status EFETIVO de um conteúdo do catálogo.
   *
   * `trilhasParaPerfil` usava `statusOverrides` só para FILTRAR: os nós
   * devolvidos mantinham o `status` do catálogo, então um curso marcado como
   * `outdated` pelo admin chegava aos cartões como `published` e o badge
   * "Revisão pendente" nunca aparecia — o aviso só surgia depois que o aluno
   * já tinha entrado no conteúdo. Pior: `useCurso`/`useAula` leem o catálogo
   * cru, e um curso ARQUIVADO continuava acessível por URL direta.
   *
   * Este helper é a régua única do override para as telas: o que o admin
   * definiu vence; sem override, vale o status do catálogo. Devolve `null`
   * para id desconhecido — quem decide visibilidade compara com
   * `STATUS_VISIVEL_AO_ALUNO`, e `null` não está lá.
   */
  const statusEfetivo = useCallback((conteudoId) => {
    if (!conteudoId) return null;
    const doCatalogo = CURSOS_POR_ID[conteudoId]?.status
      ?? AULAS_POR_ID[conteudoId]?.status
      ?? TRILHAS_POR_ID[conteudoId]?.status
      ?? null;
    return statusOverrides?.[conteudoId] ?? doCatalogo;
  }, [statusOverrides]);

  /**
   * ACAD-QA-019 (2026-08-28) — a matrícula que nunca saía de `em_andamento`.
   *
   * `academiaService.matriculas.concluir()` existia e não tinha chamador
   * nenhum: aluno com trilha 100% cursada e certificado emitido continuava
   * `em_andamento` para sempre, e o painel administrativo não tinha como
   * distinguir quem terminou de quem parou no meio.
   *
   * Encerrar é consequência de um fato já calculado (`progressoDaTrilha().concluida`),
   * então mora aqui e não numa tela — qualquer página que conclua a última aula
   * fecha a matrícula. O ref guarda o que já foi encerrado nesta sessão para
   * que o efeito não repita a escrita a cada re-render; falha de rede libera o
   * id de volta, para tentar na próxima carga.
   */
  useEffect(() => {
    if (carregando || !usuarioId) return;
    matriculas.forEach((matricula) => {
      if (matricula?.status !== 'em_andamento') return;
      if (!matricula.id || matriculasEncerradas.current.has(matricula.id)) return;
      const t = trilhas.find((x) => x.id === matricula.trilha_id);
      if (!t) return;
      if (!progressoDaTrilha(t, t.cursosResolvidos, mapaProgresso)?.concluida) return;

      matriculasEncerradas.current.add(matricula.id);
      (async () => {
        try {
          const atualizada = await academiaSvc.matriculas.concluir(matricula.id);
          if (montado.current && atualizada) {
            setMatriculas((antes) => antes.map((m) => (m.id === matricula.id ? atualizada : m)));
          }
        } catch {
          // Encerrar matrícula é escrituração, não ação do aluno: não vira erro
          // de tela. Solta o id para a próxima carga tentar de novo.
          matriculasEncerradas.current.delete(matricula.id);
        }
      })();
    });
  }, [carregando, usuarioId, matriculas, trilhas, mapaProgresso]);

  // ── Ações ────────────────────────────────────────────────────────────────

  /** Aplica um evento de aula e persiste. Otimista: a UI não espera a rede. */
  const registrarEventoDeAula = useCallback(async (aulaId, evento, dados = {}) => {
    const aula = aulaCompleta(aulaId);
    if (!aula || !usuarioId) return null;
    // ACAD-QA-009: com o progresso ainda carregando, `mapaProgresso` está vazio
    // e um 'abrir' rebaixaria uma aula já concluída. 'concluir' e 'video' são
    // ações deliberadas do aluno e passam — só a abertura automática espera.
    if (carregando && evento === 'abrir') return null;
    // `indexarProgresso` devolve um Map — indexar com colchetes daria sempre
    // undefined e faria uma aula concluída regredir a "em andamento" ao ser
    // reaberta. Achado ACAD-QA-001, corrigido antes do primeiro deploy.
    const registroAtual = mapaProgresso.get(aulaId) || null;
    const proximo = proximoEstadoDaAula(registroAtual, evento, dados, agora());

    const estado = {
      conteudo_id: aulaId,
      tipo: 'aula',
      curso_id: aula.cursoId,
      trilha_id: aula.curso ? (trilhas.find((t) => t.cursos.includes(aula.cursoId))?.id ?? null) : null,
      versao_conteudo: VERSAO_CATALOGO,
      ...proximo,
    };

    setProgressoBruto((antes) => {
      const semEste = antes.filter((r) => r.conteudo_id !== aulaId);
      return [...semEste, { ...(registroAtual || {}), ...estado }];
    });

    try {
      // ACAD-NEW-001 (complemento barato): quando o registro JÁ EXISTE, a
      // ABERTURA da aula não tem nada a dizer sobre status, percentual ou data
      // de conclusão — ela só marca "passei por aqui". Enviar esses campos era
      // o que dava munição à corrida "abrir × concluir", de longe o caminho
      // dominante em produção: um payload que os omite não consegue rebaixar
      // nada, mesmo chegando atrasado. A garantia continua sendo do servidor
      // (`academia-progresso-monotonico.pb.js`); isto apenas remove a causa
      // mais comum antes de ela chegar lá.
      const identificacao = {
        conteudo_id: estado.conteudo_id,
        tipo: estado.tipo,
        curso_id: estado.curso_id,
        trilha_id: estado.trilha_id,
        versao_conteudo: estado.versao_conteudo,
        ultima_visita_em: estado.ultima_visita_em,
      };

      let aEnviar = estado;
      if (registroAtual) {
        if (evento === 'abrir') {
          // Abrir só afirma "passei por aqui".
          aEnviar = identificacao;
        } else if (evento === 'video' && estado.status !== 'concluido') {
          // Vídeo abaixo do limiar afirma quanto foi assistido, e mais nada.
          // Sem esta poda, um relatório de vídeo calculado sobre um registro
          // obsoleto (a aula foi concluída em outra aba) chegava carregando
          // `status: 'em_andamento'` e podia rebaixar a conclusão. Hoje o
          // caminho está dormente — não há vídeo gravado —, e é exatamente por
          // isso que ele precisa ser fechado ANTES da fase de gravação: um
          // defeito latente acorda junto com o primeiro vídeo publicado.
          aEnviar = {
            ...identificacao,
            percentual: estado.percentual,
            ...(estado.segundos_video !== undefined ? { segundos_video: estado.segundos_video } : {}),
          };
        }
      }
      const salvo = await academiaSvc.progresso.salvar(aEnviar, usuarioId);
      if (montado.current && salvo) {
        setProgressoBruto((antes) => antes.map((r) => (r.conteudo_id === aulaId ? salvo : r)));
      }
      return salvo;
    } catch (e) {
      // Reverte o otimismo — melhor a barra voltar do que mentir progresso.
      if (montado.current) {
        setProgressoBruto((antes) => antes.filter((r) => r.conteudo_id !== aulaId)
          .concat(registroAtual ? [registroAtual] : []));
        setErro(e);
      }
      return null;
    }
  }, [mapaProgresso, usuarioId, trilhas, carregando]);

  const abrirAula = useCallback((aulaId) => registrarEventoDeAula(aulaId, 'abrir'), [registrarEventoDeAula]);
  const concluirAula = useCallback((aulaId) => registrarEventoDeAula(aulaId, 'concluir'), [registrarEventoDeAula]);
  const registrarVideo = useCallback(
    (aulaId, percentual, segundos) => registrarEventoDeAula(aulaId, 'video', { percentual, segundos }),
    [registrarEventoDeAula],
  );

  /**
   * Autodeclaração de exercício prático (ACAD-QA-004).
   *
   * O exercício é presencial, em homologação, e o produto não tem papel de
   * "instrutor que valida". Sem este registro o certificado seria inalcançável
   * — 27 dos 32 cursos declaram exercício obrigatório. O que se grava é uma
   * AUTODECLARAÇÃO nominal e datada, e é assim que ela aparece na evidência do
   * certificado; a validação por avaliador continua sendo a Certificação
   * Operacional, que este certificado não substitui.
   */
  const marcarExercicio = useCallback(async (exercicioId, concluido = true) => {
    if (!exercicioId || !usuarioId) return null;
    /**
     * ACAD-QA-017 (2026-08-28) — marcar/desmarcar rápido disparava duas
     * gravações concorrentes do MESMO exercício, e o valor final passava a ser
     * o da resposta que chegasse por último, não o do último clique: o aluno
     * desmarcava, a tela ficava desmarcada, e no reload o exercício estava
     * declarado (ou o contrário — e aí o certificado sumia sem explicação).
     *
     * ESCOLHA: uma trava por exercício AQUI, com o estado em voo exposto para
     * a UI desabilitar o checkbox (`exercicioSalvando`), em vez de só
     * desabilitar no componente ou só serializar as escritas.
     *   • só desabilitar no `PainelExercicio` deixaria o hook racy para
     *     qualquer outro chamador (são duas telas hoje) e dependeria de cada
     *     uma lembrar de passar a prop;
     *   • só serializar (encadear as promessas) manteria o checkbox clicável e
     *     enfileiraria escritas que o aluno não vê acontecer — a tela
     *     continuaria "piscando" entre estados.
     * A trava é a regra; o checkbox desabilitado é a expressão visível dela.
     * O ref é a guarda síncrona (dois cliques no mesmo tick veriam o mesmo
     * `useState` antigo); o estado só existe para re-renderizar.
     */
    if (exerciciosEmVoo.current.has(exercicioId)) return null;
    exerciciosEmVoo.current.add(exercicioId);
    setExerciciosSalvando((antes) => (antes.includes(exercicioId) ? antes : [...antes, exercicioId]));
    const agoraISO = agora();
    const estado = {
      conteudo_id: exercicioId,
      tipo: 'exercicio',
      versao_conteudo: VERSAO_CATALOGO,
      status: concluido ? 'concluido' : 'em_andamento',
      percentual: concluido ? 100 : 0,
      ultima_visita_em: agoraISO,
      concluido_em: concluido ? agoraISO : null,
    };
    const anterior = mapaProgresso.get(exercicioId) || null;
    setProgressoBruto((antes) => [
      ...antes.filter((r) => r.conteudo_id !== exercicioId),
      { ...(anterior || {}), ...estado },
    ]);
    try {
      const salvo = await academiaSvc.progresso.salvar(estado, usuarioId,
        // ACAD-QA-024: desmarcar é pedido explícito do aluno, não escrita
        // obsoleta de uma corrida — a guarda de não-rebaixamento da DAL
        // precisa deixar passar, senão o checkbox volta sozinho e a
        // autodeclaração feita por engano fica irreversível.
        { rebaixamentoIntencional: !concluido });
      if (montado.current && salvo) {
        setProgressoBruto((antes) => antes.map((r) => (r.conteudo_id === exercicioId ? salvo : r)));
      }
      return salvo;
    } catch (e) {
      if (montado.current) {
        setProgressoBruto((antes) => antes.filter((r) => r.conteudo_id !== exercicioId)
          .concat(anterior ? [anterior] : []));
        setErro(e);
      }
      return null;
    } finally {
      exerciciosEmVoo.current.delete(exercicioId);
      if (montado.current) {
        setExerciciosSalvando((antes) => antes.filter((id) => id !== exercicioId));
      }
    }
  }, [mapaProgresso, usuarioId]);

  const exercicioConcluido = useCallback(
    (exercicioId) => mapaProgresso.get(exercicioId)?.status === 'concluido',
    [mapaProgresso],
  );

  /** Gravação de autodeclaração em voo — a UI desabilita o checkbox (ACAD-QA-017). */
  const exercicioSalvando = useCallback(
    (exercicioId) => exerciciosSalvando.includes(exercicioId),
    [exerciciosSalvando],
  );

  const matricular = useCallback(async (trilhaId) => {
    const m = await academiaSvc.matriculas.garantir(trilhaId, { origem: 'auto_perfil', versaoCatalogo: VERSAO_CATALOGO }, usuarioId);
    if (m && montado.current) {
      setMatriculas((antes) => (antes.some((x) => x.id === m.id) ? antes : [...antes, m]));
    }
    return m;
  }, [usuarioId]);

  /**
   * Corrige e registra uma tentativa de avaliação.
   *
   * A correção roda no cliente, a partir do catálogo em código — decisão
   * registrada em ADR-ACAD-001. A integridade não vem de esconder o gabarito
   * (impossível num catálogo em código), e sim de a coleção de tentativas ser
   * append-only: quem "gabaritar" burlando o cliente deixa rastro de todas as
   * tentativas, e a Certificação Operacional é prática, com avaliador humano.
   */
  const submeterAvaliacao = useCallback(async (avaliacaoId, respostas) => {
    const avaliacao = AVALIACOES_POR_ID[avaliacaoId];
    if (!avaliacao) throw new Error(`[academia] avaliação inexistente "${avaliacaoId}".`);

    /**
     * ACAD-QA-010 (2026-08-28) — O NÚMERO DA TENTATIVA NÃO PODE SAIR DE ESTADO
     * LOCAL. `tentativas` é carregado uma vez, na montagem. Com a avaliação
     * aberta em duas abas, a aba A envia (tentativa 1) e a aba B — montada
     * antes — também calcula 1: o índice único
     * (usuario_id, avaliacao_id, tentativa) recusa com 400 e o `Quiz` mostrava
     * "Failed to create record.". Pior, tentar de novo NÃO resolvia: o estado
     * continuava obsoleto e recalculava 1 para sempre. O aluno respondia 10
     * questões e perdia tudo até dar reload.
     *
     * Então a numeração vem de uma RELEITURA no servidor, `podeTentar` é
     * reavaliado com a lista fresca, e o 400 do índice único ainda ganha UMA
     * retentativa com o número recalculado — a corrida pode acontecer entre a
     * releitura e a gravação.
     */
    const lerDoServidor = async () => {
      try {
        const lista = await academiaSvc.tentativas.listarDaAvaliacao(avaliacaoId, usuarioId);
        if (!Array.isArray(lista)) return null;
        // O servidor é a verdade sobre ESTA avaliação; o resto do estado fica.
        if (montado.current) {
          setTentativas((antes) => [...lista, ...antes.filter((t) => t.avaliacao_id !== avaliacaoId)]);
        }
        return tentativasDaAvaliacao(lista, avaliacaoId);
      } catch {
        // Releitura indisponível não pode impedir o envio: cai no estado local
        // e o tratamento do 400 abaixo continua sendo a rede de proteção.
        return null;
      }
    };

    const anteriores = (await lerDoServidor()) ?? tentativasDaAvaliacao(tentativas, avaliacaoId);
    // `podeTentar` devolve { permitido, motivo, usadas, restantes, jaAprovado }.
    // Aprovado NÃO bloqueia: o motor permite refazer para estudar (a melhor nota
    // é que vale). Só o limite de tentativas bloqueia de fato.
    const permissao = podeTentar(avaliacao, anteriores);
    if (!permissao.permitido) {
      return { bloqueado: true, motivo: permissao.motivo, permissao };
    }

    const correcao = corrigirAvaliacao(avaliacao, respostas);
    const registrar = (lista) => academiaSvc.tentativas.registrar(montarTentativa({
      correcao,
      usuarioId,
      trilhaId: null,
      numeroTentativa: proximoNumeroDeTentativa(lista),
      respostas,
      versaoAvaliacao: VERSAO_CATALOGO,
      agoraISO: agora(),
    }), usuarioId);

    let salvo;
    try {
      salvo = await registrar(anteriores);
    } catch (e) {
      // Só o 400 é corrida de índice único; 401/403/500 são outra conversa e
      // sobem como sempre subiram.
      if (e?.status !== 400) throw e;
      const frescas = await lerDoServidor();
      if (!frescas) throw new Error(ERRO_TENTATIVA_RECUSADA);
      // A outra aba pode ter gasto a última tentativa: com a lista fresca isso
      // é bloqueio legítimo, não erro.
      const permissaoFresca = podeTentar(avaliacao, frescas);
      if (!permissaoFresca.permitido) {
        return { bloqueado: true, motivo: permissaoFresca.motivo, permissao: permissaoFresca };
      }
      try {
        salvo = await registrar(frescas);
      } catch (e2) {
        if (e2?.status !== 400) throw e2;
        throw new Error(ERRO_TENTATIVA_RECUSADA);
      }
    }
    if (montado.current && salvo) setTentativas((antes) => [salvo, ...antes]);
    return { bloqueado: false, correcao, tentativa: salvo, permissao };
  }, [tentativas, usuarioId]);

  /** Elegibilidade a certificado de uma trilha (sem emitir). */
  const elegibilidade = useCallback((trilhaId) => {
    const t = trilhas.find((x) => x.id === trilhaId);
    if (!t) return null;
    return avaliarElegibilidade({
      trilha: t,
      cursos: t.cursosResolvidos,
      avaliacoes: [...new Set(t.cursosResolvidos.map((c) => c.avaliacaoId).filter(Boolean))]
        .map((id) => AVALIACOES_POR_ID[id]).filter(Boolean),
      progressoMap: mapaProgresso,
      tentativas,
      exerciciosObrigatorios: t.cursosResolvidos.flatMap((c) => c.exerciciosObrigatorios),
    });
  }, [trilhas, mapaProgresso, tentativas]);

  /**
   * Certificado que ainda vale para uma trilha — o MAIS RECENTE válido, em
   * qualquer versão do catálogo. É o que alimenta o badge do `CardTrilha` e o
   * KPI "Certificados válidos" (ACAD-QA-012).
   */
  const certificadoVigente = useCallback((trilhaId) => {
    const ref = agora();
    return maisRecente((certificados || []).filter(
      (c) => c.trilha_id === trilhaId && certificadoValido(c, ref),
    ));
  }, [certificados]);

  /**
   * ACAD-QA-011 (2026-08-28) — A MESMA RÉGUA DOS DOIS LADOS.
   *
   * `AcademiaCertificadosPage` listava como elegível toda trilha SEM NENHUM
   * certificado (`!certificados.some(c => c.trilha_id === t.id)`), enquanto
   * este hook bloqueava a emissão por `trilha_id + versao_catalogo`. Passados
   * os 12 meses de validade, a trilha tinha certificado (expirado) e por isso
   * nunca voltava à seção de elegibilidade: a tela dizia "refaça a trilha na
   * versão atual" e o botão de emitir não aparecia MAIS — nem quando o
   * catálogo já estava numa versão nova, em que a emissão era perfeitamente
   * possível.
   *
   * Agora existe um seletor só, usado aqui e pela tela: bloqueia (e some da
   * elegibilidade) apenas quem tem certificado VÁLIDO na versão ATUAL do
   * catálogo. Expirado ou revogado devolve a trilha à elegibilidade — e se o
   * índice único (usuario_id, trilha_id, versao_catalogo) ainda recusar a
   * emissão, o 400 é traduzido em `jaExiste` logo abaixo, nunca em erro
   * genérico.
   */
  const certificadoVigenteDaVersaoAtual = useCallback((trilhaId) => {
    const ref = agora();
    return maisRecente((certificados || []).filter(
      (c) => c.trilha_id === trilhaId
        && c.versao_catalogo === VERSAO_CATALOGO
        && certificadoValido(c, ref),
    ));
  }, [certificados]);

  const emitirCertificado = useCallback(async (trilhaId) => {
    const t = trilhas.find((x) => x.id === trilhaId);
    const eleg = elegibilidade(trilhaId);
    if (!t || !eleg?.elegivel) return { emitido: false, elegibilidade: eleg };
    const jaTem = certificadoVigenteDaVersaoAtual(trilhaId);
    if (jaTem) return { emitido: false, jaExiste: jaTem };

    const cert = montarCertificado({
      trilha: t,
      usuario: { id: usuarioId, nome: academiaSvc.usuarioAtualNome(), role: perfil },
      elegibilidade: eleg,
      versaoCatalogo: VERSAO_CATALOGO,
      emitidoEmISO: agora(),
      tentativas,
      exerciciosAutodeclarados: t.cursosResolvidos
        .flatMap((c) => c.exerciciosObrigatorios)
        .filter((id, i, arr) => arr.indexOf(id) === i && mapaProgresso.get(id)?.status === 'concluido'),
    });
    try {
      const salvo = await academiaSvc.certificados.emitir(cert, usuarioId);
      if (montado.current && salvo) setCertificados((antes) => [salvo, ...antes]);
      return { emitido: true, certificado: salvo };
    } catch (e) {
      /**
       * ACAD-QA-015 (2026-08-28) — a mensagem enganosa das duas abas.
       *
       * Duas abas emitem; a segunda toma 400 do índice único
       * (usuario_id, trilha_id, versao_catalogo) e a tela dizia "Não foi
       * possível emitir. Tente novamente" — QUANDO O CERTIFICADO FOI EMITIDO.
       * O retorno `jaExiste` existia exatamente para este caso, mas só era
       * alcançável pelo estado local, que não conhecia a emissão da outra aba.
       *
       * Relemos os certificados do servidor: se o registro está lá, isto não é
       * falha nenhuma — é sucesso da outra aba, e a UI diz isso.
       */
      if (e?.status !== 400) throw e;
      const lista = await academiaSvc.certificados.listar(usuarioId).catch(() => null);
      if (Array.isArray(lista) && montado.current) setCertificados(lista);
      const existente = Array.isArray(lista)
        ? lista.find((c) => c.trilha_id === trilhaId && c.versao_catalogo === VERSAO_CATALOGO)
        : null;
      if (existente) return { emitido: false, jaExiste: existente };
      throw e;
    }
  }, [
    trilhas, elegibilidade, certificadoVigenteDaVersaoAtual,
    usuarioId, perfil, tentativas, mapaProgresso,
  ]);

  return {
    carregando, erro, recarregar: carregar,
    usuarioId, perfil,
    trilhas, resumo, mapaProgresso, matriculas, tentativas, certificados, statusOverrides,
    statusEfetivo,
    abrirAula, concluirAula, registrarVideo, matricular,
    marcarExercicio, exercicioConcluido, exercicioSalvando,
    submeterAvaliacao, elegibilidade, emitirCertificado,
    progressoDoCurso: (cursoId) => progressoDoCurso(CURSOS_POR_ID[cursoId], mapaProgresso),
    progressoDaTrilha: (trilhaId) => {
      const t = trilhas.find((x) => x.id === trilhaId);
      return t ? progressoDaTrilha(t, t.cursosResolvidos, mapaProgresso) : null;
    },
    melhorNota: (avaliacaoId) => melhorTentativa(tentativas, avaliacaoId),
    certificadoVigente,
    certificadoVigenteDaVersaoAtual,
  };
};

/** Curso resolvido do catálogo (síncrono — não precisa de rede). */
export const useCurso = (cursoId) => useMemo(() => cursoCompleto(cursoId), [cursoId]);

/** Aula resolvida com navegação, exercício e vídeo. */
export const useAula = (aulaId) => useMemo(() => aulaCompleta(aulaId), [aulaId]);

/** Exercício do catálogo por ID. */
export const useExercicio = (exercicioId) =>
  useMemo(() => (exercicioId ? EXERCICIOS_POR_ID[exercicioId] ?? null : null), [exercicioId]);

/**
 * Resolve o asset de um `videoCodigo` do catálogo.
 *
 * Devolve `{ asset, url, prontoParaGravacao, falhouAoCarregar, recarregar }`.
 * Quando o vídeo ainda não foi gravado, `prontoParaGravacao` é true e a UI
 * mostra o roteiro em vez de um player quebrado — o mandato §48 proíbe fingir
 * que um vídeo existe.
 *
 * ACAD-QA-018 (2026-08-28) — E TAMBÉM PROÍBE O CONTRÁRIO.
 * O `.catch(() => setAsset(null))` original tornava falha de REDE
 * indistinguível de "asset não existe": com a consulta caindo, o player
 * afirmava ao aluno "roteiro pronto, gravação pendente" — uma afirmação sobre
 * o acervo que ninguém tinha como saber, e falsa sempre que o vídeo existia.
 * O erro passa a ser guardado: "não consegui carregar" é um terceiro estado,
 * com `recarregar` para tentar de novo, e nunca vira "não foi gravado".
 */
/** Um asset só tem mídia se houver arquivo no storage ou URL externa. */
const temMidia = (asset) => Boolean(asset && (asset.arquivo || asset.url_externa));

export const useAssetDeVideo = (videoCodigo) => {
  const [asset, setAsset] = useState(null);
  const [erro, setErro] = useState(null);
  const [carregando, setCarregando] = useState(Boolean(videoCodigo));
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let vivo = true;
    if (!videoCodigo) { setAsset(null); setErro(null); setCarregando(false); return undefined; }
    setCarregando(true);
    setErro(null);
    academiaSvc.assets.buscarPorCodigo(videoCodigo)
      .then((a) => { if (vivo) { setAsset(a); setErro(null); } })
      .catch((e) => { if (vivo) { setAsset(null); setErro(e instanceof Error ? e : new Error(String(e))); } })
      .finally(() => { if (vivo) setCarregando(false); });
    return () => { vivo = false; };
  }, [videoCodigo, tentativa]);

  const recarregar = useCallback(() => setTentativa((n) => n + 1), []);

  /**
   * ACAD-SEC-004: desde a migration 230 o binário do vídeo é `protected` — a URL
   * só responde com um token de arquivo de curta duração. Por isso a URL passou
   * a ser assíncrona: `url_externa` resolve na hora, arquivo no storage exige a
   * ida ao servidor. Enquanto o token não chega, `url` é null e o player mostra
   * carregamento — nunca "gravação pendente", que é afirmação sobre o acervo.
   */
  const [url, setUrl] = useState(null);
  const [legenda, setLegenda] = useState(null);
  const [resolvendoUrl, setResolvendoUrl] = useState(false);

  useEffect(() => {
    let vivo = true;
    if (!asset) { setUrl(null); setLegenda(null); setResolvendoUrl(false); return undefined; }
    setResolvendoUrl(true);
    // Vídeo e legenda saem do MESMO token, numa chamada só. Pedir o token
    // duas vezes em paralelo fazia o SDK do PocketBase cancelar a primeira
    // requisição, e o player anunciava "não foi possível carregar" com os dois
    // arquivos intactos no servidor. Ver `assets.urlsProtegidas`.
    academiaSvc.assets.urlsProtegidas(asset)
      .then(({ video, legenda: vtt }) => {
        if (!vivo) return;
        setUrl(video);
        setLegenda(vtt);
      })
      .catch(() => { if (vivo) { setUrl(null); setLegenda(null); } })
      .finally(() => { if (vivo) setResolvendoUrl(false); });
    return () => { vivo = false; };
  }, [asset]);

  const ocupado = carregando || resolvendoUrl;

  return {
    asset, erro, recarregar,
    carregando: ocupado,
    url,
    legenda,
    thumbnail: academiaSvc.assets.urlDaThumbnail(asset),
    // Sem erro: o acervo respondeu e não há mídia — aí sim a gravação está
    // pendente. Com erro, não sabemos nada sobre o acervo e não afirmamos nada.
    // Três estados distintos, e a diferença entre eles importa:
    //  • sem asset, ou asset só com metadados (sem arquivo nem url_externa)
    //    → a gravação está mesmo pendente. Afirmação sobre o acervo, verdadeira.
    //  • asset COM mídia mas sem URL resolvida (token negado, rede caindo)
    //    → não sabemos nada sobre o acervo; dizer "não foi gravado" seria mentir.
    //  • erro na busca → idem.
    prontoParaGravacao:
      Boolean(videoCodigo) && !ocupado && !erro && !temMidia(asset),
    falhouAoCarregar:
      Boolean(videoCodigo) && !ocupado && (Boolean(erro) || (temMidia(asset) && !url)),
  };
};

export default useAcademia;

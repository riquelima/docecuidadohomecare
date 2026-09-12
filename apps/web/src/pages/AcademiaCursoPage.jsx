/**
 * AcademiaCursoPage.jsx — Detalhe do curso (rota `/academia/curso/:cursoId`).
 * ============================================================================
 * ACADEMIA-001.
 *
 * DECISÕES DE DESENHO REGISTRADAS
 * -------------------------------
 * 1. Uma ação principal, sempre a mesma posição. O botão do topo é
 *    "Começar"/"Continuar" e leva à `proximaAulaId`; quando não há mais aula
 *    pendente, ele VIRA "Fazer avaliação" (ou "Revisar do início", se o curso
 *    não tiver avaliação). O aluno nunca precisa decidir por onde entrar — o
 *    progresso decide por ele.
 *
 * 2. Curso inexistente não é erro de sistema, é link velho. Por isso 404
 *    amigável com `EmptyCard` nomeando o próximo passo ("Volte à Academia"),
 *    em vez de `Alert critical` — nada quebrou, o endereço é que não existe.
 *
 * 3. Exercícios obrigatórios entram COLAPSADOS, em `<details>` estilizado, e
 *    não em `Tabs`. Motivo: são conteúdo longo (tarefas + critérios) e
 *    secundário nesta tela — abas dariam a eles o mesmo peso visual da lista
 *    de aulas, que é o que o aluno veio ver. `<details>`/`<summary>` também
 *    já é acessível por teclado e por leitor de tela sem JavaScript nosso.
 *
 * 4. Status `outdated` do catálogo aparece como ressalva visível. O mandato
 *    proíbe esconder ressalva de produto: conteúdo desatualizado continua
 *    disponível (esconder deixaria o aluno sem material), mas avisado.
 *
 * 5. Esta página não grava nada. Ela lê o catálogo (síncrono) e o progresso
 *    (hook) — quem registra abertura/conclusão é a página da aula. Assim não
 *    existem dois lugares capazes de mexer no mesmo registro de progresso.
 */
import React, { useMemo, useEffect, useRef } from 'react';
import { Helmet } from 'react-helmet-async';
import { useNavigate, useParams } from 'react-router-dom';
import {
  GraduationCap, ArrowLeft, PlayCircle, ClipboardCheck, RotateCcw, Wrench, RefreshCw,
} from 'lucide-react';
import {
  Alert, AlertTitle, AlertDescription, Badge, Button, Card, CardSkeleton, EmptyCard,
} from '@/design-system';
import PageLayout from '@/components/PageLayout';
import { BarraProgresso, ListaAulas, PainelExercicio } from '@/components/academia';
import { useAcademia, useCurso } from '@/hooks/useAcademia';
import { EXERCICIOS_POR_ID, STATUS_CONTEUDO, STATUS_VISIVEL_AO_ALUNO } from '@/lib/academy';

/** Rótulos de nível e perfil — locais porque só a Academia os exibe assim. */
const ROTULO_NIVEL = {
  basico: 'Básico',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
};

/**
 * Por que o conteúdo não está disponível, em português de aluno (ACAD-QA-013).
 * O vocabulário cru do catálogo (`draft`/`review`/`archived`) é de quem edita
 * o conteúdo, não de quem estuda.
 */
const ROTULO_INDISPONIVEL = {
  draft: 'ainda está em elaboração',
  review: 'está em revisão editorial',
  archived: 'foi arquivado',
};

const ROTULO_PERFIL = {
  admin: 'Administração',
  financeiro: 'Financeiro',
  coordenacao: 'Coordenação',
  enfermagem: 'Enfermagem',
  comercial: 'Comercial',
  rh: 'RH',
  cuidador: 'Cuidador(a)',
  visualizacao: 'Visualização',
};

const formatarDuracao = (min) => {
  const total = Number(min) || 0;
  if (total < 60) return `${total}min`;
  const horas = Math.floor(total / 60);
  const resto = total % 60;
  return resto === 0 ? `${horas}h` : `${horas}h ${resto}min`;
};

const AcademiaCursoPage = () => {
  const { cursoId } = useParams();
  const navigate = useNavigate();
  const curso = useCurso(cursoId);
  const {
    carregando, erro, recarregar, mapaProgresso, statusEfetivo,
    progressoDoCurso, melhorNota,
    marcarExercicio, exercicioConcluido, exercicioSalvando,
    matricular,
  } = useAcademia();

  /**
   * ACAD-QA-013 (2026-08-28) — o override de status precisa valer AQUI também.
   *
   * `useCurso` lê o catálogo cru: sem consultar os overrides, um curso
   * ARQUIVADO pelo admin continuava inteiramente acessível por URL direta —
   * sem aviso nenhum — e a visita ainda gravava matrícula nova. O status
   * efetivo (override do admin, ou o do catálogo) governa as duas coisas: o
   * aviso de conteúdo desatualizado e o acesso.
   */
  const statusDoCurso = curso ? statusEfetivo(curso.id) : null;
  const indisponivel = Boolean(curso) && !STATUS_VISIVEL_AO_ALUNO.includes(statusDoCurso);

  /**
   * ACAD-QA-008: a matrícula existia no serviço e no hook, mas NENHUMA tela a
   * chamava — `academia_matriculas` nunca recebia registro e o KPI de
   * matrículas da administração marcava zero para sempre.
   *
   * Abrir um curso é o momento certo de matricular na trilha dele: é o primeiro
   * gesto inequívoco de "estou cursando isto". `garantir()` é idempotente (há
   * índice único por usuário+trilha), então reabrir o curso não duplica nada.
   * O ref guarda a última trilha para não repetir a chamada a cada render.
   *
   * ACAD-QA-014 (2026-08-28): o ref era marcado ANTES do `await` e
   * `matricular` não tinha catch. Com a rede caindo, a rejeição ficava sem
   * tratamento (unhandled rejection no console, nada na tela) E o ref já
   * marcado impedia qualquer retentativa enquanto a página vivesse — a
   * matrícula simplesmente não existia, em silêncio. Agora o ref só é marcado
   * quando o servidor confirma; falha libera a próxima tentativa.
   *
   * ACAD-QA-013: conteúdo indisponível não matricula. Registrar matrícula numa
   * trilha cujo curso o aluno não pode nem ler seria escriturar uma ficção.
   */
  const trilhaMatriculada = useRef(null);
  useEffect(() => {
    const trilhaId = curso?.trilha?.id;
    if (!trilhaId || indisponivel || trilhaMatriculada.current === trilhaId) return undefined;
    let cancelado = false;
    (async () => {
      try {
        const matricula = await matricular(trilhaId);
        if (!cancelado && matricula) trilhaMatriculada.current = trilhaId;
      } catch (e) {
        // Matrícula é escrituração, não gesto do aluno: não vira alerta na
        // tela dele. O que não pode acontecer é o ref ficar marcado — sem
        // isto, a trilha nunca mais seria tentada nesta navegação.
        console.warn('[AcademiaCursoPage] matrícula automática falhou; nova tentativa ao reabrir.', e);
      }
    })();
    return () => { cancelado = true; };
  }, [curso, matricular, indisponivel]);

  const progresso = useMemo(
    () => (curso ? progressoDoCurso(curso.id) : null),
    [curso, progressoDoCurso],
  );

  const exerciciosObrigatorios = useMemo(
    () => (curso?.exerciciosObrigatorios || [])
      .map((id) => EXERCICIOS_POR_ID[id])
      .filter(Boolean),
    [curso],
  );

  const melhor = curso?.avaliacao ? melhorNota(curso.avaliacao.id) : null;

  // ── 404 amigável ─────────────────────────────────────────────────────────
  if (!curso) {
    return (
      <>
        <Helmet><title>Curso não encontrado</title></Helmet>
        <PageLayout title="Curso não encontrado" subtitle="Academia" icon={GraduationCap}>
          <EmptyCard
            icon={<GraduationCap size={24} aria-hidden="true" />}
            title="Volte à Academia e escolha um curso"
            description={`Nenhum curso com o código "${cursoId}" existe no catálogo. O endereço pode ter mudado depois de uma revisão de conteúdo, ou o link salvo está desatualizado.`}
            action={
              <Button variant="primary" iconStart={<ArrowLeft size={16} />} onClick={() => navigate('/academia')}>
                Ir para a Academia
              </Button>
            }
          />
        </PageLayout>
      </>
    );
  }

  /**
   * ACAD-QA-013: fora de `STATUS_VISIVEL_AO_ALUNO` (`published`/`outdated`) o
   * curso não é oferecido a ninguém — `trilhasParaPerfil` já o filtra das
   * listagens. Chegar aqui significa link salvo, favorito ou URL colada; a
   * resposta honesta é dizer que o conteúdo saiu do ar e apontar a volta, não
   * servir o material como se nada tivesse mudado.
   */
  if (indisponivel) {
    return (
      <>
        <Helmet><title>Curso indisponível</title></Helmet>
        <PageLayout title="Curso indisponível" subtitle="Academia" icon={GraduationCap}>
          <EmptyCard
            icon={<GraduationCap size={24} aria-hidden="true" />}
            title="Este curso saiu do ar — volte à Academia"
            description={`"${curso.titulo}" ${ROTULO_INDISPONIVEL[statusDoCurso] ?? 'não está disponível'} e por isso saiu do catálogo do aluno. Seu progresso anterior continua guardado; quando o curso voltar, ele reaparece na sua trilha.`}
            action={
              <Button variant="primary" iconStart={<ArrowLeft size={16} />} onClick={() => navigate('/academia')}>
                Ir para a Academia
              </Button>
            }
          />
        </PageLayout>
      </>
    );
  }

  const desatualizado = statusDoCurso === STATUS_CONTEUDO.OUTDATED;

  const concluido = Boolean(progresso?.concluido);
  const iniciado = (progresso?.concluidas ?? 0) > 0 || (progresso?.emAndamento ?? 0) > 0;
  const primeiraAulaId = curso.modulos?.[0]?.aulas?.[0]?.id ?? null;

  /** Ação principal do curso — uma só, e ela muda com o progresso. */
  const acaoPrincipal = (() => {
    if (progresso?.proximaAulaId) {
      return {
        rotulo: iniciado ? 'Continuar' : 'Começar',
        icone: <PlayCircle size={16} />,
        ir: () => navigate(`/academia/aula/${progresso.proximaAulaId}`),
      };
    }
    if (curso.avaliacao) {
      return {
        rotulo: 'Fazer avaliação',
        icone: <ClipboardCheck size={16} />,
        ir: () => navigate(`/academia/avaliacao/${curso.avaliacao.id}`),
      };
    }
    return primeiraAulaId
      ? {
        rotulo: 'Revisar do início',
        icone: <RotateCcw size={16} />,
        ir: () => navigate(`/academia/aula/${primeiraAulaId}`),
      }
      : null;
  })();

  const acoesCabecalho = (
    <Button variant="ghost" iconStart={<ArrowLeft size={16} />} onClick={() => navigate('/academia')}>
      Academia
    </Button>
  );

  return (
    <>
      <Helmet><title>{`${curso.titulo}`}</title></Helmet>

      <PageLayout
        title={curso.titulo}
        subtitle={`${curso.codigo} · ${curso.trilha?.titulo ?? 'Curso da Academia'}`}
        icon={GraduationCap}
        headerActions={acoesCabecalho}
      >
        <div className="space-y-6">
          {erro && (
            <Alert tone="critical">
              <AlertTitle>Seu progresso neste curso não pôde ser lido</AlertTitle>
              <AlertDescription>
                O conteúdo do curso está completo abaixo, mas as marcações de aula concluída
                podem estar desatualizadas nesta tela.
              </AlertDescription>
              <div className="mt-3">
                <Button variant="secondary" iconStart={<RefreshCw size={16} />} onClick={recarregar}>
                  Tentar novamente
                </Button>
              </div>
            </Alert>
          )}

          {desatualizado && (
            <Alert tone="attention">
              <AlertTitle>Conteúdo marcado como desatualizado</AlertTitle>
              <AlertDescription>
                Uma parte deste curso pode não refletir a tela atual do sistema. O material continua
                disponível de propósito — retirá-lo deixaria você sem referência —, mas confira na
                tela de origem antes de aplicar um procedimento em produção.
              </AlertDescription>
            </Alert>
          )}

          {/* ── Cabeçalho do curso ────────────────────────────────────── */}
          <section aria-labelledby="curso-resumo">
            <h2 id="curso-resumo" className="sr-only">Resumo do curso</h2>
            <Card floating>
              <Card.Body>
                <p className="text-sm text-foreground">{curso.objetivo}</p>

                <ul className="mt-4 flex flex-wrap gap-2" aria-label="Características do curso">
                  <li><Badge tone="neutral">{ROTULO_NIVEL[curso.nivel] ?? curso.nivel}</Badge></li>
                  <li><Badge tone="neutral">{formatarDuracao(curso.duracaoMin)}</Badge></li>
                  <li>
                    <Badge tone="neutral">
                      {curso.totalAulas} {curso.totalAulas === 1 ? 'aula' : 'aulas'}
                    </Badge>
                  </li>
                  {concluido && <li><Badge tone="positive">Curso concluído</Badge></li>}
                </ul>

                {curso.perfis?.length > 0 && (
                  <div className="mt-4">
                    <h3 className="text-xs font-medium uppercase tracking-wide texto-secundario-academia">
                      A quem se destina
                    </h3>
                    <ul className="mt-2 flex flex-wrap gap-2" aria-label="Perfis a que o curso se destina">
                      {curso.perfis.map((p) => (
                        <li key={p}><Badge tone="info">{ROTULO_PERFIL[p] ?? p}</Badge></li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="mt-5">
                  {carregando ? (
                    <div className="h-4 w-full animate-pulse rounded bg-muted/50" aria-hidden="true" />
                  ) : (
                    <BarraProgresso
                      valor={progresso?.percentual ?? 0}
                      rotulo="Progresso no curso"
                      concluidas={progresso?.concluidas ?? 0}
                      total={progresso?.totalAulas ?? 0}
                    />
                  )}
                </div>
              </Card.Body>

              {acaoPrincipal && (
                <Card.Footer>
                  <Button variant="primary" iconStart={acaoPrincipal.icone} onClick={acaoPrincipal.ir}>
                    {acaoPrincipal.rotulo}
                  </Button>
                </Card.Footer>
              )}
            </Card>
          </section>

          {/* ── Aulas ─────────────────────────────────────────────────── */}
          <section aria-labelledby="curso-aulas">
            <h2 id="curso-aulas" className="mb-3 text-lg font-semibold text-foreground">
              Aulas do curso
            </h2>
            {carregando ? (
              <CardSkeleton lines={6} />
            ) : (
              <ListaAulas
                curso={curso}
                mapaProgresso={mapaProgresso}
                aulaAtualId={progresso?.proximaAulaId ?? null}
                onSelecionar={(aulaId) => navigate(`/academia/aula/${aulaId}`)}
              />
            )}
          </section>

          {/* ── Avaliação do curso ────────────────────────────────────── */}
          {curso.avaliacao && (
            <section aria-labelledby="curso-avaliacao">
              <h2 id="curso-avaliacao" className="mb-3 text-lg font-semibold text-foreground">
                Avaliação do curso
              </h2>
              <Card>
                <Card.Header
                  title={curso.avaliacao.titulo}
                  description={curso.avaliacao.codigo}
                  action={melhor?.aprovado ? <Badge tone="positive">Aprovado</Badge> : null}
                />
                <Card.Body>
                  <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <dt className="text-xs uppercase tracking-wide texto-secundario-academia">Nota mínima</dt>
                      <dd className="text-sm font-medium text-foreground">{curso.avaliacao.notaMinima}%</dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wide texto-secundario-academia">Tentativas</dt>
                      <dd className="text-sm font-medium text-foreground">
                        {curso.avaliacao.tentativasMax} {curso.avaliacao.tentativasMax === 1 ? 'tentativa' : 'tentativas'}
                        {' · '}
                        {curso.avaliacao.questoes.length} {curso.avaliacao.questoes.length === 1 ? 'questão' : 'questões'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wide texto-secundario-academia">Melhor nota</dt>
                      <dd className="text-sm font-medium text-foreground">
                        {melhor && typeof melhor.nota === 'number'
                          ? `${melhor.nota}% (tentativa ${melhor.tentativa ?? 1})`
                          : 'Ainda não realizada'}
                      </dd>
                    </div>
                  </dl>

                  {!concluido && (
                    <p className="mt-4 text-sm texto-secundario-academia">
                      Você pode fazer a avaliação a qualquer momento, mas ela cobra o conteúdo de todas as
                      aulas — vale terminar o curso antes de gastar uma tentativa.
                    </p>
                  )}
                </Card.Body>
                <Card.Footer>
                  <Button
                    variant={concluido ? 'primary' : 'secondary'}
                    iconStart={<ClipboardCheck size={16} />}
                    onClick={() => navigate(`/academia/avaliacao/${curso.avaliacao.id}`)}
                  >
                    Fazer avaliação
                  </Button>
                </Card.Footer>
              </Card>
            </section>
          )}

          {/* ── Exercícios obrigatórios ───────────────────────────────── */}
          {exerciciosObrigatorios.length > 0 && (
            <section aria-labelledby="curso-exercicios">
              <h2 id="curso-exercicios" className="mb-1 text-lg font-semibold text-foreground">
                Exercícios obrigatórios
              </h2>
              <p className="mb-3 text-sm texto-secundario-academia">
                Práticas exigidas para a certificação da trilha. Todas são executadas no ambiente de
                homologação, com dados fictícios — nunca em produção e nunca com dado real de paciente.
              </p>

              <div className="space-y-3">
                {exerciciosObrigatorios.map((exercicio) => (
                  <details
                    key={exercicio.id}
                    className="group rounded-md border border-border bg-card"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px]">
                      <span className="flex min-w-0 items-center gap-2">
                        <Wrench size={16} className="shrink-0 texto-secundario-academia" aria-hidden="true" />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-foreground">
                            {exercicio.titulo}
                          </span>
                          <span className="block truncate text-xs texto-secundario-academia">
                            {exercicio.codigo}
                          </span>
                        </span>
                      </span>
                      <span className="shrink-0 text-xs texto-secundario-academia group-open:hidden">Ver detalhes</span>
                      <span className="hidden shrink-0 text-xs texto-secundario-academia group-open:inline">Ocultar</span>
                    </summary>
                    <div className="border-t border-border px-4 py-4">
                      <PainelExercicio
                        exercicio={exercicio}
                        concluido={exercicioConcluido(exercicio.id)}
                        salvando={exercicioSalvando(exercicio.id)}
                        onDeclarar={(v) => marcarExercicio(exercicio.id, v)}
                      />
                    </div>
                  </details>
                ))}
              </div>
            </section>
          )}
        </div>
      </PageLayout>
    </>
  );
};

export default AcademiaCursoPage;

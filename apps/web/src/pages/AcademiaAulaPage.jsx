/**
 * AcademiaAulaPage.jsx — Player/leitor da aula (rota `/academia/aula/:aulaId`).
 * ============================================================================
 * ACADEMIA-001.
 *
 * DECISÕES DE DESENHO REGISTRADAS
 * -------------------------------
 * 1. A abertura da aula é registrada UMA VEZ por aula, guardada em `useRef`.
 *    `abrirAula` muda de identidade a cada render do hook (depende do mapa de
 *    progresso), então um efeito ingênuo gravaria "em andamento" repetidas
 *    vezes — ruído de escrita no PocketBase e risco de corrida com a
 *    conclusão. O ref guarda o ÚLTIMO `aulaId` aberto, não um booleano: assim
 *    navegar para a próxima aula sem desmontar a página ainda registra.
 *
 * 2. Duas colunas no desktop (`lg:grid-cols-[1fr_320px]`), uma no mobile. O
 *    sumário (`ListaAulas`) é contexto, não conteúdo: no mobile ele vai DEPOIS
 *    do material, porque quem abriu a aula no celular veio ler a aula.
 *
 * 3. O rodapé de navegação é `sticky`, não `fixed`. Fixed flutuaria sobre a
 *    página inteira (inclusive sobre o sumário) e brigaria com o cabeçalho
 *    persistente do AppShell; sticky acompanha o fim do conteúdo e nunca cobre
 *    o que o aluno está lendo.
 *
 * 4. "Marcar como concluída" é um botão que VIRA estado, não um checkbox que
 *    permite desmarcar. Conclusão é um fato registrado (`concluido_em`), e o
 *    motor de progresso é explicitamente idempotente e não rebaixa concluído —
 *    oferecer "desmarcar" prometeria algo que a regra não faz.
 *
 * 5. Na última aula de um curso com avaliação, o botão de avanço vira "Ir para
 *    a avaliação". É o único caminho natural adiante; deixar "Próxima aula"
 *    desabilitada seria um beco no fim de todo curso.
 *
 * 6. A página não decide nada sobre vídeo. `PlayerVideo` resolve o asset e,
 *    quando a gravação ainda não existe, mostra o aviso honesto — nunca um
 *    player quebrado (mandato §48). Aqui só repassamos o progresso assistido.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useNavigate, useParams } from 'react-router-dom';
import {
  GraduationCap, ArrowLeft, ArrowRight, CheckCircle2, Check, ClipboardCheck, BookOpen,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  Alert, AlertTitle, AlertDescription, Badge, Button, Card, CardSkeleton, EmptyCard,
} from '@/design-system';
import PageLayout from '@/components/PageLayout';
import {
  BlocoConteudo, PlayerVideo, ListaAulas, PainelExercicio,
} from '@/components/academia';
import { useAcademia, useAula, useExercicio } from '@/hooks/useAcademia';
import { conteudoConcluido, STATUS_CONTEUDO, STATUS_VISIVEL_AO_ALUNO } from '@/lib/academy';

const formatarDuracao = (min) => {
  const total = Number(min) || 0;
  if (total < 60) return `${total}min`;
  const horas = Math.floor(total / 60);
  const resto = total % 60;
  return resto === 0 ? `${horas}h` : `${horas}h ${resto}min`;
};

const AcademiaAulaPage = () => {
  const { aulaId } = useParams();
  const navigate = useNavigate();
  const aula = useAula(aulaId);
  const exercicio = useExercicio(aula?.exercicioId);
  const {
    carregando, erro, mapaProgresso, statusEfetivo,
    abrirAula, concluirAula, registrarVideo,
    marcarExercicio, exercicioConcluido, exercicioSalvando,
  } = useAcademia();

  const [concluindo, setConcluindo] = useState(false);

  /**
   * ACAD-QA-013 (2026-08-28) — `useAula` lê o catálogo cru, sem os overrides
   * de status. Uma aula (ou o curso dela) retirada do ar pela administração
   * continuava acessível por URL direta, sem aviso, e a visita ainda gravava
   * abertura no progresso.
   *
   * O curso entra na conta junto com a aula: aula de curso arquivado é tão
   * indisponível quanto a aula arquivada — pela navegação normal ela nem
   * existe, já que `trilhasParaPerfil` filtra o curso inteiro.
   */
  const statusDaAula = aula ? statusEfetivo(aula.id) : null;
  const statusDoCurso = aula ? statusEfetivo(aula.cursoId) : null;
  const indisponivel = Boolean(aula) && !(
    STATUS_VISIVEL_AO_ALUNO.includes(statusDaAula) && STATUS_VISIVEL_AO_ALUNO.includes(statusDoCurso)
  );

  // Decisão 1: um registro de abertura por aula, mesmo com o hook re-renderizando.
  const ultimaAberturaRef = useRef(null);
  useEffect(() => {
    if (!aula?.id) return;
    // ACAD-QA-009 (2026-08-28) — CORRIDA REAL, reproduzida na réplica:
    // `abrirAula` calcula o próximo estado a partir do registro que já existe.
    // Se o efeito disparasse antes de a carga inicial trazer o progresso do
    // aluno, `registroAtual` seria null e uma aula CONCLUÍDA seria regravada
    // como "em andamento" — o aluno perdia a conclusão só por reabrir a página.
    // (Evidência: após um reload no E2E, `aula.onb.login` voltou a
    // `em_andamento` no PocketBase.) Esperar `carregando` terminar elimina a
    // corrida na origem; a guarda de não-rebaixamento do progressEngine
    // continua valendo como segunda linha de defesa.
    if (carregando) return;
    // ACAD-QA-013: conteúdo fora do ar não registra abertura — o aluno vai ver
    // o aviso de indisponível, não a aula; gravar visita seria inventar estudo.
    if (indisponivel) return;
    if (ultimaAberturaRef.current === aula.id) return;
    ultimaAberturaRef.current = aula.id;
    abrirAula(aula.id);
  }, [aula?.id, abrirAula, carregando, indisponivel]);

  const concluida = Boolean(aula?.id) && conteudoConcluido(mapaProgresso, aula.id);

  const aoProgredirVideo = useCallback(
    (percentual, segundos) => {
      if (!aula?.id) return;
      registrarVideo(aula.id, percentual, segundos);
    },
    [aula?.id, registrarVideo],
  );

  const aoConcluir = useCallback(async () => {
    // ACAD-QA-016 (2026-08-28): `carregando` era desestruturado e usado só
    // dentro do efeito — nunca aparecia no JSX. Durante a carga, `concluida`
    // ainda é false para TODA aula, então uma aula JÁ CONCLUÍDA mostrava
    // "Marcar como concluída"; clicar reescrevia `concluido_em` com a data de
    // agora e apagava a data original (que é a evidência do certificado).
    if (!aula?.id || concluida || carregando) return;
    setConcluindo(true);
    try {
      const salvo = await concluirAula(aula.id);
      if (salvo) toast.success('Aula marcada como concluída.');
      else toast.error('Não foi possível registrar a conclusão. Tente novamente.');
    } finally {
      setConcluindo(false);
    }
  }, [aula?.id, concluida, concluirAula, carregando]);

  const avaliacaoId = aula?.curso?.avaliacaoId ?? null;

  /** Avanço: próxima aula, ou a avaliação quando a aula é a última do curso. */
  const avanco = useMemo(() => {
    if (!aula) return null;
    if (aula.proximaId) {
      return {
        rotulo: 'Próxima aula',
        icone: <ArrowRight size={16} />,
        ir: () => navigate(`/academia/aula/${aula.proximaId}`),
      };
    }
    if (avaliacaoId) {
      return {
        rotulo: 'Ir para a avaliação',
        icone: <ClipboardCheck size={16} />,
        ir: () => navigate(`/academia/avaliacao/${avaliacaoId}`),
      };
    }
    return {
      rotulo: 'Voltar ao curso',
      icone: <BookOpen size={16} />,
      ir: () => navigate(`/academia/curso/${aula.cursoId}`),
    };
  }, [aula, avaliacaoId, navigate]);

  // ── 404 amigável ─────────────────────────────────────────────────────────
  if (!aula) {
    return (
      <>
        <Helmet><title>Aula não encontrada</title></Helmet>
        <PageLayout title="Aula não encontrada" subtitle="Academia" icon={GraduationCap}>
          <EmptyCard
            icon={<GraduationCap size={24} aria-hidden="true" />}
            title="Volte à Academia e retome sua trilha"
            description={`Nenhuma aula com o código "${aulaId}" existe no catálogo. O link pode ter envelhecido depois de uma revisão de conteúdo.`}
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

  // ACAD-QA-013: mesmo raciocínio da página do curso — link velho não é erro
  // de sistema, mas também não pode servir conteúdo retirado do ar.
  if (indisponivel) {
    return (
      <>
        <Helmet><title>Aula indisponível</title></Helmet>
        <PageLayout title="Aula indisponível" subtitle="Academia" icon={GraduationCap}>
          <EmptyCard
            icon={<GraduationCap size={24} aria-hidden="true" />}
            title="Esta aula saiu do ar — volte ao curso"
            description={`"${aula.titulo}" foi retirada do catálogo do aluno pela administração da Academia. Seu progresso anterior continua guardado; se a aula voltar, ela reaparece na lista do curso.`}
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

  const desatualizada = statusDaAula === STATUS_CONTEUDO.OUTDATED;

  const acoesCabecalho = (
    <Button
      variant="ghost"
      iconStart={<ArrowLeft size={16} />}
      onClick={() => navigate(`/academia/curso/${aula.cursoId}`)}
    >
      {aula.curso?.titulo ?? 'Voltar ao curso'}
    </Button>
  );

  return (
    <>
      <Helmet><title>{`${aula.titulo}`}</title></Helmet>

      <PageLayout
        title={aula.titulo}
        subtitle={`${aula.curso?.titulo ?? 'Curso'} · Aula ${aula.posicao} de ${aula.totalNoCurso}`}
        icon={GraduationCap}
        headerActions={acoesCabecalho}
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
          {/* ── Coluna do conteúdo ────────────────────────────────────── */}
          <div className="min-w-0 space-y-6 pb-4">
            {erro && (
              <Alert tone="critical">
                <AlertTitle>Seu progresso pode não estar sendo gravado</AlertTitle>
                <AlertDescription>
                  A leitura do progresso falhou nesta sessão. Você pode estudar normalmente, mas
                  confira depois, na página do curso, se a aula ficou marcada como concluída.
                </AlertDescription>
              </Alert>
            )}

            {desatualizada && (
              <Alert tone="attention">
                <AlertTitle>Aula marcada como desatualizada</AlertTitle>
                <AlertDescription>
                  Alguma parte desta aula pode não corresponder à tela atual do sistema. O material
                  segue disponível de propósito — confira na tela de origem antes de aplicar o
                  procedimento em produção.
                </AlertDescription>
              </Alert>
            )}

            {/* Cabeçalho da aula: objetivo e metadados. */}
            <section aria-labelledby="aula-objetivo">
              <h2 id="aula-objetivo" className="sr-only">Objetivo da aula</h2>
              <Card>
                <Card.Body>
                  <ul className="mb-3 flex flex-wrap gap-2" aria-label="Informações da aula">
                    <li><Badge tone="info">{`Aula ${aula.posicao} de ${aula.totalNoCurso}`}</Badge></li>
                    <li><Badge tone="neutral">{formatarDuracao(aula.duracaoMin)}</Badge></li>
                    {aula.modulo?.titulo && <li><Badge tone="neutral">{aula.modulo.titulo}</Badge></li>}
                    {concluida && (
                      <li>
                        <Badge tone="positive" icon={<CheckCircle2 size={12} aria-hidden="true" />}>
                          Concluída
                        </Badge>
                      </li>
                    )}
                  </ul>
                  <p className="text-sm text-foreground">{aula.objetivo}</p>
                </Card.Body>
              </Card>
            </section>

            {aula.videoCodigo && (
              <section aria-labelledby="aula-video">
                <h2 id="aula-video" className="mb-3 text-lg font-semibold text-foreground">Vídeo da aula</h2>
                <PlayerVideo
                  codigo={aula.videoCodigo}
                  aulaId={aula.id}
                  onProgresso={aoProgredirVideo}
                />
              </section>
            )}

            <section aria-labelledby="aula-conteudo">
              <h2 id="aula-conteudo" className="mb-3 text-lg font-semibold text-foreground">Conteúdo</h2>
              <div className="space-y-4">
                {aula.conteudo.map((bloco, indice) => (
                  <BlocoConteudo key={`${aula.id}-bloco-${indice}`} bloco={bloco} />
                ))}
              </div>
            </section>

            {exercicio && (
              <section aria-labelledby="aula-exercicio">
                <h2 id="aula-exercicio" className="mb-3 text-lg font-semibold text-foreground">
                  Exercício prático
                </h2>
                <PainelExercicio
                  exercicio={exercicio}
                  concluido={exercicioConcluido(exercicio.id)}
                  salvando={exercicioSalvando(exercicio.id)}
                  onDeclarar={(v) => marcarExercicio(exercicio.id, v)}
                />
              </section>
            )}
          </div>

          {/* ── Coluna do sumário ─────────────────────────────────────── */}
          <aside aria-labelledby="aula-sumario" className="min-w-0 lg:sticky lg:top-4 lg:self-start">
            <h2 id="aula-sumario" className="mb-3 text-lg font-semibold text-foreground">
              Aulas deste curso
            </h2>
            {/* ACAD-QA-016: o sumário marca aula concluída a partir do
                progresso; enquanto ele não chegou, mostrar a lista já
                "zerada" seria afirmar que nada foi feito. */}
            {carregando ? (
              <CardSkeleton lines={6} />
            ) : (
              <ListaAulas
                curso={aula.curso}
                mapaProgresso={mapaProgresso}
                aulaAtualId={aula.id}
                onSelecionar={(id) => navigate(`/academia/aula/${id}`)}
              />
            )}
          </aside>
        </div>

        {/* ── Rodapé de navegação (sticky) ────────────────────────────── */}
        <nav
          aria-label="Navegação entre aulas"
          // ACAD-QA-005 (2026-08-28): em 390px os 3 botões quebram em duas linhas e o
          // rodapé translúcido deixava o conteúdo aparecer por trás — o título
          // "Conteúdo" ficava ilegível sob os botões. Fundo OPACO no rodapé e
          // respiro no fim do conteúdo (o `pb-*` do container acima) resolvem sem
          // mexer no layout de desktop, onde o rodapé cabe em uma linha.
          className="sticky bottom-0 z-10 mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border bg-background py-3"
        >
          <Button
            variant="ghost"
            iconStart={<ArrowLeft size={16} />}
            disabled={!aula.anteriorId}
            disabledReason="Esta é a primeira aula do curso."
            onClick={() => aula.anteriorId && navigate(`/academia/aula/${aula.anteriorId}`)}
          >
            Aula anterior
          </Button>

          {/* ACAD-QA-016: enquanto o progresso carrega não sabemos se esta
              aula já está concluída — e oferecer "Marcar como concluída" aqui
              fazia o clique reescrever `concluido_em` com a data de hoje,
              apagando a data real da conclusão. Primeiro o estado, depois a
              ação. */}
          {carregando ? (
            <Button
              variant="secondary"
              disabled
              disabledReason="Aguarde: seu progresso nesta aula ainda está carregando."
              loading
              loadingLabel="Carregando seu progresso"
            >
              Marcar como concluída
            </Button>
          ) : concluida ? (
            <span className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
              <Check size={16} aria-hidden="true" />
              Concluída
            </span>
          ) : (
            <Button
              variant="secondary"
              iconStart={<CheckCircle2 size={16} />}
              loading={concluindo}
              loadingLabel="Registrando conclusão"
              onClick={aoConcluir}
            >
              Marcar como concluída
            </Button>
          )}

          <Button variant="primary" iconEnd={avanco.icone} onClick={avanco.ir}>
            {avanco.rotulo}
          </Button>
        </nav>
      </PageLayout>
    </>
  );
};

export default AcademiaAulaPage;

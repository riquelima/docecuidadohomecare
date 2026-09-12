/**
 * AcademiaAvaliacaoPage.jsx — aplicação de um quiz da Academia.
 * ============================================================================
 * ACADEMIA-001. Rota: `/academia/avaliacao/:avaliacaoId`.
 *
 * DECISÕES DE DESENHO
 * -------------------
 * 1. A página é fina de propósito: ela resolve a avaliação no catálogo, apura o
 *    bloqueio (limite de tentativas) e delega TODA a interação ao componente
 *    `Quiz`. Correção, nota e persistência vivem no `assessmentEngine` e no
 *    `useAcademia` — nunca aqui.
 *
 * 2. O bloqueio é calculado ANTES de renderizar o formulário, e não depois do
 *    envio. Deixar o aluno responder 10 questões para só então dizer "limite
 *    atingido" seria desrespeitoso com o tempo dele.
 *
 * 3. Aprovado pode refazer. `podeTentar()` devolve `permitido: true` mesmo com
 *    aprovação, porque refazer é estudo legítimo — a melhor nota é que conta.
 *    A página avisa que a aprovação já está registrada, para ninguém achar que
 *    está arriscando o resultado que já tem.
 *
 * 4. Depois de submeter, o `Quiz` mostra o resultado por questão com a
 *    explicação. A página não some com o resultado nem redireciona sozinha: o
 *    feedback é o momento pedagógico, e o aluno decide quando sair.
 */

import React, { useMemo, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ClipboardCheck, ArrowLeft, Award } from 'lucide-react';
import { toast } from 'sonner';

import PageLayout from '@/components/PageLayout';
import { Button, Card, Badge, Alert, AlertTitle, AlertDescription, EmptyCard, CardSkeleton } from '@/design-system';
import { Quiz } from '@/components/academia';
import { useAcademia } from '@/hooks/useAcademia';
import { AVALIACOES_POR_ID, CURSOS, podeTentar as podeTentarPuro } from '@/lib/academy';

const AcademiaAvaliacaoPage = () => {
  const { avaliacaoId } = useParams();
  const navigate = useNavigate();
  const { carregando, tentativas, submeterAvaliacao, melhorNota } = useAcademia();

  const avaliacao = AVALIACOES_POR_ID[avaliacaoId] ?? null;

  /** Cursos cobertos por esta avaliação — dá contexto ao aluno sobre o escopo. */
  const cursosDaAvaliacao = useMemo(
    () => (avaliacao ? CURSOS.filter((c) => c.avaliacaoId === avaliacao.id) : []),
    [avaliacao],
  );

  const anteriores = useMemo(
    () => (avaliacao ? tentativas.filter((t) => t.avaliacao_id === avaliacao.id) : []),
    [tentativas, avaliacao],
  );

  const permissao = useMemo(
    () => (avaliacao ? podeTentarPuro(avaliacao, tentativas) : null),
    [avaliacao, tentativas],
  );

  const bloqueio = permissao && !permissao.permitido
    ? { bloqueado: true, motivo: permissao.motivo, mensagem: permissao.mensagem }
    : null;

  const aoSubmeter = useCallback(async (respostas) => {
    const r = await submeterAvaliacao(avaliacaoId, respostas);
    if (r?.bloqueado) {
      toast.error('Não foi possível registrar esta tentativa.');
      return r;
    }
    if (r?.correcao?.aprovado) {
      toast.success(`Aprovado com ${r.correcao.nota}. Resultado registrado.`);
    } else {
      toast.message(`Nota ${r?.correcao?.nota ?? '—'} — revise o conteúdo e tente novamente.`);
    }
    return r;
  }, [submeterAvaliacao, avaliacaoId]);

  if (!avaliacao) {
    return (
      <PageLayout title="Avaliação não encontrada" icon={ClipboardCheck}>
        <Helmet><title>Avaliação não encontrada</title></Helmet>
        <EmptyCard
          title="Escolha uma avaliação na Academia"
          description={`Não existe avaliação com o código "${avaliacaoId}". Ela pode ter sido arquivada em uma nova versão do catálogo.`}
          action={<Button onClick={() => navigate('/academia')}>Voltar para a Academia</Button>}
        />
      </PageLayout>
    );
  }

  const melhor = melhorNota(avaliacao.id);

  return (
    <PageLayout
      title={avaliacao.titulo}
      subtitle={`${avaliacao.codigo} · ${avaliacao.questoes.length} questões · nota mínima ${avaliacao.notaMinima} · até ${avaliacao.tentativasMax} tentativas`}
      icon={ClipboardCheck}
      headerActions={(
        <Button variant="secondary" onClick={() => navigate('/academia')}>
          <ArrowLeft aria-hidden="true" className="mr-2 h-4 w-4" />
          Academia
        </Button>
      )}
    >
      <Helmet><title>{`${avaliacao.titulo}`}</title></Helmet>

      {cursosDaAvaliacao.length > 0 && (
        <Card>
          <Card.Header title="O que esta avaliação cobre" />
          <Card.Body>
            <ul className="flex flex-wrap gap-2">
              {cursosDaAvaliacao.map((c) => (
                <li key={c.id}>
                  <Link
                    to={`/academia/curso/${c.id}`}
                    className="inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm hover:bg-muted focus-visible:outline focus-visible:outline-2"
                  >
                    <Badge tone="neutral">{c.codigo}</Badge>
                    <span>{c.titulo}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card.Body>
        </Card>
      )}

      {melhor?.aprovado && (
        <Alert tone="positive">
          <AlertTitle>Você já foi aprovado nesta avaliação</AlertTitle>
          <AlertDescription>
            Melhor nota registrada: {melhor.nota} (tentativa {melhor.tentativa}). Refazer é
            permitido para estudo — a melhor nota continua valendo, e a aprovação já
            registrada não é perdida.
          </AlertDescription>
        </Alert>
      )}

      {carregando ? (
        <CardSkeleton />
      ) : (
        <Quiz
          avaliacao={avaliacao}
          tentativasAnteriores={anteriores}
          onSubmeter={aoSubmeter}
          bloqueio={bloqueio}
        />
      )}

      <Alert tone="info">
        <AlertTitle>
          <Award aria-hidden="true" className="mr-2 inline h-4 w-4" />
          Este quiz não é a Certificação Operacional
        </AlertTitle>
        <AlertDescription>
          A aprovação aqui comprova o conhecimento teórico da trilha. A Certificação
          Operacional é prática, executada em homologação com avaliador, e tem critérios
          próprios — inclusive de reprovação automática por conduta de risco no financeiro.
        </AlertDescription>
      </Alert>
    </PageLayout>
  );
};

export default AcademiaAvaliacaoPage;

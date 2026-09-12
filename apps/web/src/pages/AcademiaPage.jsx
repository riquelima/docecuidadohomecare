/**
 * AcademiaPage.jsx — Catálogo e início da Academia (rota `/academia`).
 * ============================================================================
 * ACADEMIA-001.
 *
 * DECISÕES DE DESENHO REGISTRADAS
 * -------------------------------
 * 1. A página abre pelo QUE FALTA, não pelo catálogo. A primeira coisa
 *    acionável é "Continue de onde parou": um aluno que volta ao treinamento
 *    quer retomar, não navegar. O catálogo por trilha vem depois, para quem
 *    está explorando.
 *
 * 2. "Continue de onde parou" é DERIVADO, nunca persistido. Sai de
 *    `resumo` (ordem do currículo) cruzado com `progressoDoCurso().proximaAulaId`.
 *    Guardar um ponteiro de "última aula" em outra collection criaria uma
 *    segunda fonte de verdade que envelhece — o progresso já sabe responder.
 *    Entre os cursos pendentes, preferimos o que o aluno JÁ COMEÇOU (tem aula
 *    concluída ou em andamento); só quando nenhum foi iniciado é que caímos na
 *    primeira aula do currículo. É o que faz o cartão dizer "continue" com
 *    honestidade em vez de sempre reapontar para o começo.
 *
 * 3. A Onboarding vem primeiro e ostenta "Obrigatória". Ordenação por
 *    `(obrigatoria, ordem)` em vez de só `ordem`: a regra institucional é que
 *    ninguém faz trilha de área antes do Onboarding, e a ordem visual precisa
 *    dizer isso sem depender de o autor do catálogo lembrar de numerar certo.
 *
 * 4. A busca não substitui a página — ela abre um painel de resultados ACIMA
 *    das trilhas e as mantém abaixo. Trocar a tela inteira por uma lista de
 *    resultados faria o aluno perder o contexto de onde estava.
 *
 * 5. Erro de carga não vira tela vazia: `Alert tone="critical"` com
 *    "Tentar novamente". O que o aluno não pode é ficar sem saber se está
 *    zerado ou se o sistema falhou — as duas coisas são visualmente idênticas
 *    num estado vazio silencioso.
 */
import React, { useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useNavigate } from 'react-router-dom';
import { GraduationCap, Award, PlayCircle, BookOpen, RefreshCw } from 'lucide-react';
import {
  Alert, AlertTitle, AlertDescription, Badge, Button, Card, CardSkeleton,
  EmptyCard, KpiCard, SearchInput,
} from '@/design-system';
import PageLayout from '@/components/PageLayout';
import { CardTrilha, BarraProgresso } from '@/components/academia';
import { useAcademia } from '@/hooks/useAcademia';
import { AULAS_POR_ID, CURSOS_POR_ID, buscarNoCatalogo } from '@/lib/academy';

/** Duração em minutos → "45min" / "1h 20min". Local: nenhuma outra tela usa. */
const formatarDuracao = (min) => {
  const total = Number(min) || 0;
  if (total < 60) return `${total}min`;
  const horas = Math.floor(total / 60);
  const resto = total % 60;
  return resto === 0 ? `${horas}h` : `${horas}h ${resto}min`;
};

const AcademiaPage = () => {
  const navigate = useNavigate();
  const {
    carregando, erro, recarregar, perfil,
    trilhas, resumo, progressoDoCurso, certificadoVigente, statusEfetivo,
  } = useAcademia();

  const [busca, setBusca] = useState('');

  // Onboarding (obrigatória) primeiro; o resto na ordem do currículo.
  const trilhasOrdenadas = useMemo(() => {
    const lista = resumo?.trilhas ? [...resumo.trilhas] : [];
    return lista.sort((a, b) => {
      const obrigA = a.trilha?.obrigatoria ? 0 : 1;
      const obrigB = b.trilha?.obrigatoria ? 0 : 1;
      if (obrigA !== obrigB) return obrigA - obrigB;
      return (a.trilha?.ordem ?? 0) - (b.trilha?.ordem ?? 0);
    });
  }, [resumo]);

  /**
   * Próxima aula pendente. Recalculado a cada render de propósito: é uma
   * varredura O(nº de aulas do perfil) sobre dados já em memória, e o custo é
   * menor que o risco de servir um ponteiro obsoleto logo depois de concluir
   * uma aula (`progressoDoCurso` muda de identidade a cada render do hook).
   */
  const continuar = useMemo(() => {
    const candidatos = [];
    trilhasOrdenadas.forEach(({ trilha, progresso }) => {
      if (progresso?.concluida) return;
      (trilha?.cursosResolvidos || []).forEach((curso) => {
        const progressoCurso = progressoDoCurso(curso.id);
        if (!progressoCurso?.proximaAulaId) return;
        candidatos.push({
          trilha,
          curso,
          progressoCurso,
          aula: AULAS_POR_ID[progressoCurso.proximaAulaId] || null,
          iniciado: progressoCurso.concluidas > 0 || progressoCurso.emAndamento > 0,
        });
      });
    });
    if (candidatos.length === 0) return null;
    return candidatos.find((c) => c.iniciado && c.aula) || candidatos.find((c) => c.aula) || null;
  }, [trilhasOrdenadas, progressoDoCurso]);

  const certificadosValidos = useMemo(
    () => trilhas.filter((t) => certificadoVigente(t.id)).length,
    [trilhas, certificadoVigente],
  );

  // `buscarNoCatalogo` já exige 2 caracteres e filtra por perfil — não
  // reimplementamos a regra de busca aqui.
  const resultados = useMemo(
    () => (busca.trim().length >= 2 ? buscarNoCatalogo(busca, perfil) : []),
    [busca, perfil],
  );
  const buscando = busca.trim().length >= 2;

  const abrirResultado = (item) => {
    if (item.tipo === 'curso') navigate(`/academia/curso/${item.id}`);
    else navigate(`/academia/aula/${item.id}`);
  };

  const acoesCabecalho = (
    <Button variant="secondary" iconStart={<Award size={16} />} onClick={() => navigate('/academia/certificados')}>
      Meus certificados
    </Button>
  );

  return (
    <>
      <Helmet><title>Academia</title></Helmet>

      <PageLayout
        title="Academia"
        subtitle="Treinamento oficial do Salutis Care OS"
        icon={GraduationCap}
        headerActions={acoesCabecalho}
      >
        {erro && (
          <Alert tone="critical" className="mb-6">
            <AlertTitle>Não foi possível carregar seu progresso</AlertTitle>
            <AlertDescription>
              O catálogo aparece normalmente, mas o que você já concluiu não pôde ser lido agora.
              Tente novamente antes de continuar, para não marcar aula duas vezes.
            </AlertDescription>
            <div className="mt-3">
              <Button variant="secondary" iconStart={<RefreshCw size={16} />} onClick={recarregar}>
                Tentar novamente
              </Button>
            </div>
          </Alert>
        )}

        {carregando ? (
          <div className="space-y-6" aria-busy="true" aria-live="polite">
            <span className="sr-only">Carregando sua Academia…</span>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[0, 1, 2, 3].map((i) => <CardSkeleton key={i} lines={1} header={false} />)}
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2, 3, 4, 5].map((i) => <CardSkeleton key={i} lines={3} />)}
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {/* ── Faixa de resumo ─────────────────────────────────────── */}
            <section aria-labelledby="academia-resumo">
              <h2 id="academia-resumo" className="sr-only">Seu progresso na Academia</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <KpiCard
                  label="Aulas Concluídas"
                  value={resumo?.aulasConcluidas ?? 0}
                  unit={`de ${resumo?.totalAulas ?? 0}`}
                  context="Somando todas as suas trilhas"
                />
                <KpiCard
                  label="Progresso Geral"
                  value={resumo?.percentualGeral ?? 0}
                  unit="%"
                  context="Calculado por aula, não por curso"
                />
                <KpiCard
                  label="Trilhas Concluídas"
                  value={resumo?.trilhasConcluidas ?? 0}
                  unit={`de ${trilhasOrdenadas.length}`}
                  context="Todos os cursos da trilha concluídos"
                />
                <KpiCard
                  label="Certificados Válidos"
                  value={certificadosValidos}
                  unit={certificadosValidos === 1 ? 'certificado' : 'certificados'}
                  context="Validade de 12 meses"
                  onClick={() => navigate('/academia/certificados')}
                />
              </div>
            </section>

            {/* ── Continue de onde parou ──────────────────────────────── */}
            {continuar?.aula && (
              <section aria-labelledby="academia-continuar">
                <h2 id="academia-continuar" className="mb-3 text-lg font-semibold text-foreground">
                  Continue de onde parou
                </h2>
                <Card floating>
                  <Card.Header
                    title={continuar.aula.titulo}
                    description={`${continuar.trilha.titulo} · ${continuar.curso.titulo}`}
                    action={<Badge tone="info">{formatarDuracao(continuar.aula.duracaoMin)}</Badge>}
                  />
                  <Card.Body>
                    <p className="text-sm texto-secundario-academia">{continuar.aula.objetivo}</p>
                    <div className="mt-4">
                      <BarraProgresso
                        valor={continuar.progressoCurso.percentual}
                        rotulo={`Progresso em ${continuar.curso.titulo}`}
                        concluidas={continuar.progressoCurso.concluidas}
                        total={continuar.progressoCurso.totalAulas}
                      />
                    </div>
                  </Card.Body>
                  <Card.Footer>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="primary"
                        iconStart={<PlayCircle size={16} />}
                        onClick={() => navigate(`/academia/aula/${continuar.aula.id}`)}
                      >
                        {continuar.iniciado ? 'Continuar aula' : 'Começar agora'}
                      </Button>
                      <Button
                        variant="ghost"
                        iconStart={<BookOpen size={16} />}
                        onClick={() => navigate(`/academia/curso/${continuar.curso.id}`)}
                      >
                        Ver o curso inteiro
                      </Button>
                    </div>
                  </Card.Footer>
                </Card>
              </section>
            )}

            {/* ── Busca ───────────────────────────────────────────────── */}
            <section aria-labelledby="academia-busca">
              <h2 id="academia-busca" className="mb-3 text-lg font-semibold text-foreground">
                Buscar no catálogo
              </h2>
              <div className="max-w-xl">
                <SearchInput
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar por título — ex.: escala, competência, proposta"
                  aria-label="Buscar curso ou aula pelo título"
                />
              </div>

              {buscando && (
                <div className="mt-4" role="region" aria-live="polite" aria-label="Resultados da busca">
                  {resultados.length === 0 ? (
                    <EmptyCard
                      title="Tente outro termo"
                      description={`Nenhum curso ou aula do seu perfil combina com "${busca.trim()}". A busca olha título e objetivo.`}
                      action={<Button variant="secondary" onClick={() => setBusca('')}>Limpar busca</Button>}
                    />
                  ) : (
                    <ul className="divide-y divide-border rounded-md border border-border bg-card">
                      {resultados.map((item) => (
                        <li key={`${item.tipo}-${item.id}`}>
                          <button
                            type="button"
                            onClick={() => abrirResultado(item)}
                            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-muted/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px]"
                          >
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-medium text-foreground">{item.titulo}</span>
                              <span className="block truncate text-xs texto-secundario-academia">{item.contexto}</span>
                            </span>
                            <Badge tone={item.tipo === 'curso' ? 'info' : 'neutral'}>
                              {item.tipo === 'curso' ? 'Curso' : 'Aula'}
                            </Badge>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </section>

            {/* ── Trilhas do perfil ───────────────────────────────────── */}
            <section aria-labelledby="academia-trilhas">
              <h2 id="academia-trilhas" className="mb-1 text-lg font-semibold text-foreground">
                Suas trilhas
              </h2>
              {/* O selo "Obrigatória" é renderizado pelo próprio CardTrilha, a
                  partir de `trilha.obrigatoria` — aqui garantimos só a ordem e
                  o contexto institucional da regra. */}
              <p className="mb-3 text-sm texto-secundario-academia">
                O Onboarding é obrigatório para todos os perfis e vem antes de qualquer trilha de área.
              </p>

              {trilhasOrdenadas.length === 0 ? (
                <EmptyCard
                  icon={<GraduationCap size={24} aria-hidden="true" />}
                  title="Peça a liberação da sua trilha"
                  description="Seu perfil ainda não tem nenhuma trilha atribuída no currículo. Fale com o gestor da sua área ou com a Administração — a trilha de Onboarding é obrigatória para todos os perfis e deve aparecer aqui."
                  action={
                    <Button variant="secondary" iconStart={<RefreshCw size={16} />} onClick={recarregar}>
                      Verificar novamente
                    </Button>
                  }
                />
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {trilhasOrdenadas.map(({ trilha, progresso }) => (
                    <CardTrilha
                      key={trilha.id}
                      /* ACAD-QA-013 (2026-08-28): `trilhasParaPerfil` usa os
                         overrides de status só para FILTRAR — o nó devolvido
                         mantém o `status` do catálogo, então uma trilha marcada
                         como `outdated` pela administração chegava aqui como
                         `published` e o badge "Revisão pendente" do CardTrilha
                         nunca aparecia; o aviso só surgia depois que o aluno já
                         tinha entrado no conteúdo.
                         ESCOLHA: corrigir o `status` do objeto passado, em vez
                         de acrescentar uma prop `status` ao componente. O
                         CardTrilha (e o CardCurso, seu irmão) já documenta
                         receber "o nó do catálogo" e já lê `trilha.status`;
                         uma prop paralela criaria duas fontes para o mesmo
                         dado, com regra de desempate a lembrar em cada uso.
                         Assim os componentes ficam intocados. */
                      trilha={{ ...trilha, status: statusEfetivo(trilha.id) ?? trilha.status }}
                      progresso={progresso}
                      certificado={certificadoVigente(trilha.id)}
                      onAbrir={() => {
                        const primeiroCurso = progresso?.proximoCursoId
                          || trilha.cursosResolvidos?.[0]?.id
                          || trilha.cursos?.[0];
                        if (primeiroCurso && CURSOS_POR_ID[primeiroCurso]) {
                          navigate(`/academia/curso/${primeiroCurso}`);
                        }
                      }}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </PageLayout>
    </>
  );
};

export default AcademiaPage;

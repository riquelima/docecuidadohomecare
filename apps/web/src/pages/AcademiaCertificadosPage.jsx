/**
 * AcademiaCertificadosPage.jsx — Certificados da Academia
 * (rota `/academia/certificados`).
 * ============================================================================
 * ACADEMIA-001.
 *
 * DECISÕES DE DESENHO REGISTRADAS
 * -------------------------------
 * 1. A tela diz, em primeiro lugar e sem rodeio, O QUE O CERTIFICADO NÃO É.
 *    O certificado da Academia atesta a trilha concluída (aulas + avaliação +
 *    exercícios obrigatórios). A Certificação Operacional — prova prática,
 *    presencial, com avaliador humano — é etapa SEPARADA e não é substituída
 *    por nada aqui. Deixar isso implícito criaria a pior confusão possível:
 *    alguém se considerar habilitado a operar sozinho por ter passado num
 *    quiz. A ressalva abre a página, não fica num rodapé.
 *
 * 2. Trilha sem certificado não mostra "vazio": mostra ELEGIBILIDADE. Quando
 *    o aluno pode emitir, o botão está ali; quando não pode, a lista de
 *    `pendencias` diz exatamente o que falta, com a descrição que o motor de
 *    certificação já produz. Um "você não é elegível" sem o porquê transforma
 *    a certificação em caixa-preta.
 *
 * 3. O status do certificado é calculado, não lido de um campo. Vigência vem
 *    de `certificadoVigente(trilhaId)` (que compara `valido_ate` com agora),
 *    e `status: 'revogado'` do registro tem precedência. Um certificado
 *    expirado continua listado — o histórico é a evidência de que a trilha
 *    foi cumprida; o que muda é o `Badge`. Desde ACAD-QA-011/012 essa régua é
 *    UMA SÓ e mora no hook (`certificadoVigente` /
 *    `certificadoVigenteDaVersaoAtual`): a tela não pode ter um critério de
 *    "tem certificado" diferente do critério de "pode emitir" — é assim que
 *    nasce um beco sem saída.
 *
 * 4. A emissão é idempotente por construção (índice único usuário+trilha+versão
 *    do catálogo). A UI trata os três retornos possíveis de `emitirCertificado`
 *    — emitido, já existe, e não elegível — com mensagens diferentes, em vez de
 *    um "erro" genérico que esconderia qual dos três aconteceu.
 */
import React, { useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useNavigate } from 'react-router-dom';
import {
  Award, GraduationCap, ArrowLeft, RefreshCw, ShieldCheck, ClipboardList,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  Alert, AlertTitle, AlertDescription, Badge, Button, Card, CardSkeleton, EmptyCard,
} from '@/design-system';
import PageLayout from '@/components/PageLayout';
import { BarraProgresso } from '@/components/academia';
import { useAcademia } from '@/hooks/useAcademia';
import { STATUS_CERTIFICADO } from '@/lib/academy';
import { formatDate } from '@/lib/formatters';

const AcademiaCertificadosPage = () => {
  const navigate = useNavigate();
  const {
    carregando, erro, recarregar,
    trilhas, certificados, certificadoVigente, certificadoVigenteDaVersaoAtual,
    elegibilidade, emitirCertificado,
  } = useAcademia();

  /** Trilha em emissão — trava só o botão daquela trilha, não a página. */
  const [emitindo, setEmitindo] = useState(null);

  const certificadosOrdenados = useMemo(
    () => [...(certificados || [])].sort(
      (a, b) => String(b.emitido_em || '').localeCompare(String(a.emitido_em || '')),
    ),
    [certificados],
  );

  /**
   * ACAD-QA-011 (2026-08-28) — O CERTIFICADO EXPIRADO VIRAVA BECO SEM SAÍDA.
   *
   * O filtro era `!certificados.some(c => c.trilha_id === t.id)`: bastava
   * EXISTIR um certificado da trilha — vencido, revogado, de uma versão velha
   * do catálogo — para a trilha sumir daqui para sempre. O hook, do outro
   * lado, só bloqueava a emissão por `trilha_id + versao_catalogo`. Resultado:
   * passados os 12 meses de validade, a tela mandava "refaça a trilha na
   * versão atual do catálogo" e o botão de emitir NUNCA MAIS aparecia — nem
   * quando a emissão era possível.
   *
   * A régua agora é uma só, e é a do hook: fica de fora daqui somente quem tem
   * certificado VÁLIDO (não revogado, não vencido) na versão ATUAL do
   * catálogo. O histórico dos expirados e revogados continua listado acima,
   * como evidência de que a trilha foi cumprida um dia.
   */
  const trilhasSemCertificado = useMemo(
    () => trilhas.filter((t) => !certificadoVigenteDaVersaoAtual(t.id)),
    [trilhas, certificadoVigenteDaVersaoAtual],
  );

  /**
   * Situação de um certificado já emitido.
   * `revogado` vence tudo; depois vigência real (data), não o campo salvo —
   * um registro gravado como "vigente" há treze meses está expirado.
   */
  const situacaoDo = (certificado) => {
    if (certificado.status === STATUS_CERTIFICADO.REVOGADO) {
      return { tom: 'critical', texto: 'Revogado' };
    }
    const vigente = certificadoVigente(certificado.trilha_id);
    const ehEste = vigente && (vigente.id
      ? vigente.id === certificado.id
      : vigente.codigo === certificado.codigo);
    return ehEste
      ? { tom: 'positive', texto: 'Vigente' }
      : { tom: 'attention', texto: 'Expirado' };
  };

  const aoEmitir = async (trilha) => {
    setEmitindo(trilha.id);
    try {
      const resultado = await emitirCertificado(trilha.id);
      if (resultado?.emitido) {
        toast.success(`Certificado emitido: ${resultado.certificado?.codigo ?? trilha.titulo}`);
      } else if (resultado?.jaExiste) {
        // ACAD-QA-015: este caminho agora também recebe o 400 do índice único
        // (usuario_id, trilha_id, versao_catalogo) traduzido pelo hook — a
        // emissão da OUTRA ABA, ou um certificado desta versão que foi
        // revogado. Nos dois casos o registro existe: dizer "não foi possível
        // emitir, tente novamente" seria mentira, e a retentativa nunca
        // funcionaria.
        toast.info('Já existe um certificado desta trilha para a versão atual do catálogo. '
          + 'Confira a lista acima — um novo só poderá ser emitido em uma versão nova do catálogo.');
      } else {
        toast.error('Ainda faltam requisitos para emitir este certificado. Veja as pendências listadas.');
      }
    } catch {
      toast.error('Não foi possível emitir o certificado agora. Tente novamente.');
    } finally {
      setEmitindo(null);
    }
  };

  const acoesCabecalho = (
    <Button variant="ghost" iconStart={<ArrowLeft size={16} />} onClick={() => navigate('/academia')}>
      Academia
    </Button>
  );

  return (
    <>
      <Helmet><title>Certificados</title></Helmet>

      <PageLayout
        title="Certificados"
        subtitle="Trilhas concluídas e o que falta para as demais"
        icon={Award}
        headerActions={acoesCabecalho}
      >
        <div className="space-y-8">
          {/* Decisão 1: a ressalva institucional abre a página. */}
          <Alert tone="info">
            <AlertTitle>O certificado da Academia não substitui a Certificação Operacional</AlertTitle>
            <AlertDescription>
              O que você emite aqui atesta uma coisa específica: a trilha foi concluída — aulas
              assistidas, avaliação aprovada e exercícios obrigatórios cumpridos. A Certificação
              Operacional é etapa separada e presencial: prova prática no sistema, acompanhada por
              um avaliador. Enquanto ela não acontece, o certificado abaixo comprova treinamento,
              não habilitação para operar sozinho.
            </AlertDescription>
          </Alert>

          {erro && (
            <Alert tone="critical">
              <AlertTitle>Não foi possível carregar seus certificados</AlertTitle>
              <AlertDescription>
                A lista pode estar incompleta. Recarregue antes de emitir qualquer certificado, para
                não tentar emitir um que já existe.
              </AlertDescription>
              <div className="mt-3">
                <Button variant="secondary" iconStart={<RefreshCw size={16} />} onClick={recarregar}>
                  Tentar novamente
                </Button>
              </div>
            </Alert>
          )}

          {carregando ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2" aria-busy="true" aria-live="polite">
              <span className="sr-only">Carregando seus certificados…</span>
              {[0, 1, 2, 3].map((i) => <CardSkeleton key={i} lines={4} />)}
            </div>
          ) : (
            <>
              {/* ── Certificados emitidos ──────────────────────────────── */}
              <section aria-labelledby="cert-emitidos">
                <h2 id="cert-emitidos" className="mb-3 text-lg font-semibold text-foreground">
                  Seus certificados
                </h2>

                {certificadosOrdenados.length === 0 ? (
                  <EmptyCard
                    icon={<Award size={24} aria-hidden="true" />}
                    title="Conclua uma trilha para emitir o primeiro certificado"
                    description="Certificado exige a trilha inteira concluída, a avaliação aprovada e os exercícios obrigatórios cumpridos. As trilhas abaixo mostram exatamente o que falta em cada uma."
                    action={
                      <Button
                        variant="primary"
                        iconStart={<GraduationCap size={16} />}
                        onClick={() => navigate('/academia')}
                      >
                        Ir para minhas trilhas
                      </Button>
                    }
                  />
                ) : (
                  <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {certificadosOrdenados.map((certificado) => {
                      const situacao = situacaoDo(certificado);
                      return (
                        <li key={certificado.id ?? certificado.codigo}>
                          <Card floating>
                            <Card.Header
                              title={certificado.trilha_titulo || certificado.trilha_id}
                              description={certificado.codigo}
                              action={<Badge tone={situacao.tom}>{situacao.texto}</Badge>}
                            />
                            <Card.Body>
                              <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                                <div>
                                  <dt className="text-xs uppercase tracking-wide texto-secundario-academia">Nota final</dt>
                                  <dd className="text-sm font-medium text-foreground">
                                    {typeof certificado.nota_final === 'number'
                                      ? `${certificado.nota_final}%`
                                      : 'Sem avaliação pontuada'}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="text-xs uppercase tracking-wide texto-secundario-academia">Emitido em</dt>
                                  <dd className="text-sm font-medium text-foreground">
                                    {formatDate(certificado.emitido_em) || '—'}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="text-xs uppercase tracking-wide texto-secundario-academia">Válido até</dt>
                                  <dd className="text-sm font-medium text-foreground">
                                    {formatDate(certificado.valido_ate) || '—'}
                                  </dd>
                                </div>
                              </dl>

                              {situacao.texto === 'Expirado' && (
                                <p className="mt-4 text-sm texto-secundario-academia">
                                  A validade institucional é de 12 meses. Refaça a trilha na versão
                                  atual do catálogo para emitir um certificado novo — o registro
                                  antigo continua aqui como histórico.
                                </p>
                              )}
                            </Card.Body>
                          </Card>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              {/* ── Elegibilidade das demais trilhas ───────────────────── */}
              {trilhasSemCertificado.length > 0 && (
                <section aria-labelledby="cert-elegibilidade">
                  <h2 id="cert-elegibilidade" className="mb-1 text-lg font-semibold text-foreground">
                    Trilhas sem certificado válido
                  </h2>
                  <p className="mb-3 text-sm texto-secundario-academia">
                    O que falta em cada trilha para você poder emitir o certificado. Trilha com
                    certificado vencido ou revogado volta para esta lista — é aqui que você emite
                    o novo.
                  </p>

                  <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {trilhasSemCertificado.map((trilha) => {
                      const eleg = elegibilidade(trilha.id);
                      const pendencias = eleg?.pendencias ?? [];
                      return (
                        <li key={trilha.id}>
                          <Card>
                            <Card.Header
                              title={trilha.titulo}
                              description={trilha.codigo}
                              action={
                                eleg?.elegivel
                                  ? <Badge tone="positive" icon={<ShieldCheck size={12} aria-hidden="true" />}>Elegível</Badge>
                                  : <Badge tone="attention">{`${pendencias.length} ${pendencias.length === 1 ? 'pendência' : 'pendências'}`}</Badge>
                              }
                            />
                            <Card.Body>
                              <BarraProgresso
                                valor={eleg?.progresso?.percentual ?? 0}
                                rotulo="Progresso na trilha"
                                concluidas={eleg?.progresso?.aulasConcluidas ?? 0}
                                total={eleg?.progresso?.totalAulas ?? 0}
                              />

                              {eleg?.elegivel ? (
                                <p className="mt-4 text-sm text-foreground">
                                  Tudo cumprido: aulas, avaliação e exercícios obrigatórios.
                                  {typeof eleg.notaFinal === 'number' && ` Nota final apurada: ${eleg.notaFinal}%.`}
                                </p>
                              ) : (
                                <div className="mt-4">
                                  <h3 className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide texto-secundario-academia">
                                    <ClipboardList size={14} aria-hidden="true" />
                                    O que falta
                                  </h3>
                                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-foreground">
                                    {pendencias.map((pendencia, indice) => (
                                      <li key={`${trilha.id}-pend-${pendencia.motivo}-${indice}`}>
                                        {pendencia.descricao}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </Card.Body>
                            <Card.Footer>
                              {eleg?.elegivel ? (
                                <Button
                                  variant="primary"
                                  iconStart={<Award size={16} />}
                                  loading={emitindo === trilha.id}
                                  loadingLabel="Emitindo certificado"
                                  onClick={() => aoEmitir(trilha)}
                                >
                                  Emitir certificado
                                </Button>
                              ) : (
                                <Button
                                  variant="secondary"
                                  iconStart={<GraduationCap size={16} />}
                                  onClick={() => {
                                    const proximo = eleg?.progresso?.proximoCursoId
                                      || trilha.cursosResolvidos?.[0]?.id;
                                    navigate(proximo ? `/academia/curso/${proximo}` : '/academia');
                                  }}
                                >
                                  Continuar a trilha
                                </Button>
                              )}
                            </Card.Footer>
                          </Card>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}
            </>
          )}
        </div>
      </PageLayout>
    </>
  );
};

export default AcademiaCertificadosPage;

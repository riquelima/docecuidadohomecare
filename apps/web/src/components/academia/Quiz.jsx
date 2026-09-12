/**
 * components/academia/Quiz.jsx — avaliação (quiz) de uma trilha.
 * ============================================================================
 * ACADEMIA-001.
 *
 * DECISÕES DE DESENHO REGISTRADAS
 * -------------------------------
 * 1. TODAS AS QUESTÕES NUMA LISTA ÚNICA — e não uma por vez. Três razões, nesta
 *    ordem: (a) a correção do sistema é do CONJUNTO — `corrigirAvaliacao`
 *    recebe todas as respostas e devolve uma nota; um fluxo "uma por vez"
 *    sugeriria feedback imediato por questão, que o motor não fornece e que
 *    mudaria a natureza da avaliação; (b) o aluno precisa poder VOLTAR e
 *    revisar antes de enviar — são 8 a 10 questões com no máximo 3 tentativas,
 *    e uma resposta trancada por engano custa caro; (c) a lista deixa visível
 *    o tamanho da tarefa, o que reduz abandono no meio. A justificativa
 *    também aparece na tela, no cabeçalho, para o aluno saber a regra ANTES de
 *    começar a responder.
 *
 * 2. AS ALTERNATIVAS SÃO EMBARALHADAS AQUI. O material auditado padronizou a
 *    resposta correta na posição "b" e instrui a embaralhar na aplicação — o
 *    catálogo registra isso explicitamente como responsabilidade da UI
 *    (`catalog/avaliacoes.js`), porque o gabarito precisa ser estável para o
 *    registro em `academia_avaliacao_tentativas`. Sem embaralhar, a avaliação
 *    inteira seria "marque sempre a segunda". O embaralhamento é
 *    DETERMINÍSTICO, semeado por `avaliacaoId + número da tentativa`: não usa
 *    `Math.random()`, então a ordem não muda a cada re-render (o que faria as
 *    alternativas dançarem enquanto o aluno responde), e muda entre tentativas.
 *    As RESPOSTAS trafegam por `id` de alternativa, nunca por posição — a
 *    ordem visual não tem efeito nenhum sobre a correção.
 *
 * 3. A ORDEM DAS QUESTÕES NÃO É EMBARALHADA. Ela é pedagógica no material de
 *    origem (do conceito ao caso), e trocá-la não protege nada.
 *
 * 4. A EXPLICAÇÃO APARECE SEMPRE — no acerto e no erro. É o que transforma a
 *    avaliação em aprendizado, e é o contrato do `assessmentEngine` (toda
 *    questão tem `explicacao` justamente por isso).
 *
 * 5. BLOQUEIO É TELA, NÃO BOTÃO DESABILITADO. Quem já foi aprovado ou estourou
 *    o limite de tentativas não vê um formulário morto: vê a mensagem que
 *    explica a situação e o que fazer a seguir. Formulário desabilitado sem
 *    explicação é o padrão que gera chamado.
 *
 * ONDE RENDERIZAR: este componente É um `Card`. O DS proíbe card dentro de
 * card (Cap. 5) — renderize-o como irmão dos demais cards da página.
 */
import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import {
  Alert, AlertDescription, AlertTitle, Badge, Button, Card, RadioGroup, RadioGroupItem,
} from '@/design-system';
import { cn } from '@/lib/utils';

/** Hash FNV-1a — semente estável a partir do id da avaliação + tentativa. */
const semear = (texto) => {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i += 1) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

/** mulberry32 — PRNG determinístico, suficiente para ordenar 4 alternativas. */
const geradorPseudoAleatorio = (sementeInicial) => {
  let estado = sementeInicial >>> 0;
  return () => {
    estado = (estado + 0x6D2B79F5) | 0;
    let t = Math.imul(estado ^ (estado >>> 15), 1 | estado);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** Fisher-Yates com aleatoriedade injetada (mantém a função testável). */
const embaralhar = (lista, aleatorio) => {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(aleatorio() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
};

/** Mensagem de bloqueio por motivo. `limite_atingido` diz o que fazer a seguir. */
const mensagemDeBloqueio = (motivo, avaliacao) => {
  if (motivo === 'ja_aprovado') {
    return {
      tone: 'positive',
      titulo: 'Você já foi aprovado nesta avaliação',
      texto: 'Não é preciso repetir. Se quiser revisar o conteúdo, as aulas continuam disponíveis na trilha.',
    };
  }
  if (motivo === 'limite_atingido') {
    return {
      tone: 'critical',
      titulo: 'Limite de tentativas atingido',
      texto: `Você usou as ${avaliacao?.tentativasMax ?? 3} tentativas desta avaliação. `
        + 'Procure o gestor da sua área para liberar uma nova tentativa após revisar o conteúdo.',
    };
  }
  return {
    tone: 'attention',
    titulo: 'Avaliação indisponível no momento',
    texto: 'Esta avaliação não está aberta para você agora. Procure o gestor da sua área.',
  };
};

/**
 * @param {object} props
 * @param {object} props.avaliacao — nó do catálogo (`schema.avaliacao`).
 * @param {Array<object>} [props.tentativasAnteriores] — tentativas já registradas
 *   desta avaliação (`tentativasDaAvaliacao` do motor).
 * @param {(respostas:Record<string,string>) => Promise<object>} props.onSubmeter
 *   — a página liga em `submeterAvaliacao(avaliacao.id, respostas)`.
 * @param {{bloqueado:boolean, motivo?:string, mensagem?:string}} [props.bloqueio]
 * @param {string} [props.className]
 */
export function Quiz({ avaliacao, tentativasAnteriores = [], onSubmeter, bloqueio, className }) {
  const [respostas, setRespostas] = useState({});
  const [correcao, setCorrecao] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState(null);
  const [bloqueioLocal, setBloqueioLocal] = useState(null);
  // Envios feitos nesta montagem: mantém "Tentativa N de M" honesta mesmo se a
  // página ainda não recarregou a lista de tentativas do backend.
  const [enviosLocais, setEnviosLocais] = useState(0);

  const usadas = Math.max(tentativasAnteriores?.length ?? 0, enviosLocais);
  const tentativaAtual = Math.min(usadas + 1, avaliacao?.tentativasMax ?? usadas + 1);

  /**
   * Alternativas embaralhadas de forma determinística (decisão 2). Depende do
   * número da tentativa: quem repete a avaliação não reencontra a mesma ordem.
   */
  const questoes = useMemo(() => {
    const originais = avaliacao?.questoes || [];
    if (originais.length === 0) return [];
    const aleatorio = geradorPseudoAleatorio(semear(`${avaliacao.id}:${tentativaAtual}`));
    return originais.map((questao) => ({
      ...questao,
      alternativas: embaralhar(questao.alternativas || [], aleatorio),
    }));
  }, [avaliacao, tentativaAtual]);

  /** Texto de cada alternativa por id — usado para exibir a correção. */
  const textoDaAlternativa = useMemo(() => {
    const mapa = {};
    (avaliacao?.questoes || []).forEach((questao) => {
      (questao.alternativas || []).forEach((alternativa) => {
        mapa[`${questao.id}:${alternativa.id}`] = alternativa.texto;
      });
    });
    return mapa;
  }, [avaliacao]);

  if (!avaliacao) return null;

  const faltando = questoes.filter((questao) => !respostas[questao.id]).length;
  const bloqueioVigente = (bloqueio?.bloqueado ? bloqueio : null) || bloqueioLocal;

  const responder = (questaoId, alternativaId) => {
    setRespostas((antes) => ({ ...antes, [questaoId]: alternativaId }));
  };

  const enviar = async (evento) => {
    evento.preventDefault();
    if (faltando > 0 || enviando || typeof onSubmeter !== 'function') return;

    setEnviando(true);
    setErroEnvio(null);
    try {
      const resultado = await onSubmeter(respostas);
      // O hook devolve `{ bloqueado:true, motivo }` OU `{ bloqueado:false,
      // correcao, tentativa }`. Aceitamos também a correção crua, para o caso
      // de a página corrigir por conta própria com `corrigirAvaliacao`.
      if (resultado?.bloqueado) {
        setBloqueioLocal({ bloqueado: true, motivo: resultado.motivo });
        return;
      }
      const corrigido = resultado?.correcao ?? (resultado?.questoes ? resultado : null);
      if (!corrigido) {
        setErroEnvio('A avaliação foi enviada, mas o resultado não voltou. Recarregue a página para conferir.');
        return;
      }
      setCorrecao(corrigido);
      setEnviosLocais((n) => n + 1);
    } catch (e) {
      setErroEnvio(e?.message || 'Não foi possível registrar suas respostas. Tente novamente.');
    } finally {
      setEnviando(false);
    }
  };

  const novaTentativa = () => {
    setCorrecao(null);
    setRespostas({});
    setErroEnvio(null);
  };

  const contadorTentativa = (
    <Badge tone="neutral">{`Tentativa ${tentativaAtual} de ${avaliacao.tentativasMax}`}</Badge>
  );

  // ── Bloqueado: mensagem no lugar do formulário (decisão 5) ────────────────
  if (bloqueioVigente) {
    const { tone, titulo, texto } = mensagemDeBloqueio(bloqueioVigente.motivo, avaliacao);
    return (
      <Card className={cn('flex flex-col', className)}>
        <Card.Header title={avaliacao.titulo} description={avaliacao.codigo} action={contadorTentativa} />
        <Card.Body>
          <Alert tone={tone}>
            <AlertTitle>{titulo}</AlertTitle>
            <AlertDescription>{bloqueioVigente.mensagem || texto}</AlertDescription>
          </Alert>
        </Card.Body>
      </Card>
    );
  }

  // ── Corrigido: nota + feedback questão a questão ──────────────────────────
  if (correcao) {
    const aprovado = Boolean(correcao.aprovado);
    const podeRepetir = !aprovado && usadas < avaliacao.tentativasMax;

    return (
      <Card className={cn('flex flex-col', className)}>
        <Card.Header title={avaliacao.titulo} description={avaliacao.codigo} action={contadorTentativa} />

        <Card.Body className="space-y-4">
          <Alert tone={aprovado ? 'positive' : 'critical'}>
            <AlertTitle>{aprovado ? 'Aprovado' : 'Não aprovado'}</AlertTitle>
            <AlertDescription>
              {`Nota ${correcao.nota} de 100 (${correcao.acertos} de ${correcao.total} questões). `
                + `Nota mínima para aprovação: ${correcao.notaMinima ?? avaliacao.notaMinima}.`}
            </AlertDescription>
          </Alert>

          <ol className="space-y-4">
            {(correcao.questoes || []).map((resultado, i) => {
              const acertou = Boolean(resultado.acertou);
              const IconeResultado = acertou ? CheckCircle2 : XCircle;
              const respondidaTexto = textoDaAlternativa[`${resultado.questaoId}:${resultado.respondida}`];
              const corretaTexto = textoDaAlternativa[`${resultado.questaoId}:${resultado.correta}`];

              return (
                <li key={resultado.questaoId} className="rounded-ds-card border border-ds-card-border p-3">
                  <div className="flex items-start gap-2">
                    <IconeResultado
                      size={16}
                      aria-hidden="true"
                      className={cn('mt-0.5 shrink-0', acertou ? 'text-ds-badge-positive-fg' : 'text-ds-badge-critical-fg')}
                    />
                    <div className="min-w-0 flex-1 space-y-2">
                      <p className="text-sm font-medium text-ds-card-title">
                        <span className="texto-secundario-academia">{`${i + 1}. `}</span>
                        {resultado.enunciado}
                        <span className="sr-only">{acertou ? ' — resposta correta' : ' — resposta incorreta'}</span>
                      </p>

                      <p className="text-sm texto-secundario-academia">
                        <span className="font-medium">Sua resposta: </span>
                        {resultado.naoRespondida ? 'não respondida' : (respondidaTexto || resultado.respondida)}
                      </p>

                      {!acertou ? (
                        <p className="text-sm text-foreground">
                          <span className="font-medium">Resposta correta: </span>
                          {corretaTexto || resultado.correta}
                        </p>
                      ) : null}

                      {/* Feedback pedagógico: aparece acertando ou errando. */}
                      {resultado.explicacao ? (
                        <p className="rounded-ds-sm bg-muted/50 p-2 text-sm leading-relaxed text-foreground">
                          {resultado.explicacao}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>

          {podeRepetir ? (
            <div className="flex justify-end">
              <Button variant="secondary" onClick={novaTentativa}>Fazer nova tentativa</Button>
            </div>
          ) : null}
        </Card.Body>
      </Card>
    );
  }

  // ── Formulário ────────────────────────────────────────────────────────────
  return (
    <Card className={cn('flex flex-col', className)}>
      <Card.Header title={avaliacao.titulo} description={avaliacao.codigo} action={contadorTentativa} />

      <Card.Body>
        {/* A regra da avaliação vem ANTES da primeira questão (decisão 1). */}
        <p className="text-sm texto-secundario-academia">
          {`Todas as ${questoes.length} questões aparecem juntas: você pode revisar e mudar suas `
            + 'respostas antes de enviar, porque a correção considera o conjunto e só acontece no envio. '
            + `São ${avaliacao.tentativasMax} tentativas no total e a aprovação exige nota ${avaliacao.notaMinima}.`}
        </p>

        {erroEnvio ? (
          <Alert tone="critical" className="mt-4">
            <AlertTitle>Não foi possível enviar</AlertTitle>
            <AlertDescription>{erroEnvio}</AlertDescription>
          </Alert>
        ) : null}

        <form onSubmit={enviar} className="mt-4 space-y-6">
          {questoes.map((questao, i) => {
            const idLegenda = `${questao.id}-enunciado`;
            return (
              <fieldset key={questao.id} className="border-0 p-0">
                <legend id={idLegenda} className="mb-2 text-sm font-medium text-ds-card-title">
                  <span className="texto-secundario-academia">{`${i + 1}. `}</span>
                  {questao.enunciado}
                </legend>

                <RadioGroup
                  value={respostas[questao.id] || ''}
                  onValueChange={(valor) => responder(questao.id, valor)}
                  aria-labelledby={idLegenda}
                  className="flex flex-col gap-1"
                >
                  {questao.alternativas.map((alternativa) => {
                    const idItem = `${questao.id}-${alternativa.id}`;
                    return (
                      // O rótulo ENVOLVE o controle e ainda declara `htmlFor`:
                      // a linha inteira vira alvo de clique (alvo de toque
                      // decente no celular) e a associação fica explícita para
                      // o leitor de tela, sem depender só do aninhamento.
                      <label
                        key={alternativa.id}
                        htmlFor={idItem}
                        className="flex cursor-pointer items-start gap-2 rounded-ds-sm p-2 text-sm text-foreground hover:bg-muted/50"
                      >
                        <RadioGroupItem id={idItem} value={alternativa.id} className="mt-0.5 shrink-0" />
                        <span>{alternativa.texto}</span>
                      </label>
                    );
                  })}
                </RadioGroup>
              </fieldset>
            );
          })}

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-ds-card-border pt-4">
            {faltando > 0 ? (
              <p className="flex items-center gap-1.5 text-xs text-ds-badge-attention-fg">
                <AlertTriangle size={14} aria-hidden="true" />
                {`Faltam ${faltando} ${faltando === 1 ? 'questão' : 'questões'}`}
              </p>
            ) : null}
            <Button
              type="submit"
              variant="primary"
              loading={enviando}
              loadingLabel="Enviando"
              disabled={faltando > 0}
              disabledReason={faltando > 0 ? `Responda as ${faltando} questões que faltam para enviar.` : undefined}
            >
              Enviar respostas
            </Button>
          </div>
        </form>
      </Card.Body>
    </Card>
  );
}

export default Quiz;

/**
 * WorkspaceSidebar — coluna lateral persistente (independente da aba
 * ativa): área de Alertas (separada da Timeline, diretriz da Fase B) +
 * Atividade recente (preview da Timeline, itens clicáveis).
 *
 * Alertas — MVP intencionalmente enxuto: só sinaliza o que já é possível
 * derivar de dados reais hoje (sem cobertura hoje / sem plano vigente).
 * Não fabrica alertas de "documento vencendo" ou "pagamento atrasado"
 * porque não existe hoje campo de validade em anexos nem um motor de
 * inadimplência consultável por paciente — isso fica documentado como
 * pendência no relatório final, não implementado aqui.
 *
 * Fase B.1 (homologação e correções, 2026-07-14):
 *  - achado #1: o atendimento de hoje não é mais buscado aqui — vem por
 *    prop (`atendimentoHoje`), a mesma busca única feita em
 *    `PacienteWorkspacePage` e compartilhada com `WorkspaceKpiStrip`.
 *  - achado #2: a sidebar deixou de usar `hidden lg:flex` (ficava
 *    inacessível abaixo de 1024px) — agora empilha abaixo do conteúdo
 *    principal em telas menores (largura cheia) e vira coluna lateral fixa
 *    a partir do breakpoint `lg`, sem alterar a estrutura da página.
 *  - achado #3: falha real ao buscar plano vigente/timeline agora mostra
 *    "Falha ao carregar" com retry, em vez de aparecer como "nenhum
 *    alerta"/"sem atividade" (o que escondia o problema).
 *  - achado #4: item clicável de Atividade Recente ganhou
 *    `focus-visible:ring`, consistente com o resto do design system.
 *
 * Funil progressivo (Gate 5, 2026-07-16): decisão arquitetural anterior
 * MANTIDA (ver docs/architecture/JORNADA_PACIENTE.md — a criação de um novo
 * status de Paciente/"Implantação Pendente" foi explicitamente rejeitada).
 * `ATIVACAO_CONTRATO` e a geração de Escala continuam byte-a-byte iguais —
 * nenhuma trava nova. O que este achado adiciona é só um indicador VISUAL,
 * agregando o mesmo checklist que `WizardConfiguracaoOperacional` cobre
 * (Modalidade, Escala Padrão, Plano Assistencial, Financeiro), substituindo
 * o antigo alerta isolado "Nenhum plano assistencial vigente" — que
 * sinalizava só uma fração do checklist e nunca oferecia uma ação para
 * resolver.
 *
 * Revisão 2026-07-16 (feedback de homologação): Financeiro entrou no
 * checklist como confirmação (existência de `config_faturamento` para o
 * Contrato — o registro nasce sozinho na Ativação, então isto só cobre o
 * caso raro de ele não ter sido criado). "Documentos" NÃO entrou — o schema
 * de anexos (`useDocumentosArquivos.TIPOS_DOCUMENTO_ANEXO`) não tem nenhum
 * conceito de "tipo obrigatório por modalidade/paciente" hoje. Fabricar um
 * proxy (ex.: "tem pelo menos 1 anexo") daria falso positivo/negativo — um
 * paciente pode legitimamente não precisar de nenhum documento, e outro
 * pode ter 1 anexo irrelevante e faltar o RG. Fica registrado como pendência
 * real em `docs/crm/anexos/FUNIL_COMERCIAL_GATES.md`, não implementado
 * aqui até existir uma modelagem de "documento obrigatório".
 */
import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, Skeleton } from '@/design-system';
import { CARD_ACENTO, CARD_ACENTO_TONS, CARD_TOM_GENERICO } from '@/design-system/primitives/Card/Card.classes.js';
import { AlertTriangle, CheckCircle2, History, RotateCw } from 'lucide-react';
import { planos as planosSvc, contratos as contratosSvc } from '@/services/contratosService'; // A0.3: DAL
import { escalasPadrao as escalasSvc } from '@/services/escalasService'; // A0.3: DAL
import { configFaturamento as cfSvc } from '@/services/financeiroService'; // A0.3: DAL
import { listarPorEntidade } from '@/services/timelineService'; // A0.3: DAL
import { abrirConfiguracaoOperacional } from '@/lib/pacienteWizards';
import { rotaDoEvento } from './timelineNav';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const FalhaInline = ({ onRetry }) => (
  <button
    type="button"
    onClick={onRetry}
    className="flex items-center gap-1 text-xs text-destructive hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded"
  >
    <RotateCw className="h-3 w-3" /> Falha ao carregar — tentar novamente
  </button>
);

const WorkspaceSidebar = ({ paciente, atendimentoHoje, onRetryAtendimentoHoje }) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(false);
  const [planosVigentes, setPlanosVigentes] = useState([]);
  const [atividade, setAtividade] = useState([]);
  const [escalaPadrao, setEscalaPadrao] = useState(null);
  const [temContrato, setTemContrato] = useState(false);
  const [configFinanceira, setConfigFinanceira] = useState(null);

  const carregar = useCallback(async () => {
    setLoading(true);
    setErro(false);
    try {
      const [planos, eventos, escala, contratosDoPaciente] = await Promise.all([
        planosSvc.listar({ filter: `paciente_id = "${paciente.id}" && status = "vigente"` }),
        listarPorEntidade('paciente', paciente.id, { limite: 5 }),
        // Gate 5: existência (não conteúdo) da Escala Padrão — 404 do
        // PocketBase quando não existe é o caso esperado, não uma falha real
        // (por isso `.catch(() => null)`, sem entrar no `erro` geral do bloco).
        escalasSvc.buscarPorPaciente(paciente.id).catch(() => null),
        // Mesmo padrão de `WizardConfiguracaoOperacional`: Contrato é a âncora
        // do Financeiro (config_faturamento é por contrato_id, não por
        // paciente_id).
        contratosSvc.listar({ filter: `paciente_id = "${paciente.id}"`, sort: '-created' }).catch(() => []),
      ]);
      setPlanosVigentes(planos);
      setAtividade(eventos);
      setEscalaPadrao(escala);
      const contratoAtual = contratosDoPaciente[0] || null;
      setTemContrato(!!contratoAtual);
      if (contratoAtual) {
        const cfs = await cfSvc.listar({ filter: `contrato_id = "${contratoAtual.id}"` }).catch(() => []);
        setConfigFinanceira(cfs[0] || null);
      } else {
        setConfigFinanceira(null);
      }
    } catch (e) {
      console.error('[WorkspaceSidebar]', e);
      setErro(true);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paciente.id]);

  useEffect(() => { carregar(); }, [carregar]);

  // Alertas combinam esta busca local (plano vigente) com o atendimento de
  // hoje recebido por prop — cada fonte com seu próprio status de erro,
  // para não esconder uma falha atrás da outra.
  const alertas = [];
  if (atendimentoHoje?.status === 'erro') {
    alertas.push({ id: 'erro-atendimento-hoje', erro: true, texto: 'Não foi possível verificar a escala de hoje.' });
  } else if (atendimentoHoje?.status === 'sucesso') {
    if (!atendimentoHoje.dados) {
      alertas.push({ id: 'sem-escala-hoje', texto: 'Nenhuma escala gerada para hoje.' });
    } else if (!atendimentoHoje.dados.cuidadora_diurno_id && !atendimentoHoje.dados.cuidadora_noturno_id) {
      alertas.push({ id: 'sem-cobertura-hoje', texto: 'Atendimento de hoje está sem profissional escalado.' });
    }
  }
  // Gate 5 (funil progressivo, 2026-07-16) — indicador não-bloqueante,
  // agregando o checklist do `WizardConfiguracaoOperacional` (Modalidade /
  // Escala Padrão / Plano Assistencial / Financeiro). Financeiro só entra
  // como pendência no caso raro de já existir Contrato mas o
  // `config_faturamento` ainda não ter sido criado (ele nasce sozinho na
  // Ativação — isto é confirmação, não uma etapa manual). Documentos fica de
  // fora: não há hoje conceito de "documento obrigatório" no schema de
  // anexos para derivar um sinal real (ver nota no topo do arquivo e
  // docs/crm/anexos/FUNIL_COMERCIAL_GATES.md).
  if (!loading && !erro) {
    const pendencias = [];
    if (!paciente.tipo_atendimento) pendencias.push('modalidade de atendimento');
    if (!escalaPadrao) pendencias.push('escala padrão');
    if (!planosVigentes?.length) pendencias.push('plano assistencial');
    if (temContrato && !configFinanceira) pendencias.push('configuração financeira');
    if (pendencias.length) {
      alertas.push({
        id: 'config-operacional-pendente',
        texto: `Configuração operacional pendente: falta ${pendencias.join(', ')}.`,
        acao: { label: 'Concluir configuração', onClick: () => abrirConfiguracaoOperacional(paciente) },
      });
    }
  }

  const carregandoAlertas = loading || atendimentoHoje?.status === 'carregando';

  return (
    <aside className="flex flex-col w-full lg:w-72 lg:shrink-0 gap-4">
      <Card className={`p-3 ${CARD_ACENTO} ${CARD_ACENTO_TONS.attention}`}>
        <div className="flex items-center gap-1.5 mb-2 text-muted-foreground">
          <AlertTriangle className="h-3.5 w-3.5" />
          <span className="text-xs font-medium">Alertas</span>
        </div>
        {carregandoAlertas ? (
          <Skeleton delay={0} className="h-10 w-full" />
        ) : erro ? (
          <FalhaInline onRetry={carregar} />
        ) : alertas.length ? (
          <ul className="space-y-1.5">
            {alertas.map((a) => (
              <li key={a.id} className={`text-xs flex items-start gap-1.5 ${a.erro ? 'text-destructive' : 'text-ds-badge-attention-fg'}`}>
                <AlertTriangle className="h-3 w-3 mt-0.5 shrink-0" />
                <span>{a.texto}</span>
                {a.erro && onRetryAtendimentoHoje && (
                  <button
                    type="button"
                    onClick={onRetryAtendimentoHoje}
                    className="underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded"
                  >
                    tentar de novo
                  </button>
                )}
                {a.acao && (
                  <button
                    type="button"
                    onClick={a.acao.onClick}
                    className="underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded"
                  >
                    {a.acao.label}
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-ds-badge-positive-fg" /> Nenhum alerta no momento.
          </p>
        )}
      </Card>

      <Card className={`p-3 flex-1 overflow-y-auto ${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]}`}>
        <div className="flex items-center gap-1.5 mb-2 text-muted-foreground">
          <History className="h-3.5 w-3.5" />
          <span className="text-xs font-medium">Atividade Recente</span>
        </div>
        {loading ? (
          <Skeleton delay={0} className="h-20 w-full" />
        ) : erro ? (
          <FalhaInline onRetry={carregar} />
        ) : atividade.length ? (
          <ul className="space-y-2">
            {atividade.map((ev) => {
              const rota = rotaDoEvento(ev);
              return (
                <li key={ev.id}>
                  <button
                    type="button"
                    disabled={!rota}
                    onClick={rota ? () => navigate(rota) : undefined}
                    className={`w-full text-left text-xs rounded ${rota ? 'text-foreground hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2' : 'text-muted-foreground cursor-default'}`}
                  >
                    <span className="block">{ev.event_type}</span>
                    <span className="block text-muted-foreground">
                      {ev.created ? format(new Date(ev.created), "dd/MM 'às' HH:mm", { locale: ptBR }) : ''}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">Sem atividade registrada ainda.</p>
        )}
      </Card>
    </aside>
  );
};

export default WorkspaceSidebar;

/**
 * AcademiaAdminPage.jsx — Administração da Academia (rota `/academia/admin`).
 * ============================================================================
 * ACADEMIA-001.
 *
 * DECISÕES DE DESENHO REGISTRADAS
 * -------------------------------
 * 1. O CATÁLOGO É CÓDIGO; O BANCO GUARDA SÓ O STATUS EDITORIAL. Esta tela não
 *    edita o texto de uma aula, e isso é dito em voz alta na primeira aba, não
 *    escondido. Trilhas, cursos, aulas, exercícios e avaliações vivem em
 *    `lib/academy/catalog/` — versionados em git, revisados em pull request,
 *    validados na carga do módulo. O que `academia_conteudo_status` guarda é
 *    o CICLO DE VIDA de cada conteúdo (publicar, despublicar, marcar como
 *    desatualizado) e a fila de revisão. Quem administra precisa saber disso
 *    antes de procurar um campo de formulário que não existe — por isso o
 *    `Alert tone="info"` abre a aba de Conteúdo em vez de virar nota de rodapé.
 *
 * 2. STATUS EFETIVO = OVERRIDE ?? CATÁLOGO, e a tabela mostra QUAL DOS DOIS
 *    está valendo. Um status que veio do banco é marcado como "override"; sem
 *    registro, vale o padrão do catálogo. Mostrar só o número final esconderia
 *    a diferença entre "está publicado porque o código diz" e "está publicado
 *    porque alguém publicou daqui" — que é exatamente a informação que um
 *    administrador precisa antes de mexer.
 *
 * 3. GUARD DE PERFIL REDUNDANTE E PROPOSITAL. A rota já é protegida fora daqui,
 *    mas a página verifica `perfil === 'admin'` antes de disparar qualquer
 *    consulta. Duas defesas: se o guard de rota regredir, esta tela não faz
 *    requisição de progresso de equipe nem renderiza dado de ninguém — mostra
 *    um `EmptyCard` explicando a restrição. O backend também recusaria (as
 *    regras da migration 228/229 são "dono ou admin"), mas depender só da
 *    recusa do servidor produziria uma tela cheia de erro em vez de uma tela
 *    honesta.
 *
 * 4. CADA ABA CARREGA O SEU PRÓPRIO RECURSO, COM O SEU PRÓPRIO ERRO. `useRecurso`
 *    isola carregamento/erro/recarga por consulta e só dispara quando a aba
 *    está aberta. Uma falha em `listarDaEquipe` (a consulta mais pesada e a
 *    mais sujeita a regra de acesso) não pode derrubar a fila de revisão nem a
 *    aba de conteúdo — cada bloco mostra o seu próprio `Alert` com "tentar
 *    novamente". A recarga ao reabrir a aba é intencional: status editorial é
 *    dado que muda por ação de outra pessoa, e ver a versão de cinco minutos
 *    atrás seria pior do que uma consulta a mais.
 *
 * 5. NENHUM UPLOAD DE BINÁRIO AQUI. `academia_assets.arquivo` é campo `file` do
 *    PocketBase — o binário vai para `pb_data/storage`, o banco guarda só
 *    metadados. Esta tela cadastra metadados e oferece `url_externa` como
 *    caminho alternativo (vídeo hospedado fora). Um formulário de upload
 *    exigiria `FormData`, limite de 500 MB por arquivo e barra de progresso;
 *    fingir que o campo de texto envia o vídeo seria mentira. O `Alert` da aba
 *    diz isso literalmente.
 *
 * 6. O QUE FALTA GRAVAR É TÃO IMPORTANTE QUANTO O QUE JÁ EXISTE. A lista de
 *    `videoCodigo` referenciados pelo catálogo sem asset publicado é derivada
 *    na hora (`AULAS` × assets) e aparece com o total em destaque, marcada
 *    como `READY_FOR_RECORDING`. É o estado real da produção audiovisual — o
 *    mesmo que o player mostra ao aluno como "roteiro pronto, gravação
 *    pendente" em vez de um player quebrado.
 *
 * 7. AQUI SÓ HÁ DADO DE COLABORADOR. A aba de progresso da equipe lê
 *    `academia_progresso` e `academia_certificados`, que são registros de
 *    treinamento de quem opera o sistema. Nenhuma consulta desta página toca
 *    em paciente, contrato, plantão ou prontuário, e nenhum exemplo desta tela
 *    usa dado de paciente.
 *
 * 8. O DENOMINADOR DO PERCENTUAL É EXPLÍCITO. "60% de progresso" só significa
 *    algo se estiver claro "de quê". Com filtro de trilha, o denominador é o
 *    total de aulas daquela trilha; sem filtro, é o total de aulas das trilhas
 *    do PERFIL do colaborador (um cuidador não é medido pelas aulas do
 *    financeiro). Quando não dá para determinar o perfil, a barra não é
 *    desenhada e a célula diz "sem base de cálculo" — melhor um traço honesto
 *    que um percentual inventado.
 *
 * RESSALVA CONHECIDA — contagem de certificados válidos:
 *    ACAD-QA-003 (filtro por `status = "valido"`, valor que não existe no
 *    vocabulário da collection) FOI CORRIGIDO em `academiaService.js`: o filtro
 *    é `"vigente"`. Permanece uma limitação declarada: nenhuma rotina grava
 *    `expirado` quando a validade de 12 meses vence, então o KPI conta como
 *    vigente um certificado já vencido pela data. A aba "Progresso da equipe"
 *    não tem esse viés — ela avalia a vigência REAL sobre a lista devolvida por
 *    `certificados.listarTodos()`. O KPI declara de onde veio o número em vez
 *    de esconder a divergência.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useNavigate } from 'react-router-dom';
import {
  Settings, RefreshCw, ShieldAlert, BookOpen, Film, Users, ClipboardCheck,
  ExternalLink, CheckCircle2, AlertTriangle, Save, X, PlusCircle, Pencil,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  Alert, AlertTitle, AlertDescription, Badge, Button, Card, CardSkeleton, Checkbox,
  EmptyCard, Field, Input, KpiCard, SearchInput, Select, Textarea,
} from '@/design-system';
import PageLayout from '@/components/PageLayout';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { BaseTable } from '@/components/ui/BaseTable';
import { TableEmptyState } from '@/components/ui/TableEmptyState';
import { TableLoading } from '@/components/ui/TableLoading';
import { BarraProgresso } from '@/components/academia';
import * as academiaSvc from '@/services/academiaService';
import { VERSAO_CATALOGO } from '@/hooks/useAcademia';
import {
  TRILHAS, CURSOS, AULAS, AULAS_POR_ID, CURSOS_POR_ID, FEATURES,
  estatisticasCatalogo, STATUS_CONTEUDO,
} from '@/lib/academy';
import { formatDate, formatDateTime } from '@/lib/formatters';

/* ══════════════════════════════════════════════════════════════════════════
 * Vocabulário local
 *
 * Os valores crus (`draft`, `ready_for_recording`) são o contrato do banco e
 * NÃO são traduzidos no dado — só na apresentação. `READY_FOR_RECORDING` é a
 * única exceção deliberada: aparece em maiúsculas, como termo técnico, porque
 * é assim que a produção audiovisual o chama e é o rótulo pedido no briefing.
 * ═════════════════════════════════════════════════════════════════════════ */

const STATUS_EDITORIAL = Object.values(STATUS_CONTEUDO);

const ROTULO_STATUS = {
  draft: 'Rascunho',
  review: 'Em revisão',
  published: 'Publicado',
  outdated: 'Desatualizado',
  archived: 'Arquivado',
};

const TOM_STATUS = {
  draft: 'neutral',
  review: 'info',
  published: 'positive',
  outdated: 'attention',
  archived: 'neutral',
};

const TIPOS_ASSET = [
  { valor: 'video', rotulo: 'Vídeo' },
  { valor: 'material', rotulo: 'Material de apoio' },
  { valor: 'screenshot', rotulo: 'Captura de tela' },
  { valor: 'audio', rotulo: 'Áudio' },
];

const STATUS_ASSET = [
  { valor: 'ready_for_recording', rotulo: 'READY_FOR_RECORDING', tom: 'attention' },
  { valor: 'em_producao', rotulo: 'Em produção', tom: 'info' },
  { valor: 'publicado', rotulo: 'Publicado', tom: 'positive' },
  { valor: 'arquivado', rotulo: 'Arquivado', tom: 'neutral' },
];

const ROTULO_STATUS_ASSET = Object.fromEntries(STATUS_ASSET.map((s) => [s.valor, s.rotulo]));
const TOM_STATUS_ASSET = Object.fromEntries(STATUS_ASSET.map((s) => [s.valor, s.tom]));

const TOM_STATUS_CERTIFICADO = { vigente: 'positive', expirado: 'attention', revogado: 'critical' };

/** Segundos → "8min 30s". Zero/ausente vira travessão: duração desconhecida
 *  não é "0 segundos". */
const formatarDuracao = (segundos) => {
  const total = Number(segundos) || 0;
  if (total <= 0) return '—';
  const min = Math.floor(total / 60);
  const seg = total % 60;
  if (min === 0) return `${seg}s`;
  return seg === 0 ? `${min}min` : `${min}min ${seg}s`;
};

/** Bytes → "48,2 MB". Mesma regra do travessão acima. */
const formatarTamanho = (bytes) => {
  const total = Number(bytes) || 0;
  if (total <= 0) return '—';
  const unidades = ['B', 'KB', 'MB', 'GB'];
  let valor = total;
  let i = 0;
  while (valor >= 1024 && i < unidades.length - 1) { valor /= 1024; i += 1; }
  return `${valor.toFixed(i === 0 ? 0 : 1).replace('.', ',')} ${unidades[i]}`;
};

/** Campo `json` do PocketBase chega como array, string ou null. */
const comoLista = (valor) => {
  if (Array.isArray(valor)) return valor;
  if (typeof valor === 'string' && valor.trim()) {
    try {
      const lido = JSON.parse(valor);
      return Array.isArray(lido) ? lido : [];
    } catch { return []; }
  }
  return [];
};

const rotuloDaFeature = (id) => FEATURES[id]?.titulo || id;

/** Aulas de um curso, achatadas — o catálogo guarda módulo entre curso e aula. */
const aulasDoCursoCatalogo = (curso) => (curso?.modulos || []).flatMap((m) => m.aulas || []);

/** Total de aulas de uma trilha (denominador do percentual quando há filtro). */
const totalAulasDaTrilha = (trilhaId) => {
  const trilha = TRILHAS.find((t) => t.id === trilhaId);
  if (!trilha) return 0;
  return trilha.cursos.reduce((soma, cursoId) => soma + (CURSOS_POR_ID[cursoId]?.totalAulas || 0), 0);
};

/**
 * Total de aulas DISTINTAS das trilhas de um perfil — denominador padrão do
 * progresso da equipe (decisão 8 do cabeçalho). Distintas porque a trilha de
 * Onboarding é oferecida a todos os perfis e seus cursos se repetem entre
 * trilhas; contar duas vezes inflaria o denominador e afundaria o percentual.
 */
const totalAulasDoPerfil = (perfil) => {
  if (!perfil) return 0;
  const ids = new Set();
  TRILHAS.filter((t) => t.perfis.includes(perfil)).forEach((t) => {
    t.cursos.forEach((cursoId) => {
      aulasDoCursoCatalogo(CURSOS_POR_ID[cursoId]).forEach((a) => ids.add(a.id));
    });
  });
  return ids.size;
};

/* ══════════════════════════════════════════════════════════════════════════
 * useRecurso — carregamento isolado por consulta (decisão 4 do cabeçalho)
 *
 * Não é um cache nem um substituto de `useAcademia`: é o mínimo para que cada
 * aba tenha o SEU `carregando`, o SEU `erro` e o SEU `recarregar`, sem que uma
 * consulta que falha apague as outras da tela. `ativo` adia a consulta até a
 * aba ser aberta — a página não dispara seis requisições no primeiro render.
 * ═════════════════════════════════════════════════════════════════════════ */
const useRecurso = (carregador, ativo = true) => {
  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(null);
  const [ciclo, setCiclo] = useState(0);

  const recarregar = useCallback(() => setCiclo((n) => n + 1), []);

  useEffect(() => {
    if (!ativo) return undefined;
    let vivo = true;
    setCarregando(true);
    setErro(null);
    Promise.resolve()
      .then(() => carregador())
      .then((resultado) => {
        if (!vivo) return;
        setDados(resultado);
        setCarregando(false);
      })
      .catch((falha) => {
        if (!vivo) return;
        setErro(falha);
        setCarregando(false);
      });
    return () => { vivo = false; };
  }, [ativo, ciclo, carregador]);

  return { dados, carregando, erro, recarregar };
};

/** Bloco de erro padrão de uma aba — sempre com o caminho de recuperação. */
const BlocoErro = ({ titulo, descricao, aoTentarNovamente }) => (
  <Alert tone="critical">
    <AlertTitle>{titulo}</AlertTitle>
    <AlertDescription>{descricao}</AlertDescription>
    <div className="mt-3">
      <Button variant="secondary" iconStart={<RefreshCw size={16} />} onClick={aoTentarNovamente}>
        Tentar novamente
      </Button>
    </div>
  </Alert>
);

/** Estado inicial do formulário de asset — também é o "limpar". */
const ASSET_VAZIO = Object.freeze({
  id: null,
  codigo: '',
  titulo: '',
  tipo: 'video',
  url_externa: '',
  duracao_segundos: '',
  versao: '1',
  status: 'ready_for_recording',
});

const AcademiaAdminPage = () => {
  /**
   * Perfil lido do serviço, não de `useAcademia()`: esta tela não precisa do
   * progresso do próprio administrador, e montar o estado do aluno inteiro só
   * para descobrir um papel seria carregar seis consultas à toa.
   */
  const perfil = academiaSvc.usuarioAtualPerfil();
  const ehAdmin = perfil === 'admin';
  const navegar = useNavigate();

  const [aba, setAba] = useState('conteudo');

  // ── Aba 1: conteúdo ──────────────────────────────────────────────────────
  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('todos');
  const [formRevisao, setFormRevisao] = useState(null); // { id, motivo, features[] }
  const [emOperacao, setEmOperacao] = useState(null);   // id do conteúdo/asset em ação

  // ── Aba 2: assets ────────────────────────────────────────────────────────
  const [formAsset, setFormAsset] = useState(ASSET_VAZIO);
  const [salvandoAsset, setSalvandoAsset] = useState(false);

  // ── Aba 3: equipe ────────────────────────────────────────────────────────
  const [filtroTrilha, setFiltroTrilha] = useState('todas');
  const [ordem, setOrdem] = useState({ campo: 'percentual', direcao: 'desc' });

  // ── Consultas (uma por bloco, disparadas só com a aba aberta) ────────────
  const carregarResumo = useCallback(() => academiaSvc.estatisticas.resumo(), []);
  const carregarStatus = useCallback(() => academiaSvc.conteudoStatus.listar(), []);
  const carregarAssets = useCallback(() => academiaSvc.assets.listarTodos(), []);
  const carregarCertificados = useCallback(() => academiaSvc.certificados.listarTodos(), []);
  const carregarRevisao = useCallback(() => academiaSvc.conteudoStatus.listarPendentesDeRevisao(), []);
  // O filtro de trilha vai para a CONSULTA, não para o `filter` do array: a DAL
  // limita a 500 registros, e filtrar depois de truncar mostraria uma trilha
  // pela metade sem avisar.
  const carregarProgresso = useCallback(
    () => academiaSvc.progresso.listarDaEquipe(filtroTrilha === 'todas' ? {} : { trilhaId: filtroTrilha }),
    [filtroTrilha],
  );

  const resumo = useRecurso(carregarResumo, ehAdmin);
  const status = useRecurso(carregarStatus, ehAdmin && aba === 'conteudo');
  const assets = useRecurso(carregarAssets, ehAdmin && aba === 'assets');
  const progressoEquipe = useRecurso(carregarProgresso, ehAdmin && aba === 'equipe');
  const certificados = useRecurso(carregarCertificados, ehAdmin && aba === 'equipe');
  const revisao = useRecurso(carregarRevisao, ehAdmin && aba === 'revisao');

  const catalogo = useMemo(() => estatisticasCatalogo(), []);

  /* ── Aba 1: catálogo + override editorial ───────────────────────────── */

  const overridePorConteudo = useMemo(() => {
    const mapa = {};
    (status.dados || []).forEach((registro) => { mapa[registro.conteudo_id] = registro; });
    return mapa;
  }, [status.dados]);

  /**
   * Linhas da aba de conteúdo: cursos e aulas do catálogo em código.
   * As features de um CURSO são a união das features das suas aulas — o
   * catálogo declara feature na aula, que é onde a funcionalidade é ensinada.
   */
  const itensDoCatalogo = useMemo(() => ([
    ...CURSOS.map((curso) => ({
      id: curso.id,
      codigo: curso.codigo,
      titulo: curso.titulo,
      tipo: 'curso',
      contexto: `${curso.totalAulas} aulas · ${curso.duracaoMin}min`,
      statusCatalogo: curso.status,
      features: [...new Set(aulasDoCursoCatalogo(curso).flatMap((a) => a.features || []))],
    })),
    ...AULAS.map((aula) => ({
      id: aula.id,
      codigo: null,
      titulo: aula.titulo,
      tipo: 'aula',
      contexto: CURSOS_POR_ID[aula.cursoId]?.codigo || aula.cursoId,
      statusCatalogo: aula.status,
      features: aula.features || [],
    })),
  ]), []);

  const itensFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return itensDoCatalogo.filter((item) => {
      const efetivo = overridePorConteudo[item.id]?.status || item.statusCatalogo;
      if (filtroStatus !== 'todos' && efetivo !== filtroStatus) return false;
      if (!termo) return true;
      // A busca também alcança código/ID: quem administra conhece o conteúdo
      // por `aula.fin.conciliacao` tanto quanto pelo título.
      return item.titulo.toLowerCase().includes(termo)
        || item.id.toLowerCase().includes(termo)
        || String(item.codigo || '').toLowerCase().includes(termo);
    });
  }, [itensDoCatalogo, overridePorConteudo, filtroStatus, busca]);

  /* ── Aba 2: assets × vídeos referenciados pelo catálogo ─────────────── */

  const { listaAssets, videosPendentes } = useMemo(() => {
    const lista = assets.dados || [];
    const publicados = new Set(lista.filter((a) => a.status === 'publicado').map((a) => a.codigo));
    const pendentes = new Map();
    AULAS.forEach((aula) => {
      if (!aula.videoCodigo || publicados.has(aula.videoCodigo)) return;
      if (!pendentes.has(aula.videoCodigo)) pendentes.set(aula.videoCodigo, []);
      pendentes.get(aula.videoCodigo).push(aula);
    });
    return {
      listaAssets: lista,
      videosPendentes: [...pendentes.entries()]
        .map(([codigo, aulas]) => ({ codigo, aulas }))
        .sort((a, b) => a.codigo.localeCompare(b.codigo)),
    };
  }, [assets.dados]);

  /* ── Aba 3: progresso agrupado por colaborador ──────────────────────── */

  const linhasDaEquipe = useMemo(() => {
    const registros = progressoEquipe.dados || [];
    const porUsuario = new Map();

    registros.forEach((registro) => {
      const usuario = registro.expand?.usuario_id;
      const chave = usuario?.id
        || (typeof registro.usuario_id === 'string' ? registro.usuario_id : null)
        || 'sem-usuario';

      if (!porUsuario.has(chave)) {
        porUsuario.set(chave, {
          id: chave,
          nome: usuario?.name || usuario?.email || 'Colaborador não expandido',
          perfilUsuario: usuario?.role || null,
          concluidas: 0,
          emAndamento: 0,
          ultimaAtividade: null,
        });
      }

      const linha = porUsuario.get(chave);
      // Conta como aula o registro cujo `conteudo_id` é uma aula do catálogo —
      // âncora mais confiável que o campo `tipo`, que só existe para registros
      // gravados pelo hook atual.
      const ehAula = Boolean(AULAS_POR_ID[registro.conteudo_id]);
      if (ehAula && registro.status === 'concluido') linha.concluidas += 1;
      if (ehAula && registro.status === 'em_andamento') linha.emAndamento += 1;

      const quando = registro.ultima_visita_em || registro.updated || null;
      if (quando && (!linha.ultimaAtividade || quando > linha.ultimaAtividade)) {
        linha.ultimaAtividade = quando;
      }
    });

    const totalDaTrilha = filtroTrilha === 'todas' ? null : totalAulasDaTrilha(filtroTrilha);

    return [...porUsuario.values()].map((linha) => {
      const total = totalDaTrilha ?? totalAulasDoPerfil(linha.perfilUsuario);
      const percentual = total > 0 ? Math.round((linha.concluidas / total) * 100) : null;
      return { ...linha, total, percentual };
    });
  }, [progressoEquipe.dados, filtroTrilha]);

  const equipeOrdenada = useMemo(() => {
    const sinal = ordem.direcao === 'asc' ? 1 : -1;
    return [...linhasDaEquipe].sort((a, b) => {
      if (ordem.campo === 'nome') return sinal * a.nome.localeCompare(b.nome, 'pt-BR');
      // Sem base de cálculo vai para o fim em qualquer direção — um `null` não
      // é "0%", e ordenar como se fosse esconderia o caso.
      if (a.percentual === null && b.percentual === null) return 0;
      if (a.percentual === null) return 1;
      if (b.percentual === null) return -1;
      return sinal * (a.percentual - b.percentual);
    });
  }, [linhasDaEquipe, ordem]);

  /** Seta da coluna ordenada. `null` na coluna inativa — sem seta fantasma. */
  const setaDaOrdem = (campo) => (ordem.campo === campo ? (ordem.direcao === 'asc' ? '\u25B2' : '\u25BC') : null);

  const alternarOrdem = (campo) => setOrdem((atual) => (
    atual.campo === campo
      ? { campo, direcao: atual.direcao === 'asc' ? 'desc' : 'asc' }
      : { campo, direcao: campo === 'nome' ? 'asc' : 'desc' }
  ));

  const certificadosVigentes = useMemo(
    () => (certificados.dados || []).filter((c) => c.status === 'vigente').length,
    [certificados.dados],
  );

  /* ── Ações ──────────────────────────────────────────────────────────── */

  /** Mensagem de falha honesta: a recusa mais provável é regra de acesso. */
  const avisarFalha = (acao) => toast.error(
    `${acao} Verifique se a sessão continua com perfil admin — a gravação de status editorial e de assets é restrita a admin nas próprias collections.`,
  );

  const definirStatus = async (item, novoStatus) => {
    if (!novoStatus || novoStatus === (overridePorConteudo[item.id]?.status || item.statusCatalogo)) return;
    setEmOperacao(item.id);
    try {
      await academiaSvc.conteudoStatus.definir(item.id, {
        status: novoStatus,
        tipo_conteudo: item.tipo,
      });
      toast.success(`"${item.titulo}" agora está como ${ROTULO_STATUS[novoStatus]}.`);
      status.recarregar();
      resumo.recarregar();
    } catch {
      avisarFalha('Não foi possível alterar o status deste conteúdo.');
    } finally {
      setEmOperacao(null);
    }
  };

  const abrirFormRevisao = (item) => setFormRevisao({
    id: item.id,
    titulo: item.titulo,
    tipo: item.tipo,
    motivo: '',
    // Pré-marcadas: o caso real é "a feature que esta aula ensina mudou".
    features: [...item.features],
    disponiveis: item.features,
  });

  const alternarFeatureDoForm = (featureId) => setFormRevisao((atual) => {
    if (!atual) return atual;
    const jaTem = atual.features.includes(featureId);
    return {
      ...atual,
      features: jaTem ? atual.features.filter((f) => f !== featureId) : [...atual.features, featureId],
    };
  });

  const enviarRevisao = async (evento) => {
    evento.preventDefault();
    if (!formRevisao) return;
    if (!formRevisao.motivo.trim()) {
      toast.error('Descreva o motivo. Sem ele, quem for revisar não sabe o que mudou no produto.');
      return;
    }
    setEmOperacao(formRevisao.id);
    try {
      await academiaSvc.conteudoStatus.marcarParaRevisao(formRevisao.id, {
        motivo: formRevisao.motivo.trim(),
        featuresAfetadas: formRevisao.features,
        tipoConteudo: formRevisao.tipo,
      });
      toast.success(`"${formRevisao.titulo}" entrou na fila de revisão.`);
      setFormRevisao(null);
      status.recarregar();
      resumo.recarregar();
    } catch {
      avisarFalha('Não foi possível marcar este conteúdo para revisão.');
    } finally {
      setEmOperacao(null);
    }
  };

  const concluirRevisao = async (conteudoId, titulo, aoTerminar) => {
    setEmOperacao(conteudoId);
    try {
      // ACAD-QA-007: informar a versão do catálogo em que a revisão foi dada —
      // sem isso o campo `versao_conteudo` nunca era preenchido, e a fila de
      // revisão perdia a única referência de "revisado contra qual conteúdo".
      await academiaSvc.conteudoStatus.concluirRevisao(conteudoId, { versaoConteudo: VERSAO_CATALOGO });
      toast.success(`Revisão de "${titulo}" concluída. O conteúdo voltou a Publicado.`);
      aoTerminar?.();
      resumo.recarregar();
    } catch {
      avisarFalha('Não foi possível concluir a revisão.');
    } finally {
      setEmOperacao(null);
    }
  };

  const editarAsset = (asset) => setFormAsset({
    id: asset.id,
    codigo: asset.codigo || '',
    titulo: asset.titulo || '',
    tipo: asset.tipo || 'video',
    url_externa: asset.url_externa || '',
    duracao_segundos: asset.duracao_segundos ? String(asset.duracao_segundos) : '',
    versao: asset.versao ? String(asset.versao) : '1',
    status: asset.status || 'ready_for_recording',
  });

  const salvarAsset = async (evento) => {
    evento.preventDefault();
    if (!formAsset.codigo.trim() || !formAsset.titulo.trim()) {
      toast.error('Código e título são obrigatórios — são eles que ligam o asset ao catálogo.');
      return;
    }
    const dados = {
      codigo: formAsset.codigo.trim(),
      titulo: formAsset.titulo.trim(),
      tipo: formAsset.tipo,
      url_externa: formAsset.url_externa.trim(),
      duracao_segundos: Number(formAsset.duracao_segundos) || 0,
      versao: Number(formAsset.versao) || 1,
      status: formAsset.status,
      // Carimbo de publicação: só faz sentido quando o asset é publicado, e
      // registrar quem publicou é o que permite auditar o material depois.
      ...(formAsset.status === 'publicado'
        ? { publicado_em: new Date().toISOString(), publicado_por: academiaSvc.usuarioAtualNome() }
        : {}),
    };
    setSalvandoAsset(true);
    try {
      if (formAsset.id) {
        await academiaSvc.assets.atualizar(formAsset.id, dados);
        toast.success(`Asset ${dados.codigo} atualizado.`);
      } else {
        await academiaSvc.assets.criar(dados);
        toast.success(`Asset ${dados.codigo} criado na versão ${dados.versao}.`);
      }
      setFormAsset(ASSET_VAZIO);
      assets.recarregar();
    } catch (falha) {
      if (falha?.status === 400) {
        toast.error(`Já existe um asset com código ${dados.codigo} na versão ${dados.versao}. Suba a versão em vez de sobrescrever o material anterior.`);
      } else {
        avisarFalha('Não foi possível gravar o asset.');
      }
    } finally {
      setSalvandoAsset(false);
    }
  };

  /** Pré-preenche o formulário para gravar um vídeo que o catálogo já cobra. */
  const cadastrarPendente = (codigo, aulas) => {
    setFormAsset({
      ...ASSET_VAZIO,
      codigo,
      titulo: aulas[0]?.titulo ? `Vídeo — ${aulas[0].titulo}` : codigo,
      status: 'ready_for_recording',
    });
    toast.info(`Formulário preparado para ${codigo}. Complete título, duração e status antes de gravar.`);
  };

  /** Recarrega o que a aba visível mostra — mais o resumo, que é global. */
  const recarregarAbaAtiva = () => {
    resumo.recarregar();
    if (aba === 'conteudo') status.recarregar();
    if (aba === 'assets') assets.recarregar();
    if (aba === 'equipe') { progressoEquipe.recarregar(); certificados.recarregar(); }
    if (aba === 'revisao') revisao.recarregar();
  };

  /* ══════════════════════════════════════════════════════════════════════
   * Guard de perfil (decisão 3 do cabeçalho)
   *
   * Depois de TODOS os hooks — a ordem de hooks não pode depender do papel do
   * usuário. Nenhuma consulta foi disparada: cada `useRecurso` recebeu
   * `ehAdmin && ...` como `ativo`.
   * ═════════════════════════════════════════════════════════════════════ */
  if (!ehAdmin) {
    return (
      <>
        <Helmet><title>Administração da Academia</title></Helmet>
        <PageLayout
          title="Administração da Academia"
          subtitle="Área restrita ao perfil administrador"
          icon={Settings}
        >
          <EmptyCard
            icon={<ShieldAlert size={24} aria-hidden="true" />}
            title="Volte para a Academia e continue a sua trilha"
            description="Esta área administra o ciclo de vida do conteúdo, os vídeos e o progresso de treinamento de toda a equipe — por isso é restrita ao perfil administrador. Sua trilha, suas aulas e seus certificados continuam disponíveis na Academia."
            action={(
              <Button variant="primary" iconStart={<BookOpen size={16} />} onClick={() => navegar('/academia')}>
                Ir para a Academia
              </Button>
            )}
          />
        </PageLayout>
      </>
    );
  }

  const revisoesPendentes = resumo.dados?.revisoesPendentes ?? 0;

  const indicadores = (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <KpiCard
        label="Trilhas no Catálogo"
        value={catalogo.trilhas}
        unit={catalogo.trilhas === 1 ? 'trilha' : 'trilhas'}
        context="Currículo por perfil, versionado em código"
      />
      <KpiCard
        label="Cursos no Catálogo"
        value={catalogo.cursos}
        unit={catalogo.cursos === 1 ? 'curso' : 'cursos'}
        context={`${catalogo.duracaoTotalMin} minutos de conteúdo`}
      />
      <KpiCard
        label="Aulas no Catálogo"
        value={catalogo.aulas}
        unit={catalogo.aulas === 1 ? 'aula' : 'aulas'}
        context={`${catalogo.featuresCobertas} funcionalidades cobertas`}
      />
      <KpiCard
        label="Matrículas"
        value={resumo.carregando ? '—' : (resumo.dados?.totalMatriculas ?? '—')}
        unit="matrículas"
        context="Entradas em trilha, somando toda a equipe"
      />
      <KpiCard
        label="Certificados Válidos"
        value={resumo.carregando ? '—' : (resumo.dados?.totalCertificados ?? '—')}
        unit="certificados"
        context="Contagem do serviço; a lista real está na aba Progresso da equipe"
      />
      <KpiCard
        label="Revisões Pendentes"
        value={resumo.carregando ? '—' : revisoesPendentes}
        unit="conteúdos"
        signal={revisoesPendentes > 0 ? 'attention' : undefined}
        context="Conteúdo marcado como desatualizado"
        onClick={() => setAba('revisao')}
      />
    </div>
  );

  const acoesCabecalho = (
    <Button variant="secondary" iconStart={<RefreshCw size={16} />} onClick={recarregarAbaAtiva}>
      Atualizar
    </Button>
  );

  return (
    <>
      <Helmet><title>Administração da Academia</title></Helmet>

      <PageLayout
        title="Administração da Academia"
        subtitle="Ciclo de vida do conteúdo, produção de vídeo, progresso da equipe e fila de revisão"
        icon={Settings}
        headerActions={acoesCabecalho}
        indicadores={indicadores}
      >
        <Tabs value={aba} onValueChange={setAba}>
          {/* ACAD-A11Y-001: `ui/tabs.jsx` pinta a lista com `text-muted-foreground`
                  sobre `bg-muted` (4.18:1). A classe acessível é aplicada AQUI,
                  e não no componente compartilhado, porque ele é usado por
                  outras telas e alterá-lo seria mudança de produto. */}
          <TabsList className="flex-wrap texto-secundario-academia">
            <TabsTrigger value="conteudo">Conteúdo</TabsTrigger>
            <TabsTrigger value="assets">Vídeos e materiais</TabsTrigger>
            <TabsTrigger value="equipe">Progresso da equipe</TabsTrigger>
            <TabsTrigger value="revisao">
              Revisão pendente
              {revisoesPendentes > 0 ? ` (${revisoesPendentes})` : ''}
            </TabsTrigger>
          </TabsList>

          {/* ═══ Aba 1 — Conteúdo ═══════════════════════════════════════ */}
          <TabsContent value="conteudo" className="mt-6 space-y-6">
            <Alert tone="info">
              <AlertTitle>O texto da aula é código; esta tela controla o status editorial</AlertTitle>
              <AlertDescription>
                Trilhas, cursos, aulas, exercícios e avaliações vivem em
                {' '}<code className="rounded bg-muted px-1 py-0.5 text-xs">src/lib/academy/catalog/</code>{' '}
                e são versionados em git. Corrigir o texto de uma aula, trocar um passo do
                procedimento ou acrescentar um alerta é mudança de código, com pull request e
                revisão — não existe campo de formulário para isso, e não deveria existir: o
                conteúdo de treinamento precisa da mesma rastreabilidade do produto que ele
                ensina. O que se administra aqui é o CICLO DE VIDA de cada conteúdo (publicar,
                despublicar, marcar como desatualizado) e a fila de revisão. Quando não há
                registro no banco, vale o status declarado no catálogo.
              </AlertDescription>
            </Alert>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Buscar Conteúdo" hint="Por título, código ou ID do catálogo">
                <SearchInput
                  value={busca}
                  onChange={(evento) => setBusca(evento.target.value)}
                  placeholder="Ex.: conciliação, aula.fin, ONB-01"
                />
              </Field>
              <Field label="Status Efetivo">
                <Select value={filtroStatus} onChange={setFiltroStatus} placeholder="Todos">
                  <Select.Option value="todos">Todos os status</Select.Option>
                  {STATUS_EDITORIAL.map((valor) => (
                    <Select.Option key={valor} value={valor}>{ROTULO_STATUS[valor]}</Select.Option>
                  ))}
                </Select>
              </Field>
            </div>

            {status.erro && (
              <BlocoErro
                titulo="Não foi possível ler o status editorial gravado"
                descricao="A tabela abaixo continua mostrando o catálogo em código, mas SEM os overrides do banco — o status exibido pode não ser o que está valendo. Recarregue antes de publicar ou despublicar qualquer coisa."
                aoTentarNovamente={status.recarregar}
              />
            )}

            <section aria-labelledby="conteudo-catalogo">
              <h2 id="conteudo-catalogo" className="mb-1 text-lg font-semibold text-foreground">
                Cursos e aulas do catálogo
              </h2>
              <p className="mb-2 text-sm texto-secundario-academia" aria-live="polite">
                {itensFiltrados.length} de {itensDoCatalogo.length} conteúdos
                {filtroStatus !== 'todos' ? ` com status ${ROTULO_STATUS[filtroStatus]}` : ''}.
              </p>

              <BaseTable className="text-sm">
                <BaseTable.Header className="bg-muted/50 text-xs texto-secundario-academia">
                  <BaseTable.Row>
                    <BaseTable.Head className="px-4 py-2.5 text-left">Código / ID</BaseTable.Head>
                    <BaseTable.Head className="px-4 py-2.5 text-left">Título</BaseTable.Head>
                    <BaseTable.Head className="px-4 py-2.5 text-left">Tipo</BaseTable.Head>
                    <BaseTable.Head className="px-4 py-2.5 text-left">Status efetivo</BaseTable.Head>
                    <BaseTable.Head className="px-4 py-2.5 text-left">Features vinculadas</BaseTable.Head>
                    <BaseTable.Head className="px-4 py-2.5 text-left min-w-[230px]">Ações</BaseTable.Head>
                  </BaseTable.Row>
                </BaseTable.Header>
                <BaseTable.Body>
                  {status.carregando ? (
                    <TableLoading rows={6} columns={6} />
                  ) : itensFiltrados.length === 0 ? (
                    <TableEmptyState
                      colSpan={6}
                      className="border-none"
                      icon={<BookOpen />}
                      title="Nenhum conteúdo com esses filtros"
                      description="Limpe a busca ou volte o filtro para “Todos os status” — o catálogo em código continua inteiro."
                    />
                  ) : (
                    itensFiltrados.map((item) => {
                      const override = overridePorConteudo[item.id];
                      const statusEfetivo = override?.status || item.statusCatalogo;
                      const precisaRevisao = Boolean(override?.revisao_necessaria);
                      const ocupado = emOperacao === item.id;
                      const formAberto = formRevisao?.id === item.id;

                      return (
                        <React.Fragment key={item.id}>
                          <BaseTable.Row className="border-t align-top hover:bg-muted/40">
                            <BaseTable.Cell className="px-4 py-3">
                              <span className="block font-mono text-xs text-foreground">
                                {item.codigo || item.id}
                              </span>
                              {item.codigo && (
                                <span className="block font-mono text-[11px] texto-secundario-academia">{item.id}</span>
                              )}
                            </BaseTable.Cell>

                            <BaseTable.Cell className="px-4 py-3">
                              <span className="block font-medium text-foreground">{item.titulo}</span>
                              <span className="block text-xs texto-secundario-academia">{item.contexto}</span>
                            </BaseTable.Cell>

                            <BaseTable.Cell className="px-4 py-3">
                              <Badge tone="neutral">{item.tipo === 'curso' ? 'Curso' : 'Aula'}</Badge>
                            </BaseTable.Cell>

                            <BaseTable.Cell className="px-4 py-3">
                              <Badge tone={TOM_STATUS[statusEfetivo] || 'neutral'}>
                                {ROTULO_STATUS[statusEfetivo] || statusEfetivo}
                              </Badge>
                              {/* Decisão 2: de onde veio o status é informação, não detalhe. */}
                              <span className="mt-1 block text-[11px] texto-secundario-academia">
                                {override?.status ? 'Override no banco' : 'Padrão do catálogo'}
                              </span>
                              {precisaRevisao && (
                                <span className="mt-1 flex items-center gap-1 text-[11px] texto-secundario-academia">
                                  <AlertTriangle size={11} aria-hidden="true" />
                                  Revisão necessária
                                </span>
                              )}
                            </BaseTable.Cell>

                            <BaseTable.Cell className="px-4 py-3">
                              {item.features.length === 0 ? (
                                <span className="text-xs texto-secundario-academia">Conteúdo conceitual</span>
                              ) : (
                                <span className="flex flex-wrap gap-1">
                                  {item.features.slice(0, 3).map((f) => (
                                    <Badge key={f} tone="info" title={rotuloDaFeature(f)}>{f}</Badge>
                                  ))}
                                  {item.features.length > 3 && (
                                    <Badge tone="neutral">{`+${item.features.length - 3}`}</Badge>
                                  )}
                                </span>
                              )}
                            </BaseTable.Cell>

                            <BaseTable.Cell className="px-4 py-3">
                              <div className="space-y-2">
                                <Select
                                  value={statusEfetivo}
                                  onChange={(novo) => definirStatus(item, novo)}
                                  disabled={ocupado}
                                  aria-label={`Status editorial de ${item.titulo}`}
                                >
                                  {STATUS_EDITORIAL.map((valor) => (
                                    <Select.Option key={valor} value={valor}>{ROTULO_STATUS[valor]}</Select.Option>
                                  ))}
                                </Select>
                                <div className="flex flex-wrap gap-2">
                                  <Button
                                    size="compact"
                                    variant="secondary"
                                    iconStart={<AlertTriangle size={14} />}
                                    onClick={() => (formAberto ? setFormRevisao(null) : abrirFormRevisao(item))}
                                    aria-expanded={formAberto}
                                  >
                                    {formAberto ? 'Cancelar' : 'Marcar para revisão'}
                                  </Button>
                                  {precisaRevisao && (
                                    <Button
                                      size="compact"
                                      variant="primary"
                                      iconStart={<CheckCircle2 size={14} />}
                                      loading={ocupado}
                                      loadingLabel="Concluindo revisão"
                                      onClick={() => concluirRevisao(item.id, item.titulo, () => {
                                        status.recarregar();
                                        revisao.recarregar();
                                      })}
                                    >
                                      Concluir revisão
                                    </Button>
                                  )}
                                </div>
                              </div>
                            </BaseTable.Cell>
                          </BaseTable.Row>

                          {formAberto && (
                            <BaseTable.Row className="bg-muted/30">
                              <BaseTable.Cell colSpan={6} className="px-4 py-4">
                                <form onSubmit={enviarRevisao} className="space-y-4">
                                  <h3 className="text-sm font-semibold text-foreground">
                                    Marcar “{formRevisao.titulo}” para revisão
                                  </h3>

                                  <Field
                                    label="Motivo"
                                    hint="O que mudou no produto. Quem for revisar lê isto primeiro."
                                    required
                                  >
                                    <Textarea
                                      value={formRevisao.motivo}
                                      onChange={(evento) => setFormRevisao((atual) => ({ ...atual, motivo: evento.target.value }))}
                                      rows={3}
                                      placeholder="Ex.: a tela de conciliação passou a exigir competência fechada antes do lançamento."
                                    />
                                  </Field>

                                  <fieldset>
                                    <legend className="text-xs font-medium uppercase tracking-wide texto-secundario-academia">
                                      Features afetadas
                                    </legend>
                                    {formRevisao.disponiveis.length === 0 ? (
                                      <p className="mt-2 text-sm texto-secundario-academia">
                                        Este conteúdo não declara nenhuma feature no catálogo (conteúdo conceitual).
                                        Pode ser marcado para revisão assim mesmo; para vinculá-lo a uma funcionalidade,
                                        acrescente o Feature ID no campo <code className="rounded bg-muted px-1 text-xs">features</code> da aula, em código.
                                      </p>
                                    ) : (
                                      <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
                                        {formRevisao.disponiveis.map((featureId) => (
                                          <label key={featureId} className="flex items-center gap-2 text-sm text-foreground">
                                            <Checkbox
                                              checked={formRevisao.features.includes(featureId)}
                                              onCheckedChange={() => alternarFeatureDoForm(featureId)}
                                            />
                                            <span>
                                              {rotuloDaFeature(featureId)}
                                              <span className="ml-1 font-mono text-[11px] texto-secundario-academia">{featureId}</span>
                                            </span>
                                          </label>
                                        ))}
                                      </div>
                                    )}
                                  </fieldset>

                                  <div className="flex flex-wrap gap-2">
                                    <Button
                                      type="submit"
                                      variant="primary"
                                      iconStart={<AlertTriangle size={16} />}
                                      loading={ocupado}
                                      loadingLabel="Marcando para revisão"
                                    >
                                      Marcar para revisão
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      iconStart={<X size={16} />}
                                      onClick={() => setFormRevisao(null)}
                                    >
                                      Cancelar
                                    </Button>
                                  </div>
                                </form>
                              </BaseTable.Cell>
                            </BaseTable.Row>
                          )}
                        </React.Fragment>
                      );
                    })
                  )}
                </BaseTable.Body>
              </BaseTable>
            </section>
          </TabsContent>

          {/* ═══ Aba 2 — Vídeos e materiais ═════════════════════════════ */}
          <TabsContent value="assets" className="mt-6 space-y-6">
            <Alert tone="info">
              <AlertTitle>Esta tela cadastra metadados; o arquivo é enviado ao storage</AlertTitle>
              <AlertDescription>
                O binário do vídeo nunca entra em coluna de banco. `academia_assets.arquivo` é um
                campo <code className="rounded bg-muted px-1 py-0.5 text-xs">file</code> do PocketBase:
                o upload grava em <code className="rounded bg-muted px-1 py-0.5 text-xs">pb_data/storage</code>{' '}
                e o registro guarda apenas a referência, mais duração, tamanho, versão e thumbnail.
                O envio do arquivo em si não está implementado aqui — fazê-lo exige upload
                multipart com limite de 500 MB por arquivo e barra de progresso, e um campo de
                texto fingindo enviar vídeo seria mentira. Enquanto isso, use{' '}
                <strong>URL externa</strong> para material já hospedado fora, ou envie o arquivo
                pelo painel do PocketBase e volte aqui para completar os metadados.
              </AlertDescription>
            </Alert>

            {assets.erro && (
              <BlocoErro
                titulo="Não foi possível listar os assets"
                descricao="Sem essa lista não dá para saber quais vídeos já existem — e a contagem de gravações pendentes abaixo ficaria errada para mais. Recarregue antes de cadastrar qualquer asset novo."
                aoTentarNovamente={assets.recarregar}
              />
            )}

            {/* ── Vídeos que o catálogo cobra e ainda não existem ──────── */}
            <section aria-labelledby="assets-pendentes" className="space-y-3">
              <div className="flex flex-wrap items-baseline gap-3">
                <h2 id="assets-pendentes" className="text-lg font-semibold text-foreground">
                  Vídeos sem gravação publicada
                </h2>
                <Badge tone={videosPendentes.length > 0 ? 'attention' : 'positive'}>
                  {assets.carregando
                    ? 'Verificando…'
                    : `${videosPendentes.length} de ${catalogo.videosReferenciados} códigos`}
                </Badge>
              </div>
              <p className="text-sm texto-secundario-academia">
                Derivado na hora: cada <code className="rounded bg-muted px-1 text-xs">videoCodigo</code>{' '}
                referenciado por uma aula do catálogo que ainda não tem asset com status
                “publicado”. É o mesmo estado que o player mostra ao aluno como “roteiro pronto,
                gravação pendente”, em vez de um player quebrado.
              </p>

              <BaseTable className="text-sm">
                <BaseTable.Header className="bg-muted/50 text-xs texto-secundario-academia">
                  <BaseTable.Row>
                    <BaseTable.Head className="px-4 py-2.5 text-left">Código do vídeo</BaseTable.Head>
                    <BaseTable.Head className="px-4 py-2.5 text-left">Aulas que o referenciam</BaseTable.Head>
                    <BaseTable.Head className="px-4 py-2.5 text-left">Situação</BaseTable.Head>
                    <BaseTable.Head className="px-4 py-2.5 text-left">Ação</BaseTable.Head>
                  </BaseTable.Row>
                </BaseTable.Header>
                <BaseTable.Body>
                  {assets.carregando ? (
                    <TableLoading rows={4} columns={4} />
                  ) : videosPendentes.length === 0 ? (
                    <TableEmptyState
                      colSpan={4}
                      className="border-none"
                      icon={<Film />}
                      title="Todo vídeo do catálogo já tem asset publicado"
                      description="Nenhum código de vídeo está pendente de gravação. Novos códigos aparecem aqui assim que uma aula os referenciar no catálogo."
                    />
                  ) : (
                    videosPendentes.map(({ codigo, aulas }) => (
                      <BaseTable.Row key={codigo} className="border-t align-top hover:bg-muted/40">
                        <BaseTable.Cell className="px-4 py-3 font-mono text-xs">{codigo}</BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3">
                          <ul className="space-y-0.5">
                            {aulas.map((aula) => (
                              <li key={aula.id}>
                                <Link
                                  to={`/academia/aula/${aula.id}`}
                                  className="text-foreground underline underline-offset-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                >
                                  {aula.titulo}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3">
                          <Badge tone="attention">READY_FOR_RECORDING</Badge>
                        </BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3">
                          <Button
                            size="compact"
                            variant="secondary"
                            iconStart={<PlusCircle size={14} />}
                            onClick={() => cadastrarPendente(codigo, aulas)}
                          >
                            Cadastrar asset
                          </Button>
                        </BaseTable.Cell>
                      </BaseTable.Row>
                    ))
                  )}
                </BaseTable.Body>
              </BaseTable>
            </section>

            {/* ── Assets cadastrados ──────────────────────────────────── */}
            <section aria-labelledby="assets-cadastrados" className="space-y-3">
              <h2 id="assets-cadastrados" className="text-lg font-semibold text-foreground">
                Assets cadastrados
              </h2>

              <BaseTable className="text-sm">
                <BaseTable.Header className="bg-muted/50 text-xs texto-secundario-academia">
                  <BaseTable.Row>
                    <BaseTable.Head className="px-4 py-2.5 text-left">Código</BaseTable.Head>
                    <BaseTable.Head className="px-4 py-2.5 text-left">Título</BaseTable.Head>
                    <BaseTable.Head className="px-4 py-2.5 text-left">Tipo</BaseTable.Head>
                    <BaseTable.Head className="px-4 py-2.5 text-right">Versão</BaseTable.Head>
                    <BaseTable.Head className="px-4 py-2.5 text-left">Status</BaseTable.Head>
                    <BaseTable.Head className="px-4 py-2.5 text-right">Duração</BaseTable.Head>
                    <BaseTable.Head className="px-4 py-2.5 text-right">Tamanho</BaseTable.Head>
                    <BaseTable.Head className="px-4 py-2.5 text-left">Ação</BaseTable.Head>
                  </BaseTable.Row>
                </BaseTable.Header>
                <BaseTable.Body>
                  {assets.carregando ? (
                    <TableLoading rows={5} columns={8} />
                  ) : listaAssets.length === 0 ? (
                    <TableEmptyState
                      colSpan={8}
                      className="border-none"
                      icon={<Film />}
                      title="Cadastre o primeiro asset pelo formulário abaixo"
                      description="Comece pelos códigos listados como READY_FOR_RECORDING: são os vídeos que o catálogo já promete ao aluno e que ainda não existem."
                    />
                  ) : (
                    listaAssets.map((asset) => (
                      <BaseTable.Row key={asset.id} className="border-t hover:bg-muted/40">
                        <BaseTable.Cell className="px-4 py-3 font-mono text-xs">{asset.codigo}</BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3 font-medium">{asset.titulo}</BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3">
                          {TIPOS_ASSET.find((t) => t.valor === asset.tipo)?.rotulo || asset.tipo || '—'}
                        </BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3 text-right tabular-nums">{asset.versao ?? '—'}</BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3">
                          <Badge tone={TOM_STATUS_ASSET[asset.status] || 'neutral'}>
                            {ROTULO_STATUS_ASSET[asset.status] || asset.status || '—'}
                          </Badge>
                        </BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3 text-right tabular-nums">
                          {formatarDuracao(asset.duracao_segundos)}
                        </BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3 text-right tabular-nums">
                          {formatarTamanho(asset.tamanho_bytes)}
                        </BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              size="compact"
                              variant="secondary"
                              iconStart={<Pencil size={14} />}
                              onClick={() => editarAsset(asset)}
                            >
                              Editar
                            </Button>
                            {academiaSvc.assets.urlDoAsset(asset) && (
                              <a
                                href={academiaSvc.assets.urlDoAsset(asset)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs texto-secundario-academia underline underline-offset-2 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              >
                                <ExternalLink size={12} aria-hidden="true" />
                                Abrir
                              </a>
                            )}
                          </div>
                        </BaseTable.Cell>
                      </BaseTable.Row>
                    ))
                  )}
                </BaseTable.Body>
              </BaseTable>
            </section>

            {/* ── Formulário de asset ─────────────────────────────────── */}
            <Card floating>
              <Card.Header
                title={formAsset.id ? `Editar asset ${formAsset.codigo}` : 'Novo asset'}
                description="Metadados apenas. O arquivo vai para o storage do PocketBase; aqui grava-se a referência."
                action={(formAsset.id || formAsset.codigo) ? (
                  <Button variant="ghost" iconStart={<X size={16} />} onClick={() => setFormAsset(ASSET_VAZIO)}>
                    Limpar
                  </Button>
                ) : null}
              />
              <Card.Body>
                <form onSubmit={salvarAsset} className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    <Field label="Código" hint="O mesmo videoCodigo usado pela aula no catálogo" required>
                      <Input
                        value={formAsset.codigo}
                        onChange={(evento) => setFormAsset((a) => ({ ...a, codigo: evento.target.value }))}
                        placeholder="Ex.: VIDEO-FIN-003"
                      />
                    </Field>

                    <Field label="Título" required>
                      <Input
                        value={formAsset.titulo}
                        onChange={(evento) => setFormAsset((a) => ({ ...a, titulo: evento.target.value }))}
                        placeholder="Ex.: Conciliação de recebimentos"
                      />
                    </Field>

                    <Field label="Tipo">
                      <Select
                        value={formAsset.tipo}
                        onChange={(valor) => setFormAsset((a) => ({ ...a, tipo: valor }))}
                      >
                        {TIPOS_ASSET.map((t) => (
                          <Select.Option key={t.valor} value={t.valor}>{t.rotulo}</Select.Option>
                        ))}
                      </Select>
                    </Field>

                    <Field
                      label="URL Externa"
                      hint="Caminho alternativo ao arquivo em storage, para material hospedado fora"
                      className="md:col-span-2"
                    >
                      <Input
                        type="url"
                        value={formAsset.url_externa}
                        onChange={(evento) => setFormAsset((a) => ({ ...a, url_externa: evento.target.value }))}
                        placeholder="https://…"
                      />
                    </Field>

                    <Field label="Duração (segundos)">
                      <Input
                        type="number"
                        min="0"
                        value={formAsset.duracao_segundos}
                        onChange={(evento) => setFormAsset((a) => ({ ...a, duracao_segundos: evento.target.value }))}
                        placeholder="Ex.: 510"
                      />
                    </Field>

                    <Field label="Versão" hint="Código e versão formam índice único: material novo sobe a versão">
                      <Input
                        type="number"
                        min="1"
                        value={formAsset.versao}
                        onChange={(evento) => setFormAsset((a) => ({ ...a, versao: evento.target.value }))}
                      />
                    </Field>

                    <Field label="Status">
                      <Select
                        value={formAsset.status}
                        onChange={(valor) => setFormAsset((a) => ({ ...a, status: valor }))}
                      >
                        {STATUS_ASSET.map((s) => (
                          <Select.Option key={s.valor} value={s.valor}>{s.rotulo}</Select.Option>
                        ))}
                      </Select>
                    </Field>
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    iconStart={<Save size={16} />}
                    loading={salvandoAsset}
                    loadingLabel="Gravando asset"
                  >
                    {formAsset.id ? 'Salvar alterações' : 'Criar asset'}
                  </Button>
                </form>
              </Card.Body>
            </Card>
          </TabsContent>

          {/* ═══ Aba 3 — Progresso da equipe ════════════════════════════ */}
          <TabsContent value="equipe" className="mt-6 space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Trilha" hint="O filtro vai para a consulta, não só para a tela">
                <Select value={filtroTrilha} onChange={setFiltroTrilha} placeholder="Todas as trilhas">
                  <Select.Option value="todas">Todas as trilhas</Select.Option>
                  {TRILHAS.map((trilha) => (
                    <Select.Option key={trilha.id} value={trilha.id}>
                      {`${trilha.codigo} · ${trilha.titulo}`}
                    </Select.Option>
                  ))}
                </Select>
              </Field>
            </div>

            {progressoEquipe.erro && (
              <BlocoErro
                titulo="Não foi possível carregar o progresso da equipe"
                descricao="Esta consulta é a única da página que depende da regra “dono ou admin” sobre registros de outras pessoas. Se o erro persistir com a sessão correta, o problema está na regra de acesso da collection academia_progresso, não nesta tela."
                aoTentarNovamente={progressoEquipe.recarregar}
              />
            )}

            <section aria-labelledby="equipe-progresso" className="space-y-3">
              <h2 id="equipe-progresso" className="text-lg font-semibold text-foreground">
                Progresso por colaborador
              </h2>
              <p className="text-sm texto-secundario-academia">
                Somente dado de treinamento de colaborador — esta tela não consulta paciente,
                contrato nem plantão. O percentual é calculado sobre{' '}
                {filtroTrilha === 'todas'
                  ? 'as aulas das trilhas do perfil de cada pessoa'
                  : 'as aulas da trilha filtrada'}
                . A consulta traz até 500 registros de progresso; com equipe grande, filtre por
                trilha para não trabalhar sobre uma lista truncada.
              </p>

              <BaseTable className="text-sm">
                <BaseTable.Header className="bg-muted/50 text-xs texto-secundario-academia">
                  <BaseTable.Row>
                    <BaseTable.Head
                      className="px-4 py-2.5 text-left"
                      aria-sort={ordem.campo === 'nome' ? (ordem.direcao === 'asc' ? 'ascending' : 'descending') : 'none'}
                    >
                      <button
                        type="button"
                        onClick={() => alternarOrdem('nome')}
                        className="font-medium underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        Colaborador
                        {setaDaOrdem('nome') && <span aria-hidden="true"> {setaDaOrdem('nome')}</span>}
                      </button>
                    </BaseTable.Head>
                    <BaseTable.Head className="px-4 py-2.5 text-left">Perfil</BaseTable.Head>
                    <BaseTable.Head className="px-4 py-2.5 text-right">Aulas concluídas</BaseTable.Head>
                    <BaseTable.Head
                      className="px-4 py-2.5 text-left min-w-[220px]"
                      aria-sort={ordem.campo === 'percentual' ? (ordem.direcao === 'asc' ? 'ascending' : 'descending') : 'none'}
                    >
                      <button
                        type="button"
                        onClick={() => alternarOrdem('percentual')}
                        className="font-medium underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        Percentual
                        {setaDaOrdem('percentual') && <span aria-hidden="true"> {setaDaOrdem('percentual')}</span>}
                      </button>
                    </BaseTable.Head>
                    <BaseTable.Head className="px-4 py-2.5 text-left">Última atividade</BaseTable.Head>
                  </BaseTable.Row>
                </BaseTable.Header>
                <BaseTable.Body>
                  {progressoEquipe.carregando ? (
                    <TableLoading rows={6} columns={5} />
                  ) : equipeOrdenada.length === 0 ? (
                    <TableEmptyState
                      colSpan={5}
                      className="border-none"
                      icon={<Users />}
                      title="Convide a equipe a abrir a primeira aula"
                      description="Ainda não há registro de progresso para esta seleção. O progresso aparece assim que alguém abre uma aula — nada é gravado antes disso."
                    />
                  ) : (
                    equipeOrdenada.map((linha) => (
                      <BaseTable.Row key={linha.id} className="border-t hover:bg-muted/40">
                        <BaseTable.Cell className="px-4 py-3 font-medium">{linha.nome}</BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3">
                          {linha.perfilUsuario
                            ? <Badge tone="neutral">{linha.perfilUsuario}</Badge>
                            : <span className="text-xs texto-secundario-academia">Perfil não expandido</span>}
                        </BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3 text-right tabular-nums">
                          {linha.concluidas}
                          {linha.emAndamento > 0 && (
                            <span className="ml-1 text-xs texto-secundario-academia">{`(+${linha.emAndamento} em andamento)`}</span>
                          )}
                        </BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3">
                          {linha.percentual === null ? (
                            <span className="text-xs texto-secundario-academia">
                              Sem base de cálculo — perfil sem trilha atribuída
                            </span>
                          ) : (
                            <BarraProgresso
                              valor={linha.percentual}
                              rotulo={`Progresso de ${linha.nome}`}
                              concluidas={linha.concluidas}
                              total={linha.total}
                            />
                          )}
                        </BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3 texto-secundario-academia">
                          {linha.ultimaAtividade ? formatDateTime(linha.ultimaAtividade) : '—'}
                        </BaseTable.Cell>
                      </BaseTable.Row>
                    ))
                  )}
                </BaseTable.Body>
              </BaseTable>
            </section>

            {/* ── Certificados emitidos ───────────────────────────────── */}
            <section aria-labelledby="equipe-certificados" className="space-y-3">
              <div className="flex flex-wrap items-baseline gap-3">
                <h2 id="equipe-certificados" className="text-lg font-semibold text-foreground">
                  Certificados emitidos
                </h2>
                {!certificados.carregando && !certificados.erro && (
                  <Badge tone={certificadosVigentes > 0 ? 'positive' : 'neutral'}>
                    {`${certificadosVigentes} vigentes de ${(certificados.dados || []).length} emitidos`}
                  </Badge>
                )}
              </div>
              <p className="text-sm texto-secundario-academia">
                O certificado da Academia atesta a trilha concluída. Ele não substitui a
                Certificação Operacional — prova prática, presencial, com avaliador humano.
              </p>

              {certificados.erro && (
                <BlocoErro
                  titulo="Não foi possível listar os certificados"
                  descricao="A tabela de progresso acima continua válida. Só a lista de certificados falhou."
                  aoTentarNovamente={certificados.recarregar}
                />
              )}

              <BaseTable className="text-sm">
                <BaseTable.Header className="bg-muted/50 text-xs texto-secundario-academia">
                  <BaseTable.Row>
                    <BaseTable.Head className="px-4 py-2.5 text-left">Colaborador</BaseTable.Head>
                    <BaseTable.Head className="px-4 py-2.5 text-left">Trilha</BaseTable.Head>
                    <BaseTable.Head className="px-4 py-2.5 text-left">Código</BaseTable.Head>
                    <BaseTable.Head className="px-4 py-2.5 text-right">Nota final</BaseTable.Head>
                    <BaseTable.Head className="px-4 py-2.5 text-left">Emitido em</BaseTable.Head>
                    <BaseTable.Head className="px-4 py-2.5 text-left">Válido até</BaseTable.Head>
                    <BaseTable.Head className="px-4 py-2.5 text-left">Situação</BaseTable.Head>
                  </BaseTable.Row>
                </BaseTable.Header>
                <BaseTable.Body>
                  {certificados.carregando ? (
                    <TableLoading rows={4} columns={7} />
                  ) : (certificados.dados || []).length === 0 ? (
                    <TableEmptyState
                      colSpan={7}
                      className="border-none"
                      icon={<ClipboardCheck />}
                      title="Acompanhe as trilhas até a primeira certificação"
                      description="Nenhum certificado foi emitido ainda. Ele exige a trilha inteira concluída, a avaliação aprovada e os exercícios obrigatórios cumpridos."
                    />
                  ) : (
                    (certificados.dados || []).map((certificado) => (
                      <BaseTable.Row key={certificado.id} className="border-t hover:bg-muted/40">
                        <BaseTable.Cell className="px-4 py-3 font-medium">
                          {certificado.expand?.usuario_id?.name
                            || certificado.usuario_nome
                            || 'Colaborador não expandido'}
                        </BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3">
                          {certificado.trilha_titulo || certificado.trilha_id}
                        </BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3 font-mono text-xs">{certificado.codigo}</BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3 text-right tabular-nums">
                          {typeof certificado.nota_final === 'number' ? `${certificado.nota_final}%` : '—'}
                        </BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3">{formatDate(certificado.emitido_em) || '—'}</BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3">{formatDate(certificado.valido_ate) || '—'}</BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3">
                          <Badge tone={TOM_STATUS_CERTIFICADO[certificado.status] || 'neutral'}>
                            {certificado.status || '—'}
                          </Badge>
                        </BaseTable.Cell>
                      </BaseTable.Row>
                    ))
                  )}
                </BaseTable.Body>
              </BaseTable>
            </section>
          </TabsContent>

          {/* ═══ Aba 4 — Revisão pendente ═══════════════════════════════ */}
          <TabsContent value="revisao" className="mt-6 space-y-6">
            <Alert tone="attention">
              <AlertTitle>Como um conteúdo cai nesta fila</AlertTitle>
              <AlertDescription>
                Cada aula declara, no catálogo, as Feature IDs que ensina — identificadores
                estáveis da funcionalidade real, não rotas (rota muda; o vínculo não pode se
                perder junto). Quando alguém corrige ou altera uma funcionalidade do produto,
                marca aqui a feature afetada: todo conteúdo ligado a ela recebe status
                “desatualizado” e entra nesta fila, com o motivo registrado. É o mecanismo que
                impede o treinamento de envelhecer em silêncio — sem ele, a aula continuaria
                ensinando a tela antiga e ninguém saberia, até um colaborador seguir o passo a
                passo e ele não funcionar. Conteúdo desatualizado continua visível ao aluno, com
                aviso: esconder o material deixaria a pessoa sem nada.
              </AlertDescription>
            </Alert>

            {revisao.erro && (
              <BlocoErro
                titulo="Não foi possível carregar a fila de revisão"
                descricao="Sem esta lista não é possível saber que conteúdo está desatualizado. Recarregue — as demais abas continuam funcionando."
                aoTentarNovamente={revisao.recarregar}
              />
            )}

            <div className="flex flex-wrap items-baseline gap-3">
              <h2 id="fila-revisao" className="text-lg font-semibold text-foreground">
                Fila de revisão
              </h2>
              {!revisao.carregando && !revisao.erro && (
                <Badge tone={(revisao.dados || []).length > 0 ? 'attention' : 'positive'}>
                  {`${(revisao.dados || []).length} conteúdos aguardando`}
                </Badge>
              )}
            </div>

            {revisao.carregando ? (
              <div className="space-y-4" aria-busy="true" aria-live="polite">
                <span className="sr-only">Carregando a fila de revisão…</span>
                {[0, 1, 2].map((i) => <CardSkeleton key={i} lines={4} />)}
              </div>
            ) : (revisao.dados || []).length === 0 ? (
              <EmptyCard
                icon={<CheckCircle2 size={24} aria-hidden="true" />}
                title="Marque um conteúdo quando o produto mudar"
                description="Nenhum conteúdo aguarda revisão. Ao corrigir ou alterar uma funcionalidade, use “Marcar para revisão” na aba Conteúdo — é isso que traz o material afetado para esta fila."
                action={(
                  <Button variant="primary" iconStart={<BookOpen size={16} />} onClick={() => setAba('conteudo')}>
                    Ir para a aba Conteúdo
                  </Button>
                )}
              />
            ) : (
              <ul className="space-y-4" aria-labelledby="fila-revisao">
                {(revisao.dados || []).map((registro) => {
                  const aula = AULAS_POR_ID[registro.conteudo_id];
                  const curso = CURSOS_POR_ID[registro.conteudo_id];
                  const titulo = aula?.titulo || curso?.titulo || registro.conteudo_id;
                  const destino = aula
                    ? `/academia/aula/${registro.conteudo_id}`
                    : (curso ? `/academia/curso/${registro.conteudo_id}` : null);
                  const features = comoLista(registro.features_afetadas);
                  const ocupado = emOperacao === registro.conteudo_id;

                  return (
                    <li key={registro.id}>
                      <Card floating>
                        <Card.Header
                          title={titulo}
                          description={registro.conteudo_id}
                          action={<Badge tone="attention">{ROTULO_STATUS[registro.status] || registro.status}</Badge>}
                        />
                        <Card.Body>
                          <dl className="grid grid-cols-1 gap-4 md:grid-cols-3">
                            <div className="md:col-span-2">
                              <dt className="text-xs uppercase tracking-wide texto-secundario-academia">Motivo</dt>
                              <dd className="text-sm text-foreground">
                                {registro.motivo_revisao || 'Sem motivo registrado — peça a quem marcou que complete a justificativa.'}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-xs uppercase tracking-wide texto-secundario-academia">Marcado em</dt>
                              <dd className="text-sm text-foreground">
                                {formatDateTime(registro.updated) || '—'}
                                {registro.atualizado_por && (
                                  <span className="block text-xs texto-secundario-academia">
                                    {`por ${registro.atualizado_por}`}
                                  </span>
                                )}
                              </dd>
                            </div>
                          </dl>

                          <div className="mt-4">
                            <h3 className="text-xs font-medium uppercase tracking-wide texto-secundario-academia">
                              Features afetadas
                            </h3>
                            {features.length === 0 ? (
                              <p className="mt-1 text-sm texto-secundario-academia">
                                Nenhuma feature registrada — a revisão foi marcada sem vínculo com funcionalidade.
                              </p>
                            ) : (
                              <ul className="mt-2 flex flex-wrap gap-2">
                                {features.map((featureId) => (
                                  <li key={featureId}>
                                    <Badge tone="info">
                                      {`${rotuloDaFeature(featureId)} · ${featureId}`}
                                    </Badge>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </Card.Body>
                        <Card.Footer>
                          <div className="flex flex-wrap items-center gap-3">
                            <Button
                              variant="primary"
                              iconStart={<CheckCircle2 size={16} />}
                              loading={ocupado}
                              loadingLabel="Concluindo revisão"
                              onClick={() => concluirRevisao(registro.conteudo_id, titulo, () => {
                                revisao.recarregar();
                                status.recarregar();
                              })}
                            >
                              Concluir revisão
                            </Button>
                            {destino ? (
                              <Link
                                to={destino}
                                className="inline-flex items-center gap-1 text-sm text-foreground underline underline-offset-2 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              >
                                <ExternalLink size={14} aria-hidden="true" />
                                {aula ? 'Abrir a aula' : 'Abrir o curso'}
                              </Link>
                            ) : (
                              <span className="text-xs texto-secundario-academia">
                                Conteúdo não encontrado no catálogo atual — pode ter sido renomeado ou removido em código.
                              </span>
                            )}
                          </div>
                        </Card.Footer>
                      </Card>
                    </li>
                  );
                })}
              </ul>
            )}
          </TabsContent>
        </Tabs>
      </PageLayout>
    </>
  );
};

export default AcademiaAdminPage;

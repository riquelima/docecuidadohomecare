/**
 * PacienteWorkspacePage.jsx — Workspace do Paciente (rota `/pacientes/:id`).
 *
 * Primeiro Workspace do Salutis Care OS (ADR-D035). Ver
 * docs/architecture/JORNADA_PACIENTE.md (Fase B) e
 * docs/design-system/anexos/WORKSPACE_PATTERN.md para o desenho completo, já
 * validado antes desta implementação.
 *
 * Regras desta página (aprovadas antes de implementar):
 *  1. Age apenas como agregador de módulos já existentes — nunca acessa
 *     `pb.collection(...)` diretamente. A única leitura feita aqui é
 *     `pacientesService.buscarPorId`, a mesma DAL usada em todo o sistema.
 *  2. Cada aba carrega sob demanda e mantém cache em memória durante a
 *     sessão (ver `usePacienteWorkspaceCache` + `tabsConfig.js`).
 *  3. KPIs/Alertas/Atividade recente ficam fora das abas (persistentes,
 *     visíveis em qualquer aba) — carregados 1x ao montar a página.
 *  4. Navegação preserva contexto de origem via `location.state.from`
 *     (não polui a URL — `/pacientes/:id` continua limpa e compartilhável).
 *
 * Fase B.1 (homologação e correções, 2026-07-14) — achado #1: o
 * "atendimento de hoje" era buscado de forma idêntica e independente em
 * `WorkspaceKpiStrip` e `WorkspaceSidebar` (mesma query, duas vezes). Subiu
 * para cá — busca 1x, passada por prop para os dois. Sem Provider/Context
 * (nenhum dos dois precisa reagir a isso fora da árvore desta página) e sem
 * tocar no cache de abas (`usePacienteWorkspaceCache` continua exclusivo
 * das abas — este dado é do "chrome" persistente, não de uma aba).
 */
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button, Skeleton } from '@/design-system';
import * as pacientesSvc from '@/services/pacientesService'; // A0.3: DAL
import * as atendSvc from '@/services/atendimentosService'; // A0.3: DAL
import { format } from 'date-fns';
import { useAuth } from '@/contexts/AuthContext';
import usePageHeader from '@/hooks/usePageHeader';
import WorkspaceActionBar from './pacienteWorkspace/WorkspaceActionBar';
import WorkspaceKpiStrip from './pacienteWorkspace/WorkspaceKpiStrip';
import WorkspaceSidebar from './pacienteWorkspace/WorkspaceSidebar';
import { PACIENTE_WORKSPACE_TABS } from './pacienteWorkspace/tabsConfig';
import { usePacienteWorkspaceCache } from './pacienteWorkspace/usePacienteWorkspaceCache';

// ONDA 2 (2026-08-25) — HARDENING: cache cruzado entre pacientes.
//
// Achado confirmado ao vivo (ver docs/hardening/pocketbase/ONDA_2_...md,
// FASE 6): a rota `/pacientes/:id` não tinha `key`, então o React Router
// NUNCA remontava `PacienteWorkspacePageInner` ao navegar de um paciente
// para outro via SPA (ex.: busca global, dentro do próprio Workspace) —
// só o parâmetro `id` mudava. Como `usePacienteWorkspaceCache` guarda o
// cache por `tab.key` (não por `paciente.id`) e cada aba só refaz a busca
// quando `cached` está vazio (`if (cached) return;`), a aba já visitada
// para o paciente anterior continuava mostrando os dados DELE — só o
// header/nome do paciente atualizava, os cards de dado ficavam errados
// (ex.: Plano Assistencial mostrando a versão do paciente anterior).
//
// Correção escolhida (Opção B do relatório — preferida a chavear o cache
// por `paciente.id+tab.key` ou a invalidar o cache manualmente num efeito):
// usar `key={id}` para forçar o React a desmontar/remontar todo o
// Workspace (`PacienteWorkspacePageInner`, e com ele `usePacienteWorkspaceCache`
// e todos os `useState` das abas) sempre que o `id` do paciente mudar —
// exatamente o comportamento que o comentário original de
// `usePacienteWorkspaceCache.js` já assumia como verdadeiro (cache "dura
// enquanto o componente Workspace estiver montado"). É a forma idiomática
// do React de resetar identidade/estado quando a "entidade" mostrada muda,
// sem depender de um efeito de limpeza (que teria uma janela de re-render
// com dado stale antes de corrigir) nem de crescer o cache indefinidamente
// por sessão (chave composta). Único efeito colateral aceito: `activeTab`
// (e qualquer outro estado local do Workspace) também reseta ao trocar de
// paciente — comportamento desejável (evita continuar numa aba com dado do
// paciente errado) e não é usado em nenhum outro lugar entre pacientes.
const PacienteWorkspacePage = () => {
  const { id } = useParams();
  return <PacienteWorkspacePageInner key={id} id={id} />;
};

const PacienteWorkspacePageInner = ({ id }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { role } = useAuth();
  const from = location.state?.from; // { label, path } — contexto de origem (opcional)

  const [paciente, setPaciente] = useState(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState(null);
  const [activeTab, setActiveTab] = useState(PACIENTE_WORKSPACE_TABS[0].key);
  const { cache, setCache } = usePacienteWorkspaceCache();

  // DS-022 FASE 1, item 1 (2026-08-03) — achado da auditoria (DS022_AUDITORIA.md,
  // 3.4): esta página nunca chamava usePageHeader()/PageLayout (exceção
  // arquitetural deliberada — ADR-D035, padrão "Workspace", usa seu próprio
  // WorkspaceActionBar/WorkspaceKpiStrip/WorkspaceSidebar). Como
  // PageHeaderContext não tem cleanup no unmount da página anterior (o config
  // só é sobrescrito quando a PRÓXIMA página chama usePageHeader), o
  // PageHeader persistente do AppShell continuava exibindo título/ActionBar
  // da página anterior (ex.: "Pacientes" + botão "Novo Paciente") sobreposto
  // ao chrome próprio do Workspace. PageHeader.jsx já tem `if (!title) return
  // null` (nada novo) — só faltava esta página declarar `title: null` para
  // acioná-lo. Chamado incondicionalmente, antes dos `return` de
  // loading/erro abaixo, para cobrir os 3 ramos de render desta página
  // (loading, erro, sucesso) — nenhum deles deve deixar o header da página
  // anterior visível.
  usePageHeader({ title: null });

  const carregarPaciente = useCallback(async () => {
    setLoading(true);
    setErro(null);
    try {
      const p = await pacientesSvc.buscarPorId(id);
      setPaciente(p);
    } catch (e) {
      setErro(e);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { carregarPaciente(); }, [carregarPaciente]);

  // Achado #1 — busca única do atendimento de hoje, compartilhada por
  // WorkspaceKpiStrip ("Escala de Hoje") e WorkspaceSidebar (alerta de
  // cobertura). Estado com 3 status explícitos (não um boolean) para poder
  // distinguir "ainda carregando" de "carregou e não achou nada" de "falhou".
  const [atendimentoHoje, setAtendimentoHoje] = useState({ status: 'carregando', dados: null });
  const carregarAtendimentoHoje = useCallback(async () => {
    if (!paciente) return;
    setAtendimentoHoje({ status: 'carregando', dados: null });
    try {
      const hojeStr = format(new Date(), 'yyyy-MM-dd');
      const dados = await atendSvc.buscarPorDataEPaciente(hojeStr, paciente.id);
      setAtendimentoHoje({ status: 'sucesso', dados: dados || null });
    } catch (e) {
      console.error('[PacienteWorkspacePage] atendimento de hoje', e);
      setAtendimentoHoje({ status: 'erro', dados: null });
    }
  }, [paciente?.id]);

  useEffect(() => { carregarAtendimentoHoje(); }, [carregarAtendimentoHoje]);

  const abasVisiveis = useMemo(
    () => PACIENTE_WORKSPACE_TABS.filter((t) => !t.permissao || t.permissao.includes(role)),
    [role],
  );

  // Uma função setCache estável por aba (useMemo com dep só em `setCache`,
  // que já é estável via useCallback no hook) — evita recriar a prop a cada
  // render da página, o que faria os useEffect de cada aba dispararem de
  // novo sem necessidade (o guard `if (cached) return` evita bug, mas o
  // memo abaixo evita o trabalho supérfluo).
  const setCacheFns = useMemo(() => {
    const fns = {};
    PACIENTE_WORKSPACE_TABS.forEach((tab) => { fns[tab.key] = (dados) => setCache(tab.key, dados); });
    return fns;
  }, [setCache]);

  const voltar = () => navigate(from?.path || '/pacientes');

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton delay={0} className="h-14 w-full" />
        <Skeleton delay={0} className="h-10 w-full" />
        <Skeleton delay={0} className="h-96 w-full" />
      </div>
    );
  }

  if (erro || !paciente) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 p-8 text-center">
        <p className="font-semibold text-foreground">Paciente não encontrado</p>
        <p className="text-sm text-muted-foreground">O paciente solicitado não existe ou foi removido.</p>
        <Button variant="outline" size="compact" onClick={() => navigate('/pacientes')}>Voltar para Pacientes</Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <WorkspaceActionBar paciente={paciente} from={from} onVoltar={voltar} onAtualizado={carregarPaciente} />
      <WorkspaceKpiStrip paciente={paciente} atendimentoHoje={atendimentoHoje} onRetryAtendimentoHoje={carregarAtendimentoHoje} />

      {/* flex-col por padrão (mobile/tablet empilha; achado #2 da homologação
          — a sidebar não pode mais desaparecer abaixo de 1024px) e
          lg:flex-row a partir do breakpoint grande. */}
      <div className="flex-1 overflow-y-auto flex flex-col lg:flex-row lg:overflow-hidden gap-4 p-4">
        <div className="flex-1 min-w-0 lg:overflow-y-auto">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="flex-wrap h-auto">
              {abasVisiveis.map((tab) => (
                <TabsTrigger key={tab.key} value={tab.key} className="text-xs">{tab.label}</TabsTrigger>
              ))}
            </TabsList>
            {abasVisiveis.map((tab) => (
              <TabsContent key={tab.key} value={tab.key} className="mt-4">
                <tab.Component
                  paciente={paciente}
                  cached={cache[tab.key]}
                  setCache={setCacheFns[tab.key]}
                />
              </TabsContent>
            ))}
          </Tabs>
        </div>

        <WorkspaceSidebar paciente={paciente} atendimentoHoje={atendimentoHoje} onRetryAtendimentoHoje={carregarAtendimentoHoje} />
      </div>
    </div>
  );
};

export default PacienteWorkspacePage;

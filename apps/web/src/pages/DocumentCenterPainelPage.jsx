import React, { useEffect, useState, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Files, FolderOpen, FilePlus2, Loader2 } from 'lucide-react';
import PageLayout from '@/components/PageLayout';
// Wave 2 — a tela passa a compor com o Design System. O contador virou um
// `Card` (ver CORREÇÃO abaixo — era `KpiCard` até a Padronização Global de
// Cards) e a mensagem de erro virou `WarningCard`: os dois já existiam e
// diziam exatamente o que estes cards genéricos diziam à mão.
// `Empty` migrado na Wave 10 (Data Entry Avançado, consolidação de imports).
import { Button, Card, CardSkeleton, WarningCard, Empty } from '@/design-system';
import pb from '@/lib/pocketbaseClient';
import { documentCenterService } from '@/services/documentCenterService';
import { formatDate } from '@/lib/formatters';
import GerarDocumentoWizard from '@/components/document-center/GerarDocumentoWizard';
// CORREÇÃO (2026-08-16, Padronização Global de Cards): os 3 cards reais desta
// página (contador de documentos, "Ações rápidas", "Documentos recentes") não
// tinham filete lateral — a regra "todo card real tem filete" (SDP-PO-015,
// revisão da tarde) não admite mais exceção para card genérico/KPI. `KpiCard`
// (DS) não tem prop de ícone, e a regra 4 exige ícone em todo card de
// contagem — trocado por um `Card` composto à mão (mesmo padrão de
// `ConferenciaCompetenciaPage.jsx`/`IndicatorCard`) para acomodar o ícone
// tonal. Tom `documento` no contador (é literalmente uma contagem de
// documentos); os outros dois cards (sem contador, sem categoria de negócio
// própria) usam `CARD_TOM_GENERICO` — padrão institucional em vez de inventar
// tom novo.
import { CARD_ACENTO, CARD_ACENTO_TONS, CARD_TINT_TONS, CARD_TOM_GENERICO } from '@/design-system/primitives/Card/Card.classes.js';

/**
 * DocumentCenterPainelPage — Painel (home) da Central de Documentos
 * (Sprint B1 · B-01, Plano Técnico de Implementação · Document Center,
 * BPS §8 Navegação: "Painel — home do módulo: atalhos + resumo (KPIs de
 * documentos gerados)")
 *
 * Achado que originou esta entrega: o backlog aprovado (DOCUMENT_CENTER_BPS.md
 * §11) separa B-01 ("Sidebar 'Documentos' + Painel") de B-02 ("Todos os
 * Documentos" — o que `DocumentCenterPage.jsx` sempre foi). B-01 nunca tinha
 * sido implementado — apenas o registro de rota (RT-03) vinha sendo
 * repetidamente adiado; o Painel em si nunca existiu. Esta entrega fecha B-01
 * integralmente: cria o Painel E resolve o registro de rota/RBAC/Sidebar que
 * RT-03 deixava pendente (sem essa integração, o módulo inteiro — todos os
 * artefatos já aprovados de AUD-001 a AUD-008 — permanecia inacessível pela
 * UI).
 *
 * Responsabilidade: exibir um resumo (KPI de total de documentos + últimos
 * gerados) e atalhos de navegação ("Todos os Documentos", "Gerar Documento").
 * Não implementa nenhuma lógica de busca/agregação própria — reaproveita
 * INTEGRALMENTE `documentCenterService.listarDocumentosCentro` (já aprovado,
 * AUD-001/reaberta), chamado aqui de duas formas distintas das já usadas por
 * `useDocumentCenter` (que é orientado a tabela paginada/ordenável — descabido
 * para um resumo de 5 itens sem controles): uma chamada com `perPage: 1` só
 * para ler `paginacao.totalItems` (contagem), outra com `perPage: 5,
 * ordenacao: 'recentes'` para os últimos documentos. Nenhum parâmetro novo,
 * nenhuma alteração em `documentCenterService.js`.
 *
 * O atalho "Gerar Documento" monta `GerarDocumentoWizard` (AUD-006, congelado,
 * não alterado) controlando apenas seu próprio `isOpen` local — isso também
 * fecha uma pendência já divulgada em AUD-007 ("o Wizard existe mas ainda não
 * tem nenhum ponto de entrada nesta página"). Não é escopo novo: é a
 * integração que faltava para um artefato já aprovado ficar utilizável.
 *
 * CORREÇÃO (2026-07-24, pós-entrega da reorganização de navegação — reportado
 * pelo usuário com print: "depois que clico em Novo e cancelo a operação ele
 * aparece a página anterior que tínhamos que era o painel"): o item de menu
 * "Novo" (`lib/menuConfig.js`) abre o Wizard por cima DESTA página via
 * `?gerar=1` — o Painel (agora fora do menu, só "preservado por
 * compatibilidade") continua sendo montado por baixo, então fechar/cancelar
 * o Wizard revelava exatamente a tela intermediária que a reorganização
 * pediu para eliminar do fluxo. Fix: quando o Wizard foi aberto por esse
 * ponto de entrada (`origemGerador`), fechar OU concluir com sucesso agora
 * navega para `/documentos-central/todos` ("Gerados" — já tinha rota/RBAC
 * próprios) em vez de só desmontar o modal; `replace: true` evita que o
 * usuário caia de volta aqui apertando "Voltar" do navegador. Quando o
 * Painel é acessado diretamente (link antigo, sem `?gerar=1`), o
 * comportamento é o de sempre — abrir/fechar o Wizard sem navegar embora,
 * já que a pessoa está genuinamente vendo esta página.
 */
const DocumentCenterPainelPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [carregando, setCarregando] = useState(true);
  const [totalDocumentos, setTotalDocumentos] = useState(null);
  const [recentes, setRecentes] = useState([]);
  const [erro, setErro] = useState(null);
  const [wizardAberto, setWizardAberto] = useState(false);

  // Padronização de navegação (2026-07-23) — o item de menu "Gerador"
  // aponta para /documentos-central?gerar=1: mesma página, mas com título
  // próprio ("Gerador" em vez de "Painel") por ter entrado por esse ponto
  // de navegação. Capturado uma única vez, na montagem (useState lazy),
  // ANTES do efeito abaixo remover o query param — puramente de exibição,
  // não afeta nenhuma lógica de geração/abertura do wizard.
  const [origemGerador] = useState(() => searchParams.get('gerar') === '1');

  // EPIC-022 Fase 2 (conclusão) — item "Gerador" da nova Central de
  // Documentos aponta para /documentos-central?gerar=1, abrindo direto o
  // Wizard já existente (mesmo componente do atalho abaixo) — só um novo
  // ponto de entrada de navegação, nenhuma lógica de geração nova.
  useEffect(() => {
    if (searchParams.get('gerar') === '1') {
      setWizardAberto(true);
      setSearchParams((prev) => { prev.delete('gerar'); return prev; }, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const contextoUsuario = { role: pb.authStore.model?.role };
      const [totalResp, recentesResp] = await Promise.all([
        documentCenterService.listarDocumentosCentro({ page: 1, perPage: 1, contextoUsuario }),
        documentCenterService.listarDocumentosCentro({ page: 1, perPage: 5, ordenacao: 'recentes', contextoUsuario }),
      ]);
      setTotalDocumentos(totalResp?.paginacao?.totalItems ?? 0);
      setRecentes(recentesResp?.dados || []);
    } catch (e) {
      console.error('[DocumentCenterPainelPage] carregar:', e);
      setErro(e.message || 'Erro ao carregar o painel de Documentos.');
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  // CORREÇÃO (2026-07-24 — ver cabeçalho do arquivo): só navega para longe
  // do Painel quando o Wizard foi aberto via o ponto de entrada "Novo"
  // (`origemGerador`) — vindo daí, o Painel nunca deveria ficar visível.
  const handleFecharWizard = () => {
    setWizardAberto(false);
    if (origemGerador) navigate('/documentos-central/todos', { replace: true });
  };
  const handleSucessoWizard = () => {
    setWizardAberto(false);
    if (origemGerador) {
      navigate('/documentos-central/todos', { replace: true });
    } else {
      carregar();
    }
  };

  return (
    <>
      <Helmet><title>{origemGerador ? 'Gerador' : 'Painel'} — Documentos</title></Helmet>
      <PageLayout
        title={origemGerador ? 'Gerador' : 'Painel'}
        icon={origemGerador ? FilePlus2 : Files}
        subtitle={origemGerador
          ? 'Gere novos documentos a partir dos modelos publicados.'
          : 'Visão geral de Documentos.'}
      >
        <div className="space-y-4">
          {/* A mensagem de erro deixa de ser um card genérico pintado à mão e
              passa a ser a forma que o DS já tem para mensagem: filete lateral
              de 3px no tom, com `role="status"` de brinde (E-02). */}
          {erro && <WarningCard tone="critical" title="Falha ao carregar" description={erro} />}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* "Rótulo + número grande" é a definição de KpiCard (Cap. 11).
                Enquanto o dado não chega, o esqueleto espelha a forma final —
                em vez de um spinner que não diz nada sobre o que vem.
                CORREÇÃO (2026-08-16): `KpiCard` do DS não aceita ícone, e a
                regra 4 exige ícone em todo card de contagem — substituído por
                um `Card` composto à mão com filete + ícone tonal no mesmo tom
                (`documento`), valor sempre em `text-ds-card-title`. */}
            {carregando ? (
              <CardSkeleton lines={1} header={false} />
            ) : (
              <Card className={`${CARD_ACENTO} ${CARD_ACENTO_TONS.documento}`}>
                <Card.Body className="flex items-center gap-3">
                  <span className={`flex items-center justify-center rounded-full h-9 w-9 shrink-0 ${CARD_TINT_TONS.documento.bg}`}>
                    <Files className={`h-4 w-4 ${CARD_TINT_TONS.documento.fg}`} />
                  </span>
                  <div>
                    <p className="text-xs text-muted-foreground">Documentos</p>
                    <p className="text-lg font-bold text-ds-card-title">
                      {totalDocumentos ?? '—'} <span className="text-xs font-normal text-muted-foreground">documentos</span>
                    </p>
                  </div>
                </Card.Body>
              </Card>
            )}

            <Card className={`sm:col-span-2 ${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]}`}>
              <Card.Header title="Ações rápidas" />
              <Card.Body>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    onClick={() => navigate('/documentos-central/todos')}
                    iconStart={<FolderOpen className="h-4 w-4" />}
                  >
                    Documentos Gerados
                  </Button>
                  <Button
                    variant="primary"
                    onClick={() => setWizardAberto(true)}
                    iconStart={<FilePlus2 className="h-4 w-4" />}
                  >
                    Novo Documento
                  </Button>
                </div>
              </Card.Body>
            </Card>
          </div>

          <Card className={`overflow-hidden ${CARD_ACENTO} ${CARD_ACENTO_TONS[CARD_TOM_GENERICO]}`}>
            <Card.Header title="Documentos recentes" />

            {carregando ? (
              <div className="p-6 flex justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : recentes.length === 0 ? (
              <Empty
                icon={<FolderOpen />}
                title="Nenhum documento gerado ainda"
                description='Use "Novo Documento" para criar o primeiro.'
              />
            ) : (
              <ul className="divide-y">
                {recentes.map((doc) => (
                  <li key={doc.id} className="p-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="font-medium truncate">{doc.titulo}</p>
                      <p className="text-xs text-muted-foreground">{doc.status} · Criado em {formatDate(doc.created)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </PageLayout>

      <GerarDocumentoWizard
        isOpen={wizardAberto}
        onClose={handleFecharWizard}
        onSuccess={handleSucessoWizard}
      />
    </>
  );
};

export default DocumentCenterPainelPage;

import React, { useEffect, useState } from 'react';
import { History, Loader2, AlertTriangle, Info, Layers } from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Badge, Alert, AlertTitle, AlertDescription, Empty } from '@/design-system';
import { documentCenterService } from '@/services/documentCenterService';
import { ACOES_HISTORICO } from '@/hooks/useDocGerados';

/**
 * DocumentCenterHistoricoPanel.jsx — "Ver Histórico"
 * (Fase 2 · B-05, Plano Técnico de Implementação · Document Center; BPS §7
 * "Histórico (da instância)" e §8 Navegação — ação secundária "Ver Histórico").
 *
 * REDESIGN COMPLETO (2026-07-24, a pedido explícito do usuário — corrige o
 * bug "botão Histórico cortado"): este painel deixou de ser um `Card`
 * encaixado numa coluna lateral de 380px (onde a lista de eventos ficava
 * espremida em `max-h-64` = 256px e o próprio botão que o abria disputava
 * espaço com Exportar/Favoritar/Tags na mesma linha estreita) e passou a
 * ser um `Sheet` (painel deslizante de largura própria, `sm:max-w-lg`,
 * altura total da tela com scroll natural) — mesmo padrão agora usado por
 * `DocumentCenterPropertiesPanel.jsx`. Aberto pelo botão "Histórico" da
 * nova `DocumentCenterToolbar.jsx`.
 *
 * "Cadeia de versões" (Sprint Técnico 2 · B-10 — Incremento 7) volta a
 * listar corretamente: o bug de unwrap `.items` de
 * `documentCenterService.obterCadeiaVersoes` foi corrigido nesta mesma
 * entrega (ver `documentCenterService.js`) — nenhuma mudança de lógica
 * necessária aqui, o componente já consumia a função corretamente.
 *
 * Reaproveita `ACOES_HISTORICO` — dicionário de rótulos, somente leitura —
 * de `useDocGerados.js`, sem alteração.
 */
const DocumentCenterHistoricoPanel = ({ documento, aberto, onFechar }) => {
  const [historico, setHistorico] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(null);

  const [cadeia, setCadeia] = useState([]);
  const [carregandoCadeia, setCarregandoCadeia] = useState(false);
  const [erroCadeia, setErroCadeia] = useState(null);

  useEffect(() => {
    if (!aberto || !documento?.id) {
      return;
    }
    let cancelado = false;
    setCarregando(true);
    setErro(null);
    documentCenterService
      .listarHistoricoDocumento(documento.id)
      .then((lista) => { if (!cancelado) setHistorico(lista || []); })
      .catch((e) => { if (!cancelado) setErro(e.message || String(e)); })
      .finally(() => { if (!cancelado) setCarregando(false); });
    return () => { cancelado = true; };
  }, [aberto, documento?.id]);

  useEffect(() => {
    if (!aberto || !documento?.documento_logico_id) {
      setCadeia([]);
      return;
    }
    let cancelado = false;
    setCarregandoCadeia(true);
    setErroCadeia(null);
    documentCenterService
      .obterCadeiaVersoes(documento.documento_logico_id)
      .then((lista) => { if (!cancelado) setCadeia(lista || []); })
      .catch((e) => { if (!cancelado) setErroCadeia(e.message || String(e)); })
      .finally(() => { if (!cancelado) setCarregandoCadeia(false); });
    return () => { cancelado = true; };
  }, [aberto, documento?.documento_logico_id]);

  if (!documento) return null;

  return (
    <Sheet open={aberto} onOpenChange={(v) => { if (!v) onFechar?.(); }}>
      <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2"><History className="h-4 w-4" /> Histórico do documento</SheetTitle>
          <SheetDescription className="truncate">{documento.titulo}</SheetDescription>
        </SheetHeader>

        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
            <div>
              <span className="text-muted-foreground">Status atual: </span>
              <Badge tone="neutral">{documento.status || '—'}</Badge>
            </div>
            <div>
              <span className="text-muted-foreground">Versão: </span>
              {documento.versao ?? '—'}
            </div>
            <div>
              <span className="text-muted-foreground">Gerado em: </span>
              {documento.created ? new Date(documento.created).toLocaleString('pt-BR') : '—'}
            </div>
            <div>
              <span className="text-muted-foreground">Última atualização: </span>
              {documento.updated ? new Date(documento.updated).toLocaleString('pt-BR') : '—'}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <Layers className="h-3.5 w-3.5" /> Cadeia de versões
              {carregandoCadeia && <Loader2 className="h-3 w-3 animate-spin" />}
            </div>

            {!documento.documento_logico_id ? (
              <Alert>
                <Info className="h-4 w-4" />
                <AlertTitle>Cadeia de versões do documento — indisponível</AlertTitle>
                <AlertDescription className="text-xs">
                  Este documento ainda não possui um Documento Lógico vinculado — não há cadeia para exibir.
                  Isso pode ocorrer em três cenários: o documento é anterior ao Document Center (Sprint Técnico 2 · B-10);
                  foi gerado depois da estrutura existir, mas antes de a geração vincular automaticamente um Documento
                  Lógico; ou, por outro motivo, nunca chegou a ser vinculado. Não simulado.
                </AlertDescription>
              </Alert>
            ) : erroCadeia ? (
              <Alert tone="critical">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Falha ao carregar a cadeia de versões</AlertTitle>
                <AlertDescription className="text-xs break-all">{erroCadeia}</AlertDescription>
              </Alert>
            ) : (
              <div className="space-y-1.5">
                {cadeia.map((v) => (
                  <div
                    key={v.id}
                    className={`flex items-center justify-between gap-2 p-2 rounded-md border text-xs ${
                      v.id === documento.id ? 'bg-primary/5 border-primary/30' : 'bg-muted/20'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Badge tone="neutral" className="shrink-0">
                        {`v${v.versao ?? '—'}`}
                      </Badge>
                      <span className="truncate">{v.titulo}</span>
                    </div>
                    <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                      {v.created ? new Date(v.created).toLocaleDateString('pt-BR') : '—'}
                    </span>
                  </div>
                ))}
                {cadeia.length <= 1 && (
                  <p className="text-[11px] text-muted-foreground italic">
                    Única versão existente — a geração de novas versões deste documento ainda não é uma ação disponível
                    (fora do escopo estrutural de B-10).
                  </p>
                )}
              </div>
            )}
          </div>

          {erro && (
            <Alert tone="critical">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Falha ao carregar histórico</AlertTitle>
              <AlertDescription className="text-xs break-all">{erro}</AlertDescription>
            </Alert>
          )}

          {carregando ? (
            <div className="flex justify-center py-4">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            </div>
          ) : !erro && historico.length === 0 ? (
            <Empty
              icon={<History />}
              title="Nenhum evento registrado"
              description="Este documento ainda não possui registros de histórico."
            />
          ) : (
            <div className="space-y-2">
              {historico.map((h) => (
                <div key={h.id} className="flex items-start justify-between gap-3 p-2 rounded-md border bg-muted/20">
                  <div className="min-w-0">
                    <p className="text-xs font-medium">{ACOES_HISTORICO[h.acao] || h.acao}</p>
                    {h.descricao && <p className="text-[11px] text-muted-foreground truncate">{h.descricao}</p>}
                  </div>
                  <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                    {h.created ? new Date(h.created).toLocaleString('pt-BR') : '—'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default DocumentCenterHistoricoPanel;

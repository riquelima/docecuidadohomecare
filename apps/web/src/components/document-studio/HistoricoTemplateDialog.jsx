/**
 * document-studio/HistoricoTemplateDialog.jsx — EPIC-021, Document Studio,
 * Estágio 2. Lista o histórico de versões de um template (`historicoTemplate`
 * do hook → `historicoDoStudio` → Document API → Template Registry,
 * `historico[]` = { versao, motivo, autor, data } por snapshot — CT-09).
 * Somente leitura — nenhuma escrita, nenhuma seleção de versão para reverter
 * (fora de escopo do Estágio 2; o histórico aqui é só visibilidade/auditoria).
 */
import React, { useEffect, useState } from 'react';
import BaseModal from '@/components/BaseModal';
import { Badge, Alert, AlertDescription } from '@/design-system';
import { Loader2, AlertTriangle } from 'lucide-react';

function formatarData(iso) {
  if (!iso) return '—';
  try { return new Date(iso).toLocaleString('pt-BR'); } catch { return iso; }
}

export default function HistoricoTemplateDialog({ isOpen, onClose, template, historicoTemplate }) {
  const [carregando, setCarregando] = useState(true);
  const [entradas, setEntradas] = useState([]);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    if (!isOpen || !template) return;
    setCarregando(true);
    setErro(null);
    try {
      const lista = historicoTemplate(template.id) ?? [];
      setEntradas([...lista].reverse()); // mais recente primeiro
    } catch (e) {
      setErro(e.message || String(e));
    } finally {
      setCarregando(false);
    }
  }, [isOpen, template, historicoTemplate]);

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={`Histórico de versões — ${template?.nome ?? ''}`}
      description="Cada edição salva gera uma nova versão (snapshot da árvore ANTES da escrita — CT-09). Somente leitura."
      size="md"
      hideFooter
    >
      {carregando ? (
        <div className="flex items-center justify-center py-6 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin mr-2" /> Carregando…
        </div>
      ) : erro ? (
        <Alert tone="critical">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="text-xs">{erro}</AlertDescription>
        </Alert>
      ) : entradas.length === 0 ? (
        <div className="text-sm text-muted-foreground py-4 text-center">Nenhuma versão anterior registrada ainda.</div>
      ) : (
        <ul className="divide-y border rounded-md">
          {entradas.map((h, i) => (
            <li key={h.versao ?? i} className="p-2.5 flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-medium">Versão {h.versao ?? '—'}</div>
                <div className="text-xs text-muted-foreground">{h.motivo || 'sem motivo registrado'}</div>
              </div>
              <div className="text-right shrink-0">
                <Badge tone="neutral">{h.autor || 'autor desconhecido'}</Badge>
                <div className="text-[11px] text-muted-foreground mt-1">{formatarData(h.data)}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </BaseModal>
  );
}

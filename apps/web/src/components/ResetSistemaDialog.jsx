/**
 * components/ResetSistemaDialog.jsx — DECISION-001 (2026-08-02), ETAPA 1/2/6.
 *
 * Diálogo único de "Formatar Sistema" (Reset) — antes existiam DUAS cópias
 * independentes da mesma funcionalidade: a versão agrupada por Card
 * (`ConfiguracoesPage.jsx` > AbaBackup, mais recente, Wave Backup UX + Reset
 * UX + Governança 2026-08-02) e uma versão mais simples, em lista plana,
 * dentro de `UsuariosPage.jsx` (2026-07-21). As duas já delegavam a mesma
 * lógica de negócio a `resetService`/`lib/moduleRegistry.js` — só a MARCAÇÃO
 * (JSX) estava duplicada, com uma divergência real: a versão de
 * `UsuariosPage.jsx` mostrava a descrição de cada item (`opcao.desc`), a de
 * `ConfiguracoesPage.jsx` não. Extraído para cá, com a descrição preservada
 * (a versão mais completa das duas), e as duas telas passaram a consumir
 * este único componente — "uma lista, um lugar" (mesmo princípio que já
 * motivou `moduleRegistry.js` inteiro, ver seu histórico) agora vale também
 * para a MARCAÇÃO do diálogo, não só para o catálogo de coleções.
 *
 * ETAPA 1 (auditoria de coerência): além de reunificar a UI, este componente
 * torna visível o que `AUTO_BLOCKERS` (`lib/moduleRegistry.js`) já fazia
 * silenciosamente — ao marcar um item que tem filhos obrigatórios (ex.:
 * "Modelos de Documentos (legado)" força a remoção de "Versões de Modelos
 * (legado)", "Histórico de Documentos Gerados" e "Documentos Gerados"
 * junto), o usuário agora VÊ esse efeito colateral no próprio card, em vez
 * de descobrir depois de já ter apagado. Comportamento de exclusão em si
 * (`resetService.executarReset`) não foi alterado — só passou a ser
 * explicado antes de acontecer, que é exatamente o que a ETAPA 1 pediu
 * ("o usuário deve entender exatamente o que cada opção faz").
 */
import React, { useState, useEffect } from 'react';
import { Badge, Button, Card, Field, Input } from '@/design-system';
import BaseModal from '@/components/BaseModal';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import * as resetService from '@/services/resetService';
import { agruparPorModulo, AUTO_BLOCKERS } from '@/lib/moduleRegistry';

const RESET_OPCOES = resetService.listarModulos();
const RESET_GRUPOS = agruparPorModulo(RESET_OPCOES);
const LABEL_POR_CHAVE = Object.fromEntries(RESET_OPCOES.map((o) => [o.key, o.label]));

export default function ResetSistemaDialog({ isOpen, onClose, onSuccess }) {
  const [selecao, setSelecao] = useState([]);
  const [confirmText, setConfirmText] = useState('');
  const [loading, setLoading] = useState(false);

  // Estado local sempre reinicia ao (re)abrir — mesmo comportamento das
  // duas implementações originais (cada uma zerava `resetSelecao`/
  // `resetConfirmText` no onClick do botão que abre o modal).
  useEffect(() => {
    if (isOpen) {
      setSelecao([]);
      setConfirmText('');
    }
  }, [isOpen]);

  const fechar = () => { if (!loading) onClose(); };

  const handleReset = async () => {
    if (confirmText !== resetService.RESET_KEYWORD || selecao.length === 0) return;
    setLoading(true);
    try {
      const { total } = await resetService.executarReset(selecao);
      toast.success(`Concluído. ${total} registro(s) removido(s).`);
      onSuccess?.(total);
      onClose();
    } catch (err) {
      toast.error('Erro: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={fechar}
      size="lg"
      title={<span className="flex items-center gap-2 text-red-700 dark:text-red-400"><AlertTriangle className="h-5 w-5" />Formatar Sistema</span>}
      description={<>Selecione o que deseja apagar. Esta operação é <strong>irreversível</strong>.</>}
      footer={(
        <>
          <Button variant="outline" onClick={fechar} disabled={loading}>Cancelar</Button>
          <Button
            onClick={handleReset}
            disabled={selecao.length === 0 || confirmText !== resetService.RESET_KEYWORD || loading}
            variant="danger"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? 'Formatando...' : `Apagar ${selecao.length} item(ns)`}
          </Button>
        </>
      )}
    >
      <div className="space-y-4 py-2">
        <label className="flex items-center justify-between gap-3 rounded-lg border-2 p-2.5 cursor-pointer hover:bg-muted/30">
          <span className="flex items-center gap-3">
            <input type="checkbox" className="h-4 w-4 accent-red-600" checked={selecao.length === RESET_OPCOES.length} onChange={(e) => setSelecao(e.target.checked ? RESET_OPCOES.map((o) => o.key) : [])} disabled={loading} />
            <span className="font-semibold text-foreground">Selecionar tudo</span>
          </span>
          <span className="text-xs text-muted-foreground">{selecao.length} de {RESET_OPCOES.length} selecionado(s)</span>
        </label>

        {selecao.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {RESET_GRUPOS.map((g) => {
              const selecionados = g.colecoes.filter((k) => selecao.includes(k)).length;
              if (selecionados === 0) return null;
              return <Badge key={g.label} tone="neutral">{g.label} ({selecionados})</Badge>;
            })}
          </div>
        )}

        <div className="space-y-3">
          {RESET_GRUPOS.map((g) => (
            <Card key={g.label}>
              <Card.Header
                title={g.label}
                action={<Badge tone="neutral">{g.colecoes.length} coleções</Badge>}
              />
              <Card.Body>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {g.modulos.map((opcao) => {
                    const checked = selecao.includes(opcao.key);
                    // ETAPA 1 — torna visível o AUTO_BLOCKERS: se este item
                    // força a remoção de outras coleções (relação
                    // obrigatória, ver lib/moduleRegistry.js), o usuário vê
                    // exatamente quais, ANTES de marcar a caixa.
                    const filhosForcados = (AUTO_BLOCKERS[opcao.key] || []).map((k) => LABEL_POR_CHAVE[k] || k);
                    return (
                      <label key={opcao.key} className="flex items-start gap-2.5 rounded-lg border p-2.5 cursor-pointer hover:bg-muted/20" style={{ borderColor: checked ? 'rgb(239 68 68 / 0.4)' : '', background: checked ? 'rgb(239 68 68 / 0.04)' : '' }}>
                        <input type="checkbox" className="h-4 w-4 shrink-0 mt-0.5 accent-red-600" checked={checked} onChange={(e) => setSelecao((prev) => e.target.checked ? [...prev, opcao.key] : prev.filter((k) => k !== opcao.key))} disabled={loading} />
                        <div className="min-w-0">
                          <span className="text-sm font-medium text-foreground block truncate">{opcao.label}</span>
                          {opcao.desc && <span className="text-xs text-muted-foreground block mt-0.5">{opcao.desc}</span>}
                          {filhosForcados.length > 0 && (
                            <span className="text-xs text-red-700 dark:text-red-400 block mt-0.5">
                              Também remove: {filhosForcados.join(', ')}.
                            </span>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              </Card.Body>
            </Card>
          ))}
        </div>

        {selecao.length > 0 && (
          <div className="space-y-2 rounded-xl border border-red-200 bg-red-50 dark:border-red-900/40 dark:bg-red-900/10 p-3">
            <Field label={<>Digite <span className="font-bold text-red-600">{resetService.RESET_KEYWORD}</span> para confirmar:</>}>
              <Input value={confirmText} onChange={(e) => setConfirmText(e.target.value.toUpperCase())} placeholder={resetService.RESET_KEYWORD} className="font-mono" disabled={loading} />
            </Field>
          </div>
        )}
      </div>
    </BaseModal>
  );
}

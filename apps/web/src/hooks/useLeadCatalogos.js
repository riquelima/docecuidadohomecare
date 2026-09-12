/**
 * hooks/useLeadCatalogos.js
 * EPIC-CRM-001 — carrega os catálogos configuráveis do CRM (Origem,
 * Temperatura, Status do Pipeline) a partir de `leads_catalogos`, com
 * fallback estático em caso de falha — mesmo padrão de
 * `useEscalaCatalogos.js` (Motor de Escalas).
 *
 * Uso:
 * ```jsx
 * const { origens, temperaturas, status, loading } = useLeadCatalogos();
 * ```
 */
import { useState, useEffect } from 'react';
import { listarCatalogo } from '@/services/leadService';
import { LEAD_PIPELINE_HEX } from '@/lib/statusColors';

// ── Fallback estático — usado apenas se a collection estiver vazia/indisponível ──
const FALLBACK = {
  origem: [
    { codigo: 'google', nome: 'Google' }, { codigo: 'instagram', nome: 'Instagram' },
    { codigo: 'facebook', nome: 'Facebook' }, { codigo: 'whatsapp', nome: 'WhatsApp' },
    { codigo: 'telefone', nome: 'Telefone' }, { codigo: 'site', nome: 'Site' },
    { codigo: 'indicacao', nome: 'Indicação' }, { codigo: 'hospital', nome: 'Hospital' },
    { codigo: 'medico', nome: 'Médico' }, { codigo: 'parceiro', nome: 'Parceiro' },
    { codigo: 'outro', nome: 'Outro' },
  ],
  temperatura: [
    { codigo: 'frio', nome: 'Frio' }, { codigo: 'morno', nome: 'Morno' },
    { codigo: 'quente', nome: 'Quente' }, { codigo: 'fechado', nome: 'Fechado' },
    { codigo: 'perdido', nome: 'Perdido' },
  ],
  // `cor` aqui é só o fallback estático (statusColors.js) — a fonte real de
  // verdade é o campo `cor` de cada registro em `leads_catalogos`, editável
  // pelo usuário. Este fallback só é usado se a collection estiver vazia/
  // indisponível (ver comentário do FALLBACK acima).
  //
  // PROGRAMA DE IMPLEMENTAÇÃO ADR-CRM-004 (2026-08-16): `proposta_rascunho`,
  // `contrato_rascunho` e `contrato_vigente` foram removidos deste fallback
  // — não são estados do Lead (eram estados emprestados de Proposta/
  // Contrato). `LEAD_PIPELINE_HEX` também não os exporta mais (ver
  // statusColors.js) — mantê-los aqui quebraria com `cor: undefined`.
  status: [
    { codigo: 'novo_lead', nome: 'Novo Lead', cor: LEAD_PIPELINE_HEX.novo_lead },
    { codigo: 'contato_inicial', nome: 'Contato Inicial', cor: LEAD_PIPELINE_HEX.contato_inicial },
    { codigo: 'estudo_comercial', nome: 'Estudo Comercial', cor: LEAD_PIPELINE_HEX.estudo_comercial },
    { codigo: 'proposta_enviada', nome: 'Proposta Enviada', cor: LEAD_PIPELINE_HEX.proposta_enviada },
    { codigo: 'negociacao', nome: 'Negociação', cor: LEAD_PIPELINE_HEX.negociacao },
    { codigo: 'ganho', nome: 'Ganho', cor: LEAD_PIPELINE_HEX.ganho },
    { codigo: 'perdido', nome: 'Perdido', cor: LEAD_PIPELINE_HEX.perdido },
    { codigo: 'cancelado', nome: 'Cancelado', cor: LEAD_PIPELINE_HEX.cancelado },
  ],
};

export function useLeadCatalogos() {
  const [origens, setOrigens] = useState([]);
  const [temperaturas, setTemperaturas] = useState([]);
  const [status, setStatus] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelado = false;
    async function carregar() {
      try {
        setLoading(true);
        const [o, t, s] = await Promise.all([
          listarCatalogo('origem'), listarCatalogo('temperatura'), listarCatalogo('status'),
        ]);
        if (cancelado) return;
        setOrigens(o?.length ? o : FALLBACK.origem);
        setTemperaturas(t?.length ? t : FALLBACK.temperatura);
        setStatus(s?.length ? s : FALLBACK.status);
      } catch (err) {
        if (cancelado) return;
        console.warn('[useLeadCatalogos] Falha ao carregar catálogos, usando fallback estático:', err?.message);
        setOrigens(FALLBACK.origem); setTemperaturas(FALLBACK.temperatura); setStatus(FALLBACK.status);
      } finally {
        if (!cancelado) setLoading(false);
      }
    }
    carregar();
    return () => { cancelado = true; };
  }, []);

  return { origens, temperaturas, status, loading };
}

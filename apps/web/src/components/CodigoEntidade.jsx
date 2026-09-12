
import React from 'react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Badge } from '@/design-system';
import { Info } from 'lucide-react';

/**
 * CodigoEntidade — Exibe o código de uma entidade com tooltip explicativo.
 * ADR-D030: Padrão Oficial de Identificação.
 *
 * @param {string} codigo — ex: "LD-07072026-0001"
 * @param {'lead'|'estudo_comercial'|'proposta'|'contrato'|'cliente'|'paciente'} tipo
 * @param {string} [className]
 */
const PREFIXOS = {
  lead: { sigla: 'LD', nome: 'Lead' },
  estudo_comercial: { sigla: 'EC', nome: 'Estudo Comercial' },
  simulacao: { sigla: 'SM', nome: 'Simulação' },
  proposta: { sigla: 'PR', nome: 'Proposta' },
  contrato: { sigla: 'CT', nome: 'Contrato' },
  cliente: { sigla: 'CL', nome: 'Cliente' },
  paciente: { sigla: 'PA', nome: 'Paciente' },
  plano: { sigla: 'PL', nome: 'PAD' },
};

function parseCodigoTooltip(codigo, tipo) {
  if (!codigo) return null;
  const info = PREFIXOS[tipo];
  if (!info) return { prefixo: codigo, data: '', seq: '' };

  const partes = codigo.split('-');
  if (partes.length === 3) {
    const dataStr = partes[1];
    const dataFormatada = dataStr.length === 8
      ? `${dataStr.slice(0, 2)}/${dataStr.slice(2, 4)}/${dataStr.slice(4)}`
      : dataStr;
    return { prefixo: info.sigla, nome: info.nome, data: dataFormatada, seq: partes[2] };
  }
  // Formato global (CL-000001)
  if (partes.length === 2) {
    return { prefixo: info.sigla, nome: info.nome, data: null, seq: partes[1] };
  }
  return { prefixo: codigo, nome: info?.nome || '', data: '', seq: '' };
}

const CodigoEntidade = ({ codigo, tipo, className }) => {
  const parsed = parseCodigoTooltip(codigo, tipo);
  if (!parsed || !codigo) return null;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge tone="neutral" icon={<Info className="h-3 w-3 text-muted-foreground" />} className={`cursor-help ${className || ''}`}>
            {codigo}
          </Badge>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="text-xs">
          <div className="space-y-0.5">
            <p className="font-semibold">{parsed.nome}</p>
            {parsed.data && <p>Criado em: {parsed.data}</p>}
            <p>Sequencial: {parsed.seq}</p>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export default CodigoEntidade;
export { PREFIXOS };

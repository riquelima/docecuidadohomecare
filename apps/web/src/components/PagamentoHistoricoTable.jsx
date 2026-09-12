
import React, { useState, useEffect, useCallback } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button, Skeleton } from '@/design-system';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Trash2, Info, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { historicoPagamentos as histSvc } from '@/services/financeiroService'; // A0.3: DAL
import BaseConfirmDialog from '@/components/BaseConfirmDialog';
import { formatCurrency } from '@/lib/formatters';

// P4: formatCurrency → @/lib/formatters (formatCurrency)

const PagamentoHistoricoTable = ({ pagamentoId, onPaymentDeleted, onDeleteHistory }) => {
  const [historico, setHistorico] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  const fetchHistorico = useCallback(async () => {
    if (!pagamentoId) return;
    setLoading(true);
    try {
      // PERF-042. A0.3: via service
      const items = await histSvc.listar(200, {
        filter: `pagamento_id = "${pagamentoId}"`,
        sort: '-data_pagamento',
      });
      setHistorico(items);
    } catch (error) {
      console.error('Error fetching history:', error);
      toast.error('Erro ao carregar histórico de pagamentos.');
    } finally {
      setLoading(false);
    }
  }, [pagamentoId]);

  useEffect(() => {
    fetchHistorico();
  }, [fetchHistorico]);

  const handleDeleteClick = (item) => {
    setSelectedItem(item);
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!selectedItem) return;
    
    try {
      await onDeleteHistory(selectedItem.id, pagamentoId);
      toast.success('Registro de pagamento excluído.');
      setDeleteModalOpen(false);
      fetchHistorico();
      if (onPaymentDeleted) onPaymentDeleted();
    } catch (error) {
      toast.error('Erro ao excluir registro.');
    }
  };

  if (loading) {
    return (
      <div className="p-4 bg-muted/30 rounded-lg">
        <Skeleton delay={0} className="h-6 w-48 mb-4" />
        <div className="space-y-2">
          <Skeleton delay={0} className="h-10 w-full" />
          <Skeleton delay={0} className="h-10 w-full" />
        </div>
      </div>
    );
  }

  if (historico.length === 0) {
    return (
      <div className="p-6 text-center text-sm text-muted-foreground bg-muted/20 rounded-lg">
        Nenhum pagamento registrado para este mês ainda.
      </div>
    );
  }

  return (
    <div className="p-4 bg-muted/10 border-y shadow-inner">
      <h4 className="text-sm font-semibold text-foreground mb-3 px-2">Histórico de Pagamentos Lançados</h4>
      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead className="w-[120px]">Data</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead>Método</TableHead>
              <TableHead>Observações</TableHead>
              <TableHead className="text-right w-[80px]">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {historico.map((item) => (
              <TableRow key={item.id} className="hover:bg-muted/40 transition-colors">
                <TableCell className="font-medium text-sm">
                  {new Date(item.data_pagamento).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                </TableCell>
                <TableCell className="text-sm text-foreground font-medium">
                  {formatCurrency(item.valor_pagamento)}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {item.metodo_pagamento}
                </TableCell>
                <TableCell>
                  {item.observacoes ? (
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className="flex items-center gap-1 text-muted-foreground cursor-help">
                            <Info className="h-4 w-4" />
                            <span className="truncate max-w-[200px] inline-block text-xs">{item.observacoes}</span>
                          </div>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-[300px] text-sm break-words">
                          <p>{item.observacoes}</p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  ) : (
                    <span className="text-muted-foreground/50 text-xs">-</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" onClick={() => handleDeleteClick(item)} title="Excluir" aria-label="Excluir">
                    <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <BaseConfirmDialog 
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title="Excluir Registro de Pagamento"
        description="Tem certeza que deseja deletar este registro de pagamento? O saldo e o status do mês serão recalculados automaticamente."
        loading={false}
      />
    </div>
  );
};

export default PagamentoHistoricoTable;

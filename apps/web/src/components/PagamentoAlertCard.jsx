
import React, { useEffect, useState } from 'react';
import { Alert, Skeleton } from '@/design-system';
import { AlertCircle } from 'lucide-react';
import { usePagamentos } from '@/hooks/usePagamentos';

/**
 * PagamentoAlertCard — DS-020G (2026-08-01): consolidado sobre o `Alert`
 * oficial do Design System (família 9), tone="critical" — antes era um Card
 * artesanal com vermelho hardcoded (`border-red-200 bg-red-50 text-red-600/
 * 800`). Mudança apenas visual: mesma contagem, mesmo hook, mesmo texto.
 */
const PagamentoAlertCard = ({ refreshTrigger }) => {
  const { getPagamentosPendentes } = usePagamentos();
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadCount = async () => {
      setLoading(true);
      const total = await getPagamentosPendentes();
      setCount(total);
      setLoading(false);
    };

    loadCount();
  }, [refreshTrigger, getPagamentosPendentes]);

  if (loading) {
    return (
      <Alert tone="critical" className="mb-6">
        <div className="flex items-center gap-3">
          <Skeleton delay={0} className="h-5 w-5 shrink-0 rounded-full" />
          <Skeleton delay={0} className="h-5 w-48" />
        </div>
      </Alert>
    );
  }

  return (
    <Alert tone="critical" className="mb-6">
      <div className="flex items-center gap-3">
        <AlertCircle className="h-5 w-5 shrink-0" />
        <p className="text-sm font-medium">
          {count} {count === 1 ? 'pagamento pendente' : 'pagamentos pendentes'}
        </p>
      </div>
    </Alert>
  );
};

export default PagamentoAlertCard;

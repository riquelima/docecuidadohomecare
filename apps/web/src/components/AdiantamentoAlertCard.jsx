
import React, { useEffect, useState } from 'react';
import { Alert, Skeleton } from '@/design-system';
import { AlertCircle } from 'lucide-react';
import { useAdiantamentos } from '@/hooks/useAdiantamentos';

/**
 * AdiantamentoAlertCard — DS-020G (2026-08-01): consolidado sobre o `Alert`
 * oficial do Design System (família 9), tone="attention" — antes era um Card
 * artesanal com âmbar hardcoded (`border-amber-200 bg-amber-50 text-amber-
 * 600/800`). Mudança apenas visual: mesma contagem, mesmo hook, mesmo texto.
 */
const AdiantamentoAlertCard = ({ refreshTrigger }) => {
  const { getAdiantamentosCurrentMonth } = useAdiantamentos();
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadCount = async () => {
      setLoading(true);
      const total = await getAdiantamentosCurrentMonth();
      setCount(total);
      setLoading(false);
    };

    loadCount();
  }, [refreshTrigger, getAdiantamentosCurrentMonth]);

  if (loading) {
    return (
      <Alert tone="attention" className="mb-6">
        <div className="flex items-center gap-3">
          <Skeleton delay={0} className="h-5 w-5 shrink-0 rounded-full" />
          <Skeleton delay={0} className="h-5 w-48" />
        </div>
      </Alert>
    );
  }

  return (
    <Alert tone="attention" className="mb-6">
      <div className="flex items-center gap-3">
        <AlertCircle className="h-5 w-5 shrink-0" />
        <p className="text-sm font-medium">
          {count} {count === 1 ? 'adiantamento lançado' : 'adiantamentos lançados'} este mês
        </p>
      </div>
    </Alert>
  );
};

export default AdiantamentoAlertCard;

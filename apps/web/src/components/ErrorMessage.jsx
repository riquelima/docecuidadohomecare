
import React from 'react';
import { AlertCircle } from 'lucide-react';
// Wave 2 — Button do Design System.
import { Button } from '@/design-system';

const ErrorMessage = ({ message, onRetry }) => {
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-destructive/20 bg-destructive/5 p-8">
      <AlertCircle className="h-12 w-12 text-destructive" />
      <div className="text-center">
        <h3 className="font-semibold text-foreground">Erro ao carregar dados</h3>
        <p className="mt-1 text-sm text-muted-foreground">{message}</p>
      </div>
      {onRetry && (
        <Button onClick={onRetry} variant="outline" size="compact">
          Tentar novamente
        </Button>
      )}
    </div>
  );
};

export default ErrorMessage;

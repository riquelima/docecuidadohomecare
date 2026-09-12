import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
// Wave 2 — Button do Design System.
import { Button } from '@/design-system';

/**
 * ErrorBoundary — captura erros de renderização em qualquer componente filho
 * e exibe uma tela de fallback amigável em vez de uma tela branca.
 *
 * Uso:
 *   <ErrorBoundary>
 *     <MeuComponente />
 *   </ErrorBoundary>
 *
 * Aceita prop `fallback` para substituir o UI padrão:
 *   <ErrorBoundary fallback={<p>Algo deu errado.</p>}>
 *     <MeuComponente />
 *   </ErrorBoundary>
 */
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    // Em produção, substitua por um serviço de monitoramento (ex.: Sentry)
    console.error('[ErrorBoundary] Erro não tratado:', error, info.componentStack);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    if (this.props.fallback) {
      return this.props.fallback;
    }

    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 p-8 text-center">
        <div className="rounded-full bg-destructive/10 p-4">
          <AlertTriangle className="h-8 w-8 text-destructive" />
        </div>
        <div className="max-w-sm">
          <p className="font-semibold text-foreground text-lg">Algo deu errado</p>
          <p className="text-sm text-muted-foreground mt-1">
            Ocorreu um erro inesperado nesta seção. Tente recarregar a página ou entre em contato com o suporte se o problema persistir.
          </p>
          {this.state.error?.message && (
            <p className="text-xs text-muted-foreground/70 mt-2 font-mono bg-muted rounded px-2 py-1 break-all">
              {this.state.error.message}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          {/* O ícone deixa de ser filho com margem manual (`mr-2`) e passa a
              ser slot: o espaçamento vem do `gap` do próprio botão. */}
          <Button
            variant="outline"
            size="compact"
            onClick={this.handleReset}
            iconStart={<RefreshCw className="h-4 w-4" />}
          >
            Tentar novamente
          </Button>
          <Button variant="outline" size="compact" onClick={() => window.location.reload()}>
            Recarregar página
          </Button>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;

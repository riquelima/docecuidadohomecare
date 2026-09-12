import { useEffect } from 'react';
import { isTestEnvironment } from '@/lib/testEnvironment';

export default function TestEnvironmentBanner() {
  const enabled = isTestEnvironment();
  useEffect(() => {
    if (!enabled) return undefined;
    const title = '[TESTE] SalutisCareOS';
    document.title = title;
    const observer = new MutationObserver(() => { if (document.title !== title) document.title = title; });
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [enabled]);
  if (!enabled) return null;
  return (
    <div className="test-environment-banner" data-testid="test-environment-banner" role="status">
      <strong className="test-environment-badge">TESTE</strong>
      <span>AMBIENTE DE TESTE — dados exclusivamente fictícios</span>
    </div>
  );
}

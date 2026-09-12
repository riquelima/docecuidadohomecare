
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Compass } from 'lucide-react';
import PageLayout from '@/components/PageLayout';
import { Button, EmptyCard } from '@/design-system';

/**
 * NotFoundPage — BUGFIX-017 (BUG-E2E-003, 2026-08-19).
 *
 * Causa raiz: o <Routes> autenticado em App.jsx nunca teve uma rota
 * coringa (`path="*"`) — qualquer caminho sem correspondência exata
 * (link antigo, favorito desatualizado, erro de digitação na URL, ou a
 * própria rota `/pad` testada na missão E2E, que nunca existiu — a real é
 * `/plano-assistencial`) renderiza a área de conteúdo totalmente em
 * branco dentro do AppShell, sem nenhuma orientação de saída. Como a
 * ausência de rota coringa é estrutural do roteador, isso reproduz para
 * QUALQUER caminho inválido, não apenas `/pad` — o achado generaliza a
 * descrição original do BUG-E2E-003.
 *
 * Correção puramente aditiva: nova página + 1 rota coringa no final da
 * lista de rotas autenticadas (App.jsx), fora de qualquer `RoleGuard`
 * (mesmo padrão já usado pelos redirects permanentes de `/cadastro`,
 * `/gestao-documentos` e `/documentos-central/publicacoes` — uma rota de
 * "caminho não existe" não deve exigir nenhuma permissão específica).
 * Nenhuma rota existente foi alterada.
 */
export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <PageLayout title="Página não encontrada" icon={Compass}>
      <Helmet>
        <title>Página não encontrada</title>
      </Helmet>
      <div className="flex items-center justify-center py-16">
        <div className="w-full max-w-md">
          <EmptyCard
            icon={<Compass className="h-6 w-6" aria-hidden="true" />}
            title="Este endereço não existe no sistema"
            description="O link pode estar desatualizado ou o endereço foi digitado incorretamente. Volte para o Dashboard para continuar navegando."
            action={
              <Button variant="primary" onClick={() => navigate('/dashboard')}>
                Voltar ao Dashboard
              </Button>
            }
          />
        </div>
      </div>
    </PageLayout>
  );
}

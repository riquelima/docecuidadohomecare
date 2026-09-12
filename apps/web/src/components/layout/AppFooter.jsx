/**
 * AppFooter.jsx — Rodapé Institucional Global · Salutis Care OS
 * ============================================================================
 * UX-FOOTER-001 (2026-08-01, execução autônoma — ver relatório final da wave
 * para o registro de cada decisão tomada sem pausar por aprovação).
 *
 * PERTENCE EXCLUSIVAMENTE AO APPSHELL — nunca a uma página. É por isso que
 * vive em `components/layout/`, ao lado (futuro) de outras peças de chrome
 * de layout, e é montado uma única vez em `AppShell.jsx`, exatamente como
 * `Header`/`Sidebar`/`PageHeader`. Nenhuma página importa este arquivo —
 * verificado por `AppFooter.arquitetura.test.js`.
 *
 * IDENTIDADE VISUAL — ver o cabeçalho de `AppFooter.classes.js` para a
 * justificativa token-a-token de "mesma identidade do Header" (gradiente,
 * altura, borda, texto). Resumo: reaproveita os MESMOS tokens que o próprio
 * AppShell já usa para pintar o chrome do cabeçalho — não inventa cor,
 * altura ou raio novos, mesmo raciocínio já registrado na "PADRONIZAÇÃO
 * GLOBAL DA ACTION BAR" (`components/ui/action-bar.jsx`).
 *
 * CONTEÚDO
 *   Esquerda — copyright com ano dinâmico (`new Date().getFullYear()`,
 *   recalculado a cada render — nunca um literal fixo, exigência explícita
 *   da wave). Não reaproveita `COMPANY_COPYRIGHT` de `lib/branding.js`: além
 *   de citar a EMPRESA (Doce Cuidado Home Care) em vez da PLATAFORMA
 *   (Salutis Care OS — o texto pedido pela wave é "© {ano} Salutis Care OS"),
 *   aquele valor é uma string calculada uma vez no carregamento do módulo,
 *   não a cada render — o oposto do "ano deve ser dinâmico" pedido aqui.
 *
 *   Direita — 3 links. Nenhuma das 3 páginas de destino existe hoje no
 *   sistema (nenhuma rota `/politica-privacidade`, `/termos-de-uso` ou
 *   `/suporte` — levantamento feito antes de implementar). Criar 3 páginas
 *   novas seria "novo módulo", fora do escopo desta wave ("NÃO expandir
 *   escopo"). Decisão autônoma (menor dívida técnica, mais reuso):
 *     - "Suporte" reaproveita o mecanismo de ajuda contextual JÁ EXISTENTE
 *       (`useHelp().openHelp()` — o mesmo painel que o "?" de cada página
 *       já abre). Zero arquitetura nova.
 *     - "Política de Privacidade"/"Termos de Uso" abrem um `BaseModal` (o
 *       padrão oficial de modal do sistema — "Todo modal do sistema deve
 *       reutilizar este componente", ver `BaseModal.jsx`) com o texto
 *       institucional ainda em elaboração. Real, focável, acessível — não
 *       um link morto — sem precisar de rota nova nem de conteúdo jurídico
 *       que ninguém definiu ainda. Ver "Pendências" no relatório final.
 */
import { useState } from 'react';
import BaseModal from '@/components/BaseModal';
import { useHelp } from '@/contexts/HelpContext';
import { PLATFORM_NAME } from '@/lib/branding';
import {
  cx,
  FOOTER_BASE,
  COPYRIGHT_TEXT,
  NAV_LINKS,
  LINK_BASE,
  SEPARATOR,
} from './AppFooter.classes.js';

/** Textos institucionais placeholder — ver comentário de topo ("Pendências"). */
const CONTEUDO_INSTITUCIONAL = {
  privacidade: {
    titulo: 'Política de Privacidade',
    corpo:
      'O conteúdo oficial da Política de Privacidade do Salutis Care OS está em ' +
      'elaboração junto à área responsável. Para dúvidas sobre tratamento de ' +
      'dados, entre em contato pelo canal de Suporte.',
  },
  termos: {
    titulo: 'Termos de Uso',
    corpo:
      'O conteúdo oficial dos Termos de Uso do Salutis Care OS está em ' +
      'elaboração junto à área responsável. Para dúvidas, entre em contato ' +
      'pelo canal de Suporte.',
  },
};

function AppFooter() {
  const { openHelp } = useHelp();
  // 'privacidade' | 'termos' | null — um único modal por vez, mesmo padrão
  // de estado local que qualquer outra tela do sistema usa para BaseModal.
  const [modalAberto, setModalAberto] = useState(null);

  // Recalculado a cada render — não é uma constante de módulo (ver
  // comentário de topo: "ano deve ser dinâmico, não utilizar ano fixo").
  const ano = new Date().getFullYear();

  const fecharModal = () => setModalAberto(null);
  const conteudo = modalAberto ? CONTEUDO_INSTITUCIONAL[modalAberto] : null;

  return (
    <>
      <footer role="contentinfo" aria-label="Rodapé do sistema" className={FOOTER_BASE}>
        <p className={COPYRIGHT_TEXT}>
          © {ano} {PLATFORM_NAME} <span aria-hidden="true">•</span> Todos os direitos reservados.
        </p>

        <nav aria-label="Links institucionais" className={NAV_LINKS}>
          <button type="button" className={LINK_BASE} onClick={() => setModalAberto('privacidade')}>
            Política de Privacidade
          </button>
          <span aria-hidden="true" className={SEPARATOR}>•</span>
          <button type="button" className={LINK_BASE} onClick={() => setModalAberto('termos')}>
            Termos de Uso
          </button>
          <span aria-hidden="true" className={SEPARATOR}>•</span>
          <button type="button" className={LINK_BASE} onClick={openHelp}>
            Suporte
          </button>
        </nav>
      </footer>

      {/* Um único BaseModal, conteúdo trocado por `modalAberto` — não dois
          BaseModal condicionais (evita duas árvores de portal/overlay
          competindo quando `modalAberto` troca de um valor para o outro). */}
      <BaseModal isOpen={Boolean(conteudo)} onClose={fecharModal} title={conteudo?.titulo ?? ''} size="sm">
        <p className="text-sm text-muted-foreground leading-relaxed">{conteudo?.corpo}</p>
      </BaseModal>
    </>
  );
}

export default AppFooter;

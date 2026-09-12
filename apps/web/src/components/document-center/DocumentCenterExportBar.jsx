/**
 * DEPRECADO (REDESIGN Central de Documentos, 2026-07-24): substituído por
 * `DocumentCenterToolbar.jsx`, que corrige o bug "botão PDF abrindo
 * impressão" presente aqui (o botão "PDF" abaixo chama `imprimirDocumentoPdf`
 * — abre o diálogo de impressão — em vez de `exportarDocumentoPDF`, que
 * baixa diretamente). `DocumentCenterPage.jsx` não importa mais este
 * arquivo. Mantido no repositório (não apagado) só por precaução — nenhum
 * outro arquivo do projeto o importa (confirmado por busca antes desta
 * entrega); pode ser removido com segurança numa limpeza futura.
 */
import React, { useState } from 'react';
// Wave 2 — Card e Button do Design System. O `Loader2` manual saiu.
import { Button, Card } from '@/design-system';
import { Printer, FileDown, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
// 2026-07-24: migrado para os caminhos NATIVOS (PDF vetorial via Print
// Engine + Word OOXML real) com reconstrução do documento persistido a
// partir do snapshot — o ".doc"/raster legado vira fallback automático
// dentro do próprio service quando a reconstrução não é possível.
import { imprimirDocumentoPdf, exportarDocumentoWord } from '@/lib/documentExportService';

/**
 * DocumentCenterExportBar — barra de exportação/impressão da Central de
 * Documentos (Sprint B1 · B-03 (restante), Plano Técnico de Implementação
 * · Document Center)
 *
 * Componente puramente de apresentação — não busca nenhum dado e não
 * implementa nenhuma lógica de exportação própria. Reaproveita
 * INTEGRALMENTE `exportarDocumentoPDF`/`exportarDocumentoDOCX` de
 * `@/lib/documentExportService.js` (lido antes desta entrega) — o MESMO
 * serviço já usado por `DocumentoViewer.jsx`/`ContratoViewModal.jsx`/
 * `PropostaViewModal.jsx`. Nenhuma lógica de exportação nova foi criada;
 * as limitações já documentadas nesse serviço (PDF é imagem rasterizada,
 * DOCX é MVP "html-como-word", não OOXML real — ver cabeçalho do próprio
 * `documentExportService.js`) são herdadas sem alteração.
 *
 * A ação "Imprimir" não tem hoje nenhum helper compartilhado/exportado —
 * existe apenas como função local `handleImprimir` dentro de
 * `DocumentoViewer.jsx` (lido como referência), não exportada de lá. Esta
 * entrega replica a MESMA técnica (janela via `window.open` +
 * `document.write` + `print()` após o load) por se tratar de um mecanismo
 * de UI/renderização puro — não é lógica de negócio (mesmo raciocínio já
 * usado para `extrairNumeroEAno` em `GerarDocumentoWizard.jsx`, AUD-006).
 * Única diferença deliberada em relação ao original: trata o caso de
 * `window.open` retornar `null` (bloqueador de pop-up), com mensagem clara
 * ao usuário — correção defensiva trivial, não uma mudança de
 * comportamento do mecanismo em si.
 *
 * Opera EXCLUSIVAMENTE sobre `documento.conteudo_gerado` — o mesmo
 * snapshot persistido já consumido por `DocumentCenterPreviewPanel.jsx`
 * (RT-08, "Snapshot imutável") — nunca busca nem re-renderiza a partir de
 * um template vivo/republicado.
 *
 * @param {Object|null} documento — mesmo registro completo já usado por
 *   `DocumentCenterPreviewPanel.jsx` (inclui `titulo`, `conteudo_gerado`).
 *   Quando `null` (nada selecionado), o componente não renderiza nada.
 */
export function DocumentCenterExportBar({ documento }) {
  const [exportandoPdf, setExportandoPdf] = useState(false);

  const handleExportarPDF = async () => {
    setExportandoPdf(true);
    try {
      await imprimirDocumentoPdf(documento, `${documento?.titulo || 'documento'}.pdf`);
    } catch (err) {
      console.error('[DocumentCenterExportBar] exportarPDF:', err);
      toast.error('Erro ao gerar PDF.');
    } finally {
      setExportandoPdf(false);
    }
  };

  const handleExportarDOCX = async () => {
    try {
      await exportarDocumentoWord(documento, `${documento?.titulo || 'documento'}.docx`);
    } catch (err) {
      console.error('[DocumentCenterExportBar] exportarDOCX:', err);
      toast.error('Erro ao gerar o arquivo do Word.');
    }
  };

  const handleImprimir = () => {
    const conteudo = documento?.conteudo_gerado || '';
    const janela = window.open('', '_blank');
    if (!janela) {
      toast.error('Não foi possível abrir a janela de impressão (verifique o bloqueador de pop-ups).');
      return;
    }
    janela.document.write(`
      <!DOCTYPE html><html lang="pt-BR">
      <head><meta charset="utf-8"><title>${documento?.titulo || 'Documento'}</title>
      <style>
        html, body { margin: 0; padding: 0; background: #fff; }
        body { max-width: 186mm; margin: 0 auto; padding: 10mm 0; }
        @media print { body { max-width: none; padding: 0; } }
      </style>
      </head><body>${conteudo}</body></html>
    `);
    janela.document.close();
    // Aguarda o parse/render antes do diálogo (evita imprimir em branco);
    // guarda contra disparo duplo onload×timeout — mesma proteção do
    // handleImprimir original em DocumentoViewer.jsx.
    let impresso = false;
    const imprimirUmaVez = () => {
      if (impresso) return;
      impresso = true;
      try { janela.focus(); janela.print(); } catch { /* janela fechada pelo usuário */ }
    };
    janela.onload = imprimirUmaVez;
    setTimeout(imprimirUmaVez, 700);
  };

  if (!documento) return null;

  return (
    <Card className="flex-row items-center gap-2 p-2">
      <Button
        variant="outline"
        size="compact"
        onClick={handleImprimir}
        iconStart={<Printer className="h-4 w-4" />}
      >
        Imprimir
      </Button>
      <Button
        variant="outline"
        size="compact"
        onClick={handleExportarPDF}
        loading={exportandoPdf}
        loadingLabel="Exportando PDF"
        iconStart={<FileDown className="h-4 w-4" />}
      >
        PDF
      </Button>
      <Button
        variant="outline"
        size="compact"
        onClick={handleExportarDOCX}
        iconStart={<FileDown className="h-4 w-4" />}
      >
        Word
      </Button>
    </Card>
  );
}

export default DocumentCenterExportBar;

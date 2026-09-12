import React, { useRef, useState } from 'react';
import { Building2, Check, HelpCircle, Loader2, Save, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button, Field, Input, Skeleton } from '@/design-system';
import { uploadLogoDocumental, removerLogoDocumental } from '@/services/settingsService';
import { hexToHslString, hslStringToHex } from '@/lib/themeLivePreview';
import SectionCard from '../shared/SectionCard';
import ColorField from '../shared/ColorField';
import { COLOR_PALETTE, BG_PRESETS, PALETTES } from '../shared/optionSets';

/**
 * BrandingSection.jsx
 *
 * "Identidade da Empresa" (Fase 4, Tema Global 2.0, 2026-07-25) — absorve o
 * card de mesmo nome que vivia em ConfiguracoesPage.jsx (AbaConfigSistema).
 *
 * DECISÃO DE ARQUITETURA (documentada — a spec não deixou explícito onde os
 * controles GLOBAIS pré-existentes de `theme` deveriam ficar na nova
 * navegação por estrutura de interface, já que "Paleta"/"Cor Primária"/
 * "Cor Secundária"/"Cor de Destaque"/"Fundo do Sistema"/"Ícone de Ajuda"/
 * "Tipografia Institucional"/"Cor da Borda" não correspondem a UM elemento
 * estrutural específico — são a base/fallback de que Sidebar, Header,
 * Botões, Cards, Inputs, Tabelas e Badges herdam via `var(--x, <isto>)`).
 * A lista de 13 seções aprovada não reserva um 14º item "Global"/"Paleta"
 * para eles, e o plano só documenta esta seção como "absorve Identidade da
 * Empresa" — por isso eles permanecem aqui, ao lado da identidade da
 * empresa (mesmo agrupamento que já tinham na tela original, antes desta
 * fase). Cada seção NOVA (Sidebar Fundo/Cabeçalho/Rodapé/Menu, Header,
 * Botões, Cards, Inputs, Tabelas, Badges) só recebeu os campos
 * ESPECÍFICOS daquele elemento — nenhum destes globais foi duplicado em
 * mais de uma seção.
 *
 * Estado de "Identidade" (company/prevCompany/loading/saving) permanece em
 * ConfiguracoesPage.jsx (AbaConfigSistema), NÃO foi movido para dentro
 * deste componente: as logos de `company` também
 * alimentam `SystemThemePreview` (prévia isolada, ao lado do editor, fora
 * de ThemeEditorShell) — se o estado fosse duplicado aqui, digitar um novo
 * Nome Fantasia deixaria de refletir na prévia em tempo real até salvar,
 * uma regressão real do comportamento atual. Recebido via props.
 */
export default function BrandingSection({
  t,
  set,
  disabled,
  company,
  onCompanyChange,
  onSaveCompany,
  companySaving,
  companyLoading,
}) {
  const primaryHex   = hslStringToHex(t.primary);
  const bgHex        = hslStringToHex(t.background);
  const secondaryHex = hslStringToHex(t.secondary);
  const accentHex    = hslStringToHex(t.accent);

  return (
    <div className="space-y-5">
      {/* SDP-PO-013 rodada 20 (decisão do PO): o seletor "Identidade do
          Chrome" (Institucional × Legado) foi eliminado — o chrome é sempre
          a identidade Institucional fixa (AppShell/configurationEngine
          forçam o modo; valores antigos persistidos são ignorados). */}

      {/* ── Identidade da Empresa ── */}
      <SectionCard title="Identidade da Empresa" description="Razão Social e Nome Fantasia (documentos) + Logo para Documentos">
        <div className="flex items-center gap-2 mb-4 text-muted-foreground">
          <Building2 className="h-4 w-4" />
          <span className="text-xs">A identidade do sistema (Sidebar, Header e favicon) é fixa — alterada somente sob demanda do PO. Os campos abaixo identificam a EMPRESA nos documentos gerados.</span>
        </div>
        {companyLoading ? (
          <div className="space-y-3">
            <Skeleton delay={0} className="h-4 w-24" /><Skeleton delay={0} className="h-9 w-full" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Razão Social" required>
                <Input
                  value={company.name}
                  onChange={e => onCompanyChange(p => ({ ...p, name: e.target.value }))}
                  placeholder="Ex.: Doce Cuidado Serviços de Home Care Ltda."
                  disabled={disabled}
                />
              </Field>
              <Field label="Nome Fantasia">
                <Input
                  value={company.trade_name}
                  onChange={e => onCompanyChange(p => ({ ...p, trade_name: e.target.value }))}
                  placeholder="Ex.: Doce Cuidado Home Care"
                  disabled={disabled}
                />
                <p className="text-xs text-muted-foreground">Identidade da EMPRESA nos documentos (propostas, contratos, rodapés institucionais).</p>
              </Field>
            </div>

            {/* SDP-PO-013 rodadas 17-19 (decisão final do PO — Produto ×
                Empresa): nome E subtítulo do cabeçalho da Sidebar são
                identidade do SISTEMA e são FIXOS (PLATFORM_NAME/
                PLATFORM_SUBTITLE, branding.js) — não são dados
                configuráveis, portanto não há campos para eles. O Nome
                Fantasia é exclusivamente identidade da EMPRESA nos
                documentos. (A rodada 17 criou um campo system_name e havia
                um campo Subtítulo; o PO decidiu remover ambos — migration
                198 elimina a coluna; o subtítulo era chave JSON em
                system_settings.company_identity, apenas deixa de ser lida.) */}

            {/* SDP-PO-013 rodada 20 (decisão do PO): os campos de Logo
                Principal/Compacta/Sidebar e Favicon saíram da tela — esses
                ativos são identidade do produto/implantação e são
                PERSISTIDOS SOB DEMANDA do PO (via migração/ajuste técnico),
                não configuráveis no dia a dia. Os valores já persistidos
                continuam sendo lidos normalmente pelo runtime (cadeia de
                fallback do cabeçalho da Sidebar intacta). O Logo para
                Documentos permanece: é identidade da EMPRESA nos documentos
                (mesma família do Nome Fantasia) e tem fluxo próprio de
                upload com validação fail-closed. */}

            {/* SDP-PO-012 (correção 5 do PO) — Logo para Documentos com
                UPLOAD real: SVG ou PNG transparente, prévia, substituição,
                remoção, validação e variante PNG (rasterizada no cliente,
                proporção preservada) para a porta DOCX quando a origem é
                SVG. Identidade EXCLUSIVA dos documentos: sem o ativo, a
                geração de PDF/Word fica BLOQUEADA — nunca há substituição
                por outro logo (nem pelos logos do chrome — persistidos sob
                demanda do PO desde a rodada 20 —, nem pelo logo do produto). */}
            <LogoDocumentalUpload company={company} onCompanyChange={onCompanyChange} disabled={disabled} />

            {/* SDP-PO-013 rodada 20 (ajuste pós-homologação, pedido do PO):
                o bloco de nota (ícone Info) que existia aqui repetia a explicação sobre o
                chrome fixo que já está no caption do topo da seção — texto
                redundante removido; a explicação vive SÓ lá em cima. */}

            <div className="flex items-center gap-2 mt-4">
              <Button variant="primary" onClick={onSaveCompany} disabled={disabled || companySaving} size="compact">
                {companySaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Salvar
              </Button>
            </div>
          </>
        )}
      </SectionCard>

      {/* ── Paleta ── */}
      <SectionCard title="Paleta" description="Aplica cor Primária, Secundária e Destaque de uma vez, já combinadas">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {PALETTES.map(p => {
            const isActive = primaryHex.toUpperCase() === hslStringToHex(p.primary).toUpperCase();
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => { set('primary', p.primary); set('secondary', p.secondary); set('accent', p.accent); }}
                className={`flex flex-col items-center gap-2 rounded-lg border-2 px-3 py-3 transition-all ${
                  isActive ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40'
                }`}
              >
                <div className="flex gap-1">
                  <span className="h-6 w-6 rounded-full border border-black/5" style={{ background: `hsl(${p.primary})` }} />
                  <span className="h-6 w-6 rounded-full border border-black/5" style={{ background: `hsl(${p.accent})` }} />
                </div>
                <span className="text-xs font-medium text-muted-foreground">{p.label}</span>
              </button>
            );
          })}
        </div>
      </SectionCard>

      {/* ── Cor Primária ── */}
      <SectionCard title="Cor dos Botões" description="Botões, itens ativos e destaques do sistema (cor Primária)">
        <div className="flex gap-2 mb-4">
          {COLOR_PALETTE.map(c => {
            const isActive = primaryHex.toUpperCase() === c.hex.toUpperCase();
            return (
              <button
                key={c.hex}
                type="button"
                title={c.label}
                onClick={() => set('primary', hexToHslString(c.hex))}
                className={`relative h-8 w-16 rounded-md transition-all hover:scale-105 hover:shadow-md ${
                  isActive ? 'ring-2 ring-offset-2 ring-primary scale-105 shadow-lg' : ''
                }`}
                style={{ background: c.hex }}
              >
                {isActive && (
                  <span className="absolute inset-0 flex items-center justify-center">
                    <Check className="h-4 w-4 text-white drop-shadow" />
                  </span>
                )}
                <span className="sr-only">{c.label}</span>
              </button>
            );
          })}
        </div>
        <div className="pt-3 border-t border-border">
          <ColorField
            value={primaryHex}
            onCommit={hex => set('primary', hexToHslString(hex))}
            placeholder="#0F766E"
            disabled={disabled}
          />
        </div>
      </SectionCard>

      {/* ── Cor Secundária + Cor de Destaque ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SectionCard title="Cor Secundária" description="Elementos de apoio (badges, links, variantes de botão)">
          <ColorField
            value={secondaryHex}
            onCommit={hex => set('secondary', hexToHslString(hex))}
            placeholder="#37AEA4"
            disabled={disabled}
          />
        </SectionCard>
        <SectionCard title="Cor de Destaque" description="Fundos suaves de realce (chips, seleção, hover leve)">
          <ColorField
            value={accentHex}
            onCommit={hex => set('accent', hexToHslString(hex))}
            placeholder="#F0FDF4"
            disabled={disabled}
          />
        </SectionCard>
      </div>

      {/* ── Fundo do Sistema ── */}
      <SectionCard title="Fundo do Sistema" description="Cor de fundo das páginas">
        <div className="grid grid-cols-3 gap-2 mb-3">
          {BG_PRESETS.map(p => (
            <button
              key={p.hex}
              type="button"
              onClick={() => set('background', hexToHslString(p.hex))}
              className={`flex items-center gap-2 rounded-lg border-2 px-3 py-2 text-xs font-medium transition-all ${
                bgHex.toUpperCase() === p.hex.toUpperCase()
                  ? 'border-primary bg-primary/5 text-primary'
                  : 'border-border hover:border-primary/40'
              }`}
            >
              <span className="h-5 w-5 rounded-md border border-border/60 shrink-0 shadow-sm" style={{ background: p.hex }} />
              {p.label}
            </button>
          ))}
        </div>
        <div className="pt-3 border-t border-border">
          <ColorField
            value={bgHex}
            onCommit={hex => set('background', hexToHslString(hex))}
            placeholder="#F8FAFC"
            disabled={disabled}
          />
        </div>
      </SectionCard>

      {/* ── Ícone de Ajuda ("?") ── */}
      <SectionCard title='Ícone de Ajuda ("?")' description="Cor de fundo e do símbolo do botão de ajuda contextual, ao lado do título de cada página">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <ColorField
            label="Fundo"
            value={t.helpIconBg}
            onCommit={hex => set('helpIconBg', hex)}
            placeholder="#FFFFFF"
            fallbackSwatch="#FFFFFF"
            disabled={disabled}
          />
          <ColorField
            label='Símbolo "?"'
            value={t.helpIconFg}
            onCommit={hex => set('helpIconFg', hex)}
            placeholder="#64748B"
            fallbackSwatch="#64748B"
            disabled={disabled}
          />
        </div>
        <div className="mt-4 pt-4 border-t border-border flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Prévia:</span>
          <span
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-border shadow-sm"
            style={{ background: t.helpIconBg || '#FFFFFF', color: t.helpIconFg || '#64748B' }}
          >
            <HelpCircle className="h-4 w-4" />
          </span>
          <p className="text-xs text-muted-foreground">{(t.helpIconBg || t.helpIconFg) ? 'Personalizado' : 'Padrão do sistema'}</p>
        </div>
      </SectionCard>

      {/* ── Tipografia Institucional ── */}
      <SectionCard title="Tipografia Institucional" description="Fonte e cor do texto da plataforma">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Família</p>
        <div className="space-y-2 mb-4 max-w-sm">
          {[
            { id: 'inter',   label: 'Inter',            style: { fontFamily: 'Inter, sans-serif' } },
            { id: 'jakarta', label: 'Plus Jakarta Sans', style: { fontFamily: 'Plus Jakarta Sans, sans-serif' } },
            { id: 'system',  label: 'Sistema (padrão)',  style: { fontFamily: 'system-ui, sans-serif' } },
          ].map(f => (
            <button
              key={f.id}
              type="button"
              onClick={() => set('font', f.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg border-2 text-sm transition-all ${
                t.font === f.id ? 'border-primary bg-primary/5 text-primary' : 'border-border hover:border-primary/30 text-muted-foreground'
              }`}
            >
              <span style={f.style}>{f.label}</span>
              <span style={f.style} className="text-xs opacity-60">Aa Bb</span>
            </button>
          ))}
        </div>

        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Cor do Texto</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
          <ColorField label="Principal" value={t.textColor} onCommit={hex => set('textColor', hex)} placeholder="#0F172A" disabled={disabled} />
          <ColorField label="Secundário / Muted" value={t.mutedColor} onCommit={hex => set('mutedColor', hex)} placeholder="#64748B" disabled={disabled} />
        </div>
      </SectionCard>

      {/* ── Cor da Borda ── */}
      <SectionCard title="Cor da Borda" description="Contorno de cards, inputs, tabelas e divisórias em toda a plataforma">
        <ColorField
          value={t.borderColor}
          onCommit={hex => set('borderColor', hex)}
          placeholder="#E2E8F0"
          fallbackSwatch="#E2E8F0"
          emptyLabel="Padrão do sistema"
          disabled={disabled}
        />
      </SectionCard>
    </div>
  );
}


/** Rasteriza um SVG em PNG preservando a proporção (altura alvo 256px) — variante para a porta DOCX. */
async function gerarVariantePngDeSvg(arquivoSvg) {
  const svgTexto = await arquivoSvg.text();
  const url = URL.createObjectURL(new Blob([svgTexto], { type: 'image/svg+xml' }));
  try {
    const img = await new Promise((resolver, rejeitar) => {
      const i = new Image();
      i.onload = () => resolver(i);
      i.onerror = () => rejeitar(new Error('SVG inválido ou ilegível.'));
      i.src = url;
    });
    const alturaAlvo = 512; // r20 (qualidade): cobre o logo canônico de 12mm a ~600dpi na porta DOCX
    const proporcao = (img.naturalWidth || 1) / (img.naturalHeight || 1);
    const canvas = document.createElement('canvas');
    canvas.height = alturaAlvo;
    canvas.width = Math.max(1, Math.round(alturaAlvo * proporcao));
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolver) => canvas.toBlob(resolver, 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}

function LogoDocumentalUpload({ company, onCompanyChange, disabled }) {
  const inputRef = useRef(null);
  const [enviando, setEnviando] = useState(false);

  const aoSelecionar = async (e) => {
    const arquivo = e.target.files?.[0];
    e.target.value = ''; // permite reenviar o mesmo arquivo (substituição)
    if (!arquivo) return;
    const ehSvg = arquivo.type === 'image/svg+xml' || /\.svg$/i.test(arquivo.name);
    const ehPng = arquivo.type === 'image/png' || /\.png$/i.test(arquivo.name);
    if (!ehSvg && !ehPng) { toast.error('Formato inválido — envie SVG ou PNG transparente.'); return; }
    if (arquivo.size > 2 * 1024 * 1024) { toast.error('Arquivo acima de 2MB — envie um ativo tratado menor.'); return; }
    setEnviando(true);
    try {
      const variantePng = ehSvg ? await gerarVariantePngDeSvg(arquivo) : null;
      const registro = await uploadLogoDocumental({ arquivo, variantePng });
      onCompanyChange((p) => ({ ...p, logo_documentos: registro.logo_documentos }));
      toast.success('Logo para Documentos configurado.');
    } catch (err) {
      toast.error(err?.message || 'Falha ao enviar o Logo para Documentos.');
    } finally {
      setEnviando(false);
    }
  };

  const aoRemover = async () => {
    setEnviando(true);
    try {
      await removerLogoDocumental();
      onCompanyChange((p) => ({ ...p, logo_documentos: '' }));
      toast.success('Logo para Documentos removido — a geração de documentos fica bloqueada até uma nova configuração.');
    } catch (err) {
      toast.error(err?.message || 'Falha ao remover o Logo para Documentos.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Field label="Logo para Documentos" className="mt-4">
      <div className="flex items-start gap-3" data-testid="logo-documental-upload">
        <div className="flex h-20 w-40 items-center justify-center rounded-md border bg-[repeating-conic-gradient(#f3f4f6_0_25%,#fff_0_50%)] bg-[length:16px_16px] overflow-hidden shrink-0">
          {company.logo_documentos
            ? <img src={company.logo_documentos} alt="Prévia do Logo para Documentos" className="max-h-16 max-w-36 object-contain" />
            : <span className="text-[11px] text-muted-foreground text-center px-2">Nenhum ativo configurado</span>}
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <input ref={inputRef} type="file" accept=".svg,.png,image/svg+xml,image/png" className="hidden" onChange={aoSelecionar} />
            <Button type="button" size="compact" variant="outline" disabled={disabled || enviando} onClick={() => inputRef.current?.click()}>
              {enviando ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
              {company.logo_documentos ? 'Substituir' : 'Enviar logo'}
            </Button>
            {company.logo_documentos && (
              <Button type="button" size="compact" variant="ghost" disabled={disabled || enviando} onClick={aoRemover} className="text-muted-foreground">
                <Trash2 className="h-3.5 w-3.5" /> Remover
              </Button>
            )}
          </div>
          {/* SDP-PO-013 rodada 20 (ajuste pós-homologação, pedido do PO):
              legenda resumida — os detalhes técnicos que estavam aqui
              continuam valendo no comportamento, só saíram do texto da
              tela: SVG ganha automaticamente uma variante PNG para a porta
              DOCX (gerarVariantePngDeSvg, acima) e NUNCA há substituição
              por outro logo (fail-closed documental — nem logos do sistema,
              nem logo do produto). */}
          <p className="text-xs text-muted-foreground max-w-md">
            SVG ou PNG transparente, exclusivo dos documentos gerados.
          </p>
          <p className="text-xs text-muted-foreground/80 max-w-md">
            Sem este ativo, a exportação de documentos fica bloqueada.
          </p>
        </div>
      </div>
    </Field>
  );
}

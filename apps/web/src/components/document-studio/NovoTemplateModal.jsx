import React, { useState } from 'react';
import BaseModal from '@/components/BaseModal';
// 2026-07-30 (Migração DS — domínio Documentos, Etapa 3/4): `Label` legado
// convertido para `Field` apenas em "Categoria" (1 rótulo : 1 `Select`).
// "Permissões por Ação" continua em `Label` DELIBERADAMENTE — é cabeçalho de
// uma matriz de checkboxes (ação × papel), não um rótulo de campo único;
// Tipo C já classificado e cadastrado em DS_GAP_BACKLOG.md item 1, decisão
// já homologada e não reaberta nesta etapa. Nenhuma lógica de criação de
// template, categoria, permissão ou persistência foi alterada.
import { Label } from '@/components/ui/label';
import { Field, Input, Select, Textarea, Checkbox, Alert, AlertDescription } from '@/design-system';
import { AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { criarBuilder } from '@/lib/sdp';
import { CATEGORIAS_OFICIAIS_DOCUMENTO } from './categoriasOficiais.js';
import { ROLES } from '@/lib/roles';

/**
 * NovoTemplateModal.jsx — EPIC-021, Estágio 1 do gate do Document Studio
 * (`docs/architecture/document-platform/EPIC-021_DOCUMENT_STUDIO_GATE_PLANO_TECNICO.md`
 * §2, Estágio 1: "criar template (rascunho) + metadados, pela UI, sem
 * editor rico ainda").
 *
 * Cria um template SDP novo em estado `rascunho`, pronto para edição de
 * conteúdo no Estágio 2. Monta um ESQUELETO inicial mínimo (Header + Footer
 * institucionais + uma Section vazia) usando o `DocumentBuilder` fluente
 * exposto pela fachada pública da SDP (`@/lib/sdp`, `criarBuilder` — nunca
 * `lib/sdp/engine|dds|platform` diretamente, CT-04/SC-ARQ-02, mesmo limite
 * já respeitado por `DocumentStudioPage.jsx`) — não monta HTML/CSS, só a
 * árvore semântica tipada (04_DOCUMENT_API.md §2). Header/Footer não levam
 * nenhum conteúdo literal de empresa (são resolvidos pelos slots da Brand
 * Layer em tempo de geração, 05 §2.1/2.2) — este modal nunca precisa (nem
 * pode) coletar dados de marca.
 *
 * Categoria vem de `CATEGORIAS_OFICIAIS_DOCUMENTO` (`./categoriasOficiais.js`)
 * — EPIC-021, Passo 6: até esta entrega vinha de `categorias_documento` (via
 * `useCategorias`, mesmo hook da tela legada `TemplateFormModal.jsx`), uma
 * taxonomia de ÁREA/DEPARTAMENTO que nunca correspondeu ao vocabulário de
 * TIPO DE DOCUMENTO que os 56 templates SDP oficiais realmente usam em
 * `sdp_templates.categoria` — a inconsistência de domínio identificada na
 * auditoria (EPIC-021, Passo 5). `categorias_documento` continua existindo
 * e servindo, sem alteração, a Biblioteca de Componentes — ver
 * `categoriasOficiais.js` para a justificativa completa. Papéis de permissão
 * vêm de `ROLES` (`lib/roles.js`, os 8 perfis reais do sistema) — nunca os
 * papéis de exemplo dos testes internos da SDP (ex.: "operador", que não
 * existe no Salutis Care OS).
 *
 * Não cria conteúdo de documento (Sections/Paragraphs preenchidos) — isso é
 * escopo do Estágio 2 (editor estrutural TipTap). Este modal só desbloqueia
 * "criar template pela UI, sem script".
 */
const ACOES_PERMISSAO = ['visualizar', 'editar', 'gerar', 'publicar'];
const PERMISSAO_PADRAO = {
  visualizar: ['admin', 'coordenacao', 'rh'],
  editar: ['admin'],
  gerar: ['admin', 'coordenacao', 'rh'],
  publicar: ['admin'],
};

const DIACRITICOS_COMBINANTES = new RegExp('[̀-ͯ]', 'g');

function gerarCodigoSugerido(nome) {
  return nome
    .trim()
    .toLowerCase()
    .normalize('NFD').replace(DIACRITICOS_COMBINANTES, '') // remove acentos (diacríticos combinantes), ex.: "ç" -> "c", "ã" -> "a"
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const NovoTemplateModal = ({ isOpen, onClose, onCriar }) => {
  const [nome, setNome] = useState('');
  const [codigo, setCodigo] = useState('');
  const [codigoEditadoManualmente, setCodigoEditadoManualmente] = useState(false);
  const [categoriaSlug, setCategoriaSlug] = useState('');
  const [descricaoSecaoInicial, setDescricaoSecaoInicial] = useState('');
  const [permissoes, setPermissoes] = useState(PERMISSAO_PADRAO);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState(null);

  function handleNomeChange(valor) {
    setNome(valor);
    if (!codigoEditadoManualmente) setCodigo(gerarCodigoSugerido(valor));
  }

  function handleCodigoChange(valor) {
    setCodigoEditadoManualmente(true);
    setCodigo(valor);
  }

  function togglePermissao(acao, papel) {
    setPermissoes((atual) => {
      const lista = atual[acao] ?? [];
      const novaLista = lista.includes(papel) ? lista.filter((p) => p !== papel) : [...lista, papel];
      return { ...atual, [acao]: novaLista };
    });
  }

  function limparEFechar() {
    setNome('');
    setCodigo('');
    setCodigoEditadoManualmente(false);
    setCategoriaSlug('');
    setDescricaoSecaoInicial('');
    setPermissoes(PERMISSAO_PADRAO);
    setErro(null);
    onClose();
  }

  async function handleSubmit() {
    setErro(null);
    // SDP-CLEANUP-001 (2026-08-02) — ETAPA 5: "template" trocado por "modelo".
    if (!nome.trim()) return setErro('Informe o nome do modelo.');
    if (!codigo.trim()) return setErro('Informe o código do modelo.');
    if (!categoriaSlug) return setErro('Selecione uma categoria.');

    setSalvando(true);
    try {
      // Esqueleto mínimo (Estágio 1): Header + Footer institucionais + uma
      // Section vazia com o título informado (ou um título neutro padrão).
      // Nenhum conteúdo literal de empresa — Header/Footer só têm variante/
      // toggles de exibição (resolvidos pela Brand Layer em tempo de geração).
      const arvore = criarBuilder({ categoria: categoriaSlug })
        .Header()
        .Footer()
        .Section(descricaoSecaoInicial.trim() || 'Seção 1', { nivel: 1 })
        .build();

      const definicao = {
        codigo: codigo.trim(),
        nome: nome.trim(),
        categoria: categoriaSlug,
        arvore,
        permissoes,
      };

      const registro = await onCriar(definicao);
      // SDP-CLEANUP-001 (2026-08-02) — ETAPA 5: "Template"/"Estágio 2" (nome
      // técnico interno do gate) removidos do texto visível ao usuário.
      toast.success(`Modelo "${registro.nome}" criado em rascunho — pronto para edição.`);
      limparEFechar();
    } catch (e) {
      const mensagem = e?.message || String(e);
      setErro(mensagem);
      toast.error('Falha ao criar modelo: ' + mensagem);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={limparEFechar}
      title="Novo modelo"
      description="Cria um modelo em rascunho — o conteúdo é editado depois, integralmente pela interface (Estágio 2 do gate)."
      size="lg"
      onSubmit={handleSubmit}
      submitLabel="Criar rascunho"
      loading={salvando}
      submitDisabled={!nome.trim() || !codigo.trim() || !categoriaSlug}
    >
      <div className="space-y-4">
        {erro && (
          <Alert tone="critical">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{erro}</AlertDescription>
          </Alert>
        )}

        <Field label="Nome">
          <Input
            placeholder="Ex.: Contrato Particular de Serviços"
            value={nome}
            onChange={(e) => handleNomeChange(e.target.value)}
          />
        </Field>

        <Field label="Código">
          <Input
            placeholder="Ex.: contrato-particular-servicos"
            value={codigo}
            onChange={(e) => handleCodigoChange(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">Gerado automaticamente a partir do nome — pode editar se precisar.</p>
        </Field>

        <Field label="Categoria" htmlFor="novo-template-categoria">
          <Select value={categoriaSlug} onChange={setCategoriaSlug} id="novo-template-categoria" placeholder="Selecione uma categoria">

              {CATEGORIAS_OFICIAIS_DOCUMENTO.map((c) => (
                <Select.Option key={c.valor} value={c.valor}>{c.rotulo}</Select.Option>
              ))}
          </Select>
        </Field>

        <Field label="Título da Primeira Seção (opcional)">
          <Textarea
            placeholder="Seção 1"
            value={descricaoSecaoInicial}
            onChange={(e) => setDescricaoSecaoInicial(e.target.value)}
            rows={2}
          />
        </Field>

        <div className="space-y-2">
          <Label>Permissões por Ação</Label>
          <div className="border rounded-md divide-y">
            {ACOES_PERMISSAO.map((acao) => (
              <div key={acao} className="p-2.5">
                <div className="text-xs font-medium uppercase text-muted-foreground mb-1.5">{acao}</div>
                <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                  {Object.entries(ROLES).map(([papel, rotulo]) => (
                    <label key={papel} className="flex items-center gap-1.5 text-sm cursor-pointer select-none">
                      <Checkbox
                        checked={(permissoes[acao] ?? []).includes(papel)}
                        onCheckedChange={() => togglePermissao(acao, papel)}
                      />
                      {rotulo}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </BaseModal>
  );
};

export default NovoTemplateModal;

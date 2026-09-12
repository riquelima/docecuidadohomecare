/**
 * AnexoFormModal.jsx — Sprint 11 (Fase 2) — Módulo de Anexos (DMS)
 *
 * Cria um novo anexo (`documentos_arquivos`) OU registra uma NOVA VERSÃO de um
 * anexo existente (upload de novo arquivo + motivo obrigatório — nunca sobrescreve).
 * Reaproveita exatamente o padrão de upload de DocumentoFormModal.jsx (mesmos
 * limites de MIME/tamanho usados na migration 060: 10MB, pdf/jpeg/png/webp/doc/docx).
 *
 * Vínculo com a entidade: paciente_id/profissional_id/contrato_id são relations
 * fixas (alto volume). Para entidades de baixo volume (PAD/Empresa/Colaborador/
 * Cliente) o modal recebe `vinculoEntidade={ entidadeColecao, entidadeId }` e o
 * hook grava o registro correspondente em documento_vinculos (modelo híbrido).
 *
 * Consolidação Documentos/Anexos — Fase 2 (Módulo Anexos), 2026-07-23: quando
 * o modal é aberto SEM nenhum vínculo pré-definido (hoje só acontece a partir
 * de Documentos → Anexos — `DocumentCenterAnexosPage.jsx` — que é a central
 * universal de anexos, sem contexto de entidade já conhecido), passa a exibir
 * dois campos novos ANTES dos demais: "Tipo de vínculo" (as 12 entidades de
 * `anexosService.ENTIDADES_ANEXAVEIS`) e "Registro" (autocomplete dinâmico via
 * `anexosService.buscarRegistrosParaVinculo`). A submissão nesse modo chama
 * `anexosService.criarAnexo` (API única, Fase 1) em vez do hook. Quando a
 * tela chamadora já sabe o vínculo (`vinculoPreDefinido`/`vinculoEntidade` —
 * ex.: `PacienteAnexosSection.jsx`) ou é "Nova Versão", o comportamento
 * permanece EXATAMENTE o de antes (hook `criarArquivo`/`novaVersao`) — nenhuma
 * tela existente foi alterada.
 */

import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import BaseModal from '@/components/BaseModal';
// 2026-07-30 (Migração DS — domínio Documentos, Etapa 2/4): `Label` legado
// removido — os 3 rótulos deste arquivo são 1 rótulo : 1 controle. Os dois
// campos obrigatórios ("Tipo de vínculo", "Tipo de Documento") passam a usar
// a prop `required` do `Field`, mesma convenção já usada nos outros campos
// obrigatórios deste arquivo ("Registro", "Título", "Arquivo", "Motivo da
// Nova Versão"), em vez do asterisco embutido no texto do `Label` legado.
// Nenhum fluxo de upload, vínculo ou payload foi alterado.
import { Button, Field, Input, Select, Textarea, DatePicker } from '@/design-system';
import { Loader2, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import { useDocumentosArquivos, TIPOS_DOCUMENTO_ANEXO } from '@/hooks/useDocumentosArquivos';
import { criarAnexo, listarTiposDeVinculo, buscarRegistrosParaVinculo } from '@/services/anexosService';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { formatNome } from '@/lib/inputFormatters';

export const ARQUIVO_MIME_ACEITOS = 'application/pdf,image/jpeg,image/png,image/webp,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document';
export const ARQUIVO_MAX_MB = 10; // mesmo limite do schema (migration 060)

const TIPOS_DE_VINCULO = listarTiposDeVinculo();

// Ajuste 2026-08-02 (a pedido do usuário — "não sei pra que serve e também
// não abre nenhuma opção de vínculo"): diagnóstico confirmou que a busca de
// "Registro" está correta — o autocomplete simplesmente não tinha nenhum
// texto explicando que "sem opções" pode ser porque a entidade escolhida
// ainda não tem NENHUM registro cadastrado (cenário normal em sistema recém-
// implantado, sem dados ainda). Mapa só de UI (rota do menu lateral onde
// cadastrar cada entidade, ver `menuConfig.js`) — nenhuma regra de negócio
// nova, nenhuma mudança em `anexosService.js`. Só as entidades com página de
// cadastro própria no menu aparecem aqui; as demais (Empresas/Clientes,
// Usuários) mostram a mensagem sem link.
const ROTA_CADASTRO_POR_ENTIDADE = Object.freeze({
  cuidadoras: '/cuidadoras',
  pacientes: '/pacientes',
  leads: '/leads',
  propostas: '/propostas',
  contratos: '/contratos',
  atendimentos: '/escala',
  planos_assistenciais: '/plano-assistencial',
  documentos_gerados: '/documentos-central/todos',
  recebimentos_clientes: '/recebimentos',
  pagamentos_cuidadoras: '/pagamentos',
});

const AnexoFormModal = ({
  isOpen,
  onClose,
  onSuccess,
  anexoParaNovaVersao = null, // se preenchido, o modal opera em modo "Nova Versão"
  vinculoPreDefinido = {},    // { pacienteId, profissionalId, contratoId }
  vinculoEntidade = null,     // { entidadeColecao, entidadeId } — entidades de baixo volume
}) => {
  const { criarArquivo, novaVersao } = useDocumentosArquivos();
  const modoNovaVersao = !!anexoParaNovaVersao;
  // Só pede o vínculo manualmente quando NENHUM contexto já foi passado pela
  // tela chamadora — preserva 100% o comportamento das integrações existentes.
  const modoVinculoManual = !modoNovaVersao && !vinculoEntidade &&
    !vinculoPreDefinido.pacienteId && !vinculoPreDefinido.profissionalId && !vinculoPreDefinido.contratoId;

  const [formData, setFormData] = useState({
    tipo_documento: '', titulo: '', data_validade: '', observacoes: '',
  });
  const [arquivo, setArquivo] = useState(null);
  const [motivoVersao, setMotivoVersao] = useState('');
  const [loading, setLoading] = useState(false);

  // ── Tipo de vínculo + Registro (só no modo manual) ──────────────────────────
  const [tipoVinculo, setTipoVinculo] = useState('');
  const [registroSelecionado, setRegistroSelecionado] = useState(null); // { id, label }
  const [buscaRegistro, setBuscaRegistro] = useState('');
  const [resultadosRegistro, setResultadosRegistro] = useState([]);
  const [buscandoRegistro, setBuscandoRegistro] = useState(false);
  const [listaRegistroAberta, setListaRegistroAberta] = useState(false);
  const buscaRegistroDebounced = useDebouncedValue(buscaRegistro, 300);

  useEffect(() => {
    if (!modoVinculoManual || !tipoVinculo || registroSelecionado) { setResultadosRegistro([]); return; }
    let cancelado = false;
    setBuscandoRegistro(true);
    buscarRegistrosParaVinculo(tipoVinculo, buscaRegistroDebounced, 20)
      .then((res) => { if (!cancelado) setResultadosRegistro(res); })
      .catch((err) => { console.error('[AnexoFormModal] buscarRegistrosParaVinculo:', err); if (!cancelado) setResultadosRegistro([]); })
      .finally(() => { if (!cancelado) setBuscandoRegistro(false); });
    return () => { cancelado = true; };
  }, [modoVinculoManual, tipoVinculo, buscaRegistroDebounced, registroSelecionado]);

  useEffect(() => {
    if (!isOpen) {
      setFormData({ tipo_documento: '', titulo: '', data_validade: '', observacoes: '' });
      setArquivo(null);
      setMotivoVersao('');
      setTipoVinculo('');
      setRegistroSelecionado(null);
      setBuscaRegistro('');
      setResultadosRegistro([]);
      setListaRegistroAberta(false);
      return;
    }
    if (modoNovaVersao) {
      setFormData({
        tipo_documento: anexoParaNovaVersao.tipo_documento || '',
        titulo: anexoParaNovaVersao.titulo || '',
        data_validade: anexoParaNovaVersao.data_validade ? anexoParaNovaVersao.data_validade.split('T')[0] : '',
        observacoes: anexoParaNovaVersao.observacoes || '',
      });
    }
  }, [isOpen, modoNovaVersao, anexoParaNovaVersao]);

  // Ajuste 2026-08-02 — label/rota da entidade selecionada em "Tipo de
  // vínculo", usados só na mensagem de estado vazio do autocomplete
  // "Registro" logo abaixo (ver `ROTA_CADASTRO_POR_ENTIDADE` acima).
  const tipoVinculoLabelAtual = TIPOS_DE_VINCULO.find((t) => t.value === tipoVinculo)?.label || 'registro';
  const rotaCadastroAtual = ROTA_CADASTRO_POR_ENTIDADE[tipoVinculo] || null;

  const FORMATTERS_MAP = { titulo: formatNome };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const formatter = FORMATTERS_MAP[name];
    setFormData(prev => ({ ...prev, [name]: formatter ? formatter(value) : value }));
  };
  const handleSelectChange = (name, value) => setFormData(prev => ({ ...prev, [name]: value }));

  const handleArquivoChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (file && file.size > ARQUIVO_MAX_MB * 1024 * 1024) {
      toast.error(`Arquivo maior que ${ARQUIVO_MAX_MB}MB — selecione um arquivo menor.`);
      e.target.value = '';
      return;
    }
    setArquivo(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (modoVinculoManual && (!tipoVinculo || !registroSelecionado?.id)) {
      toast.error('Selecione o tipo de vínculo e o registro relacionado.');
      return;
    }
    if (!formData.tipo_documento || !formData.titulo) {
      toast.error('Preencha tipo e título do documento.');
      return;
    }
    if (!arquivo) {
      toast.error('Selecione um arquivo.');
      return;
    }
    if (modoNovaVersao && !motivoVersao.trim()) {
      toast.error('Informe o motivo da nova versão.');
      return;
    }

    setLoading(true);
    try {
      if (modoNovaVersao) {
        await novaVersao(anexoParaNovaVersao, { arquivo }, motivoVersao);
        toast.success('Nova versão registrada.');
      } else if (modoVinculoManual) {
        // Fase 2 — vínculo escolhido manualmente: passa pela API única
        // (anexosService), que grava o vínculo universal em documento_vinculos
        // e, quando aplicável, também o campo legado (paciente_id/
        // profissional_id/contrato_id) — mesma garantia de não deixar anexo
        // órfão (reversão automática se o vínculo falhar).
        await criarAnexo({
          ...formData,
          arquivo,
          entidadeColecao: tipoVinculo,
          entidadeId: registroSelecionado.id,
        });
        toast.success('Documento anexado.');
      } else {
        const payload = {
          ...formData,
          arquivo,
          paciente_id: vinculoPreDefinido.pacienteId || undefined,
          profissional_id: vinculoPreDefinido.profissionalId || undefined,
          contrato_id: vinculoPreDefinido.contratoId || undefined,
        };
        await criarArquivo(payload, vinculoEntidade
          ? { entidadeColecao: vinculoEntidade.entidadeColecao, entidadeId: vinculoEntidade.entidadeId }
          : null);
        toast.success('Documento anexado.');
      }
      onSuccess();
      onClose();
    } catch (error) {
      toast.error(error.message || 'Erro ao salvar anexo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={modoNovaVersao ? `Nova Versão — ${anexoParaNovaVersao?.titulo || ''}` : 'Novo Anexo'}
      size="sm"
      loading={loading}
      footer={(
        <>
          <Button type="button" variant="outline" onClick={onClose} disabled={loading}>Cancelar</Button>
          <Button variant="primary" type="submit" form="form-anexo" disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Salvar
          </Button>
        </>
      )}
    >
      <form id="form-anexo" onSubmit={handleSubmit} className="space-y-4">
        {modoVinculoManual && (
          <>
            <Field label="Tipo de Vínculo" required>
              <Select
                value={tipoVinculo}
                onChange={(val) => { setTipoVinculo(val); setRegistroSelecionado(null); setBuscaRegistro(''); }}
               id="tipo_vinculo" placeholder="Selecione...">

                  {TIPOS_DE_VINCULO.map(({ value, label }) => (
                    <Select.Option key={value} value={value}>{label}</Select.Option>
                  ))}
              </Select>
            </Field>

            <Field label="Registro" required>
              {registroSelecionado ? (
                <div className="flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm">
                  <span className="truncate">{registroSelecionado.label}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="shrink-0"
                    onClick={() => { setRegistroSelecionado(null); setBuscaRegistro(''); }}
                    title="Trocar registro" aria-label="Trocar registro"
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ) : (
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                  <Input
                    className="pl-8"
                    placeholder={tipoVinculo ? 'Buscar...' : 'Selecione o tipo de vínculo primeiro'}
                    value={buscaRegistro}
                    disabled={!tipoVinculo}
                    onChange={(e) => setBuscaRegistro(e.target.value)}
                    onFocus={() => setListaRegistroAberta(true)}
                    onBlur={() => setTimeout(() => setListaRegistroAberta(false), 150)}
                  />
                  {listaRegistroAberta && tipoVinculo && (
                    <div className="absolute z-10 mt-1 w-full max-h-56 overflow-auto rounded-lg border bg-popover text-popover-foreground shadow-md">
                      {buscandoRegistro ? (
                        <div className="p-3 flex justify-center"><Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /></div>
                      ) : resultadosRegistro.length === 0 ? (
                        <div className="p-3 space-y-1">
                          {buscaRegistroDebounced ? (
                            <p className="text-xs text-muted-foreground">
                              Nenhum registro de "{tipoVinculoLabelAtual}" encontrado para "{buscaRegistroDebounced}".
                            </p>
                          ) : (
                            <>
                              <p className="text-xs text-muted-foreground">
                                Nenhum registro de "{tipoVinculoLabelAtual}" cadastrado ainda.
                              </p>
                              {rotaCadastroAtual && (
                                <p className="text-xs">
                                  <Link
                                    to={rotaCadastroAtual}
                                    className="text-primary underline underline-offset-2"
                                    onMouseDown={(e) => e.preventDefault()}
                                    onClick={() => onClose && onClose()}
                                  >
                                    Cadastrar {tipoVinculoLabelAtual.toLowerCase()}
                                  </Link>
                                  {' '}antes de anexar um documento vinculado a este tipo.
                                </p>
                              )}
                            </>
                          )}
                        </div>
                      ) : (
                        resultadosRegistro.map((r) => (
                          <button
                            type="button"
                            key={r.id}
                            className="w-full text-left px-3 py-2 text-sm hover:bg-muted/60 transition-colors truncate"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={() => { setRegistroSelecionado(r); setListaRegistroAberta(false); }}
                          >
                            {r.label}
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}
            </Field>
          </>
        )}

        <Field label="Tipo de Documento" required>
          <Select
            value={formData.tipo_documento}
            onChange={(val) => handleSelectChange('tipo_documento', val)}
            disabled={modoNovaVersao}
           placeholder="Selecione...">

              {Object.entries(TIPOS_DOCUMENTO_ANEXO).map(([key, label]) => (
                <Select.Option key={key} value={key}>{label}</Select.Option>
              ))}
          </Select>
        </Field>

        <Field label="Título" required>
          <Input name="titulo" value={formData.titulo} onChange={handleChange} disabled={modoNovaVersao} />
        </Field>

        <Field label="Data de Validade" htmlFor="data_validade">
          <DatePicker id="data_validade" name="data_validade" value={formData.data_validade} onChange={(value) => handleChange({ target: { name: 'data_validade', value } })} />
        </Field>

        <Field label="Observações">
          <Textarea name="observacoes" value={formData.observacoes} onChange={handleChange} className="min-h-[70px]" />
        </Field>

        <Field label={<>Arquivo (PDF, imagem ou Word — até {ARQUIVO_MAX_MB}MB)</>} required>
          <Input name="arquivo" type="file" accept={ARQUIVO_MIME_ACEITOS} onChange={handleArquivoChange} />
          {arquivo && <p className="text-xs text-muted-foreground">Selecionado: {arquivo.name}</p>}
        </Field>

        {modoNovaVersao && (
          <Field label="Motivo da Nova Versão" required>
            <Textarea
              value={motivoVersao}
              onChange={(e) => setMotivoVersao(e.target.value)}
              placeholder="Ex.: Documento venceu e foi renovado."
              className="min-h-[60px]"
            />
            <p className="text-xs text-muted-foreground">
              A versão anterior (v{anexoParaNovaVersao?.versao || 1}) é preservada no histórico — nunca é sobrescrita.
            </p>
          </Field>
        )}
      </form>
    </BaseModal>
  );
};

export default AnexoFormModal;

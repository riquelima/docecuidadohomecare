
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Helmet } from 'react-helmet-async';
// CONSOLIDAÇÃO-002 (2026-08-03): suporte real a `?aba=` (ver ConfiguracoesPage
// mais abaixo, componente principal) — esta página nunca importou
// react-router-dom antes desta sprint (confirmado por grep antes da
// implementação). Ver nota completa junto ao `useSearchParams()` abaixo.
import { useSearchParams } from 'react-router-dom';
// CONSOLIDAÇÃO-002 (2026-08-03): CPF/Cargo/Celular migrados de
// UsuariosPage.jsx (rota /usuarios, removida nesta sprint) para dentro do
// `UserFormModal` desta aba — mesmos formatadores que a tela antiga usava,
// reaproveitados (não reimplementados).
import { formatNome, formatCPF, formatTelefone } from '@/lib/inputFormatters';
// 2026-07-30 (Migração DS — domínio Administração, Etapa 1/3): `Label`
// legado removido — o único rótulo do arquivo ("Perfil de Acesso", dentro
// de `UserFormModal`) é 1 rótulo : 1 `Select`, convertido para `Field`.
// Tipo B corrigido junto (instrução explícita do PO): `Card` deixou de vir
// por deep import (`@/design-system/primitives/Card`) e passou a vir do
// barril `@/design-system`, mesmo padrão já usado por `SystemHealthPage.jsx`
// e `PendenciasPage.jsx` — sem impedimento técnico, `Card` já é reexportado
// pelo barril. O card "Tema Global" (`AbaConfigSistema`, cabeçalho com
// título+botão "Salvar tema do sistema" na mesma linha, corpo alternando
// Skeleton/conteúdo) foi classificado como **Layout Composto** — não é
// 1:1 nem GroupLabel, permanece fora do `Field` por decisão explícita do
// PO ("Layouts Compostos permanecem fora do Field"). Nenhuma lógica de
// autenticação, backup, reset, tema ou auditoria foi alterada.
import { Badge, Button, Select, Tag, mapaDeCategorias, Field, Input, Skeleton, Card } from '@/design-system';
// Wave Backup UX + Reset UX + Governança (2026-08-02): `agruparPorModulo` é
// o MESMO agrupamento visual já usado por `BackupPage.jsx` (rota /backup) —
// importado do catálogo único em vez de reimplementado aqui, para que
// "Zerar Sistema" e "Backup" sempre agrupem as coleções da mesma forma
// (ETAPA 4 da Wave: "Agrupar exatamente igual ao Backup").
import { agruparPorModulo, PATRIMONIO_DOCUMENTAL } from '@/lib/moduleRegistry';
import BaseModal from '@/components/BaseModal';
// DECISION-001 (2026-08-02), ETAPA 1/2/6: diálogo de "Formatar Sistema"
// extraído para um componente único, compartilhado com UsuariosPage.jsx —
// ver components/ResetSistemaDialog.jsx para o histórico completo da
// duplicação eliminada.
import ResetSistemaDialog from '@/components/ResetSistemaDialog';
import { BaseTable } from '@/components/ui/BaseTable';
import { TableLoading } from '@/components/ui/TableLoading';
import { Plus, Pencil, Trash2, Loader2, ShieldCheck, AlertTriangle, UserCog, DatabaseBackup, Download, Upload, CheckCircle2, AlertCircle, ShieldAlert, SlidersHorizontal, Building2, Save, Users2, Layers, RefreshCw, History, Filter } from 'lucide-react';
import { toast } from 'sonner';
import { MENU_GROUPS } from '@/lib/menuConfig';
// A0.3: DAL — acesso via service
import * as usuariosSvc from '@/services/usuariosService';
// 2026-07-21: "Zerar Sistema" e "Fazer Backup"/"Restaurar Backup" não
// mantêm mais lista/algoritmo próprios — consomem exclusivamente
// resetService/backupService (que por sua vez consomem
// lib/moduleRegistry.js, catálogo único de verdade). Nenhuma chamada direta
// a `pb.collection(...)` sobra nesta tela — ver nota junto a RESET_OPCOES
// e a COLLECTIONS_BACKUP (removida) abaixo.
import * as resetService from '@/services/resetService';
import * as backupService from '@/services/backupService';
import { podeAcessar, ROLES, ROLE_DESCRIPTIONS } from '@/lib/roles';
import { usePreferences } from '@/contexts/PreferencesContext';
import { PREFERENCE_DEFAULTS, COMFORT_THEME_FIELDS } from '@/lib/configurationEngine';
import { getAllSystemSettings, setSystemSetting, getOrganizationSettings, setOrganizationSettings, getCompanyIdentity, setCompanyIdentity } from '@/services/settingsService';
import { PLATFORM_NAME, PLATFORM_SUBTITLE } from '@/lib/branding';
import { getAllProfilePreferences, setProfilePreferences, setUserPreferences, exportPreferencesAsJSON, importPreferencesFromFile } from '@/services/preferencesService';
import { logAudit, getAuditLog } from '@/services/auditService';
import { GripVertical, RotateCcw, Settings } from 'lucide-react';
import PageLayout from '@/components/PageLayout';
import BaseConfirmDialog from '@/components/BaseConfirmDialog';
import { useAuth } from '@/contexts/AuthContext';
// M1: Motor de Escalas Configurável — interface administrativa
import { AbaMotorEscalas } from '@/components/MotorEscalasAdmin';
// Refatoração da Personalização (2026-07-24): ThemeEditor agora edita SÓ
// Branding, exclusivo do nível Sistema/Empresa (ver AbaConfigSistema).
// Conforto pessoal (Modo/Escala/Botões/Animações), exclusivo do nível
// Usuário, vive em ComfortPreferencesEditor.jsx (ver AbaPersonalizar).
// Perfis (AbaConfigPerfis) não editam mais tema/branding algum.
// Fase 4 — Tema Global 2.0 (2026-07-25): ThemeEditor.jsx foi reorganizado
// em components/theme-editor/ (navegação lateral por estrutura de
// interface). Import atualizado para o barrel novo — mesmo contrato
// (default = editor completo; SectionCard/OptionButton nomeados,
// reaproveitados por "Ordem do Menu" abaixo).
import ThemeEditorShell, { SectionCard, OptionButton } from '@/components/theme-editor';
// Fase 5 — Tema Global 2.0 (2026-07-25): SystemThemePreview.jsx foi
// dividido em components/theme-editor/preview/ (PreviewSidebar/
// PreviewHeader/PreviewContent) — import atualizado para o barrel novo,
// mesmo contrato de props (theme/companyName/companySubtitle), com
// `logoUrl` como extensão aditiva (ver uso abaixo e o cabeçalho do
// componente para a garantia de isolamento).
import SystemThemePreview from '@/components/theme-editor/preview';
import ComfortPreferencesEditor from '@/components/ComfortPreferencesEditor';
import { loadSavedAppearance, THEME_FIELD_APPLIERS } from '@/lib/themeLivePreview';

// ROLE_DESCRIPTIONS importado de permissions.js via roles.js.
// Fonte única de verdade — não redefinir aqui.

// Wave 6 Fase 1 — swap mecânico p/ DS Tag: "papel de acesso" é uma categoria
// fechada e não-semântica (não diz nada sobre o ESTADO do usuário), então
// vira Tag/mapaDeCategorias em vez de Badge tone — mesmo critério já usado
// em CuidadorasTable.jsx (Profissão/Classificação de Escala). A cor
// específica de cada perfil muda para a escala própria do Tag (DS-006) —
// não é mais a mesma cor legada de ROLE_COLORS/ROLE_COLOR_DEFAULT, por
// design do componente. Mesma solução usada em UsuariosPage.jsx (sem módulo
// compartilhado novo — cada arquivo resolve o mapa independentemente).
const ROLE_TAGS = mapaDeCategorias(Object.keys(ROLES));

// ─── Aba Usuários ─────────────────────────────────────────────────────────────
// CONSOLIDAÇÃO-002 (2026-08-03): CPF/Cargo/Celular migrados de
// UsuariosPage.jsx (rota /usuarios, removida nesta sprint) — lá eram campos
// obrigatórios (TASK-USR-001) e persistidos de verdade
// (usuariosSvc.criar/atualizar são passthrough direto pro PocketBase, sem
// allowlist de campos), então ficavam de fora deste formulário só porque
// ele nunca tinha sido atualizado — não por decisão de produto. "Nenhuma
// funcionalidade pode ser perdida" (instrução da sprint) exigia trazê-los
// para cá antes de remover a página antiga. `EMPTY` em escopo de módulo
// (não recriado a cada render) — referenciado dentro de um `useEffect`
// abaixo, precisa de identidade estável entre renders.
const EMPTY_USER_FORM = { name: '', email: '', cpf: '', cargo: '', celular: '', password: '', role: 'visualizacao' };

const UserFormModal = ({ isOpen, onClose, onSuccess, initialData }) => {
  const isEdit = !!initialData;
  const [loading, setLoading] = useState(false);
  // SEGURANÇA: default 'visualizacao' — princípio do menor privilégio.
  // Admin deve elevar explicitamente ao perfil correto.
  const [formData, setFormData] = useState(EMPTY_USER_FORM);

  useEffect(() => {
    if (isOpen) {
      setFormData(initialData
        ? {
            name: initialData.name || '', email: initialData.email || '',
            cpf: initialData.cpf || '', cargo: initialData.cargo || '', celular: initialData.celular || '',
            password: '', role: initialData.role || 'visualizacao',
          }
        : EMPTY_USER_FORM
      );
    }
  }, [isOpen, initialData]);

  // Mesma estratégia de formatação em tempo real que UsuariosPage.jsx usava
  // (formatters de @/lib/inputFormatters, chave = atributo `name` do input).
  const handleChange = (e) => {
    const { name, value } = e.target;
    const FORMATTERS = { name: formatNome, cpf: formatCPF, celular: formatTelefone };
    const formatter = FORMATTERS[name];
    setFormData(prev => ({ ...prev, [name]: formatter ? formatter(value) : value }));
  };

  const handleSubmit = async () => {
    if (!formData.name.trim() || !formData.email.trim() || !formData.cpf.trim() || !formData.cargo.trim() || !formData.celular.trim()) {
      toast.error('Nome completo, CPF, Cargo, Celular e E-mail são obrigatórios.'); return;
    }
    if (!isEdit && !formData.password) { toast.error('Informe uma senha para o novo usuário.'); return; }
    setLoading(true);
    try {
      const payload = {
        name: formData.name, email: formData.email, role: formData.role,
        cpf: formData.cpf, cargo: formData.cargo, celular: formData.celular,
      };
      if (formData.password) { payload.password = formData.password; payload.passwordConfirm = formData.password; }
      // A0.3: via service
      if (isEdit) {
        await usuariosSvc.atualizar(initialData.id, payload);
        toast.success('Usuário atualizado!');
      } else {
        payload.emailVisibility = true;
        await usuariosSvc.criar(payload);
        toast.success('Usuário criado!');
      }
      onSuccess(); onClose();
    } catch (e) { toast.error(e.message || 'Erro ao salvar usuário.'); }
    finally { setLoading(false); }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      title={isEdit ? 'Editar Usuário' : 'Novo Usuário'}
      description={isEdit ? 'Atualize os dados e o perfil de acesso.' : 'Preencha os dados do novo usuário.'}
      footer={(
        <>
          <Button variant="outline" onClick={onClose} disabled={loading}>Cancelar</Button>
          <Button variant="primary" onClick={handleSubmit} disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isEdit ? 'Salvar' : 'Criar Usuário'}
          </Button>
        </>
      )}
    >
        <div className="space-y-4 py-2">
          <Field label="Nome" required>
            <Input name="name" value={formData.name} onChange={handleChange} placeholder="Nome completo" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="CPF" required>
              <Input name="cpf" value={formData.cpf} onChange={handleChange} placeholder="000.000.000-00" maxLength={14} />
            </Field>
            <Field label="Celular" required>
              <Input name="celular" value={formData.celular} onChange={handleChange} placeholder="(11) 91234-5678" maxLength={16} />
            </Field>
          </div>
          <Field label="Cargo" required>
            <Input name="cargo" value={formData.cargo} onChange={handleChange} placeholder="Ex: Coordenadora, Enfermeira, Técnica de Enfermagem..." />
          </Field>
          <Field label="E-mail" required>
            <Input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="email@exemplo.com.br" />
          </Field>
          <Field label={isEdit ? 'Nova Senha (deixe em branco para não alterar)' : 'Senha'} required={!isEdit}>
            <Input type="password" value={formData.password} onChange={e => setFormData(p => ({ ...p, password: e.target.value }))} placeholder={isEdit ? 'Digite para alterar...' : 'Mínimo 8 caracteres'} autoComplete="new-password" />
          </Field>
          <Field label="Perfil de Acesso">
            <Select value={formData.role} onChange={v => setFormData(p => ({ ...p, role: v }))}>
              {Object.entries(ROLES).map(([k, lbl]) => <Select.Option key={k} value={k}>{lbl}</Select.Option>)}
            </Select>
            {/* Descrição derivada de permissions.js — cobre todos os 8 roles */}
            {ROLE_DESCRIPTIONS[formData.role] && (
              <div className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground">
                <p>
                  <span className="font-medium">{ROLES[formData.role]}</span>{' '}
                  — {ROLE_DESCRIPTIONS[formData.role]}
                </p>
              </div>
            )}
          </Field>
        </div>
    </BaseModal>
  );
};

// 2026-07-21 — unificação do "Zerar Sistema": a lista de módulos/ordem de
// exclusão/bloqueadores NÃO é mantida aqui. Fonte única é
// `lib/moduleRegistry.js` (catálogo compartilhado com o Backup), consumida
// exclusivamente via `resetService`. Foi exatamente a duplicação anterior
// que causou o bug relatado: quando o módulo de Competências foi criado,
// nenhuma das duas cópias foi atualizada — ver `moduleRegistry.js` para o
// histórico completo.
//
// DECISION-001 (2026-08-02) — ETAPA 1/6: `RESET_OPCOES`/`RESET_GRUPOS`
// (constantes locais que viviam aqui) foram absorvidas por
// `components/ResetSistemaDialog.jsx`, junto com todo o diálogo — ver
// `AbaBackup` abaixo. `resetService`/`agruparPorModulo` continuam
// importados nesta página só pelo que `AbaBackup` ainda usa diretamente
// (backup/restore) e por `MODULOS_BACKUP`/`BACKUP_GRUPOS_AB` mais abaixo.

const AbaUsuarios = () => {
  const { currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [selected, setSelected] = useState(null);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      setUsers(await usuariosSvc.listar()); // A0.3: via service
    } catch (e) { toast.error('Erro ao carregar usuários.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const confirmDelete = async () => {
    if (!selected) return;
    if (selected.id === currentUser?.id) { toast.error('Você não pode excluir sua própria conta.'); return; }
    setDeleteLoading(true);
    try {
      await usuariosSvc.deletar(selected.id); // A0.3: via service
      toast.success('Usuário excluído.');
      setDeleteOpen(false);
      load();
    } catch (e) { toast.error(e.message || 'Erro ao excluir.'); }
    finally { setDeleteLoading(false); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col-reverse sm:flex-row sm:justify-between sm:items-start gap-4">
        <div className="rounded-ds-card border border-ds-card-border bg-ds-card-bg p-4 flex-1 min-w-0 w-full">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Perfis de Acesso</p>
          {/* Legenda derivada de ROLE_DESCRIPTIONS em permissions.js */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3 text-sm">
            {Object.entries(ROLES).map(([roleKey, roleLabel]) => (
              <div key={roleKey} className="flex flex-wrap sm:flex-nowrap items-start gap-2 min-w-0">
                <Tag category={ROLE_TAGS[roleKey] ?? 1} className="mt-0.5 shrink-0 gap-1">
                  <ShieldCheck className="h-3 w-3" />{roleLabel}
                </Tag>
                <p className="text-xs text-muted-foreground break-words min-w-0 flex-1">{ROLE_DESCRIPTIONS[roleKey] ?? '—'}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2 shrink-0 w-full sm:w-auto">
          <Button variant="primary" onClick={() => { setSelected(null); setFormOpen(true); }} className="w-full sm:w-auto">
            <Plus className="h-4 w-4" /> Novo Usuário
          </Button>
        </div>
      </div>

      {/* DS-017: wrapper padronizado nos tokens do DS Card, `<table>` nativa
          substituída por BaseTable. Sem paginação/empty state nesta tabela
          (nunca existiram aqui — não adicionados agora). */}
      <div className="rounded-ds-card border border-ds-card-border bg-ds-card-bg overflow-hidden">
        <div className="overflow-x-auto">
        <BaseTable bare>
          <BaseTable.Header className="bg-muted/50 text-xs text-muted-foreground">
            <BaseTable.Row>
              <BaseTable.Head className="text-left px-4 py-3">Nome</BaseTable.Head>
              <BaseTable.Head className="text-left px-4 py-3">E-mail</BaseTable.Head>
              <BaseTable.Head className="text-left px-4 py-3">Perfil</BaseTable.Head>
              <BaseTable.Head className="text-right px-4 py-3">Ações</BaseTable.Head>
            </BaseTable.Row>
          </BaseTable.Header>
          <BaseTable.Body>
            {loading ? (
              <TableLoading rows={3} columns={4} cellClassName="h-4 w-full" />
            ) : users.map(u => (
              <BaseTable.Row key={u.id} className={`hover:bg-muted/40 transition-colors ${u.id === currentUser?.id ? 'bg-primary/5' : ''}`}>
                <BaseTable.Cell className="px-4 py-3 font-medium">{u.name || '-'}{u.id === currentUser?.id && <span className="ml-2 text-xs text-muted-foreground">(você)</span>}</BaseTable.Cell>
                <BaseTable.Cell className="px-4 py-3 text-muted-foreground">{u.email}</BaseTable.Cell>
                <BaseTable.Cell className="px-4 py-3">
                  <Tag category={ROLE_TAGS[u.role] ?? 1} className="gap-1">
                    <ShieldCheck className="h-3 w-3" />{ROLES[u.role] || 'Admin'}
                  </Tag>
                </BaseTable.Cell>
                <BaseTable.Cell className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon" onClick={() => { setSelected(u); setFormOpen(true); }}><Pencil className="h-4 w-4 text-muted-foreground" /></Button>
                    <Button variant="ghost" size="icon" onClick={() => { setSelected(u); setDeleteOpen(true); }} disabled={u.id === currentUser?.id}><Trash2 className="h-4 w-4 text-muted-foreground" /></Button>
                  </div>
                </BaseTable.Cell>
              </BaseTable.Row>
            ))}
          </BaseTable.Body>
        </BaseTable>
        </div>
      </div>

      <UserFormModal isOpen={formOpen} onClose={() => setFormOpen(false)} onSuccess={load} initialData={selected} />
      <BaseConfirmDialog isOpen={deleteOpen} onClose={() => setDeleteOpen(false)} onConfirm={confirmDelete} loading={deleteLoading} title="Excluir Usuário" description={`Tem certeza que deseja excluir "${selected?.name}"?`} />

    </div>
  );
};

// ─── Aba Backup ───────────────────────────────────────────────────────────────
// 2026-07-21 — consolidação do catálogo de módulos (Backup): esta tela
// mantinha sua PRÓPRIA lista hardcoded (`COLLECTIONS_BACKUP`, removida),
// com apenas 11 coleções legadas — sem Competências, Snapshots, Contratos,
// Leads, Propostas, Templates, Documentos e outros módulos criados depois.
// Mesma causa raiz do bug já corrigido em "Zerar Sistema". A lista de
// coleções agora vem de `backupService.listarModulosBackup()`, que filtra o
// catálogo único `lib/moduleRegistry.js` — o mesmo consumido por
// `resetService`. Nenhuma lista de coleções sobra nesta tela.
//
// `LABEL_BACKUP` é mantido: é um detalhe puramente visual (rótulo curto
// para pill), não faz parte da "lista de coleções" que estava duplicada —
// mas agora tem fallback para `module.label` (o rótulo já usado em "Zerar
// Sistema") para qualquer módulo novo que ainda não tenha um rótulo curto
// próprio aqui, garantindo que nenhum módulo apareça sem texto.
const LABEL_BACKUP = { pacientes:'Pacientes', cuidadoras:'Profissionais', atendimentos:'Atendimentos', adiantamentos:'Adiantamentos', pagamentos_cuidadoras:'Pagamentos', historico_pagamentos:'Histórico Pag.', recebimentos_clientes:'Recebimentos', despesas:'Despesas', escalas_padrao:'Escalas Padrão', documentos_cuidadoras:'Documentos', alertas:'Alertas' };
// Catálogo de módulos elegíveis para backup — única fonte de verdade,
// compartilhada com "Zerar Sistema" (mesmo padrão de RESET_OPCOES acima).
const MODULOS_BACKUP = backupService.listarModulosBackup();
// Mapa auxiliar key → label do catálogo, usado como fallback de labelBackup
// para qualquer coleção sem rótulo curto próprio em LABEL_BACKUP (novo
// módulo, ou coleção presente num arquivo de backup antigo/externo).
const LABEL_REGISTRO = Object.fromEntries(MODULOS_BACKUP.map(m => [m.key, m.label]));
const labelBackup = (col) => LABEL_BACKUP[col] || LABEL_REGISTRO[col] || col;
// Wave Backup UX + Reset UX + Governança (2026-08-02): a lista de coleções
// desta aba (a nuvem de pills abaixo) usa o MESMO agrupamento visual de
// `BackupPage.jsx` (`agruparPorModulo`, moduleRegistry.js) — os dois pontos
// de entrada de Backup do sistema (rota /backup e esta aba de Configurações)
// não podem divergir na organização, senão volta o mesmo tipo de
// inconsistência que motivou toda a auditoria desta Wave.
const BACKUP_GRUPOS_AB = agruparPorModulo(MODULOS_BACKUP);
const DEGRAU_BACKUP_AB = mapaDeCategorias(BACKUP_GRUPOS_AB.map(g => g.label));
const GRUPO_DE_AB = Object.fromEntries(MODULOS_BACKUP.map(m => [m.key, m.grupo || 'Outros']));
const PATRIMONIO_AB = PATRIMONIO_DOCUMENTAL.filter(col => LABEL_REGISTRO[col]);

const AbaBackup = () => {
  const [backupLoading, setBackupLoading] = useState(false);
  const [showGrupos, setShowGrupos] = useState(false);
  const [restoreLoading, setRestoreLoading] = useState(false);
  const [restorePreview, setRestorePreview] = useState(null);
  const [restoreFile, setRestoreFile] = useState(null);
  const [resultado, setResultado] = useState(null);
  // DECISION-001 (2026-08-02) — ETAPA 1/6: o diálogo de Reset em si
  // (seleção/confirmação/execução) foi extraído para
  // `components/ResetSistemaDialog.jsx` — a MESMA implementação agora
  // compartilhada com `UsuariosPage.jsx` (antes uma cópia própria e mais
  // simples de UI, mesma lógica de negócio). Esta aba só precisa saber SE o
  // diálogo está aberto.
  const [resetOpen, setResetOpen] = useState(false);

  const handleBackup = async () => {
    setBackupLoading(true);
    try {
      // 2026-07-21: geração do objeto de backup foi extraída para
      // backupService.gerarBackup() — mesmo formato de arquivo de sempre
      // ({versao, sistema, data, collections}), só a origem da lista de
      // coleções mudou (catálogo único em vez de COLLECTIONS_BACKUP).
      const { backup, total } = await backupService.gerarBackup();
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `backup_salutis_${new Date().toISOString().slice(0,10)}.json`; a.click();
      URL.revokeObjectURL(url);
      toast.success(`Backup gerado com ${total} registros.`);
    } catch (err) { toast.error('Erro ao gerar backup: ' + err.message); }
    finally { setBackupLoading(false); }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setRestoreFile(file); setResultado(null); setRestorePreview(null);
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = JSON.parse(evt.target.result);
        if (!data.collections || !data.versao) { toast.error('Arquivo inválido.'); setRestoreFile(null); return; }
        const resumo = Object.entries(data.collections).map(([col, arr]) => ({ col, qtd: Array.isArray(arr) ? arr.length : 0 })).filter(r => r.qtd > 0);
        setRestorePreview({ data, resumo, dataBackup: data.data });
      } catch { toast.error('Arquivo JSON inválido.'); setRestoreFile(null); }
    };
    reader.readAsText(file);
  };

  const handleRestore = async () => {
    if (!restorePreview) return;
    setRestoreLoading(true); setResultado(null);
    const { data } = restorePreview;
    try {
      // 2026-07-21: algoritmo de restauração (create; em conflito 400 com
      // id existente, tenta update) foi extraído, inalterado, para
      // backupService.restaurarBackup() — que agora reordena as coleções
      // presentes no arquivo por SAFE_RESTORE_ORDER (pais antes de filhos),
      // em vez de percorrer sempre o mesmo array hardcoded.
      const { importados, erros, detalhes } = await backupService.restaurarBackup(data);
      setResultado({ importados, erros, detalhes });
      if (importados > 0) toast.success(`Restauração concluída: ${importados} registro(s).`);
      if (erros > 0) toast.error(`${erros} erro(s) durante a restauração.`);
    } catch (err) {
      toast.error('Erro ao restaurar backup: ' + err.message);
    } finally {
      setRestoreLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* BACKUP-UI-001 (2026-08-02): cabeçalho migrado de `children` manual
          (uma <div> de duas linhas dentro de um Card.Header sem `title`) para
          as props `title`/`description` do próprio Card.Header — mesmo
          padrão já usado por BackupPage.jsx e pelos cards de grupo desta
          própria tela. Causa raiz do bug visual relatado: sem `description`,
          Card.Header usa CARD_HEADER (faixa fixa de 36px, `h-ds-card-header`),
          que não comporta duas linhas de texto — o conteúdo extra
          transbordava por baixo da borda inferior do cabeçalho, dando a
          impressão de um <legend> cortando a borda do Card. Com `title` +
          `description`, o Card.Header troca automaticamente para
          CARD_HEADER_EMPILHADO (altura por padding, não fixa) — a forma que
          o próprio componente já previa para exatamente este caso. Nenhum
          texto, ícone ou lógica mudou — só a prop usada para entregá-los. */}
      <Card>
        <Card.Header
          title={<span className="flex items-center gap-2"><DatabaseBackup className="h-5 w-5 text-primary" />Fazer Backup</span>}
          description="Exporta todos os dados em um arquivo JSON que você pode guardar com segurança."
        />
        <Card.Body className="space-y-3">
          {/* Wave Backup UX + Reset UX + Governança (2026-08-02): a nuvem
              plana de pills (uma por coleção) virou uma grade de Cards por
              grupo — a apresentação em si vive FORA deste Card, logo abaixo,
              porque Card não pode aninhar Card (Cap. 5 do DS). Lógica de
              backup (handleBackup) inalterada. */}
          <button
            type="button"
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
            onClick={() => setShowGrupos(v => !v)}
          >
            {showGrupos ? 'Ocultar' : 'Ver'} o que está incluído no backup ({MODULOS_BACKUP.length} coleções)
          </button>
          <Button variant="primary" onClick={handleBackup} disabled={backupLoading}>
            {backupLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {backupLoading ? 'Gerando...' : 'Baixar Backup (.json)'}
          </Button>
        </Card.Body>
      </Card>

      {showGrupos && (
        <div className="space-y-3">
          {BACKUP_GRUPOS_AB.map(g => (
            <Card key={g.label}>
              <Card.Header
                title={g.label}
                action={<Badge tone="neutral">{g.colecoes.length} coleções</Badge>}
              />
              <Card.Body>
                <div className="flex flex-wrap gap-1.5">
                  {/* Rótulo completo do catálogo (LABEL_REGISTRO), não o
                      `labelBackup()` curto — o encurtado existe só para a
                      antiga nuvem de pills apertada, e colidia visualmente
                      com o título do próprio card de grupo (ex.: a pill
                      "Documentos" de `documentos_cuidadoras` dentro do card
                      "Documentos"). Mesmo padrão de `BackupPage.jsx`, que
                      também usa sempre o rótulo completo nesta grade. */}
                  {g.colecoes.map(col => (
                    <Tag key={col} category={DEGRAU_BACKUP_AB[g.label]}>{LABEL_REGISTRO[col] || col}</Tag>
                  ))}
                </div>
              </Card.Body>
            </Card>
          ))}
          {PATRIMONIO_AB.length > 0 && (
            <Card>
              <Card.Header
                title="Patrimônio Documental"
                description="Templates, documentos e suas versões — continuam participando normalmente do Backup e da Restauração."
                action={<Badge tone="neutral">{PATRIMONIO_AB.length} coleções</Badge>}
              />
              <Card.Body>
                <div className="flex flex-wrap gap-1.5">
                  {PATRIMONIO_AB.map(col => (
                    <Tag key={col} category={DEGRAU_BACKUP_AB[GRUPO_DE_AB[col]]}>{LABEL_REGISTRO[col] || col}</Tag>
                  ))}
                </div>
              </Card.Body>
            </Card>
          )}
        </div>
      )}

      {/* BACKUP-UI-001: mesma migração de `children` para `title`/`description` — ver comentário acima do Card "Fazer Backup". */}
      <Card>
        <Card.Header
          title={<span className="flex items-center gap-2"><Upload className="h-5 w-5 text-amber-600" />Restaurar Backup</span>}
          description="Importa os dados de um arquivo de backup. Registros com o mesmo ID são atualizados."
        />
        <Card.Body className="space-y-4">
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-500/20 dark:bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-400">
            <ShieldAlert className="h-4 w-4 mt-0.5 shrink-0" />
            <p>A restauração <strong>mescla</strong> com dados existentes. Para restauração limpa, use "Zerar Sistema" antes.</p>
          </div>
          <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed cursor-pointer p-6 hover:border-primary/40 hover:bg-muted/20 transition-colors">
            <Upload className={`h-7 w-7 ${restorePreview ? 'text-primary' : 'text-muted-foreground'}`} />
            {restoreFile ? <p className="text-sm font-medium text-foreground">{restoreFile.name}</p> : <p className="text-sm text-muted-foreground">Clique para selecionar o arquivo (.json)</p>}
            <input type="file" accept=".json" onChange={handleFileChange} className="hidden" />
          </label>
          {restorePreview && (
            <div className="rounded-lg border bg-muted/30 p-4 space-y-2">
              <p className="text-sm font-medium">Backup de {new Date(restorePreview.dataBackup).toLocaleString('pt-BR')}</p>
              <div className="flex flex-wrap gap-2">{restorePreview.resumo.map(r => <span key={r.col} className="rounded-full bg-card border px-2.5 py-0.5 text-xs">{labelBackup(r.col)}: <strong>{r.qtd}</strong></span>)}</div>
            </div>
          )}
          {resultado && (
            <div className="rounded-lg border p-4 space-y-3">
              <div className="flex gap-3">
                <Badge tone="positive" icon={<CheckCircle2 className="h-3 w-3" />}>
                  {resultado.importados} importado(s)
                </Badge>
                {resultado.erros > 0 && <Badge tone="critical" icon={<AlertCircle className="h-3 w-3" />}>{resultado.erros} erro(s)</Badge>}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-muted-foreground">
                {resultado.detalhes.filter(d => d.importados > 0 || d.erros > 0).map(d => (
                  <div key={d.col} className="flex justify-between gap-2 rounded border px-2 py-1">
                    <span>{labelBackup(d.col)}</span>
                    <span className={d.erros > 0 ? 'text-destructive font-medium' : 'text-green-600 font-medium'}>{d.importados}/{d.importados + d.erros}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {/* GO-LIVE-001 (B4-D-001): className manual com paleta amber
              removida — "Restaurar" mescla dados (não é destrutivo como
              "Formatar Sistema" acima), por isso mantém variant="outline"
              (sua variante-base), só sem o override de cor literal. */}
          <Button onClick={handleRestore} disabled={!restorePreview || restoreLoading} variant="outline">
            {restoreLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {restoreLoading ? 'Restaurando...' : 'Restaurar a partir deste backup'}
          </Button>
        </Card.Body>
      </Card>

      {/* Formatar Sistema */}
      {/* BACKUP-UI-001: mesma migração de `children` para `title`/`description` — ver comentário acima do Card "Fazer Backup". O tom vermelho do título/ícone (semântico, card destrutivo) é preservado dentro do conteúdo de `title`. */}
      <Card className="border-red-200 dark:border-red-900/40">
        <Card.Header
          title={
            <span className="flex items-center gap-2 text-red-700 dark:text-red-400">
              <AlertTriangle className="h-5 w-5" /> Formatar Sistema
            </span>
          }
          description={<>Remove permanentemente os dados selecionados. <strong>Esta operação é irreversível.</strong> Recomendamos fazer um backup antes.</>}
        />
        <Card.Body>
          {/* GO-LIVE-001 (B4-D-001): botão destrutivo com paleta Tailwind
              red manual (claro e escuro) em vez de Button variant="danger"
              — já usado por outros 7 arquivos do sistema para a mesma ação
              (excluir/apagar permanentemente). */}
          <Button
            onClick={() => setResetOpen(true)}
            variant="danger"
          >
            <AlertTriangle className="h-4 w-4" /> Formatar Sistema
          </Button>
        </Card.Body>
      </Card>

      {/* DECISION-001 (2026-08-02) — ETAPA 1/6: diálogo de Reset unificado —
          ver components/ResetSistemaDialog.jsx. Mesma marcação/comportamento
          que já existia aqui (agrupamento por Card, resumo por categoria,
          confirmação por palavra-chave), agora compartilhada com
          UsuariosPage.jsx em vez de duplicada. */}
      <ResetSistemaDialog isOpen={resetOpen} onClose={() => setResetOpen(false)} />
    </div>
  );
};


// ─── Aba Personalizar ─────────────────────────────────────────────────────────
// BUGFIX-001 (CLEAN-002, achado #1): MENU_LABELS era uma lista fixa de 11
// itens, mantida à mão desde antes da reorganização do menu em grupos
// (2026-07-23) — já não cobria metade dos itens reais (Comercial, Documentos,
// Administração inteiros, e vários itens de Assistência/Financeiro
// adicionados depois). Derivado agora de MENU_GROUPS (fonte única real do
// menu, já consumida por Sidebar.jsx) em vez de duplicado — elimina a
// divergência definitivamente, não só desta vez.
const MENU_LABELS = Object.fromEntries(
  MENU_GROUPS.flatMap(g => g.items.map(item => [item.path, item.label]))
);
const DEFAULT_ORDER = Object.keys(MENU_LABELS);

// SectionCard, OptionButton e os controles de tema (cores, tipografia,
// bordas, sombras, paletas) foram consolidados em components/ThemeEditor.jsx
// no Fechamento da Hierarquia de Temas (2026-07-19) — fonte única, importados
// no topo deste arquivo. Não redefinir aqui.

// FOUC: aplica o cache local (localStorage `dc_*`) assim que este módulo é
// carregado — ConfiguracoesPage.jsx é importado estaticamente por App.jsx,
// então isto roda no boot do app, não só ao navegar para Configurações.
// Comportamento e posição preservados exatamente como antes da extração
// para lib/themeLivePreview.js.
if (typeof window !== 'undefined') loadSavedAppearance();

const AbaPersonalizar = () => {
  const { role, currentUser } = useAuth();
  const { preferences, updatePreference, refreshPreferences } = usePreferences();
  const importRef = useRef(null);

  const [paths,     setPaths]     = useState([]);
  const [menuSaved, setMenuSaved] = useState(false);
  const dragIdx = React.useRef(null);

  // Força o ComfortPreferencesEditor a remontar sempre que o tema for
  // substituído por inteiro fora dos seus próprios controles (reset geral,
  // importação de arquivo). Alterações campo a campo não precisam disso —
  // o componente já é controlado por `preferences.theme`.
  const [themeEditorKey, setThemeEditorKey] = useState(0);

  const filteredOrder = DEFAULT_ORDER.filter(path => podeAcessar(role, path));

  // DS-021 (Contextual Actions), FASE 1 — Quick Win: "Restaurar padrão" e
  // "Resetar tudo" são Ações Contextuais (Tipo B) — mesma lógica de
  // personalização ativa (`hasCustom`) já usada no "Redefinir" por módulo
  // (AbaConfigModulos, abaixo nesta página): só habilitar quando há algo
  // para reverter. "Restaurar padrão" só mexe na ordem do menu; "Resetar
  // tudo" mexe na ordem do menu E no conforto pessoal (mesmo escopo de
  // `handleResetAll`, abaixo) — por isso as duas condições são distintas.
  const menuPersonalizado = JSON.stringify(paths) !== JSON.stringify(filteredOrder);
  const comfortPersonalizado = COMFORT_THEME_FIELDS.some(f => preferences.theme?.[f] !== PREFERENCE_DEFAULTS.theme[f]);

  // BUGFIX-001 (CLEAN-002, achado #1): lia de `getMenuOrder()` (localStorage
  // `dc_menu_order`, legado — nunca era o mesmo valor que Sidebar.jsx passou
  // a usar). Fonte única agora é `preferences.menu.order` — o mesmo campo já
  // gravado por `handleSaveMenu` abaixo e lido por Sidebar.jsx.
  useEffect(() => {
    const saved = preferences.menu?.order;
    if (saved && Array.isArray(saved)) {
      const merged = saved.filter(p => MENU_LABELS[p] && podeAcessar(role, p));
      filteredOrder.forEach(p => { if (!merged.includes(p)) merged.push(p); });
      setPaths(merged);
    } else { setPaths(filteredOrder); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, preferences.menu?.order]);

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleDragStart = (i) => { dragIdx.current = i; };
  const handleDragEnter = (i) => {
    if (dragIdx.current === null || dragIdx.current === i) return;
    const next = [...paths];
    const dragged = next.splice(dragIdx.current, 1)[0];
    next.splice(i, 0, dragged);
    dragIdx.current = i;
    setPaths(next);
  };
  const handleSaveMenu = () => {
    updatePreference('menu.order', paths);
    setMenuSaved(true);
    setTimeout(() => setMenuSaved(false), 2000);
  };

  // Nível Usuário (Individual) — grava direto via updatePreference, igual a
  // qualquer outra preferência do usuário. Comportamento inalterado: cada
  // campo do tema persiste otimisticamente em user_preferences.
  const handleThemeFieldChange = (field, value) => {
    updatePreference(`theme.${field}`, value);
  };

  // Refatoração da Personalização (2026-07-24): "Resetar tudo" nesta aba só
  // restaura CONFORTO pessoal (mode/fontSize/btnStyle/animationsEnabled) —
  // branding não é mais editável aqui, então não faz sentido resetá-lo por
  // este botão (e fazer isso sobrescreveria erroneamente, na tela de quem
  // clicou, a identidade visual vinda de Sistema/Empresa por PREFERENCE_
  // DEFAULTS, mesmo sem persistir — ver THEME_FIELD_APPLIERS abaixo).
  const handleResetAll = () => {
    const def = PREFERENCE_DEFAULTS.theme;
    const comfortDefaults = Object.fromEntries(COMFORT_THEME_FIELDS.map(f => [f, def[f]]));
    COMFORT_THEME_FIELDS.forEach(field => THEME_FIELD_APPLIERS[field]?.(comfortDefaults[field]));
    setPaths(DEFAULT_ORDER.filter(p => podeAcessar(role, p)));
    // Persiste reset no PocketBase (só os campos de conforto) e limpa
    // localStorage (só as chaves `dc_*` de conforto).
    COMFORT_THEME_FIELDS.forEach(field => updatePreference(`theme.${field}`, comfortDefaults[field]));
    updatePreference('menu.order', null);
    ['dc_font_size', 'dc_btn_style', 'dc_mode', 'dc_animations_enabled']
      .forEach(k => localStorage.removeItem(k));
    setThemeEditorKey(k => k + 1);
    // Auditoria
    logAudit({ userId: currentUser?.id, userName: currentUser?.name, origin: 'reset', settingKey: 'theme(conforto)+menu', valorAnterior: preferences.theme, valorNovo: comfortDefaults });
  };

  const handleExport = () => {
    exportPreferencesAsJSON(preferences, currentUser?.name || 'usuario');
  };

  const handleImportClick = () => importRef.current?.click();

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    try {
      const imported = await importPreferencesFromFile(file);
      if (!currentUser?.id) { toast.error('Usuário não identificado.'); return; }
      await import('@/services/preferencesService').then(({ setUserPreferences }) =>
        setUserPreferences(currentUser.id, imported)
      );
      logAudit({ userId: currentUser?.id, userName: currentUser?.name, origin: 'importacao', settingKey: 'preferences', valorAnterior: preferences, valorNovo: imported });
      await refreshPreferences();
      setThemeEditorKey(k => k + 1);
      toast.success('Preferências importadas com sucesso.');
    } catch (err) {
      toast.error(err?.message || 'Erro ao importar preferências.');
    }
  };

  return (
    <div className="space-y-5">

      {/* ── Nível Usuário da Configuration Engine — SÓ conforto pessoal (Modo,
           Escala da Interface, Formato dos Botões, Animações). Identidade
           visual da empresa (branding) não é mais editável aqui — é
           exclusiva de "Sistema" (ver AbaConfigSistema abaixo). Grava ao
           vivo em user_preferences via updatePreference. ──────────────── */}
      <ComfortPreferencesEditor
        key={themeEditorKey}
        theme={preferences.theme}
        onChange={handleThemeFieldChange}
      />

      {/* ── Ordem do Menu ─────────────────────────────────────────────────── */}
      <SectionCard title="Ordem do Menu" description="Arraste para reorganizar os itens do menu lateral">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="divide-y rounded-lg border overflow-hidden max-h-80 overflow-y-auto">
            {paths.map((path, index) => (
              <div
                key={path}
                draggable
                onDragStart={() => handleDragStart(index)}
                onDragEnter={() => handleDragEnter(index)}
                onDragEnd={() => { dragIdx.current = null; }}
                onDragOver={e => e.preventDefault()}
                className="flex items-center gap-3 px-4 py-2.5 bg-card hover:bg-muted/30 cursor-grab active:cursor-grabbing active:bg-primary/5 transition-colors select-none"
              >
                <GripVertical className="h-4 w-4 text-muted-foreground/40 shrink-0" />
                <span className="flex-1 text-sm text-foreground">{MENU_LABELS[path]}</span>
                <span className="text-xs text-muted-foreground/50 font-mono">{index + 1}</span>
              </div>
            ))}
          </div>
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">Arraste os itens à esquerda para definir a ordem de exibição no menu lateral.</p>
            <div className="space-y-2">
              <Button variant="primary" onClick={handleSaveMenu} size="compact" className="w-full">
                {menuSaved ? <><CheckCircle2 className="h-4 w-4" /> Salvo!</> : 'Salvar ordem'}
              </Button>
              <Button
                variant="outline" size="compact"
                onClick={() => { updatePreference('menu.order', null); setPaths(filteredOrder); }}
                disabled={!menuPersonalizado}
                className="w-full text-muted-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Restaurar padrão
              </Button>
            </div>
          </div>
        </div>
      </SectionCard>

      {/* ── Export / Import ──────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between rounded-xl border bg-muted/20 px-5 py-3.5">
        <div>
          <p className="text-sm font-medium text-foreground">Exportar / Importar preferências</p>
          <p className="text-xs text-muted-foreground mt-0.5">Salve um backup ou restaure a partir de um arquivo JSON gerado por este sistema</p>
        </div>
        <div className="flex gap-2 shrink-0 ml-4">
          <input ref={importRef} type="file" accept="application/json,.json" className="hidden" onChange={handleImportFile} />
          <Button variant="outline" size="compact" onClick={handleImportClick}>
            <Upload className="h-3.5 w-3.5" /> Importar
          </Button>
          <Button variant="outline" size="compact" onClick={handleExport}>
            <Download className="h-3.5 w-3.5" /> Exportar
          </Button>
        </div>
      </div>

      {/* ── Reset geral ──────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between rounded-xl border bg-muted/20 px-5 py-3.5">
        <div>
          <p className="text-sm font-medium text-foreground">Restaurar padrões</p>
          <p className="text-xs text-muted-foreground mt-0.5">Remove todas as personalizações e volta ao visual padrão do sistema</p>
        </div>
        <Button
          variant="outline" size="compact"
          onClick={handleResetAll}
          disabled={!menuPersonalizado && !comfortPersonalizado}
          className="shrink-0 ml-4"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Resetar tudo
        </Button>
      </div>

    </div>
  );
};

// PATCH PARCIAL — organization_settings / company_identity (2026-08-09).
//
// `buildCompanyPatches` compara `company` (estado atual do formulário,
// dentro de AbaConfigSistema) contra `prevCompany` (snapshot carregado em
// `load()`/gravado na última submissão) e devolve dois patches — um para
// cada destino real (`organization_settings` via `setOrganizationSettings`;
// `system_settings.company_identity` via `setCompanyIdentity`) — contendo
// SOMENTE os campos cujo valor mudou.
//
// A comparação é por `!==`, não por truthiness: um campo que mudou de
// "algo" para `''` (limpeza intencional) ENTRA no patch; um campo que não
// mudou (mesmo vazio) NÃO entra — e por isso é preservado no backend pelo
// próprio merge que setOrganizationSettings/setCompanyIdentity já
// implementam (chave omitida = valor atual preservado; ver
// settingsService.js, NÃO alterado nesta correção). Isso corrige a causa
// raiz do ERR_BRAND_INCOMPLETE recorrente: esta tela enviava sempre os 3/4
// campos do seu destino, então salvar qualquer campo (ex.: trade_name)
// sobrescrevia campos não editados (ex.: logo) com o valor então presente
// no estado local — ver err_brand_incompleto_diagnostico_2026-08-09.md.
//
// Exportada (função pura, sem estado) só para poder ser testada sem montar
// a página inteira — mesmo motivo já documentado em
// ConfiguracoesPage.abaFromUrl.hotfix.test.jsx ("~1500 linhas... tornam
// renderizá-la inteira impraticável neste harness isolado"). Não é uma
// nova arquitetura de dirty-fields: é a extração do cálculo de diff que
// antes vivia inline em handleSaveCompany, reaproveitando o `prevCompany`
// que já existia.
export function buildCompanyPatches(company, prevCompany) {
  // SDP-PO-012 (Checkpoint D): `logo_documentos` (Logo para Documentos,
  // migration 186) entra no mesmo fluxo de patch parcial dos demais campos
  // de organization_settings.
  const ORG_FIELDS = ['name', 'trade_name', 'logo', 'logo_documentos'];
  // SDP-PO-013 rodada 19: `subtitle` saiu do patch — o subtítulo do
  // cabeçalho da Sidebar é fixo (PLATFORM_SUBTITLE); a chave antiga em
  // system_settings.company_identity simplesmente deixa de ser lida/escrita.
  const IDENTITY_FIELDS = ['logoCompact', 'logoSidebar', 'favicon'];

  const diffFields = (fields) => {
    const patch = {};
    fields.forEach((field) => {
      if (!prevCompany || company[field] !== prevCompany[field]) {
        patch[field] = company[field];
      }
    });
    return patch;
  };

  return {
    orgPatch: diffFields(ORG_FIELDS),
    identityPatch: diffFields(IDENTITY_FIELDS),
  };
}

// ─── Aba Config Sistema ───────────────────────────────────────────────────────
// Nível 1 da hierarquia: configurações globais da empresa.
// Escrita restrita a 'admin' — leitura já controlada pelas API rules (migration 062).
// BUSCA GLOBAL — FASE FINAL (2026-08-03): `secao` (opcional) repassa o 3º
// nível de navegação (?aba=config_sistema&secao=<id>) até o ThemeEditorShell,
// que decide a seção inicial de sua navegação lateral interna.

// SDP-PO-013 rodada 20 (decisão do PO, 13/08/2026): o chrome (Sidebar +
// Header) é SEMPRE o tema institucional — o modo Legado foi eliminado
// (AppShell.jsx/configurationEngine.js fixam 'institucional') e as seções
// de edição do chrome saíram do ThemeEditorShell. A prévia ao lado do
// editor, mantida a pedido do PO, mostra o chrome INSTITUCIONAL: a 1ª
// implementação desta rodada fixava aqui as chaves `sidebar*`/`header*` em
// PREFERENCE_DEFAULTS.theme, mas o PO constatou na homologação que aquele
// preset é o visual do modo LEGADO (Sidebar teal), não o chrome BRAND-001
// real (aside navy-900 + plano `--ds-gradient-chrome`). A correção
// definitiva vive nos próprios componentes da prévia (PreviewSidebar/
// PreviewHeader/SystemThemePreview, reescritos para espelhar o chrome
// institucional fixo — ver comentários lá); o rascunho `systemTheme` segue
// alimentando só o que continua personalizável.

const AbaConfigSistema = ({ secao } = {}) => {
  const { refreshPreferences } = usePreferences();
  const { currentUser } = useAuth();
  const [loading,  setLoading]  = useState(true);
  const [saving,   setSaving]   = useState(false);
  // Etapa 2 (Refatoração da Personalização, 2026-07-24) — "Identidade da
  // Empresa" expandida: name/trade_name/logo continuam em organization_settings
  // (já existiam); subtitle/logoCompact/logoSidebar/favicon são novos, vindos
  // de system_settings.company_identity (ver settingsService.js).
  //
  // CORREÇÃO (2026-07-24, Etapa 4): o mapeamento de rótulo original desta
  // seção (name→"Nome Fantasia", trade_name→"Razão Social") estava
  // INVERTIDO — confirmado inspecionando os dados reais em produção:
  // organization_settings.name = "GWF INTERMEDIAÇÃO E GESTÃO DE CUIDADORES
  // LTDA" (nome legal) e .trade_name = "Doce Cuidado Home Care" (nome de
  // marca) — exatamente o oposto do que os rótulos diziam. Corrigido para:
  // `name` = Razão Social (nome legal/registrado); `trade_name` = Nome
  // Fantasia (nome de marca, também o que Etapa 4 usa no cabeçalho da
  // Sidebar — ver Sidebar.jsx). Nenhum dado foi migrado/renomeado no banco,
  // só a legenda exibida na tela mudou de lugar.
  const [company,  setCompany]  = useState({ name: '', logo: '', logo_documentos: '', trade_name: '', logoCompact: '', logoSidebar: '', favicon: '' });
  const [prevCompany, setPrevCompany] = useState(null);

  // Nível 1 — Tema padrão do sistema (system_settings.default_theme). Antes
  // desta entrega, `setSystemSetting` existia no service mas não tinha
  // nenhum chamador na UI — ver "Fechamento da Hierarquia de Temas"
  // (docs/configuracoes/CONFIGURATION_ENGINE.md).
  const [systemTheme,     setSystemTheme]     = useState(PREFERENCE_DEFAULTS.theme);
  const [prevSystemTheme, setPrevSystemTheme] = useState(PREFERENCE_DEFAULTS.theme);
  const [systemThemeSaving, setSystemThemeSaving] = useState(false);
  const [systemThemeDirty,  setSystemThemeDirty]  = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [c, allSettings, identity] = await Promise.all([
          getOrganizationSettings(),
          getAllSystemSettings(),
          getCompanyIdentity(),
        ]);
        const company = {
          name: c.name || '',
          logo: c.logo || '',
          logo_documentos: c.logo_documentos || '',
          trade_name:   c.trade_name || '',
          logoCompact:  identity.logoCompact  || '',
          logoSidebar:  identity.logoSidebar  || '',
          favicon:      identity.favicon      || '',
        };
        setCompany(company);
        setPrevCompany(company);
        const resolvedSystemTheme = { ...PREFERENCE_DEFAULTS.theme, ...(allSettings?.default_theme || {}) };
        setSystemTheme(resolvedSystemTheme);
        setPrevSystemTheme(resolvedSystemTheme);
      } catch { toast.error('Erro ao carregar configurações do sistema.'); }
      finally   { setLoading(false); }
    };
    load();
  }, []);

  const handleSaveCompany = async () => {
    if (!company.name.trim()) { toast.error('Razão Social é obrigatória.'); return; }
    setSaving(true);
    try {
      // Dois destinos (ver comentário na declaração de `company` acima):
      // name/trade_name/logo → organization_settings (já existia);
      // subtitle/logoCompact/logoSidebar/favicon → system_settings.company_identity (Etapa 2).
      //
      // PATCH PARCIAL (2026-08-09): antes, os dois `set*` abaixo eram
      // chamados sempre com TODOS os campos do seu destino, mesmo os que
      // esta submissão não editou — isso sobrescrevia no backend campos não
      // tocados nesta tela (ex.: `logo`, causa raiz de
      // ERR_BRAND_INCOMPLETE recorrente — ver
      // err_brand_incompleto_diagnostico_2026-08-09.md). Agora só entram no
      // payload os campos que de fato mudaram desde `prevCompany`; campos
      // omitidos são preservados no backend pelo merge que
      // setOrganizationSettings/setCompanyIdentity já implementam (ambos
      // NÃO alterados nesta correção). Se nada mudou em um destino, o
      // serviço correspondente nem é chamado.
      const { orgPatch, identityPatch } = buildCompanyPatches(company, prevCompany);
      const calls = [];
      if (Object.keys(orgPatch).length > 0)      calls.push(setOrganizationSettings(orgPatch));
      if (Object.keys(identityPatch).length > 0) calls.push(setCompanyIdentity(identityPatch));
      if (calls.length > 0) await Promise.all(calls);

      logAudit({ userId: currentUser?.id, userName: currentUser?.name, origin: 'sistema', settingKey: 'company', valorAnterior: prevCompany, valorNovo: company });
      setPrevCompany(company);
      await refreshPreferences();
      toast.success('Configurações salvas.');
    } catch { toast.error('Erro ao salvar.'); }
    finally { setSaving(false); }
  };

  const handleSystemThemeField = (field, value) => {
    setSystemTheme(prev => ({ ...prev, [field]: value }));
    setSystemThemeDirty(true);
  };

  const handleSaveSystemTheme = async () => {
    setSystemThemeSaving(true);
    try {
      await setSystemSetting('default_theme', systemTheme);
      logAudit({ userId: currentUser?.id, userName: currentUser?.name, origin: 'sistema', settingKey: 'default_theme', valorAnterior: prevSystemTheme, valorNovo: systemTheme });
      setPrevSystemTheme(systemTheme);
      setSystemThemeDirty(false);
      // Só afeta quem não tiver tema de perfil/individual definido — mas
      // atualiza a sessão do próprio admin imediatamente, caso ele também
      // esteja nessa situação.
      await refreshPreferences();
      toast.success('Tema padrão do sistema salvo.');
    } catch (err) {
      toast.error(err?.message || 'Erro ao salvar o tema do sistema.');
    } finally {
      setSystemThemeSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* ── Identidade da Empresa ── (Fase 4, Tema Global 2.0, 2026-07-25):
           card movido para components/theme-editor/sections/BrandingSection.jsx,
           renderizado dentro de <ThemeEditorShell> abaixo, como a primeira
           seção da navegação lateral. O state (company/prevCompany/loading/
           saving/handleSaveCompany) PERMANECE aqui — company.trade_name/
           a identidade FIXA do sistema alimenta <SystemThemePreview> (fora do
           Shell); ver comentário completo em BrandingSection.jsx. */}

      {/* ── Tema Global do Sistema — única fonte de Branding ────────────────
           Refatoração da Personalização (2026-07-24): este é agora o ÚNICO
           lugar da plataforma onde a identidade visual da empresa (cores,
           tipografia institucional, sidebar, cabeçalho, sombras, bordas) é
           definida. Perfis e Personalizar não editam mais branding algum —
           ver ComfortPreferencesEditor.jsx (só conforto pessoal) e a aba
           "Perfis" (só permissões/módulos/comportamentos). ThemeEditor aqui
           em modo `system`, sem prévia ao vivo — `livePreview={false}`
           garante que editar o tema global NUNCA muda a Sidebar/Header REAIS
           de quem está editando (ou de qualquer outro usuário) antes de
           "Salvar". Etapa 7 (2026-07-24): a coluna `SystemThemePreview` ao
           lado é a prévia visual isolada exigida pelo usuário — ela lê
           `systemTheme` (o rascunho local, ainda não gravado) e recalcula
           100% em estilos inline, sem tocar `document.documentElement`, CSS
           custom properties ou localStorage. Fiel ao resultado final (usa a
           mesma lógica de gradiente/tipografia da Sidebar real) e
           completamente isolada (só este cartão muda ao digitar).

           CORREÇÃO (2026-07-25 — prévia "sticky" não grudava ao rolar a
           página): o `overflow-hidden` que ficava no <div> RAIZ deste card
           (usado só para arredondar o canto do cabeçalho `bg-muted/20`)
           quebra `position: sticky` em QUALQUER elemento dentro dele — a
           regra do CSS é que a área em que um elemento "sticky" pode grudar
           fica limitada ao ancestral mais próximo com `overflow` diferente
           de `visible`; como este card não é, ele mesmo, a região que rola
           (quem rola é o <main> da página), a prévia nunca conseguia
           "grudar" no topo — ela só acompanhava o card normalmente, por
           isso sumia ao rolar. Correção: o arredondamento do topo passou a
           ficar só no <div> do cabeçalho (`rounded-t-xl`, abaixo), e o
           `overflow-hidden` saiu do <div> raiz — a prévia agora consegue
           grudar em relação ao <main> (o scroll real da página). */}
      <div className="rounded-ds-card border border-ds-card-border bg-ds-card-bg">
        <div className="px-5 py-3.5 border-b bg-muted/20 rounded-t-ds-card flex items-center justify-between gap-3 flex-wrap">
          <div>
            <p className="text-sm font-semibold text-foreground">Tema Global</p>
            <p className="text-xs text-muted-foreground mt-0.5">Identidade visual oficial da empresa — vale para toda a plataforma</p>
          </div>
          <Button variant="primary" onClick={handleSaveSystemTheme} disabled={systemThemeSaving || !systemThemeDirty} size="compact">
            {systemThemeSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {systemThemeDirty ? 'Salvar tema do sistema' : 'Salvo'}
          </Button>
        </div>
        <div className="p-5">
          {loading ? (
            <div className="space-y-3">
              <Skeleton delay={0} className="h-4 w-24" /><Skeleton delay={0} className="h-24 w-full" />
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-[1fr,280px] gap-6 items-start">
              <ThemeEditorShell
                mode="system"
                theme={systemTheme}
                onChange={handleSystemThemeField}
                livePreview={false}
                disabled={systemThemeSaving}
                company={company}
                onCompanyChange={setCompany}
                onSaveCompany={handleSaveCompany}
                companySaving={saving}
                companyLoading={loading}
                initialSectionId={secao}
              />
              {/* SDP-PO-013 rodada 20: prévia com o chrome INSTITUCIONAL
                  fixo (pintado dentro de SystemThemePreview/PreviewSidebar/
                  PreviewHeader — o `theme` não alimenta mais o chrome);
                  o rascunho `systemTheme` reflete ao vivo as
                  personalizações que continuam disponíveis. */}
              <SystemThemePreview
                theme={systemTheme}
                companyName={PLATFORM_NAME}
                companySubtitle={PLATFORM_SUBTITLE}
                logoUrl={company.logoSidebar}
              />
            </div>
          )}
        </div>
      </div>

      {/* ── Como a Personalização Funciona — informativo ──────────────────
           Reescrito na Refatoração da Personalização (2026-07-24): o modelo
           antigo de 4 níveis cascateando o MESMO campo (Sistema→Perfil→
           Individual→Fallback) foi substituído por 2 domínios INDEPENDENTES
           — nenhum sobrescreve o outro, porque cada um controla campos
           diferentes do tema. */}
      <div className="rounded-ds-card border border-ds-card-border bg-ds-card-bg overflow-hidden">
        <div className="px-5 py-3.5 border-b bg-muted/20">
          <p className="text-sm font-semibold text-foreground">Como a Personalização Funciona</p>
          <p className="text-xs text-muted-foreground mt-0.5">Dois domínios independentes — um não sobrescreve o outro</p>
        </div>
        <div className="p-5">
          <div className="space-y-2">
            {[
              { nivel: '1', label: 'Tema Global (esta tela)',        desc: 'Única fonte de identidade visual: cores, tipografia institucional, sidebar, cabeçalho, bordas, sombras — vale para todos os usuários, sem exceção',     badge: 'Branding' },
              { nivel: '2', label: 'Personalizar (aba do usuário)',  desc: 'Só preferências de conforto pessoal: Modo claro/escuro, Escala da Interface, Formato dos Botões, Animações — não afeta a identidade visual da empresa', badge: 'Conforto' },
            ].map(item => (
              <div key={item.nivel} className="flex items-start gap-3 rounded-lg border p-3 bg-muted/10">
                <div className="h-6 w-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">{item.nivel}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-foreground">{item.label}</span>
                    <Badge tone="neutral">{item.badge}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-4 flex items-start gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-500" />
            Perfis (aba "Perfis") não controla mais tema/branding — só permissões, módulos e comportamentos operacionais.
          </p>
        </div>
      </div>
    </div>
  );
};

// ─── Aba Config Perfis ────────────────────────────────────────────────────────
const PAGE_OPTIONS = [
  { value: '/dashboard',             label: 'Dashboard'             },
  { value: '/escala',                label: 'Escala'                },
  { value: '/leads',                 label: 'Leads'                 },
  { value: '/propostas',             label: 'Propostas'             },
  { value: '/contratos',             label: 'Contratos'             },
  { value: '/pacientes',             label: 'Pacientes'             },
  { value: '/cuidadoras',            label: 'Profissionais'         },
  { value: '/eventos-assistenciais', label: 'Eventos Assistenciais' },
  { value: '/plano-assistencial',    label: 'Plano Assistencial'    },
  { value: '/fluxo-caixa',           label: 'Fluxo de Caixa'       },
  { value: '/recebimentos',          label: 'Recebimentos'          },
  { value: '/pagamentos',            label: 'Pagamentos'            },
  { value: '/pendencias',            label: 'Pendências'            },
  { value: '/alertas',               label: 'Alertas'               },
  { value: '/relatorios',            label: 'Relatórios'            },
];

const AbaConfigPerfis = () => {
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving,  setSaving]  = useState(null);
  const [prefs,   setPrefs]   = useState({});
  const [edited,  setEdited]  = useState({});

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const all = await getAllProfilePreferences();
        setPrefs(all);
        const init = {};
        Object.entries(all).forEach(([role, p]) => {
          init[role] = { defaultPage: p.defaultPage || '/dashboard', sidebarCollapsed: p.sidebar?.collapsed ?? false };
        });
        setEdited(init);
      } catch { toast.error('Erro ao carregar perfis.'); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const handleSave = async (role) => {
    setSaving(role);
    try {
      const current = prefs[role] || {};
      const updated = {
        ...current,
        defaultPage: edited[role]?.defaultPage || '/dashboard',
        sidebar: { ...(current.sidebar || {}), collapsed: edited[role]?.sidebarCollapsed ?? false },
      };
      await setProfilePreferences(role, updated);
      logAudit({ userId: currentUser?.id, userName: currentUser?.name, origin: 'perfil', settingKey: `${role}.defaultPage+sidebar`, roleTarget: role, valorAnterior: prefs[role], valorNovo: updated });
      setPrefs(p => ({ ...p, [role]: updated }));
      toast.success(`Perfil "${ROLES[role]}" atualizado.`);
    } catch { toast.error('Erro ao salvar perfil.'); }
    finally { setSaving(null); }
  };

  const handleReset = async (role) => {
    setSaving(role);
    try {
      // Perfis não controlam mais tema/branding (Refatoração da
      // Personalização, Etapa 9, 2026-07-24) — reset cobre só
      // comportamentos operacionais (página inicial, sidebar, menu, módulos).
      const reset = { defaultPage: '/dashboard', sidebar: { collapsed: false }, menu: { order: null }, modules: {} };
      await setProfilePreferences(role, reset);
      logAudit({ userId: currentUser?.id, userName: currentUser?.name, origin: 'reset', settingKey: `${role}.reset`, roleTarget: role, valorAnterior: prefs[role], valorNovo: reset });
      setPrefs(p => ({ ...p, [role]: reset }));
      setEdited(p => ({ ...p, [role]: { defaultPage: '/dashboard', sidebarCollapsed: false } }));
      toast.success(`Perfil "${ROLES[role]}" restaurado.`);
    } catch { toast.error('Erro ao restaurar perfil.'); }
    finally { setSaving(null); }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-muted/20 px-4 py-3 flex items-start gap-2">
        <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
        <p className="text-xs text-muted-foreground">
          Alterações aqui afetam novos usuários e usuários que <strong>não possuem</strong> preferências individuais definidas.
          Preferências individuais (aba "Personalizar") sempre prevalecem.
        </p>
      </div>

      {/* DS-017: wrapper padronizado nos tokens do DS Card. `bare` mantido —
          o cabeçalho "Configuração por Perfil de Acesso" continua dentro da
          mesma caixa que a tabela (mesma regra já aplicada em
          Despesas/Adiantamentos/Competencias na DS-015B/016). */}
      <div className="rounded-ds-card border border-ds-card-border bg-ds-card-bg overflow-hidden">
        <div className="px-5 py-3.5 border-b bg-muted/20">
          <p className="text-sm font-semibold">Configuração por Perfil de Acesso</p>
          <p className="text-xs text-muted-foreground mt-0.5">Página inicial e comportamento da sidebar para cada perfil</p>
        </div>
        <div className="overflow-x-auto">
          <BaseTable bare>
            <BaseTable.Header className="bg-muted/50 text-xs text-muted-foreground">
              <BaseTable.Row>
                <BaseTable.Head className="text-left px-4 py-3 min-w-[140px]">Perfil</BaseTable.Head>
                <BaseTable.Head className="text-left px-4 py-3 min-w-[200px]">Página inicial</BaseTable.Head>
                <BaseTable.Head className="text-left px-4 py-3">Sidebar</BaseTable.Head>
                <BaseTable.Head className="text-right px-4 py-3 min-w-[150px]">Ações</BaseTable.Head>
              </BaseTable.Row>
            </BaseTable.Header>
            <BaseTable.Body>
              {loading ? (
                <TableLoading rows={8} columns={4} cellClassName="h-4 w-full" />
              ) : Object.entries(ROLES).map(([roleKey, roleLabel]) => {
                    const e = edited[roleKey] || {};
                    const isSaving = saving === roleKey;
                    return (
                      <BaseTable.Row key={roleKey} className="hover:bg-muted/30 transition-colors">
                        <BaseTable.Cell className="px-4 py-3">
                          <Tag category={ROLE_TAGS[roleKey] ?? 1} className="gap-1">
                            <ShieldCheck className="h-3 w-3" />{roleLabel}
                          </Tag>
                        </BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3">
                          <div className="w-48">
                            <Select
                              value={e.defaultPage || '/dashboard'}
                              onChange={v => setEdited(p => ({ ...p, [roleKey]: { ...p[roleKey], defaultPage: v } }))}>

                                {PAGE_OPTIONS.map(opt => (
                                  <Select.Option key={opt.value} value={opt.value} className="text-xs">{opt.label}</Select.Option>
                                ))}
                            </Select>
                          </div>
                        </BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3">
                          <div className="w-32">
                            <Select
                              value={e.sidebarCollapsed ? 'collapsed' : 'expanded'}
                              onChange={v => setEdited(p => ({ ...p, [roleKey]: { ...p[roleKey], sidebarCollapsed: v === 'collapsed' } }))}>
                                <Select.Option value="expanded" className="text-xs">Expandida</Select.Option>
                                <Select.Option value="collapsed" className="text-xs">Recolhida</Select.Option>
                            </Select>
                          </div>
                        </BaseTable.Cell>
                        <BaseTable.Cell className="px-4 py-3">
                          <div className="flex justify-end gap-1">
                            <Button size="compact" variant="outline" onClick={() => handleReset(roleKey)} disabled={!!saving} className="text-xs text-muted-foreground">
                              {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                              Padrão
                            </Button>
                            <Button variant="primary" size="compact" onClick={() => handleSave(roleKey)} disabled={!!saving} className="text-xs">
                              {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                              Salvar
                            </Button>
                          </div>
                        </BaseTable.Cell>
                      </BaseTable.Row>
                    );
                  })}
            </BaseTable.Body>
          </BaseTable>
        </div>
      </div>
    </div>
  );
};

// ─── Aba Config Módulos ───────────────────────────────────────────────────────
// Fase 1.6 (Etapa 3): lista corrigida para bater exatamente com
// PREFERENCE_DEFAULTS.modules (configurationEngine.js) e com o `module`
// realmente passado a useDataTableController() em cada tela — removidos
// 'profissionais'/'financeiro'/'escala' (schema declarado sem leitor real,
// achado da auditoria 2026-07-19) e adicionados os 6 módulos que já
// persistiam via Engine mas não apareciam aqui.
const MODULOS_CONFIG = [
  { key: 'cuidadoras',         label: 'Profissionais',        desc: 'Colunas visíveis, ordenação e paginação da tabela de profissionais'      },
  { key: 'pacientes',          label: 'Pacientes',            desc: 'Colunas visíveis, ordenação e paginação da tabela de pacientes'          },
  { key: 'leads',              label: 'Leads',                desc: 'Visualização e filtros do Kanban de leads'                               },
  { key: 'propostas',          label: 'Propostas',            desc: 'Colunas, ordenação e filtros da tabela de propostas'                     },
  { key: 'contratos',          label: 'Contratos',            desc: 'Colunas, ordenação e filtros da tabela de contratos'                     },
  { key: 'documentos_gerados', label: 'Documentos Gerados',   desc: 'Colunas e filtros dos documentos gerados a partir de modelos'            },
  { key: 'modelos',            label: 'Modelos de Documento', desc: 'Colunas e filtros da tabela de modelos de documento'                     },
  { key: 'plano_assistencial', label: 'Plano Assistencial',   desc: 'Colunas e filtros da tabela de plano assistencial'                       },
  { key: 'despesas',           label: 'Despesas',             desc: 'Colunas e filtros da tabela de despesas'                                 },
  { key: 'adiantamentos',      label: 'Adiantamentos',        desc: 'Colunas e filtros da tabela de adiantamentos'                            },
  { key: 'recebimentos',       label: 'Recebimentos',         desc: 'Colunas e filtros da tabela de recebimentos'                             },
];

const AbaConfigModulos = () => {
  const { preferences, refreshPreferences } = usePreferences();
  const { currentUser } = useAuth();
  const [resetting, setResetting] = useState(null);

  const handleResetModule = async (moduleKey) => {
    if (!currentUser?.id) return;
    setResetting(moduleKey);
    try {
      const nextModules = { ...(preferences.modules || {}) };
      delete nextModules[moduleKey];
      await setUserPreferences(currentUser.id, { ...preferences, modules: nextModules });
      await refreshPreferences();
      toast.success(`Preferências de "${MODULOS_CONFIG.find(m => m.key === moduleKey)?.label}" redefinidas.`);
    } catch { toast.error('Erro ao redefinir módulo.'); }
    finally { setResetting(null); }
  };

  const handleResetAllModules = async () => {
    if (!currentUser?.id) return;
    setResetting('all');
    try {
      await setUserPreferences(currentUser.id, { ...preferences, modules: {} });
      await refreshPreferences();
      toast.success('Preferências de todos os módulos redefinidas.');
    } catch { toast.error('Erro ao redefinir módulos.'); }
    finally { setResetting(null); }
  };

  // DS-021 (Contextual Actions), FASE 1 — Quick Win: "Redefinir todos" é uma
  // Ação Contextual (Tipo B) — mesma checagem de personalização ativa
  // (`hasCustom`) já usada no "Redefinir" por módulo (mapa abaixo), só que
  // agregada: existe QUALQUER módulo com preferência diferente do padrão?
  const algumModuloPersonalizado = MODULOS_CONFIG.some(mod => {
    const saved = preferences.modules?.[mod.key];
    const def   = PREFERENCE_DEFAULTS.modules[mod.key] || {};
    return saved && Object.keys(saved).some(k => JSON.stringify(saved[k]) !== JSON.stringify(def[k]));
  });

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-muted/20 px-4 py-3 flex items-center justify-between gap-4">
        <p className="text-xs text-muted-foreground">
          Preferências de módulo incluem colunas visíveis, ordenação, tamanho de página e filtros favoritos.
          Cada usuário pode personalizar individualmente; aqui você pode redefinir para os padrões do sistema.
        </p>
        <Button
          variant="outline" size="compact"
          onClick={handleResetAllModules}
          disabled={!!resetting || !algumModuloPersonalizado}
          className="shrink-0 text-xs"
        >
          {resetting === 'all' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
          Redefinir todos
        </Button>
      </div>

      <div className="rounded-ds-card border border-ds-card-border bg-ds-card-bg overflow-hidden">
        <div className="px-5 py-3.5 border-b bg-muted/20">
          <p className="text-sm font-semibold">Módulos com Preferências Configuráveis</p>
          <p className="text-xs text-muted-foreground mt-0.5">Redefinir remove as personalizações do usuário logado e restaura os padrões</p>
        </div>
        <div className="divide-y">
          {MODULOS_CONFIG.map(mod => {
            const saved = preferences.modules?.[mod.key];
            const def   = PREFERENCE_DEFAULTS.modules[mod.key] || {};
            const hasCustom = saved && Object.keys(saved).some(k => JSON.stringify(saved[k]) !== JSON.stringify(def[k]));
            const isResetting = resetting === mod.key;
            return (
              <div key={mod.key} className="flex items-center gap-4 px-5 py-3.5 hover:bg-muted/20 transition-colors">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-foreground">{mod.label}</span>
                    {hasCustom && (
                      <Badge tone="positive">
                        Personalizado
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">{mod.desc}</p>
                </div>
                <Button
                  variant="outline" size="compact"
                  onClick={() => handleResetModule(mod.key)}
                  disabled={!!resetting || !hasCustom}
                  className="shrink-0 text-xs text-muted-foreground"
                >
                  {isResetting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
                  Redefinir
                </Button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ─── Aba Auditoria ───────────────────────────────────────────────────────────
// Exibe o log imutável de alterações de configurações do sistema (apenas admin).
// Filtro por origem + paginação simples. Leitura via getAuditLog().
// GO-LIVE-001 (B4-D-003): `color` era paleta Tailwind literal sem `dark:`
// (ilegível em tema escuro). As 5 origens não têm significado de bom/ruim —
// só classificam DE ONDE veio o registro — então mapeiam para a escala
// categórica do Tag (mapaDeCategorias, já importado neste arquivo), a mesma
// mecânica já usada por CuidadorasTable/DespesasPage/PendenciasPage.
const ORIGIN_LABELS = {
  sistema:    { label: 'Sistema' },
  perfil:     { label: 'Perfil' },
  usuario:    { label: 'Usuário' },
  reset:      { label: 'Reset' },
  importacao: { label: 'Importação' },
};
const ORIGIN_CATEGORIAS = mapaDeCategorias(Object.keys(ORIGIN_LABELS));

const AbaAuditoria = () => {
  const [items,      setItems]      = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [page,       setPage]       = useState(1);
  const [origin,     setOrigin]     = useState('');
  const [loading,    setLoading]    = useState(false);

  const load = useCallback(async (p = 1, o = '') => {
    setLoading(true);
    try {
      const res = await getAuditLog({ page: p, perPage: 25, origin: o || undefined });
      setItems(res.items || []);
      setTotalPages(res.totalPages || 1);
      setPage(p);
    } catch { toast.error('Erro ao carregar log de auditoria.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(1, origin); }, [load, origin]);

  const fmtDate = (iso) => {
    try { return new Intl.DateTimeFormat('pt-BR', { day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit' }).format(new Date(iso)); }
    catch { return iso; }
  };

  return (
    <div className="space-y-4">
      {/* ── Filtro ── */}
      <div className="flex items-center gap-3">
        <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
        <div className="w-44">
          <Select value={origin} onChange={v => { setOrigin(v === 'todos' ? '' : v); }} placeholder="Filtrar por tipo">
              <Select.Option value="todos">Todos os tipos</Select.Option>
              {Object.entries(ORIGIN_LABELS).map(([k, v]) => (
                <Select.Option key={k} value={k}>{v.label}</Select.Option>
              ))}
          </Select>
        </div>
        {/* BTN-STD-001 (2026-08-01): padrão definitivo de "Atualizar" passa a
            ser variant="outline" (igual Anexos) — antes era variant="ghost"
            com spinner manual. loading/loadingLabel substituem o Loader2
            manual (mesmo comportamento: bloqueia clique durante a carga).
            RESTAURADO na Fase 3 (11/09/2026): o padrão foi aplicado em
            892793d e revertido em 08fb657 dois dias depois; a guarda
            `btnstd001.atualizarButtonPadrao.consolidation.test.js` acusava
            desde então, dentro de uma suíte que ninguém lia. */}
        <Button
          variant="outline"
          size="compact"
          onClick={() => load(page, origin)}
          loading={loading}
          loadingLabel="Atualizando"
          iconStart={<RefreshCw className="h-3.5 w-3.5" />}
          className="text-xs"
        >
          Atualizar
        </Button>
        <span className="ml-auto text-xs text-muted-foreground">
          Página {page} de {totalPages}
        </span>
      </div>

      {/* ── Tabela ── */}
      {/* DS-017: wrapper padronizado nos tokens do DS Card. `bare` mantido —
          cabeçalho "Log de alterações" e paginação continuam dentro da
          mesma caixa que a tabela. */}
      <div className="rounded-ds-card border border-ds-card-border bg-ds-card-bg overflow-hidden">
        <div className="px-5 py-3.5 border-b bg-muted/20 flex items-center gap-2">
          <History className="h-4 w-4 text-muted-foreground" />
          <p className="text-sm font-semibold">Log de alterações</p>
        </div>

        {loading ? (
          <div className="p-4 space-y-2">
            {Array(5).fill(0).map((_, i) => (
              <div key={i} className="flex gap-3">
                <Skeleton delay={0} className="h-4 w-32" /><Skeleton delay={0} className="h-4 w-24" />
                <Skeleton delay={0} className="h-4 flex-1" /><Skeleton delay={0} className="h-4 w-20" />
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-muted-foreground">
            Nenhum registro encontrado.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <BaseTable bare className="text-xs">
              <BaseTable.Header>
                <BaseTable.Row className="bg-muted/10">
                  <BaseTable.Head className="px-4 py-2.5 text-left font-medium text-muted-foreground whitespace-nowrap">Data / Hora</BaseTable.Head>
                  <BaseTable.Head className="px-4 py-2.5 text-left font-medium text-muted-foreground">Usuário</BaseTable.Head>
                  <BaseTable.Head className="px-4 py-2.5 text-left font-medium text-muted-foreground">Tipo</BaseTable.Head>
                  <BaseTable.Head className="px-4 py-2.5 text-left font-medium text-muted-foreground">Configuração</BaseTable.Head>
                  <BaseTable.Head className="px-4 py-2.5 text-left font-medium text-muted-foreground">Perfil alvo</BaseTable.Head>
                </BaseTable.Row>
              </BaseTable.Header>
              <BaseTable.Body>
                {items.map((item) => {
                  const orig = ORIGIN_LABELS[item.origin] || { label: item.origin };
                  const origCategoria = ORIGIN_CATEGORIAS[item.origin] ?? 1;
                  return (
                    <BaseTable.Row key={item.id} className="hover:bg-muted/30 transition-colors">
                      <BaseTable.Cell className="px-4 py-2.5 whitespace-nowrap text-muted-foreground font-mono">{fmtDate(item.created)}</BaseTable.Cell>
                      <BaseTable.Cell className="px-4 py-2.5">{item.user_name || item.user_id}</BaseTable.Cell>
                      <BaseTable.Cell className="px-4 py-2.5">
                        <Tag category={origCategoria}>{orig.label}</Tag>
                      </BaseTable.Cell>
                      <BaseTable.Cell className="px-4 py-2.5 max-w-xs truncate text-muted-foreground">{item.setting_key}</BaseTable.Cell>
                      <BaseTable.Cell className="px-4 py-2.5 text-muted-foreground">{item.role_target || '—'}</BaseTable.Cell>
                    </BaseTable.Row>
                  );
                })}
              </BaseTable.Body>
            </BaseTable>
          </div>
        )}

        {/* ── Paginação ── */}
        {totalPages > 1 && (
          <div className="px-5 py-3 border-t flex justify-between items-center">
            <Button variant="outline" size="compact" onClick={() => load(page - 1, origin)} disabled={page <= 1 || loading} className="text-xs">
              ← Anterior
            </Button>
            <Button variant="outline" size="compact" onClick={() => load(page + 1, origin)} disabled={page >= totalPages || loading} className="text-xs">
              Próxima →
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── ConfiguracoesPage ────────────────────────────────────────────────────────
const ABAS_ADMIN = [
  { id: 'usuarios',       label: 'Usuários',             icon: UserCog           },
  { id: 'config_sistema', label: 'Sistema',              icon: Building2         },
  { id: 'config_perfis',  label: 'Perfis',               icon: Users2            },
  { id: 'config_modulos', label: 'Módulos',              icon: Layers            },
  { id: 'auditoria',      label: 'Auditoria',            icon: History           },
  { id: 'backup',         label: 'Backup / Restauração', icon: DatabaseBackup    },
  { id: 'motor_escalas',  label: 'Motor de Escalas',     icon: SlidersHorizontal },
  { id: 'personalizar',   label: 'Personalizar',         icon: Settings          },
];
const ABAS_USER = [
  { id: 'personalizar',   label: 'Personalizar', icon: Settings },
];

const ConfiguracoesPage = () => {
  const { role } = useAuth();
  const isAdmin = role === 'admin';
  const abasDisponiveis = isAdmin ? ABAS_ADMIN : ABAS_USER;
  const abaPadrao = isAdmin ? 'usuarios' : 'personalizar';
  // CONSOLIDAÇÃO-002 (2026-08-03) — CAUSA RAIZ CORRIGIDA: esta página nunca
  // leu `?aba=` da URL (confirmado por grep antes desta sprint: zero
  // ocorrências de `useSearchParams`/`searchParams` no arquivo real).
  // Diversas entregas anteriores (Busca Global Fase 2, HOTFIX de
  // 03/08/2026) documentaram/"testaram" essa leitura, mas sempre validando
  // uma RÉPLICA isolada do trecho dentro de um arquivo de teste — nunca
  // este componente de verdade, que continuava só com `useState` local.
  // Isso virou bug real (não só teórico) assim que `/configuracoes?aba=...`
  // se tornou o ÚNICO ponto de entrada de Usuários/Backup nesta mesma
  // sprint: sem esta correção, todo resultado de Busca Global — ou o
  // próprio redirect de /usuarios e /backup em App.jsx — cairia sempre na
  // aba default, nunca na aba pedida. Ver
  // `__tests__/ConfiguracoesPage.abaFromUrl.consolidacao.test.jsx`.
  const [searchParams, setSearchParams] = useSearchParams();
  const abaDaUrl = searchParams.get('aba');
  // BUSCA GLOBAL — FASE FINAL (2026-08-03): 3º nível de navegação, usado só
  // pelas abas que têm sub-navegação interna própria (config_sistema →
  // ThemeEditorShell; motor_escalas → AbaMotorEscalas). Lido direto da URL a
  // cada render (sem state próprio) — é repassado como prop `initial*` para
  // os componentes filhos, que controlam seu próprio state depois disso.
  const secaoDaUrl = searchParams.get('secao');
  const [aba, setAbaState] = useState(
    abasDisponiveis.some((a) => a.id === abaDaUrl) ? abaDaUrl : abaPadrao,
  );

  useEffect(() => {
    const valido = abasDisponiveis.some((a) => a.id === abaDaUrl);
    const alvo = valido ? abaDaUrl : abaPadrao;
    setAbaState((atual) => (atual === alvo ? atual : alvo));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abaDaUrl]);

  // Clique manual na aba: troca o estado local (instantâneo, como sempre
  // foi) e também sincroniza a URL — melhoria complementar aditiva (não
  // pedida explicitamente, mas consequência direta de "Central de
  // Configurações é o único ponto oficial": a aba ativa passa a ficar
  // sempre linkável/compartilhável/atualizável, não só quando se chega por
  // um resultado de busca). `replace: true` para não empilhar uma entrada
  // de histórico por clique de aba.
  const setAba = (id) => {
    setAbaState(id);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('aba', id);
      return next;
    }, { replace: true });
  };

  return (
    <>
      <Helmet><title>Configurações</title></Helmet>
      {/* DS-022 FASE 2 (2026-08-03): wrapper próprio (`p-6`) migrado para
          PageLayout — mesmo padrão oficial já usado nas demais páginas.
          `usePageHeader()` direto substituído pela chamada equivalente já
          embutida em PageLayout. Maior arquivo do sistema (múltiplas abas) —
          só a "chrome" do componente principal foi tocada; nenhuma das 8
          abas (AbaUsuarios/AbaConfigSistema/.../AbaPersonalizar) foi alterada. */}
      <PageLayout
        title="Configurações"
        icon={Settings}
        subtitle="Gerencie usuários, acessos, backup e personalização do sistema."
      >
      <div className="space-y-6">

        <div className="flex rounded-lg border overflow-hidden w-fit flex-wrap">
          {(isAdmin ? ABAS_ADMIN : ABAS_USER).map(a => {
            const Icon = a.icon;
            return (
              <button key={a.id} onClick={() => setAba(a.id)}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors ${aba === a.id ? 'bg-primary text-primary-foreground' : 'bg-card text-muted-foreground hover:bg-muted'}`}>
                <Icon className="h-4 w-4" /> {a.label}
              </button>
            );
          })}
        </div>

        {aba === 'usuarios'       && <AbaUsuarios />}
        {aba === 'config_sistema' && <AbaConfigSistema secao={secaoDaUrl} />}
        {aba === 'config_perfis'  && <AbaConfigPerfis />}
        {aba === 'config_modulos' && <AbaConfigModulos />}
        {aba === 'auditoria'      && <AbaAuditoria />}
        {aba === 'backup'         && <AbaBackup />}
        {aba === 'motor_escalas'  && <AbaMotorEscalas initialAba={secaoDaUrl} />}
        {aba === 'personalizar'   && <AbaPersonalizar />}
      </div>
      </PageLayout>
    </>
  );
};

export default ConfiguracoesPage;

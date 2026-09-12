
import React, { useState, useCallback } from 'react';
import BaseModal from '@/components/BaseModal';
import { BaseTable } from '@/components/ui/BaseTable';
import { Button, Select, Badge, ExportButton } from '@/design-system';
import { Loader2, Upload, FileSpreadsheet, CheckCircle2, AlertCircle, X } from 'lucide-react';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import pb from '@/lib/pocketbaseClient'; // EXEMPT A0.3: importação itera coleções dinamicamente (pb.collection(collection))

// ─── Mapeamento de colunas do Excel → campos do banco ────────────────────────

const CUIDADORA_MAP = {
  'nome':               'nome',
  'name':               'nome',
  'cpf':                'cpf',
  'data de nascimento': 'data_nascimento',
  'nascimento':         'data_nascimento',
  'data nascimento':    'data_nascimento',
  'sexo':               'sexo',
  'gênero':             'sexo',
  'genero':             'sexo',
  'telefone':           'telefone',
  'celular':            'telefone',
  'fone':               'telefone',
  'e-mail':             'email',
  'email':              'email',
  'endereço':           'endereco',
  'endereco':           'endereco',
  'endereço completo':  'endereco',
  'escala':             'tipo_contrato',
  'tipo de contrato':   'tipo_contrato',
  'contrato':           'tipo_contrato',
  'valor diário':       'valor_diario',
  'valor diario':       'valor_diario',
  'valor/dia':          'valor_diario',
  'encargos %':         'percentual_encargos',
  'encargos':           'percentual_encargos',
  'observações':        'observacoes',
  'observacoes':        'observacoes',
  'obs':                'observacoes',
  'status':             'status',
};

const PACIENTE_MAP = {
  'nome':               'nome',
  'name':               'nome',
  'cpf':                'cpf',
  'data de nascimento': 'observacoes_extra',
  'nascimento':         'observacoes_extra',
  'telefone':           'telefone',
  'celular':            'telefone',
  'fone':               'telefone',
  'e-mail':             'email',
  'email':              'email',
  'endereço':           'endereco',
  'endereco':           'endereco',
  'endereço completo':  'endereco',
  'responsável':        'responsavel_financeiro',
  'responsavel':        'responsavel_financeiro',
  'responsável financeiro': 'responsavel_financeiro',
  'valor diário':       'valor_diario',
  'valor diario':       'valor_diario',
  'valor/dia':          'valor_diario',
  'valor mensal':       'valor_contrato_mensal',
  'valor contrato':     'valor_contrato_mensal',
  'imposto %':          'percentual_imposto',
  'imposto':            'percentual_imposto',
  'observações':        'observacoes',
  'observacoes':        'observacoes',
  'obs':                'observacoes',
  'status':             'status',
  'dia faturamento':    'dia_faturamento',
  'dia vencimento':     'dia_vencimento',
};

// ─── Templates de download ───────────────────────────────────────────────────

const downloadTemplate = (tipo) => {
  const headers = tipo === 'cuidadoras'
    ? ['Nome', 'CPF', 'Data de Nascimento', 'Telefone', 'E-mail', 'Endereço', 'Escala', 'Tipo de Contrato', 'Valor Diário', 'Encargos %', 'Observações']
    : ['Nome', 'CPF', 'Telefone', 'E-mail', 'Endereço', 'Responsável Financeiro', 'Valor Diário', 'Valor Mensal', 'Imposto %', 'Dia Faturamento', 'Dia Vencimento', 'Observações'];

  const ws = XLSX.utils.aoa_to_sheet([headers]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, tipo === 'cuidadoras' ? 'Profissionais' : 'Clientes');
  XLSX.writeFile(wb, `template_${tipo}.xlsx`);
};

// ─── Parsers ──────────────────────────────────────────────────────────────────

const parseRow = (row, headerMap, map) => {
  const record = {};
  const extras = [];

  Object.entries(headerMap).forEach(([colIdx, colName]) => {
    const key = colName.toString().toLowerCase().trim();
    const campo = map[key];
    const val = row[colIdx];

    if (val === null || val === undefined || val === '') return;
    const str = val.toString().trim();
    if (!str) return;

    if (campo === 'observacoes_extra') {
      extras.push(`${colName}: ${str}`);
    } else if (campo === 'valor_diario' || campo === 'valor_contrato_mensal' || campo === 'percentual_encargos' || campo === 'percentual_imposto' || campo === 'dia_faturamento' || campo === 'dia_vencimento') {
      const num = parseFloat(str.replace(/[R$\s.]/g, '').replace(',', '.'));
      if (!isNaN(num)) record[campo] = num;
    } else if (campo === 'data_nascimento') {
      // Converte dd/mm/yyyy ou dd/mm/yy para yyyy-mm-dd
      const parts = str.split('/');
      if (parts.length === 3) {
        let [d, m, y] = parts;
        if (y.length === 2) y = `19${y}`;
        const iso = `${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`;
        if (!isNaN(new Date(iso).getTime())) record[campo] = iso;
      }
    } else if (campo === 'email') {
      // Emails com caracteres especiais (acentos) são inválidos — move para observações
      const emailClean = str.trim().toLowerCase();
      if (/^[\w._%+\-]+@[\w.\-]+\.[a-z]{2,}$/i.test(emailClean)) {
        record[campo] = emailClean;
      } else {
        extras.push(`E-mail original: ${str}`);
      }
    } else if (campo) {
      record[campo] = str;
    }
  });

  if (extras.length > 0) {
    record.observacoes = [record.observacoes, ...extras].filter(Boolean).join('\n');
  }

  // Defaults obrigatórios
  if (!record.status) record.status = 'ativo';
  // tipo_contrato e valor_diario podem ser required no banco — enviar vazio string não funciona
  // só incluir no payload se tiver valor real
  if (!record.tipo_contrato) delete record.tipo_contrato;
  if (!record.valor_diario) delete record.valor_diario;

  return record;
};

// ─── Componente principal ─────────────────────────────────────────────────────

const ImportacaoModal = ({ isOpen, onClose, onSuccess }) => {
  const [tipo, setTipo] = useState('cuidadoras');
  const [preview, setPreview] = useState([]);
  const [headers, setHeaders] = useState([]);
  const [rawRows, setRawRows] = useState([]);
  const [headerMap, setHeaderMap] = useState({});
  const [importing, setImporting] = useState(false);
  const [resultado, setResultado] = useState(null);
  const [fileName, setFileName] = useState('');

  const reset = () => {
    setPreview([]);
    setHeaders([]);
    setRawRows([]);
    setHeaderMap({});
    setResultado(null);
    setFileName('');
  };

  const handleTipoChange = (val) => {
    setTipo(val);
    reset();
  };

  const handleFile = useCallback((e) => {
    const file = e.target.files[0];
    if (!file) return;
    setFileName(file.name);
    setResultado(null);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const wb = XLSX.read(evt.target.result, { type: 'binary', cellDates: false });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

        if (data.length < 2) {
          toast.error('Arquivo vazio ou sem dados além do cabeçalho.');
          return;
        }

        const headerRow = data[0].map(h => h.toString().trim());
        const map = tipo === 'cuidadoras' ? CUIDADORA_MAP : PACIENTE_MAP;

        // Mapear índice de coluna → nome do campo
        const hMap = {};
        headerRow.forEach((h, i) => {
          hMap[i] = h; // guarda o nome original do header para exibição
        });

        setHeaders(headerRow);
        setHeaderMap(hMap);
        setRawRows(data.slice(1).filter(r => r.some(c => c !== '')));
        setPreview(data.slice(1, 6).filter(r => r.some(c => c !== '')));
      } catch (err) {
        toast.error('Erro ao ler o arquivo. Verifique se é um .xlsx ou .csv válido.');
      }
    };
    reader.readAsBinaryString(file);
  }, [tipo]);

  const handleImport = async () => {
    if (rawRows.length === 0) { toast.error('Nenhum dado para importar.'); return; }

    setImporting(true);
    setResultado(null);

    const map = tipo === 'cuidadoras' ? CUIDADORA_MAP : PACIENTE_MAP;
    const collection = tipo === 'cuidadoras' ? 'cuidadoras' : 'pacientes';

    let importados = 0;
    let ignorados = 0;
    const erros = [];

    for (const row of rawRows) {
      const record = parseRow(row, headerMap, map);

      if (!record.nome || !record.nome.trim()) {
        ignorados++;
        continue; // Nome é o único campo mínimo necessário
      }

      try {
        await pb.collection(collection).create(record, { $autoCancel: false });
        importados++;
      } catch (err) {
        let detalhe = err.message || 'Erro desconhecido';
        if (err?.data && typeof err.data === 'object') {
          const campos = Object.entries(err.data)
            .filter(([, v]) => v?.message)
            .map(([k, v]) => `${k}: ${v.message}`)
            .join(', ');
          if (campos) detalhe = campos;
        }
        console.error('Import error for', record.nome, ':', JSON.stringify(err?.data));
        erros.push(`${record.nome || '?'}: ${detalhe}`);
      }
    }

    setResultado({ importados, ignorados, erros });
    setImporting(false);

    if (importados > 0) {
      toast.success(`${importados} registro(s) importado(s)!`);
      onSuccess?.();
    }
    if (erros.length > 0) {
      toast.error(`${erros.length} erro(s) durante a importação.`);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={() => { reset(); onClose(); }}
      title={(
        <span className="flex items-center gap-2">
          <FileSpreadsheet className="h-5 w-5" />
          Importação em Massa
        </span>
      )}
      description={'Importe profissionais ou clientes a partir de um arquivo Excel (.xlsx) ou CSV. Somente o campo "Nome" é obrigatório.'}
      size="lg"
      footer={(
        <>
          <Button variant="outline" onClick={() => { reset(); onClose(); }} disabled={importing}>Fechar</Button>
          <Button variant="primary" onClick={handleImport} disabled={importing || rawRows.length === 0}>
            {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {importing ? `Importando...` : `Importar ${rawRows.length > 0 ? rawRows.length + ' registro(s)' : ''}`}
          </Button>
        </>
      )}
    >
        <div className="space-y-5">
          {/* Tipo + Template */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="space-y-2 flex-1">
              <label className="text-sm font-medium">O que deseja importar?</label>
              <Select value={tipo} onChange={handleTipoChange}>
                  <Select.Option value="cuidadoras">Profissionais</Select.Option>
                  <Select.Option value="pacientes">Clientes / Pacientes</Select.Option>
              </Select>
            </div>
            <div className="space-y-2 flex-1">
              <label className="text-sm font-medium text-transparent select-none">Template</label>
              {/* PADRONIZAÇÃO GLOBAL DOS BOTÕES DE EXPORTAÇÃO (2026-08-01):
                  `downloadTemplate` sempre gerou .xlsx (XLSX.writeFile) —
                  ícone genérico `Download` trocado por
                  `<ExportButton type="excel">`; `fullWidth` no lugar de
                  `className="w-full"` (mecanismo oficial do Button, mesmo
                  efeito). */}
              <ExportButton type="excel" label="Baixar Modelo Excel" fullWidth onClick={() => downloadTemplate(tipo)} />
            </div>
          </div>

          {/* Upload */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Arquivo (.xlsx ou .csv)</label>
            <label className={`flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed cursor-pointer p-6 transition-colors
              ${fileName ? 'border-primary/40 bg-primary/5' : 'border-border hover:border-primary/40 hover:bg-muted/30'}`}>
              <Upload className={`h-8 w-8 ${fileName ? 'text-primary' : 'text-muted-foreground'}`} />
              {fileName
                ? <p className="text-sm font-medium text-foreground">{fileName}</p>
                : <p className="text-sm text-muted-foreground">Clique para selecionar ou arraste o arquivo aqui</p>
              }
              <input type="file" accept=".xlsx,.xls,.csv" onChange={handleFile} className="hidden" />
            </label>
          </div>

          {/* Preview */}
          {preview.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Pré-visualização ({rawRows.length} linha{rawRows.length !== 1 ? 's' : ''} encontrada{rawRows.length !== 1 ? 's' : ''})</label>
                <button onClick={reset} className="text-xs text-muted-foreground hover:text-foreground underline flex items-center gap-1">
                  <X className="h-3 w-3" /> Limpar
                </button>
              </div>
              {/* Wave 4 (DS-019) — BaseTable substitui a <table> nativa;
                  wrapper manual removido (a tabela é o único conteúdo da
                  caixa). Preview de 5 linhas por design — não alterado. */}
              <BaseTable className="w-full text-xs">
                <BaseTable.Header className="bg-muted/50">
                  <BaseTable.Row className="hover:bg-muted/50">
                    {headers.map((h, i) => (
                      <BaseTable.Head key={i} className="px-2 py-2 text-left font-medium text-muted-foreground whitespace-nowrap">{h}</BaseTable.Head>
                    ))}
                  </BaseTable.Row>
                </BaseTable.Header>
                <BaseTable.Body>
                  {preview.map((row, i) => (
                    <BaseTable.Row key={i} className="border-t hover:bg-muted/20">
                      {headers.map((_, j) => (
                        <BaseTable.Cell key={j} className="px-2 py-1.5 whitespace-nowrap max-w-[140px] truncate text-foreground">{row[j] || '-'}</BaseTable.Cell>
                      ))}
                    </BaseTable.Row>
                  ))}
                </BaseTable.Body>
              </BaseTable>
              {rawRows.length > 5 && (
                <p className="text-xs text-muted-foreground text-center">+{rawRows.length - 5} linha{rawRows.length - 5 !== 1 ? 's' : ''} não exibida{rawRows.length - 5 !== 1 ? 's' : ''} na pré-visualização</p>
              )}
            </div>
          )}

          {/* Resultado */}
          {resultado && (
            <div className="rounded-lg border p-4 space-y-2">
              <p className="text-sm font-medium text-foreground">Resultado da Importação</p>
              <div className="flex flex-wrap gap-2">
                <Badge tone="positive" icon={<CheckCircle2 />}>
                  {`${resultado.importados} importado${resultado.importados !== 1 ? 's' : ''}`}
                </Badge>
                {resultado.ignorados > 0 && (
                  <Badge tone="neutral">
                    {`${resultado.ignorados} ignorado${resultado.ignorados !== 1 ? 's' : ''} (sem nome)`}
                  </Badge>
                )}
                {resultado.erros.length > 0 && (
                  <Badge tone="critical" icon={<AlertCircle />}>
                    {`${resultado.erros.length} erro${resultado.erros.length !== 1 ? 's' : ''}`}
                  </Badge>
                )}
              </div>
              {resultado.erros.length > 0 && (
                <div className="mt-2 rounded bg-muted/50 p-2 text-xs text-muted-foreground max-h-24 overflow-y-auto">
                  {resultado.erros.map((e, i) => <p key={i}>{e}</p>)}
                </div>
              )}
            </div>
          )}

          {/* Info de mapeamento */}
          <div className="rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground space-y-1">
            <p className="font-medium text-foreground">Como funciona o mapeamento automático:</p>
            <p>Os cabeçalhos da sua planilha são reconhecidos automaticamente (não diferencia maiúsculas/minúsculas). Se um cabeçalho não for reconhecido, a coluna é ignorada. Somente o campo "Nome" é obrigatório para cada registro ser importado.</p>
            <p className="mt-1">Campos reconhecidos: Nome, CPF, Telefone, E-mail, Endereço, Tipo de Contrato, Valor Diário, Observações{tipo === 'cuidadoras' ? ', Encargos %, Escala' : ', Responsável Financeiro, Valor Mensal, Imposto %, Dia Faturamento, Dia Vencimento'}.</p>
          </div>
        </div>
    </BaseModal>
  );
};

export default ImportacaoModal;


import React, { useState, useEffect, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
// Wave 3 — a tela passa a ser inteiramente do Design System.
//
// Os `<label>` soltos daqui NÃO tinham `htmlFor`: eram texto ao lado do
// controle, invisíveis para leitor de tela. O `Field` faz o vínculo por
// construção, então a correção vem junto com a migração.
import { Button, Card, Field, Select } from '@/design-system';
import { FileText } from 'lucide-react';
import { toast } from 'sonner';

import * as pacientesSvc from '@/services/pacientesService'; // A0.3: DAL
import * as cuidadorasSvc from '@/services/cuidadorasService'; // A0.3: DAL
import { useRelatorios } from '@/hooks/useRelatorios';
import RelatorioPreview from '@/components/RelatorioPreview';
import PageLayout from '@/components/PageLayout';

const generateMonths = () => {
  const months = [];
  const now = new Date();
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const val = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    months.push({ value: val, label: label.charAt(0).toUpperCase() + label.slice(1) });
  }
  return months;
};

const RelatoriosPage = () => {
  const { fetchResumoMensal, fetchRelatorioPaciente, fetchRelatorioCuidadora, loading } = useRelatorios();
  
  const monthOptions = useMemo(() => generateMonths(), []);
  
  // Filter States
  const [tipoRelatorio, setTipoRelatorio] = useState('resumo_mensal');
  const [monthFilter, setMonthFilter] = useState(monthOptions[0].value);
  const [pacienteId, setPacienteId] = useState('');
  const [cuidadoraId, setCuidadoraId] = useState('');
  
  // Options Data
  const [pacientes, setPacientes] = useState([]);
  const [cuidadoras, setCuidadoras] = useState([]);

  // Report State
  const [reportData, setReportData] = useState(null);

  useEffect(() => {
    const loadOptions = async () => {
      try {
        // A0.3: via services
        const [pRes, cRes] = await Promise.all([
          pacientesSvc.listarAtivos({ sort: 'nome' }),
          cuidadorasSvc.listarAtivas({ sort: 'nome' }),
        ]);
        setPacientes(pRes);
        setCuidadoras(cRes);
      } catch (error) {
        console.error('Error loading options:', error);
      }
    };
    loadOptions();
  }, []);

  const handleGenerateReport = async () => {
    try {
      const monthLabel = monthOptions.find(m => m.value === monthFilter)?.label || monthFilter;
      let data = null;

      if (tipoRelatorio === 'resumo_mensal') {
        data = await fetchResumoMensal(monthFilter);
      } else if (tipoRelatorio === 'por_paciente') {
        if (!pacienteId) {
          toast.error('Selecione um paciente para gerar o relatório.');
          return;
        }
        data = await fetchRelatorioPaciente(pacienteId, monthFilter);
      } else if (tipoRelatorio === 'por_cuidadora') {
        if (!cuidadoraId) {
          toast.error('Selecione um profissional para gerar o relatório.');
          return;
        }
        data = await fetchRelatorioCuidadora(cuidadoraId, monthFilter);
      }

      if (data) {
        data.monthLabel = monthLabel;
        setReportData(data);
        toast.success('Relatório gerado com sucesso!');
      }
    } catch (error) {
      toast.error('Erro ao gerar relatório. Tente novamente.');
    }
  };

  return (
    <>
      <Helmet>
        <title>Relatórios</title>
      </Helmet>

      <PageLayout
        title="Emissão de Relatórios"
        icon={FileText}
        subtitle="Gere relatórios detalhados para impressão ou exportação."
      >
        {!reportData ? (
          <>
            {/* `shadow-sm` e `border-border/50` saem: a superfície do DS se
                delimita por borda, sem sombra (Fundação 2.7). O inset vem do
                `Card.Body`, não de um `p-6` escrito à mão. */}
            <Card className="max-w-4xl mx-auto">
              <Card.Body className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Field label="Tipo de Relatório">
                    <Select value={tipoRelatorio} onChange={setTipoRelatorio} placeholder="Selecione...">
                      <Select.Option value="resumo_mensal">Resumo Mensal (Executivo)</Select.Option>
                      <Select.Option value="por_paciente">Operacional por Paciente</Select.Option>
                      <Select.Option value="por_cuidadora">Extrato por Profissional</Select.Option>
                    </Select>
                  </Field>

                  <Field label="Mês de Referência">
                    <Select value={monthFilter} onChange={setMonthFilter} placeholder="Selecione o mês">
                      {monthOptions.map(m => (
                        <Select.Option key={m.value} value={m.value}>{m.label}</Select.Option>
                      ))}
                    </Select>
                  </Field>
                </div>

                {tipoRelatorio === 'por_paciente' && (
                  <div className="animate-in fade-in zoom-in duration-200">
                    <Field label="Selecionar Paciente">
                      <Select
                        value={pacienteId}
                        onChange={setPacienteId}
                        placeholder="Escolha um paciente..."
                        emptyState="Nenhum paciente cadastrado"
                      >
                        {pacientes.map(p => (
                          <Select.Option key={p.id} value={p.id}>{p.nome}</Select.Option>
                        ))}
                      </Select>
                    </Field>
                  </div>
                )}

                {tipoRelatorio === 'por_cuidadora' && (
                  <div className="animate-in fade-in zoom-in duration-200">
                    <Field label="Selecionar Profissional">
                      <Select
                        value={cuidadoraId}
                        onChange={setCuidadoraId}
                        placeholder="Escolha um profissional..."
                        emptyState="Nenhum profissional cadastrado"
                      >
                        {cuidadoras.map(c => (
                          <Select.Option key={c.id} value={c.id}>{c.nome}</Select.Option>
                        ))}
                      </Select>
                    </Field>
                  </div>
                )}

                <div className="pt-4 border-t flex justify-end">
                  <Button
                    variant="primary"
                    onClick={handleGenerateReport}
                    loading={loading}
                    loadingLabel="Gerando documento"
                    iconStart={<FileText className="h-4 w-4" />}
                  >
                    Gerar Documento
                  </Button>
                </div>
              </Card.Body>
            </Card>
          </>
        ) : (
          <RelatorioPreview reportData={reportData} onBack={() => setReportData(null)} />
        )}
      </PageLayout>
    </>
  );
};

export default RelatoriosPage;


import { useState, useCallback } from 'react';
// A0.3: DAL — acesso via service
import { escalasPadrao as escalaSvc } from '@/services/escalasService';

export const useEscalaPadrao = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const getByPaciente = useCallback(async (pacienteId) => {
    try {
      // A0.3: via service
      const result = await escalaSvc.buscarPorPaciente(pacienteId);
      return result;
    } catch (err) {
      // 404 = ainda não configurado para este paciente
      return null;
    }
  }, []);

  const save = async (pacienteId, payload, existingId = null) => {
    setLoading(true);
    setError(null);
    try {
      const data = { ...payload, paciente_id: pacienteId };
      // A0.3: via service
      if (existingId) {
        return escalaSvc.atualizar(existingId, data);
      }
      return escalaSvc.criar(data);
    } catch (err) {
      console.error('Error saving escala padrao:', err);
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return { loading, error, getByPaciente, save };
};

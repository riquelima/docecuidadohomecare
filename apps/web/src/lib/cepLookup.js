
/**
 * Busca endereço a partir do CEP usando a API gratuita ViaCEP.
 * Retorna null se o CEP for inválido ou não encontrado.
 * Possui timeout de 8s para nunca deixar a busca pendente indefinidamente.
 */
export const buscarCEP = async (cep) => {
  const digits = (cep || '').replace(/\D/g, '');
  if (digits.length !== 8) return null;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (!response.ok) return null;
    const data = await response.json();
    if (data.erro) return null;

    return {
      endereco: data.logradouro || '',
      bairro: data.bairro || '',
      cidade: data.localidade || '',
      uf: data.uf || '',
    };
  } catch (err) {
    clearTimeout(timeoutId);
    console.error('Erro ao buscar CEP:', err);
    return null;
  }
};

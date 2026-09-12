/**
 * rotaInicial.js — para onde vai um usuário autenticado que não pediu página
 * nenhuma (abriu o sistema na raiz, ou caiu no login já tendo sessão).
 *
 * Existe para que essa decisão tenha UM lugar, em vez de ficar repetida como
 * string solta em cada tela. Hoje o Salutis não tem preferência de página
 * inicial por usuário/perfil — quando tiver, é aqui que a regra entra, e
 * nenhuma tela precisa mudar.
 *
 * A ordem de precedência já em vigor é:
 *   1. o endereço que o usuário tentou abrir (ProtectedRoute guarda em
 *      `location.state.from`);
 *   2. este padrão.
 *
 * Ou seja: isto é o ÚLTIMO recurso, não um destino obrigatório.
 */
export const ROTA_INICIAL = '/dashboard';

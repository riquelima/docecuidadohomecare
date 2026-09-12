/// <reference path="../pb_data/types.d.ts" />
// SDP-PO-014 — endereço institucional para o rodapé dos documentos premium.
//
// PROBLEMA: `organization_settings.address` está NULO no ambiente principal.
// O rodapé documental exibe bairro e cidade/UF (decisão do PO de 15/08), e
// sem o registro não havia o que exibir — a linha simplesmente sumia do
// documento, sem erro e sem aviso.
//
// POR QUE UMA MIGRATION E NÃO UM AJUSTE NA TELA: o dado é de configuração da
// organização, não de operação, e precisa existir em todo ambiente que gere
// documento — inclusive num ambiente novo, antes de alguém abrir a tela de
// Configurações. A tela continua sendo o lugar de EDITAR; a migration
// garante o ponto de partida.
//
// IDEMPOTÊNCIA POR VALOR: só escreve quando o campo está vazio. Um endereço
// já cadastrado — inclusive um diferente deste — é preservado, porque quem
// manda no dado é o cadastro, não esta migration.
//
// A forma é a mesma da migration 084: campos separados, nunca uma string
// pronta. É dela que o documento deriva tanto o endereço completo quanto o
// resumido, sem recortar texto formatado.
const ENDERECO = {
  logradouro: 'R. Abrão Caixe, 430',
  complemento: 'Apto 138',
  bairro: 'Jardim Irajá',
  cidade: 'Ribeirão Preto',
  uf: 'SP',
  cep: '14020-630',
};

migrate((app) => {
  let registro = null;
  try {
    registro = app.findFirstRecordByFilter('organization_settings', 'slug = {:s}', { s: 'main' });
  } catch (e) {
    console.log('[205] organization_settings/main ausente — nada a fazer.');
    return;
  }

  // Leitura por SQL cru: `record.get` de campo JSON devolve um proxy do Go
  // cujo acesso falha silenciosamente no JSVM (mesma disciplina das 185/202).
  //
  // COALESCE NÃO É ENFEITE: o DynamicModel do JSVM tipa a coluna pelo valor
  // inicial que recebe, e o driver recusa converter NULL para string —
  // "converting NULL to string is unsupported", que foi como esta migration
  // abortou na primeira execução. E NULL é exatamente o estado que ela
  // existe para corrigir: o caminho feliz da migration é o caminho que
  // quebrava. Resolvido no SQL, onde o NULL vira string vazia antes de
  // chegar ao JSVM.
  const linha = new DynamicModel({ address: '' });
  app.db().newQuery("SELECT COALESCE(address, '') AS address FROM organization_settings WHERE id = {:id}")
    .bind({ id: registro.id }).one(linha);

  const atual = String(linha.address || '').trim();
  if (atual && atual !== 'null' && atual !== '{}') {
    console.log('[205] endereço já cadastrado — preservado.');
    return;
  }

  registro.set('address', ENDERECO);
  app.save(registro);
  app.db().newQuery('UPDATE organization_settings SET address = {:a} WHERE id = {:id}')
    .bind({ a: JSON.stringify(ENDERECO), id: registro.id }).execute();

  console.log('[205] endereço institucional gravado: ' + ENDERECO.bairro + ' - ' + ENDERECO.cidade + '/' + ENDERECO.uf);
}, (app) => {
  // down(): devolve o campo ao estado anterior (vazio). Não apaga um
  // endereço que já existia antes desta migration, porque neste caso ela
  // não escreveu nada.
  try {
    const registro = app.findFirstRecordByFilter('organization_settings', 'slug = {:s}', { s: 'main' });
    const linha = new DynamicModel({ address: '' });
    app.db().newQuery("SELECT COALESCE(address, '') AS address FROM organization_settings WHERE id = {:id}")
      .bind({ id: registro.id }).one(linha);
    if (String(linha.address || '').indexOf('Jardim Irajá') === -1) return;
    app.db().newQuery('UPDATE organization_settings SET address = NULL WHERE id = {:id}')
      .bind({ id: registro.id }).execute();
    console.log('[205][down] endereço institucional removido.');
  } catch (e) {
    console.log('[205][down] nada a desfazer: ' + e);
  }
});

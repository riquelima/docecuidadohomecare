/**
 * iconeDaJanela.js — troca o ícone da barra de título QUANDO o Salutis roda
 * em janela de aplicação (Launcher), e só nesse caso.
 *
 * ─── Por que existe ──────────────────────────────────────────────────────────
 * O Chromium em modo `--app` desenha, à esquerda do título, o favicon da
 * página. Não há flag nem API para escondê-lo mantendo o favicon: o ícone da
 * barra É o favicon. Trocar o favicon é, portanto, a única forma de mudar o
 * que aparece ali — e muda só o desenho: a área clicável e o menu nativo da
 * janela que ela abre continuam sendo os do Chromium.
 *
 * ─── Por que não afeta o navegador comum ─────────────────────────────────────
 * `display-mode: standalone` só é verdadeiro na janela de aplicação; numa aba
 * normal vale `display-mode: browser`. Aberto no navegador, este módulo não
 * faz nada e o favicon oficial continua valendo — inclusive na aba e nos
 * favoritos.
 *
 * ─── O que muda e o que NÃO muda (medido) ────────────────────────────────────
 *   barra de título ...... três barras finas no lugar do logo
 *   barra de tarefas ..... intacta — vem do AppUserModelID/atalho, não daqui
 *   ícone da janela ...... passa a ser o mesmo desenho (Alt+Tab incluído).
 *                          Não há como separar os dois no Chromium: são o
 *                          mesmo ícone.
 *   logo do tray ......... intacto
 *   logo dentro do app ... intacto
 *
 * ─── Como reverter ───────────────────────────────────────────────────────────
 * Apague a chamada de `aplicarIconeDaJanela()` em `main.jsx` (ou este arquivo
 * inteiro). Nada mais depende dele: os `<link rel="icon">` originais continuam
 * declarados em `index.html`.
 */

// Icone da barra: tres barras finas, no lugar do logo.
//
// A vaga do icone e do Chromium e clicar nela abre o menu NATIVO da janela
// (Restaurar / Mover / Tamanho / Minimizar / Maximizar / Fechar). Trocar o
// favicon muda so o DESENHO dessa vaga: mesma posicao, mesma area clicavel,
// mesmo menu, mesmos comandos. Nao ha botao novo, handler novo nem
// JavaScript interceptando clique.
//
// Duas versoes porque a barra acompanha o tema do Windows: barras escuras
// sobre barra clara, claras sobre escura. Sem cor, sem fundo, sem circulo.
//
// 32x32 com barras de 2 px: reduzido para os 16 px da barra, cada barra vira
// 1 px exato — fino e nitido, sem borrar.
const BARRAS_ESCURAS = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAALElEQVR42u3TwQkAQAgDQQtL/215TRyiMAP557NVAFsl6Z+7dwBUACoAmPIA5cnL6VgBO5QAAAAASUVORK5CYII=';
const BARRAS_CLARAS = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAALElEQVR42u3TwQkAQAgDQfvvMpV4TRyiMAP557NVAFsl6Z+7dwBUACoAmPIAh/20AJKpGa4AAAAASUVORK5CYII=';

// Etapa anterior desta frente: icone totalmente transparente (barra sem
// simbolo nenhum). Mantido para voltar atras trocando uma linha em
// `iconeAtual()`.
const TRANSPARENTE =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAAGklEQVR42u3BAQEAAACCIP+vbkhAAQAAAO8GECAAAcm1w7EAAAAASUVORK5CYII=';

function iconeAtual() {
  const escuro = window.matchMedia?.('(prefers-color-scheme: dark)')?.matches;
  return escuro ? BARRAS_CLARAS : BARRAS_ESCURAS;
}

export function aplicarIconeDaJanela() {
  try {
    if (!window.matchMedia?.('(display-mode: standalone)')?.matches) return false;

    for (const link of document.querySelectorAll('link[rel~="icon"], link[rel="shortcut icon"]')) {
      link.remove();
    }
    const link = document.createElement('link');
    link.rel = 'icon';
    link.type = 'image/png';
    link.href = iconeAtual();
    document.head.appendChild(link);

    // O usuario pode trocar o tema do Windows com a janela aberta.
    try {
      window.matchMedia('(prefers-color-scheme: dark)')
        .addEventListener('change', function () { link.href = iconeAtual(); });
    } catch (e) { /* MediaQueryList sem addEventListener */ }
    return true;
  } catch {
    // Nunca deixar um detalhe cosmético impedir a aplicação de subir.
    return false;
  }
}

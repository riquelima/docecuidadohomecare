/* ============================================================================
 * Salutis Care OS — site institucional · comportamento
 * ----------------------------------------------------------------------------
 * Progressive enhancement puro: todo o conteúdo já existe no HTML entregue.
 * Este arquivo só liga interações. Se ele falhar ou não carregar, o site
 * continua legível e navegável (ver o <noscript> em index.html).
 *
 * Sem dependências, sem build, sem globais. IIFE em modo estrito.
 * ==========================================================================*/

(function () {
	'use strict';

	var raiz = document.documentElement;
	raiz.classList.remove('sem-js');

	var movimentoReduzido =
		window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	/* ─── 1. Revelação no scroll ───────────────────────────────────────────── */

	var reveláveis = Array.prototype.slice.call(document.querySelectorAll('[data-revelar]'));

	if (reveláveis.length > 0) {
		if (movimentoReduzido || !('IntersectionObserver' in window)) {
			reveláveis.forEach(function (el) {
				el.classList.add('visivel');
			});
		} else {
			var observador = new IntersectionObserver(
				function (entradas) {
					entradas.forEach(function (entrada) {
						if (!entrada.isIntersecting) return;
						entrada.target.classList.add('visivel');
						observador.unobserve(entrada.target);
					});
				},
				{ rootMargin: '0px 0px -6% 0px', threshold: 0.05 },
			);

			reveláveis.forEach(function (el) {
				// Já visível no primeiro paint: revela na hora, sem animar a
				// entrada de algo que o visitante nunca viu escondido.
				if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('visivel');
				else observador.observe(el);
			});
		}
	}

	/* ─── 2. Explorador de módulos (tablist vertical) ───────────────────────
	 * Padrão APG "Tabs with Manual Activation" adaptado: a seta MOVE e ATIVA
	 * (ativação automática), como o handoff especifica, com o foco seguindo a
	 * aba recém-selecionada. */

	var abas = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));

	if (abas.length > 0) {
		var paineis = abas.map(function (aba) {
			return document.getElementById(aba.getAttribute('aria-controls'));
		});

		var selecionar = function (indice, moverFoco) {
			abas.forEach(function (aba, i) {
				var ativa = i === indice;
				aba.setAttribute('aria-selected', ativa ? 'true' : 'false');
				aba.tabIndex = ativa ? 0 : -1;
				if (paineis[i]) paineis[i].hidden = !ativa;
			});
			if (moverFoco) abas[indice].focus();
		};

		// Estado inicial: respeita o que o HTML marcou como selecionado.
		var inicial = abas.findIndex(function (aba) {
			return aba.getAttribute('aria-selected') === 'true';
		});
		selecionar(inicial === -1 ? 0 : inicial, false);

		// As capturas dos painéis inativos são `loading="lazy"` — ótimo para o
		// carregamento inicial, mas deixaria o quadro vazio por um instante na
		// primeira troca de aba. Ao primeiro sinal de interesse (foco ou ponteiro
		// sobre a lista) todas são buscadas em segundo plano, uma única vez.
		var listaAbas = abas[0].parentNode;
		var prefetchFeito = false;

		var prefetch = function () {
			if (prefetchFeito) return;
			prefetchFeito = true;
			paineis.forEach(function (painel) {
				var img = painel && painel.querySelector('img[loading="lazy"]');
				if (img) new Image().src = img.src;
			});
		};

		listaAbas.addEventListener('pointerenter', prefetch, { once: true });
		listaAbas.addEventListener('focusin', prefetch, { once: true });
		listaAbas.addEventListener('touchstart', prefetch, { once: true, passive: true });

		abas.forEach(function (aba, i) {
			aba.addEventListener('click', function () {
				selecionar(i, false);
			});

			aba.addEventListener('keydown', function (evento) {
				var tecla = evento.key;
				var destino = null;

				if (tecla === 'ArrowDown' || tecla === 'ArrowRight') destino = (i + 1) % abas.length;
				else if (tecla === 'ArrowUp' || tecla === 'ArrowLeft')
					destino = (i - 1 + abas.length) % abas.length;
				else if (tecla === 'Home') destino = 0;
				else if (tecla === 'End') destino = abas.length - 1;

				if (destino === null) return;
				evento.preventDefault();
				selecionar(destino, true);
			});
		});
	}

	/* ─── 3. Menu de navegação em telas estreitas ──────────────────────────── */

	var alternar = document.getElementById('nav-alternar');
	var navLinks = document.getElementById('nav-links');

	if (alternar && navLinks) {
		var fecharMenu = function () {
			navLinks.classList.remove('aberto');
			alternar.setAttribute('aria-expanded', 'false');
			alternar.setAttribute('aria-label', 'Abrir menu de navegação');
		};

		alternar.addEventListener('click', function () {
			var aberto = navLinks.classList.toggle('aberto');
			alternar.setAttribute('aria-expanded', aberto ? 'true' : 'false');
			alternar.setAttribute(
				'aria-label',
				aberto ? 'Fechar menu de navegação' : 'Abrir menu de navegação',
			);
		});

		// Clicar num link do menu leva à seção e fecha o painel.
		navLinks.addEventListener('click', function (evento) {
			if (evento.target.closest('a')) fecharMenu();
		});

		document.addEventListener('keydown', function (evento) {
			if (evento.key !== 'Escape' || !navLinks.classList.contains('aberto')) return;
			fecharMenu();
			alternar.focus();
		});

		// Clique fora fecha — o menu é uma sobreposição, não parte do fluxo.
		document.addEventListener('click', function (evento) {
			if (!navLinks.classList.contains('aberto')) return;
			if (evento.target.closest('#nav-links') || evento.target.closest('#nav-alternar')) return;
			fecharMenu();
		});

		// Ao voltar para o desktop o painel some por CSS; o estado ARIA
		// precisa acompanhar para não ficar mentindo para o leitor de tela.
		var largo = window.matchMedia('(min-width: 901px)');
		var aoMudarLargura = function (evento) {
			if (evento.matches) fecharMenu();
		};
		if (largo.addEventListener) largo.addEventListener('change', aoMudarLargura);
		else if (largo.addListener) largo.addListener(aoMudarLargura);
	}

	/* ─── 4. Seção ativa na navegação ──────────────────────────────────────── */

	var linksNav = Array.prototype.slice.call(document.querySelectorAll('#nav-links a[href^="#"]'));

	if (linksNav.length > 0 && 'IntersectionObserver' in window) {
		var porId = {};
		var secoes = [];

		linksNav.forEach(function (link) {
			var id = link.getAttribute('href').slice(1);
			var secao = document.getElementById(id);
			if (!secao) return;
			porId[id] = link;
			secoes.push(secao);
		});

		var visiveis = new Set();

		var atualizar = function () {
			// Entre as seções visíveis, marca a que está mais acima na página —
			// evita a marcação "pular" quando duas seções curtas coexistem.
			var atual = null;
			secoes.forEach(function (secao) {
				if (!visiveis.has(secao.id)) return;
				if (atual === null) atual = secao.id;
			});

			linksNav.forEach(function (link) {
				link.removeAttribute('aria-current');
			});
			if (atual && porId[atual]) porId[atual].setAttribute('aria-current', 'true');
		};

		var observadorSecoes = new IntersectionObserver(
			function (entradas) {
				entradas.forEach(function (entrada) {
					if (entrada.isIntersecting) visiveis.add(entrada.target.id);
					else visiveis.delete(entrada.target.id);
				});
				atualizar();
			},
			// A faixa central da viewport decide qual seção "está sendo lida".
			{ rootMargin: '-45% 0px -45% 0px', threshold: 0 },
		);

		secoes.forEach(function (secao) {
			observadorSecoes.observe(secao);
		});
	}
})();

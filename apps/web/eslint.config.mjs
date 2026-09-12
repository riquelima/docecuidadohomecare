import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import importPlugin from 'eslint-plugin-import';
import globals from 'globals';

export default [
	// `**/_to_delete/**` era a convenção de quarentena do projeto: código morto
	// que a Sprint G2 não pôde apagar do disco (restrição do ambiente de
	// entrega) e que, por importar exports já excluídos (`useDocumentos`,
	// `DocumentoFormModal`, `docsCuidadoras`), gerava 29 dos 47 erros do Gate
	// G2. A dívida técnica ali registrada — "a remoção definitiva" — foi
	// QUITADA na reestruturação de 2026-09: as 12 pastas e seus 55 arquivos
	// saíram do repositório. O padrão fica como guarda da convenção, alinhado
	// ao `exclude` do `vitest.config.js` e ao `.gitignore`.
	{ ignores: ['node_modules/**', 'dist/**', 'build/**', 'vite.config.js', '**/_to_delete/**'] },
	{
		files: ['**/*.js', '**/*.jsx'],
		plugins: { react, 'react-hooks': reactHooks, import: importPlugin },
		languageOptions: {
			ecmaVersion: 'latest',
			sourceType: 'module',
			parserOptions: { ecmaFeatures: { jsx: true } },
			// Sprint G2 (Gate G2 da certificação): `process` é declarado aqui, e
			// NÃO via `globals.node`, de propósito. O Vite substitui
			// `process.env.NODE_ENV` em tempo de build (define padrão), então a
			// referência EXISTE de fato no bundle do browser — declarar só ela
			// reflete a realidade de execução sem conceder `require`, `Buffer`,
			// `__dirname` e o resto do ambiente Node a código de aplicação.
			globals: { ...globals.browser, React: 'readonly', Intl: 'readonly', process: 'readonly' },
		},
		settings: {
			react: { version: 'detect' },
			'import/extensions': ['.js', '.jsx'],
			'import/resolver': {
				node: { extensions: ['.js', '.jsx'] },
				alias: { map: [['@', './src']], extensions: ['.js', '.jsx'] },
			},
		},
		rules: {
			...react.configs.recommended.rules,
			...reactHooks.configs.recommended.rules,
			...importPlugin.flatConfigs.recommended.rules,

			// Non-critical rules - disabled since code works fine without them
			'react/prop-types': 'off',
			'react/no-unescaped-entities': 'off',
			'react/display-name': 'off', // Non-critical, component works without displayName
			'react/jsx-uses-react': 'off', // Not needed in React 17+, non-critical
			'react/react-in-jsx-scope': 'off', // Not needed in React 17+, non-critical
			'react/jsx-uses-vars': 'off', // Non-critical, code works fine
			'react/jsx-no-comment-textnodes': 'off', // Non-critical, comments could be visible if put inside the JSX, most cases are just rendering text like '///'

			'no-unused-vars': ['warn', {
				// Ignora parâmetros prefixados com _ (padrão de descarte intencional)
				// e variáveis de desestruturação iniciadas com _ (ex: const [_skip, value] = arr)
				vars: 'all',
				args: 'after-used',
				argsIgnorePattern: '^_',
				varsIgnorePattern: '^_',
				caughtErrorsIgnorePattern: '^_',
			}],
			'import/no-named-as-default': 'off', // Can cause runtime import errors, usually fine to leave as is
			'import/no-named-as-default-member': 'off', // Can cause runtime import errors

			// Critical rules that prevent runtime errors
			'no-undef': 'error', // Undefined variables cause runtime errors

			// Override recommended import rules for stricter checking
			'import/no-self-import': 'error', // Extremely fast rule, breaking results in infinite loop/bundling error

			// Detecção de dependências circulares — mantido como warn para não bloquear o build,
			// mas visível no lint:warn. Desabilitar se o tempo de lint se tornar inaceitável.
			'import/no-cycle': ['warn', { maxDepth: 5, ignoreExternal: true }],
		},
	},
	{ files: ['tools/**/*.js', 'tailwind.config.js'], languageOptions: { globals: globals.node } },

	// Sprint G2: arquivos que rodam sob Node (Vitest e configuração de build),
	// nunca no browser. Cobre `global`, `Buffer` e `__dirname`. Escopo restrito
	// a testes e config — nenhum arquivo de aplicação entra aqui.
	{
		files: ['**/*.test.js', '**/*.test.jsx', '**/__tests__/**', 'vitest.config.js'],
		languageOptions: { globals: { ...globals.node } },
	},
];

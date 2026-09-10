import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';

export default [
  { ignores: ['dist', 'node_modules'] },
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...js.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      'no-unused-vars': ['warn', { varsIgnorePattern: '^[A-Z_]' }],
      'react-refresh/only-export-components': 'off',

      /*
       * Esta regla prohíbe llamar a setState dentro de un efecto. Es correcta
       * para estado derivado, pero acá se usa en el patrón estándar de carga de
       * datos: setCargando(true) justo antes de un fetch que después escribe el
       * resultado. No hay render en cascada porque el efecto sólo depende de
       * los filtros, no del estado que escribe.
       */
      'react-hooks/set-state-in-effect': 'off',
    },
  },
];

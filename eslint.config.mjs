// @ts-check
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactPlugin from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import nextPlugin from '@next/eslint-plugin-next';
import globals from 'globals';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.next/**',
      '**/build/**',
      '**/coverage/**',
      'packages/db/prisma/migrations/**',
      'apps/worker/scripts/**', // Python and Dockerfile, not JS
    ],
  },

  // Base JS + TS rules for everything
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx,js,jsx,mjs}'],
    languageOptions: {
      globals: { ...globals.node, ...globals.es2022 },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': [
        'warn',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      'no-console': ['warn', { allow: ['warn', 'error', 'info'] }],
      'no-empty': ['error', { allowEmptyCatch: true }],
    },
  },

  // React + Next overrides for the two web apps
  {
    files: ['apps/web/**/*.{ts,tsx}', 'apps/viewer/**/*.{ts,tsx}'],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node, JSX: 'readonly' },
    },
    plugins: {
      react: reactPlugin,
      'react-hooks': reactHooks,
      '@next/next': nextPlugin,
    },
    settings: { react: { version: 'detect' } },
    rules: {
      ...reactPlugin.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      ...nextPlugin.configs.recommended.rules,
      ...nextPlugin.configs['core-web-vitals'].rules,
      'react/react-in-jsx-scope': 'off',
      'react/prop-types': 'off',
      'react/jsx-uses-react': 'off',
      // App Router only — no Pages directory expected.
      '@next/next/no-html-link-for-pages': 'off',
      // Server components frequently return Promise<JSX.Element>; the rule is noisy.
      '@typescript-eslint/no-misused-promises': 'off',
    },
  },

  // NestJS uses constructor decorator metadata for DI; turning value imports
  // into `type` imports would erase the runtime class reference and break DI.
  // The `consistent-type-imports` rule doesn't understand this, so we disable
  // it for apps/api.
  {
    files: ['apps/api/**/*.ts'],
    rules: {
      '@typescript-eslint/consistent-type-imports': 'off',
    },
  },

  // Python scripts in worker are not JS — ignored above.
  // Tests can use console freely.
  {
    files: ['**/*.test.{ts,tsx}', '**/*.spec.{ts,tsx}'],
    rules: {
      'no-console': 'off',
    },
  },

  // Prisma seed runs as a Node script and uses console.log.
  {
    files: ['packages/db/prisma/seed.ts'],
    rules: {
      'no-console': 'off',
    },
  },
);

import eslint from '@eslint/js';
import angular from 'angular-eslint';
import boundaries from 'eslint-plugin-boundaries';
import prettier from 'eslint-config-prettier/flat';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import typescript from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['.angular/', 'dist/', 'local/', 'playwright-report/', 'public/', 'test-results/']),
  { linterOptions: { reportUnusedDisableDirectives: 'error' } },
  {
    files: ['**/*.{js,mjs}'],
    extends: [eslint.configs.recommended],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['**/*.ts'],
    extends: [eslint.configs.recommended, typescript.configs.recommended],
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { varsIgnorePattern: '^_$' }],
    },
  },
  {
    files: ['src/**/*.ts'],
    extends: [angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'app', style: 'kebab-case' },
      ],
      '@angular-eslint/prefer-on-push-component-change-detection': 'error',
    },
  },
  {
    files: ['src/**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
  },
  {
    files: ['src/app/**/*.ts'],
    plugins: { boundaries },
    settings: {
      'import/resolver': { node: { extensions: ['.ts'] } },
      'boundaries/files': [{ category: 'app', pattern: 'src/app/*.ts' }],
      'boundaries/elements': [
        { type: 'common', pattern: 'src/app/common' },
        { type: 'pages', pattern: 'src/app/pages' },
        { type: 'slice', pattern: 'src/app/*', capture: ['name'] },
      ],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            {
              from: { file: { categories: 'app' } },
              allow: {
                to: [
                  { file: { categories: 'app' } },
                  { element: { types: ['common', 'pages', 'slice'] } },
                ],
              },
            },
            {
              from: { element: { type: 'slice' } },
              allow: { to: { element: { type: 'common' } } },
            },
            {
              from: { element: { type: 'pages' } },
              allow: { to: { element: { types: ['common', 'slice'] } } },
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/app/**/ui/*.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'CallExpression[callee.name="inject"]:not([arguments.0.name=/^(ElementRef|DestroyRef)$/])',
          message: 'Components in ui folders get everything through inputs.',
        },
      ],
    },
  },
  prettier,
);

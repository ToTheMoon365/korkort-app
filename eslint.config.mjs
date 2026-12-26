// ESLint for the whole repository (tools landscape, section 10): type-aware
// typescript-eslint rules for all TypeScript, the React Hooks and React
// Compiler rules and Expo's rules for the learner app, and Prettier last so
// that formatting is left to Prettier.
import js from '@eslint/js';
import prettier from 'eslint-config-prettier/flat';
import expo from 'eslint-plugin-expo';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores([
    '**/dist/',
    '**/.expo/',
    'build/',
    'coverage/',
    'apps/learner/android/',
    'apps/learner/ios/',
    // Drawings of the UX design, which are not code of the product.
    'docs/06-ux/mockups/',
    // The scripts that draw the flowcharts (D-142), which are not code of the product.
    'docs/03-system/flowcharts/src/',
  ]),
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // Only real booleans in conditions. In React Native, `{count && <Text />}`
      // renders the number 0 outside a Text component and crashes the screen.
      '@typescript-eslint/strict-boolean-expressions': [
        'error',
        { allowString: false, allowNumber: false, allowNullableObject: true },
      ],
    },
  },
  {
    files: ['**/*.{js,mjs,cjs}'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['apps/learner/jest.config.js'],
    languageOptions: { sourceType: 'commonjs' },
  },
  {
    // The engine and the drawing of the simulator go through lists of numbers
    // by index, thousands of times a second. The index is always in the list,
    // and a check of each would never fail.
    files: ['packages/simulator/src/**/*.ts', 'apps/learner/src/simulator/world/**/*.ts'],
    rules: { '@typescript-eslint/no-non-null-assertion': 'off' },
  },
  {
    files: ['apps/learner/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks, expo },
    rules: {
      ...reactHooks.configs['recommended-latest'].rules,
      'expo/no-dynamic-env-var': 'error',
      'expo/no-env-var-destructuring': 'error',
      'expo/prefer-box-shadow': 'error',
      'expo/use-dom-exports': 'error',
    },
  },
  {
    // Every control of the app feels the same, so none is made of React
    // Native's own (SWR-APP-261, D-190).
    files: ['apps/learner/{app,src}/**/*.{ts,tsx}'],
    ignores: ['apps/learner/src/design/Pressable.tsx', '**/*.test.tsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react-native',
              importNames: [
                'Button',
                'Pressable',
                'Switch',
                'TouchableHighlight',
                'TouchableNativeFeedback',
                'TouchableOpacity',
                'TouchableWithoutFeedback',
              ],
              message: "Use the Pressable of src/design, which gives the app's haptics.",
            },
          ],
        },
      ],
    },
  },
  prettier,
);

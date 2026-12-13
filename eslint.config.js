import { defineConfig, globalIgnores } from 'eslint/config'
import { react } from '@calverdo/config/eslint'

export default defineConfig([
  globalIgnores(['dist', 'dist-lib']),
  ...react,
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/utils/lazyComponent.ts', 'src/utils/preloadableLazy.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'react',
              importNames: ['lazy'],
              message: 'Use lazyComponent or preloadableLazy from src/utils, they also load the lazy styles.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['e2e/**/*.ts'],
    rules: {
      'no-empty-pattern': ['error', { allowObjectPatternsAsParameters: true }],
    },
  },
])

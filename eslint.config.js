//  @ts-check

import { tanstackConfig } from '@tanstack/eslint-config'

export default [
  {
    ignores: ['.output/**', '.vercel/**', 'dist/**', 'node_modules/**', 'public/**', 'backend/**'],
  },
  ...tanstackConfig,
  {
    rules: {
      '@typescript-eslint/array-type': 'off',
      '@typescript-eslint/no-unnecessary-condition': 'off',
      '@typescript-eslint/require-await': 'off',
      'import/order': 'off',
      'sort-imports': 'off'
    }
  }
]

import { defineConfig } from 'vitest/config'
import tsconfigPaths from 'vite-tsconfig-paths'

// Vite 8 compiles JSX with Oxc, which only accepts JSX in .tsx files.

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globalSetup: ['./vitest.global-setup.ts'],
    projects: [
      {
        extends: true,
        plugins: [tsconfigPaths()],
        test: {
          name: 'unit',
          environment: 'jsdom',
          setupFiles: ['./vitest.setup.ts'],
          include: ['tests/int/**/*.int.spec.ts', 'tests/int/**/*.int.spec.tsx'],
          exclude: ['tests/int/api.int.spec.ts'],
        },
      },
      {
        extends: true,
        plugins: [tsconfigPaths()],
        test: {
          name: 'db',
          environment: 'node',
          setupFiles: ['./vitest.setup.ts'],
          include: ['tests/int/api.int.spec.ts'],
          fileParallelism: false,
        },
      },
    ],
  },
})

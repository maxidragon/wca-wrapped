import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { fixtureApi } from './dev/fixture-api.ts'
import { licenseFile } from './dev/license-file.ts'

export default defineConfig({
  base: '/wca-wrapped/',
  plugins: [react(), fixtureApi(), licenseFile()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    maxWorkers: 2,
  },
})

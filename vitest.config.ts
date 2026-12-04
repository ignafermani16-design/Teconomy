import { defineConfig } from 'vitest/config'

// Configuración de las pruebas automáticas (npm test)
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})

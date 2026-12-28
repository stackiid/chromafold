import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'
import { basePath } from './config/basePath.ts'

export default defineConfig({
  base: basePath(process.env.VITE_BASE_PATH),
  plugins: [react(), tailwindcss()],
  appType: 'mpa',
  build: {
    assetsInlineLimit: 0,
  },
  test: {
    include: ['config/**/*.test.ts', 'src/**/*.test.{ts,tsx}'],
    environment: 'node',
  },
})

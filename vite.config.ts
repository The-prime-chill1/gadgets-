import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { sitemapPlugin } from './scripts/sitemap'

export default defineConfig(({ mode }) => ({
  plugins: [react(), sitemapPlugin({ ...loadEnv(mode, process.cwd()), ...process.env } as Record<string, string>)],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
}))

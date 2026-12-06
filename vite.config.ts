import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// En desarrollo, las funciones de Supabase se llaman por /fn y /sbrest (proxy): así localhost:5173 no choca con CORS.
// En producción, el módulo llama directo a Supabase (que solo acepta https://sharkautos.cl).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/fn': { target: 'https://whdkimkojooargvpzcjg.supabase.co', changeOrigin: true, rewrite: (p) => p.replace(/^\/fn/, '/functions/v1') },
      '/sbrest': { target: 'https://whdkimkojooargvpzcjg.supabase.co', changeOrigin: true, rewrite: (p) => p.replace(/^\/sbrest/, '/rest/v1') },
    },
  },
})

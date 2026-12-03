import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// En GitHub Pages el sitio vive en /CalculadoraPromedios/.
// En `npm run dev` queda en la raíz para seguir usando localhost.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/CalculadoraPromedios/' : '/',
  plugins: [react()],
}))

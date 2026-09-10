import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],

  server: {
    port: 5173,
    // Ojo: NO usar `open: true`. En una máquina sin entorno gráfico (Vercel,
    // Docker, CI) Vite intenta lanzar el navegador con xdg-open y el proceso
    // muere con "spawn xdg-open ENOENT". Para abrirlo automáticamente en tu
    // máquina, usá `npm run dev -- --open` en vez de configurarlo acá.
  },

  build: {
    // Separa las librerías grandes del código de la app: si cambia el código,
    // el navegador no vuelve a descargar React ni Firebase.
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          firebase: ['firebase/app', 'firebase/auth', 'firebase/storage'],
        },
      },
    },
    chunkSizeWarningLimit: 900,
  },
});

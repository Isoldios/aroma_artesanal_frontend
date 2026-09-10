import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],

  server: {
    port: 5173,
    open: true,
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

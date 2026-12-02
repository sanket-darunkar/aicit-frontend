import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  server: {
    port: 5174, // Use 5174 to avoid conflict with MCA frontend on 5173
    proxy: {
      '/api': {
        target: 'http://localhost:8081', // AICIT backend (8081 to avoid conflict with MCA's 8080)
        changeOrigin: true,
        secure: false,
      },
    },
  },
  build: {
    target: 'es2020',
    // Split large vendor libs into their own cacheable chunks — a recharts
    // update no longer invalidates the axios/react-router chunks and vice-versa.
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react':    ['react', 'react-dom', 'react-router-dom'],
          'vendor-charts':   ['recharts'],
          'vendor-utils':    ['axios', 'qrcode'],
        },
      },
    },
  },
}));

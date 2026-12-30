import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/princevlog/',
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react-runtime';
          if (/\/node_modules\/(marked|dompurify)\//.test(id)) return 'markdown';
          // Keep both Three.js chunks behind the interactive island's import().
          if (id.endsWith('/three/build/three.core.js')) return 'three-core';
          if (id.endsWith('/three/build/three.module.js')) return 'three-renderer';
        }
      }
    }
  },
  server: {
    port: 5177,
    proxy: {
      '/princevlog/api': 'http://127.0.0.1:4210',
      '/princevlog/uploads': 'http://127.0.0.1:4210'
    }
  }
});

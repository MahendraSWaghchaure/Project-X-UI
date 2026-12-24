import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // sockjs-client (STOMP transport, see src/lib/wsClient.ts) references Node's `global` at module
  // load time; browsers don't have it. Without this the whole module graph throws
  // "ReferenceError: global is not defined" before React ever mounts - a blank white page with no
  // React error overlay, since it happens before React's own error handling exists.
  define: {
    global: 'globalThis',
  },
  build: {
    rollupOptions: {
      output: {
        // Long-lived vendor chunks: an app deploy then only invalidates the small app chunk, and
        // returning users (and the WebView after an APK update) keep the libraries cached.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (/[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(id)) return 'vendor-react';
          if (/[\\/]node_modules[\\/](@stomp|sockjs-client)[\\/]/.test(id)) return 'vendor-realtime';
          if (/[\\/]node_modules[\\/](i18next|react-i18next)[\\/]/.test(id)) return 'vendor-i18n';
          if (/[\\/]node_modules[\\/](axios|@tanstack|zod|react-hook-form|@hookform|zustand)[\\/]/.test(id)) return 'vendor-data';
          return undefined;
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      // Lets the dev server talk to the backend without CORS ceremony; prod builds hit
      // VITE_API_BASE_URL directly (see src/lib/apiClient.ts).
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api/, ''),
      },
      '/ws': {
        target: 'ws://localhost:8080',
        ws: true,
      },
    },
  },
});

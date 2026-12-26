import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Manual chunks keep the initial Vercel payload small: vendor is cached
// separately and each tool page is lazy-loaded from App.jsx.
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'lucide-react', 'lenis'],
        },
      },
    },
  },
  test: {
    include: ['tests/**/*.test.js'],
  },
});

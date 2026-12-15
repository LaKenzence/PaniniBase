import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
  },
  build: {
    rollupOptions: {
      output: {
        // Dépendances lourdes dans des fichiers séparés, mis en cache indépendamment du code de l'app
        manualChunks(id) {
          if (/node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\//.test(id)) return 'react';
          if (id.includes('node_modules/@supabase/')) return 'supabase';
          // Données des albums (≈ 120 Ko gzip) : changent rarement, donc gardées en cache
          // quand seul le code de l'app change, et téléchargées en parallèle de celui-ci.
          if (/src\/data\/(checklists|editions)\//.test(id)) return 'albums';
        },
      },
    },
  },
});

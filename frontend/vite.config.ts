import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  // Load env vars for the current mode (development / production)
  const env = loadEnv(mode, process.cwd(), '');

  // Warn at build time if VITE_API_URL is missing in production builds
  if (mode === 'production' && !env.VITE_API_URL) {
    console.warn(
      '\n⚠  VITE_API_URL is not set.' +
      '\n   Set it in your deployment platform (Vercel → Settings → Environment Variables).' +
      '\n   Example: VITE_API_URL=https://your-backend.onrender.com/api\n'
    );
  }

  return {
    plugins: [react()],
    // Expose the env var explicitly so it's always available as import.meta.env.VITE_API_URL
    define: {
      'import.meta.env.VITE_API_URL': JSON.stringify(
        env.VITE_API_URL || 'http://localhost:4000/api'
      ),
    },
  };
});

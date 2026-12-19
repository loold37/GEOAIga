import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base:
    process.env.VITE_BASE_PATH ??
    (process.env.GITHUB_ACTIONS === 'true' ? '/GEOAIga/' : '/'),
  define:
    process.env.GITHUB_ACTIONS === 'true'
      ? { 'import.meta.env.VITE_GROQ_API_KEY': JSON.stringify('') }
      : undefined,
  plugins: [react(), tailwindcss()],
});

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // Fixed port: the backend only allows this origin (CLIENT_URL).
  server: { port: 5173, strictPort: true },
});

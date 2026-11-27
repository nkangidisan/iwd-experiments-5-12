import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Port 5174 for the React app. Requests to /api are passed to Flask on port 5001,
// so the browser only talks to one origin during development.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    proxy: { '/api': 'http://127.0.0.1:5001' },
  },
});

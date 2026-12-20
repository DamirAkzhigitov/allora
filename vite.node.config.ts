import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Node dev server and `npm run build`. The Cloudflare build uses vite.config.ts.
export default defineConfig({
    plugins: [react()]
});

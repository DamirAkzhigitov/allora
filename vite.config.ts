import { cloudflare } from '@cloudflare/vite-plugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Used by `vite build` / `cf deploy`. Local Express dev loads vite.node.config.ts.
export default defineConfig({
    plugins: [react(), cloudflare()]
});

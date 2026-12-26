import { defineConfig } from 'vite';

// Relative paths let the same build run at a domain root or under /hexlovensko/.
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 900 } });

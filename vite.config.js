import { defineConfig } from 'vite';

// Relative paths let the same build run at a domain root or under /hexlovensko/. The Czech map is a second page.
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 900, rolldownOptions: { input: ['index.html', 'cz/index.html'] } } });

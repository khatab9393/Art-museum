import { defineConfig } from 'vite';
import { sharePages } from './scripts/share-pages.mjs';

export default defineConfig({ plugins: [sharePages()] });

// ABOUTME: Build configuration: a static site with relative URLs that runs from any folder on any file server.
// ABOUTME: The prerender plugin writes the story into index.html so it reads without JavaScript.
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import { legacy } from './src/legacy.ts';
import { prerender } from './src/prerender.ts';

export default defineConfig({
  base: './',
  plugins: [svelte(), prerender(), legacy()],
});

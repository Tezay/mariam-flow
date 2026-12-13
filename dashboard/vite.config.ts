import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

const kit = sveltekit({
  preprocess: vitePreprocess(),
  // The appliance has no Node runtime: the fallback lets deep links resolve in
  // the browser.
  adapter: adapter({ pages: 'build', assets: 'build', fallback: 'index.html' }),
  alias: { $lib: 'src/lib', $components: 'src/lib/components' },

  // Declared here because only the build knows the hash of the start script it
  // inlines. A document policy cannot carry `frame-ancestors`; the daemon sends
  // `X-Frame-Options` instead.
  csp: {
    mode: 'hash',
    directives: {
      'default-src': ['self'],
      'script-src': ['self'],
      // Svelte writes inline styles when animating.
      'style-src': ['self', 'unsafe-inline'],
      'img-src': ['self', 'data:'],
      'font-src': ['self'],
      'connect-src': ['self'],
      'object-src': ['none'],
      'base-uri': ['self'],
      'form-action': ['self'],
    },
  },
});

export default defineConfig(({ mode }) => ({
  plugins: [tailwindcss(), kit],
  server: {
    // In development the dashboard runs on Vite and the daemon on 8080; the
    // proxy makes both look like one origin, so cookies behave exactly as
    // they will once the daemon serves the built files itself.
    proxy: {
      '/api': 'http://127.0.0.1:8080',
      '/health': 'http://127.0.0.1:8080',
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
    // Node by default: the logic suites need no DOM and start faster without
    // one. Component files opt in with a `@vitest-environment` docblock.
    environment: 'node',
    setupFiles: ['src/lib/tests/setup.ts'],
  },
  // Under test, Vite resolves Svelte's server build unless told otherwise,
  // and its lifecycle functions throw the moment a component is mounted.
  resolve: {
    conditions: mode === 'test' ? ['browser'] : undefined,
  },
}));

import { defineConfig } from 'astro/config';

const site = process.env.SITE_URL || process.env.CF_PAGES_URL || undefined;
export default defineConfig({
  site,
  base: site ? new URL(site).pathname : '/',
  output: 'static',
  devToolbar: { enabled: false },
});

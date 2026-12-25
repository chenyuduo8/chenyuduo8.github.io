import { defineConfig } from 'astro/config'
export default defineConfig({
  site: process.env.SITE_URL || 'https://chenyuduo8.github.io',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
  devToolbar:{ enabled:false },
})

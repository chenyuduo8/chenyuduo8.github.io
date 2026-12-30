import { defineConfig } from '@playwright/test'
export default defineConfig({
 testDir:'tests',workers:1,timeout:30000,
 use:{baseURL:'http://127.0.0.1:4322',locale:'zh-CN',colorScheme:'light',channel:'chrome',actionTimeout:6000},
 webServer:[
  {command:'npm run preview -- --host 127.0.0.1 --port 4322',url:'http://127.0.0.1:4322',reuseExistingServer:true},
  {command:'node tests/start-studio.mjs',url:'http://127.0.0.1:4312/api/health',reuseExistingServer:false},
 ],
})

import { defineConfig } from '@playwright/test'
export default defineConfig({
 testDir:'tests',workers:2,timeout:22000,
 use:{baseURL:'http://127.0.0.1:4322',locale:'zh-CN',colorScheme:'light',channel:'chrome',actionTimeout:4500},
 webServer:{command:'npm run preview -- --host 127.0.0.1 --port 4322',url:'http://127.0.0.1:4322',reuseExistingServer:true}
})

import { defineConfig } from 'astro/config'
const base=(process.env.BASE_PATH || '/').replace(/\/$/,'')
// Inline images inside Markdown posts are stored relative to public/, e.g. uploads/name.webp.
function remarkAssetBase(){
 const walk=(node)=>{
  if(node.type==='image' && node.url && !/^(https?:|data:|\/)/.test(node.url)) node.url=base+'/'+node.url
  if(node.children) node.children.forEach(walk)
 }
 return tree=>walk(tree)
}
export default defineConfig({
  site: process.env.SITE_URL || 'https://chenyuduo8.github.io',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
  devToolbar:{ enabled:false },
  markdown:{ remarkPlugins:[remarkAssetBase] },
})

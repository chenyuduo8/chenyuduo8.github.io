import {parse} from 'parse5'
import fs from 'node:fs'
import path from 'node:path'
import dns from 'node:dns'
import http from 'node:http'
import https from 'node:https'
import ipaddr from 'ipaddr.js'

const root=path.resolve('dist')
const base=(process.env.BASE_PATH||'').replace(/\/$/,'')
const origin=new URL(process.env.SITE_URL||'https://chenyuduo8.github.io').origin
const pages=new Map(), external=new Map(), problems=new Set()
function read(node, page, article=false){
  const attrs=Object.fromEntries((node.attrs||[]).map(x=>[x.name,x.value]))
  if(attrs.id)page.ids.add(attrs.id)
  if(node.tagName==='article')article=true
  for(const attribute of ['src','href']){
    const value=attrs[attribute]
    if(value)page.links.push({value,article})
  }
  if(attrs.srcset&&!attrs.srcset.includes('data:'))for(const item of attrs.srcset.split(',')){
    page.links.push({value:item.trim().split(/\s/)[0],article})
  }
  for(const child of node.childNodes||[])read(child,page,article)
}
for(const name of fs.readdirSync(root,{recursive:true})){
  if(!name.endsWith('.html'))continue
  const page={ids:new Set(),links:[]}
  read(parse(fs.readFileSync(path.join(root,name),'utf8')),page)
  pages.set('/'+name.replaceAll('\\','/'),page)
}
for(const [source,page] of pages){
  for(const {value,article} of page.links){
    try{
      const url=new URL(value,origin+base+source)
      if(['mailto:','tel:','data:','blob:'].includes(url.protocol))continue
      if(!['http:','https:'].includes(url.protocol))throw Error()
      if(url.origin!==origin){
        if(article)external.set(url.href,source)
        continue
      }
      if(!url.pathname.startsWith(base+'/'))throw Error()
      let target=decodeURIComponent(url.pathname.slice(base.length))
      if(pages.has(target.replace(/\/?$/,'/index.html')))target=target.replace(/\/?$/,'/index.html')
      const file=path.resolve(root,'.'+target)
      if(!file.startsWith(root+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())throw Error()
      if(url.hash&&pages.has(target)&&!pages.get(target).ids.has(decodeURIComponent(url.hash.slice(1))))throw Error()
    }catch{problems.add(source+' → '+value)}
  }
}

// Only check public web destinations. Do not follow redirects or send credentials.
function probe(url){
  return new Promise(resolve=>{
    const dest=new URL(url)
    if(dest.username||dest.password||dest.port||ipaddr.isValid(dest.hostname.replace(/[\[\]]/g,'')))return resolve(0)
    const transport=dest.protocol==='https:'?https:http
    const req=transport.request(dest,{
      method:'HEAD',agent:false,family:4,
      lookup(host,opts,cb){
        dns.lookup(host,{family:4},(err,ip)=>{
          if(err||ipaddr.parse(ip).range()!=='unicast')return cb(err||Error('Non-public host'))
          cb(null,ip,4)
        })
      }
    },res=>{res.resume();resolve(res.statusCode)})
    const timer=setTimeout(()=>req.destroy(),5000)
    req.once('close',()=>clearTimeout(timer))
    req.on('error',()=>resolve(0))
    req.end()
  })
}
if(process.env.CHECK_EXTERNAL!=='0'){
  const pending=[...external]
  async function checkNext(){
    while(pending.length){
      const [url,source]=pending.shift()
      const code=await probe(url)
      if(code===404||code===410)problems.add(source+' → '+url+' ('+code+')')
      else if(!code||code>=400)console.warn('外链未能确认',source,new URL(url).hostname,code||'')
    }
  }
  await Promise.all(Array.from({length:4},checkNext))
}
console.log('链接检查完成，共 '+pages.size+' 页，发现 '+problems.size+' 处失效链接。')
for(const issue of problems)console.warn(issue)
if(problems.size&&process.argv.includes('--strict'))process.exitCode=1

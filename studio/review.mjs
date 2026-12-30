import fs from 'node:fs'
import path from 'node:path'
import {createMarkdownProcessor} from '@astrojs/markdown-remark'
import {parseFragment,serialize} from 'parse5'

const markdown = await createMarkdownProcessor({syntaxHighlight:false})
const host = 'https://chenyuduo8.github.io'
const cache = new Map()
function inspect(node, visit) {
  if(node.tagName) visit(node, Object.fromEntries(node.attrs.map(x=>[x.name,x.value])))
  for(const child of node.childNodes || []) inspect(child,visit)
}

async function render(text) {
  if(cache.has(text)) return cache.get(text)
  const root=parseFragment((await markdown.render(text)).code)
  const ids=new Set(), links=[]
  inspect(root,(node,attrs)=>{
    if(attrs.id) ids.add(attrs.id)
    if(node.tagName==='a' && attrs.href!==undefined) links.push(attrs.href)
    if(node.tagName==='img' && attrs.src!==undefined){
      let src=attrs.src
      if(!/^(?:[a-z]+:|\/)/i.test(src))src='/'+src
      links.push(src)
      if(src.startsWith('/')&&!src.startsWith('//'))node.attrs.find(x=>x.name==='src').value='/media'+src
    }
  })
  const entry={html:serialize(root),ids,links}
  if(cache.size>=100)cache.delete(cache.keys().next().value)
  cache.set(text,entry)
  return entry
}

// Only local files and routes are inspected here. Never request draft links over the network.
export async function review(posts,dir,current) {
  const issues=[],pages=new Map(),articles=[],html={}
  const read=name=>JSON.parse(fs.readFileSync(path.join(dir,'src/data',name+'.json'),'utf8'))
  const books=read('books'),pictures=read('pictures'),settings=read('site')
  const add=(where,target,reason,slug='')=>issues.push({where,target,reason,slug})
  const working=current?[...posts.filter(p=>p.slug!==current.slug),current]:posts
  const slugs=new Set(working.map(p=>p.slug))
  for(const lang of ['zh','en']){
    for(const section of ['','journal','music','about','contact','gallery','books']){
      const ids=section==='books'?books.map(b=>b.slug):section==='gallery'?pictures.map(p=>p.id):[]
      pages.set('/'+lang+'/'+(section?section+'/':''),new Set(ids))
    }
    for(const p of working){
      if(!p.body[lang] && p!==current)continue
      const base='/'+lang+'/journal/'+(p.slug||'draft')+'/'
      const doc=await render(p.body[lang]||'')
      pages.set(base,doc.ids)
      if(current&&p!==current)continue
      if(current)html[lang]=doc.html
      articles.push({base,doc,lang,p})
    }
  }
  const file=url=>{
    const pub=path.resolve(dir,'public')
    const name=path.resolve(pub,'.'+url)
    return name.startsWith(pub+path.sep)&&fs.statSync(name,{throwIfNoEntry:false})?.isFile()
  }
  if(!current){
    for(const b of books)if(b.slug&&!slugs.has(b.slug))add('书架 · '+b.title[0],b.slug,'关联手记已不存在，前台已隐藏入口')
    if(settings.featured&&!slugs.has(settings.featured))add('首页精选',settings.featured,'手记已不存在，已改用最新文章')
    for(const pic of pictures)if(!file('/'+pic.id+'.webp'))add('影集',pic.id,'缺少照片')
  }
  for(const p of current?[current]:posts){
    const where=p.title.zh||p.slug||'当前文章'
    if(p.related&&(!slugs.has(p.related)||p.related===p.slug))add(where,p.related,'关联手记不可用',p.slug)
    if(p.image&&!file('/'+p.image+'.webp'))add(where,p.image,'找不到封面',p.slug)
  }
  for(const {base,doc,lang,p} of articles){
    const where=(p.title[lang]||p.slug||'当前文章')+' · '+lang.toUpperCase()
    for(const href of new Set(doc.links)){
      try{
        if(!href.trim())throw Error()
        const url=new URL(href,host+base)
        if(['mailto:','tel:','data:'].includes(url.protocol))continue
        if(!['http:','https:'].includes(url.protocol))throw Error()
        if(url.origin!==host)continue
        const target=decodeURIComponent(url.pathname)
        const page=pages.get(target)||pages.get(target+'/')
        if(!page&&!file(target))add(where,href,'站内页面或文件不存在',p.slug)
        else if(page&&url.hash&&!page.has(decodeURIComponent(url.hash.slice(1))))add(where,href,'找不到目标段落',p.slug)
      }catch{add(where,href,'链接格式无效',p.slug)}
    }
  }
  return {issues,html}
}

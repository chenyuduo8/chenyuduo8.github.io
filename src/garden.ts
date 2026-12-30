import books from './data/books.json'
import pictures from './data/pictures.json'
import profile from './data/profile.json'
import site from './data/site.json'
export {asset,tracks,album} from './music'
export {books,pictures,profile,site}
export const sections = {
  '':['首页','Home'], journal:['手记','Journal'], gallery:['影集','Gallery'],
  books:['书架','Books'], music:['音乐','Music'], about:['关于','About'], contact:['联系我','Contact']
}
export const categories={
  essay:['随笔','Essays'], reading:['读书笔记','Reading'], travel:['旅行','Travel'],
  ideas:['知识管理','Knowledge'], life:['生活','Life']
}
export const formats={essay:['长文','Essay'],note:['短笺','Note'],reading:['阅读','Reading'],photo:['影像随笔','Photo essay']}
interface Entry {frontmatter:{format?:keyof typeof formats;date:string;kind:keyof typeof categories;image:string;title:string;related?:string;sample?:boolean}; Content:any}
const files=import.meta.glob<Entry>('./posts/*.md',{eager:true})
const raw=import.meta.glob<string>('./posts/*.md',{eager:true,query:'?raw',import:'default'})
function plain(md:string){
 return md.replace(/^---[\s\S]*?---/,'')
  .replace(/!\[[^\]]*\]\([^)]*\)/g,'')
  .replace(/\[([^\]]*)\]\([^)]*\)/g,'$1')
  .replace(/^#{1,6}\s+/gm,'')
  .replace(/^>\s?/gm,'')
  .replace(/[*_`~]/g,'')
  .replace(/\s+/g,' ').trim()
}
function excerpt(md:string,lang:string){
 const text=plain(md)
 if(lang==='zh'){
  const chars=[...text]
  return chars.length>96?chars.slice(0,96).join('')+'…':text
 }
 if(text.length<=156)return text
 return text.slice(0,156).replace(/\s+\S*$/,'')+'…'
}
function minutes(md:string){
 const text=plain(md)
 const cjk=(text.match(/[\u3400-\u9fff]/g)||[]).length
 const words=(text.replace(/[\u3400-\u9fff]/g,' ').match(/[A-Za-z0-9’']+/g)||[]).length
 return Math.max(1,Math.round(cjk/300+words/200))
}
export function posts(lang:string){
 return Object.entries(files).filter(([key])=>key.endsWith('.'+lang+'.md')).map(([key,m])=>{
  const source=raw[key]||''
  const {kind,format}=m.frontmatter
  return {...m.frontmatter,format:format??(kind==='reading'?'reading':'essay'),Content:m.Content,slug:key.split('/').pop()!.split('.')[0],excerpt:excerpt(source,lang),minutes:minutes(source)}
 }).sort((a,b)=>b.date.localeCompare(a.date))
}

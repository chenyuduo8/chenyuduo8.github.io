import {navigate} from 'astro:transitions/client'
import {tracks,asset} from './music'
import {setupMail} from './mail'
const $ = <T extends HTMLElement=HTMLElement>(s:string)=>document.querySelector<T>(s)
const all = (s:string)=>Array.from(document.querySelectorAll<HTMLElement>(s))
const english=()=>document.body.dataset.lang==='en'
const tr=(z:string,e:string)=>english()?e:z
const get=(key:string)=>{try{return localStorage.getItem(key)}catch{return null}}
const set=(k:string,v:string)=>{try{localStorage.setItem(k,v)}catch{}}
const system=matchMedia('(prefers-color-scheme: dark)')
let timer=0
function applyTheme(theme:string){
 const root=document.documentElement
 root.classList.add('switching')
 root.dataset.theme=theme
 clearTimeout(timer)
 timer=window.setTimeout(()=>root.classList.remove('switching'),500)
 $('#theme')?.setAttribute('aria-pressed',String(theme==='dark'))
}
system.addEventListener('change',()=>{if(!get('theme')) applyTheme(system.matches?'dark':'light')})
document.addEventListener('astro:before-swap',e=>{
 e.newDocument.documentElement.dataset.theme=document.documentElement.dataset.theme!
})
function closeMenu(){
 $('header')?.classList.remove('open')
 $('#menu')?.setAttribute('aria-expanded','false')
}
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()})
document.addEventListener('click',e=>{if(!(e.target as Element).closest('header'))closeMenu()})
function readingMark(){
 const blocks=all('.prose > *,[data-anchor]:not([hidden]),.heading,.album,#machine,.hero')
 const block=blocks.find(x=>x.getBoundingClientRect().bottom>100)
 const y=window.scrollY
 const top=block?.getBoundingClientRect().top || 0
 return {y,index:blocks.indexOf(block!),top,key:block?.dataset.anchor}
}
let mark:ReturnType<typeof readingMark>|undefined
let category='',query='',picture=-1
function setupFilters(){
 const search=$<HTMLInputElement>('[type=search]')
 if(!search)return
 function update(){
   let hits=0
   all('.entry').forEach(a=>{
    a.hidden=!!((category&&a.dataset.kind!==category)||!a.textContent!.toLowerCase().includes(query.toLowerCase().trim()))
    if(!a.hidden)hits++
   })
   $('#no-results')!.hidden=hits!==0
   all('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===category)))
 }
 search.value=query
 search.oninput=()=>{query=search.value;update()}
 all('[data-filter]').forEach(b=>b.onclick=()=>{category=b.dataset.filter!;update()})
 update()
}
function setupBackgrounds(){
 const frame=$('.painting')
 if(!frame)return
 const art:{id:string,label:string,src:string,srcset:string,avif:string,position:string}[]=JSON.parse(frame.dataset.art!)
 const caption=$('.art-name')!
 let active=frame.querySelector('img')!,index=0,request=0
 async function show(n:number){
   index=(n+art.length)%art.length
   const item=art[index],current=++request
   if(item.id!==active.dataset.id){
     const next=new Image()
     const picture=document.createElement('picture')
     if(item.avif){
       const source=document.createElement('source')
       source.type='image/avif'
       source.media='(max-width: 2300px)'
       source.sizes=active.sizes
       source.srcset=item.avif
       picture.append(source)
     }
     picture.append(next)
     next.dataset.id=item.id
     next.alt=item.label
     next.style.objectPosition=item.position
     next.sizes=active.sizes
     next.srcset=item.srcset
     next.src=item.src
     try{await next.decode()}catch{
       if(current===request){
         index=art.findIndex(a=>a.id===active.dataset.id)
         caption.textContent=tr('图片加载失败，请重试','Image unavailable. Try again.')
       }
       return
     }
     if(current!==request||!frame!.isConnected)return
     const old=active.parentElement!
     active.alt=''
     frame!.append(picture)
     active=next
     if(matchMedia('(prefers-reduced-motion: reduce)').matches)old.remove()
     else next.animate([{opacity:0},{opacity:1}],{duration:420,easing:'ease-out'}).onfinish=()=>old.remove()
   }
   caption.textContent=item.label
   set('garden-art',item.id)
 }
 const saved=art.findIndex(a=>a.id===get('garden-art'))
 if(saved>0)void show(saved)
 const controls=$('.art-controls')
 if(!controls)return
 all('.art-controls button').forEach(b=>b.onclick=()=>void show(index+Number(b.dataset.step)))
 controls.onkeydown=e=>{
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
     e.preventDefault()
     void show(index+(e.key==='ArrowRight'?1:-1))
   }
 }
}
function setupGallery(){
 const dialog=$<HTMLDialogElement>('#viewer')
 if(!dialog){picture=-1;return}
 const tiles=all('.tile')
 function show(n:number){
  picture=(n+tiles.length)%tiles.length
  const image=tiles[picture].querySelector('img')!
  const target=$<HTMLImageElement>('#viewer img')!
  target.src=image.src;target.alt=image.alt
  $('#viewer span')!.textContent=image.alt
  const counter=$('.viewer-count')
  if(counter)counter.textContent=(picture+1)+' / '+tiles.length
  if(!dialog!.open) dialog!.showModal()
 }
 tiles.forEach((b,n)=>b.onclick=()=>show(n))
 $('.previous')!.onclick=()=>show(picture-1)
 $('.next')!.onclick=()=>show(picture+1)
 $('.close')!.onclick=()=>dialog.close()
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 dialog.onclose=()=>{
  picture=-1
  if(tiles.some(tile=>location.hash==='#'+tile.id))history.replaceState(history.state,'',location.pathname+location.search)
 }
 dialog.onkeydown=e=>{
  if(e.key==='ArrowRight')show(picture+1)
  if(e.key==='ArrowLeft')show(picture-1)
 }
 const target=tiles.findIndex(tile=>location.hash==='#'+tile.id)
 if(target>=0)show(target)
 else if(picture!==-1)show(picture)
}
const audio=$<HTMLAudioElement>('#audio')!
audio.volume=.58
let current=0,failed=false
function readingProgress(){
 const bar=$('.read-progress i')
 if(!bar)return
 const prose=$('.prose')
 const end=prose?prose.getBoundingClientRect().bottom+scrollY-innerHeight*.55:0
 bar.style.transform='scaleX('+(end>0?Math.min(1,Math.max(0,scrollY/end)):0)+')'
}
function position(){
 document.body.classList.toggle('scrolled',scrollY>25)
 readingProgress()
 const floating=$('aside.floating')
 if(floating)floating.hidden=audio.paused||!!($('.hero .player')&&$('.hero .player')!.getBoundingClientRect().bottom>65)
}
addEventListener('scroll',position,{passive:true})
function progress(){
 const bar=$<HTMLInputElement>('.progress input')
 if(!bar)return
 const format=(n:number)=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
 bar.value=String(audio.duration?1000*audio.currentTime/audio.duration:0)
 bar.previousElementSibling!.textContent=format(audio.currentTime)
 bar.nextElementSibling!.textContent=audio.duration?format(audio.duration):tracks[current].time
}
function refresh(){
 const t=tracks[current]
 document.body.classList.toggle('playing',!audio.paused)
 all('[data-track]').forEach((b,k)=>{
   b.classList.toggle('selected',current===k)
   b.setAttribute('aria-pressed',String(k===current&&!audio.paused))
 })
 all('.player [data-title]').forEach(n=>n.textContent=t.title[+english()])
 all('.player [data-number]').forEach(n=>n.textContent='BWV '+t.id)
 all('[data-action=toggle]').forEach(b=>b.setAttribute('aria-label',audio.paused?tr('播放','Play'):tr('暂停','Pause')))
 all('.audio-error').forEach(n=>n.textContent=failed?tr('播放失败，请重试。','Playback failed. Please try again.'):'')
 position();progress()
}
function play(k:number){
 if(k!==current||audio.error){
  current=(k+tracks.length)%tracks.length
  audio.src=asset('bwv'+tracks[current].id+'.mp3')
 }
 failed=false
 audio.play().catch(e=>{if(e.name!=='AbortError'){failed=true;refresh()}})
 refresh()
}
audio.onended=()=>play(current+1)
audio.onplay=audio.onpause=refresh
audio.ontimeupdate=audio.onloadedmetadata=progress
function setup(){
 const theme=$('#theme')!
 theme.setAttribute('aria-pressed',String(document.documentElement.dataset.theme==='dark'))
 theme.onclick=()=>{
  const value=document.documentElement.dataset.theme==='dark'?'light':'dark'
  set('theme',value);applyTheme(value)
 }
 $('#menu')!.onclick=()=>$('#menu')!.setAttribute('aria-expanded',String($('header')!.classList.toggle('open')))
 const toggle=$<HTMLAnchorElement>('#lang')!
 toggle.onclick=e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
  e.preventDefault()
  mark=readingMark()
  set('lang',english()?'zh':'en')
  void navigate(toggle.href+location.hash,{history:'replace'})
 }
 setupBackgrounds();setupFilters();setupGallery();setupMail(english())
 all('[data-action]').forEach(b=>b.onclick=()=>{
   const action=b.dataset.action
   if(action==='toggle'&&!audio.paused)audio.pause()
   else play(current+(action==='prev'?-1:action==='next'?1:0))
 })
 all('[data-track]').forEach((b,k)=>b.onclick=()=>current===k&&!audio.paused?audio.pause():play(k))
 const bar=$<HTMLInputElement>('.progress input')
 if(bar)bar.oninput=()=>{if(audio.duration)audio.currentTime=Number(bar.value)/1000*audio.duration}
 refresh()
 if(mark){
  const saved=mark
  mark=undefined
  const blocks=all('.prose > *,[data-anchor]:not([hidden]),.heading,.album,#machine,.hero')
  const anchor=saved.key?blocks.find(b=>b.dataset.anchor===saved.key):blocks[saved.index]
  const restore=()=>scrollTo(0,saved.y>0&&anchor?scrollY+anchor.getBoundingClientRect().top-saved.top:saved.y)
  restore()
  document.fonts.ready.then(()=>{if(anchor?.isConnected)restore()})
 }
}
document.addEventListener('astro:page-load',setup)

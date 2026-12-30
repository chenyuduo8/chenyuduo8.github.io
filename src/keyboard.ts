import {arm, isMuted, prepareSounds, setMuted, sound} from './machine-audio'

type Field = HTMLInputElement | HTMLTextAreaElement
type Key = HTMLButtonElement
const keyboards=new WeakMap<HTMLFormElement,(english:boolean)=>void>()

export function setupKeyboard(form:HTMLFormElement,en:boolean){
  void prepareSounds()
  // The form persists across Astro translations. Bind the physical keys only once.
  const existing=keyboards.get(form)
  if(existing){existing(en);return}
  const fields=[...form.querySelectorAll<Field>('.sheet input, .sheet textarea')]
  const [name,email,message]=fields
  const keys=[...form.querySelectorAll<Key>('[data-key]')]
  const speaker=form.querySelector<Key>('.sound')!
  const keyboard=form.querySelector<HTMLElement>('.keyboard')!
  const byKey=(key:string)=>keys.find(k=>k.dataset.key===key)!
  let active=message,shift=false,numbers=false,english=en
  const timers=new Map<Key,number>()
  const translate=(zh:string,en:string)=>english?en:zh
  function sync(eng:boolean){
    english=eng
    const labels:Record<string,string>={
      Shift:translate('大写','Uppercase'),Backspace:translate('退格','Backspace'),
      Enter:translate('换行或下一栏','Return or next field'),Space:translate('空格','Space'),
      numbers:numbers?translate('字母','Letters'):translate('数字和符号','Numbers and symbols')
    }
    for(const key of keys){
      const id=key.dataset.key!
      if(labels[id])key.setAttribute('aria-label',labels[id])
      if(key.dataset.symbol)key.textContent=numbers?key.dataset.symbol:id.toUpperCase()
    }
    byKey('Shift').setAttribute('aria-pressed',String(shift))
    byKey('Shift').disabled=numbers
    byKey('numbers').textContent=numbers?'ABC':'123'
    byKey('numbers').setAttribute('aria-pressed',String(numbers))
    speaker.disabled=false
    speaker.setAttribute('aria-pressed',String(!isMuted()))
    speaker.title=isMuted()?translate('开启机械音效','Enable mechanical sounds'):translate('关闭机械音效','Mute mechanical sounds')
    speaker.setAttribute('aria-label',speaker.title)
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const housing=form.querySelector<HTMLElement>('.housing')!
  let recoil:Animation|undefined
  function strike(button:Key|undefined,id:string){
    if(button){
      clearTimeout(timers.get(button))
      button.classList.add('pressed')
      timers.set(button,window.setTimeout(()=>button.classList.remove('pressed'),93))
    }
    if(!reduced.matches&&id!=='button'){
      recoil?.cancel()
      const enter=id==='Enter'
      recoil=housing.animate([
        {translate:'0 0'}, {translate:enter?'-1.1px 0.8px':'0 .56px'},
        {translate:enter?'.6px -.25px':'0 -.18px'}, {translate:'0 0'}
      ],{duration:enter?145:80,easing:'ease-out'})
      if(!isMuted()&&matchMedia('(pointer:coarse)').matches&&navigator.userActivation?.isActive)navigator.vibrate?.(enter?12:5)
    }
    sound(id==='Space'?'space':id==='Backspace'?'erase':id==='Enter'?'return':id==='button'?'switch':'tap')
  }
  const carriage=form.querySelector<HTMLElement>('.scale i')!
  const measure=document.createElement('canvas').getContext('2d')
  function align(){
    if(!measure)return
    const f=active
    const part=f.value.slice(0,f.selectionStart??f.value.length).split('\n').pop()!
    const css=getComputedStyle(f)
    measure.font=css.fontSize+' '+css.fontFamily
    const line=f.clientWidth||1
    const width=measure.measureText(part).width
    const offset=f===message?width%line:Math.min(width,line)
    const rect=f.getBoundingClientRect(),rail=carriage.parentElement!.getBoundingClientRect()
    carriage.style.left=Math.min(95,Math.max(5,(rect.left-rail.left+offset)*100/rail.width))+'%'
  }
  function advance(f:Field){
    active=f===name?email:message
    active.focus({preventScroll:true})
    align()
  }
  function edit(key:Key){
    const id=key.dataset.key!
    if(id==='numbers'||id==='Shift'){
      if(id==='numbers'){numbers=!numbers;shift=false}
      else shift=!shift
      sync(english)
      return
    }
    const f=active
    if(id==='Enter'&&f!==message){advance(f);return}
    let a=f.selectionStart??f.value.length
    const b=f.selectionEnd??a
    let text=numbers&&key.dataset.symbol?key.dataset.symbol:shift?id.toUpperCase():id
    if(id==='Backspace'){
      text=''
      if(a===b&&a>0){
        const before=f.value.slice(0,a)
        const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter():null
        a=segmenter?segmenter.segment(before).containing(a-1)!.index:a-1
      }
    }
    if(id==='Space')text=' '
    if(id==='Enter')text='\n'
    if(f.value.length-(b-a)+text.length>f.maxLength)return
    // Avoid opening the phone's native keyboard when using the on-screen one.
    if(!matchMedia('(pointer: coarse)').matches)f.focus({preventScroll:true})
    f.setRangeText(text,a,b,'end')
    if(f===message&&f.selectionEnd===f.value.length)f.scrollTop=f.scrollHeight
    f.dispatchEvent(new InputEvent('input',{bubbles:true,inputType:id==='Backspace'?'deleteContentBackward':'insertText',data:text}))
    align()
  }
  let lastPhysical=-Infinity
  for(const field of fields){
    field.addEventListener('focus',()=>{active=field;align()})
    field.addEventListener('click',align)
    field.addEventListener('keyup',align)
    field.addEventListener('keydown',e=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return
      const code=e.code
      const id=code.startsWith('Key')?code.slice(3).toLowerCase():code.startsWith('Shift')?'Shift':
        e.key===' '?'Space':e.key==='Delete'?'Backspace':e.key
      if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229&&field!==message){
        e.preventDefault()
        advance(field)
      }
      if(id.length!==1&&!['Shift','Enter','Backspace','Space'].includes(id))return
      arm()
      lastPhysical=performance.now()
      const match=keys.find(k=>numbers&&k.dataset.symbol?k.dataset.symbol===id:k.dataset.key===id)
      strike(match||byKey('numbers'),id)
    })
    field.addEventListener('input',event=>{
      align()
      // Mobile keyboards sometimes send only input events, or an unidentified key.
      if(!event.isTrusted||performance.now()-lastPhysical<64)return
      const e=event as InputEvent
      const id=e.inputType.startsWith('delete')?'Backspace':e.inputType==='insertLineBreak'?'Enter':e.data===' '?'Space':e.data?.toLowerCase()||''
      strike(byKey(id)||byKey('Space'),id)
    })
  }
  form.addEventListener('pointerdown',e=>{
    arm()
    if((e.target as Element).closest('[data-key]'))e.preventDefault()
  })
  keyboard.addEventListener('mousedown',e=>{
    if((e.target as Element).closest('[data-key]'))e.preventDefault()
  })
  form.addEventListener('click',e=>{
    const button=(e.target as Element).closest<Key>('button')
    if(!button||button.disabled)return
    if(button===speaker){setMuted(!isMuted());sync(english)}
    arm()
    strike(button,button.dataset.key||'button')
    if(button.dataset.key)edit(button)
  },true)
  form.addEventListener('reset',()=>requestAnimationFrame(align))
  keyboards.set(form,sync)
  sync(english)
  requestAnimationFrame(align)
}

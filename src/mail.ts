import {setupKeyboard} from './keyboard'
import {arm,sound} from './machine-audio'
type State='ready'|'busy'|'done'|'error'
const messages={
 name:['请填写你的名字。','Please enter your name.'],
 email:['请填写有效的邮箱。','Enter a valid email address.'],
 message:['请写下想说的话。','Please write a message.'],
 limit:['发送次数已达上限，请稍后再试。','Too many messages. Please try later.'],
 invalid:['服务未接收信件，请检查内容和邮箱。','Please check your email and message.'],
 network:['无法确认发送结果，请稍后再试。','Delivery unconfirmed. Try again later.']
}
const wait=(delay:number)=>new Promise(resolve=>setTimeout(resolve,delay))
export function setupMail(en:boolean){
 const form=document.querySelector<HTMLFormElement>('#machine')
 if(!form)return
 const find=<T extends HTMLElement=HTMLElement>(s:string)=>form.querySelector<T>(s)!
 const send=find<HTMLButtonElement>('.send'),clear=find<HTMLButtonElement>('.clear')
 const sheet=find('.sheet'),slip=find('.slip')
 const endpoint=form.dataset.endpoint
 const tr=(zh:string,eng:string)=>en?eng:zh
 const name=find<HTMLInputElement>('[name=name]'),email=find<HTMLInputElement>('[name=email]'),message=find<HTMLTextAreaElement>('textarea')
 const fieldNames=[tr('署名','Name'),tr('邮箱','Email'),tr('想对我说些什么？','What’s on your mind?')]
 find('[data-field=name]').textContent=fieldNames[0]
 find('[data-field=email]').textContent=fieldNames[1]
 message.placeholder=fieldNames[2];message.setAttribute('aria-label',fieldNames[2])
 const render=(state:State,error='' as keyof typeof messages|'')=>{
  form.dataset.state=state;form.dataset.error=error
  const done=state==='done',busy=state==='busy'
  sheet.inert=busy||done
  form.querySelectorAll<HTMLButtonElement>('[data-key]').forEach(key=>{
   key.disabled=busy||done||(key.dataset.key==='Shift'&&find('[data-key=numbers]').getAttribute('aria-pressed')==='true')
  })
  slip.setAttribute('aria-hidden',String(!done))
  send.disabled=busy;clear.disabled=busy;clear.hidden=done
  send.textContent=done?tr('再写一封','Write again'):endpoint?tr('发送','Send'):tr('试印','Test print')
  clear.textContent=tr('清空','Clear')
  find('.status span').textContent={
   ready:tr('就绪','Ready'),busy:endpoint?tr('发送中','Sending'):tr('试印中','Printing'),error:tr('请检查','Check letter'),done:endpoint?tr('已提交','Accepted'):tr('试印完成','Test complete')
  }[state]
  find('#error').textContent=error?messages[error][+en]:''
  find('.slip strong').textContent=done?(endpoint?tr('信件已提交','Message accepted'):tr('试印回执','Test receipt')):''
  find('.slip p').textContent=done?(endpoint?tr('谢谢你的来信。','Thank you for writing.'):tr('未发送任何邮件','No email sent')):''
  const date=find<HTMLTimeElement>('.slip time')
  date.dateTime=done?slip.dataset.issued!:''
  date.textContent=done?new Date(date.dateTime).toLocaleString(en?'en-GB':'zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}):''
  find('.receipt-no').textContent=done?tr('编号 ','No. ')+slip.dataset.receiptNumber:''
 }
 // Keep the same physical form and request when switching languages.
 const host=form as HTMLFormElement & {paint:typeof render}
 setupKeyboard(form,en)
 host.paint=render
 render(form.dataset.state as State,form.dataset.error as keyof typeof messages)
 clear.onclick=()=>{
  if((name.value||email.value||message.value)&&!confirm(tr('确定清空这封信吗？','Clear this letter?')))return
  form.reset();render('ready');name.focus()
 }
 form.oninput=()=>{if(form.dataset.state==='error')render('ready')}
 form.onsubmit=async e=>{
  e.preventDefault()
  if(form.dataset.state==='busy')return
  arm()
  if(form.dataset.state==='done'){
   sound('eject')
   if(endpoint)form.reset()
   render('ready');name.focus({preventScroll:true});return
  }
  const check=document.createElement('input')
  check.type='email'
  check.value=email.value.trim()
  for(const field of [name,email,message]){
   if(!field.value.trim()||!field.validity.valid||(field===email&&!check.validity.valid)){
    render('error',field.name as keyof typeof messages);field.focus();return
   }
  }
  email.value=check.value
  render('busy')
  sound('feed')
  const rolled=wait(matchMedia('(prefers-reduced-motion: reduce)').matches?0:920)
  let error:keyof typeof messages|''=''
  if(endpoint){
   const ctrl=new AbortController()
   const timeout=setTimeout(()=>ctrl.abort(),20000)
   try{
    const r=await fetch(endpoint,{method:'POST',body:new FormData(form),headers:{Accept:'application/json'},signal:ctrl.signal})
    if(!r.ok)error=r.status===429?'limit':r.status===422?'invalid':'network'
    else {
     const response=await r.json()
     if(response.ok===false||response.error||response.errors?.length||!(response.ok||response.next))error='network'
    }
   }catch{error='network'}finally{clearTimeout(timeout)}
  }
  await rolled
  if(!error){
   // A local souvenir number, unrelated to the visitor's identity or provider.
   slip.dataset.issued=new Date().toISOString()
   const serial=crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase().padStart(7,'0')
   slip.dataset.receiptNumber=(endpoint?'EG-':'TEST-')+serial
  }
  if(form.isConnected)sound(error?'eject':'receipt')
  host.paint(error?'error':'done',error)
 }
 form.inert=false
}

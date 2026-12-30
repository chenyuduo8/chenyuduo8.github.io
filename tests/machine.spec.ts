import {test, expect} from '@playwright/test'

test.beforeEach(async({page})=>{
  await page.route('https://formspree.io/**',route=>route.abort())
})

test('virtual typing, selection, shift, numbers, editing and return',async({page:p})=>{
  await p.goto('/zh/contact/')
  const key=(id:string)=>p.locator('[data-key="'+id+'"]')
  const name=p.locator('[name=name]'),email=p.locator('[name=email]'),body=p.locator('textarea')
  await name.click()
  for(const id of ['Shift','c','Shift','o','s','Enter','a','numbers','q','numbers','@','b','.','c','o','Enter'])await key(id).click()
  await expect(name).toHaveValue('Cos')
  await expect(email).toHaveValue('a1@b.co')
  await expect(body).toBeFocused()
  await body.fill('花园🍃')
  for(const id of ['Backspace','Space','a','Enter','b'])await key(id).click()
  await expect(body).toHaveValue('花园 a\nb')
  await body.evaluate(el=>(el as HTMLTextAreaElement).setSelectionRange(0,2))
  await key('z').click()
  await expect(body).toHaveValue('z a\nb')
  await p.click('#lang')
  await expect(p.locator('.sound')).toHaveAccessibleName('Mute mechanical sounds')
  await expect(body).toHaveValue('z a\nb')
  await key('c').click()
  await expect(body).toHaveValue('zc a\nb')
  await email.fill('invalid')
  await p.click('.send')
  await expect(p.locator('#error')).toContainText('valid email')
})

test('hardware keys animate and produce audio only with the sound switch on',async({page:p})=>{
  await p.addInitScript(()=>{
    const connect=AudioNode.prototype.connect
    AudioNode.prototype.connect=function(dest:AudioNode,...args:any[]){
      if(dest instanceof AudioDestinationNode){
        const analyser=this.context.createAnalyser()
        analyser.fftSize=4096
        const samples=new Float32Array(analyser.fftSize)
        connect.call(this,analyser)
        ;(window as any).peak=0
        setInterval(()=>{
          analyser.getFloatTimeDomainData(samples)
          ;(window as any).peak=Math.max((window as any).peak,...samples)
        },12)
      }
      return Reflect.apply(connect,this,[dest,...args])
    } as typeof connect
  })
  await p.goto('/zh/contact/')
  const peak=()=>p.evaluate(()=>(window as any).peak)
  await p.click('textarea')
  await p.keyboard.down('h')
  expect(await p.locator('[data-key=h]').evaluate(k=>k.classList.contains('pressed'))).toBe(true)
  await p.keyboard.up('h')
  await expect.poll(peak).toBeGreaterThan(.005)
  expect(await peak()).toBeLessThan(1)
  await expect(p.locator('[data-key=h]')).not.toHaveClass(/pressed/)
  await p.click('.sound')
  await expect(p.locator('.sound')).toHaveAttribute('aria-pressed','false')
  await p.waitForTimeout(220)
  await p.evaluate(()=>(window as any).peak=0)
  await p.locator('textarea').pressSequentially('ello')
  await p.waitForTimeout(150)
  expect(await peak()).toBe(0)
  await expect(p.locator('textarea')).toHaveValue('hello')
  await p.reload()
  await expect(p.locator('.sound')).toHaveAccessibleName('开启机械音效')
})

test('mechanical strokes vary, with a separate carriage on return',async({page:p})=>{
  await p.addInitScript(()=>{
    const start=AudioBufferSourceNode.prototype.start
    const notes:number[]=(window as any).strikes=[]
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer && this.buffer.duration>1.8)notes.push(args[1] || 0)
      return Reflect.apply(start,this,args)
    }
  })
  await p.goto('/zh/contact/')
  await p.locator('textarea').click()
  const hits=()=>p.evaluate(()=>(window as any).strikes)
  await expect.poll(async()=>{await p.keyboard.press('a');return (await hits()).length}).toBeGreaterThan(0)
  await p.keyboard.press('a')
  const strokes=await hits()
  expect(strokes.at(-1)).not.toEqual(strokes.at(-2))
  await p.keyboard.press('Enter')
  expect((await hits()).at(-1)).toBeCloseTo(1.2)
})

test('Chinese composing Enter stays in the field and a committed character is inserted once',async({page:p})=>{
  await p.goto('/zh/contact/')
  const field=p.locator('[name=name]')
  await field.click()
  await field.dispatchEvent('keydown',{key:'Enter',code:'Enter',isComposing:true})
  await expect(field).toBeFocused()
  await p.keyboard.insertText('花园')
  await expect(field).toHaveValue('花园')
  await field.press('Enter')
  await expect(p.locator('[name=email]')).toBeFocused()
})

test('touch keyboard edits the letter, locks while rolling, then accepts new input',async({browser})=>{
  const p=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:375,height:812}})
  await p.route('https://formspree.io/**',route=>route.abort())
  await p.route('**/zh/contact/',async route=>{
    const response=await route.fetch()
    await route.fulfill({response,body:(await response.text()).replace(/data-endpoint="[^"]*"/,'data-endpoint=""')})
  })
  await p.goto('http://127.0.0.1:4322/zh/contact/')
  const letter=p.locator('[data-key=a]')
  await letter.tap()
  await expect(p.locator('textarea')).toHaveValue('a')
  await p.fill('[name=name]','Test')
  await p.fill('[name=email]','contact@example.com')
  await p.tap('.send')
  await expect(letter).toBeDisabled()
  await expect(p.locator('#machine')).toHaveAttribute('data-state','done')
  await expect(letter).toBeDisabled()
  await p.tap('.send')
  await expect(letter).toBeEnabled()
  await p.context().close()
})

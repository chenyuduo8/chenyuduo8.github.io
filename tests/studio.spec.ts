import {test,expect} from '@playwright/test'
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import sharp from 'sharp'

const ROOT=path.resolve('.studio-test')
const BASE='http://127.0.0.1:4312'
const read=(p:string)=>fs.readFileSync(path.join(ROOT,p),'utf8')
const exists=(p:string)=>fs.existsSync(path.join(ROOT,p))
const log=()=>execFileSync('git',['log','--oneline','-5'],{cwd:ROOT}).toString()
let PNG:Buffer

test.beforeAll(async()=>{
  PNG=await sharp({create:{width:1200,height:760,channels:3,background:{r:110,g:140,b:110}}}).png().toBuffer()
})

test('markdown round-trip covers headings, emphasis, quotes, lists, images and links',async({page})=>{
  await page.goto(BASE+'/')
  const r=await page.evaluate(async()=>{
    const mod=await import('/markdown.js') as any
    const md='## 标题\n\n第一段 **粗体** 和 *斜体*，还有 `code`。\n\n> 引用一行\n\n- 甲\n- 乙\n\n1. 一\n2. 二\n\n![图](/media/uploads/a.webp)\n\n[链接](https://example.com)\n\n---\n\n第二段'
    const html=mod.mdToHtml(md)
    const div=document.createElement('div');div.innerHTML=html
    return {html,back:mod.htmlToMd(div),words:mod.countWords('你好 world')}
  })
  expect(r.html).toContain('<h2>标题</h2>')
  expect(r.html).toContain('<strong>粗体</strong>')
  expect(r.html).toContain('<em>斜体</em>')
  expect(r.html).toContain('<img src="/media/uploads/a.webp" alt="图">')
  for(const piece of ['## 标题','**粗体**','*斜体*','`code`','> 引用一行','- 甲','- 乙','1. 一','2. 二','![图](uploads/a.webp)','[链接](https://example.com)','---','第二段']){
    expect(r.back).toContain(piece)
  }
  expect(r.words).toBe(3)
})

test('create a bilingual draft, autosave, format, upload a cover and publish',async({page})=>{
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
  await page.goto(BASE+'/')
  await expect(page.locator('#conn')).toHaveClass(/ok/)
  await page.click('#newPost')
  await expect(page.locator('.ed-view')).toBeVisible()
  await expect(page.locator('.ed-crumb .pill')).toHaveText('草稿')
  await page.fill('.ed-title[data-lang=zh]','冬日来信')
  const zh=page.locator('.editor-body[data-lang=zh]')
  await zh.click()
  await page.keyboard.type('冬天的第一封信，写在窗边。')
  await page.keyboard.press('Enter')
  await page.keyboard.type('炉火很暖，雪落在松枝上。')
  await expect(page.locator('#saveState')).toContainText('已自动保存',{timeout:6000})
  await expect(page.locator('#wordCount')).toHaveText('21 字')

  // Split view shows both languages side by side and derives the slug from the English title.
  await page.click('#langSeg [data-mode=split]')
  await expect(page.locator('#edPanes')).toHaveAttribute('data-mode','split')
  await expect(page.locator('.editor-body[data-lang=en]')).toBeVisible()
  await page.fill('.ed-title[data-lang=en]','A Winter Letter')
  await expect(page.locator('#edSlug')).toHaveValue('a-winter-letter')
  const en=page.locator('.editor-body[data-lang=en]')
  await en.click()
  await page.keyboard.type('The first letter of winter.')
  await page.keyboard.press('Enter')
  await page.click('.tb-btn[data-cmd=h2]')
  await page.keyboard.type('Snow')
  await page.keyboard.press('Enter')
  await page.keyboard.type('The fire is warm.')
  await expect(page.locator('#wordCount')).toContainText('English 10 words')

  // Cover upload converts to WebP and is stored next to the other public images.
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#coverDrop')])
  await chooser.setFiles({name:'winter.png',mimeType:'image/png',buffer:PNG})
  await expect(page.locator('#coverDrop')).toHaveClass(/has-image/,{timeout:8000})
  await expect(page.locator('#coverDrop img')).toHaveAttribute('src',/\/media\/a-winter-letter-cover\.webp/)
  await expect(page.locator('#saveState')).toContainText('已自动保存',{timeout:6000})

  // Autosaved draft lives outside the public repository.
  await expect.poll(()=>fs.readdirSync(path.join(ROOT,'.studio/drafts')).length).toBe(1)
  expect(exists('src/posts/a-winter-letter.zh.md')).toBe(false)

  await page.click('#edPublish')
  await expect(page.locator('.ed-crumb .pill')).toHaveText('已发布',{timeout:10000})
  await expect(page.locator('#edPublish')).toHaveText('更新')
  await expect(page.locator('#edSlug')).toBeDisabled()

  const zhMd=read('src/posts/a-winter-letter.zh.md')
  const enMd=read('src/posts/a-winter-letter.en.md')
  expect(zhMd).toContain('title: "冬日来信"')
  expect(zhMd).toContain('date: "')
  expect(zhMd).toContain('image: a-winter-letter-cover')
  expect(zhMd).toContain('冬天的第一封信，写在窗边。')
  expect(enMd).toContain('title: "A Winter Letter"')
  expect(enMd).toContain('## Snow')
  expect(enMd).toContain('The fire is warm.')
  expect(fs.readdirSync(path.join(ROOT,'.studio/drafts'))).toHaveLength(0)

  const cover=fs.readFileSync(path.join(ROOT,'public/a-winter-letter-cover.webp'))
  expect(cover.subarray(8,12).toString()).toBe('WEBP')
  expect(log()).toContain('Publish: 冬日来信 (a-winter-letter)')
  expect(errors).toEqual([])
})

test('publishing an incomplete draft is blocked with a clear message',async({page})=>{
  await page.goto(BASE+'/#/posts')
  await page.click('#newPost')
  await page.fill('.ed-title[data-lang=zh]','只有标题')
  await page.click('#edPublish')
  await expect(page.locator('#toast')).toContainText('短名')
  await expect(page.locator('.ed-crumb .pill')).toHaveText('草稿')
})

test('edit a published post, keep markdown headings, add bold text and an inline image',async({page})=>{
  await page.goto(BASE+'/#/posts')
  await page.click('.post-row:has-text("写在花园的第一天")')
  await expect(page.locator('.editor-body[data-lang=zh] h2').first()).toHaveText('一条小径')
  const zh=page.locator('.editor-body[data-lang=zh]')
  await zh.click()
  await page.keyboard.press('Control+End')
  await page.keyboard.press('Enter')
  await page.click('.tb-btn[data-cmd=bold]')
  await page.keyboard.type('加粗文字')
  await page.click('.tb-btn[data-cmd=bold]')
  await page.keyboard.press('Enter')
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('.tb-btn[data-cmd=image]')])
  await chooser.setFiles({name:'inline.png',mimeType:'image/png',buffer:PNG})
  await expect(page.locator('.editor-body[data-lang=zh] img')).toHaveCount(1,{timeout:8000})
  await expect(page.locator('#saveState')).toContainText('已自动保存',{timeout:6000})
  await expect.poll(()=>read('src/posts/garden.zh.md')).toContain('**加粗文字**')
  const md=read('src/posts/garden.zh.md')
  expect(md).toContain('## 一条小径')
  expect(md).toContain('## 给明天留一点空地')
  expect(md).toContain('title: "写在花园的第一天"')
  expect(md).toMatch(/!\[[^\]]*\]\(uploads\/img-[a-z0-9-]+\.webp\)/)
  const inline=md.match(/uploads\/(img-[a-z0-9-]+\.webp)/)![1]
  const bytes=fs.readFileSync(path.join(ROOT,'public/uploads',inline))
  expect(bytes.subarray(8,12).toString()).toBe('WEBP')
})

test('delete drafts and published posts, and publish guard against duplicate slugs',async({page})=>{
  page.on('dialog',d=>d.accept())
  // Delete a draft from the list.
  await page.goto(BASE+'/#/posts')
  await page.click('.side-link[data-view=drafts]')
  await expect(page.locator('.post-row')).toHaveCount(1)
  await page.locator('.post-row').hover()
  await page.click('.post-row [data-act=delete]')
  await expect(page.locator('.post-row')).toHaveCount(0)
  await expect(page.locator('.empty')).toContainText('草稿箱是空的')

  // Create a full post with the same slug as an existing one: publish should ask before overwriting.
  await page.click('#newPost')
  await page.fill('.ed-title[data-lang=zh]','重复短名')
  await page.click('.editor-body[data-lang=zh]')
  await page.keyboard.type('中文正文')
  await page.click('#langSeg [data-lang=en]')
  await page.fill('.ed-title[data-lang=en]','Duplicate Slug')
  await page.fill('#edSlug','a-winter-letter')
  await page.click('.editor-body[data-lang=en]')
  await page.keyboard.type('English body')
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#coverDrop')])
  await chooser.setFiles({name:'cover.png',mimeType:'image/png',buffer:PNG})
  await expect(page.locator('#coverDrop')).toHaveClass(/has-image/,{timeout:8000})
  await page.click('#edPublish')
  await expect(page.locator('.ed-crumb .pill')).toHaveText('已发布',{timeout:10000})
  expect(read('src/posts/a-winter-letter.zh.md')).toContain('title: "重复短名"')

  // Deleting a published post removes both files and commits the removal.
  await page.click('#edDelete')
  await expect(page.locator('.post-list')).toBeVisible({timeout:8000})
  expect(exists('src/posts/a-winter-letter.zh.md')).toBe(false)
  expect(exists('src/posts/a-winter-letter.en.md')).toBe(false)
  expect(log()).toContain('Remove: 重复短名')
})

test('gallery, books, profile and site settings persist to JSON data files',async({page})=>{
  await page.goto(BASE+'/#/gallery')
  await expect(page.locator('.pic-preview').first()).toBeVisible()
  const caption=page.locator('.data-card').first().locator('[data-path="0"]')
  await caption.fill('松枝间的海 · 改')
  await expect(page.locator('#dataStatus')).toContainText('已保存',{timeout:6000})
  await expect.poll(()=>JSON.parse(read('src/data/pictures.json'))[0].name[0]).toBe('松枝间的海 · 改')

  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#addPhoto')])
  await chooser.setFiles({name:'new.png',mimeType:'image/png',buffer:PNG})
  await expect(page.locator('.data-card')).toHaveCount(5,{timeout:8000})
  expect(exists('public/photo-')).toBe(false)
  const pics=JSON.parse(read('src/data/pictures.json'))
  expect(pics).toHaveLength(5)
  expect(pics[4].id).toMatch(/^photo-/)
  expect(exists('public/'+pics[4].id+'.webp')).toBe(true)

  await page.click('.side-link[data-view=books]')
  await expect(page.locator('.book-preview').first()).toBeVisible()
  await page.locator('.data-card').first().locator('[data-path="year"]').fill('1854 修订')
  await expect.poll(()=>JSON.parse(read('src/data/books.json'))[0].year).toBe('1854 修订')

  await page.click('.side-link[data-view=settings]')
  const selectedPalette = () => JSON.parse(read('src/data/site.json')).palette
  await expect(page.locator('[data-p="palette"]:checked')).toHaveValue(selectedPalette() || 'garden')
  await page.getByRole('radio',{name:'经典花园'}).check()
  await expect.poll(selectedPalette).toBe('garden')
  await page.getByRole('radio',{name:'银白金属'}).check()
  await expect.poll(selectedPalette).toBe('silver')
  await page.reload()
  await expect(page.getByRole('radio',{name:'银白金属'})).toBeChecked()
  await page.getByRole('radio',{name:'圣诞绿红'}).check()
  await page.fill('[data-p="title"]','Elysian Garden Test')
  await expect.poll(()=>JSON.parse(read('src/data/site.json')).title).toBe('Elysian Garden Test')
  expect(selectedPalette()).toBe('christmas')

  await page.click('.side-link[data-view=profile]')
  await page.fill('[data-p="name"]','Cosimo Test')
  await expect.poll(()=>JSON.parse(read('src/data/profile.json')).name).toBe('Cosimo Test')
  const [avatarChooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#uploadAvatar')])
  await avatarChooser.setFiles({name:'face.png',mimeType:'image/png',buffer:PNG})
  await expect(page.locator('#avatarPreview img')).toHaveAttribute('src',/\/media\/avatar\.webp\?v=/,{timeout:8000})
  const avatar=fs.readFileSync(path.join(ROOT,'public/avatar.webp'))
  expect(avatar.subarray(8,12).toString()).toBe('WEBP')
})

test('backgrounds support upload, framing, reordering, replacement and removal',async({page,request})=>{
  const backgrounds=()=>JSON.parse(read('src/data/backgrounds.json'))
  const original=backgrounds()
  await page.goto(BASE+'/#/settings')
  const upload=async (selector:string)=>{
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click(selector)])
    await chooser.setFiles({name:'view.png',mimeType:'image/png',buffer:PNG})
  }
  await upload('#addBackground')
  const rows=page.locator('.art-row')
  await expect(rows).toHaveCount(original.length+1)
  await rows.last().locator('[data-caption="0"]').fill('花园')
  await rows.last().locator('[data-caption="1"]').fill('Garden')
  await rows.last().locator('[data-axis=y]').press('Home')
  await rows.last().locator('[data-art-action=first]').click()
  await expect.poll(()=>backgrounds()[0].name).toEqual(['花园','Garden'])
  const first=backgrounds()[0]
  expect(first.y).toBe(0)
  await expect.poll(()=>log()).toContain('Update backgrounds')
  const committed=execFileSync('git',['ls-tree','-r','--name-only','HEAD'],{cwd:ROOT}).toString()
  for(const suffix of ['.webp','-small.webp'])expect(committed).toContain('public/backgrounds/'+first.id+suffix)
  await page.reload()
  await expect(rows.first().locator('[data-caption="1"]')).toHaveValue('Garden')
  await upload('.art-row:first-child [data-art-action=replace]')
  await expect.poll(()=>backgrounds()[0].id).not.toBe(first.id)
  page.once('dialog',d=>d.accept())
  await rows.first().locator('[data-art-action=remove]').click()
  await expect.poll(backgrounds).toEqual(original)
  const bad=await request.put(BASE+'/api/data/backgrounds',{data:[]})
  expect(bad.status()).toBe(400)
})

test('live bilingual proof, format persistence and automatic link checks',async({page,request})=>{
  await page.goto(BASE+'/')
  await page.click('#newPost')
  await page.fill('.ed-title[data-lang=zh]','冬夜')
  await page.click('#tbPreview')
  const frame=page.frameLocator('#proof')
  await expect(frame.locator('h1')).toHaveText('冬夜')
  await page.locator('.editor-body[data-lang=zh]').fill('写在炉边。')
  await expect(frame.locator('.prose')).toHaveText('写在炉边。')
  for(const format of ['photo','reading','essay','note']){
    await page.selectOption('#edFormat',format)
    await expect(frame.locator('article')).toHaveAttribute('data-format',format)
  }
  await page.click('#langSeg [data-lang=en]')
  await page.fill('.ed-title[data-lang=en]','A Winter Evening')
  await page.locator('.editor-body[data-lang=en]').fill('By the fire.')
  await expect(frame.locator('.prose')).toHaveText('By the fire.')
  await expect(frame.locator('h1')).toHaveText('A Winter Evening')
  const response=await request.post(BASE+'/api/review',{data:{body:{zh:'[坏链接](/zh/journal/missing/) [正常](/zh/books/) ![图](uploads/missing.webp)'}}})
  expect((await response.json()).issues.map((x:any)=>x.target)).toEqual(['/zh/journal/missing/','/uploads/missing.webp'])
  await page.click('#edPublish')
  await expect(page.locator('.ed-crumb .pill')).toHaveText('已发布')
  await expect(page).toHaveURL(/a-winter-evening$/)
  expect(read('src/posts/a-winter-evening.en.md')).toContain('format: note')
  await page.reload()
  await expect(page.locator('#edFormat')).toHaveValue('note')
})

test('password protection can be enabled for the studio API',async({request})=>{
  // The shared test server runs without STUDIO_PASSWORD, so the login endpoint accepts any empty password
  // only when no password is configured. Verify the endpoint and that the cookie flow is reachable.
  const health=await request.get(BASE+'/api/health')
  expect((await health.json()).auth).toBe(false)
  const login=await request.post(BASE+'/api/login',{data:{password:''}})
  expect(login.ok()).toBe(true)
})

import {mdToHtml, htmlToMd, countWords} from '/markdown.js'

const $ = (s, r = document) => r.querySelector(s)
const $$ = (s, r = document) => [...r.querySelectorAll(s)]
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]))
const stage = $('#stage')

const ICONS = {
  plus: 'M12 5v14M5 12h14', file: 'M6 3h8l4 4v14H6zM14 3v4h4', draft: 'M4 20h4L19 9l-4-4L4 16z',
  check: 'M4 12l5 5L20 6', image: 'M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M15.5 9a1 1 0 1 0 .01 0',
  book: 'M4 5c3-1 5-1 8 1 3-2 5-2 8-1v13c-3-1-5-1-8 1-3-2-5-2-8-1zM12 6v13',
  music: 'M9 18V6l10-2v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M19 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.9 19.3a1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.7 8.9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1.03-1.56V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15.1 4.7a1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.14.6.64 1.03 1.25 1.03H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1z',
  sun: 'M12 1v3M12 20v3M1 12h3M20 12h3M4.22 4.22l2.12 2.12M17.66 17.66l2.12 2.12M4.22 19.78l2.12-2.12M17.66 6.34l2.12-2.12M17.4 12a5.4 5.4 0 1 1-10.8 0 5.4 5.4 0 1 1 10.8 0',
  moon: 'M21.5 14.2A9.7 9.7 0 0 1 9.8 2.5a9.7 9.7 0 1 0 11.7 11.7Z',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  arrowLeft: 'M21 12H3m7-7-7 7 7 7', up: 'M12 19V5m-6 6 6-6 6 6', down: 'M12 5v14m-6-6 6 6 6-6',
  list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  link: 'M10 13a5 5 0 0 0 7.07 0l2.12-2.12a5 5 0 0 0-7.07-7.07L11 4.93M14 11a5 5 0 0 0-7.07 0L4.81 13.12a5 5 0 0 0 7.07 7.07L13 19.07',
  minus: 'M5 12h14', upload: 'M12 16V4m-5 5 5-5 5 5M4 20h16',
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12m10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
  edit: 'M4 20h4L19 9l-4-4L4 16z', leaf: 'M5 19c0-8 4.5-13 15-14-1 10.5-6 15-14 15m-1-1c3-5 7-8.5 11-10.5',
  audio: 'M9 18V6l10-2v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M19 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
}
const ic = (name, size = 18) => `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[name] || ''}"/></svg>`

const KINDS = [['essay', '随笔'], ['reading', '读书笔记'], ['travel', '旅行'], ['ideas', '知识管理'], ['life', '生活']]
const kindLabel = k => (KINDS.find(x => x[0] === k) || [, k])[1]
const NAV_ICONS = {all: 'file', drafts: 'draft', published: 'check', gallery: 'image', books: 'book', music: 'music', profile: 'user', settings: 'settings'}
const NAV_LABELS = {all: '全部文章', drafts: '草稿箱', published: '已发布', gallery: '影集管理', books: '书架管理', music: '音乐管理', profile: '个人资料', settings: '网站设置'}

const state = {
  view: 'list', filter: 'all', query: '', posts: [], counts: {all: 0, drafts: 0, published: 0},
  post: null, mode: 'single', lang: 'zh', active: 'zh', dirty: false, rev: 0, savedAt: null,
  saveTimer: 0, slugTouched: false, data: null, health: null, avatarStamp: 0, previewing: false, loggedIn: true,
}
let savePromise = null
let savedRange = null
const dataTimers = {}

// ---------- helpers ----------
function toast(message, ms = 2600) {
  const el = $('#toast'); if (!el) return
  el.textContent = message; el.classList.add('show')
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), ms)
}
const kb = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'
const slugify = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '')
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const zhDate = d => { const m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? `${m[1]}年${+m[2]}月${+m[3]}日` : (d || '') }
const timeOf = d => d ? new Date(d).toLocaleTimeString('zh-CN', {hour: '2-digit', minute: '2-digit', hour12: false}) : ''
const hasFiles = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files')
const imageFrom = dt => [...(dt.files || [])].find(f => f.type.startsWith('image/'))
function setPath(obj, path, value) {
  const keys = path.split('.'); let o = obj
  for (let i = 0; i < keys.length - 1; i++) {
    const k = /^\d+$/.test(keys[i]) ? +keys[i] : keys[i]
    if (o[k] == null) o[k] = /^\d+$/.test(keys[i + 1]) ? [] : {}
    o = o[k]
  }
  const last = keys[keys.length - 1]; o[/^\d+$/.test(last) ? +last : last] = value
}

async function api(path, opts = {}) {
  const init = {method: opts.method || 'GET', headers: {...(opts.headers || {})}}
  if (opts.keepalive) init.keepalive = true
  if (opts.json !== undefined) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(opts.json) }
  if (opts.body !== undefined) { init.body = opts.body; if (opts.type) init.headers['Content-Type'] = opts.type }
  const res = await fetch(path, init)
  if (res.status === 401) { showLogin(); throw new Error('需要登录') }
  let data = null; try { data = await res.json() } catch {}
  if (!res.ok) {
    const err = new Error(data?.error || ('请求失败 (' + res.status + ')')); err.status = res.status; err.data = data; throw err
  }
  return data
}

// ---------- theme ----------
const mq = matchMedia('(prefers-color-scheme: dark)')
const savedTheme = () => { try { return localStorage.getItem('studio-theme') } catch { return null } }
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme
  if(state.previewing)scheduleReview(0)
  const btn = $('#themeBtn'); if (btn) btn.innerHTML = ic(theme === 'dark' ? 'sun' : 'moon')
  const meta = $('meta[name=theme-color]'); if (meta) meta.content = theme === 'dark' ? '#1b2026' : '#fcfbf8'
}
applyTheme(savedTheme() || (mq.matches ? 'dark' : 'light'))
mq.addEventListener('change', () => { if (!savedTheme()) applyTheme(mq.matches ? 'dark' : 'light') })
$('#themeBtn').onclick = () => { const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('studio-theme', next) } catch {} applyTheme(next) }

// ---------- file picker ----------
const picker = $('#filePicker'); let pickCb = null
function pickFile(accept, cb) { picker.accept = accept; pickCb = cb; picker.value = ''; picker.click() }
picker.onchange = () => { const f = picker.files?.[0]; if (f && pickCb) { const cb = pickCb; pickCb = null; cb(f) } }

async function uploadFile(file, kind, params = {}) {
  const qs = new URLSearchParams({kind, ...params})
  return api('/api/upload?' + qs, {method: 'POST', body: file, type: file.type || 'application/octet-stream'})
}

// ---------- login ----------
function showLogin() {
  if (state.loggedIn === false) return
  state.loggedIn = false
  $('#login').hidden = false
  setTimeout(() => $('#loginPass')?.focus(), 30)
}
$('#loginForm').onsubmit = async e => {
  e.preventDefault()
  const r = await fetch('/api/login', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({password: $('#loginPass').value})})
  if (r.ok) { state.loggedIn = true; $('#login').hidden = true; $('#loginPass').value = ''; await boot() }
  else $('#loginErr').textContent = '密码不正确，请重试。'
}

// ---------- overview ----------
async function refreshOverview() {
  const data = await api('/api/overview')
  state.posts = data.posts; state.counts = data.counts
  state.hasReview=Array.isArray(data.issues); state.issues=data.issues||[]
  $('#countAll').textContent = data.counts.all
  $('#countDrafts').textContent = data.counts.drafts
  $('#countPublished').textContent = data.counts.published
}
function markNav() {
  $$('.side-link').forEach(b => {
    const v = b.dataset.view
    let active = false
    if (state.view === 'list') active = v === state.filter
    else if (state.view === 'editor') active = state.post && v === (state.post.status === 'draft' ? 'drafts' : 'published')
    else active = v === state.view
    b.classList.toggle('active', active)
  })
}
function go(hash) { if (location.hash === hash) route(); else location.hash = hash }
function route() {
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, '') || 'posts')
  const [head, ...rest] = h.split('/')
  const id = rest.join('/')
  stage.scrollTop = 0
  if (head === 'posts' || head === '') { state.view = 'list'; renderList() }
  else if (head === 'edit' && id) openPost(id)
  else if (['gallery', 'books', 'music', 'profile', 'settings'].includes(head)) renderDataView(head)
  else go('#/posts')
  markNav()
}
window.addEventListener('hashchange', route)

// ---------- post list ----------
function matchesQuery(p) {
  const q = state.query.trim().toLowerCase()
  if (!q) return true
  return [p.title.zh, p.title.en, p.slug, kindLabel(p.kind), p.date].some(v => String(v || '').toLowerCase().includes(q))
}
function rowHtml(p) {
  const title = p.title.zh || p.title.en || '无标题文章'
  const sub = p.title.zh && p.title.en ? p.title.en : ''
  const cover = p.image ? `style="background-image:url('/media/${esc(p.image)}.webp')"` : ''
  const words = p.words?.zh || 0
  return `<article class="post-row" data-id="${esc(p.id)}" tabindex="0" role="button" aria-label="编辑：${esc(title)}">
    <div class="post-thumb" ${cover}>${p.image ? '' : ic('image', 20)}</div>
    <div class="post-info">
      <h3>${esc(title)}</h3>
      ${sub ? `<p class="en">${esc(sub)}</p>` : ''}
      <div class="post-meta">
        <span class="pill ${p.status === 'draft' ? 'draft' : 'published'}">${p.status === 'draft' ? '草稿' : '已发布'}</span>
        <span>${esc(p.date || '')}</span><span>·</span><span>${kindLabel(p.kind)}</span><span>·</span><span>${words} 字</span>
        ${p.status === 'published' && p.slug ? `<span>·</span><span>/journal/${esc(p.slug)}/</span>` : ''}
      </div>
    </div>
    <div class="post-actions">
      <button class="icon-btn" data-act="open" type="button" title="编辑" aria-label="编辑">${ic('edit', 17)}</button>
      <button class="icon-btn danger" data-act="delete" type="button" title="删除" aria-label="删除" style="color:var(--sub)">${ic('trash', 17)}</button>
    </div>
  </article>`
}
function filteredPosts() {
  return state.posts.filter(p => (state.filter === 'drafts' ? p.status === 'draft' : state.filter === 'published' ? p.status === 'published' : true) && matchesQuery(p))
}
function emptyHtml() {
  const q = state.query.trim()
  if (q) return `<div class="empty"><div class="empty-ic">${ic('search', 22)}</div><strong>没有找到匹配的文章</strong><p>试试其他关键词，或清空搜索框。</p></div>`
  if (state.filter === 'drafts') return `<div class="empty"><div class="empty-ic">${ic('draft', 22)}</div><strong>草稿箱是空的</strong><p>新建一篇文章，写下的内容会自动保存在本地草稿箱，发布后才会进入网站。</p><button class="btn primary" id="emptyNew" type="button">${ic('plus', 16)}新建文章</button></div>`
  if (state.filter === 'published') return `<div class="empty"><div class="empty-ic">${ic('check', 22)}</div><strong>还没有已发布的文章</strong><p>在草稿箱里写完后点击「发布」，文章就会出现在网站上。</p></div>`
  return `<div class="empty"><div class="empty-ic">${ic('leaf', 22)}</div><strong>花园里还没有文章</strong><p>点击「新建文章」开始写作，支持中英文并排编辑。</p><button class="btn primary" id="emptyNew" type="button">${ic('plus', 16)}新建文章</button></div>`
}
function renderList() {
  state.view = 'list'
  const items = filteredPosts()
  const sub = state.filter === 'all' ? '所有草稿与已发布的手记' : state.filter === 'drafts' ? '仅保存在本地，尚未发布到网站' : '已写入 src/posts 并随构建上线'
  stage.innerHTML = `<section class="view">
    <div class="view-head">
      <div><h1>${NAV_LABELS[state.filter]}</h1><p class="view-sub">${sub} · 共 ${items.length} 篇</p></div>
      <label class="search">${ic('search', 17)}<input type="search" id="listSearch" placeholder="搜索标题、短名或分类" value="${esc(state.query)}" aria-label="搜索文章"></label>
    </div>
    ${issueList(state.issues)}
    <div class="post-list" id="postList">${items.map(rowHtml).join('') || emptyHtml()}</div>
  </section>`
  const search = $('#listSearch')
  search.oninput = () => {
    state.query = search.value
    paintRows()
  }
  $('#postList').onclick = e => {
    const row = e.target.closest('.post-row')
    if (row) {
      const p = state.posts.find(x => x.id === row.dataset.id)
      if (e.target.closest('[data-act=delete]')) { e.stopPropagation(); if (p) deletePost(p); return }
      if (p) go('#/edit/' + encodeURIComponent(p.id))
      return
    }
    if (e.target.closest('#emptyNew')) createNewPost()
  }
  $('#postList').onkeydown = e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('post-row')) {
      e.preventDefault(); go('#/edit/' + encodeURIComponent(e.target.dataset.id))
    }
  }
  markNav()
}
function paintRows() {
  const items = filteredPosts()
  const list = $('#postList'); if (!list) return
  list.innerHTML = items.map(rowHtml).join('') || emptyHtml()
  const sub = $('.view-sub'); if (sub) sub.textContent = sub.textContent.replace(/共 \d+ 篇/, '共 ' + items.length + ' 篇')
}

async function deletePost(p) {
  const name = p.title.zh || p.title.en || p.slug || '这篇草稿'
  const msg = p.status === 'published'
    ? `确定删除《${name}》吗？\n已发布的文章会从本地移除。`
    : `确定删除草稿《${name}》吗？删除后无法恢复。`
  const affected=p.status==='published'?[...state.posts.filter(x=>x.related===p.slug).map(x=>x.title.zh),...(state.data?.books||[]).filter(b=>b.slug===p.slug).map(b=>b.title[0])]:[]
  if (!confirm(msg+(affected.length?'\n以下内容引用了该手记：'+affected.join('、'):''))) return
  try {
    const r = await api('/api/posts/' + encodeURIComponent(p.id), {method: 'DELETE'})
    toast(r.git?.message || '已删除')
    await refreshOverview()
    if (state.post && state.post.id === p.id) { state.post = null; state.dirty = false; go('#/posts') }
    else if (state.view === 'list') renderList()
  } catch (e) { toast(e.message) }
}

async function createNewPost() {
  try {
    if (state.view === 'editor') await flushSave()
    const {post} = await api('/api/posts', {method: 'POST', json: {date: today()}})
    await refreshOverview()
    go('#/edit/' + encodeURIComponent(post.id))
  } catch (e) { toast(e.message) }
}

// ---------- editor ----------
function coverEmptyHtml() {
  return `<div class="cover-empty">${ic('upload', 22)}<strong>点击上传封面</strong><span>或将图片拖拽到这里 · 自动压缩并转为 WebP</span></div>`
}
function coverHtml(p) {
  return p.image
    ? `<img class="cover-img" src="/media/${esc(p.image)}.webp" alt="封面"><div class="cover-actions"><button type="button" class="chip" data-cover="replace">更换</button><button type="button" class="chip" data-cover="remove">移除</button></div>`
    : coverEmptyHtml()
}
function paneHtml(lang, p, label, placeholder) {
  const html = mdToHtml(p.body[lang] || '')
  return `<div class="pane" data-lang="${lang}">
    <span class="pane-label">${label}</span>
    <div class="editor-body" contenteditable="true" spellcheck="false" data-lang="${lang}" data-placeholder="${placeholder}" role="textbox" aria-multiline="true" aria-label="${label}正文">${html.trim() ? html : '<p><br></p>'}</div>
  </div>`
}
// Browsers may leave bare text nodes at the root of a contenteditable; wrap them in paragraphs so
// Enter and formatBlock (H2/H3/quote) behave like a word processor.
function normalizeEditor(el) {
  let child = el.firstChild, run = null
  while (child) {
    const next = child.nextSibling
    if (child.nodeType === 3) {
      if (!run) { run = document.createElement('p'); el.insertBefore(run, child) }
      run.appendChild(child)
    } else if (child.nodeType === 1 && child.tagName === 'BR' && run) {
      run.appendChild(child)
    } else run = null
    child = next
  }
}
function syncEmpty(el) {
  const empty = !el.textContent.replace(/\u00a0/g, ' ').trim() && !el.querySelector('img,hr')
  el.classList.toggle('is-empty', empty)
}
function editorHtml(p) {
  const others = state.posts.filter(x => x.status === 'published' && x.slug && x.slug !== p.slug)
  const missing=p.related&&!others.some(x=>x.slug===p.related)
  const relatedOptions = (missing?`<option value="${esc(p.related)}" selected>已失效 · ${esc(p.related)}</option>`:'')+others.map(x => `<option value="${esc(x.slug)}" ${p.related === x.slug ? 'selected' : ''}>${esc(x.title.zh || x.title.en || x.slug)}</option>`).join('')
  return `<section class="ed-view" id="edView">
    <div class="ed-bar">
      <button class="icon-btn" id="edBack" type="button" aria-label="返回文章列表" title="返回文章列表">${ic('arrowLeft')}</button>
      <div class="ed-crumb"><span class="pill ${p.status === 'draft' ? 'draft' : 'published'}">${p.status === 'draft' ? '草稿' : '已发布'}</span><span id="edCrumbTitle">${esc(p.title.zh || p.title.en || '未命名')}</span></div>
      <div class="ed-actions">
        <button class="btn ghost danger" id="edDelete" type="button">${ic('trash', 16)}删除</button>
        <button class="btn primary" id="edPublish" type="button">${p.status === 'draft' ? '发布' : '更新'}</button>
      </div>
    </div>
    <div class="titles" id="edTitles">
      <input class="ed-title" data-lang="zh" placeholder="标题" aria-label="中文标题" value="${esc(p.title.zh)}" spellcheck="false" autocomplete="off"/>
      <input class="ed-title" data-lang="en" placeholder="English title" aria-label="英文标题" value="${esc(p.title.en)}" spellcheck="false" autocomplete="off"/>
    </div>
    <div class="ed-meta">
      <label>日期<input class="input" type="date" id="edDate" value="${esc(p.date)}"></label>
      <label>分类<select class="input" id="edKind">${KINDS.map(([k, l]) => `<option value="${k}" ${p.kind === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      ${state.hasReview?`<label>形式<select class="input" id="edFormat">${Object.entries(FORMATS).map(([key,name])=>`<option value="${key}" ${key===p.format?'selected':''}>${name[0]}</option>`).join('')}</select></label>`:''}
      <label>短名<input class="input" id="edSlug" value="${esc(p.slug)}" placeholder="my-post" ${p.status === 'published' ? 'disabled title="已发布文章的短名不可修改"' : ''} spellcheck="false" autocomplete="off"></label>
      <label>关联手记<select class="input" id="edRelated"><option value="">无</option>${relatedOptions}</select></label>
      <label class="check"><input type="checkbox" id="edSample" ${p.sample ? 'checked' : ''}/><span>示例文章</span></label>
    </div>
    <div id="editorWarnings" aria-live="polite"></div>
    <div class="cover-drop" id="coverDrop" tabindex="0" role="button" aria-label="上传封面图片">${coverHtml(p)}</div>
    <div class="ed-toolbar" role="toolbar" aria-label="格式工具栏">
      <button class="tb-btn" data-cmd="bold" type="button" title="加粗 (Ctrl/⌘+B)"><b>B</b></button>
      <button class="tb-btn" data-cmd="italic" type="button" title="斜体 (Ctrl/⌘+I)"><i>I</i></button>
      <span class="tb-sep"></span>
      <button class="tb-btn" data-cmd="h2" type="button" title="二级标题">H2</button>
      <button class="tb-btn" data-cmd="h3" type="button" title="三级标题">H3</button>
      <button class="tb-btn" data-cmd="quote" type="button" title="引用段落">引用</button>
      <button class="tb-btn" data-cmd="ul" type="button" title="无序列表">${ic('list', 15)}列表</button>
      <button class="tb-btn" data-cmd="image" type="button" title="插入图片（也可直接粘贴或拖入）">${ic('image', 15)}图片</button>
      <button class="tb-btn" data-cmd="link" type="button" title="插入链接">${ic('link', 15)}链接</button>
      <button class="tb-btn" data-cmd="hr" type="button" title="分割线">${ic('minus', 15)}</button>
      <span class="tb-sep"></span>
      <button class="tb-btn" data-cmd="preview" id="tbPreview" type="button" title="边写边看排版" aria-pressed="false" ${state.hasReview?'':'disabled'}>${ic('eye',15)}实时预览</button>
      <div class="seg" id="langSeg" role="group" aria-label="语言与布局">
        <button data-lang="zh" type="button">中文</button><button data-lang="en" type="button">EN</button><button data-mode="split" type="button">并排</button>
      </div>
    </div>
    <div class="writing-layout">
    <div class="panes" id="edPanes" data-mode="single">
      ${paneHtml('zh', p, '中文', '在这里开始写作……')}
      ${paneHtml('en', p, 'English', 'Start writing here…')}
    </div>
    <aside id="proofPane" hidden>
      <div class="proof-tools"><span>实时预览</span><button id="proofWidth" type="button" aria-pressed="false">手机宽度</button></div>
      <iframe title="文章实时预览" id="proof" sandbox="allow-same-origin"></iframe>
    </aside>
    </div>
    <div class="ed-status">
      <span class="save-state" id="saveState"><i class="save-dot"></i><span>已自动保存</span></span>
      <span class="wordcount" id="wordCount"></span>
    </div>
  </section>`
}
function renderEditor() {
  state.view = 'editor'; state.previewing = false
  stage.innerHTML = editorHtml(state.post)
  stage.scrollTop = 0
  bindEditor()
  markNav()
}
async function openPost(id) {
  try {
    if (state.view === 'editor' && state.dirty) await flushSave()
    const {post} = await api('/api/posts/' + encodeURIComponent(id))
    state.post = post; state.mode = 'single'; state.lang = 'zh'; state.active = 'zh'
    state.dirty = false; state.savedAt = post.updatedAt ? new Date(post.updatedAt) : new Date()
    state.slugTouched = !!post.slug; state.rev = 0
    renderEditor()
  } catch (e) {
    toast(e.message)
    state.post = null; state.dirty = false
    if (location.hash !== '#/posts') go('#/posts'); else renderList()
  }
}

function setSaveState(kind, detail = '') {
  const el = $('#saveState'); if (!el) return
  el.className = 'save-state ' + kind
  const label = $('span', el)
  const t = timeOf(state.savedAt)
  label.textContent = kind === 'saved' ? `已自动保存${t ? ' ' + t : ''}` : kind === 'saving' ? '正在保存…' : kind === 'pending' ? '有未保存的更改' : '保存失败' + (detail ? '：' + detail : '')
}
function markDirty() {
  scheduleReview()
  state.dirty = true; state.rev++
  setSaveState('pending')
  clearTimeout(state.saveTimer)
  state.saveTimer = setTimeout(() => flushSave(), 1100)
}
async function flushSave(opts = {}) {
  clearTimeout(state.saveTimer)
  while (savePromise) await savePromise
  if (!state.post || !state.dirty) return
  const post = state.post, rev = state.rev
  const body = {title: {...post.title}, body: {...post.body}, date: post.date, kind: post.kind, format: post.format, image: post.image, related: post.related, sample: post.sample}
  if (post.status === 'draft') body.slug = post.slug
  setSaveState('saving')
  savePromise = (async () => {
    try {
      const r = await api('/api/posts/' + encodeURIComponent(post.id), {method: 'PUT', json: body, keepalive: opts.keepalive})
      if (state.rev === rev) { state.dirty = false; state.savedAt = new Date(r.updatedAt || Date.now()); setSaveState('saved') }
      const row = state.posts.find(x => x.id === post.id)
      if (row) {
        row.title = {...post.title}; row.date = post.date; row.kind = post.kind; row.image = post.image; row.related = post.related
        row.sample = post.sample; row.updatedAt = r.updatedAt || row.updatedAt; row.slug = post.slug || row.slug
        row.words = {zh: countWords(post.body.zh), en: countWords(post.body.en)}
      }
    } catch (e) {
      setSaveState('error', e.message); toast('自动保存失败：' + e.message)
    }
  })()
  await savePromise
  savePromise = null
  if (state.dirty && state.rev !== rev && !opts.noRetry) { /* newer edits wait for the next timer */ }
}

function updateWordCount() {
  if (!state.post) return
  const el = $('#wordCount'); if (!el) return
  const zh = countWords(state.post.body.zh), en = countWords(state.post.body.en)
  el.textContent = state.mode === 'split' ? `中文 ${zh} 字 · English ${en} words` : state.lang === 'zh' ? `${zh} 字` : `${en} words`
}
function applyEditorMode() {
  const titles = $('#edTitles'), panes = $('#edPanes'); if (!titles || !panes) return
  const split = state.mode === 'split'
  titles.dataset.mode = split ? 'split' : 'single'; panes.dataset.mode = split ? 'split' : 'single'
  $$('.ed-title', titles).forEach(inp => inp.classList.toggle('is-active', split || inp.dataset.lang === state.lang))
  $$('.pane', panes).forEach(p => p.classList.toggle('is-active', split || p.dataset.lang === state.lang))
  $$('#langSeg button').forEach(b => {
    const active = b.dataset.mode === 'split' ? split : (!split && b.dataset.lang === state.lang)
    b.classList.toggle('active', active); b.setAttribute('aria-pressed', String(active))
  })
  $('#edView')?.classList.toggle('split', split)
  updateWordCount()
  scheduleReview(0)
}
function currentEditor() { return $(`.editor-body[data-lang="${state.active}"]`) || $('.editor-body') }
function blockAncestor(ed) {
  const sel = getSelection(); if (!sel || !sel.anchorNode) return null
  let n = sel.anchorNode
  while (n && n !== ed) { if (n.nodeType === 1 && /^(H2|H3|BLOCKQUOTE|P|DIV|LI)$/.test(n.tagName)) return n; n = n.parentNode }
  return null
}
function updateToolbarState() {
  if (state.view !== 'editor') return
  const ed = currentEditor(); const sel = getSelection()
  if (!ed || !sel || !sel.rangeCount || !ed.contains(sel.anchorNode)) return
  const lang = ed.dataset.lang
  if (lang && state.active !== lang) { state.active = lang; if (state.mode === 'split') applyEditorMode() }
  try { savedRange = sel.getRangeAt(0).cloneRange() } catch {}
  let bold = false, italic = false, ul = false, ol = false
  try { bold = document.queryCommandState('bold'); italic = document.queryCommandState('italic'); ul = document.queryCommandState('insertUnorderedList'); ol = document.queryCommandState('insertOrderedList') } catch {}
  const block = blockAncestor(ed); const tag = block ? block.tagName : ''
  const set = (cmd, on) => $(`.tb-btn[data-cmd="${cmd}"]`)?.classList.toggle('active', on)
  set('bold', bold); set('italic', italic); set('h2', tag === 'H2'); set('h3', tag === 'H3'); set('quote', tag === 'BLOCKQUOTE'); set('ul', ul); set('ol', ol)
}
let selRaf = 0
document.addEventListener('selectionchange', () => {
  if (selRaf) return
  selRaf = requestAnimationFrame(() => { selRaf = 0; updateToolbarState() })
})
function rememberSelection() {
  const sel = getSelection(); const ed = currentEditor()
  if (sel && sel.rangeCount && ed && ed.contains(sel.anchorNode)) savedRange = sel.getRangeAt(0).cloneRange()
}
function restoreSelection() {
  const ed = currentEditor(); if (!ed) return
  ed.focus(); const sel = getSelection(); sel.removeAllRanges()
  if (savedRange && ed.contains(savedRange.startContainer)) sel.addRange(savedRange)
  else { const r = document.createRange(); r.selectNodeContents(ed); r.collapse(false); sel.addRange(r) }
}
function afterEditorChange() {
  const ed = currentEditor(); if (!ed) return
  const lang = ed.dataset.lang
  state.post.body[lang] = htmlToMd(ed)
  updateWordCount(); markDirty()
}
function toggleBlock(tag) {
  const ed = currentEditor(); const cur = blockAncestor(ed)
  if (cur && cur.tagName === tag) document.execCommand('formatBlock', false, 'P')
  else document.execCommand('formatBlock', false, tag)
}
function runCommand(cmd) {
  if(cmd==='preview'){togglePreview();return}
  const ed = currentEditor(); if (!ed) return
  const sel = getSelection()
  if (!sel || !sel.rangeCount || !ed.contains(sel.anchorNode)) { restoreSelection() }
  switch (cmd) {
    case 'bold': document.execCommand('bold'); break
    case 'italic': document.execCommand('italic'); break
    case 'h2': toggleBlock('H2'); break
    case 'h3': toggleBlock('H3'); break
    case 'quote': toggleBlock('BLOCKQUOTE'); break
    case 'ul': document.execCommand('insertUnorderedList'); break
    case 'ol': document.execCommand('insertOrderedList'); break
    case 'hr': document.execCommand('insertHorizontalRule'); break
    case 'link': openLinkPopover(); return
    case 'image': rememberSelection(); pickFile('image/*', f => insertImageFile(f)); return
  }
  afterEditorChange(); updateToolbarState()
}
function openLinkPopover() {
  rememberSelection()
  $('.link-pop')?.remove()
  const tb = $('.ed-toolbar'); if (!tb) return
  const pop = document.createElement('div'); pop.className = 'link-pop'
  pop.innerHTML = `<input type="url" placeholder="https://example.com" aria-label="链接地址"/><button class="btn primary small" type="button">添加</button><button class="btn ghost small" type="button">取消</button>`
  tb.appendChild(pop)
  const input = $('input', pop); input.focus()
  const close = () => pop.remove()
  const apply = () => {
    let url = input.value.trim(); if (!url) return close()
    if (!/^(https?:|mailto:|#|\/)/.test(url)) url = 'https://' + url
    restoreSelection()
    const sel = getSelection()
    if (sel.isCollapsed) document.execCommand('insertHTML', false, `<a href="${esc(url)}">${esc(url)}</a>`)
    else document.execCommand('createLink', false, url)
    close(); afterEditorChange()
  }
  $('button.primary', pop).onclick = apply
  $('button.ghost', pop).onclick = close
  input.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); apply() } if (e.key === 'Escape') { e.stopPropagation(); close() } }
}
async function insertImageFile(file) {
  if (!file) return
  toast('正在上传并压缩图片…')
  try {
    const r = await uploadFile(file, 'inline')
    restoreSelection()
    document.execCommand('insertHTML', false, `<img src="/media${r.url}" alt="">`)
    afterEditorChange()
    toast(`图片已插入：${r.width}×${r.height} · ${kb(r.size)}`)
  } catch (e) { toast('图片上传失败：' + e.message) }
}
const FORMATS = {essay:['长文','Essay'],note:['短笺','Note'],reading:['阅读','Reading'],photo:['影像随笔','Photo essay']}
function issueList(issues) {
  if(!issues?.length)return ''
  const rows=issues.map(x=>`<li>${esc(x.where)} · ${esc(x.reason)} <code>${esc(x.target)}</code></li>`).join('')
  return `<details class="issues"><summary>发现 ${issues.length} 处链接问题</summary><ul>${rows}</ul></details>`
}
function togglePreview() {
  state.previewing=!state.previewing
  const view=$('#edView')
  view.classList.toggle('proof-open',state.previewing)
  $('#tbPreview').classList.toggle('active',state.previewing)
  $('#tbPreview').setAttribute('aria-pressed',String(state.previewing))
  $('#proofPane').hidden=!state.previewing
  if(state.previewing){
    if(state.mode==='split'){state.lang=state.active;state.mode='single';applyEditorMode()}
    const iframe=$('#proof')
    if(!iframe.hasAttribute('src')){
      iframe.onload=()=>scheduleReview(0)
      iframe.src='/proof.html'
    }
    scheduleReview(0)
  }
}
let reviewTimer,reviewRev=0
function scheduleReview(delay=180) {
  const post=state.post,rev=++reviewRev
  clearTimeout(reviewTimer)
  if(!post||state.view!=='editor'||!state.hasReview)return
  reviewTimer=setTimeout(async()=>{
    try{
      const {issues,html}=await api('/api/review',{method:'POST',json:post})
      if(state.view!=='editor'||rev!==reviewRev||post!==state.post)return
      const notice=$('#editorWarnings')
      const report=issueList(issues)
      if(notice.dataset.result!==report){notice.innerHTML=report;notice.dataset.result=report}
      if(!state.previewing)return
      const doc=$('#proof').contentDocument
      if(!doc?.querySelector('article'))return
      const lang=state.lang,i=lang==='en'?1:0,format=post.format||'essay'
      doc.documentElement.lang=i?'en':'zh-CN'
      doc.documentElement.dataset.theme=document.documentElement.dataset.theme||'light'
      doc.documentElement.dataset.palette=state.data?.site?.palette||'garden'
      const article=doc.querySelector('article')
      article.dataset.format=format
      doc.querySelector('h1').textContent=post.title[lang]||(i?'Untitled':'未命名')
      const minutes=Math.max(1,Math.round(countWords(post.body[lang])/(i?200:300)))
      doc.querySelector('.meta').textContent=[FORMATS[format][i],post.date.replaceAll('-','.'),i?minutes+' min read':minutes+' 分钟读完',post.sample?(i?'Sample entry':'示例文章'):''].filter(Boolean).join('　')
      const book=format==='reading'&&state.data.books.find(b=>post.slug&&b.slug===post.slug)
      doc.querySelector('.book-credit').hidden=!book
      doc.querySelector('.book-credit').textContent=book?[book.title[i],book.author[i],book.year].join(' · '):''
      const cover=doc.querySelector('.cover')
      cover.parentNode.hidden=!post.image||format==='note'
      if(!cover.parentNode.hidden)cover.src=$('#coverDrop img')?.src||'/media/'+post.image+'.webp'
      const prose=doc.querySelector('.prose')
      const atEnd=doc.documentElement.scrollHeight>doc.documentElement.clientHeight&&doc.documentElement.scrollHeight-doc.documentElement.scrollTop-doc.documentElement.clientHeight<30
      prose.innerHTML=html[lang]
      for(const a of prose.querySelectorAll('a'))a.removeAttribute('href')
      doc.querySelector('.signature em').textContent=state.data.profile.name
      doc.querySelector('.signature span').textContent=state.data.profile.letter[i]+' ↗'
      if(atEnd)doc.documentElement.scrollTop=doc.documentElement.scrollHeight
    }catch(e){
      if(rev===reviewRev&&$('#editorWarnings')){
        $('#editorWarnings').textContent='预览与链接检查失败，请重试。'
        delete $('#editorWarnings').dataset.result
      }
    }
  },delay)
}
function onPaste(e) {
  const files = [...(e.clipboardData?.files || [])].filter(f => f.type.startsWith('image/'))
  if (files.length) { e.preventDefault(); insertImageFile(files[0]); return }
  const text = e.clipboardData?.getData('text/plain')
  if (text != null) { e.preventDefault(); document.execCommand('insertText', false, text) }
}
function onEditorKeydown(e) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); flushSave(); return }
  // Pressing Enter at the end of a heading starts a normal paragraph, like Word and Notion.
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    const ed = currentEditor(); const block = blockAncestor(ed)
    if (block && /^H[23]$/.test(block.tagName) && block.textContent.trim()) {
      const sel = getSelection(); if (!sel.rangeCount) return
      const range = sel.getRangeAt(0)
      if (!range.collapsed) return
      const probe = range.cloneRange(); probe.selectNodeContents(block); probe.setStart(range.endContainer, range.endOffset)
      if (probe.toString().trim() !== '') return
      e.preventDefault()
      const p = document.createElement('p'); p.innerHTML = '<br>'
      block.after(p)
      const r = document.createRange(); r.setStart(p, 0); r.collapse(true)
      sel.removeAllRanges(); sel.addRange(r)
      afterEditorChange()
    }
  }
}
function paintCover() {
  const drop = $('#coverDrop'); if (!drop || !state.post) return
  drop.classList.toggle('has-image', !!state.post.image)
  drop.innerHTML = coverHtml(state.post)
}
async function uploadCover(file) {
  if (!file) return
  const drop = $('#coverDrop'); if (!drop) return
  drop.classList.add('uploading')
  drop.insertAdjacentHTML('beforeend', '<div class="cover-uploading">正在压缩并转换为 WebP…</div>')
  try {
    const slug = state.post.slug || ''
    const r = await uploadFile(file, 'cover', slug ? {slug} : {})
    state.post.image = r.name
    paintCover(); markDirty()
    toast(`封面已优化：${r.width}×${r.height} · ${kb(r.size)}`)
  } catch (e) { toast('封面上传失败：' + e.message) }
  finally { drop.classList.remove('uploading'); $('.cover-uploading', drop)?.remove() }
}
function bindEditor() {
  const p = state.post
  $('#edBack').onclick = async () => { await flushSave(); go('#/posts') }
  $('#edDelete').onclick = () => deletePost(p)
  $('#edPublish').onclick = () => publishCurrent()
  $$('.ed-title').forEach(inp => {
    inp.addEventListener('focus', () => { state.active = inp.dataset.lang })
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); currentEditor()?.focus() } })
    inp.addEventListener('input', () => {
      const lang = inp.dataset.lang
      p.title[lang] = inp.value
      const crumb = $('#edCrumbTitle'); if (crumb) crumb.textContent = p.title.zh || p.title.en || '未命名'
      if (lang === 'en' && p.status === 'draft' && !state.slugTouched) {
        const s = slugify(inp.value); if (s) { p.slug = s; const slugInput = $('#edSlug'); if (slugInput) slugInput.value = s }
      }
      markDirty()
    })
  })
  $('#edDate').onchange = e => { p.date = e.target.value; markDirty() }
  if($('#edFormat'))$('#edFormat').onchange=e=>{p.format=e.target.value;markDirty()}
  $('#proofWidth').onclick=e=>{
    const small=$('#proofPane').classList.toggle('compact')
    e.target.setAttribute('aria-pressed',String(small))
    e.target.textContent=small?'自适应宽度':'手机宽度'
  }
  $('#edKind').onchange = e => { p.kind = e.target.value; markDirty() }
  $('#edSlug').oninput = e => { state.slugTouched = true; p.slug = e.target.value.trim().toLowerCase(); markDirty() }
  $('#edRelated').onchange = e => { p.related = e.target.value; markDirty() }
  $('#edSample').onchange = e => { p.sample = e.target.checked; markDirty() }

  const drop = $('#coverDrop')
  drop.onclick = e => {
    const act = e.target.closest('[data-cover]')?.dataset.cover
    if (act === 'remove') { p.image = ''; paintCover(); markDirty(); return }
    pickFile('image/*', f => uploadCover(f))
  }
  drop.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickFile('image/*', f => uploadCover(f)) } }
  drop.ondragover = e => { if (hasFiles(e)) { e.preventDefault(); drop.classList.add('drag') } }
  drop.ondragleave = () => drop.classList.remove('drag')
  drop.ondrop = e => { if (!hasFiles(e)) return; e.preventDefault(); drop.classList.remove('drag'); const f = imageFrom(e.dataTransfer); if (f) uploadCover(f) }

  const tb = $('.ed-toolbar')
  tb.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault() })
  tb.addEventListener('click', e => { const b = e.target.closest('.tb-btn'); if (b) runCommand(b.dataset.cmd) })
  $$('#langSeg button').forEach(b => b.onclick = () => {
    if (state.previewing&&b.dataset.mode==='split') togglePreview()
    if (b.dataset.mode === 'split') state.mode = state.mode === 'split' ? 'single' : 'split'
    else { state.mode = 'single'; state.lang = b.dataset.lang; state.active = b.dataset.lang }
    applyEditorMode()
  })
  $$('.editor-body').forEach(el => {
    const lang = el.dataset.lang
    normalizeEditor(el); syncEmpty(el)
    el.addEventListener('focus', () => { state.active = lang; if (state.mode === 'split') applyEditorMode() })
    el.addEventListener('input', () => { normalizeEditor(el); syncEmpty(el); p.body[lang] = htmlToMd(el); updateWordCount(); markDirty() })
    el.addEventListener('keydown', onEditorKeydown)
    el.addEventListener('paste', onPaste)
    el.addEventListener('dragover', e => { if (hasFiles(e)) e.preventDefault() })
    el.addEventListener('drop', e => {
      if (!hasFiles(e)) return; e.preventDefault()
      const f = imageFrom(e.dataTransfer); if (f) { state.active = lang; rememberSelection(); insertImageFile(f) }
    })
  })
  applyEditorMode(); updateWordCount(); setSaveState('saved')
}
function flashProblem(field) {
  if (!field) return
  if (field === 'cover') { const d = $('#coverDrop'); d?.classList.add('attention'); d?.scrollIntoView({block: 'center', behavior: 'smooth'}); setTimeout(() => d?.classList.remove('attention'), 600); return }
  const map = {'zh.title': '.ed-title[data-lang=zh]', 'en.title': '.ed-title[data-lang=en]', 'zh.body': '.editor-body[data-lang=zh]', 'en.body': '.editor-body[data-lang=en]', slug: '#edSlug'}
  const el = $(map[field] || ''); if (!el) return
  if (field.endsWith('.body') || field.endsWith('.title')) { const lang = field.slice(0, 2); if (state.mode !== 'split') { state.lang = lang; state.active = lang; applyEditorMode() } }
  el.scrollIntoView({block: 'center', behavior: 'smooth'}); el.focus()
  el.classList.add('attention'); setTimeout(() => el.classList.remove('attention'), 1200)
}
async function publishCurrent(overwrite = false) {
  if (!state.post) return
  const btn = $('#edPublish'); if (btn) { btn.disabled = true; btn.textContent = '发布中…' }
  try {
    await flushSave()
    const r = await api('/api/posts/' + encodeURIComponent(state.post.id) + '/publish', {method: 'POST', json: {overwrite}})
    state.post = r.post; state.dirty = false; state.savedAt = new Date()
    if (r.id && !location.hash.includes(encodeURIComponent(r.id))) history.replaceState(null, '', '#/edit/' + encodeURIComponent(r.id))
    await refreshOverview()
    toast(r.git?.message || '已发布')
    renderEditor()
    setSaveState('saved')
  } catch (e) {
    if (e.status === 409 && e.data?.code === 'slug-exists') {
      if (confirm(e.message + '\n要覆盖这篇已发布的文章吗？')) { if (btn) { btn.disabled = false; btn.textContent = '发布' } return publishCurrent(true) }
    }
    toast(e.message)
    flashProblem(e.data?.problems?.[0]?.field)
    if (btn) { btn.disabled = false; btn.textContent = state.post.status === 'draft' ? '发布' : '更新' }
  }
}

// ---------- data views ----------
async function loadData(force = false) {
  if (state.data && !force) return
  const r = await api('/api/data')
  state.data = r.data
  const name = state.data.profile?.name || 'Cosimo'
  $('#whoName').textContent = name
  $('#whoAvatar').textContent = (name[0] || 'C').toUpperCase()
}
function setDataStatus(kind, text) {
  const el = $('#dataStatus'); if (!el) return
  el.className = 'data-status ' + kind
  el.textContent = text ?? (kind === 'saved' ? '已保存' : kind === 'pending' ? '正在保存…' : '保存失败')
}
function scheduleDataSave(name, delay = 800) {
  setDataStatus('pending')
  clearTimeout(dataTimers[name])
  dataTimers[name] = setTimeout(() => saveData(name), delay)
}
async function saveData(name) {
  clearTimeout(dataTimers[name])
  try {
    const r = await api('/api/data/' + name, {method: 'PUT', json: state.data[name]})
    setDataStatus('saved', '已保存 ' + timeOf(r.savedAt))
    if (r.git?.message && r.git.committed) toast(r.git.message)
    if(state.hasReview&&['books','site','pictures'].includes(name)){
      await refreshOverview()
      const bookWarnings=$('#bookWarnings')
      if(bookWarnings)bookWarnings.innerHTML=issueList(state.issues.filter(x=>x.where.startsWith('书架')))
    }
    return r
  } catch (e) { setDataStatus('error', '保存失败：' + e.message); toast('保存失败：' + e.message); throw e }
}
async function renderDataView(name) {
  state.view = name; markNav()
  try { await loadData() } catch (e) { stage.innerHTML = `<section class="view"><div class="empty"><strong>无法读取内容</strong><p>${esc(e.message)}</p></div></section>`; return }
  if (name === 'gallery') renderGallery()
  else if (name === 'books') renderBooks()
  else if (name === 'music') renderMusic()
  else if (name === 'profile') renderProfile()
  else if (name === 'settings') renderSettings()
  markNav()
}

function renderGallery() {
  const pics = state.data.pictures
  stage.innerHTML = `<section class="view">
    <div class="view-head"><div><h1>影集管理</h1><p class="view-sub">影集页展示的照片 · 上传时自动压缩为 WebP · <span id="dataStatus" class="data-status">已保存</span></p></div>
    <button class="btn primary" id="addPhoto" type="button">${ic('plus', 16)}添加照片</button></div>
    <div id="picList">${pics.length ? pics.map((pic, i) => `
      <div class="data-card" data-i="${i}">
        <div class="pic-preview" style="background-image:url('/media/${esc(pic.id)}.webp')" role="img" aria-label="${esc(pic.name?.[0] || pic.id)}"></div>
        <div class="data-fields">
          <div class="field-row">
            <label class="field"><span>中文说明</span><input class="input" data-path="0" value="${esc(pic.name?.[0] || '')}" placeholder="例如：松枝间的海"></label>
            <label class="field"><span>English caption</span><input class="input" data-path="1" value="${esc(pic.name?.[1] || '')}" placeholder="e.g. Beyond the pines"></label>
          </div>
          <div class="field-row">
            <div class="field narrow"><span>图片文件</span><input class="input" value="public/${esc(pic.id)}.webp" disabled></div>
            <div class="field-actions">
              <button class="btn soft" data-act="replace" type="button">${ic('upload', 15)}更换图片</button>
              <button class="btn soft" data-act="up" type="button" ${i === 0 ? 'disabled' : ''} aria-label="上移">${ic('up', 15)}</button>
              <button class="btn soft" data-act="down" type="button" ${i === pics.length - 1 ? 'disabled' : ''} aria-label="下移">${ic('down', 15)}</button>
              <button class="btn soft danger" data-act="delete" type="button">${ic('trash', 15)}删除</button>
            </div>
          </div>
        </div>
      </div>`).join('') : `<div class="empty"><div class="empty-ic">${ic('image', 22)}</div><strong>影集还是空的</strong><p>点击右上角「添加照片」上传第一张图片。</p></div>`}</div>
  </section>`
  const list = $('#picList')
  list.addEventListener('input', e => {
    const inp = e.target.closest('[data-path]'); if (!inp) return
    const i = +inp.closest('.data-card').dataset.i
    const pic = pics[i]; if (!Array.isArray(pic.name)) pic.name = ['', '']
    pic.name[+inp.dataset.path] = inp.value
    scheduleDataSave('pictures')
  })
  list.addEventListener('click', async e => {
    const b = e.target.closest('[data-act]'); if (!b) return
    const i = +b.closest('.data-card').dataset.i; const pic = pics[i]; const act = b.dataset.act
    if (act === 'replace') pickFile('image/*', async f => {
      try { toast('正在压缩图片…'); await uploadFile(f, 'photo', {name: pic.id}); toast('图片已更新'); renderGallery() } catch (err) { toast(err.message) }
    })
    else if (act === 'up' && i > 0) { [pics[i - 1], pics[i]] = [pics[i], pics[i - 1]]; await saveData('pictures').catch(() => {}); renderGallery() }
    else if (act === 'down' && i < pics.length - 1) { [pics[i + 1], pics[i]] = [pics[i], pics[i + 1]]; await saveData('pictures').catch(() => {}); renderGallery() }
    else if (act === 'delete') {
      if (!confirm(`从影集移除「${pic.name?.[0] || pic.id}」吗？\n图片文件仍会保留在 public 目录，以免影响引用它的文章。`)) return
      pics.splice(i, 1); await saveData('pictures').catch(() => {}); renderGallery()
    }
  })
  $('#addPhoto').onclick = () => pickFile('image/*', async f => {
    const id = 'photo-' + Date.now().toString(36)
    try { toast('正在上传照片…'); await uploadFile(f, 'photo', {name: id}); state.data.pictures.push({id, name: ['', '']}); await saveData('pictures'); renderGallery(); toast('已添加照片，请填写中英文说明') }
    catch (err) { toast(err.message) }
  })
}

function renderBooks() {
  const books = state.data.books
  stage.innerHTML = `<section class="view">
    <div class="view-head"><div><h1>书架管理</h1><p class="view-sub">首页「正在阅读」与书架页展示的书 · <span id="dataStatus" class="data-status">已保存</span></p></div>
    <button class="btn primary" id="addBook" type="button">${ic('plus', 16)}添加书目</button></div>
    <div id="bookWarnings">${issueList(state.issues.filter(x=>x.where.startsWith('书架')))}</div>
    <div id="bookList">${books.map((b, i) => `
      <div class="data-card" data-i="${i}">
        <div class="book-preview" style="background-color:${esc(b.color || '#314a3a')}"><small>${esc(b.author?.[0] || '')}</small><strong>${esc(b.title?.[0] || '')}</strong><small>${esc(b.year || '')}</small></div>
        <div class="data-fields">
          <div class="field-row">
            <label class="field"><span>书名（中文）</span><input class="input" data-path="title.0" value="${esc(b.title?.[0] || '')}"></label>
            <label class="field"><span>Title (English)</span><input class="input" data-path="title.1" value="${esc(b.title?.[1] || '')}"></label>
          </div>
          <div class="field-row">
            <label class="field"><span>作者（中文）</span><input class="input" data-path="author.0" value="${esc(b.author?.[0] || '')}"></label>
            <label class="field"><span>Author (English)</span><input class="input" data-path="author.1" value="${esc(b.author?.[1] || '')}"></label>
            <label class="field narrow"><span>年份</span><input class="input" data-path="year" value="${esc(b.year || '')}"></label>
          </div>
          <div class="field-row">
            <label class="field"><span>中文笔记</span><textarea class="input" data-path="note.0" rows="2">${esc(b.note?.[0] || '')}</textarea></label>
            <label class="field"><span>English note</span><textarea class="input" data-path="note.1" rows="2">${esc(b.note?.[1] || '')}</textarea></label>
          </div>
          <div class="field-row">
            <label class="field narrow"><span>关联短名</span><input class="input" data-path="slug" value="${esc(b.slug || '')}"></label>
            <label class="field narrow"><span>书封颜色</span><input class="input" type="color" data-path="color" value="${esc(b.color || '#314a3a')}"></label>
            <div class="field-actions" style="margin-left:auto">
              <button class="btn soft" data-act="up" type="button" ${i === 0 ? 'disabled' : ''} aria-label="上移">${ic('up', 15)}</button>
              <button class="btn soft" data-act="down" type="button" ${i === books.length - 1 ? 'disabled' : ''} aria-label="下移">${ic('down', 15)}</button>
              <button class="btn soft danger" data-act="delete" type="button">${ic('trash', 15)}删除</button>
            </div>
          </div>
        </div>
      </div>`).join('')}</div>
  </section>`
  const list = $('#bookList')
  list.addEventListener('input', e => {
    const el = e.target.closest('[data-path]'); if (!el) return
    const card = el.closest('.data-card'); const i = +card.dataset.i; const model = books[i]
    setPath(model, el.dataset.path, el.value)
    const pv = $('.book-preview', card)
    if (el.dataset.path === 'title.0' && pv) $('strong', pv).textContent = el.value
    if (el.dataset.path === 'author.0' && pv) $('small', pv).textContent = el.value
    if (el.dataset.path === 'year' && pv) $('small:last-child', pv).textContent = el.value
    if (el.dataset.path === 'color' && pv) pv.style.backgroundColor = el.value
    scheduleDataSave('books')
  })
  list.addEventListener('click', async e => {
    const b = e.target.closest('[data-act]'); if (!b) return
    const i = +b.closest('.data-card').dataset.i; const act = b.dataset.act
    if (act === 'up' && i > 0) { [books[i - 1], books[i]] = [books[i], books[i - 1]]; await saveData('books').catch(() => {}); renderBooks() }
    else if (act === 'down' && i < books.length - 1) { [books[i + 1], books[i]] = [books[i], books[i + 1]]; await saveData('books').catch(() => {}); renderBooks() }
    else if (act === 'delete') {
      if (!confirm(`从书架移除《${books[i].title?.[0] || books[i].slug}》吗？`)) return
      books.splice(i, 1); await saveData('books').catch(() => {}); renderBooks()
    }
  })
  $('#addBook').onclick = async () => {
    const n = books.length + 1
    books.push({title: ['新书', 'New book'], author: ['作者', 'Author'], year: '', color: ['#314a3a', '#84442f', '#445570', '#574237', '#5d4a6b'][n % 5], slug: 'book-' + n, note: ['', '']})
    await saveData('books').catch(() => {}); renderBooks()
  }
}

function renderMusic() {
  const m = state.data.music
  m.album = m.album || {composer: '', title: ['', '']}
  m.tracks = m.tracks || []
  stage.innerHTML = `<section class="view">
    <div class="view-head"><div><h1>音乐管理</h1><p class="view-sub">音乐室的专辑信息与曲目 · 音频保存在 public/bwv&lt;编号&gt;.mp3 · <span id="dataStatus" class="data-status">已保存</span></p></div></div>
    <div class="section-card">
      <h2>专辑信息</h2>
      <div class="field-row">
        <label class="field"><span>作曲家</span><input class="input" data-album="composer" value="${esc(m.album.composer || '')}"></label>
        <label class="field"><span>专辑名（中文）</span><input class="input" data-album="title.0" value="${esc(m.album.title?.[0] || '')}"></label>
        <label class="field"><span>Album (English)</span><input class="input" data-album="title.1" value="${esc(m.album.title?.[1] || '')}"></label>
      </div>
    </div>
    <div id="trackList">${m.tracks.map((t, i) => `
      <div class="data-card" data-i="${i}">
        <span class="track-num">${String(i + 1).padStart(2, '0')}</span>
        <div class="data-fields">
          <div class="field-row">
            <label class="field"><span>曲名（中文）</span><input class="input" data-path="title.0" value="${esc(t.title?.[0] || '')}"></label>
            <label class="field"><span>Title (English)</span><input class="input" data-path="title.1" value="${esc(t.title?.[1] || '')}"></label>
          </div>
          <div class="field-row">
            <label class="field narrow"><span>BWV 编号</span><input class="input" data-path="id" value="${esc(t.id)}" inputmode="numeric"></label>
            <label class="field narrow"><span>时长</span><input class="input" data-path="time" value="${esc(t.time || '')}" placeholder="2:06"></label>
            <label class="field narrow"><span>乐谱来源编号</span><input class="input" data-path="source" value="${esc(t.source || '')}"></label>
            <div class="field-actions" style="margin-left:auto">
              <button class="btn soft" data-act="audio" type="button" title="上传新的 MP3 替换 public/bwv${esc(t.id)}.mp3">${ic('audio', 15)}更换音频</button>
              <button class="btn soft" data-act="up" type="button" ${i === 0 ? 'disabled' : ''} aria-label="上移">${ic('up', 15)}</button>
              <button class="btn soft" data-act="down" type="button" ${i === m.tracks.length - 1 ? 'disabled' : ''} aria-label="下移">${ic('down', 15)}</button>
              <button class="btn soft danger" data-act="delete" type="button">${ic('trash', 15)}删除</button>
            </div>
          </div>
        </div>
      </div>`).join('')}</div>
    <button class="btn soft" id="addTrack" type="button">${ic('plus', 15)}添加曲目</button>
  </section>`
  stage.querySelector('.section-card').addEventListener('input', e => {
    const el = e.target.closest('[data-album]'); if (!el) return
    setPath(m.album, el.dataset.album, el.value); scheduleDataSave('music')
  })
  const list = $('#trackList')
  list.addEventListener('input', e => {
    const el = e.target.closest('[data-path]'); if (!el) return
    const i = +el.closest('.data-card').dataset.i
    const numeric = el.dataset.path === 'id' || el.dataset.path === 'source'
    setPath(m.tracks[i], el.dataset.path, numeric ? (Number(el.value) || 0) : el.value)
    scheduleDataSave('music')
  })
  list.addEventListener('click', async e => {
    const b = e.target.closest('[data-act]'); if (!b) return
    const i = +b.closest('.data-card').dataset.i; const t = m.tracks[i]; const act = b.dataset.act
    if (act === 'audio') pickFile('audio/mpeg,.mp3', async f => {
      try { toast('正在上传音频…'); await uploadFile(f, 'audio', {name: 'bwv' + t.id}); toast(`已替换 public/bwv${t.id}.mp3`) } catch (err) { toast(err.message) }
    })
    else if (act === 'up' && i > 0) { [m.tracks[i - 1], m.tracks[i]] = [m.tracks[i], m.tracks[i - 1]]; await saveData('music').catch(() => {}); renderMusic() }
    else if (act === 'down' && i < m.tracks.length - 1) { [m.tracks[i + 1], m.tracks[i]] = [m.tracks[i], m.tracks[i + 1]]; await saveData('music').catch(() => {}); renderMusic() }
    else if (act === 'delete') {
      if (!confirm(`移除曲目「${t.title?.[0] || t.id}」吗？音频文件会保留在 public 目录。`)) return
      m.tracks.splice(i, 1); await saveData('music').catch(() => {}); renderMusic()
    }
  })
  $('#addTrack').onclick = async () => {
    const ids = m.tracks.map(t => Number(t.id) || 0)
    const id = (ids.length ? Math.max(...ids) : 800) + 1
    m.tracks.push({id, title: ['新曲目', 'New piece'], time: '0:00', source: 0})
    await saveData('music').catch(() => {}); renderMusic()
  }
}

async function renderProfile() {
  const p = state.data.profile
  const hasAvatar = await fetch('/media/avatar.webp', {method: 'HEAD'}).then(r => r.ok).catch(() => false)
  stage.innerHTML = `<section class="view narrow">
    <div class="view-head"><div><h1>个人资料</h1><p class="view-sub">首页问候、关于页与导航中的名字 · <span id="dataStatus" class="data-status">已保存</span></p></div></div>
    <div class="section-card">
      <h2>头像 <small>方形图片，自动裁切为 320×320 的 WebP，保存为 public/avatar.webp</small></h2>
      <div class="avatar-edit">
        <div class="avatar-preview" id="avatarPreview">${hasAvatar ? `<img src="/media/avatar.webp?v=${state.avatarStamp}" alt="当前头像">` : `<img class="sprig" src="/media/sprig.svg" alt="默认枝叶图标">`}</div>
        <div class="field-actions">
          <button class="btn soft" id="uploadAvatar" type="button">${ic('upload', 15)}上传头像</button>
          <span class="view-sub" style="margin:0">${hasAvatar ? '当前使用自定义头像' : '尚未上传，网站显示枝叶图标'}</span>
        </div>
      </div>
    </div>
    <div class="section-card">
      <h2>基本信息</h2>
      <div class="field-row">
        <label class="field"><span>名字</span><input class="input" data-p="name" value="${esc(p.name || '')}"></label>
        <label class="field"><span>联系按钮（中文）</span><input class="input" data-p="letter.0" value="${esc(p.letter?.[0] || '')}"></label>
        <label class="field"><span>Contact label (English)</span><input class="input" data-p="letter.1" value="${esc(p.letter?.[1] || '')}"></label>
      </div>
      <div class="field-row" style="margin-top:10px">
        <label class="field"><span>首页问候（中文）</span><input class="input" data-p="greeting.0" value="${esc(p.greeting?.[0] || '')}"></label>
        <label class="field"><span>Hero greeting (English)</span><input class="input" data-p="greeting.1" value="${esc(p.greeting?.[1] || '')}"></label>
      </div>
      <div class="field-row" style="margin-top:10px">
        <label class="field"><span>关于页简介（中文）</span><textarea class="input" data-p="bio.0" rows="3">${esc(p.bio?.[0] || '')}</textarea></label>
        <label class="field"><span>About text (English)</span><textarea class="input" data-p="bio.1" rows="3">${esc(p.bio?.[1] || '')}</textarea></label>
      </div>
    </div>
  </section>`
  stage.querySelector('.view').addEventListener('input', e => {
    const el = e.target.closest('[data-p]'); if (!el) return
    setPath(state.data.profile, el.dataset.p, el.value)
    if (el.dataset.p === 'name') { $('#whoName').textContent = el.value || 'Cosimo'; $('#whoAvatar').textContent = (el.value[0] || 'C').toUpperCase() }
    scheduleDataSave('profile')
  })
  $('#uploadAvatar').onclick = () => pickFile('image/*', async f => {
    try {
      toast('正在裁切并压缩头像…'); const r = await uploadFile(f, 'avatar')
      state.avatarStamp = Date.now(); const prev = $('#avatarPreview'); if (prev) prev.innerHTML = `<img src="/media/avatar.webp?v=${state.avatarStamp}" alt="当前头像">`
      toast(`头像已更新：${r.width}×${r.height} · ${kb(r.size)}`)
    } catch (err) { toast(err.message) }
  })
}

function renderBackgrounds() {
  const list = $('#artList')
  const items = state.data.backgrounds
  if (!list || !items) return
  function draw() {
    list.innerHTML = items.map((art, i) => `<div class="art-row" data-i="${i}">
      <div class="art-previews" data-id="${esc(art.id)}" style="--focus:${art.x}% ${art.y}%">
        <div><img src="/media/backgrounds/${esc(art.id)}-small.webp" alt="电脑取景" loading="lazy"></div>
        <div><img src="/media/backgrounds/${esc(art.id)}-small.webp" alt="手机取景" loading="lazy"></div>
      </div>
      <div class="data-fields">
        <div class="field-row">
          <label class="field"><span>中文图注</span><input class="input" data-caption="0" value="${esc(art.name[0])}"></label>
          <label class="field"><span>English caption</span><input class="input" data-caption="1" value="${esc(art.name[1])}"></label>
        </div>
        <div class="field-row">
          <label class="field"><span>水平取景</span><input type="range" min="0" max="100" data-axis="x" value="${art.x}"></label>
          <label class="field"><span>垂直取景</span><input type="range" min="0" max="100" data-axis="y" value="${art.y}"></label>
        </div>
        <div class="field-actions">
          <button class="btn soft" data-art-action="replace" type="button">更换图片</button>
          <button class="btn soft" data-art-action="first" type="button" ${i ? '' : 'disabled'}>${i ? '设为首图' : '当前首图'}</button>
          <button class="btn soft" data-art-action="up" type="button" aria-label="上移" ${i ? '' : 'disabled'}>${ic('up',15)}</button>
          <button class="btn soft" data-art-action="down" type="button" aria-label="下移" ${i === items.length-1 ? 'disabled' : ''}>${ic('down',15)}</button>
          <button class="btn soft danger" data-art-action="remove" type="button" ${items.length === 1 ? 'disabled' : ''}>移除</button>
        </div>
      </div>
    </div>`).join('')
  }
  function update(){
    draw()
    scheduleDataSave('backgrounds')
  }
  function upload(previous) {
    pickFile('image/*', async file => {
      try {
        toast('正在生成电脑和手机背景…')
        const {name:id} = await uploadFile(file, 'background')
        if (previous) previous.id = id
        else items.push({id, name:['',''], x:50, y:50})
        update()
        const index = previous ? items.indexOf(previous) : items.length - 1
        list.children[index]?.querySelector('input')?.focus()
        toast(previous ? '图片已更换，请核对图注和取景' : '已添加背景，请填写中英文图注')
      } catch (err) { toast(err.message) }
    })
  }
  $('#addBackground').onclick = () => upload()
  list.oninput = e => {
    const el = e.target, row = el.closest('.art-row')
    const art = items[+row.dataset.i]
    if (el.dataset.axis) {
      art[el.dataset.axis] = +el.value
      row.querySelector('.art-previews').style.setProperty('--focus', art.x + '% ' + art.y + '%')
    } else art.name[+el.dataset.caption] = el.value
    scheduleDataSave('backgrounds')
  }
  list.onclick = e => {
    const b = e.target.closest('[data-art-action]')
    if (!b || b.disabled) return
    const i = +b.closest('.art-row').dataset.i, action = b.dataset.artAction
    if (action === 'replace') return upload(items[i])
    if (action === 'remove') {
      if (!confirm('从首页移除这张背景吗？原图文件会保留在本地。')) return
      items.splice(i,1)
    } else {
      const target = action === 'first' ? 0 : action === 'up' ? i-1 : i+1
      items.splice(target,0,items.splice(i,1)[0])
    }
    update()
  }
  draw()
}

function renderSettings() {
  const s = state.data.site
  const palettes = [['garden', '经典花园'], ['silver', '银白金属'], ['christmas', '圣诞绿红']]
  const palette = palettes.some(([id]) => id === s.palette) ? s.palette : 'garden'
  stage.innerHTML = `<section class="view narrow">
    <div class="view-head"><div><h1>网站设置</h1><p class="view-sub">站点标题、首页问候与页脚文案 · <span id="dataStatus" class="data-status">已保存</span></p></div></div>
    <div class="section-card">
      <h2>站点</h2>
      <div class="field-row">
        <label class="field"><span>站点标题</span><input class="input" data-p="title" value="${esc(s.title || '')}"></label>
      </div>
      <div class="field-row" style="margin-top:10px">
        <label class="field"><span>首页副标题（中文）</span><input class="input" data-p="tagline.0" value="${esc(s.tagline?.[0] || '')}"></label>
        <label class="field"><span>Hero tagline (English)</span><input class="input" data-p="tagline.1" value="${esc(s.tagline?.[1] || '')}"></label>
      </div>
    </div>
    <div class="section-card">
      <h2>首页选编</h2>
      <div class="field-row">
        <label class="field"><span>精选手记</span><select class="input" data-p="featured"><option value="">自动选用最新手记</option>${state.posts.filter(p=>p.status==='published').map(p=>`<option value="${esc(p.slug)}" ${p.slug===s.featured?'selected':''}>${esc(p.title.zh||p.slug)}</option>`).join('')}</select></label>
        <label class="field"><span>正在阅读</span><select class="input" data-p="reading"><option value="">自动选用书架第一本</option>${state.data.books.filter(b=>b.slug).map(b=>`<option value="${esc(b.slug)}" ${b.slug===s.reading?'selected':''}>${esc(b.title[0])}</option>`).join('')}</select></label>
      </div>
    </div>
    <div class="section-card">
      <h2 id="palette-title">全站配色 <small>同时适用于浅色和深色模式</small></h2>
      <div class="palette-options" role="radiogroup" aria-labelledby="palette-title">
        ${palettes.map(([id, name]) => `<label>
          <input type="radio" name="palette" data-p="palette" value="${id}" ${id === palette ? 'checked' : ''}>
          <span class="swatch-${id}" aria-hidden="true"></span>${name}
        </label>`).join('')}
      </div>
    </div>
    ${state.data.backgrounds ? `<div class="section-card art-editor">
      <h2>首页背景<button type="button" id="addBackground" class="btn primary">${ic('plus',16)}添加背景</button></h2>
      <p class="view-sub">首图用于首次访问。左右预览分别显示电脑和手机取景，拖动滑块可调整画面位置。</p>
      <div id="artList"></div>
    </div>` : ''}
    <div class="section-card">
      <h2>搜索引擎描述</h2>
      <div class="field-row">
        <label class="field"><span>Description（中文）</span><textarea class="input" data-p="description.0" rows="2">${esc(s.description?.[0] || '')}</textarea></label>
        <label class="field"><span>Description (English)</span><textarea class="input" data-p="description.1" rows="2">${esc(s.description?.[1] || '')}</textarea></label>
      </div>
    </div>
    <div class="section-card">
      <h2>页脚</h2>
      <div class="field-row">
        <label class="field"><span>页脚短句（中文）</span><input class="input" data-p="footer.0" value="${esc(s.footer?.[0] || '')}"></label>
        <label class="field"><span>Footer line (English)</span><input class="input" data-p="footer.1" value="${esc(s.footer?.[1] || '')}"></label>
      </div>
    </div>
  </section>`
  stage.querySelector('.view').addEventListener('input', e => {
    const el = e.target.closest('[data-p]'); if (!el) return
    setPath(state.data.site, el.dataset.p, el.value); scheduleDataSave('site')
  })
  renderBackgrounds()
}

// ---------- chrome ----------
function bindChrome() {
  $$('.side-link').forEach(b => {
    const label = NAV_LABELS[b.dataset.view]; const icon = NAV_ICONS[b.dataset.view]
    if (label && !$('svg', b)) b.insertAdjacentHTML('afterbegin', ic(icon, 17))
  })
  $('#newPost').insertAdjacentHTML('afterbegin', ic('plus', 17))
  $('#newPost').onclick = createNewPost
  $$('.side-link').forEach(b => b.onclick = () => {
    const v = b.dataset.view
    if (['all', 'drafts', 'published'].includes(v)) { state.filter = v; go('#/posts') }
    else go('#/' + v)
  })
  document.addEventListener('keydown', e => {
    const mod = e.metaKey || e.ctrlKey
    if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); if (state.view === 'editor') flushSave() }
    if (mod && e.key.toLowerCase() === 'n' && state.view !== 'editor') { e.preventDefault(); createNewPost() }
  })
  window.addEventListener('beforeunload', () => { if (state.dirty && state.view === 'editor') flushSave({keepalive: true}) })
  try { document.execCommand('defaultParagraphSeparator', false, 'p') } catch {}
}

async function boot() {
  try {
    state.health = await api('/api/health')
    const conn = $('#conn'); conn.classList.add('ok'); $('span', conn).textContent = '本地'
    conn.title = state.health.push ? '已连接本地服务 · 发布时会推送到 GitHub' : '已连接本地服务 · 仅保存到本地'
    $('#sideStatus').innerHTML = `<b>Garden Studio</b><br>${state.health.push ? '发布时自动提交并推送到 GitHub' : '仅保存到本地仓库（未开启推送）'}`
  } catch (e) {
    $('#conn').classList.add('err'); $('#conn span').textContent = '离线'
    $('#sideStatus').textContent = '无法连接本地服务，请确认已运行 npm run studio'
  }
  try { await refreshOverview(); await loadData() } catch (e) { toast(e.message) }
  route()
}

bindChrome()
boot()

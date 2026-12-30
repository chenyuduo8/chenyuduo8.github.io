// Garden Studio — a small local CMS for Elysian Garden.
// Run with `npm run studio`. Edits files in this repository and (optionally) commits + pushes them.
import http from 'node:http'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {execFile} from 'node:child_process'
import sharp from 'sharp'
import {writeBackground} from './backgrounds.mjs'
import {review} from './review.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const UI_DIR = path.join(HERE, 'public')
const ROOT = path.resolve(process.env.STUDIO_ROOT || process.cwd())
const PORT = Number(process.env.STUDIO_PORT || 4310)
const HOST = process.env.STUDIO_HOST || '127.0.0.1'
const COMMIT = process.env.STUDIO_COMMIT !== '0'
const PUSH = COMMIT && process.env.STUDIO_PUSH !== '0'
const PASSWORD = process.env.STUDIO_PASSWORD || ''

const POSTS = path.join(ROOT, 'src', 'posts')
const DATA = path.join(ROOT, 'src', 'data')
const PUBLIC = path.join(ROOT, 'public')
const STATE = path.join(ROOT, '.studio')
const DRAFTS = path.join(STATE, 'drafts')

const KINDS = ['essay', 'reading', 'travel', 'ideas', 'life']
const FORMATS=['essay','note','reading','photo']
const formatOf=p=>FORMATS.includes(p.format)?p.format:p.kind==='reading'?'reading':'essay'
const DATA_FILES = ['books', 'pictures', 'profile', 'site', 'music', 'backgrounds']
const BACKGROUNDS = path.join(PUBLIC, 'backgrounds')
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const DATE = /^\d{4}-\d{2}-\d{2}$/
const MIME = {'.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.mp3': 'audio/mpeg', '.ico': 'image/x-icon', '.woff2': 'font/woff2'}

const now = () => new Date().toISOString()
const readJson = async (file, fallback) => { try { return JSON.parse(await fsp.readFile(file, 'utf8')) } catch { return fallback } }
const writeText = async (file, text) => { await fsp.mkdir(path.dirname(file), {recursive: true}); await fsp.writeFile(file, text, 'utf8') }
const writeJson = (file, value) => writeText(file, JSON.stringify(value, null, 2) + '\n')

// ---------- frontmatter ----------
function parseFrontmatter(text) {
  const m = text.replace(/^\uFEFF/, '').match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/)
  if (!m) return {meta: {}, body: text.trim()}
  const meta = {}
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/)
    if (!kv) continue
    let value = kv[2].trim()
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1).replace(/\\"/g, '"').replace(/\\\\/g, '\\')
    else if (value === 'true') value = true
    else if (value === 'false') value = false
    meta[kv[1]] = value
  }
  return {meta, body: m[2].replace(/^\r?\n+/, '').trimEnd()}
}
function stringifyFrontmatter(meta, body) {
  const quote = v => '"' + String(v ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r?\n/g, ' ') + '"'
  const lines = ['---']
  lines.push(`title: ${quote(meta.title)}`)
  lines.push(`date: ${quote(meta.date)}`)
  lines.push(`kind: ${meta.kind}`)
  lines.push('format: '+formatOf(meta))
  if(meta.image)lines.push(`image: ${meta.image}`)
  if (meta.related) lines.push(`related: ${meta.related}`)
  if (meta.sample) lines.push('sample: true')
  lines.push('---', '', String(body ?? '').replace(/\r\n/g, '\n').trim(), '')
  return lines.join('\n')
}

// ---------- git ----------
function git(args, timeout = 30000) {
  return new Promise(resolve => {
    execFile('git', args, {cwd: ROOT, timeout, windowsHide: true, env: {...process.env, GIT_TERMINAL_PROMPT: '0'}}, (err, stdout, stderr) => {
      resolve({ok: !err, out: (stdout || '').trim(), err: (stderr || '').trim() || (err ? err.message : '')})
    })
  })
}
async function isRepo() {
  const r = await git(['rev-parse', '--is-inside-work-tree'])
  return r.ok && r.out === 'true'
}
async function commitFiles(files, message) {
  if (!COMMIT) return {committed:false, pushed:false, message:'预览模式，已保存到本地文件。'}
  if (!(await isRepo())) return {committed: false, pushed: false, message: '不是 Git 仓库，文件已保存。'}
  const rel = files.map(f => path.relative(ROOT, f).replaceAll('\\', '/'))
  const add = await git(['add', '-A', '--', ...rel])
  if (!add.ok) return {committed: false, pushed: false, message: '无法暂存更改：' + add.err.split('\n')[0]}
  const staged = await git(['diff', '--cached', '--quiet', '--', ...rel])
  if (staged.ok) return {committed: false, pushed: false, message: '没有需要提交的更改。'}
  const commit = await git(['commit', '-m', message, '--', ...rel])
  if (!commit.ok) return {committed: false, pushed: false, message: '提交失败：' + (commit.err.split('\n')[0] || commit.out)}
  if (!PUSH) return {committed: true, pushed: false, message: '已提交到本地（未推送）。'}
  const push = await git(['push'], 45000)
  if (push.ok) return {committed: true, pushed: true, message: '已提交并推送，网站将在构建后更新。'}
  return {committed: true, pushed: false, message: '已提交到本地，但推送失败：' + (push.err.split('\n')[0] || '请检查网络或远程仓库')}
}

// ---------- posts ----------
const postPath = (slug, lang) => path.join(POSTS, `${slug}.${lang}.md`)
const draftPath = id => path.join(DRAFTS, `${id}.json`)

async function readPublished(slug) {
  const out = {id: 'p:' + slug, status: 'published', slug, title: {zh: '', en: ''}, body: {zh: '', en: ''}, date: '', kind: 'essay', image: '', related: '', sample: false}
  let updated = 0, created = Infinity, found = false
  for (const lang of ['zh', 'en']) {
    const file = postPath(slug, lang)
    let text
    try { text = await fsp.readFile(file, 'utf8') } catch { continue }
    found = true
    const st = await fsp.stat(file)
    updated = Math.max(updated, st.mtimeMs); created = Math.min(created, st.birthtimeMs || st.mtimeMs)
    const {meta, body} = parseFrontmatter(text)
    out.title[lang] = String(meta.title ?? '')
    out.body[lang] = body
    out.date = meta.date || out.date
    out.kind = meta.kind || out.kind
    out.format = formatOf(meta)
    out.image = meta.image || out.image
    out.related = meta.related || out.related
    out.sample = meta.sample === true
  }
  if (!found) return null
  out.updatedAt = new Date(updated).toISOString()
  out.createdAt = new Date(created).toISOString()
  return out
}
async function listPublished() {
  let names = []
  try { names = await fsp.readdir(POSTS) } catch { return [] }
  const slugs = new Set()
  for (const name of names) {
    const m = name.match(/^(.+)\.(zh|en)\.md$/)
    if (m) slugs.add(m[1])
  }
  const posts = []
  for (const slug of slugs) { const p = await readPublished(slug); if (p) posts.push(p) }
  return posts.sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.updatedAt.localeCompare(a.updatedAt))
}
async function listDrafts() {
  let names = []
  try { names = await fsp.readdir(DRAFTS) } catch { return [] }
  const drafts = []
  for (const name of names.filter(n => n.endsWith('.json'))) {
    const d = await readJson(path.join(DRAFTS, name), null)
    if (d && d.id) drafts.push(normalizeDraft(d))
  }
  return drafts.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}
function normalizeDraft(d) {
  return {
    id: String(d.id), status: 'draft',
    slug: String(d.slug || ''), title: {zh: String(d.title?.zh || ''), en: String(d.title?.en || '')},
    body: {zh: String(d.body?.zh || ''), en: String(d.body?.en || '')},
    date: String(d.date || new Date().toISOString().slice(0, 10)), kind: KINDS.includes(d.kind) ? d.kind : 'essay',
    format:formatOf(d), image: String(d.image || ''), related: String(d.related || ''), sample: !!d.sample,
    createdAt: d.createdAt || now(), updatedAt: d.updatedAt || now()
  }
}
async function readPost(id) {
  if (id.startsWith('p:')) return readPublished(id.slice(2))
  if (id.startsWith('d:')) { const d = await readJson(draftPath(id.slice(2)), null); return d ? normalizeDraft(d) : null }
  return null
}
const summary = p => ({id: p.id, status: p.status, slug: p.slug, title: p.title, date: p.date, kind: p.kind, format:formatOf(p), image: p.image, related: p.related, sample: p.sample, updatedAt: p.updatedAt, createdAt: p.createdAt, words: {zh: countWords(p.body.zh), en: countWords(p.body.en)}})
function countWords(text) {
  const s = String(text || '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/[#>*_`\-\[\]()]/g, ' ')
  const cjk = (s.match(/[\u3400-\u9fff]/g) || []).length
  const latin = (s.replace(/[\u3400-\u9fff]/g, ' ').match(/[A-Za-z0-9’']+/g) || []).length
  return cjk + latin
}
function cleanPostInput(input, base) {
  const str = (v, max = 200000) => typeof v === 'string' ? v.slice(0, max) : ''
  const pick = (value, fallback) => value === undefined ? fallback : value
  return {
    ...base,
    title: {zh: str(pick(input.title?.zh, base.title.zh), 200), en: str(pick(input.title?.en, base.title.en), 200)},
    body: {zh: str(pick(input.body?.zh, base.body.zh)), en: str(pick(input.body?.en, base.body.en))},
    date: DATE.test(input.date || '') ? input.date : base.date,
    kind: KINDS.includes(input.kind) ? input.kind : base.kind,
    format: FORMATS.includes(input.format)?input.format:formatOf(base),
    image: input.image === undefined ? base.image : (/^[a-z0-9][a-z0-9-]*$/i.test(input.image) ? input.image : ''),
    related: input.related === undefined ? base.related : (/^[a-z0-9-]+$/.test(input.related) ? input.related : ''),
    sample: input.sample === undefined ? base.sample : !!input.sample,
    updatedAt: now()
  }
}
async function writePublished(post) {
  for (const lang of ['zh', 'en']) {
    const meta = {title: post.title[lang], date: post.date, kind: post.kind, format:formatOf(post), image: post.image, related: post.related, sample: post.sample}
    await writeText(postPath(post.slug, lang), stringifyFrontmatter(meta, post.body[lang]))
  }
}

// ---------- http helpers ----------
const json = (res, status, data) => { res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'}); res.end(JSON.stringify(data)) }
async function readBody(req, limit = 8 * 1024 * 1024) {
  const chunks = []; let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) throw Object.assign(new Error('请求内容过大'), {status: 413})
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}
async function readJsonBody(req) {
  const buf = await readBody(req)
  if (!buf.length) return {}
  try { return JSON.parse(buf.toString('utf8')) } catch { throw Object.assign(new Error('无效的 JSON'), {status: 400}) }
}
function serveFile(res, file, {head = false} = {}) {
  const ext = path.extname(file).toLowerCase()
  const type = MIME[ext] || 'application/octet-stream'
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, {'Content-Type': 'text/plain; charset=utf-8'}); res.end('Not found'); return }
    res.writeHead(200, {'Content-Type': type, 'Content-Length': st.size, 'Cache-Control': ext === '.html' || ext === '.js' || ext === '.css' ? 'no-store' : 'public, max-age=60'})
    if (head) { res.end(); return }
    fs.createReadStream(file).pipe(res)
  })
}
const safeJoin = (base, rel) => {
  const target = path.resolve(base, '.' + path.sep + rel)
  return target === base || target.startsWith(base + path.sep) ? target : null
}

// ---------- auth ----------
const token = PASSWORD ? crypto.createHmac('sha256', PASSWORD).update('garden-studio').digest('hex') : ''
function authed(req) {
  if (!PASSWORD) return true
  const cookie = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith('studio='))
  return !!cookie && cookie.slice(7) === token
}

// ---------- uploads ----------
async function processImage(buf, kind, query) {
  let meta
  try { meta = await sharp(buf, {limitInputPixels: 60e6}).metadata() } catch { throw Object.assign(new Error('无法识别的图片格式'), {status: 400}) }
  if (!['jpeg', 'png', 'webp', 'gif', 'avif', 'tiff', 'heif'].includes(meta.format)) throw Object.assign(new Error('不支持的图片格式'), {status: 400})
  const stamp = Date.now().toString(36)
  let file, name, pipe
  if (kind === 'background') {
    name = 'art-' + stamp + '-' + crypto.randomBytes(3).toString('hex')
    await writeBackground(buf, BACKGROUNDS, name)
    return {name, url: '/backgrounds/' + name + '.webp'}
  } else if (kind === 'cover') {
    const slug = String(query.get('slug') || '')
    name = SLUG.test(slug) ? slug + '-cover' : 'cover-' + stamp
    file = path.join(PUBLIC, name + '.webp')
    pipe = sharp(buf).rotate().resize({width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true}).webp({quality: 82})
  } else if (kind === 'inline') {
    name = 'img-' + stamp + '-' + crypto.randomBytes(3).toString('hex')
    await fsp.mkdir(path.join(PUBLIC, 'uploads'), {recursive: true})
    file = path.join(PUBLIC, 'uploads', name + '.webp')
    pipe = sharp(buf).rotate().resize({width: 1400, fit: 'inside', withoutEnlargement: true}).webp({quality: 80})
  } else if (kind === 'avatar') {
    name = 'avatar'
    file = path.join(PUBLIC, 'avatar.webp')
    pipe = sharp(buf).rotate().resize({width: 320, height: 320, fit: 'cover', position: 'attention'}).webp({quality: 84})
  } else if (kind === 'photo') {
    const id = String(query.get('name') || '')
    if (!SLUG.test(id)) throw Object.assign(new Error('图片名只能使用小写字母、数字和连字符'), {status: 400})
    name = id
    file = path.join(PUBLIC, id + '.webp')
    pipe = sharp(buf).rotate().resize({width: 1800, height: 1800, fit: 'inside', withoutEnlargement: true}).webp({quality: 82})
  } else throw Object.assign(new Error('未知的上传类型'), {status: 400})
  const info = await pipe.toFile(file)
  return {name, file, url: '/' + path.relative(PUBLIC, file).replaceAll('\\', '/'), width: info.width, height: info.height, size: info.size, from: meta.format}
}

// ---------- routes ----------
async function handleApi(req, res, url) {
  const parts = url.pathname.split('/').filter(Boolean) // ['api', ...]
  const [, resource, a, b] = parts
  const method = req.method || 'GET'

  if (resource === 'health' && method === 'GET') return json(res, 200, {ok: true, name: 'Garden Studio', push: PUSH, auth: !!PASSWORD, root: ROOT})
  if (resource === 'login' && method === 'POST') {
    const body = await readJsonBody(req)
    if (!PASSWORD || body.password === PASSWORD) {
      const cookie = PASSWORD ? `studio=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=2592000` : 'studio=; Path=/; Max-Age=0'
      res.writeHead(200, {'Content-Type': 'application/json; charset=utf-8', 'Set-Cookie': cookie})
      return res.end(JSON.stringify({ok: true}))
    }
    return json(res, 401, {error: '密码不正确'})
  }
  if (!authed(req)) return json(res, 401, {error: '需要登录'})

  if(resource==='review' && method==='POST'){
    const draft = await readJsonBody(req)
    const current=cleanPostInput(draft,{body:{zh:'',en:''},title:{zh:'',en:''},image:'',related:''})
    current.slug=SLUG.test(draft.slug)?draft.slug:''
    return json(res,200,await review(await listPublished(), ROOT, current))
  }
  if (resource === 'overview' && method === 'GET') {
    const [pub, drafts] = await Promise.all([listPublished(), listDrafts()])
    const items = [...drafts.map(summary), ...pub.map(summary)].sort((x, y) => y.updatedAt.localeCompare(x.updatedAt))
    const {issues}=await review(pub,ROOT)
    return json(res, 200, {posts: items, issues, repo: await isRepo(), push: PUSH, counts: {all: items.length, drafts: drafts.length, published: pub.length}})
  }

  if (resource === 'posts' && !a && method === 'POST') {
    const body = await readJsonBody(req)
    const id = 'd:' + Date.now().toString(36) + crypto.randomBytes(3).toString('hex')
    const draft = normalizeDraft({id, format:body.format, slug: '', title: {zh: '', en: ''}, body: {zh: '', en: ''}, date: DATE.test(body.date || '') ? body.date : new Date().toISOString().slice(0, 10), kind: KINDS.includes(body.kind) ? body.kind : 'essay', createdAt: now(), updatedAt: now()})
    await writeJson(draftPath(id.slice(2)), draft)
    return json(res, 201, {ok: true, post: draft})
  }

  if (resource === 'posts' && a) {
    const id = decodeURIComponent(a)
    if (b === 'publish' && method === 'POST') return publishPost(res, id, await readJsonBody(req).catch(() => ({})))
    if (!b && method === 'GET') {
      const post = await readPost(id)
      return post ? json(res, 200, {post}) : json(res, 404, {error: '文章不存在'})
    }
    if (!b && method === 'PUT') {
      const post = await readPost(id)
      if (!post) return json(res, 404, {error: '文章不存在'})
      const input = await readJsonBody(req)
      if (post.status === 'draft') {
        const next = cleanPostInput(input, post)
        next.id = post.id
        next.slug = typeof input.slug === 'string' && SLUG.test(input.slug) ? input.slug : (input.slug === '' ? '' : post.slug)
        next.createdAt = post.createdAt
        await writeJson(draftPath(post.id.slice(2)), next)
        return json(res, 200, {ok: true, updatedAt: next.updatedAt, post: next})
      }
      const next = cleanPostInput(input, post)
      next.slug = post.slug
      await writePublished(next)
      return json(res, 200, {ok: true, updatedAt: next.updatedAt, post: next})
    }
    if (!b && method === 'DELETE') {
      const post = await readPost(id)
      if (!post) return json(res, 404, {error: '文章不存在'})
      if (post.status === 'draft') {
        await fsp.rm(draftPath(post.id.slice(2)), {force: true})
        return json(res, 200, {ok: true, git: {committed: false, pushed: false, message: '草稿已删除。'}})
      }
      const files = [postPath(post.slug, 'zh'), postPath(post.slug, 'en')]
      for (const f of files) await fsp.rm(f, {force: true})
      const gitResult = await commitFiles(files, `Remove: ${post.title.zh || post.slug} (${post.slug})`)
      return json(res, 200, {ok: true, git: gitResult})
    }
  }

  if (resource === 'upload' && method === 'POST') {
    const kind = url.searchParams.get('kind') || 'cover'
    const buf = await readBody(req, 40 * 1024 * 1024)
    if (!buf.length) return json(res, 400, {error: '没有收到文件'})
    if (kind === 'audio') {
      const name = url.searchParams.get('name') || ''
      if (!/^bwv\d+$/.test(name)) return json(res, 400, {error: '音频文件名无效'})
      const head = buf.subarray(0, 3).toString('latin1')
      const isMp3 = head === 'ID3' || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)
      if (!isMp3) return json(res, 400, {error: '请上传 MP3 音频文件'})
      await fsp.writeFile(path.join(PUBLIC, name + '.mp3'), buf)
      return json(res, 200, {ok: true, name, url: '/' + name + '.mp3', size: buf.length})
    }
    const result = await processImage(buf, kind, url.searchParams)
    return json(res, 200, {ok: true, ...result})
  }

  if (resource === 'data' && method === 'GET') {
    const data = {}
    for (const name of DATA_FILES) data[name] = await readJson(path.join(DATA, name + '.json'), null)
    return json(res, 200, {data})
  }
  if (resource === 'data' && a && method === 'PUT') {
    const name = a
    if (!DATA_FILES.includes(name)) return json(res, 404, {error: '未知的数据文件'})
    const value = await readJsonBody(req)
    const okShape = ['books', 'pictures', 'backgrounds'].includes(name) ? Array.isArray(value) : (value && typeof value === 'object' && !Array.isArray(value))
    if (!okShape) return json(res, 400, {error: '数据格式不正确'})
    if (name === 'music' && !Array.isArray(value.tracks)) return json(res, 400, {error: '曲目列表格式不正确'})
    const file = path.join(DATA, name + '.json')
    const files = [file]
    if (name === 'backgrounds') {
      if (!value.length) return json(res, 400, {error: '首页至少需要一张背景图'})
      const ids = new Set()
      for (const art of value) {
        if (!art || typeof art.id !== 'string' || !SLUG.test(art.id) || ids.has(art.id)
          || !Array.isArray(art.name) || art.name.length !== 2 || !art.name.every(t => typeof t === 'string')
          || ![art.x, art.y].every(n => Number.isFinite(n) && n >= 0 && n <= 100)) {
          return json(res, 400, {error: '背景信息无效，请检查图片名称和取景位置'})
        }
        ids.add(art.id)
        for (const suffix of ['.webp', '-small.webp','-1280.avif','-2160.avif']) {
          const image = path.join(BACKGROUNDS, art.id + suffix)
          if (!fs.existsSync(image)&&suffix.endsWith('.avif')) continue
          if (!fs.existsSync(image)) return json(res, 400, {error: '背景文件不存在，请重新上传'})
          files.push(image)
        }
      }
    }
    await writeJson(file, value)
    const gitResult = await commitFiles(files, `Update ${name}`)
    return json(res, 200, {ok: true, savedAt: now(), git: gitResult})
  }

  return json(res, 404, {error: '接口不存在'})
}

async function publishPost(res, id, options = {}) {
  const post = await readPost(id)
  if (!post) return json(res, 404, {error: '文章不存在'})
  const problems = []
  if (!post.slug) problems.push({field: 'slug', message: '请填写短名（小写字母、数字和连字符）'})
  else if (!SLUG.test(post.slug)) problems.push({field: 'slug', message: '短名只能包含小写字母、数字和连字符'})
  if (!DATE.test(post.date)) problems.push({field: 'date', message: '日期格式应为 YYYY-MM-DD'})
  if (!KINDS.includes(post.kind)) problems.push({field: 'kind', message: '分类无效'})
  if (!post.image && post.format!=='note') problems.push({field: 'cover', message: '请先上传封面图片'})
  for (const lang of ['zh', 'en']) {
    if (!post.title[lang].trim()) problems.push({field: lang + '.title', message: (lang === 'zh' ? '请填写中文标题' : 'Please add the English title')})
    if (!post.body[lang].trim()) problems.push({field: lang + '.body', message: (lang === 'zh' ? '请填写中文正文' : 'Please write the English body')})
  }
  if (post.status === 'draft' && SLUG.test(post.slug)) {
    const exists = (await readPublished(post.slug)) !== null
    if (exists && !options.overwrite) return json(res, 409, {error: '已存在同短名的文章：' + post.slug, code: 'slug-exists'})
  }
  if (problems.length) return json(res, 422, {error: problems[0].message, problems})

  const before = post.status === 'published' ? {updatedAt: post.updatedAt} : null
  await writePublished(post)
  if (post.status === 'draft') await fsp.rm(draftPath(post.id.slice(2)), {force: true})
  const files = [postPath(post.slug, 'zh'), postPath(post.slug, 'en')]
  const gitResult = await commitFiles(files, `${post.status === 'draft' ? 'Publish' : 'Update'}: ${post.title.zh || post.slug} (${post.slug})`)
  const saved = await readPublished(post.slug)
  return json(res, 200, {ok: true, id: saved.id, post: saved, git: gitResult, published: true, before})
}

// ---------- server ----------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`)
  try {
    if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url)
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end(); return }
    if(url.pathname==='/reading.css')return serveFile(res,path.join(HERE,'../src/reading.css'))
    if(/^\/type\/(eb-garamond|noto-serif-sc)\/(index\.css|wght-italic\.css|files\/[a-z0-9-]+\.woff2)$/.test(url.pathname)){
      return serveFile(res,path.join(HERE,'../node_modules/@fontsource-variable',url.pathname.slice(6)))
    }
    if (url.pathname.startsWith('/media/')) {
      const rel = decodeURIComponent(url.pathname.slice('/media/'.length))
      const file = safeJoin(PUBLIC, rel)
      if (!file) { res.writeHead(403); res.end(); return }
      return serveFile(res, file, {head: req.method === 'HEAD'})
    }
    const rel = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1))
    const file = safeJoin(UI_DIR, rel)
    if (!file) { res.writeHead(403); res.end(); return }
    return serveFile(res, file, {head: req.method === 'HEAD'})
  } catch (err) {
    const status = err.status || 500
    if (!res.headersSent) json(res, status, {error: err.message || '服务器错误'})
    else res.end()
  }
})

await fsp.mkdir(DRAFTS, {recursive: true})
server.listen(PORT, HOST, () => {
  console.log(`\n  Garden Studio  →  http://${HOST}:${PORT}`)
  console.log(`  Root: ${ROOT}`)
  console.log(`  Git push: ${PUSH ? 'on' : 'off'}${PASSWORD ? ' · password protected' : ''}\n`)
})

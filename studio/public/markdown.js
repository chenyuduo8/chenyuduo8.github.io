// Small Markdown <-> HTML converter for the visual editor.
// Supports the subset used by the journal: headings, paragraphs, quotes, lists, images, links, bold, italic, code, rules.

const escapeHtml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function inlineMd(text, mediaBase) {
  const mediaSrc = src => /^(https?:|data:|\/)/.test(src) ? src : mediaBase + src.replace(/^\/+/, '')
  const codes = []
  let s = escapeHtml(text)
  s = s.replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000` })
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g, (_, alt, src) => `<img src="${mediaSrc(src)}" alt="${alt}">`)
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => `<a href="${href}">${label}</a>`)
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/__([^_]+)__/g, '<strong>$1</strong>')
  s = s.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>')
  s = s.replace(/(^|[\s(])_([^_\n]+)_(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>')
  s = s.replace(/\u0000(\d+)\u0000/g, (_, n) => `<code>${codes[+n]}</code>`)
  return s
}

export function mdToHtml(md, {mediaBase = '/media/'} = {}) {
  const lines = String(md || '').replace(/\r\n?/g, '\n').split('\n')
  const out = []
  const inline = t => inlineMd(t, mediaBase)
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) { i++; continue }
    if (/^(-{3,}|\*{3,})$/.test(line.trim())) { out.push('<hr>'); i++; continue }
    let m = line.match(/^(#{2,4})\s+(.*)$/)
    if (m) { const level = Math.min(m[1].length, 4); out.push(`<h${level}>${inline(m[2].trim())}</h${level}>`); i++; continue }
    m = line.match(/^#\s+(.*)$/)
    if (m) { out.push(`<h2>${inline(m[1].trim())}</h2>`); i++; continue }
    if (/^\s*>\s?/.test(line)) {
      const buf = []
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) { buf.push(lines[i].replace(/^\s*>\s?/, '')); i++ }
      out.push(`<blockquote>${buf.map(inline).join('<br>')}</blockquote>`)
      continue
    }
    if (/^\s*[-*+]\s+/.test(line)) {
      const items = []
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*[-*+]\s+/, '')); i++ }
      out.push(`<ul>${items.map(x => `<li>${inline(x)}</li>`).join('')}</ul>`)
      continue
    }
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items = []
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*\d+[.)]\s+/, '')); i++ }
      out.push(`<ol>${items.map(x => `<li>${inline(x)}</li>`).join('')}</ol>`)
      continue
    }
    const buf = []
    while (i < lines.length && lines[i].trim() && !/^(#{1,6})\s|^\s*>\s?|^\s*[-*+]\s+|^\s*\d+[.)]\s+|^(-{3,}|\*{3,})\s*$/.test(lines[i])) {
      buf.push(lines[i].trim()); i++
    }
    out.push(`<p>${buf.map(inline).join('<br>')}</p>`)
  }
  return out.join('\n')
}

const escText = s => s.replace(/\\/g, '\\\\').replace(/([*_`\[\]])/g, '\\$1')
const escapeLineStart = line => line.replace(/^(\s*)(#{1,6}\s|>\s?|[-+*]\s|\d+[.)]\s)/, (_, a, b) => a + '\\' + b)
const mdSrc = src => src.replace(/^https?:\/\/[^/]+/, '').replace(/^\/media\//, '').replace(/^\/+/, '')
const BLOCKS = new Set(['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE', 'UL', 'OL', 'HR', 'FIGURE', 'PRE'])

function inlineToMd(node) {
  let out = ''
  for (const child of node.childNodes) {
    if (child.nodeType === 3) { out += escText(child.nodeValue.replace(/\u00a0/g, ' ')) }
    else if (child.nodeType === 1) {
      const tag = child.tagName
      if (tag === 'BR') out += '\n'
      else if (tag === 'STRONG' || tag === 'B') { const inner = inlineToMd(child).trim(); out += inner ? `**${inner}**` : '' }
      else if (tag === 'EM' || tag === 'I') { const inner = inlineToMd(child).trim(); out += inner ? `*${inner}*` : '' }
      else if (tag === 'CODE') out += '`' + child.textContent.replace(/\u00a0/g, ' ') + '`'
      else if (tag === 'A') { const href = child.getAttribute('href') || ''; const inner = inlineToMd(child) || href; out += href ? `[${inner}](${href})` : inner }
      else if (tag === 'IMG') out += `![${child.getAttribute('alt') || ''}](${mdSrc(child.getAttribute('src') || '')})`
      else if (BLOCKS.has(tag)) {
        const inner = inlineToMd(child).trim()
        if (inner) out += (out && !out.endsWith('\n') ? '\n' : '') + inner
      } else out += inlineToMd(child)
    }
  }
  return out
}

function paragraph(lines) {
  return lines.map(l => escapeLineStart(l.trim())).join('\n')
}

function blockToMd(el, out) {
  const tag = el.tagName
  if (tag === 'H1' || tag === 'H2') { const t = inlineToMd(el).trim(); if (t) out.push('## ' + t); return }
  if (tag === 'H3') { const t = inlineToMd(el).trim(); if (t) out.push('### ' + t); return }
  if (tag === 'H4' || tag === 'H5' || tag === 'H6') { const t = inlineToMd(el).trim(); if (t) out.push('#### ' + t); return }
  if (tag === 'HR') { out.push('---'); return }
  if (tag === 'BLOCKQUOTE') {
    const lines = []
    let buf = ''
    const flush = () => { const t = buf.trim(); if (t) lines.push(t); buf = '' }
    for (const child of el.childNodes) {
      if (child.nodeType === 3) buf += escText(child.nodeValue.replace(/\u00a0/g, ' '))
      else if (child.nodeType === 1) {
        if (child.tagName === 'BR') flush()
        else if (BLOCKS.has(child.tagName)) { flush(); blockToMd(child, lines) }
        else buf += inlineToMd({childNodes: [child]})
      }
    }
    flush()
    if (lines.length) out.push(lines.join('\n').split('\n').map(l => l ? '> ' + l : '>').join('\n'))
    return
  }
  if (tag === 'UL' || tag === 'OL') {
    const items = []
    let n = 1
    for (const li of el.children) {
      if (li.tagName !== 'LI') continue
      const text = inlineToMd(li).trim()
      if (!text) continue
      items.push((tag === 'OL' ? `${n++}. ` : '- ') + text.replace(/\n/g, '\n  '))
    }
    if (items.length) out.push(items.join('\n'))
    return
  }
  if (tag === 'FIGURE') { const img = el.querySelector('img'); if (img) out.push(`![${img.getAttribute('alt') || ''}](${mdSrc(img.getAttribute('src') || '')})`); return }
  if (tag === 'P' || tag === 'DIV' || tag === 'SECTION' || tag === 'ARTICLE') {
    const hasBlocks = Array.from(el.children).some(c => BLOCKS.has(c.tagName))
    if (hasBlocks) {
      let buf = ''
      const flush = () => { const t = buf.trim(); if (t) out.push(paragraph(t.split('\n'))); buf = '' }
      for (const child of el.childNodes) {
        if (child.nodeType === 1 && BLOCKS.has(child.tagName)) { flush(); blockToMd(child, out) }
        else if (child.nodeType === 1 && child.tagName === 'BR') buf += '\n'
        else buf += inlineToMd({childNodes: [child]})
      }
      flush()
    } else {
      const t = inlineToMd(el).trim()
      if (t) out.push(paragraph(t.split('\n')))
    }
    return
  }
  const t = inlineToMd(el).trim()
  if (t) out.push(paragraph(t.split('\n')))
}

export function htmlToMd(root) {
  const out = []
  let inlineBuf = ''
  const flush = () => { const t = inlineBuf.trim(); if (t) out.push(paragraph(t.split('\n'))); inlineBuf = '' }
  for (const node of root.childNodes) {
    if (node.nodeType === 3) { inlineBuf += escText(node.nodeValue.replace(/\u00a0/g, ' ')) }
    else if (node.nodeType === 1) {
      if (BLOCKS.has(node.tagName)) { flush(); blockToMd(node, out) }
      else if (node.tagName === 'BR') inlineBuf += '\n'
      else inlineBuf += inlineToMd({childNodes: [node]})
    }
  }
  flush()
  return out.join('\n\n').replace(/\n{3,}/g, '\n\n').trim()
}

export function countWords(text) {
  const s = String(text || '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/[#>*_`\-\[\]()]/g, ' ')
  const cjk = (s.match(/[\u3400-\u9fff]/g) || []).length
  const latin = (s.replace(/[\u3400-\u9fff]/g, ' ').match(/[A-Za-z0-9’']+/g) || []).length
  return cjk + latin
}

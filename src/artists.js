/**
 * Eight little websites, one per collaborator, each dressed in that artist's own world.
 * Each entry: html(person) returns the page, start(section, person, api) wires up anything that moves.
 */
import { asset } from './asset.js'
import { people, talents, videos } from './content.js'
import { sp } from './sprites.js'

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const $ = (s, r) => r.querySelector(s), $$ = (s, r) => [...r.querySelectorAll(s)]
const vid = (id) => videos.find((v) => v.id === id)

// ── parts every page uses ──
const emblem = (p, cls = '') => `<img class="emblem ${cls}" src="${asset(p.gif)}" alt="${esc(p.name)} emblem, spinning" draggable="false">`
const fx = (id) => `<canvas data-fx="${id}" aria-hidden="true"></canvas>`
export const vidCard = (id) => { const v = vid(id); return v ? `<button type="button" class="vid" data-video="${v.id}"><img src="${asset(v.poster)}" alt="" loading="lazy"><span><b>${esc(v.title)}</b><small>${esc(v.credit)} ${v.year}.</small></span></button>` : '' }
const vids = (p) => (p.videos.length ? `<div class="vids">${p.videos.map(vidCard).join('')}</div>` : '')
const pics = (p) => p.images.map((i) => `<figure><img src="${asset(i.src)}" alt="${esc(i.alt)}" loading="lazy"><figcaption>${esc(i.caption)}</figcaption></figure>`).join('')
const links = (p) => (p.links.length ? `<p class="links">${p.links.map((l) => `<a href="${l.href}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join(' ')}</p>` : '')
const used = (p) => (p.used.length ? `<ul class="used-tools" aria-label="Talents used">${p.used.map((t) => { const k = talents.find((x) => x.id === t); return `<li><a href="#about" data-talent="${t}">${sp('tool-' + t)}<span>${esc(k.name)}</span></a></li>` }).join('')}</ul>` : '')
const did = (p, f = (x) => esc(x)) => (p.did.length ? `<ol class="did">${p.did.map((d, i) => `<li>${f(d, i)}</li>`).join('')}</ol>` : '')
const gigs = (p) => (p.gigs?.length ? `<ul class="gigs">${p.gigs.map((g) => `<li>${esc(g)}</li>`).join('')}</ul>` : '')
const air = (p) => `<a class="air" data-air="${p.id}" href="#mixes" hidden>On air</a>`
const facts = (p) => [p.role, p.years].filter(Boolean).map(esc).join(', ')
const ring = (p) => { const i = people.indexOf(p), a = people.at(i - 1), b = people[(i + 1) % people.length]; return `<nav class="ring" aria-label="Collaborators web ring"><a href="#${a.id}">Back to ${esc(a.name)}</a><a href="#people">Web ring</a><a href="#${b.id}">On to ${esc(b.name)}</a></nav>` }

export const pages = {
  // ── orange paper, black smoke, something in there looking at you ──
  knxwledge: {
    html: (p) => `${fx('ink')}<div class="eyes" aria-hidden="true">${[[2, 22], [93, 30], [58, 83], [76, 89], [95.5, 72], [2.5, 88], [84, 6]].map(([x, y]) => `<i style="left:${x}%;top:${y}%"><b></b><b></b></i>`).join('')}</div>
      <div class="wrap"><header><h2>Knxwledge<i>_</i></h2><p class="kata" lang="ja">ノレッジ</p></header>
      <div class="tape"><div class="spine">${emblem(p)}<p>${facts(p)}</p>${air(p)}</div><div class="side"><h3>Side A</h3>${did(p, (d) => esc(d.toLowerCase().replaceAll(' / ', '/').replaceAll(' ', '_')))}${gigs(p)}${links(p)}</div><div class="side b"><h3>Side B</h3>${vids(p)}</div>${pics(p)}</div>${used(p)}${ring(p)}</div>`,
    start(el, p, { pointer, calm }) {
      const eyes = $$('.eyes i', el)
      const blink = () => { const e = eyes[Math.floor(Math.random() * eyes.length)]; e.classList.add('shut'); setTimeout(() => e.classList.remove('shut'), 130); setTimeout(blink, 400 + Math.random() * 1600) }
      if (!calm) blink()
      return () => { for (const e of eyes) { const r = e.getBoundingClientRect(), a = Math.atan2(pointer.y - r.top, pointer.x - r.left), d = Math.min(9, Math.hypot(pointer.y - r.top, pointer.x - r.left) / 26); e.style.transform = `translate(${Math.round(Math.cos(a) * d)}px,${Math.round(Math.sin(a) * d)}px)` } }
    },
  },
  // ── night driving ──
  ethereal: {
    html: (p) => `${fx('tunnel')}<div class="wrap"><header><p class="course">Now driving</p><h2 data-t="Ethereal">Ethereal</h2><p class="facts">${facts(p)}</p>${air(p)}</header>
      <div class="hud"><div class="laps"><h3>Laps</h3>${did(p)}${gigs(p)}${links(p)}</div><div class="mirror">${emblem(p)}</div><div class="tracks"><h3>Tracks</h3>${vids(p)}</div></div>
      <div class="dash"><p class="speed" aria-hidden="true"><b>000</b><span>km/h<br>of scrolling</span></p>${used(p)}</div>${ring(p)}</div>`,
    start(el) {
      const out = $('.speed b', el); let y = scrollY, v = 0
      return () => { v += (Math.min(388, Math.abs(scrollY - y) * 2.6) - v) * 0.16; y = scrollY; const s = String(Math.round(v)).padStart(3, '0'); if (out.textContent !== s) out.textContent = s }
    },
  },
  // ── black marker, white paper, a compass ──
  'erick-the-architect': {
    html: (p) => `${fx('stripes')}<div class="wrap"><div class="sheet"><div class="drawing"><svg viewBox="0 0 400 400" aria-hidden="true">${[30, 54, 79, 103, 128, 152, 176].map((r, i) => `<path pathLength="100" style="--i:${i}" d="${wobble(200, 200, r, i)}"/>`).join('')}<g class="compass"><path d="M200 200 L279 61 L292 68 Z M281 62 L331 316 L340 314 L296 60 Z"/><circle cx="287" cy="58" r="15"/><path d="M287 44 L291 14"/></g><circle cx="200" cy="200" r="7" fill="#f0448f" stroke="none"/></svg></div>
      <div class="notes"><div class="tag">${emblem(p)}</div><h2>Erick the Architect</h2><p class="facts">${facts(p)}</p>${air(p)}${did(p)}${gigs(p)}${links(p)}</div>${pics(p)}${used(p)}</div>${ring(p)}</div>`,
  },
  // ── his own site is a spreadsheet, so this had to be ──
  'zack-fox': {
    html: (p) => { const v = vid('zack-vs-barkeisha'), C = 'ABCDEFGH', cell = {
      B2: ['<h2>Zack Fox</h2>', 4, 2, '="ZACK FOX"'], F2: [emblem(p), 2, 3, '=SPIN(zack-fox.gif)'], B4: ['<b>What</b>', 2, 1, 'What'], D4: ['<b>Year</b>', 1, 1, 'Year'], E4: ['<b>Tool</b>', 1, 1, 'Tool'],
      B5: [esc(v.title), 2, 1, v.title], D5: [v.year, 1, 1, v.year], E5: ['Editing', 1, 1, 'Editing'], B6: ['Who showed up', 2, 1, 'Who showed up'], D6: ['Zack Fox, Ethereal', 2, 1, '=JOIN(", ", "Zack Fox", "Ethereal")'], B8: [vidCard(v.id), 4, 6, `=PLAY("${v.title}")`], F9: [used(p) || '', 2, 3, '=TOOLS(tripp)'] }
      const taken = new Set(); let rows = ''
      for (let r = 1; r <= 15; r++) { rows += `<tr><th scope="row">${r}</th>`; for (let c = 0; c < 8; c++) { const id = C[c] + r; if (taken.has(id)) continue; const k = cell[id]; if (k) { for (let i = 0; i < k[1]; i++) for (let j = 0; j < k[2]; j++) taken.add(C[c + i] + (r + j)); rows += `<td colspan="${k[1]}" rowspan="${k[2]}" class="full" data-f="${esc(k[3])}" data-c="${id}">${k[0]}</td>` } else rows += `<td data-c="${id}"></td>` } rows += '</tr>' }
      return `${fx('field')}<div class="wrap"><div class="sheetwin"><div class="ttl"><b>ZACK FOX DOT TRIPP</b>${air(p)}</div><div class="menus" aria-hidden="true"><span>File</span><span>Edit</span><span>View</span><span>Box</span><span>Grapple</span></div><div class="fbar"><b>A1</b><i>fx</i><span>Paint the empty cells</span></div><div class="grid"><table><thead><tr><th></th>${[...C].map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div><div class="tabs"><b>Sheet1</b><button type="button" class="wipeit">Clear the paint</button></div></div>${gigs(p)}${ring(p)}</div>` },
    start(el) {
      const ref = $('.fbar b', el), f = $('.fbar span', el), cols = ['#ea4335', '#fbbc04', '#34a853', '#4285f4', '#ff6d01', '#46bdc6', '#9900ff']
      let on = false, ink = 0
      const paint = (td) => { if (td && !td.classList.contains('full')) { td.style.background = cols[ink]; f.textContent = `=PAINT("${cols[ink]}")` } }
      el.addEventListener('pointerover', (e) => { const td = e.target.closest?.('td'); if (!td) return; ref.textContent = td.dataset.c; f.textContent = td.dataset.f || (td.style.background ? '=ART()' : ''); if (on) paint(td) })
      el.addEventListener('pointerdown', (e) => { const td = e.target.closest?.('td:not(.full)'); if (!td) return; if (e.pointerType === 'mouse') { e.preventDefault(); on = true } ink = (ink + 1) % cols.length; ref.textContent = td.dataset.c; if (e.pointerType === 'mouse') paint(td) })
      el.addEventListener('click', (e) => { const td = e.target.closest?.('td:not(.full)'); if (td) paint(td) })
      addEventListener('pointerup', () => { on = false })
      $('.wipeit', el).onclick = () => $$('td', el).forEach((t) => { t.style.background = '' })
    },
  },
  // ── a flyer from the copy shop ──
  father: {
    html: (p) => `${fx('xerox')}<div class="stamps" aria-hidden="true"></div><div class="rim" style="--e:url('${asset('emblems/father.png')}')" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <div class="wrap"><h2>Father</h2><div class="flyer"><div class="face">${emblem(p)}</div><div class="typed"><p class="facts">Atlanta. ${esc(p.years)}. ${p.did.map(esc).join(', ')} by Tripp.</p>${air(p)}${vids(p)}${gigs(p)}${links(p)}${used(p)}<button type="button" class="copyit">Make copies</button></div></div>${ring(p)}</div>`,
    start(el, p, { sound }) {
      const box = $('.stamps', el)
      const stamp = (x, y) => { const i = new Image(); i.src = asset('emblems/father.png'); i.style.cssText = `left:${x}px;top:${y}px;--r:${Math.round(Math.random() * 50 - 25)}deg;--z:${(1 + Math.random() * 2.4).toFixed(2)}`; box.append(i); if (box.children.length > 70) box.firstChild.remove(); sound.play('stamp') }
      el.addEventListener('click', (e) => { if (e.target.closest('a,button')) return; const r = box.getBoundingClientRect(); stamp(e.clientX - r.left, e.clientY - r.top) })
      $('.copyit', el).onclick = () => { for (let i = 0; i < 14; i++) setTimeout(() => stamp(Math.random() * box.clientWidth, Math.random() * box.clientHeight), i * 55) }
    },
  },
  // ── the lobby, after midnight ──
  'devin-morrison': {
    html: (p) => `${fx('lobby')}<div class="wrap"><h2><span>Devin</span> <span>Morrison</span></h2>
      <div class="lift"><p class="floor" aria-hidden="true"><b>L</b></p><button type="button" class="doors" aria-label="Call the elevator"><span class="car">${emblem(p)}</span><i></i><i></i></button></div>
      <div class="desk"><p>Please ring for the elevator.</p><p>${p.did.length ? '' : 'This floor is still being furnished.'}</p>${air(p)}${did(p)}${vids(p)}${gigs(p)}${links(p)}${used(p)}</div>${ring(p)}</div>`,
    start(el, p, { sound }) {
      const d = $('.doors', el), n = $('.floor b', el); let t
      d.onclick = () => {
        clearInterval(t)
        if (d.classList.toggle('open')) { sound.note(76, 0.9, 'bell'); setTimeout(() => sound.note(72, 1.2, 'bell'), 260); let i = 0; const f = ['5', '4', '3', '2', 'L']; t = setInterval(() => { n.textContent = f[i++]; if (i === f.length) clearInterval(t) }, 130) }
      }
    },
  },
  // ── cut paper, and an organ that works ──
  'cory-henry': {
    html: (p) => { const W = [0, 2, 4, 5, 7, 9, 11], nm = 'C C# D D# E F F# G G# A A# B'.split(' '); let k = ''; for (let i = 0; i < 24; i++) { const b = !W.includes(i % 12); k += `<button type="button" class="${b ? 'bk' : 'wk'}" data-n="${53 + i}" aria-label="${nm[(53 + i) % 12].replace('#', ' sharp')}"></button>` }
      return `<div class="mosaic" aria-hidden="true">${Array.from({ length: 90 }, (_, i) => `<i style="--c:var(--m${(i * 5 + Math.floor(i / 4) * 3) % 7});grid-column:span ${1 + ((i * 5) % 3)};grid-row:span ${1 + ((i * 3) % 2)}"></i>`).join('')}</div>
      <div class="wrap"><h2 aria-label="Cory Henry">${[...'Cory Henry'].map((c, i) => (c === ' ' ? '<br>' : `<span aria-hidden="true" style="--r:${((i * 37) % 17) - 8}deg;--y:${((i * 23) % 11) - 5}px">${c}</span>`)).join('')}</h2>
      <div class="plaque">${emblem(p)}${air(p)}<p>${p.did.length ? '' : 'Page under construction. The organ works, though.'}</p>${did(p)}${vids(p)}${gigs(p)}${links(p)}${used(p)}</div>
      <div class="organ"><div class="bars" role="group" aria-label="Drawbars">${[['16', 80], ['8', 100], ['4', 60], ['2', 30], ['1', 20]].map(([f, v]) => `<label><input type="range" min="0" max="100" value="${v}" aria-label="${f} foot drawbar"><span>${f}'</span></label>`).join('')}</div><div class="keys">${k}</div><p>Press, slide or type A to K.</p></div>${ring(p)}</div>` },
    start(el, p, { sound }) {
      const bars = $$('.bars input', el), mix = () => bars.map((b) => b.value / 100), held = new Map(); let visible = false
      const on = (id, key) => { if (!key || held.get(id)?.key === key) return; off(id); key.classList.add('down'); held.set(id, { key, stop: sound.organ(+key.dataset.n, mix()) }) }
      const off = (id) => { const h = held.get(id); if (h) { h.key.classList.remove('down'); h.stop(); held.delete(id) } }
      const keys = $('.keys', el), under = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.keys button')
      keys.addEventListener('pointerdown', (e) => { if (e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId); on(e.pointerId, under(e)) })
      keys.addEventListener('pointermove', (e) => { if (held.has(e.pointerId)) on(e.pointerId, under(e)) })
      for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => off(e.pointerId))
      keys.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); on('kb', e.target) } })
      keys.addEventListener('keyup', () => off('kb'))
      new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (!visible) [...held.keys()].forEach(off) }, { threshold: 0.6 }).observe($('.organ', el))
      const map = 'awsedftgyhujk'
      addEventListener('keydown', (e) => { const i = map.indexOf(e.key); if (visible && i > -1 && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) on('k' + e.key, $(`[data-n="${60 + i}"]`, el)) })
      addEventListener('keyup', (e) => off('k' + e.key))
    },
  },
  // ── a receipt, printed in space ──
  'dom-mclennon': {
    html: (p) => `${fx('void')}<div class="wrap"><i class="beam" aria-hidden="true"></i><div class="orbit">${emblem(p)}<i aria-hidden="true"></i><i aria-hidden="true"></i></div>
      <div class="receipt"><p>delivery receipt</p><h2>Dom McLennon</h2><p>[1] emblem, spinning</p><p>87 x 85 pixels</p><p>150 frames</p><p>4.5 seconds per loop</p><p>0.075 minutes</p><p>0.00125 hours</p><p>0.0000521 days</p><p><b class="turns">0</b> loops since you got here</p>${air(p)}${p.did.length ? did(p) : '<p class="dim">[2] credits: in transit</p>'}${vids(p)}${gigs(p)}${links(p)}${used(p)}</div>${ring(p)}</div>`,
    start(el) { const n = $('.turns', el); let t0 = 0; return (t) => { t0 ||= t; const s = ((t - t0) / 4.5).toFixed(1); if (n.textContent !== s) n.textContent = s } },
  },
}
function wobble(x, y, r, k) {
  let d = ''
  for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2 - 1.57, q = r + Math.sin(a * 5 + k * 2) * 2.2 + Math.sin(a * 9 + k) * 1.4 + (i > 37 ? (i - 37) * 1.6 : 0); d += `${i ? 'L' : 'M'}${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}` }
  return d
}

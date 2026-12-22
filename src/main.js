import { asset, isPreview } from './asset.js'
import { channels, mixes, people, shop, site, talents, videos } from './content.js'
import { esc, pages, vidCard } from './artists.js'
import { backgrounds } from './fx.js'
import { Live } from './live.js'
import { Sound } from './sound.js'
import { sp, Sprites } from './sprites.js'

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches
const root = document.documentElement
const landing = location.hash
const pointer = { x: innerWidth * 0.6, y: innerHeight * 0.5, mouse: false }
const sound = new Sound(), sprites = new Sprites(calm)
const person = (id) => people.find((p) => p.id === id)
const save = (k, v) => { try { v === undefined ? 0 : localStorage.setItem(k, v); return localStorage.getItem(k) } catch { return null } }
root.classList.toggle('mouse', fine)

/* ───────────── build the parts that come from content.js ───────────── */
$('#artists').outerHTML = people.map((p) => `<section id="${p.id}" class="page artist" data-name="${esc(p.name)}" data-path="collaborators/${p.id}">${pages[p.id]?.html(p) ?? ''}</section>`).join('')

const slot = (p) => `<a class="slot" href="#${p.id}" data-id="${p.id}"><img src="${asset(p.gif)}" alt="" draggable="false"><span>${esc(p.name)}</span><em class="air" data-air="${p.id}" hidden>On air</em></a>`
const free = () => '<a class="slot free" href="#contact"><span>Empty</span></a>'
for (const [id, list, size] of [['#frequent', people.filter((p) => p.frequent), 6], ['#past', people.filter((p) => !p.frequent), 6]]) $(id).innerHTML = list.map(slot).join('') + Array.from({ length: Math.max(0, Math.ceil(Math.max(size, list.length) / 3) * 3 - list.length) }, free).join('')

$('#tools').innerHTML = talents.map((t) => `<button type="button" data-talent="${t.id}" aria-pressed="false">${sp('tool-' + t.id)}<span>${esc(t.name)}</span></button>`).join('')
$('#reel').innerHTML = videos.map((v) => `<button type="button" class="tapebtn" data-video="${v.id}"><b>${esc(v.title)}</b><small>${v.year}</small></button>`).join('')
$('#tracks').innerHTML = mixes.map((m, i) => `<li>${m.file ? `<button type="button" data-mix="${i}">` : m.href ? `<a href="${m.href}" target="_blank" rel="noopener">` : '<div>'}<b>${esc(m.title)}</b><small>${esc([m.with && `for ${m.with}`, m.note, m.length].filter(Boolean).join(', '))}</small>${m.file ? '</button>' : m.href ? '</a>' : '</div>'}</li>`).join('')
$('#sets').innerHTML = channels.map((c) => `<a class="set" data-login="${c.login}" href="https://twitch.tv/${c.login}" target="_blank" rel="noopener">${sp('tv-off')}<span class="pic"></span><b>${esc(c.name)}</b><small>Asleep</small></a>`).join('')
$('#shelf').innerHTML = shop.map((s) => `<article class="good"><div class="plinth">${s.photo ? `<img src="${asset(s.photo)}" alt="${esc(s.name)}">` : sp(s.kind, 'spin', 1, 'spin')}</div><div class="box"><h3>${esc(s.name)}</h3><p>${esc(s.line)}</p>${s.price && s.url ? `<p class="price">${esc(s.price)}</p><a class="btn" href="${s.url}" target="_blank" rel="noopener">Buy</a>` : `<p class="price">Not on sale yet</p><a class="btn" href="mailto:${site.email}?subject=${encodeURIComponent(s.name)}">Ask about ${esc(s.name.toLowerCase())}</a>`}</div></article>`).join('')
$('#mailto').textContent = site.email
$('#mailto').href = 'mailto:' + site.email
$('#links').innerHTML = site.links.map((l, i) => `<li><a href="${l.href}" target="_blank" rel="noopener" style="--i:${i}">${esc(l.label)}</a></li>`).join('')
$('.pad').innerHTML = '123456789*0#'.split('').map((c) => `<i>${c}</i>`).join('')
$('#pmain').innerHTML = $$('.menu .block').map((b) => `<li><a href="${b.getAttribute('href')}">${b.textContent}</a></li>`).join('')
$('#ppeople').innerHTML = people.map((p) => `<li><a href="#${p.id}">${esc(p.name)}</a></li>`).join('')

// the scroll never ends: a second copy of the menu sits at the bottom, and arriving at it quietly puts you back at the top
const again = $('#menu').cloneNode(true)
again.removeAttribute('id'); again.dataset.again = ''; again.setAttribute('aria-hidden', 'true')
$$('a', again).forEach((a) => { a.tabIndex = -1 })
$('h1', again).outerHTML = $('h1', again).outerHTML.replace('<h1>', '<div class="h1">').replace('</h1>', '</div>')
$('#world').append(again)
// room to scroll past the copy, also when a phone hides its address bar
$('#world').insertAdjacentHTML('beforeend', '<div class="runoff" aria-hidden="true"></div>')

sprites.scan()
const bg = backgrounds({ calm, beat: () => sound.beat })
const sections = $$('.page')
const ids = sections.filter((s) => s.id).map((s) => s.id)

/* ───────────── getting around ───────────── */
const wipe = $('#wipe'), wx = wipe.getContext('2d')
const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21]
function dissolve(a, b, ms, mx, my) {
  return new Promise((done) => {
    const c = 10, w = (wipe.width = Math.ceil(innerWidth / c)), h = (wipe.height = Math.ceil(innerHeight / c)), t0 = performance.now(), far = Math.hypot(w, h)
    const draw = () => {
      const t = Math.min(1, (performance.now() - t0) / ms), k = a + (b - a) * t
      wx.clearRect(0, 0, w, h); wx.fillStyle = '#28256b'
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (k * 1.6 - Math.hypot(x - mx / c, y - my / c) / far * 0.6 > (BAYER[(y % 8) * 8 + (x % 8)] + 1) / 65) wx.fillRect(x, y, 1, 1)
      if (t < 1) return requestAnimationFrame(draw)
      done()
    }
    draw()
  })
}
let going = false
async function go(id, { quick = false, x = pointer.x, y = pointer.y } = {}) {
  const el = document.getElementById(id)
  if (!el || going) return
  going = true
  if (pause.open) pause.close()
  const move = () => { scrollTo({ top: id === 'menu' ? 0 : el.offsetTop, behavior: 'instant' }); history.replaceState(null, '', id === 'menu' ? location.pathname + location.search : '#' + id); mark() }
  if (calm || quick) move()
  else {
    sound.play('open')
    wipe.style.display = 'block'
    await dissolve(0, 1, 190, x, y)
    move()
    await new Promise((r) => setTimeout(r, 40))
    await dissolve(1, 0, 240, innerWidth / 2, innerHeight / 2)
    wipe.style.display = 'none'
  }
  el.tabIndex = -1
  el.focus({ preventScroll: true })
  going = false
}
let here = null
function mark() {
  const m = scrollY + innerHeight * 0.4
  let s = sections[0]
  for (const x of sections) if (x.offsetTop <= m) s = x
  if (s === here) return
  here = s
  const id = s.id || 'menu'
  $('#where').innerHTML = s.dataset.path.replace(/^(.+\/)/, '<i>$1</i>')
  root.dataset.at = id
  if (!going) history.replaceState(null, '', id === 'menu' ? location.pathname + location.search : '#' + id)
}
const step = (d) => { const i = ids.indexOf(here?.id || 'menu'); go(ids[(i + d + ids.length) % ids.length]) }
$('#prev').onclick = () => step(-1)
$('#next').onclick = () => step(1)
addEventListener('scroll', () => {
  if (scrollY > again.offsetTop) scrollTo({ top: scrollY - again.offsetTop, behavior: 'instant' })
  mark()
}, { passive: true })
addEventListener('wheel', (e) => { if (e.deltaY < 0 && scrollY <= 0 && !document.querySelector('dialog[open]')) scrollTo({ top: again.offsetTop - 1, behavior: 'instant' }) }, { passive: true })
addEventListener('resize', mark)
addEventListener('hashchange', () => { const id = location.hash.slice(1); if (id && id !== here?.id) openHash(location.hash) })

document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href^="#"]'), v = e.target.closest?.('[data-video]')
  if (v) { e.preventDefault(); return show(v.dataset.video) }
  if (!a || e.metaKey || e.ctrlKey) return
  e.preventDefault()
  if (a.dataset.talent) pick(a.dataset.talent)
  go(a.getAttribute('href').slice(1), e.clientX ? { x: e.clientX, y: e.clientY } : {})
})
function openHash(h, quick) {
  const id = decodeURIComponent(h.slice(1))
  if (videos.some((v) => v.id === id)) { go('watch', { quick }); show(id) } else if (document.getElementById(id)?.classList.contains('page')) go(id, { quick })
}

/* ───────────── main menu: point, and the clay hand points too ───────────── */
const HELLO = $('[data-say]').textContent
let typing
function say(text) {
  for (const p of $$('[data-say]')) { p.setAttribute('aria-label', text); p.dataset.to = text }
  if (calm) return $$('[data-say]').forEach((p) => { p.textContent = text })
  clearInterval(typing)
  let n = 0
  typing = setInterval(() => { n += 3; $$('[data-say]').forEach((p) => { p.innerHTML = `${esc(text.slice(0, n))}<span class="ghost">${esc(text.slice(n))}</span>` }); if (n >= text.length) clearInterval(typing) }, 24)
}
for (const nav of $$('.blocks')) {
  const hand = $('.pick', nav), list = $$('.block', nav)
  const point = (b) => {
    if (b.classList.contains('on')) return
    list.forEach((x) => x.classList.toggle('on', x === b))
    hand.style.transform = `translate(${b.offsetLeft + b.offsetWidth - 34}px,${b.offsetTop + b.offsetHeight - 62}px)`
    hand.classList.add('show')
    say(b.dataset.line)
    sound.play('hover')
  }
  list.forEach((b, i) => {
    b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && point(b))
    b.addEventListener('focus', () => point(b))
    b.addEventListener('keydown', (e) => {
      const cols = list.filter((x) => x.offsetTop === list[0].offsetTop).length, d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key]
      if (d && list[i + d]) { e.preventDefault(); list[i + d].focus() }
    })
  })
  nav.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'mouse') return; list.forEach((x) => x.classList.remove('on')); hand.classList.remove('show'); say(HELLO) })
}
addEventListener('keydown', (e) => { if (e.key.startsWith('Arrow') && here?.id === 'menu' && scrollY < innerHeight / 3 && document.activeElement === document.body && !e.altKey) { e.preventDefault(); $('.menu .block').focus() } })

/* ───────────── memory card ───────────── */
function peek(id) {
  const p = person(id), box = $('#save')
  if (box.dataset.id === (id ?? 'free')) return
  box.dataset.id = id ?? 'free'
  $$('.slot').forEach((s) => s.classList.toggle('on', s.dataset.id === id && Boolean(id)))
  if (!p) box.innerHTML = '<div><h3>Empty block</h3><p>Room for one more. Yours?</p></div>'
  else box.innerHTML = `<img src="${asset(p.gif)}" alt=""><div><h3>${esc(p.name)}</h3><p>${esc([p.role, p.years].filter(Boolean).join(', ') || 'Open to look around')}</p></div><div class="kit">${p.used.map((t) => sp('tool-' + t)).join('')}</div>`
  sprites.scan(box)
}
for (const s of $$('.slot')) for (const ev of ['pointerenter', 'focus']) s.addEventListener(ev, () => { peek(s.dataset.id); if (ev === 'pointerenter') sound.play('hover') })
peek(people[0].id)

/* ───────────── talents ───────────── */
function pick(id) {
  const t = talents.find((x) => x.id === id), who = people.filter((p) => p.used.includes(id)), v = videos.filter((x) => x.used?.includes(id))
  $$('#tools button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.talent === id)))
  $('#used').innerHTML = `<div><h4>${esc(t.name)}</h4><p>${esc(t.line)}</p></div><div class="for">${who.map((p) => `<a href="#${p.id}"><img src="${asset(p.gif)}" alt=""><span>${esc(p.name)}</span></a>`).join('')}${v.map((x) => `<button type="button" data-video="${x.id}"><img src="${asset(x.poster)}" alt=""><span>${esc(x.title)}</span></button>`).join('')}${id === 'dj' ? `<a href="#mixes">${sp('tool-dj')}<span>Mixes</span></a>` : ''}</div>`
  sprites.scan($('#used'))
}
$('#tools').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { pick(b.dataset.talent); sound.play('hover') } })
pick('direction')

/* ───────────── the TV ───────────── */
const tv = $('#tv'), screen = $('#screen'), clip = $('video', screen)
let tuned
function tune(v) {
  if (tuned === v) return
  tuned = v
  screen.dataset.video = v.id
  screen.setAttribute('aria-label', `Play ${v.title}`)
  $('img', screen).src = asset(v.poster)
  const f = v.loop || v.file
  clip.hidden = !f
  if (f) { clip.src = asset(f); clip.play().catch(() => {}) } else clip.removeAttribute('src')
  $$('.tapebtn').forEach((b) => b.classList.toggle('on', b.dataset.video === v.id))
  tv.classList.remove('zap'); void tv.offsetWidth; tv.classList.add('zap')
  sound.play('tick')
}
$$('.tapebtn').forEach((b) => { for (const ev of ['pointerenter', 'focus']) b.addEventListener(ev, () => tune(videos.find((v) => v.id === b.dataset.video))) })
tune(videos[0])

const theater = $('#theater'), film = $('.film', theater)
let showing = 0
function show(id) {
  showing = videos.findIndex((v) => v.id === id)
  const v = videos[showing]
  if (!v) return
  sound.pause()
  sound.play('open')
  $('h2', theater).textContent = v.title
  $('p', theater).textContent = `${v.credit} ${v.year}`
  film.innerHTML = v.file ? `<video src="${asset(v.file)}" poster="${asset(v.poster)}" controls autoplay playsinline></video>`
    : isPreview() ? `<a href="https://youtu.be/${v.youtube}" target="_blank" rel="noopener"><img src="${asset(v.poster)}" alt=""><b>Play on YouTube</b></a>`
      : `<iframe src="https://www.youtube-nocookie.com/embed/${v.youtube}?autoplay=1&rel=0&playsinline=1" title="${esc(v.title)}" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen></iframe>`
  if (!theater.open) theater.showModal()
  $('[data-close]', theater).focus()
}
function showLive(c) {
  $('h2', theater).textContent = `${c.name} is live`
  $('p', theater).textContent = `twitch.tv/${c.login}`
  film.innerHTML = `<iframe src="https://player.twitch.tv/?channel=${c.login}&parent=${location.hostname}" title="${esc(c.name)} on Twitch" allow="autoplay; fullscreen" allowfullscreen></iframe>`
  showing = -1
  if (!theater.open) theater.showModal()
}
$$('[data-step]', theater).forEach((b) => { b.onclick = () => show(videos[(showing + Number(b.dataset.step) + videos.length) % videos.length].id) })
theater.addEventListener('close', () => { if (!theater.open) film.innerHTML = ''; sound.play('close') })

/* ───────────── pause menu ───────────── */
const pause = $('#pause')
const openPause = () => { sound.play('open'); $$('a', pause).forEach((a) => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + here?.id)); pause.showModal() }
$('#pausebtn').onclick = openPause
for (const d of [pause, theater]) d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close() })
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !document.querySelector('dialog[open]') && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); openPause() }
  if (theater.open && showing >= 0 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && document.activeElement.tagName !== 'VIDEO') show(videos[(showing + (e.key === 'ArrowLeft' ? -1 : 1) + videos.length) % videos.length].id)
})

/* ───────────── turntable ───────────── */
const rec = $('#rec'), arm = $('.arm'), now = $('#now')
let turn = 0, grab = null
async function playMix(i) {
  const m = mixes[i]
  if (sound.track === i && sound.playing) return sound.pause()
  try { await sound.load(i, m); now.textContent = `Playing ${m.title}. ${m.note || ''}` } catch { now.textContent = `${m.title} would not play. Try again?` }
}
$('#tracks').addEventListener('click', (e) => { const b = e.target.closest('[data-mix]'); if (b) playMix(Number(b.dataset.mix)) })
const angle = (e) => { const r = rec.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) }
rec.addEventListener('pointerdown', (e) => { grab = { a: angle(e), t: e.timeStamp, moved: 0 }; rec.setPointerCapture(e.pointerId); if (sound.playing) sound.wire() })
rec.addEventListener('pointermove', (e) => {
  if (!grab) return
  const a = angle(e), d = Math.atan2(Math.sin(a - grab.a), Math.cos(a - grab.a))
  turn += d; grab.moved += Math.abs(d)
  if (sound.track >= 0) sound.scratch(-d, (e.timeStamp - grab.t) / 1000)
  grab.a = a; grab.t = e.timeStamp
})
const drop = () => { if (!grab) return; sound.endScratch(); if (grab.moved > 0.12) rec.dataset.dragged = '1'; grab = null }
rec.addEventListener('pointerup', drop); rec.addEventListener('pointercancel', drop)
rec.addEventListener('click', () => { if (rec.dataset.dragged) return delete rec.dataset.dragged; playMix(sound.track >= 0 ? sound.track : mixes.findIndex((m) => m.file)) })

/* ───────────── things you can spin ───────────── */
$$('.spin').forEach((el) => {
  const s = sprites.all.get(el)
  el.addEventListener('pointerdown', (e) => { s.held = { x: e.clientX, turn: s.turn }; s.vel = 0; s.px = e.clientX; el.setPointerCapture(e.pointerId) })
  el.addEventListener('pointermove', (e) => { if (!s.held) return; s.turn = s.held.turn + (e.clientX - s.held.x) / 16; s.vel = (e.clientX - s.px) / 10; s.px = e.clientX; sprites.frame(s, ((Math.floor(s.turn) % s.n) + s.n) % s.n) })
  for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, () => { s.held = null })
})

/* ───────────── who is live ───────────── */
const live = new Live(channels, (on, changed) => {
  const awake = channels.filter((c) => on.has(c.login))
  for (const el of $$('.set')) {
    const pic = on.get(el.dataset.login), i = $('.sp', el), is = Boolean(pic)
    if (el.classList.contains('live') !== is) { el.classList.toggle('live', is); sprites.set(i, is ? 'tv-on' : 'tv-off'); $('small', el).textContent = is ? 'On air' : 'Asleep' }
    $('.pic', el).style.backgroundImage = is && pic !== 'test' ? `url("${pic}")` : ''
    el.classList.toggle('test', pic === 'test')
  }
  for (const b of $$('[data-air]')) b.hidden = !awake.some((c) => c.person === b.dataset.air)
  const a = $('#onair')
  a.hidden = !awake.length
  $('span', a).textContent = awake.length === 1 ? `${awake[0].name} is live` : `${awake.length} live now`
  $('#livesay').textContent = awake.length ? `${awake.map((c) => c.name).join(' and ')} ${awake.length > 1 ? 'are' : 'is'} live right now.` : 'These TVs wake up when a channel goes live.'
  document.title = awake.length ? `(On air) Tripp Too Much` : 'Tripp Too Much'
  if (changed && awake.length) sound.play('wake')
})
$('#sets').addEventListener('click', (e) => { const el = e.target.closest('.set.live'); if (!el || isPreview() || !location.hostname || e.metaKey || e.ctrlKey) return; e.preventDefault(); showLive(channels.find((c) => c.login === el.dataset.login)) })
live.start()

/* ───────────── contact ───────────── */
const msg = $('#msg')
msg.addEventListener('input', () => { $('#flip output').textContent = `${msg.value.length}/600`; sound.play('tick') })
$('#flip').addEventListener('submit', (e) => { e.preventDefault(); location.href = `mailto:${site.email}?subject=${encodeURIComponent('From your website')}&body=${encodeURIComponent(msg.value)}` })
$('#copy').onclick = async (e) => { try { await navigator.clipboard.writeText(site.email); e.target.textContent = 'Copied' } catch { getSelection().selectAllChildren($('#mailto')); e.target.textContent = 'Selected' } setTimeout(() => { $('#copy').textContent = 'Copy' }, 1600) }

/* ───────────── bar, cursor, sound ───────────── */
const clock = () => { const t = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); $('#clock').textContent = t; $('.lcd time').textContent = t }
clock(); setInterval(clock, 5000)
const snd = $('#snd')
const mute = (on) => { sound.fx = on; snd.setAttribute('aria-pressed', String(on)); save('snd', on ? '1' : '0') }
snd.onclick = () => { mute(!sound.fx); sound.play('open') }
if (save('snd') === '1') mute(true)

const hand = $('#hand'), hs = sprites.all.get($('.sp', hand))
if (fine) {
  let idle
  const wear = (n) => sprites.set(hs.el, n)
  addEventListener('pointermove', (e) => {
    pointer.x = e.clientX; pointer.y = e.clientY; pointer.mouse = e.pointerType === 'mouse'
    if (!pointer.mouse) return
    hand.style.transform = `translate(${e.clientX}px,${e.clientY}px)`
    const t = e.target.closest?.('a,button,input,textarea,.spin,label,td')
    hand.classList.add('in')
    hand.classList.toggle('hot', Boolean(t))
    hand.classList.toggle('text', Boolean(e.target.closest?.('textarea,iframe')))
    if (!e.buttons) wear('cursor-point')
    clearTimeout(idle)
    idle = setTimeout(() => { if (!t) wear('cursor') }, 1400)
  }, { passive: true })
  addEventListener('pointerdown', (e) => { if (e.target.closest?.('.rec,.spin,input[type=range]')) wear('cursor-grab'); hand.classList.add('down') })
  addEventListener('pointerup', () => { wear('cursor-point'); hand.classList.remove('down') })
  document.addEventListener('pointerleave', () => hand.classList.remove('in'))
  // the hand has to sit above dialogs, which live in the browser's top layer
  for (const d of [pause, theater]) new MutationObserver(() => (d.open ? d : document.body).append(hand)).observe(d, { attributes: true, attributeFilter: ['open'] })
} else {
  hand.remove()
  addEventListener('pointerdown', (e) => { pointer.x = e.clientX; pointer.y = e.clientY }, { passive: true })
}

/* ───────────── go ───────────── */
const extras = people.map((p) => { const el = document.getElementById(p.id), f = pages[p.id]?.start?.(el, p, { pointer, calm, sound }); return f && { el, f, on: false } }).filter(Boolean)
const near = new IntersectionObserver((es) => es.forEach((e) => { e.target.classList.toggle('awake', e.isIntersecting); const x = extras.find((x) => x.el === e.target); if (x) x.on = e.isIntersecting }), { rootMargin: '60px' })
sections.forEach((s) => near.observe(s))
let last = 0
function frame(ms) {
  const t = ms / 1000, dt = Math.min(0.1, t - last)
  last = t
  sound.update(dt)
  sprites.tick(ms, pointer)
  bg.frame(t, pointer)
  if (!calm) for (const x of extras) if (x.on) x.f(t)
  if (sound.playing && !grab) turn += dt * 3.49
  if (root.dataset.at === 'mixes' || grab) {
    $('.sp', rec).style.transform = `rotate(${grab ? turn : Math.round(turn / 0.29) * 0.29}rad)`
    arm.style.transform = `rotate(${sound.track >= 0 && (sound.playing || grab) ? 24 + sound.progress * 20 : -4}deg)`
    rec.classList.toggle('playing', sound.playing)
    $$('#tracks [data-mix]').forEach((b) => b.classList.toggle('on', Number(b.dataset.mix) === sound.track && sound.playing))
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
mark()
if (landing) requestAnimationFrame(() => openHash(landing, true))
document.fonts?.ready.then(() => { if (landing && document.getElementById(landing.slice(1))?.classList.contains('page') && Math.abs(scrollY - document.getElementById(landing.slice(1)).offsetTop) < innerHeight) go(landing.slice(1), { quick: true }) })
if (import.meta.env.DEV) window.__tripp = { live, sound, sprites, go }

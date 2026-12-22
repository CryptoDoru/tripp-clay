import { asset } from './asset.js'

/** Every clay photo strip: [frame width, frame height, frames, stacked vertically?] */
const S = {
  title: [430, 216, 4, 1], 'h-collab': [0, 0, 3, 1], 'h-mixes': [0, 0, 3, 1], 'h-shop': [0, 0, 3, 1], 'h-about': [0, 0, 3, 1],
  knife: [240, 200, 9], fingers: [180, 200, 9], gram: [190, 200, 9], phone: [200, 160, 9], eye: [170, 170, 9], card: [150, 180, 9],
  sock: [190, 220, 12], pin: [190, 190, 12], 'tv-off': [230, 220, 4], 'tv-on': [230, 220, 4], walker: [80, 96, 8], pick: [96, 64, 4], palm: [260, 330, 2],
  moon: [120, 120, 4], spark: [40, 40, 4], cursor: [48, 48, 10], 'cursor-point': [48, 48, 4], 'cursor-grab': [48, 48, 2], record: [196, 196, 1], deck: [340, 246, 1], arm: [120, 200, 2],
}
for (const t of ['broadcast', 'direction', 'design', 'visuals', 'editing', 'dj', 'community', 'web']) S['tool-' + t] = [72, 72, 4]
/** The gramophone only turns as far left as its good side. */
const FIRST = { gram: 3 }
/** Clay headings: [width, height of one photo] */
export const HEADINGS = { 'h-collab': [536, 102], 'h-mixes': [265, 103], 'h-shop': [178, 95], 'h-about': [206, 96] }
for (const [k, [w, h]] of Object.entries(HEADINGS)) S[k] = [w, h, 3, 1]

/**
 * <i class="sp" data-s="knife" data-m="look" style="--k:1.5"></i>
 * data-m: loop (stop motion), look (turns toward the pointer), spin (turntable you can drag), still
 */
export class Sprites {
  constructor(calm) {
    this.calm = calm
    this.all = new Map()
    this.io = new IntersectionObserver((es) => es.forEach((e) => { const s = this.all.get(e.target); if (s) { s.on = e.isIntersecting; if (s.on) this.show(s) } }), { rootMargin: '300px' })
    this.t = 0
    this.last = 0
  }
  scan(root = document) { root.querySelectorAll('.sp').forEach((el) => this.add(el)) }
  add(el) {
    if (this.all.has(el)) return this.all.get(el)
    const s = { el, on: false, f: 0, turn: Math.random() * 12, drag: 0, m: el.dataset.m || 'loop', seed: Math.floor(Math.random() * 40) }
    this.all.set(el, s)
    this.set(el, el.dataset.s)
    this.io.observe(el)
    return s
  }
  set(el, name) {
    const s = this.all.get(el), d = S[name]
    if (!s || !d || s.name === name) return
    Object.assign(s, { name, n: d[2], v: d[3], f: Math.min(s.f, d[2] - 1), ready: false })
    el.style.setProperty('--w', d[0]); el.style.setProperty('--h', d[1])
    el.style.backgroundSize = d[3] ? `100% ${d[2] * 100}%` : `${d[2] * 100}% 100%`
    if (s.on) this.show(s)
    this.frame(s, s.m === 'look' ? 4 : 0)
  }
  show(s) { if (!s.ready) { s.ready = true; s.el.style.backgroundImage = `url("${asset(`clay/${s.name}.webp`)}")` } }
  frame(s, f) {
    s.f = f
    const p = s.n > 1 ? (f / (s.n - 1)) * 100 : 0
    s.el.style.backgroundPosition = s.v ? `0 ${p}%` : `${p}% 0`
  }
  /** Runs at the pace of stop motion, nine photos a second. */
  tick(now, pointer) {
    if (now - this.last < 110) return
    this.last = now
    this.t++
    for (const s of this.all.values()) {
      if (!s.on || !s.n || s.n < 2) continue
      if (s.m === 'look') {
        let f = 4
        if (pointer.mouse) { const r = s.el.getBoundingClientRect(); f = 4 + Math.round(Math.max(-1, Math.min(1, (pointer.x - r.left - r.width / 2) / Math.min(620, innerWidth * 0.42))) * 4) }
        else if (!this.calm) f = 4 + Math.round(Math.sin((this.t + s.seed) / 9) * 3)
        f = Math.max(f, FIRST[s.name] || 0)
        // step toward it one photo at a time so it reads as animation
        if (f !== s.f) this.frame(s, s.f + Math.sign(f - s.f))
      } else if (s.m === 'spin') {
        if (!s.held && !this.calm) s.turn += s.vel ? s.vel : 0.5
        if (s.vel) s.vel = Math.abs(s.vel) > 0.5 ? s.vel * 0.9 : 0
        this.frame(s, ((Math.floor(s.turn) % s.n) + s.n) % s.n)
      } else if (s.m === 'loop' && !this.calm && (s.n > 4 || (this.t + s.seed) % 2 === 0)) this.frame(s, (s.f + 1) % s.n)
    }
  }
}
export const sp = (name, mode = 'loop', k = 1, cls = '') => `<i class="sp ${cls}" data-s="${name}" data-m="${mode}" style="--k:${k}" aria-hidden="true"></i>`

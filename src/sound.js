import { asset } from './asset.js'

/** Mix player plus a handful of synthesized interface sounds. Nothing makes noise until someone asks for it. */
export class Sound {
  constructor() {
    this.fx = false
    this.el = new Audio()
    this.el.preload = 'none'
    this.el.crossOrigin = 'anonymous'
    this.track = -1
    this.beat = 0
    this.avg = 0
  }
  ctx() {
    if (!this.ac) {
      const AC = window.AudioContext || window.webkitAudioContext
      this.ac = new AC()
      this.out = this.ac.createGain()
      this.out.gain.value = 0.5
      this.out.connect(this.ac.destination)
      const n = (this.noise = this.ac.createBuffer(1, this.ac.sampleRate, this.ac.sampleRate)), d = n.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    }
    if (this.ac.state === 'suspended') this.ac.resume()
    return this.ac
  }
  env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(peak, t + a)
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d)
  }
  burst(freq, q, peak, dur, type = 'bandpass', to) {
    const ac = this.ctx(), t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain()
    s.buffer = this.noise
    f.type = type
    f.frequency.setValueAtTime(freq, t)
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur)
    f.Q.value = q
    this.env(g, t, 0.003, peak, dur)
    s.connect(f).connect(g).connect(this.out)
    s.start(t, Math.random() * 0.5, dur + 0.05)
  }
  tone(f0, f1, peak, dur, type = 'sine') {
    const ac = this.ctx(), t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain()
    o.type = type
    o.frequency.setValueAtTime(f0, t)
    o.frequency.exponentialRampToValueAtTime(f1, t + dur)
    this.env(g, t, 0.004, peak, dur)
    o.connect(g).connect(this.out)
    o.start(t)
    o.stop(t + dur + 0.05)
  }
  play(name) {
    if (!this.fx) return
    if (name === 'hover') { this.tone(300, 190, 0.09, 0.07, 'triangle'); this.burst(700, 1.2, 0.05, 0.05) }
    if (name === 'open') { this.burst(260, 0.8, 0.3, 0.16, 'lowpass', 900); this.tone(120, 260, 0.16, 0.16, 'triangle') }
    if (name === 'close') { this.tone(240, 100, 0.14, 0.16, 'triangle'); this.burst(300, 0.8, 0.16, 0.1, 'lowpass') }
    if (name === 'stamp') { this.burst(420, 0.7, 0.35, 0.09, 'lowpass'); this.tone(90, 50, 0.2, 0.08) }
    if (name === 'wake') [64, 67, 72, 76].forEach((n, i) => setTimeout(() => this.note(n, 0.3, 'square'), i * 90))
    if (name === 'tick') this.tone(1500, 1300, 0.03, 0.03, 'square')
  }

  /** One plucked note. n is a MIDI number. Only called from something the visitor pressed. */
  note(n, dur = 0.5, kind = 'bell') {
    const f = 440 * 2 ** ((n - 69) / 12)
    this.tone(f, f * 0.999, kind === 'bell' ? 0.22 : 0.05, dur, kind === 'bell' ? 'sine' : 'square')
    if (kind === 'bell') this.tone(f * 2.76, f * 2.75, 0.05, dur * 0.5)
  }
  /** A tonewheel organ: five sine waves per key and a slow spinning speaker. Returns a function that lets go of the key. */
  organ(n, bars) {
    const ac = this.ctx(), t = ac.currentTime, f = 440 * 2 ** ((n - 69) / 12), g = ac.createGain(), all = []
    if (!this.leslie) {
      this.leslie = ac.createGain(); this.leslie.gain.value = 0.8
      const lfo = ac.createOscillator(), d = ac.createGain(), pan = ac.createStereoPanner(), pd = ac.createGain()
      lfo.frequency.value = 6.4; d.gain.value = 0.16; pd.gain.value = 0.35
      lfo.connect(d).connect(this.leslie.gain); lfo.connect(pd).connect(pan.pan); lfo.start()
      this.leslie.connect(pan).connect(this.out)
    }
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.008)
    ;[0.5, 1, 2, 4, 8].forEach((m, i) => {
      if (!bars[i]) return
      const o = ac.createOscillator(), v = ac.createGain()
      o.frequency.value = f * m; v.gain.value = bars[i] * 0.5; o.connect(v).connect(g); o.start(t); all.push(o)
    })
    g.connect(this.leslie)
    this.burst(2600, 2, 0.05, 0.02)
    return () => { const e = ac.currentTime; g.gain.cancelScheduledValues(e); g.gain.setTargetAtTime(0.0001, e, 0.02); all.forEach((o) => o.stop(e + 0.2)) }
  }

  // ── mixes ──
  wire() {
    if (this.src) return
    const ac = this.ctx()
    this.src = ac.createMediaElementSource(this.el)
    this.an = ac.createAnalyser()
    this.an.fftSize = 512
    this.bins = new Uint8Array(this.an.frequencyBinCount)
    this.src.connect(this.an).connect(ac.destination)
    // scratch: filtered noise whose pitch follows the hand
    const s = ac.createBufferSource()
    s.buffer = this.noise
    s.loop = true
    this.sf = ac.createBiquadFilter()
    this.sf.type = 'bandpass'
    this.sf.Q.value = 1.6
    this.sg = ac.createGain()
    this.sg.gain.value = 0
    s.connect(this.sf).connect(this.sg).connect(this.out)
    s.start()
  }
  async load(i, mix) {
    if (this.track !== i) {
      this.track = i
      this.el.src = asset(mix.file)
      this.el.loop = Boolean(mix.loop)
    }
    this.wire()
    this.ctx()
    await this.el.play()
  }
  pause() { this.el.pause() }
  get playing() { return !this.el.paused && !this.el.ended }
  get progress() { return this.el.duration ? this.el.currentTime / this.el.duration : 0 }
  /** da: how far the platter was turned, in radians. One turn is 1.8s at 33 rpm. */
  scratch(da, dt) {
    const { el } = this
    if (el.duration) el.currentTime = Math.min(el.duration - 0.05, Math.max(0, el.currentTime - (da / (Math.PI * 2)) * 1.8))
    if (!this.sg) return
    const v = Math.min(1, Math.abs(da) / Math.max(dt, 0.008) / 16), t = this.ac.currentTime
    this.sf.frequency.setTargetAtTime(300 + v * 2600, t, 0.012)
    this.sg.gain.setTargetAtTime(v * 0.7, t, 0.012)
  }
  endScratch() { this.sg?.gain.setTargetAtTime(0, this.ac.currentTime, 0.02) }
  update(dt) {
    let e = 0
    if (this.an && this.playing) {
      this.an.getByteFrequencyData(this.bins)
      for (let i = 0; i < 4; i++) e += this.bins[i] / 1020
    }
    this.avg += (e - this.avg) * Math.min(1, dt * 2.5)
    const hit = e > this.avg * 1.12 && e > 0.3
    if (hit && this.beat < 0.3) this.onbeat?.()
    this.beat = hit ? 1 : Math.max(0, this.beat - dt * 4)
  }
}

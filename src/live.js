/**
 * Knows who is live on Twitch without an account or a key: Twitch serves a preview picture for channels
 * that are live and redirects to a "404" picture for ones that are not.
 */
const shot = (login) => `https://static-cdn.jtvnw.net/previews-ttv/live_user_${login}-440x248.jpg`

export class Live {
  constructor(channels, onchange) {
    this.channels = channels
    this.onchange = onchange
    this.on = new Map()
    const test = new URLSearchParams(location.search).get('live')
    this.test = test && channels.find((c) => c.login === test.toLowerCase())
  }
  async ask(login) {
    const r = await fetch(`${shot(login)}?t=${Math.floor(Date.now() / 6e4)}`, { cache: 'no-store', referrerPolicy: 'no-referrer' })
    if (!r.ok || r.redirected || /404_preview/.test(r.url)) return null
    return URL.createObjectURL(await r.blob())
  }
  async check() {
    const got = await Promise.all(this.channels.map((c) => (c === this.test ? 'test' : this.ask(c.login).catch(() => undefined))))
    let changed = false
    this.channels.forEach((c, i) => {
      const was = this.on.get(c.login), now = got[i]
      if (now === undefined) return // could not reach Twitch, so keep whatever we knew
      if (Boolean(was) !== Boolean(now)) changed = true
      if (was?.startsWith('blob:')) URL.revokeObjectURL(was)
      now ? this.on.set(c.login, now) : this.on.delete(c.login)
    })
    this.onchange(this.on, changed)
  }
  start() {
    const go = () => { clearTimeout(this.t); if (!document.hidden) this.check(); this.t = setTimeout(go, 9e4) }
    go()
    document.addEventListener('visibilitychange', () => { if (!document.hidden) go() })
  }
}

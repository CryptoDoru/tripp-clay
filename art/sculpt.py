"""python art/sculpt.py [name ...]   photographs the named sculptures (all of them by default)"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from clay import *

FONT = os.path.join(HERE, 'UnifrakturCook.ttf')
sin, cos, pi = math.sin, math.cos, math.pi
SW = list(np.linspace(-48, 48, 9))  # the nine angles a figure is shot from. The pointer picks one
G = 0.8

# ── body parts ──
def hand(P, curl=(0, 0, 0, 0), thumb=0.0, spread=1.0, arm=True):
    d = ball(P, (0, 0, 0), (.36, .19, .4))
    for i, (x, l) in enumerate([(-.27, .62), (-.09, .72), (.1, .67), (.27, .52)]):
        c = curl[i]; b = V(x * 1.05, 0, .28); a1, a2 = math.radians(c * 95), math.radians(c * 178); s = l * .52; w = x * .42 * spread
        k = b + V(w, -sin(a1) * s, cos(a1) * s); e = k + V(w * .7, -sin(a2) * s, cos(a2) * s)
        d = su(d, cap(P, b, k, .118, .108), k=.07); d = su(d, cap(P, k, e, .108, .092), k=.03)
    j = V(-.58, -.1 - thumb * .12, .1); e = V(-.78 + thumb * .62, -.12 - thumb * .2, .4 + thumb * .02)
    d = su(d, cap(P, (-.26, -.03, -.14), j, .14, .115), k=.09); d = su(d, cap(P, j, e, .115, .095), k=.04)
    return su(d, cap(P, (0, 0, -.3), (0, .02, -.98), .19, .25), k=.1) if arm else d
POINT = dict(curl=(.04, .92, 1, 1), thumb=.75)
FIST = dict(curl=(.95, .98, 1, 1), thumb=.8)
def eye(c, r, look=(0, -1, 0), lid=0.35, liftmat='red', white='white', n=None):
    """An eyeball: white, pupil, eyelid."""
    c = V(*c); f = V(*look); f = f / np.linalg.norm(f); lo, hi = c - r * 1.35, c + r * 1.35; q = r * .085
    ps = [Part(lambda P: ball(P, c, r), white, lo, hi, q, .0, .0, 0),
          Part(lambda P: ball(P, c + f * r * .62, (r * .47, r * .47, r * .47)), 'ink', lo, hi, q, 0, 0, 0)]
    if lid is not None:
        def l(P):
            s = np.maximum(ball(P, c, r * 1.13), -ball(P, c, r * .98)); cut = (P[..., 2] - c[2]) * -1 + r * (1 - 2 * lid) + (P[..., 1] - c[1]) * .25
            return np.maximum(s, cut)
        ps.append(Part(l, liftmat, lo, hi, q, .01, .004, 0))
    return ps
def moved(ps, T):  # push a transform into finished parts
    out = []
    for p in ps:
        q = Part(p.f, p.mat, p.lo, p.hi, p.res, p.lump, p.fine, p.prints, p.tone); q.M = T; out.append(q)
    return out

# ── the cast ──
def knife(tools=True, lid=.3):
    ps = [Part(lambda P: su(cap(P, (-.62, 0, 0), (.62, 0, 0), .34), box(P, (0, 0, 0), (.62, .24, .32), .1), k=.08), 'red', (-1.15, -.5, -.5), (1.15, .5, .5), .028, .03, .008, 8),
          Part(lambda P: box(P, (0, .02, .3), (.72, .1, .08), .03), 'steel', (-.9, -.25, .1), (.9, .25, .5), .03, .01, .004, 0),
          Part(lambda P: np.minimum(ball(P, (-.78, -.3, -.02), (.08, .05, .08)), ball(P, (.78, -.3, -.02), (.08, .05, .08))), 'steel', (-1, -.45, -.2), (1, -.15, .2), .025, 0, 0, 0),
          Part(lambda P: tube(P, [(-.3, -.3, -.12), (-.12, -.33, -.19), (.12, -.33, -.19), (.3, -.3, -.12)], .035), 'ink', (-.5, -.5, -.35), (.5, -.15, 0), .02, 0, 0, 0)]
    ps += eye((-.24, -.2, .33), .23, (.0, -1, .05), lid) + eye((.24, -.2, .33), .23, (0, -1, .05), lid * .8)
    if tools:
        def blade(P): q = rot(P, 1, -52, (-.6, .04, .2)); return np.maximum(box(q, (-.6, .04, .78), (.16, .035, .62), .03), (q[..., 0] + .6) * .8 + (q[..., 2] - 1.3) * .6)
        def ant(P): return su(tube(P, [(.62, .04, .2), (.98, .04, .8), (1.22, .04, 1.2)], [.05, .035, .025]), ball(P, (1.24, .04, 1.24), .09), k=.03)
        def screw(P):
            d = tube(P, [(.68, .04, .02)] + [(1.1 + .16 * j / 3, .04 + .09 * cos(j * 1.5), -.02 + .1 * sin(j * 1.5)) for j in range(9)], .045); return d
        ps += [Part(blade, 'steel', (-1.75, -.12, .05), (-.35, .22, 1.35), .026, .008, .004, 3), Part(ant, 'steel', (.45, -.15, .0), (1.45, .25, 1.45), .024, .004, .002, 0),
               Part(lambda P: ball(P, (1.24, .04, 1.24), .11), 'red', (1.05, -.15, 1.05), (1.45, .25, 1.45), .024, 0, 0, 0), Part(screw, 'steel', (.5, -.25, -.3), (1.8, .35, .3), .024, .004, .003, 0),
               Part(lambda P: su(tube(P, [(-.62, .04, -.1), (-1.0, .04, -.38)], [.06, .05]), cyl(P, (-1.2, .04, -.52), .27, .035), k=.03), 'ink', (-1.6, -.15, -.9), (-.4, .25, .1), .024, .006, .004, 0),
               Part(lambda P: cyl(P, (-1.2, .0, -.52), .1, .04), 'tan' if 'tan' in RAMP else 'sand', (-1.4, -.15, -.7), (-1.0, .2, -.35), .02, 0, 0, 0)]
    return ps
def fingers(i=0):
    ps = [Part(lambda P: hand(P + V(0, 0, .15), spread=1.35), 'pink', (-1.1, -.55, -1.25), (.95, .5, 1.3), .028, .03, .008, 10)]
    for (x, z), m in zip([(-.62, .98), (-.2, 1.16), (.23, 1.08), (.62, .82), (-.82, .22)], ('red', 'acid', 'blue', 'bone', 'red')):
        for s in (-1, 1): ps += eye((x + s * .062, -.12, z - .15), .058, (0, -1, 0), None)
        ps.append(Part(lambda P, x=x, z=z: tube(P, [(x - .05, -.13, z - .3), (x, -.14, z - .33), (x + .05, -.13, z - .3)], .016), 'ink', (x - .12, -.25, z - .42), (x + .12, 0, z - .2), .013, 0, 0, 0))
    for (x, z), m in zip([(-.62, .98), (-.2, 1.16), (.23, 1.08), (.62, .82)], ('red', 'acid', 'blue', 'bone')):
        ps.append(Part(lambda P, x=x, z=z: np.maximum(ball(P, (x, .0, z - .03), (.15, .15, .17)), -(P[..., 2] - z + .06)), m, (x - .22, -.22, z - .15), (x + .22, .22, z + .25), .02, .01, .005, 0))
    return ps
def gram(i=0):
    def horn(P):
        c = V(.05, -.1, .35); q = rot(P, 0, -28, c) - c; h = q[..., 1] * -1; r = np.hypot(q[..., 0], q[..., 2]); th = np.arctan2(q[..., 2], q[..., 0])
        R = .07 + .82 * np.clip((h + .55) / 1.05, 0, 1) ** 2.4 * (1 + .07 * np.cos(th * 8)); d = (np.abs(r - R) - .035) * .7
        return np.maximum(d, np.maximum(h - .5, -h - .6))
    return [Part(horn, 'pink', (-1.1, -1.1, -.6), (1.2, .8, 1.35), .03, .02, .008, 6), Part(lambda P: tube(P, [(.05, .42, .1), (.05, .52, -.2), (.05, .35, -.5)], [.08, .08, .09]), 'steel', (-.2, .1, -.7), (.3, .8, .3), .028, .004, 0, 0),
            Part(lambda P: su(box(P, (0, 0, -.85), (.72, .62, .2), .08), box(P, (0, 0, -1.08), (.82, .72, .07), .05), k=.05), 'sand', (-1, -.9, -1.3), (1, .9, -.5), .034, .03, .01, 8),
            Part(lambda P: cyl(P, (0, 0, -.62), .6, .035), 'ink', (-.75, -.75, -.75), (.75, .75, -.5), .026, .004, .004, 0), Part(lambda P: cyl(P, (0, 0, -.57), .2, .03), 'red', (-.3, -.3, -.65), (.3, .3, -.5), .02, 0, 0, 0)]
def sock(i=0, pinned=True, mat='red'):
    leg = lambda P: su(cap(P, (.18, 0, .85), (.2, 0, -.35), .36, .33), cap(P, (.18, 0, -.5), (-.55, 0, -.72), .34, .29), k=.18)
    cutz = lambda P, a, b: np.maximum(P[..., 2] - b, a - P[..., 2])
    ps = [Part(lambda P: ss(leg(P), cap(P, (.18, 0, .95), (.18, 0, 1.6), .27), k=.04), mat, (-1.05, -.55, -1.2), (.75, .55, 1.3), .03, .03, .01, 8),
          Part(lambda P: su(torus(P, (.18, 0, 1.02), .3, .1, 2), torus(P, (.18, 0, .88), .31, .1, 2), k=.05), 'bone', (-.4, -.6, .65), (.75, .6, 1.25), .028, .015, .008, 2),
          Part(lambda P: np.maximum(leg(P) - .025, cutz(P, .28, .44)), 'blue', (-.4, -.6, .2), (.75, .6, .55), .026, .01, .006, 0), Part(lambda P: np.maximum(leg(P) - .025, cutz(P, -.02, .13)), 'acid', (-.4, -.6, -.15), (.75, .6, .25), .026, .01, .006, 0),
          Part(lambda P: np.maximum(leg(P) - .025, P[..., 0] + .52), 'bone', (-1.05, -.5, -1.2), (-.4, .5, -.3), .028, .012, .006, 2), Part(lambda P: np.maximum(leg(P) - .025, ball(P, (.5, 0, -.68), .33)), 'bone', (.1, -.5, -1.15), (.75, .5, -.2), .028, .012, .006, 2)]
    if pinned: ps += [Part(p.f, p.mat, p.lo, p.hi, p.res, p.lump, p.fine, p.prints) for p in pin(.3, (.16, -.37, .62), .3)]
    return ps
def pin(r=.95, c=(0, 0, 0), k=1.0):
    x, y, z = c; e = r / .95
    f = [Part(lambda P: ball(P, c, (r, r * .22, r)), 'acid', (x - r * 1.1, y - r * .4, z - r * 1.1), (x + r * 1.1, y + r * .4, z + r * 1.1), .03 * e + .003, .012 * k, .006 * k, 5 if k == 1 else 0),
         Part(lambda P: torus(P, (x, y + .04 * e, z), r * .93, r * .09), 'steel', (x - r * 1.1, y - r * .3, z - r * 1.1), (x + r * 1.1, y + r * .3, z + r * 1.1), .026 * e + .002, .008 * k, .004 * k, 0),
         Part(lambda P: tube(P, [(x + r * a, y - r * .2, z + r * b) for a, b in ((-.42, -.2), (-.2, -.4), (.12, -.43), (.42, -.18))], r * .055), 'ink', (x - r * .6, y - r * .4, z - r * .6), (x + r * .6, y, z), .02 * e + .002, 0, 0, 0)]
    for s in (-1, 1): f += eye((x + s * r * .3, y - r * .16, z + r * .22), r * .2, (0, -1, 0), .3 if s < 0 else .15, 'moss' if 'moss' in RAMP else 'blue')
    if k == 1: f.append(Part(lambda P: tube(P, [(-.6, .3, -.05), (0, .36, 0), (.6, .3, .05)], .035), 'steel', (-.8, .1, -.2), (.8, .5, .2), .024, 0, 0, 0))
    return f
def phone(i=0):
    base = lambda P: su(box(P, (0, .05, -.72), (.92, .6, .12), .1), box(P, (0, .12, -.42), (.6, .42, .32), .16), k=.22)
    hs = lambda P: su(tube(P, [(-.78, 0, .28), (-.5, 0, .5), (0, 0, .58), (.5, 0, .5), (.78, 0, .28)], [.13, .15, .15, .15, .13]), cap(P, (-.88, 0, .24), (-.94, 0, .0), .24, .27), cap(P, (.88, 0, .24), (.94, 0, .0), .24, .27), k=.1)
    ps = [Part(base, 'red', (-1.15, -.75, -1.0), (1.15, .85, .1), .032, .03, .008, 8), Part(hs, 'red', (-1.35, -.45, -.4), (1.35, .45, .9), .03, .02, .008, 6),
          Part(lambda P: np.minimum(cap(P, (-.36, .1, -.1), (-.36, .1, .28), .09), cap(P, (.36, .1, -.1), (.36, .1, .28), .09)), 'steel', (-.6, -.1, -.3), (.6, .3, .5), .03, 0, 0, 0),
          Part(lambda P: rot_cyl(P, (0, -.36, -.4), .36, .05), 'bone', (-.5, -.6, -.9), (.5, -.1, .1), .024, .004, .004, 0)]
    def holes(P):
        d = None
        for a in range(10):
            t = math.radians(40 + a * 28); q = V(.25 * cos(t), -.42 - .02, -.4 + .25 * sin(t)); e = ball(rotp(P), q, (.05, .06, .05)); d = e if d is None else np.minimum(d, e)
        return d
    rotp = lambda P: rot(P, 0, 20, (0, -.36, -.4))
    ps.append(Part(holes, 'ink', (-.5, -.7, -.9), (.5, -.1, .1), .018, 0, 0, 0))
    ps.append(Part(lambda P: tube(P, [(-1.0, .1, -.72)] + [(-1.1 - .07 * cos(j * 1.6), .1 + .07 * sin(j * 1.6), -.66 + j * .045) for j in range(14)], .03), 'ink', (-1.35, -.1, -.9), (-.8, .3, .1), .022, 0, 0, 0))
    return ps
def rot_cyl(P, c, r, h): return cyl(rot(P, 0, 20, c), c, r, h)
def watcher(look=(0, -1, 0), lid=.25):
    f = V(*look) / np.linalg.norm(look); r = .86
    patch = lambda P, k, a: np.maximum(ball(P, (0, 0, 0), r * k), r * a - P @ f)
    ps = [Part(lambda P: ball(P, (0, 0, 0), r), 'white', (-1, -1, -1), (1, 1, 1), .034, .012, .004, 0), Part(lambda P: patch(P, 1.02, .80), 'blue', (-1, -1.1, -1), (1, 1, 1), .026, .008, .008, 0),
          Part(lambda P: patch(P, 1.05, .945), 'ink', (-1, -1.1, -1), (1, 1, 1), .022, 0, 0, 0), Part(lambda P: ball(P, V(*(f * r * 1.02)) + V(-.13, 0, .15), .055), 'white', (-1, -1.1, -1), (1, 1, 1), .022, 0, 0, 0)]
    def lids(P):
        s = np.maximum(ball(P, (0, 0, 0), r * 1.14), -ball(P, (0, 0, 0), r * .98)); z = P[..., 2]; y = P[..., 1]
        top = z - r * (1 - 1.75 * lid) - y * .5 - .12; bot = -z - r * (.62 - .25 * lid) - y * .5; return np.maximum(s, -np.maximum(top, bot))
    def vein(P):
        d = None
        for a in (20, 160, 200, 340):
            t = math.radians(a); q = [(sin(b) * cos(t + .3 * sin(b * 9)) * r, -cos(b) * r, sin(b) * sin(t + .3 * sin(b * 9)) * r) for b in np.linspace(.95, 1.5, 5)]
            e = tube(P, q, .017); d = e if d is None else np.minimum(d, e)
        return d
    return ps + [Part(lids, 'pink', (-1.1, -1.1, -1.1), (1.1, 1.1, 1.1), .03, .02, .008, 5), Part(vein, 'red', (-1, -1, -1), (1, .4, 1), .022, 0, 0, 0)]
def tv(awake, i=0):
    k = 0 if awake else 1; b = .03 * sin(i * pi / 2) * k
    body = lambda P: ss(su(box(P, (0, 0, b), (1.0, .55, .78 + b), .22), box(P, (0, .55, b), (.7, .4, .5), .2), k=.15), box(P, (-.14, -.6, b + .02), (.68, .2, .54), .14), k=.05)
    ps = [Part(body, 'sand', (-1.3, -.9, -1.1), (1.3, 1.1, 1.1), .036, .035, .01, 12), Part(lambda P: box(P, (-.14, -.32, b + .02), (.74, .1, .6), .06), 'ink', (-1.1, -.6, -.8), (.8, -.1, .8), .034, .01, .004, 0),
          Part(lambda P: np.minimum(cyl(P, (.77, -.56, .34 + b), .13, .09), cyl(P, (.77, -.56, -.02 + b), .13, .09)), 'red', (.55, -.75, -.25), (1, -.4, .6), .024, .008, .004, 0),
          Part(lambda P: np.minimum(tube(P, [(-.6, -.05, -.7), (-.72, -.1, -1.12), (-.95, -.3, -1.2)], [.14, .11, .13]), tube(P, [(.6, -.05, -.7), (.72, -.1, -1.12), (.95, -.3, -1.2)], [.14, .11, .13])), 'pink', (-1.3, -.6, -1.4), (1.3, .3, -.5), .032, .02, .006, 2)]
    w = .12 * sin(i * pi / 2)
    tips = [(-.72 - w, .1, 1.62), (.72 + w, .1, 1.7)] if awake else [(-1.35, -.1, 1.0 + w * .4), (1.3, -.15, .92 - w * .4)]
    mids = [(-.35, .1, 1.2), (.35, .1, 1.25)] if awake else [(-.62, .05, 1.42), (.6, .05, 1.38)]
    for (t, m, s) in zip(tips, mids, (-1, 1)):
        ps.append(Part(lambda P, t=t, m=m, s=s: tube(P, [(s * .12, .1, .75), m, t], [.07, .055, .05]), 'steel', (min(0, 1.6 * s) - .1, -.35, .6), (max(0, 1.6 * s) + .1, .4, 2.0), .03, .004, .003, 0))
        ps += eye(t, .24, (0, -1, .05) if awake else (0, -1, -.4), .12 if awake else 1.05, 'pink')
    if awake: ps.append(Part(lambda P: np.minimum(tube(P, [(-1.0, -.1, 0), (-1.4, -.2, .2), (-1.55, -.3, .75 + w)], [.13, .11, .14]), tube(P, [(1.0, -.1, 0), (1.4, -.2, .2), (1.55, -.3, .75 - w)], [.13, .11, .14])), 'pink', (-1.8, -.6, -.3), (1.8, .2, 1.05), .034, .02, .006, 2))
    return ps
def walker(i, n=8):
    a = i / n * 2 * pi; up = .07 * abs(sin(a)); ps = []
    def legs(P):
        d = None
        for s in (0, pi):
            x = .42 * sin(a + s); z = -1.0 + .22 * max(0, cos(a + s)); y = -.18 if s else .18; k = (x * .5 + .16, y, -.52 + up); e = tube(P, [(.0, y * .7, -.2 + up), k, (x, y, z)], [.12, .1, .1]); e = su(e, cap(P, (x - .04, y, z - .02), (x + .24, y, z - .05), .11, .13), k=.05); d = e if d is None else np.minimum(d, e)
        return d
    ps = [Part(legs, 'red', (-.8, -.5, -1.3), (.95, .5, .1), .028, .01, .006, 0)]
    return ps + eye((0, 0, .28 + up), .55, (.75, -.7, .05), .32, 'pink')

# ── tools: one per talent ──
def t_antenna():
    q = lambda P: rot(P, 0, 14, (0, 0, .3)); c = (0, -.95, .3)
    return [Part(lambda P: su(cap(P, (0, .2, -.8), (0, .2, .1), .1, .08), ball(P, (0, .1, -.95), (.5, .4, .13)), k=.08), 'steel', (-.7, -.5, -1.2), (.7, .7, .3), .03, .01, .005, 2),
            Part(lambda P: np.maximum(np.maximum(ball(q(P), c, 1.32), -ball(q(P), c, 1.2)), -q(P)[..., 1] - .02), 'red', (-1.15, -.6, -.9), (1.15, .8, 1.5), .03, .015, .006, 4),
            Part(lambda P: tube(q(P), [(0, .3, .3), (0, -.35, .3)], .05), 'steel', (-.2, -.6, 0), (.2, .5, .7), .024, 0, 0, 0), Part(lambda P: ball(q(P), (0, -.42, .3), .15), 'acid', (-.3, -.8, 0), (.3, -.1, .7), .024, 0, 0, 0)]
def t_eye(): return [Part(lambda P: tube(P, [(.25, 0, -1), (-.2, .05, -.65), (.12, 0, -.3), (0, 0, .1)], [.24, .17, .15, .2]), 'red', (-.7, -.4, -1.3), (.7, .5, .3), .03, .02, .008, 3)] + eye((0, 0, .4), .62, (-.2, -1, .15), .3, 'red')
def t_pencil():
    r = lambda P: rot(P, 1, 38)
    return [Part(lambda P: cap(r(P), (0, 0, -.62), (0, 0, .5), .27), 'acid', (-1.1, -.5, -1.1), (1.1, .5, 1.1), .032, .02, .008, 4), Part(lambda P: su(cap(r(P), (0, 0, .62), (0, 0, 1.02), .27, .09), k=.02), 'bone', (-.4, -.5, .2), (1.2, .5, 1.3), .028, .01, .005, 0), Part(lambda P: ball(r(P), (0, 0, 1.12), (.1, .1, .16)), 'ink', (.4, -.3, .6), (1, .3, 1.2), .022, 0, 0, 0), Part(lambda P: cyl(r(P), (0, 0, -.72), .3, .1, 2), 'steel', (-1, -.5, -1), (0, .5, -.1), .028, .004, .003, 0), Part(lambda P: ball(r(P), (0, 0, -.92), (.27, .27, .22)), 'pink', (-1.1, -.4, -1.2), (-.1, .4, -.3), .028, .01, .005, 0)]
def t_bulb(): return [Part(lambda P: su(ball(P, (0, 0, .3), .66), cap(P, (0, 0, .1), (0, 0, -.38), .38, .3), k=.14), 'acid', (-.8, -.8, -.7), (.8, .8, 1.1), .032, .015, .006, 4), Part(lambda P: su(*[torus(P, (0, 0, -.55 - .15 * j), .24 - .03 * j, .09, 2) for j in range(3)], cap(P, (0, 0, -.5), (0, 0, -.95), .24, .16), k=.03), 'steel', (-.5, -.5, -1.2), (.5, .5, -.3), .026, .006, .003, 0)] + eye((-.2, -.56, .36), .15, (0, -1, 0), .2, 'moss') + eye((.2, -.56, .36), .15, (0, -1, 0), .2, 'moss')
def t_blade():
    def b(P): q = rot(P, 1, 34, (0, 0, -.3)); return np.maximum(box(q, (0, 0, .42), (.27, .05, .75), .04), (q[..., 0]) * .85 + (q[..., 2] - 1.0) * .55)
    h = lambda P: cap(rot(P, 1, 34, (0, 0, -.3)), (0, 0, -.38), (0, 0, -.98), .27)
    return [Part(b, 'steel', (-.5, -.15, -.6), (1.15, .15, 1.15), .026, .012, .005, 5), Part(h, 'red', (-.9, -.4, -1.2), (.4, .4, -.0), .028, .02, .008, 3)]
def t_disc(): q = lambda P: rot(P, 0, -18); return [Part(lambda P: su(cyl(q(P), (0, 0, 0), .98, .05), *[torus(q(P), (0, -.05, 0), r, .02) for r in (.85, .7, .55)], k=.02), 'ink', (-1.1, -.5, -1.1), (1.1, .5, 1.1), .028, .01, .004, 0, 1.5), Part(lambda P: cyl(q(P), (0, -.05, 0), .36, .05), 'red', (-.5, -.3, -.5), (.5, .3, .5), .024, .006, .004, 1), Part(lambda P: ball(q(P), (0, -.1, 0), .07), 'bone', (-.15, -.3, -.15), (.15, .1, .15), .02, 0, 0, 0)]
def t_wave(): return [Part(lambda P: hand(rot(P, 1, 12) + V(0, 0, .05), spread=1.5), 'pink', (-1.25, -.5, -1.25), (1.15, .5, 1.25), .03, .03, .008, 7)]
def t_web(): return [Part(lambda P: ss(box(P, (0, 0, 0), (.98, .14, .8), .1), box(P, (0, -.16, -.12), (.84, .08, .54), .05), k=.03), 'blue', (-1.15, -.35, -1), (1.15, .3, 1), .032, .02, .007, 4), Part(lambda P: box(P, (0, -.06, -.12), (.86, .05, .56), .03), 'bone', (-1, -.2, -.8), (1, .05, .55), .03, .01, .005, 2)] + [Part(lambda P, x=x: ball(P, (x, -.15, .62), .075), 'red', (x - .15, -.3, .5), (x + .15, 0, .75), .02, 0, 0, 0) for x in (-.8, -.6)] + eye((-.26, -.14, .02), .2, (0, -1, 0), .25, 'blue') + eye((.26, -.14, .02), .2, (0, -1, 0), .25, 'blue') + [Part(lambda P: tube(P, [(-.3, -.14, -.36), (0, -.16, -.47), (.3, -.14, -.36)], .045), 'ink', (-.5, -.3, -.6), (.5, 0, -.2), .022, 0, 0, 0)]
TOOLS = dict(broadcast=t_antenna, direction=t_eye, design=t_pencil, visuals=t_bulb, editing=t_blade, dj=t_disc, community=t_wave, web=t_web)

# ── lettering ──
def letters(s, name, mat, h=1.6, frames=4, px=100, jitter=5, mats=None, big=.03, **kw):
    d, (H, W) = text2d(s, FONT, 200, 36, 6); u = h / (H - 72); w, hh = W * u, H * u; d = d * u; f = []
    reset((8, 8))
    for i in range(frames):
        reset((round(px * (w + .1) / h), round(px * (hh + .1) / h)), span=max(w, hh) + .1, cam=(0, -8, 1.6), sun=(-.7, -.75, .8), **kw)
        p = Part(lambda P: plate(P, d + big * .2, w, hh, .17, .07), mat, (-w / 2, -.35, -hh / 2), (w / 2, .35, hh / 2), h / 62, big, .012, 10)
        v, t = mesh(p, i); add(v, t, mat); f.append(crush(*shoot(name), gain=.85, stipple=.14, off=(i * 31, i * 17)))
    return strip(f, name, 1)

# ── places ──
def land():
    """Repeats every 20 units, so it can run as wide as any screen."""
    x = np.linspace(-15, 15, 1101); y = np.linspace(-9, 13, 520); X, Y = np.meshgrid(x, y, indexing='ij'); w = 2 * pi / 20
    loop = lambda f, r, o=0: noise(np.stack([np.cos(w * X) * r + o, np.sin(w * X) * r, Y * f], -1), 1)
    Z = loop(.055, .5) * .26 + loop(.16, 1.1, 3) * .10; Z += np.sin(Y * 3.4 + loop(.09, .6, 5) * 5 + np.sin(w * X * 2) * 1.2) * .045; Z = Z * np.clip((Y + 3) / 4, .3, 1) + (Y - 3) * .02
    I, J = X.shape; n = np.arange(I * J).reshape(I, J); a, b, c, e = n[:-1, :-1].ravel(), n[1:, :-1].ravel(), n[1:, 1:].ravel(), n[:-1, 1:].ravel(); T = np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, e], 1)])
    reset((1000, 330), span=20, cam=(0, -14, 5.2), look=(0, 3, 1.7), sun=(-.95, -.1, .5), samples=28, key=5.2)
    add(np.stack([X, Y, Z], -1).reshape(-1, 3), T, 'sand')
    def arch(P): return su(tube(P, [(-1.4, 0, -.6), (-1.5, 0, 1.1), (-.7, 0, 2.2), (.4, 0, 2.3), (1.2, 0, 1.3), (1.1, 0, -.6)], [.42, .3, .26, .25, .3, .46]), cap(P, (-.7, 0, 2.2), (-1.0, .1, 3.0), .2, .05), cap(P, (.4, 0, 2.3), (.5, 0, 3.2), .2, .06), k=.2)
    def mush(P): return su(tube(P, [(0, 0, -.6), (.15, 0, .5), (0, 0, 1.5)], [.24, .13, .15]), np.maximum(ball(P, (0, 0, 1.5), (.85, .85, .6)), 1.42 - P[..., 2]), k=.06)
    def col(P): return su(*[torus(P, (.05 * sin(j), 0, -.4 + j * .36), .22 - .012 * j, .2, 2) for j in range(8)], ball(P, (0, 0, 2.6), .42), k=.1)
    def palm(P): return su(tube(P, [(0, 0, -.6), (.3, 0, .9), (.1, 0, 2.2)], [.2, .13, .1]), *[tube(P, [(.1, 0, 2.2), (.1 + .6 * cos(q), .5 * sin(q), 2.6), (.1 + 1.2 * cos(q), 1.0 * sin(q), 2.2)], [.1, .13, .04]) for q in np.linspace(0, 2 * pi, 8)[:-1]], k=.08)
    def bowl(P): return ss(ball(P, (0, 0, .2), (1.1, 1.1, .8)), ball(P, (0, 0, .9), (.85, .85, .8)), k=.08)
    for f, m, at, s, lo, hi, r in ((arch, 'bone', (-6.6, 4.5, .1), 1.0, (-2.3, -.7, -.8), (2, .7, 3.4), .06), (mush, 'red', (-3.4, 6.5, .3), 1.0, (-1.1, -1.1, -.8), (1.1, 1.1, 2.3), .05), (mush, 'red', (-2.4, 7.6, .3), .62, (-1.1, -1.1, -.8), (1.1, 1.1, 2.3), .05), (col, 'blue', (4.1, 7.0, .2), 1.05, (-.7, -.7, -.8), (.7, .7, 3.2), .05), (col, 'blue', (5.3, 7.8, .2), .75, (-.7, -.7, -.8), (.7, .7, 3.2), .05), (palm, 'acid', (7.6, 5.0, .2), 1.0, (-1.4, -1.3, -.8), (1.6, 1.3, 2.9), .05), (palm, 'acid', (-9.0, 7.2, .3), .9, (-1.4, -1.3, -.8), (1.6, 1.3, 2.9), .05), (bowl, 'pink', (1.2, 9, .2), .9, (-1.3, -1.3, -.8), (1.3, 1.3, 1.2), .055)):
        v, t = mesh(Part(f, m, lo, hi, r, .06, .0, 8))
        for dx in (-20, 0, 20): add(v * s + V(*at) + V(dx, 0, 0), t, m)
    strip([crush(*shoot('land'), stipple=.13, gain=.8)], 'land')
def deck():
    kw = dict(cam=(0, -.001, 9), sun=(-.8, .5, 1.1), gain=.8)
    b = [Part(lambda P: su(box(P, (0, 0, 0), (1.72, 1.22, .16), .14), k=.02), 'blue', (-1.9, -1.4, -.3), (1.9, 1.4, .3), .034, .035, .01, 14), Part(lambda P: cyl(P, (-.42, 0, .2), 1.06, .07, 2), 'peri', (-1.6, -1.2, .05), (.8, 1.2, .4), .03, .01, .006, 0),
         Part(lambda P: np.minimum(cyl(P, (1.32, -.88, .2), .15, .08, 2), cyl(P, (1.32, -.48, .2), .1, .08, 2)), 'red', (1, -1.1, .05), (1.6, -.3, .4), .024, .008, .004, 0), Part(lambda P: cyl(P, (1.25, .72, .2), .27, .1, 2), 'steel', (.9, .4, .05), (1.6, 1.05, .4), .026, .006, .004, 0)]
    turn(b, 'deck', [0], (340, 246), span=3.7, **kw)
    turn([Part(lambda P: su(cyl(P, (0, 0, 0), 1.0, .05, 2), *[torus(P, (.004 * j, 0, .05), .42 + j * .075, .014, 2) for j in range(7)], k=.012), 'ink', (-1.1, -1.1, -.2), (1.1, 1.1, .2), .02, .012, .004, 0, 1.7), Part(lambda P: cyl(P, (0, 0, .06), .34, .04, 2), 'red', (-.45, -.45, -.1), (.45, .45, .2), .022, .008, .005, 1), Part(lambda P: ball(P, (.17, .07, .11), (.07, .05, .02)), 'bone', (0, -.1, 0), (.3, .2, .2), .014, 0, 0, 0), Part(lambda P: ball(P, (0, 0, .12), .055), 'steel', (-.1, -.1, 0), (.1, .1, .2), .014, 0, 0, 0)], 'record', [0], (196, 196), span=2.13, stipple=.2, **kw)
    turn(None, 'arm', [0, 0], (120, 200), span=2.2, pose=lambda i: [Part(lambda P: (lambda q: su(tube(q, [(0, .72, .3), (0, .2, .3), (0, -.55, .3), (-.14, -.8, .3)], .045), box(q, (-.17, -.88, .28), (.08, .13, .06), .03), cyl(q, (0, .9, .3), .12, .1, 2), k=.03))(rot(P, 2, [4, -21][i], (0, .72, 0))), 'bone', (-.6, -1.1, .05), (.6, 1.1, .5), .022, .008, .004, 0)], **kw)

def wall():
    """A tile of groovy clay that repeats seamlessly."""
    n, T = 520, 4.0; x = np.linspace(-T * .75, T * .75, n); X, Y = np.meshgrid(x, x, indexing='ij'); w = 2 * pi / T; Q = np.stack([X, Y, X * 0], -1)
    bend = 1.5 * np.sin(w * X + 1.3 * np.sin(w * Y)) + 1.1 * np.sin(w * (X + Y) + 2) + .7 * np.sin(w * (2 * X - Y) + 1)
    Z = .16 * np.abs(np.sin(w * 4 * Y + bend * 1.3)) ** .6 + noise(Q, 3.0) * .012
    i = np.arange(n * n).reshape(n, n); a, b, c, e = i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[1:, 1:].ravel(), i[:-1, 1:].ravel()
    reset((240, 240), span=T, cam=(0, -.001, 9), sun=(-.8, .5, .7)); add(np.stack([X, Y, Z], -1).reshape(-1, 3), np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, e], 1)]), 'navy')
    strip([crush(*shoot('wall'), stipple=.2, gain=.42)], 'wall')
def frame(name, mat, inner, gain=.8):
    """A clay window frame, sliced into nine by the stylesheet."""
    rim = lambda P: ss(box(P, (0, 0, 0), (1.42, 1.42, .16), .15), box(P, (0, 0, 0), (1.13, 1.13, .6), .2), k=.05)
    pose = lambda i: [Part(rim, mat, (-1.6, -1.6, -.3), (1.6, 1.6, .3), .03, .035, .014, 14), Part(lambda P: box(P, (0, 0, -.1), (1.3, 1.3, .06), .05), inner, (-1.4, -1.4, -.2), (1.4, 1.4, .1), .05, .004, .002, 0, .55)]
    im = turn(None, name, [0, 0], (96, 96), span=3.0, pose=pose, cam=(0, -.001, 9), sun=(-.7, .7, 1.0), gain=gain, cols=1)
    strip([im.crop((0, 0, 96, 96))], name)
    if name == 'frame-on': strip([im.crop((0, 96, 96, 192))], name + '-2')
def card(i=0):
    """A memory card with a face, because where else would he keep his friends."""
    body = lambda P: ss(ss(box(P, (0, 0, 0), (.78, .17, 1.0), .14), box(P, (0, -.2, .28), (.56, .1, .42), .06), k=.03), box(P, (0, 0, -1.02), (.5, .09, .12), .03), k=.02)
    ps = [Part(body, 'blue', (-1, -.4, -1.2), (1, .4, 1.2), .03, .03, .008, 9), Part(lambda P: box(P, (0, -.1, .28), (.55, .04, .41), .03), 'bone', (-.7, -.25, -.2), (.7, .05, .8), .028, .008, .005, 0)]
    for k in range(4): ps.append(Part(lambda P, k=k: cap(P, (-.42, -.18, -.42 - k * .13), (.42, -.18, -.42 - k * .13), .035), 'navy', (-.55, -.3, -.5 - k * .13), (.55, -.05, -.34 - k * .13), .02, 0, 0, 0))
    return ps + eye((-.2, -.14, .36), .16, (0, -1, 0), .3, 'blue') + eye((.2, -.14, .36), .16, (0, -1, 0), .15, 'blue') + [Part(lambda P: tube(P, [(-.2, -.15, .08), (0, -.17, .02), (.2, -.15, .08)], .035), 'ink', (-.35, -.3, -.1), (.35, 0, .2), .018, 0, 0, 0)]
def spark(i):
    f = lambda P: su(ball(P, (0, 0, 0), .34), *[cap(P, (0, 0, 0), (.95 * cos(q + i * .4), 0, .95 * sin(q + i * .4)), .2, .05) for q in np.linspace(0, 2 * pi, 6)[:-1]], k=.12)
    return [Part(f, 'acid', (-1.1, -.4, -1.1), (1.1, .4, 1.1), .036, .02, .008, 2)]

def moon():
    def f(P):
        d = ball(P, (0, 0, 0), 1)
        for c, r in (((.45, -.85, .4), .24), ((-.5, -.8, .55), .16), ((.1, -.98, -.55), .2), ((-.7, -.6, -.35), .15)): d = ss(su(d, torus(P, V(*c) * .97, r, .05), k=.06), ball(P, V(*c) * 1.05, r * .85), k=.04)
        return d
    face = [Part(lambda P: np.minimum(tube(P, [(-.42, -.93, .08), (-.27, -.99, .02), (-.12, -1.0, .08)], .04), tube(P, [(.12, -1.0, .08), (.27, -.99, .02), (.42, -.93, .08)], .04)), 'ink', (-.6, -1.2, -.1), (.6, -.7, .25), .02, 0, 0, 0), Part(lambda P: tube(P, [(-.14, -1.0, -.22), (0, -1.03, -.27), (.14, -1.0, -.22)], .035), 'red', (-.3, -1.2, -.4), (.3, -.8, -.1), .02, 0, 0, 0)]
    return [Part(f, 'bone', (-1.15, -1.15, -1.15), (1.15, 1.15, 1.15), .034, .03, .01, 10)] + face

JOBS = {
    'title': lambda: letters('Tripp', 'title', 'red', px=150, h=1.7),
    'h-collab': lambda: letters('Collaborators', 'h-collab', 'bone', px=66, frames=3), 'h-mixes': lambda: letters('Mixes', 'h-mixes', 'acid', px=66, frames=3),
    'h-shop': lambda: letters('Shop', 'h-shop', 'bone', px=66, frames=3), 'h-about': lambda: letters('About', 'h-about', 'red', px=66, frames=3),
    'wall': wall, 'card': lambda: turn(card(), 'card', SW, (150, 180), span=2.55, gain=G), 'spark': lambda: turn(None, 'spark', [0] * 4, (40, 40), span=2.3, pose=spark, gain=G),
    'frame': lambda: frame('frame', 'blue', 'ink'), 'frame-on': lambda: frame('frame-on', 'acid', 'navy'), 'frame-red': lambda: frame('frame-red', 'red', 'ink'),
    'eye': lambda: turn(None, 'eye', [0] * 9, (170, 170), span=2.5, pose=lambda i: watcher((math.sin(math.radians(SW[i] * .8)), -math.cos(math.radians(SW[i] * .8)), 0), .06), gain=.85),
    'knife': lambda: turn(knife(), 'knife', SW, (240, 200), span=3.5, look=(0, 0, .3), gain=G), 'fingers': lambda: turn(fingers(), 'fingers', SW, (180, 200), span=2.9, look=(-.05, 0, .02), gain=G),
    'gram': lambda: turn(gram(), 'gram', SW, (190, 200), span=2.9, look=(.05, 0, .05), gain=G), 'phone': lambda: turn(phone(), 'phone', SW, (200, 160), span=2.95, look=(0, 0, 0), gain=G, cam=(0, -8, 2.2)),
    'sock': lambda: turn(sock(), 'sock', list(range(0, 360, 30)), (190, 220), span=2.85, gain=G), 'pin': lambda: turn(pin(), 'pin', list(range(0, 360, 30)), (190, 190), span=2.25, gain=G),
    'tv-off': lambda: turn(None, 'tv-off', [-14] * 4, (230, 220), span=3.9, pose=lambda i: tv(False, i), look=(0, 0, .22), gain=G), 'tv-on': lambda: turn(None, 'tv-on', [0] * 4, (230, 220), span=3.9, pose=lambda i: tv(True, i), look=(0, 0, .32), gain=G),
    'walker': lambda: turn(None, 'walker', [-8] * 8, (80, 96), span=2.55, pose=walker, look=(.05, 0, -.18), gain=G),
    'cursor': lambda: turn([Part(lambda P: hand(rot(P, 1, -18) + V(0, 0, -.05), **dict(curl=(.12, .1, .14, .2), thumb=.1, spread=1.3)), 'acid', (-1.4, -1.1, -1.35), (1.3, .9, 1.35), .036, .03, .012, 5)], 'cursor', [a for a in range(0, 360, 36)], (48, 48), span=2.75, gain=.85),
    'cursor-point': lambda: turn(None, 'cursor-point', [-20, -8, 6, -8], (48, 48), span=2.75, gain=.85, pose=lambda i: [Part(lambda P: hand(rot(P, 1, -38) + V(0, 0, .12 - .05 * i % .1), **POINT), 'acid', (-1.4, -1.1, -1.35), (1.3, .9, 1.35), .036, .03, .012, 5)]),
    'cursor-grab': lambda: turn(None, 'cursor-grab', [-10, 6], (48, 48), span=2.75, gain=.85, pose=lambda i: [Part(lambda P: hand(rot(P, 1, -14) + V(0, 0, -.05), **FIST), 'acid', (-1.4, -1.1, -1.35), (1.3, .9, 1.35), .036, .03, .012, 5)]),
    'pick': lambda: turn(None, 'pick', [0, 6, 0, -6], (96, 64), span=3.0, gain=G, look=(-.05, 0, 0), pose=lambda i: [Part(lambda P: hand(rot(rot(P, 2, 0), 1, -90) + V(0, 0, -.1 + [0, .06, .1, .04][i]), **POINT), 'bone', (-1.5, -1, -1), (1.4, .8, 1), .034, .03, .01, 6)]),
    'palm': lambda: turn(None, 'palm', [0, 0], (260, 330), span=3.3, gain=G, pose=lambda i: [Part(lambda P: su(hand(P + V(0, 0, -.35), spread=1.2 if i else 1.6), cap(P, (0, 0, -.5), (0, .1, -2.2), .26, .36), k=.1), 'pink', (-1.4, -.6, -1.75), (1.4, .6, 1.7), .032, .035, .01, 14)]),
    'moon': lambda: turn(moon(), 'moon', [-6, 0, 6, 0], (120, 120), span=2.15, gain=.85), 'land': land, 'deck': deck,
    **{f'tool-{k}': (lambda k=k, f=f: turn(f(), f'tool-{k}', [-26, -8, 14, -4], (72, 72), span=2.55, gain=G, cam=(0, -8, 1.2))) for k, f in TOOLS.items()},
}
if __name__ == '__main__':
    t0 = time.time()
    for k in (sys.argv[1:] or JOBS):
        t = time.time()
        try: JOBS[k](); print(f'   {k} {time.time() - t:.1f}s', flush=True)
        except Exception as e:
            import traceback; traceback.print_exc(); print('FAILED', k, e, flush=True)

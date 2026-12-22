"""
Clay studio. Sculpts with signed distance fields, photographs the result in Blender,
then crushes the photo into a small fixed palette with stippling.
Needs: pip install bpy numpy scipy scikit-image pillow
"""
import math, os, sys, time
import numpy as np
import bpy
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates
from skimage.measure import marching_cubes

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'public', 'clay')
TMP = os.environ.get('CLAY_TMP', '/tmp/clay')
os.makedirs(OUT, exist_ok=True)
os.makedirs(TMP, exist_ok=True)

# ── palette ──
C = dict(ink='#0d0a1e', navy='#28256b', peri='#625ec9', sky='#86c0ea', cream='#fff0cf', peach='#f7b591',
         tan='#f0954a', red='#e8402c', wine='#8e1d3a', pink='#ff8d93', acid='#d5e22e', moss='#5f8d1c', white='#ffffff')
# shadow to light. Every material walks this many steps
RAMP = dict(
    bone=['ink', 'navy', 'peri', 'peach', 'cream', 'cream'],
    sand=['ink', 'navy', 'peri', 'tan', 'peach', 'cream'],
    red=['ink', 'wine', 'wine', 'red', 'red', 'pink'],
    pink=['ink', 'navy', 'wine', 'pink', 'pink', 'cream'],
    blue=['ink', 'navy', 'peri', 'sky', 'sky', 'cream'],
    navy=['ink', 'ink', 'navy', 'navy', 'peri', 'sky'],
    moss=['ink', 'ink', 'moss', 'moss', 'acid', 'acid'],
    acid=['ink', 'moss', 'moss', 'acid', 'acid', 'cream'],
    peri=['ink', 'navy', 'navy', 'peri', 'peri', 'sky'],
    ink=['ink', 'ink', 'ink', 'ink', 'navy', 'peri'],
    white=['navy', 'peri', 'sky', 'white', 'white', 'white'],
    steel=['ink', 'navy', 'peri', 'sky', 'cream', 'white'],
)
STEPS = [0.045, 0.13, 0.26, 0.46, 0.80]
rgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))

# ── noise ──
_r = np.random.default_rng(7)
_vol = gaussian_filter(_r.standard_normal((48, 48, 48)).astype(np.float32), 1.0, mode='wrap')
_vol /= _vol.std()
def noise(P, f=1.0, o=(0, 0, 0)):
    q = np.stack([(P[..., i] * f * 4 + o[i]) % 48 for i in range(3)])
    return map_coordinates(_vol, q, order=1, mode='grid-wrap')

# ── distance fields. P is an (..., 3) array ──
def V(*a): return np.array(a, np.float32)
def ball(P, c, r):
    r = V(r, r, r) if np.isscalar(r) else V(*r)
    q = (P - V(*c)) / r
    k = np.linalg.norm(q, axis=-1)
    return (k - 1) * r.min()
def cap(P, a, b, r0, r1=None):
    a, b = V(*a), V(*b)
    r1 = r0 if r1 is None else r1
    ba = b - a
    h = np.clip(((P - a) @ ba) / max(1e-9, ba @ ba), 0, 1)
    return np.linalg.norm(P - a - h[..., None] * ba, axis=-1) - (r0 + (r1 - r0) * h)
def tube(P, pts, r):
    r = r if hasattr(r, '__len__') else [r] * len(pts)
    d = cap(P, pts[0], pts[1], r[0], r[1])
    for i in range(1, len(pts) - 1): d = np.minimum(d, cap(P, pts[i], pts[i + 1], r[i], r[i + 1]))
    return d
def box(P, c, h, r=0.05):
    q = np.abs(P - V(*c)) - (V(*h) - r)
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def torus(P, c, R, r, axis=1):
    q = P - V(*c)
    i = [k for k in range(3) if k != axis]
    return np.hypot(np.hypot(q[..., i[0]], q[..., i[1]]) - R, q[..., axis]) - r
def cyl(P, c, r, h, axis=1, e=0.03):
    q = P - V(*c)
    i = [k for k in range(3) if k != axis]
    a = np.hypot(q[..., i[0]], q[..., i[1]]) - r + e
    b = np.abs(q[..., axis]) - h + e
    return np.minimum(np.maximum(a, b), 0) + np.hypot(np.maximum(a, 0), np.maximum(b, 0)) - e
def su(*d, k=0.08):  # smooth union: thumbs pushing two lumps together
    r = d[0]
    for x in d[1:]:
        h = np.clip(0.5 + 0.5 * (x - r) / k, 0, 1)
        r = x + (r - x) * h - k * h * (1 - h)
    return r
def ss(a, b, k=0.05):  # smooth carve b out of a
    h = np.clip(0.5 - 0.5 * (a + b) / k, 0, 1)
    return a + (-b - a) * h + k * h * (1 - h)
def rot(P, ax, deg, c=(0, 0, 0)):  # rotates the object by deg around an axis through c
    t = -math.radians(deg); s, k = math.sin(t), math.cos(t)
    q = P - V(*c); i, j = [(1, 2), (2, 0), (0, 1)][ax]
    o = q.copy(); o[..., i] = k * q[..., i] - s * q[..., j]; o[..., j] = s * q[..., i] + k * q[..., j]
    return o + V(*c)
def plate(P, mask2d, w, h, depth, r=0.03):
    """Extrudes a 2D distance map (centred, w by h world units, in the XZ plane)."""
    H, W = mask2d.shape
    u = (P[..., 0] / w + 0.5) * (W - 1); v = (0.5 - P[..., 2] / h) * (H - 1)
    d = map_coordinates(mask2d, np.stack([v, u]), order=1, mode='nearest')
    e = np.abs(P[..., 1]) - depth
    return np.minimum(np.maximum(d + r, e + r), 0) + np.hypot(np.maximum(d + r, 0), np.maximum(e + r, 0)) - r
def text2d(s, font, px=220, pad=40, track=0):
    f = ImageFont.truetype(font, px)
    w = int(sum(f.getlength(ch) + track for ch in s)) + pad * 2
    im = Image.new('L', (w, int(px * 1.35) + pad * 2), 0); d = ImageDraw.Draw(im); x = pad
    for ch in s: d.text((x, pad), ch, 255, font=f); x += f.getlength(ch) + track
    m = np.array(im) > 127
    ys = np.where(m.any(1))[0]; m = m[max(0, ys[0] - pad):ys[-1] + pad]
    return (distance_transform_edt(~m) - distance_transform_edt(m)).astype(np.float32), m.shape

# ── studio ──
class Part:
    def __init__(self, f, mat, lo, hi, res=0.03, lump=0.02, fine=0.006, prints=5, tone=1.0):
        self.f, self.mat, self.lo, self.hi, self.res = f, mat, lo, hi, res
        self.lump, self.fine, self.prints, self.tone = lump, fine, prints, tone
def mesh(p, seed=0):
    ax = [np.arange(a, b, p.res, dtype=np.float32) for a, b in zip(p.lo, p.hi)]
    G = np.stack(np.meshgrid(*ax, indexing='ij'), -1)
    d = p.f(G)
    v, t, n, _ = marching_cubes(d.astype(np.float32), 0, spacing=(p.res,) * 3)
    v = (v + V(*p.lo)).astype(np.float32); n = -n if (n * 0).sum() else n
    # hand made: slow lumps that never move, a fine skin that changes between photos, and thumbprints
    a = noise(v, 0.55) * p.lump + noise(v, 2.2, (9, 3, 1)) * p.lump * 0.35 + noise(v, 3.0, (seed * 5.3, seed * 2.1, 0)) * p.fine
    r = np.random.default_rng(int(abs(hash(p.mat)) % 999) + len(v) % 97)
    for i in range(p.prints):
        c = v[r.integers(len(v))]; q = np.linalg.norm((v - c) * V(1, 1, 0.75), axis=1)
        a += np.sin(q * 95) * 0.0045 * np.clip(1 - q / 0.2, 0, 1) - 0.022 * np.clip(1 - q / 0.17, 0, 1) ** 2
    return v - n * 0 + n * a[:, None] * (-1 if _inward else 1), t
_inward = False

def reset(size=(320, 320), samples=24, cam=(0, -8, 0.8), look=(0, 0, 0), span=2.6, persp=None, sun=(-0.75, -0.55, 0.9), rim=1.4, fill=0.10, key=4.6):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = samples
    s.cycles.use_denoising = True; s.cycles.max_bounces = 3; s.cycles.diffuse_bounces = 2
    s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('CLAY_THREADS', '4'))
    s.render.resolution_x, s.render.resolution_y = size; s.render.film_transparent = True
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.color_depth = '16'
    s.view_settings.view_transform = 'Raw'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    bg = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground')
    bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = fill
    if not any(l.to_node.type == 'OUTPUT_WORLD' for l in w.node_tree.links):
        o = w.node_tree.nodes.new('ShaderNodeOutputWorld'); w.node_tree.links.new(bg.outputs[0], o.inputs[0])
    from mathutils import Vector
    def light(d, e, ang):
        l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.angle = math.radians(ang)
        ob = bpy.data.objects.new('s', l); ob.rotation_euler = Vector(d).to_track_quat('Z', 'Y').to_euler(); s.collection.objects.link(ob)
    light(sun, key, 3); light((0.9, 0.55, 0.25), rim, 6)
    c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); s.collection.objects.link(co); s.camera = co
    co.location = cam; co.rotation_euler = (Vector(cam) - Vector(look)).to_track_quat('Z', 'Y').to_euler()
    if persp: c.lens = persp
    else: c.type = 'ORTHO'; c.ortho_scale = span
    return s
_mats = {}
def _mat(kind, tone=1.0):
    k = f'{kind}{tone}'
    m = bpy.data.materials.get(k)
    if m: return m
    m = bpy.data.materials.new(k); m.use_nodes = True; n = m.node_tree.nodes; n.clear(); o = n.new('ShaderNodeOutputMaterial')
    if kind == 'clay':
        b = n.new('ShaderNodeBsdfPrincipled'); b.inputs['Base Color'].default_value = (0.62 * tone,) * 3 + (1,)
        b.inputs['Roughness'].default_value = 0.42; b.inputs['Specular IOR Level'].default_value = 0.5
    else:
        i = list(RAMP).index(kind) + 1; b = n.new('ShaderNodeEmission'); b.inputs[0].default_value = ((i * 16) / 255,) * 3 + (1,)
    m.node_tree.links.new(b.outputs[0], o.inputs[0]); return m
def add(v, t, mat, tone=1.0, name='p'):
    m = bpy.data.meshes.new(name)
    m.vertices.add(len(v)); m.vertices.foreach_set('co', np.asarray(v, np.float32).ravel())
    m.loops.add(len(t) * 3); m.loops.foreach_set('vertex_index', np.asarray(t, np.int32).ravel())
    m.polygons.add(len(t)); m.polygons.foreach_set('loop_start', np.arange(0, len(t) * 3, 3, dtype=np.int32))
    m.polygons.foreach_set('use_smooth', np.ones(len(t), bool)); m.update(calc_edges=True)
    o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o)
    o['mat'] = mat; o['tone'] = tone; return o
def shoot(name):
    s = bpy.context.scene; obs = [o for o in s.objects if o.type == 'MESH']; res = []
    keep = s.cycles.samples
    for mode in ('clay', 'id'):
        for o in obs:
            o.data.materials.clear(); o.data.materials.append(_mat('clay', o['tone']) if mode == 'clay' else _mat(o['mat']))
        s.cycles.samples = keep if mode == 'clay' else 1; s.cycles.use_denoising = mode == 'clay'
        s.cycles.filter_width = 1.1 if mode == 'clay' else 0.01
        s.render.filepath = f'{TMP}/{name}-{mode}.png'; bpy.ops.render.render(write_still=True)
        res.append(np.array(Image.open(s.render.filepath).convert('RGBA') if mode == 'id' else Image.open(s.render.filepath)))
    s.cycles.samples = keep
    import imageio.v3 as iio
    a = iio.imread(f'{TMP}/{name}-clay.png').astype(np.float32); a /= 65535 if a.max() > 255 else 255
    lum = a[..., :3].mean(-1) / np.maximum(a[..., 3], 1e-3)
    return lum, res[1][..., 0], res[1][..., 3] > 127
# blue-ish noise for the stipple
def _blue(n=128):
    r = np.random.default_rng(3); x = r.random((n, n))
    for _ in range(12):
        x = x - gaussian_filter(x, 1.5, mode='wrap'); o = np.argsort(x.ravel()); y = np.empty(n * n); y[o] = np.linspace(0, 1, n * n); x = y.reshape(n, n)
    return x
BLUE = _blue()
def crush(lum, ids, alpha, stipple=0.16, gain=1.0, off=(0, 0)):
    h, w = lum.shape; d = np.roll(BLUE, off, (0, 1)); d = np.tile(d, (h // 128 + 1, w // 128 + 1))[:h, :w] - 0.5
    t = np.sqrt(np.clip(lum * gain, 0, 2)); st = np.sqrt(np.array(STEPS)); k = np.digitize(t + d * stipple, st)
    out = np.zeros((h, w, 4), np.uint8); idx = np.clip(np.round(ids / 16).astype(int) - 1, 0, len(RAMP) - 1)
    for i, m in enumerate(RAMP):
        sel = idx == i
        if sel.any(): out[sel, :3] = np.array([rgb(C[c]) for c in RAMP[m]], np.uint8)[k[sel]]
    out[..., 3] = alpha * 255; out[~alpha] = 0
    return Image.fromarray(out)
def strip(frames, name, cols=None):
    w, h = frames[0].size; cols = cols or len(frames); im = Image.new('RGBA', (w * cols, h * math.ceil(len(frames) / cols)))
    for i, f in enumerate(frames): im.paste(f, ((i % cols) * w, (i // cols) * h))
    p = os.path.join(OUT, name + '.webp'); im.save(p, lossless=True, quality=100, method=6, exact=False)
    print(f'{name}: {len(frames)} x {w}x{h}  {os.path.getsize(p) // 1024} KB', flush=True); return im
def turn(parts, name, angles, size=(200, 200), span=2.6, tilt=0, stipple=0.16, wob=0, pose=None, gain=1.0, cols=None, **kw):
    """Photographs a sculpture from several angles. Each photo gets a freshly touched skin."""
    fr = []
    for i, a in enumerate(angles):
        reset(size, span=span, **kw)
        from mathutils import Matrix
        M = Matrix.Rotation(math.radians(tilt), 4, 'X') @ Matrix.Rotation(math.radians(a), 4, 'Z')
        for p in (pose(i) if pose else parts):
            v, t = mesh(p, i); o = add(v, t, p.mat, p.tone); o.matrix_world = M @ Matrix.Rotation(math.radians(wob * math.sin(i * 2.1)), 4, 'Y')
        fr.append(crush(*shoot(name), stipple=stipple, gain=gain, off=(i * 37, i * 53)))
    return strip(fr, name, cols)

import bpy, bmesh, math, os, sys, random
from mathutils import Vector

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
FONT = '/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'
os.makedirs(OUT, exist_ok=True)
MATS = {}

def lin(c):
    return tuple(((v / 255) / 12.92 if v / 255 <= 0.04045 else ((v / 255 + 0.055) / 1.055) ** 2.4) for v in c)

def rgb(h):
    h = h.lstrip('#')
    return lin([int(h[i:i + 2], 16) for i in (0, 2, 4)])

def mat(h, rough=0.45, metal=0.0, emit=0.0, alpha=1.0, coat=0.0):
    k = (h, rough, metal, emit, alpha, coat)
    if k in MATS:
        return MATS[k]
    m = bpy.data.materials.new(h)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb(h), 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    b.inputs['Alpha'].default_value = alpha
    b.inputs['Coat Weight'].default_value = coat
    if emit > 0:
        b.inputs['Base Color'].default_value = (0, 0, 0, 1)
        b.inputs['Specular IOR Level'].default_value = 0
        b.inputs['Emission Color'].default_value = (*rgb(h), 1)
        b.inputs['Emission Strength'].default_value = emit
    MATS[k] = m
    return m

def link(o, m=None):
    if o.name not in bpy.context.scene.collection.objects:
        bpy.context.scene.collection.objects.link(o)
    if m:
        o.data.materials.append(m)
    return o

def mesh_obj(name, bm, m, smooth=True):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    return link(bpy.data.objects.new(name, me), m)

def ball(loc, r, m, scale=(1, 1, 1), rot=(0, 0, 0), sub=4):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    o = mesh_obj('ball', bm, m)
    o.location, o.scale, o.rotation_euler = loc, scale, rot
    return o

def box(loc, size, m, bevel=0.0, rot=(0, 0, 0), seg=4):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    o = mesh_obj('box', bm, m, smooth=bevel > 0)
    o.location, o.rotation_euler = loc, rot
    if bevel > 0:
        md = o.modifiers.new('b', 'BEVEL')
        md.width = min(bevel, min(size) * 0.499)
        md.segments = seg
    return o

def cyl(a, b, r, m, r2=None, seg=32, caps=True):
    a, b = Vector(a), Vector(b)
    d = b - a
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=caps, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=d.length)
    o = mesh_obj('cyl', bm, m)
    o.location = (a + b) / 2
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    md = o.modifiers.new('e', 'EDGE_SPLIT')
    md.split_angle = 0.8
    return o

def capsule(a, b, r, m):
    cyl(a, b, r, m, caps=False)
    ball(a, r, m)
    ball(b, r, m)

def curve(pts, r, m):
    c = bpy.data.curves.new('c', 'CURVE')
    c.dimensions = '3D'
    c.bevel_depth = r
    c.bevel_resolution = 4
    c.use_fill_caps = True
    s = c.splines.new('POLY')
    s.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        s.points[i].co = (*p, 1)
    o = link(bpy.data.objects.new('c', c), m)
    ball(pts[0], r, m, sub=2)
    ball(pts[-1], r, m, sub=2)
    return o

def torus(loc, R, r, m, rot=(0, 0, 0), scale=(1, 1, 1)):
    bm = bmesh.new()
    n, k = 72, 16
    vs = []
    for i in range(n):
        a = i / n * math.tau
        vs.append([bm.verts.new(((R + r * math.cos(j / k * math.tau)) * math.cos(a), (R + r * math.cos(j / k * math.tau)) * math.sin(a), r * math.sin(j / k * math.tau))) for j in range(k)])
    for i in range(n):
        for j in range(k):
            bm.faces.new((vs[i][j], vs[(i + 1) % n][j], vs[(i + 1) % n][(j + 1) % k], vs[i][(j + 1) % k]))
    o = mesh_obj('torus', bm, m)
    o.location, o.rotation_euler, o.scale = loc, rot, scale
    return o

def prism(pts, depth, m, bevel=0.0, loc=(0, 0, 0)):
    bm = bmesh.new()
    front = [bm.verts.new((x, -depth / 2, z)) for x, z in pts]
    back = [bm.verts.new((x, depth / 2, z)) for x, z in pts]
    bm.faces.new(front)
    bm.faces.new(back[::-1])
    for i in range(len(pts)):
        j = (i + 1) % len(pts)
        bm.faces.new((front[i], back[i], back[j], front[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = mesh_obj('prism', bm, m, smooth=bevel > 0)
    o.location = loc
    if bevel > 0:
        md = o.modifiers.new('b', 'BEVEL')
        md.width = bevel
        md.segments = 4
        md.limit_method = 'ANGLE'
    return o

def reset(w, h, samples, transparent=True):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 4
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.film_transparent = transparent
    sc.view_settings.view_transform = 'Standard'
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA' if transparent else 'RGB'
    return sc

def sun(rx, ry, energy, color='#ffffff', angle=0.3):
    l = bpy.data.lights.new('s', 'SUN')
    l.energy, l.color, l.angle = energy, rgb(color), angle
    o = link(bpy.data.objects.new('s', l))
    o.rotation_euler = (rx, ry, 0)

def world(stops, strength=1.0, ambient=None, vmin=-0.45, vmax=0.45):
    sc = bpy.context.scene
    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputWorld')
    bg = nt.nodes.new('ShaderNodeBackground')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sp = nt.nodes.new('ShaderNodeSeparateXYZ')
    mr = nt.nodes.new('ShaderNodeMapRange')
    cr = nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(tc.outputs['Generated'], sp.inputs[0])
    nt.links.new(sp.outputs['Z'], mr.inputs['Value'])
    mr.inputs['From Min'].default_value = vmin
    mr.inputs['From Max'].default_value = vmax
    nt.links.new(mr.outputs['Result'], cr.inputs['Fac'])
    el = cr.color_ramp.elements
    while len(el) < len(stops):
        el.new(0.5)
    for i, (p, c) in enumerate(stops):
        el[i].position = p
        el[i].color = (*rgb(c), 1)
    nt.links.new(cr.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = strength
    nt.links.new(bg.outputs[0], out.inputs[0])

def flat_world(col, strength):
    world([(0, col), (1, col)], strength)

def ortho(cx, cz, span, tilt=0.0):
    cam = bpy.data.cameras.new('c')
    cam.type = 'ORTHO'
    cam.ortho_scale = span
    o = link(bpy.data.objects.new('c', cam))
    o.location = (cx, -10 * math.cos(tilt), cz + 10 * math.sin(tilt))
    o.rotation_euler = (math.pi / 2 - tilt, 0, 0)
    bpy.context.scene.camera = o

def shoot(name):
    bpy.context.scene.render.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True)
    print('DONE', name, flush=True)

def studio(w, h, cx, cz, span, samples=28, tilt=0.0):
    reset(w, h, samples)
    ortho(cx, cz, span, tilt)
    flat_world('#c9d4ff', 0.55)
    sun(math.radians(48), math.radians(-32), 2.3, '#fff4e6', 0.5)
    sun(math.radians(65), math.radians(55), 0.7, '#ffd0e8', 0.5)
    sun(math.radians(-55), math.radians(30), 1.4, '#a8c8ff', 0.2)

HR = 0.15
CAST = {
    'h0': dict(skin='#ffd9b3', hair='#4a3320', cloth='#3f95f5', pants='#34495e', style='spiky', moods=4),
    'h1': dict(skin='#ffd9b3', hair='#ff6fb1', cloth='#ffd54a', pants='#8e44ad', style='long', moods=4),
    'h2': dict(skin='#f3c8a0', hair='#2b2b2b', cloth='#f6f6fa', pants='#555b66', style='chef', moods=4),
    'h3': dict(skin='#ffd9b3', hair='#6b4dff', cloth='#dfe6ee', pants='#9fb3c8', style='short', moods=4),
    'h4': dict(skin='#ffd9b3', hair='#ff9f1a', cloth='#e84393', pants='#2d3561', style='pony', moods=4),
    's0': dict(skin='#ffd9b3', hair='#4a3020', cloth='#ff5e7e', pants='#2d3561', style='long', moods=3, pom='#ffe08a'),
    's1': dict(skin='#ffd9b3', hair='#2b2b30', cloth='#2fbfd4', pants='#2d3561', style='spiky', moods=3, pom='#f4f4ff'),
    's2': dict(skin='#ffd9b3', hair='#9a5018', cloth='#ffcc33', pants='#2d3561', style='short', moods=3, pom='#ff7a59'),
}
MOODS = ['happy', 'neutral', 'worried', 'sad']

def surf(x, z, lift=0.004, r=HR):
    return (x, -math.sqrt(max(1e-6, r * r - x * x - z * z)) - lift, z)

def arc(cx, cz, rx, rz, a0, a1, n=14, lift=0.006):
    return [surf(cx + rx * math.cos(a0 + (a1 - a0) * i / n), cz + rz * math.sin(a0 + (a1 - a0) * i / n), lift) for i in range(n + 1)]

def face(mood):
    e, ez = HR * 0.4, -HR * 0.04
    ink = mat('#241a24', 0.25)
    for d in (-1, 1):
        ball(surf(d * HR * 0.62, -HR * 0.32, -0.002), HR * 0.17, mat('#ff9a9e', 0.6), (1, 0.18, 0.72), (0, 0, d * 0.6))
        if mood == 'happy':
            curve(arc(d * e, ez - HR * 0.08, HR * 0.17, HR * 0.17, 0.15, math.pi - 0.15), HR * 0.055, ink)
        else:
            p = surf(d * e, ez, 0.0)
            ball(p, HR * 0.125, ink, (0.95, 0.5, 1.2))
            ball((p[0] - HR * 0.035, p[1] - HR * 0.065, p[2] + HR * 0.055), HR * 0.038, mat('#ffffff', 0.2, emit=1.0))
    if mood == 'happy':
        pts = [(HR * 0.3 * math.cos(a), -HR * 0.3 + HR * 0.3 * math.sin(a)) for a in [math.pi + i * math.pi / 16 for i in range(17)]]
        for x, z in [(0, -HR * 0.42)]:
            ball(surf(x, z, -0.006), HR * 0.24, mat('#a8283c', 0.4), (1.1, 0.35, 0.9))
            ball(surf(x, z - HR * 0.09, 0.0), HR * 0.12, mat('#ff7b8a', 0.4), (1.2, 0.35, 0.7))
        curve([surf(x, z, 0.008) for x, z in [pts[0], (0, -HR * 0.29), pts[-1]]], HR * 0.035, mat('#7a1f30', 0.4))
    else:
        for d in (-1, 1):
            if mood in ('worried', 'sad'):
                curve([surf(d * e * 0.45, ez + HR * 0.4, 0.008), surf(d * e * 1.5, ez + HR * 0.24, 0.008)], HR * 0.045, ink)
            else:
                curve(arc(d * e, ez + HR * 0.2, HR * 0.2, HR * 0.14, 0.7, math.pi - 0.7), HR * 0.04, ink)
        if mood == 'neutral':
            curve(arc(0, -HR * 0.38, HR * 0.2, HR * 0.1, math.pi * 1.2, math.pi * 1.8), HR * 0.045, ink)
        elif mood == 'worried':
            ball(surf(0, -HR * 0.52, -0.008), HR * 0.14, mat('#8c2a3c', 0.4), (1, 0.35, 1.15))
        else:
            curve(arc(0, -HR * 0.66, HR * 0.24, HR * 0.2, math.pi * 0.2, math.pi * 0.8), HR * 0.05, ink)
    ball(surf(0, -HR * 0.2, -0.008), HR * 0.085, mat('#f7c39a', 0.5), (1, 0.8, 0.8))

def cap(r, m, keep):
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=5, radius=r)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not keep(v.co.x / r, v.co.y / r, v.co.z / r)], context='VERTS')
    o = mesh_obj('cap', bm, m)
    md = o.modifiers.new('s', 'SOLIDIFY')
    md.thickness = r * 0.05
    md.offset = 1
    return o

def hair(c, style):
    m = mat(c, 0.38, coat=0.15)
    cap(HR * 1.045, m, lambda x, y, z: z > 0.46 + 0.1 * math.sin(x * 7) or (y > -0.35 and z > -0.05) or (y > 0.25 and z > -0.5))
    for i, x in enumerate((-0.58, -0.22, 0.16, 0.52)):
        p = surf(x * HR, HR * 0.66, 0.0)
        ball((p[0], p[1] + 0.012, p[2]), HR * 0.27, m, (1.15, 0.62, 0.72), (0, -0.45, 0))
    if style == 'spiky':
        for x, z, a in ((-0.55, 0.88, -0.7), (-0.12, 1.05, -0.25), (0.34, 1.0, 0.3), (0.7, 0.72, 0.85)):
            base = Vector((x * HR, 0, z * HR))
            tip = base + Vector((math.sin(a), -0.1, math.cos(a))) * HR * 0.55
            cyl(base, tip, HR * 0.27, m, r2=HR * 0.02)
    if style == 'short':
        ball((HR * 0.25, -HR * 0.35, HR * 0.92), HR * 0.4, m, (1.4, 1, 0.65), (0, 0.3, 0))
    if style == 'pony':
        ball((HR * 0.3, HR * 0.4, HR * 1.16), HR * 0.46, m)
        ball((HR * 0.82, HR * 0.45, HR * 0.95), HR * 0.36, m, (1.2, 1, 1), (0, 0.8, 0))
        torus((HR * 0.3, HR * 0.3, HR * 0.95), HR * 0.24, HR * 0.08, mat('#3fe0ff', 0.3), (0.3, 0.3, 0))
    if style == 'long':
        for d in (-1, 1):
            capsule((d * HR * 0.92, -HR * 0.05, HR * 0.1), (d * HR * 0.98, -HR * 0.02, -HR * 0.62), HR * 0.19, m)
        torus((HR * 0.72, -HR * 0.55, HR * 0.72), HR * 0.12, HR * 0.07, mat('#ffffff', 0.3), (math.pi / 2, 0, 0))

def head(key, mood):
    c = CAST[key]
    studio(384, 384, 0, 0, 0.64)
    ball((0, 0, 0), HR, mat(c['skin'], 0.55))
    for d in (-1, 1):
        ball((d * HR * 0.98, 0.01, -HR * 0.12), HR * 0.2, mat(c['skin'], 0.55), (0.65, 0.6, 1))
    face(mood)
    hair(c['hair'], c['style'])
    if c['style'] == 'chef':
        w = mat('#fbfbff', 0.7)
        cyl((0, 0, HR * 0.78), (0, 0, HR * 1.42), HR * 0.7, w)
        for x, z, r in ((-0.5, 1.55, 0.45), (0, 1.68, 0.52), (0.5, 1.55, 0.45)):
            ball((x * HR, 0, z * HR), r * HR, w)
    shoot('head_%s_%s' % (key, mood))

def back_hair(key):
    c = CAST[key]
    studio(384, 384, 0, 0, 0.64)
    m = mat(c['hair'], 0.38, coat=0.15)
    box((0, 0.05, -HR * 0.62), (HR * 2.2, HR * 0.8, HR * 2.2), m, bevel=HR * 0.8, seg=8)
    for d in (-1, 1):
        ball((d * HR * 0.8, 0.04, -HR * 1.6), HR * 0.34, m)
    shoot('back_%s' % key)

def helmet():
    studio(384, 384, 0, 0, 0.64)
    torus((0, 0, 0), HR * 1.37, HR * 0.075, mat('#e8f4ff', 0.12, 0.6), (math.pi / 2, 0, 0))
    ball((0, 0, 0), HR * 1.36, mat('#bfe4ff', 0.03, alpha=0.13))
    curve(arc(0, 0, HR * 1.12, HR * 1.12, 1.9, 2.75, lift=0.09), HR * 0.05, mat('#ffffff', 0.2, emit=0.9))
    box((0, 0.02, -HR * 1.34), (HR * 1.9, HR, HR * 0.26), mat('#c9d4e2', 0.25, 0.5), bevel=HR * 0.12)
    shoot('helmet')

def torso(key):
    c = CAST[key]
    studio(320, 320, 0, -0.14, 0.42)
    body = mat(c['cloth'], 0.55)
    white = mat('#ffffff', 0.45)
    gold = mat('#ffd23f', 0.22, 0.8)
    box((0, 0, -0.165), (0.31, 0.2, 0.33), body, bevel=0.085, seg=8)
    cyl((0, 0, -0.03), (0, 0, 0.03), 0.045, mat(c['skin'], 0.55))
    y = -0.108
    if key == 'h0':
        for d in (-1, 1):
            prism([(0, -0.02), (d * 0.075, -0.005), (d * 0.035, -0.07)], 0.014, white, 0.004, (0, y, 0))
        prism([(-0.016, -0.035), (0.016, -0.035), (0.028, -0.17), (0, -0.2), (-0.028, -0.17)], 0.014, mat('#e0364f', 0.4), 0.004, (0, y - 0.008, 0))
        box((0.08, y, -0.13), (0.055, 0.012, 0.06), mat('#22508f', 0.5), bevel=0.008)
    elif key == 'h1':
        cyl((0, 0, -0.34), (0, 0, -0.2), 0.19, mat('#ffc02e', 0.55), r2=0.13)
        torus((0, 0, -0.2), 0.13, 0.016, white, scale=(1.1, 0.82, 1))
        for x, z in ((-0.06, -0.08), (0.06, -0.08), (0, -0.13)):
            ball((x, y, z), 0.016, white)
    elif key == 'h2':
        for d in (-1, 1):
            for z in (-0.08, -0.14, -0.2):
                ball((d * 0.05, y, z), 0.015, gold)
        prism([(-0.07, -0.015), (0.07, -0.015), (0, -0.07)], 0.016, mat('#e53935', 0.5), 0.004, (0, y, 0))
        box((0, y + 0.004, -0.27), (0.27, 0.014, 0.1), mat('#e9e9f2', 0.7), bevel=0.01)
    elif key == 'h3':
        box((0, y, -0.14), (0.15, 0.022, 0.09), mat('#7c8da3', 0.3, 0.6), bevel=0.014)
        for i, col in enumerate(('#ff4d5e', '#4cd9a0', '#ffd23f')):
            ball((-0.04 + i * 0.04, y - 0.014, -0.135), 0.014, mat(col, 0.2, emit=0.8))
        torus((0, 0, -0.02), 0.085, 0.022, mat('#9fb3c8', 0.3, 0.5))
        box((0, 0, -0.29), (0.32, 0.215, 0.035), mat('#ff8a3d', 0.4), bevel=0.012)
    elif key == 'h4':
        for d in (-1, 1):
            box((d * 0.055, y, -0.14), (0.034, 0.016, 0.24), white, bevel=0.006, rot=(0, d * 0.28, 0))
        box((0, 0, -0.27), (0.32, 0.215, 0.05), mat('#ffd23f', 0.4), bevel=0.014)
        ball((0.07, y - 0.012, -0.27), 0.032, mat('#3fe0ff', 0.3))
    else:
        box((0, 0, -0.17), (0.316, 0.206, 0.05), white, bevel=0.012)
        star3d((0, y - 0.006, -0.09), 0.048, 0.016, gold)
        for d in (-1, 1):
            curve([(d * 0.02, y, -0.012), (0, y - 0.006, -0.045)], 0.009, white)
    shoot('torso_%s' % key)

def arm(key):
    c = CAST[key]
    studio(144, 432, 0, -0.15, 0.42)
    cyl((0, 0, -0.005), (0, 0, -0.13), 0.048, mat(c['cloth'], 0.55), r2=0.044)
    ball((0, 0, 0), 0.048, mat(c['cloth'], 0.55))
    torus((0, 0, -0.13), 0.035, 0.012, mat('#ffffff', 0.5))
    skin = mat(c['skin'], 0.55)
    capsule((0, 0, -0.13), (0, 0, -0.27), 0.033, skin)
    ball((0, 0, -0.295), 0.048, skin)
    ball((0.033, -0.02, -0.278), 0.019, skin)
    shoot('arm_%s' % key)

def leg(key):
    c = CAST[key]
    studio(180, 500, 0, -0.2, 0.5)
    p = mat(c['pants'], 0.65)
    cyl((0, 0, 0), (0, 0, -0.38), 0.058, p, r2=0.047)
    ball((0, 0, 0), 0.058, p)
    ball((0, 0, -0.38), 0.047, p)
    torus((0, 0, -0.365), 0.045, 0.012, mat('#ffffff', 0.5))
    ball((0, -0.035, -0.405), 0.064, mat('#2a2230', 0.25, coat=0.4), (1.08, 1.4, 0.62))
    torus((0, -0.035, -0.425), 0.056, 0.01, mat('#f4f4ff', 0.4), scale=(1.1, 1.45, 1))
    shoot('leg_%s' % key)

def pom(key):
    c = CAST[key]
    studio(224, 224, 0, 0, 0.23)
    rnd = random.Random(sum(map(ord, key)))
    m = mat(c['pom'], 0.28, coat=0.3)
    ball((0, 0, 0), 0.05, m)
    for i in range(230):
        v = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized()
        cyl(v * 0.03, v * rnd.uniform(0.078, 0.104), 0.0075, m, r2=0.004, seg=6)
    shoot('pom_%s' % key)

def star_pts(r, inner=0.48):
    return [(math.cos(math.pi / 2 + i * math.pi / 5) * (r if i % 2 == 0 else r * inner), math.sin(math.pi / 2 + i * math.pi / 5) * (r if i % 2 == 0 else r * inner)) for i in range(10)]

def star3d(loc, r, depth, m):
    return prism(star_pts(r), depth, m, depth * 0.28, loc)

def heart_pts(s):
    out = []
    for i in range(48):
        t = i / 48 * math.tau
        out.append((16 * math.sin(t) ** 3 * s / 17, (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) * s / 17 + s * 0.12))
    return out

def icons():
    studio(128, 128, 0, 0, 2.15, tilt=0.12)
    star3d((0, 0, 0), 1.0, 0.45, mat('#ffcb1f', 0.2, 0.35, coat=0.5))
    shoot('star')
    studio(128, 128, 0, 0, 2.2)
    prism(heart_pts(1.0), 0.55, mat('#ff4f86', 0.18, coat=0.6), 0.2)
    shoot('heart')
    studio(128, 128, 0, 0, 2.2, tilt=0.1)
    m = mat('#ffffff', 0.2, coat=0.5)
    ball((-0.5, 0, -0.62), 0.32, m, (1.2, 0.9, 0.85), (0, -0.35, 0))
    ball((0.55, 0, -0.42), 0.32, m, (1.2, 0.9, 0.85), (0, -0.35, 0))
    capsule((-0.17, 0, -0.56), (-0.17, 0, 0.56), 0.085, m)
    capsule((0.88, 0, -0.36), (0.88, 0, 0.76), 0.085, m)
    prism([(-0.25, 0.4), (0.96, 0.6), (0.96, 0.9), (-0.25, 0.7)], 0.2, m, 0.05)
    shoot('note')

def props():
    studio(144, 288, 0, 0.02, 0.2)
    cyl((0, 0, -0.05), (0, 0, 0.04), 0.016, mat('#3a3a48', 0.3, 0.7), r2=0.022)
    ball((0, 0, 0.065), 0.038, mat('#e74c3c', 0.35, 0.5))
    torus((0, 0, 0.045), 0.026, 0.008, mat('#ffd23f', 0.2, 0.9))
    shoot('mic')
    studio(256, 256, 0.1, -0.02, 0.28, tilt=0.15)
    y = mat('#ffc61a', 0.25, coat=0.4)
    cyl((0, 0, 0), (0.18, -0.03, -0.01), 0.02, y, r2=0.09)
    torus((0.18, -0.03, -0.01), 0.088, 0.012, mat('#e74c3c', 0.3), (0, math.pi / 2 - 0.05, -0.17))
    box((0.02, 0, -0.05), (0.025, 0.025, 0.08), mat('#3a3a48', 0.4), bevel=0.008)
    shoot('mega')
    studio(192, 320, 0, -0.14, 0.34)
    o = mat('#f08a2c', 0.6)
    box((0, 0, -0.14), (0.15, 0.1, 0.27), o, bevel=0.05)
    box((0, -0.05, -0.2), (0.11, 0.03, 0.1), mat('#d96f16', 0.6), bevel=0.015)
    torus((0, 0, 0.0), 0.035, 0.009, mat('#7a3f0c', 0.6), (math.pi / 2, 0, 0))
    shoot('bag')

def buttons():
    for name, col in (('pink', '#ff6490'), ('blue', '#4f8ee8'), ('green', '#35c488'), ('yellow', '#ffad1f'), ('gray', '#4a4f68')):
        studio(384, 128, 0, 0, 3.0, tilt=0.0)
        box((0, 0.2, -0.01), (2.96, 0.3, 0.96), mat('#ffffff', 0.3, 0.2), bevel=0.3, seg=8)
        box((0, 0.0, 0.025), (2.82, 0.4, 0.83), mat(col, 0.22, coat=0.5), bevel=0.27, seg=8)
        shoot('btn_' + name)

def circles():
    for i, col in enumerate(['#ff4d78', '#ff9f1a', '#22c585', '#2196f3', '#9b5cff', '#777c8c']):
        studio(224, 224, 0, 0, 2.06)
        white = mat('#ffffff', 0.18, 0.25, coat=0.4)
        torus((0, 0, 0), 0.9, 0.11, white, (math.pi / 2, 0, 0))
        ball((0, 0.05, 0), 0.86, mat(col, 0.16, coat=0.8), (1, 0.36, 1), sub=6)
        torus((0, -0.27, 0), 0.63, 0.026, mat('#ffffff', 0.25, alpha=0.75), (math.pi / 2, 0, 0))
        shoot('circ_%d' % i)
        studio(160, 160, 0, 0, 2.06)
        white = mat('#ffffff', 0.18, 0.25, coat=0.4)
        torus((0, 0, 0), 0.9, 0.1, white, (math.pi / 2, 0, 0))
        ball((0, 0, 0), 0.86, mat(col, 0.1, coat=1.0), sub=5)
        shoot('ball_%d' % i)

def spinner():
    studio(640, 640, 0, 0, 2.1)
    cyl((0, 0.08, 0), (0, 0.16, 0), 0.99, mat('#2b1d66', 0.35, 0.3), seg=96)
    torus((0, 0.02, 0), 0.97, 0.055, mat('#ffffff', 0.15, 0.6), (math.pi / 2, 0, 0))
    torus((0, 0.05, 0), 0.84, 0.014, mat('#7fd1ff', 0.2, emit=0.7), (math.pi / 2, 0, 0))
    for i in range(8):
        a = i / 8 * math.tau
        d = Vector((math.cos(a), 0, math.sin(a)))
        m = mat('#ffd23f' if i % 2 else '#ff6b8b', 0.18, 0.3, coat=0.5)
        capsule(d * 0.28, d * 0.78, 0.055, m)
        ball(d * 0.84 + Vector((0, -0.03, 0)), 0.075, m)
    ball((0, 0, 0), 0.22, mat('#ffcb1f', 0.15, 0.85), (1, 0.55, 1))
    star3d((0, -0.15, 0), 0.13, 0.05, mat('#ffffff', 0.2, coat=0.5))
    shoot('spinner')

def text3d(body, size, depth, bevel, offset, loc, m, k=1.0):
    cu = bpy.data.curves.new('t', 'FONT')
    cu.body = body
    cu.font = bpy.data.fonts.load(FONT)
    cu.size, cu.extrude, cu.bevel_depth, cu.offset = size, depth, bevel, offset
    cu.bevel_resolution = 3
    cu.align_x, cu.align_y = 'CENTER', 'CENTER'
    o = link(bpy.data.objects.new('t', cu), m)
    o.location, o.rotation_euler = loc, (math.pi / 2, 0, 0)
    o.scale = (k, k, k)
    return o

def logo():
    studio(1280, 400, 0, 0.0, 7.2, samples=40, tilt=0.16)
    face = mat('#fff6fb', 0.2, coat=0.5)
    side = mat('#ff3f87', 0.3, coat=0.3)
    base = mat('#3a1470', 0.35)
    text3d('비트 서포터즈', 0.98, 0.02, 0.012, 0.002, (0, -0.3, 0), face, 2.45)
    text3d('비트 서포터즈', 0.98, 0.08, 0.008, 0.017, (0, 0, -0.04), side, 2.45)
    text3d('비트 서포터즈', 0.98, 0.05, 0.008, 0.028, (0, 0.35, -0.09), base, 2.45)
    gold = mat('#ffcb1f', 0.2, 0.4, coat=0.5)
    star3d((-3.2, 0, 0.55), 0.34, 0.16, gold)
    star3d((3.22, 0, -0.45), 0.27, 0.14, gold)
    star3d((2.9, 0, 0.68), 0.16, 0.1, gold)
    shoot('logo')

def ranks():
    for ch, col, dark in (('S', '#ffd23f', '#a85d00'), ('A', '#ff8fb1', '#a3204e'), ('B', '#74b9ff', '#1d4f94'), ('C', '#7bed9f', '#157a43'), ('D', '#c3ccd1', '#4d5a61')):
        studio(384, 384, 0, 0, 2.1, samples=32, tilt=0.14)
        text3d(ch, 2.0, 0.08, 0.04, 0.012, (0, -0.3, 0), mat(col, 0.18, 0.35, coat=0.6), 1.75)
        text3d(ch, 2.0, 0.14, 0.05, 0.075, (0, 0.2, -0.05), mat(dark, 0.35, 0.2), 1.75)
        shoot('rank_' + ch)

FOV = math.radians(50)
CAMZ = 3.0
TH = math.tan(FOV / 2)

def P(u, v, d):
    return Vector(((u - 0.5) * 2 * d * TH, d - 14, CAMZ + (0.5 - v) * 2 * d * TH))

def W(frac, d):
    return frac * 2 * d * TH

def Q(u, v, d, w, h, t, m, bevel=0.0):
    return box(P(u, v, d), (W(w, d), t, W(h, d)), m, bevel=bevel)

def stage_cam(sky, amb=1.0, key=2.6, keycol='#fff2df', fill=0.6, samples=40):
    reset(1152, 1152, samples, transparent=False)
    cam = bpy.data.cameras.new('c')
    cam.angle = FOV
    o = link(bpy.data.objects.new('c', cam))
    o.location = (0, -14, CAMZ)
    o.rotation_euler = (math.pi / 2, 0, 0)
    bpy.context.scene.camera = o
    world(sky, amb)
    sun(math.radians(46), math.radians(-28), key, keycol, 0.25)
    sun(math.radians(60), math.radians(50), fill, '#cfd8ff', 0.6)

def ground(m, z=0.0):
    box((0, 40, z - 0.5), (160, 120, 1), m)

def point(loc, energy, color, r=0.2):
    l = bpy.data.lights.new('p', 'POINT')
    l.energy, l.color, l.shadow_soft_size = energy, rgb(color), r
    o = link(bpy.data.objects.new('p', l))
    o.location = loc

def cloud(u, v, d, s):
    m = mat('#ffffff', 0.9)
    c = P(u, v, d)
    for x, z, r in ((-1.2, 0, 0.7), (-0.35, 0.3, 1.0), (0.6, 0.18, 0.85), (1.35, -0.05, 0.55), (0.1, -0.15, 0.8)):
        ball(c + Vector((x * s, 0, z * s)), r * s, m, (1, 0.6, 0.8), sub=3)

def tree(x, y, h, col='#4fbf63'):
    cyl((x, y, 0), (x, y, h * 0.5), h * 0.07, mat('#8a5a36', 0.8))
    for dx, dz, r in ((0, 0.72, 0.3), (-0.18, 0.58, 0.22), (0.18, 0.6, 0.23)):
        ball((x + dx * h, y, dz * h), r * h, mat(col, 0.8), sub=3)

def figure(x, y, s, col, skin='#ffd9b3', hairc='#3a2a1a', up=False):
    capsule((x - 0.12 * s, y, 0.1 * s), (x - 0.12 * s, y, 0.55 * s), 0.09 * s, mat('#39405e', 0.7))
    capsule((x + 0.12 * s, y, 0.1 * s), (x + 0.12 * s, y, 0.55 * s), 0.09 * s, mat('#39405e', 0.7))
    box((x, y, 0.85 * s), (0.52 * s, 0.35 * s, 0.6 * s), mat(col, 0.6), bevel=0.15 * s)
    ball((x, y, 1.45 * s), 0.3 * s, mat(skin, 0.6), sub=3)
    ball((x, y + 0.06 * s, 1.56 * s), 0.3 * s, mat(hairc, 0.6), (1.04, 1, 0.82), sub=3)
    for d in (-1, 1):
        ball((x + d * 0.1 * s, y - 0.29 * s, 1.44 * s), 0.035 * s, mat('#241a24', 0.3), sub=2)
        capsule((x + d * 0.28 * s, y, 1.08 * s), (x + d * 0.5 * s, y, (1.5 if up else 0.65) * s), 0.075 * s, mat(col, 0.6))

def building(x, y, w, h, col, win='#fff1b8', lit=0.0, roof='#c9574f'):
    box((x, y, h / 2), (w, 1.2, h), mat(col, 0.75), bevel=0.06)
    box((x, y, h + 0.12), (w * 1.06, 1.35, 0.26), mat(roof, 0.6), bevel=0.06)
    nx, nz = max(2, int(w / 0.9)), max(1, int((h - 0.8) / 0.95))
    for i in range(nx):
        for j in range(nz):
            wx, wz = x - w / 2 + (i + 0.5) * w / nx, 0.9 + (j + 0.5) * (h - 1.0) / nz
            box((wx, y - 0.62, wz), (w / nx * 0.6, 0.08, (h - 1.0) / nz * 0.62), mat('#ffffff', 0.5), bevel=0.02)
            box((wx, y - 0.67, wz), (w / nx * 0.48, 0.05, (h - 1.0) / nz * 0.5), mat(win, 0.15, emit=lit) if lit else mat(win, 0.12, 0.3), bevel=0.01)

def bunting(u0, u1, v, d, n, cols, sag=0.04):
    pts = []
    for i in range(n + 1):
        k = i / n
        pts.append(P(u0 + (u1 - u0) * k, v + sag * 4 * k * (1 - k), d))
    curve([tuple(p) for p in pts], 0.02, mat('#e8d9c0', 0.8))
    s = W((u1 - u0) / n, d) * 0.36
    for i in range(n):
        c = (pts[i] + pts[i + 1]) / 2
        prism([(-s, 0), (s, 0), (0, -s * 2.2)], 0.04, mat(cols[i % len(cols)], 0.5), 0.0, c)

def lantern(u, v, d, r, col, glow=1.6):
    c = P(u, v, d)
    s = W(r, d)
    cyl((c.x, c.y, c.z + s), (c.x, c.y, c.z + s * 9), 0.012, mat('#4a3426', 0.8))
    ball(c, s, mat(col, 0.5, emit=glow), (1, 1, 0.88))
    for k in (1, -1):
        cyl(c + Vector((0, 0, k * s * 0.8)), c + Vector((0, 0, k * s * 1.05)), s * 0.55, mat('#3a2a20', 0.5))
    point(c + Vector((0, -s * 1.6, 0)), 25, col, s)

def bg0():
    stage_cam([(0, '#eaf8ff'), (0.5, '#d9f2ff'), (0.72, '#94d8ff'), (1, '#4ea8f2')], 0.9, 3.0)
    ground(mat('#9fd67a', 0.9))
    box((0, 4, 0.01), (60, 9, 0.04), mat('#77838f', 0.85))
    box((0, -0.8, 0.02), (60, 0.9, 0.1), mat('#d8d2c4', 0.85), bevel=0.04)
    for i in range(-12, 13):
        box((i * 2.6, 3.4, 0.05), (1.4, 0.22, 0.02), mat('#ffffff', 0.6))
    building(1.6, 14, 8.5, 5.0, '#f4a59b')
    box((1.6, 13.1, 3.2), (2.2, 0.8, 6.4), mat('#f7b8ae', 0.75), bevel=0.08)
    prism([(-1.35, 0), (1.35, 0), (0, 1.1)], 1.0, mat('#c9574f', 0.6), 0.05, (1.6, 13.1, 6.4))
    cyl((1.6, 12.72, 5.4), (1.6, 12.6, 5.4), 0.6, mat('#ffffff', 0.4))
    curve([(1.6, 12.55, 5.85), (1.6, 12.55, 5.4), (1.9, 12.55, 5.3)], 0.045, mat('#2a2230', 0.4))
    box((1.6, 12.65, 0.8), (1.2, 0.15, 1.6), mat('#8a5a36', 0.6), bevel=0.05)
    building(-7.5, 17, 4.5, 6.5, '#ffe3a8', roof='#5b8fd9')
    building(10.5, 17, 4.0, 5.6, '#b9e3d0', roof='#d9775b')
    for x, y, h in ((-4.6, 10, 2.8), (-6.6, 8, 2.2), (7.4, 10, 2.6), (9.4, 8, 2.1), (-12, 12, 3.2), (13.5, 12, 3.0)):
        tree(x, y, h)
    for x in (-3.4, 6.2):
        cyl((x, 9, 0), (x, 9, 3.1), 0.06, mat('#51606e', 0.4, 0.6))
        ball((x, 9, 3.2), 0.2, mat('#fff1b8', 0.4, emit=0.8))
    cloud(0.28, 0.2, 40, 1.5)
    cloud(0.72, 0.12, 48, 1.7)
    cloud(0.96, 0.3, 55, 1.4)
    ball(P(0.2, 0.22, 60), W(0.045, 60), mat('#ffdf4d', 0.5, emit=1.15))
    shoot('bg_0_0')

def alt0():
    stage_cam([(0, '#bfe4ff'), (1, '#7cc0f5')], 0.35, 1.6, '#ffe8c4', 0.5)
    ground(mat('#9a6a45', 0.5))
    for i in range(-10, 11):
        box((i * 0.9, 2, 0.003), (0.03, 30, 0.004), mat('#6f4a2e', 0.7))
    wall = mat('#8fa3d6', 0.85)
    d = 19
    Q(0.0575, 0.3, d, 0.315, 0.8, 0.4, wall)
    Q(0.7725, 0.3, d, 0.655, 0.8, 0.4, wall)
    Q(0.33, 0.07, d, 0.23, 0.24, 0.4, wall)
    Q(0.33, 0.555, d, 0.23, 0.29, 0.4, wall)
    for du, dv, w, h in ((0.33, 0.19, 0.25, 0.015), (0.33, 0.41, 0.25, 0.022), (0.215, 0.3, 0.015, 0.23), (0.445, 0.3, 0.015, 0.23), (0.33, 0.3, 0.01, 0.23), (0.33, 0.3, 0.23, 0.008)):
        Q(du, dv, d - 0.3, w, h, 0.25, mat('#f4f1ff', 0.5), 0.03)
    for k, u in enumerate((0.21, 0.45)):
        for j in range(3):
            cyl(P(u + (j - 1) * 0.016, 0.17, d - 0.7), P(u + (j - 1) * 0.022, 0.43, d - 0.7), 0.13, mat('#ff8fb1', 0.8))
    cloud(0.33, 0.25, 45, 0.9)
    c = P(0.68, 0.22, d - 0.4)
    cyl(c, c + Vector((0, -0.2, 0)), W(0.055, d), mat('#ffffff', 0.4))
    torus(c + Vector((0, -0.2, 0)), W(0.055, d), 0.09, mat('#e0364f', 0.3), (math.pi / 2, 0, 0))
    r = W(0.055, d)
    a = math.radians(90 - 8.333 * 30)
    curve([tuple(c + Vector((0, -0.28, 0))), tuple(c + Vector((math.cos(a) * r * 0.5, -0.28, math.sin(a) * r * 0.5)))], 0.06, mat('#241a24', 0.4))
    curve([tuple(c + Vector((0, -0.28, 0))), tuple(c + Vector((math.sin(math.radians(120)) * r * 0.75, -0.28, math.cos(math.radians(120)) * r * 0.75)))], 0.045, mat('#241a24', 0.4))
    box((2.4, 1.6, 0.42), (3.4, 2.4, 0.55), mat('#6d4c41', 0.6), bevel=0.08)
    box((2.4, 1.6, 0.82), (3.3, 2.3, 0.35), mat('#f4f1ff', 0.8), bevel=0.14)
    box((1.9, 1.55, 0.98), (2.4, 2.4, 0.26), mat('#5b7fd9', 0.85), bevel=0.12)
    box((3.65, 1.8, 1.12), (0.75, 1.4, 0.32), mat('#ffffff', 0.85), bevel=0.15)
    box((4.2, 1.6, 1.0), (0.22, 2.5, 1.9), mat('#6d4c41', 0.6), bevel=0.07)
    box((-3.0, 3.0, 1.25), (2.2, 1.0, 0.14), mat('#b97a4a', 0.5), bevel=0.04)
    for x in (-3.95, -2.05):
        box((x, 3.0, 0.6), (0.12, 0.85, 1.2), mat('#8a5a36', 0.6), bevel=0.03)
    cyl((-3.5, 3.0, 1.3), (-3.5, 3.0, 1.95), 0.04, mat('#51606e', 0.4, 0.6))
    cyl((-3.5, 3.0, 2.15), (-3.3, 3.0, 1.85), 0.1, mat('#ffd23f', 0.4), r2=0.34)
    for i, col in enumerate(('#e0364f', '#35c488', '#4f8ee8', '#ffad1f')):
        box((-2.7 + i * 0.17, 3.0, 1.62 - (i % 2) * 0.05), (0.13, 0.5, 0.6 - (i % 2) * 0.1), mat(col, 0.5), bevel=0.02)
    Q(0.86, 0.24, d - 0.3, 0.1, 0.17, 0.1, mat('#ffd23f', 0.6), 0.02)
    star3d(tuple(P(0.86, 0.23, d - 0.5)), W(0.03, d), 0.1, mat('#ff4f86', 0.3))
    cyl((0.0, 0.6, 0.005), (0.0, 0.6, 0.04), 2.1, mat('#ffb3c6', 0.95), seg=64)
    shoot('bg_0_1')

def curtains(col, us, d):
    m = mat(col, 0.6, coat=0.1)
    for u in us:
        cyl(P(u, -0.05, d), P(u, 0.62, d), W(0.027, d), m, r2=W(0.033, d))

def bg1():
    stage_cam([(0, '#6a2c91'), (0.5, '#55207e'), (1, '#1d0a3a')], 0.55, 1.4, '#ffd9f0', 0.7)
    ground(mat('#8e5b3a', 0.28))
    for i in range(-14, 15):
        box((i * 0.8, 2, 0.003), (0.025, 40, 0.004), mat('#5a3620', 0.7))
    curtains('#c0243b', (-0.02, 0.03, 0.08, 0.13, 0.87, 0.92, 0.97, 1.02), 16)
    for i in range(22):
        ball(P(i / 21, 0.035, 15.2), W(0.036, 15.2), mat('#a81c31', 0.55), (1, 0.6, 1.15), sub=3)
        ball(P(i / 21, 0.078, 14.9), W(0.008, 15), mat('#ffd23f', 0.2, 0.9), sub=2)
    for u, v, r, col in ((0.3, 0.22, 0.05, '#ffd23f'), (0.7, 0.2, 0.045, '#ff6b8b'), (0.5, 0.14, 0.07, '#ffe08a'), (0.4, 0.34, 0.025, '#7fd1ff'), (0.62, 0.33, 0.028, '#7fd1ff'), (0.23, 0.4, 0.02, '#ffffff'), (0.78, 0.39, 0.022, '#ffffff')):
        star3d(tuple(P(u, v, 20)), W(r, 20), 0.2, mat(col, 0.3, emit=0.75))
    for i in range(15):
        ball(P(0.18 + i * 0.046, 0.47 - math.sin(i / 14 * math.pi) * 0.02, 19), W(0.007, 19), mat('#fff1b8', 0.3, emit=2.5), sub=2)
    box((0, 8, 0.12), (22, 3, 0.24), mat('#5b2a86', 0.3), bevel=0.06)
    for i in range(-10, 11):
        ball((i * 0.95, 6.45, 0.18), 0.09, mat('#fff1b8', 0.3, emit=3), sub=2)
    for u in (0.22, 0.78):
        a = P(u, 0.09, 14)
        cyl(a, a + Vector(((0.5 - u) * 1.2, 0, -0.55)), 0.18, mat('#2a2538', 0.3, 0.7), r2=0.34)
    point((-4, -1, 5), 350, '#ff6fd0', 1)
    point((4, -1, 5), 350, '#6fb8ff', 1)
    shoot('bg_1_0')

def alt1():
    stage_cam([(0, '#2a2a46'), (1, '#10101f')], 0.45, 0.7, '#aab4ff', 0.3)
    ground(mat('#2c2c40', 0.55))
    wall = mat('#33334e', 0.9)
    Q(0.25, 0.28, 20, 0.7, 0.76, 0.4, wall)
    Q(1.0, 0.28, 20, 0.2, 0.76, 0.4, wall)
    Q(0.75, 0.04, 20, 0.3, 0.2, 0.4, wall)
    Q(0.75, 0.39, 23, 0.4, 0.55, 0.2, mat('#ffe9a8', 0.5, emit=1.0))
    for u in (0.605, 0.895):
        Q(u, 0.33, 19.6, 0.022, 0.42, 0.5, mat('#6a4a80', 0.5), 0.05)
    for i in range(6):
        p = P(0.64 + i * 0.045, 0.45 + (i % 2) * 0.016, 21.5)
        ball(p, W(0.02, 21.5), mat('#17172a', 0.9))
        ball(p + Vector((0, 0, -W(0.055, 21.5))), W(0.035, 21.5), mat('#17172a', 0.9), (1, 0.7, 1.3))
    point(P(0.75, 0.3, 18), 500, '#ffd98a', 1.2)
    c = P(0.27, 0.3, 19)
    box((c.x, c.y, c.z), (W(0.2, 19), 0.25, W(0.17, 19)), mat('#b97a4a', 0.4), bevel=0.06)
    box((c.x, c.y - 0.15, c.z), (W(0.175, 19), 0.1, W(0.145, 19)), mat('#8fa9d8', 0.04, 1.0), bevel=0.02)
    for i in range(6):
        u = 0.18 + i * 0.036
        for v in (0.205, 0.395):
            ball(P(u, v, 18.7), W(0.009, 19), mat('#fff1b8', 0.3, emit=3.5), sub=2)
    box((c.x, c.y - 0.6, c.z - W(0.13, 19)), (W(0.24, 19), 1.2, 0.2), mat('#6d4c41', 0.5), bevel=0.05)
    for x, y, s in ((-5.2, 3, 1.5), (-4.9, 2.6, 0.9), (5.8, 6, 1.6)):
        z = s / 2 if s != 0.9 else 1.5 + s / 2
        box((x, y, z), (s, s, s), mat('#7a5238', 0.6), bevel=0.06)
        box((x, y - s / 2 - 0.03, z), (s * 0.12, 0.05, s * 1.25), mat('#4f3422', 0.6), rot=(0, 0.78, 0))
    cyl((3.4, 7, 0), (3.4, 7, 3.4), 0.05, mat('#8a8aa0', 0.3, 0.8))
    ball((3.4, 7, 3.5), 0.16, mat('#4a4a60', 0.3, 0.8))
    shoot('bg_1_1')

def bg2():
    stage_cam([(0, '#ffd8a8'), (1, '#ffe8c4')], 0.55, 2.2, '#ffe1b8', 0.6)
    ground(mat('#c98a5e', 0.35))
    for i in range(-12, 13):
        for j in range(-4, 12):
            if (i + j) % 2 == 0:
                box((i * 1.1, j * 1.1, 0.004), (1.08, 1.08, 0.006), mat('#f2d6b3', 0.35))
    Q(0.5, 0.2, 21, 1.4, 0.7, 0.3, mat('#ffcf8f', 0.8))
    for i in range(26):
        for j in range(8):
            Q(i / 25 * 1.2 - 0.1 + (j % 2) * 0.024, 0.24 + j * 0.033, 20.8, 0.044, 0.029, 0.1, mat('#fff3df' if (i + j) % 5 else '#ffc978', 0.2), 0.02)
    box((0, 3.6, 0.75), (20, 1.4, 1.5), mat('#8d5a44', 0.55), bevel=0.06)
    box((0, 3.6, 1.56), (20.3, 1.6, 0.16), mat('#f1e3d3', 0.2), bevel=0.04)
    for i in range(-7, 8):
        box((i * 1.25, 2.86, 0.72), (1.1, 0.05, 1.15), mat('#a86c50', 0.5), bevel=0.04)
        ball((i * 1.25 + 0.4, 2.8, 0.95), 0.06, mat('#ffd23f', 0.2, 0.9), sub=2)
    steel = mat('#b9c4cc', 0.22, 0.9)
    for x, r, h in ((2.2, 0.62, 0.66), (3.7, 0.45, 0.46), (-3.6, 0.55, 0.55)):
        cyl((x, 3.6, 1.66), (x, 3.6, 1.66 + h), r, steel)
        torus((x, 3.6, 1.66 + h), r, 0.05, steel)
        ball((x, 3.6, 1.66 + h), r * 0.92, mat('#8a959c', 0.3, 0.9), (1, 1, 0.3))
        ball((x, 3.6, 1.72 + h + r * 0.28), 0.1, mat('#3a3a48', 0.5))
    box((-1.7, 3.5, 1.72), (1.3, 0.8, 0.12), mat('#b97a4a', 0.6), bevel=0.04)
    for x, col in ((-2.0, '#e53935'), (-1.6, '#ff9f1a'), (-1.25, '#4fbf63')):
        ball((x, 3.4, 1.95), 0.2, mat(col, 0.35, coat=0.3))
    for u in (0.27, 0.73):
        Q(u, 0.2, 19.8, 0.26, 0.014, 0.9, mat('#8a5a36', 0.5), 0.03)
        for i, col in enumerate(('#e0364f', '#35c488', '#ffad1f', '#4f8ee8', '#ffffff')):
            p = P(u - 0.095 + i * 0.047, 0.17, 19.6)
            cyl(p + Vector((0, 0, -0.32)), p + Vector((0, 0, 0.18)), 0.24, mat(col, 0.12, coat=0.6))
            cyl(p + Vector((0, 0, 0.18)), p + Vector((0, 0, 0.32)), 0.17, mat('#8a5a36', 0.5))
    a = P(0.69, 0.3, 17)
    cyl(a, a + Vector((0, 0, 0.9)), 1.5, mat('#aeb9c2', 0.25, 0.85), r2=0.55)
    cyl(a + Vector((0, 0, 0.9)), a + Vector((0, 0, 5)), 0.45, mat('#aeb9c2', 0.25, 0.85))
    for i, u in enumerate((0.16, 0.39, 0.61, 0.84)):
        lantern(u, 0.1 + (i % 2) * 0.025, 15, 0.026, '#ff4a3a', 0.9)
    shoot('bg_2_0')

def alt2():
    stage_cam([(0, '#ffd8a8'), (0.55, '#ffc08a'), (0.75, '#ff9a6a'), (1, '#8a6ab8')], 0.8, 2.8, '#ffd0a0', 0.5)
    ground(mat('#8a8078', 0.85))
    for i in range(-12, 13):
        for j in range(0, 8):
            box((i * 1.05 + (j % 2) * 0.5, j * 0.7 - 1, 0.012), (1.0, 0.66, 0.02), mat('#a59a90', 0.85), bevel=0.01)
    building(2.6, 11, 9.5, 4.6, '#8d5a44', lit=0.0, roof='#6d3b2e')
    box((2.6, 10.3, 1.5), (7.6, 0.2, 2.7), mat('#ffdf9a', 0.4, emit=0.95), bevel=0.04)
    for x in (-1.2, 0.7, 2.6, 4.5, 6.4):
        box((x, 10.15, 1.5), (0.14, 0.12, 2.75), mat('#4a2e22', 0.6), bevel=0.02)
    for i in range(13):
        box((-1.35 + i * 0.66, 9.65, 3.15), (0.66, 1.3, 0.14), mat('#e53935' if i % 2 == 0 else '#fff6e8', 0.5), bevel=0.03, rot=(0.34, 0, 0))
        ball((-1.35 + i * 0.66, 9.05, 2.93), 0.33, mat('#e53935' if i % 2 == 0 else '#fff6e8', 0.5), (1, 0.18, 0.6), sub=3)
    box((2.6, 10.1, 4.15), (3.4, 0.25, 0.9), mat('#fff6d6', 0.5), bevel=0.1)
    text3d('맛집', 0.68, 0.06, 0.01, 0.01, (2.6, 9.92, 4.15), mat('#c0243b', 0.4))
    cols = ('#4f6a8f', '#8e44ad', '#16a085', '#c0392b', '#ff9f1a', '#3f95f5', '#e84393')
    for i in range(7):
        figure(-8.2 + i * 1.02, 6.6 - (i % 2) * 0.3, 1.05, cols[i], hairc=('#3a2a1a', '#2b2b2b', '#8b4513')[i % 3])
    building(-9.0, 15, 5.5, 5.8, '#e7b07e', win='#ffe9a8', lit=0.7, roof='#5b6fa8')
    building(11.5, 15, 4.5, 5.0, '#c98aa0', win='#ffe9a8', lit=0.7, roof='#5b6fa8')
    for x in (-2.6, 7.9):
        cyl((x, 7, 0), (x, 7, 3.2), 0.06, mat('#3a3a48', 0.4, 0.6))
        ball((x, 7, 3.35), 0.22, mat('#ffe08a', 0.4, emit=2.2))
    cloud(0.3, 0.14, 50, 1.3)
    cloud(0.8, 0.09, 55, 1.2)
    shoot('bg_2_1')

def stars(n, d, seed, v1=0.62):
    rnd = random.Random(seed)
    m = mat('#ffffff', 0.5, emit=1.4)
    for i in range(n):
        ball(P(rnd.uniform(-0.05, 1.05), rnd.uniform(-0.02, v1), d), W(rnd.choice((0.0012, 0.0016, 0.0024)), d), m, sub=1)

def bg3():
    stage_cam([(0, '#2a2a7a'), (0.5, '#1c1c66'), (1, '#05051f')], 0.45, 3.0, '#ffffff', 0.45)
    stars(260, 90, 4)
    c = P(0.74, 0.27, 45)
    ball(c, W(0.085, 45), mat('#e67e22', 0.7), sub=5)
    for k, col in ((-0.45, '#c96a18'), (0.1, '#f2a04a'), (0.55, '#c96a18')):
        r = W(0.085, 45)
        torus(c + Vector((0, 0, k * r)), math.sqrt(1 - k * k) * r, r * 0.06, mat(col, 0.7))
    torus(c, W(0.14, 45), W(0.006, 45), mat('#ffe0c0', 0.3, emit=0.55), (math.radians(14), math.radians(-18), 0), (1, 1, 0.25))
    e = P(0.27, 0.2, 60)
    ball(e, W(0.055, 60), mat('#2f7fe0', 0.5), sub=5)
    rnd = random.Random(8)
    for i in range(14):
        v = Vector((rnd.uniform(-0.8, 0.8), -1, rnd.uniform(-0.8, 0.8))).normalized()
        ball(e + v * W(0.052, 60), W(0.014, 60) * rnd.uniform(0.6, 1.4), mat('#4fbf63', 0.7), (1, 0.4, 0.7), sub=3)
    R = 60
    moon = mat('#9aa5b1', 0.95)
    ball((0, 8, -R + 0.05), R, moon, sub=7)
    for i in range(70):
        x, y = rnd.uniform(-13, 13), rnd.uniform(-7, 16)
        z = -R + 0.05 + math.sqrt(R * R - x * x - (y - 8) ** 2)
        s = rnd.uniform(0.12, 0.7)
        torus((x, y, z - s * 0.05), s, s * 0.14, mat('#b4bfca', 0.95), scale=(1, 1, 0.8))
        cyl((x, y, z - 0.08), (x, y, z + 0.012), s * 0.92, mat('#78828f', 0.95))
    u = P(0.25, 0.5, 20)
    x, y = u.x, u.y
    body = mat('#eef2f6', 0.25, 0.3)
    red = mat('#e74c3c', 0.3, coat=0.4)
    cyl((x, y, 0.5), (x, y, 2.6), 0.55, body)
    cyl((x, y, 2.6), (x, y, 3.6), 0.55, red, r2=0.03)
    torus((x, y - 0.5, 1.9), 0.25, 0.07, mat('#ffd23f', 0.2, 0.8), (math.pi / 2, 0, 0))
    ball((x, y - 0.45, 1.9), 0.23, mat('#3f95f5', 0.05, 0.8), (1, 0.5, 1))
    for d in (-1, 1):
        prism([(d * 0.45, 1.2), (d * 1.05, 0.1), (d * 0.45, 0.5)], 0.14, red, 0.03, (x, y, 0))
    cyl((x, y, 0.2), (x, y, 0.5), 0.45, mat('#51606e', 0.3, 0.8), r2=0.3)
    f = P(0.72, 0.5, 19)
    cyl((f.x, f.y, 0), (f.x, f.y, 2.2), 0.05, mat('#dfe6ee', 0.3, 0.8))
    box((f.x + 0.6, f.y, 1.9), (1.2, 0.06, 0.7), mat('#ff5e8a', 0.6), bevel=0.02)
    star3d((f.x + 0.6, f.y - 0.06, 1.9), 0.22, 0.05, mat('#ffffff', 0.4))
    shoot('bg_3_0')

def alt3():
    stage_cam([(0, '#1d2333'), (1, '#0a0c14')], 0.6, 0.8, '#9fb3ff', 0.5)
    ground(mat('#232a3d', 0.3, 0.5))
    for i in range(-10, 11):
        box((i * 1.4, 4, 0.004), (0.03, 40, 0.006), mat('#4a78c8', 0.4, emit=0.5))
    Q(0.5, 0.25, 21, 1.4, 0.75, 0.3, mat('#2a3048', 0.5, 0.5))
    Q(0.5, 0.26, 20.6, 0.74, 0.35, 0.2, mat('#7c8da3', 0.3, 0.8), 0.15)
    Q(0.5, 0.26, 20.4, 0.7, 0.315, 0.15, mat('#050520', 0.2, emit=1.0))
    rnd = random.Random(12)
    for i in range(70):
        ball(P(rnd.uniform(0.17, 0.83), rnd.uniform(0.12, 0.4), 20.2), W(0.0018, 20), mat('#ffffff', 0.5, emit=1.5), sub=1)
    ball(P(0.64, 0.29, 20.3), W(0.06, 20), mat('#2f7fe0', 0.6, emit=0.8), (1, 0.2, 1))
    curve([tuple(P(0.2 + i * 0.022, 0.38 - math.sin(i / 20 * math.pi) * 0.16, 20.1)) for i in range(21)], 0.035, mat('#4cd9a0', 0.4, emit=1.2))
    for u in (0.06, 0.94):
        for j in range(6):
            Q(u, 0.14 + j * 0.055, 20.3, 0.08, 0.03, 0.2, mat(('#4a78c8', '#4cd9a0', '#ffd23f')[j % 3], 0.4, emit=0.8), 0.04)
    for i in range(7):
        a = P(0.12 + i * 0.126, 0.47, 20.2)
        ball(a, W(0.014, 20), mat('#8a2030', 0.2, emit=0.6))
        torus(a, W(0.017, 20), 0.06, mat('#8a95a8', 0.3, 0.8), (math.pi / 2, 0, 0))
    for x in (-4.6, -1.55, 1.55, 4.6):
        box((x, 5.5, 0.6), (2.7, 1.4, 1.2), mat('#3a4260', 0.35, 0.6), bevel=0.12)
        box((x, 5.1, 1.3), (2.5, 1.0, 0.16), mat('#57628a', 0.3, 0.6), bevel=0.05, rot=(0.4, 0, 0))
        for i in range(6):
            for j in range(2):
                col = ('#ff4d5e', '#4cd9a0', '#ffd23f', '#4db5ff')[rnd.randrange(4)]
                box((x - 0.95 + i * 0.38, 4.85 + j * 0.34, 1.34 + j * 0.14), (0.18, 0.16, 0.08), mat(col, 0.3, emit=1.1), bevel=0.03, rot=(0.4, 0, 0))
    point((0, 6, 5), 250, '#6f9fff', 1)
    shoot('bg_3_1')

def bg4():
    stage_cam([(0, '#7b2d8f'), (0.5, '#5a2080'), (0.75, '#33125c'), (1, '#140830')], 0.5, 1.0, '#ffd0f0', 0.5)
    ground(mat('#4a235a', 0.45))
    for i in range(-12, 13):
        for j in range(0, 10):
            if (i + j) % 2 == 0:
                box((i * 1.0, j * 1.0 - 1, 0.004), (0.96, 0.96, 0.006), mat('#5e3070', 0.4))
    stars(120, 80, 9, 0.35)
    rnd = random.Random(21)
    for x in (-13, -9.6, -6.4, 6.4, 9.6, 13):
        building(x, 20 + rnd.uniform(-1, 1), 2.9, rnd.uniform(3.2, 6.4), rnd.choice(('#3a2a6a', '#2e2458', '#48307a')), win='#ffd98a', lit=1.1, roof='#2a1a4a')
    box((0, 13, 0.5), (9, 3, 1.0), mat('#6a2c91', 0.35), bevel=0.08)
    for d in (-1, 1):
        cyl((d * 4.3, 13.6, 0.9), (d * 4.3, 13.6, 4.7), 0.16, mat('#ffd23f', 0.2, 0.8))
    box((0, 13.6, 4.8), (9.3, 0.4, 0.55), mat('#e84393', 0.35), bevel=0.14)
    for i in range(19):
        ball((-4.3 + i * 0.478, 13.3, 4.8), 0.1, mat('#fff1b8' if i % 2 else '#7fe8ff', 0.3, emit=2.6), sub=2)
    star3d((0, 13.3, 5.55), 0.75, 0.25, mat('#ffd23f', 0.25, 0.3, emit=0.55))
    for d in (-1, 1):
        x = d * 4.6
        box((x, 6.5, 0.7), (2.2, 1.2, 1.4), mat('#8a3f5e' if d < 0 else '#2f6f8f', 0.5), bevel=0.08)
        for k in (-1, 1):
            cyl((x + k * 1.05, 6.0, 1.4), (x + k * 1.05, 6.0, 2.7), 0.05, mat('#c9a06a', 0.5))
        for i in range(6):
            box((x - 1.0 + i * 0.4, 6.2, 2.85), (0.4, 1.4, 0.12), mat('#ff5e7e' if i % 2 == 0 else '#fff6e8', 0.5), bevel=0.03, rot=(0.3, 0, 0))
        for i in range(4):
            ball((x - 0.75 + i * 0.5, 5.85, 1.55), 0.17, mat(('#ffd23f', '#ff6b8b', '#4cd9a0', '#4db5ff')[i], 0.2, coat=0.6))
        point((x, 5.6, 2.4), 90, '#ffc070', 0.3)
    for i in range(9):
        lantern(0.1 + i * 0.1, 0.075 + math.sin(i / 8 * math.pi) * 0.04, 15, 0.019, ('#ffd23f', '#ff6b8b', '#4db5ff')[i % 3], 1.7)
    shoot('bg_4_0')

def alt4():
    stage_cam([(0, '#ffd6a5'), (0.55, '#ffc4a0'), (0.75, '#ff9a8b'), (1, '#b06ab3')], 0.85, 2.6, '#ffd8b0', 0.5)
    ground(mat('#c49a70', 0.75))
    for i in range(-14, 15):
        box((i * 0.9, 3, 0.004), (0.028, 40, 0.006), mat('#9a7450', 0.8))
    box((0, 10, 0.55), (10, 2.6, 1.1), mat('#7a4a2a', 0.5), bevel=0.07)
    box((0, 8.66, 1.02), (10.1, 0.08, 0.18), mat('#ffd23f', 0.3, 0.6), bevel=0.02)
    for d in (-1, 1):
        cyl((d * 4.7, 10.4, 1.1), (d * 4.7, 10.4, 4.6), 0.12, mat('#8a5a36', 0.6))
        for k, col in enumerate(('#ff6b8b', '#ffd23f', '#4db5ff')):
            ball((d * 4.7 + (k - 1) * 0.45, 10.2, 4.9 + (k % 2) * 0.4), 0.38, mat(col, 0.15, coat=0.7), (1, 1, 1.15))
    bunting(0.08, 0.92, 0.14, 17, 17, ('#ff6b8b', '#ffd23f', '#4db5ff', '#4cd9a0'), 0.05)
    bunting(-0.05, 1.05, 0.04, 14, 19, ('#ffffff', '#ff8a3d', '#b987ff'), 0.04)
    for x in (-10.5, 10.5):
        tree(x, 12, 3.6, '#e8884f')
    building(-7.8, 19, 4.5, 4.2, '#ffe3a8', lit=0.0, roof='#c9574f')
    building(7.8, 19, 4.5, 4.8, '#f4b8c8', lit=0.0, roof='#7a5aa8')
    for x in (-3.0, -1.2, 1.4, 3.2):
        cyl((x, 10, 1.1), (x, 10, 1.9), 0.03, mat('#3a3a48', 0.4, 0.6))
        ball((x, 10, 2.0), 0.14, mat('#3a3a48', 0.3, 0.7))
    cloud(0.22, 0.24, 50, 1.3)
    cloud(0.76, 0.3, 55, 1.4)
    shoot('bg_4_1')

def job(name):
    if name == 'heads':
        for k, c in CAST.items():
            for i, m in enumerate(MOODS):
                if c['moods'] == 3 and m == 'neutral':
                    continue
                head(k, m)
        back_hair('h1')
        back_hair('s0')
        helmet()
    elif name == 'body':
        for k in CAST:
            torso(k)
            arm(k)
            leg(k)
            if 'pom' in CAST[k]:
                pom(k)
    elif name == 'ui':
        icons()
        props()
        buttons()
        circles()
        spinner()
        logo()
        ranks()
    elif name == 'ui2':
        circles()
        spinner()
        logo()
        ranks()
    else:
        globals()[name]()

for a in sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]:
    job(a)

"""blenderkit — toon line-art 3D sets and flat 2D characters inside Blender, for the hybrid format.

Runs INSIDE Blender's Python (blender -b -P brender.py -- scene.json). Not importable outside Blender.
The look contract (references/hybrid.md): sets carry the ink — thick even dark-warm-brown outlines via inverted
hulls, simple cel-ish shading, one motivated key light — while characters stay flat unlit textured planes with a
contact shadow. Every object built here takes a `line` width in world units; 0 turns the hull off for that object.
"""
import bpy, math, json
from mathutils import Vector, Euler

LINE_COLOR = (0.13, 0.07, 0.05, 1.0)  # dark warm brown, never pure black

# Blender 5.x renamed/changed several APIs the 4.x series used; every touchpoint below goes through these.
BLENDER5 = bpy.app.version >= (5, 0, 0)

def set_alpha_clip(m):
    """Crisp alpha for the character planes: 4.x uses blend_method CLIP, 5.x removed it for surface_render_method."""
    if hasattr(m, "surface_render_method"):
        m.surface_render_method = 'DITHERED'   # 4.2+/5.x: dithered = the alpha-test path (crisp edges)
    elif hasattr(m, "blend_method"):
        m.blend_method = 'CLIP'
    if hasattr(m, "shadow_method"):
        m.shadow_method = 'NONE'  # gone in 5.x: EEVEE Next no longer casts material-alpha shadows anyway

def set_alpha_blend(m):
    if hasattr(m, "surface_render_method"):
        m.surface_render_method = 'BLENDED'
    elif hasattr(m, "blend_method"):
        m.blend_method = 'BLEND'
    if hasattr(m, "shadow_method"):
        m.shadow_method = 'NONE'

def each_fcurve(action):
    """Slotted actions in 4.4+/5.x: action.fcurves is gone; walk layers→strips→channelbags instead."""
    if hasattr(action, "fcurves") and action.fcurves:
        yield from action.fcurves
        return
    try:
        for layer in action.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    yield from bag.fcurves
    except Exception:
        return

def clean():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def mat_flat(name, rgb, rough=0.85):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*rgb[:3], 1)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Specular IOR Level"].default_value = 0.15
    return m

def mat_line():
    m = bpy.data.materials.get("ink") or bpy.data.materials.new("ink")
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = LINE_COLOR
    bsdf.inputs["Roughness"].default_value = 1
    return m

def hull(obj, width=0.012):
    """Inverted-hull ink line: a solidify-modified copy with flipped normals, parented to the object."""
    if width <= 0:
        return
    dup = obj.copy()
    dup.data = obj.data.copy()
    dup.name = obj.name + "_ink"
    bpy.context.scene.collection.objects.link(dup)
    for ms in list(dup.modifiers):
        dup.modifiers.remove(ms)
    sol = dup.modifiers.new("inkline", "SOLIDIFY")
    sol.thickness = width
    sol.offset = 0
    sol.use_flip_normals = True
    sol.use_rim = False
    dup.data.materials.clear()
    dup.data.materials.append(mat_line())
    dup.parent = obj
    dup.matrix_parent_inverse = obj.matrix_world.inverted()

def box(name, loc, scale, mat, line=0.012, bevel=0.0, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.scale = (scale[0] / 2, scale[1] / 2, scale[2] / 2)
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0:
        mod = o.modifiers.new("soft", "BEVEL")
        mod.width = bevel
        mod.segments = 2
    o.data.materials.append(mat)
    hull(o, line)
    return o

def cyl(name, loc, radius, depth, mat, line=0.012, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(radius=radius, depth=depth, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.data.materials.append(mat)
    hull(o, line)
    return o

# ---------- a room set, dressed simply: the daylight office recipe ----------

def room(w=7, d=6, h=3.4, wall=(0.86, 0.62, 0.52), floor_c=(0.55, 0.36, 0.25), line=0.018):
    fm = mat_flat("floor", floor_c)
    wm = mat_flat("wall", wall)
    cm = mat_flat("ceiling", (0.92, 0.88, 0.85))
    box("floor", (0, 0, -0.05), (w, d, 0.1), fm, line=line)
    box("wallback", (0, d / 2, h / 2), (w, 0.1, h), wm, line=line)
    box("wallleft", (-w / 2, 0, h / 2), (0.1, d, h), wm, line=line)
    box("wallright", (w / 2, 0, h / 2), (0.1, d, h), wm, line=line)
    box("ceil", (0, 0, h + 0.05), (w, d, 0.1), cm, line=0)
    return {"w": w, "d": d, "h": h}

def window_wall(z, x=0, y=2.9, w=5.6, h=2.2, bottom=1.0, line=0.012):
    """A window wall on the back wall: frame mullions + glowing sky panel. Returns nothing."""
    frame = mat_flat("winframe", (0.16, 0.13, 0.12))
    sky = bpy.data.materials.new("sky")
    sky.use_nodes = True
    bsdf = sky.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0.62, 0.75, 0.88, 1)
    bsdf.inputs["Emission Color"].default_value = (0.62, 0.75, 0.88, 1)
    bsdf.inputs["Emission Strength"].default_value = 0.85
    zc = bottom + h / 2
    box("skyglass", (x, y, zc), (w, 0.05, h), sky, line=0)
    # mullions: outer frame + cross bars
    t = 0.09
    box("wintop", (x, y, zc + h / 2), (w + t, t, t), frame, line=line)
    box("winbot", (x, y, zc - h / 2), (w + t, t, t), frame, line=line)
    box("winl", (x - w / 2, y, zc), (t, t, h), frame, line=line)
    box("winr", (x + w / 2, y, zc), (t, t, h), frame, line=line)
    for fx in (-w / 6, w / 6):
        box("winmull", (x + fx, y, zc), (t * 0.8, t * 0.8, h), frame, line=line)
    box("winmid", (x, y, zc), (w, t * 0.8, t * 0.8), frame, line=line)
    # distant city: flat emission layers in cool daylight blues, stuck on the glass like a matte painting
    def emitmat(name, rgb, strength=0.75):
        m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
        m.use_nodes = True
        b = m.node_tree.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = (*rgb, 1)
        b.inputs["Emission Color"].default_value = (*rgb, 1)
        b.inputs["Emission Strength"].default_value = strength
        return m
    far = emitmat("cityfar", (0.66, 0.76, 0.87))
    near = emitmat("citynear", (0.5, 0.62, 0.76))
    for i, (cx, cw, ch) in enumerate([(-2.2, 0.9, 1.5), (-1.1, 0.7, 2.0), (-0.1, 0.8, 1.2), (1.0, 0.75, 1.8), (2.1, 0.85, 1.4)]):
        box("cityf" + str(i), (x + cx, y - 0.012, bottom + ch / 2 - 0.25), (cw, 0.02, ch), far, line=0)
    for i, (cx, cw, ch) in enumerate([(-1.7, 0.55, 1.1), (-0.5, 0.6, 1.6), (0.6, 0.5, 0.9), (1.6, 0.6, 1.25), (2.6, 0.5, 0.8)]):
        box("cityn" + str(i), (x + cx, y - 0.024, bottom + ch / 2 - 0.25), (cw, 0.02, ch), near, line=0)

def desk(name, loc, rotz=0, line=0.02):
    loc = (loc[0], loc[1], loc[2] if len(loc) > 2 else 0)
    wood = mat_flat("wood", (0.36, 0.22, 0.15))
    woodd = mat_flat("wooddark", (0.26, 0.15, 0.10))
    parts = []
    top = box(name + "_top", (loc[0], loc[1], loc[2] + 0.72), (1.7, 0.8, 0.06), wood, line=line, rot=(0, 0, rotz))
    parts.append(top)
    for dx, dy in [(-0.78, -0.33), (0.78, -0.33), (-0.78, 0.33), (0.78, 0.33)]:
        lx = loc[0] + dx * math.cos(rotz) - dy * math.sin(rotz)
        ly = loc[1] + dx * math.sin(rotz) + dy * math.cos(rotz)
        parts.append(box(name + "_leg", (lx, ly, loc[2] + 0.35), (0.07, 0.07, 0.7), woodd, line=line, rot=(0, 0, rotz)))
    return parts

def book_row(name, loc, n=8, rotz=0, line=0.010):
    cols = [(0.72, 0.30, 0.24), (0.24, 0.42, 0.62), (0.85, 0.62, 0.22), (0.35, 0.55, 0.38), (0.55, 0.32, 0.52)]
    x = loc[0]
    for i in range(n):
        bw = 0.035 + 0.012 * ((i * 37) % 3)
        bh = 0.20 + 0.05 * ((i * 53) % 4) / 3
        m = mat_flat("book" + str(i % len(cols)), cols[i % len(cols)])
        box(name + str(i), (x, loc[1], loc[2] + bh / 2), (bw, 0.14, bh), m, line=line, rot=(0, 0, rotz))
        x += bw + 0.008

def shelf(name, loc, rotz=0, line=0.02):
    loc = (loc[0], loc[1], loc[2] if len(loc) > 2 else 0)
    wood = mat_flat("shelfwood", (0.42, 0.28, 0.19))
    for lvl in range(4):
        box(name + "_s" + str(lvl), (loc[0], loc[1], loc[2] + 0.35 + lvl * 0.5), (1.5, 0.32, 0.04), wood, line=line, rot=(0, 0, rotz))
    for sx in (-0.73, 0.73):
        box(name + "_side", (loc[0] + sx, loc[1], loc[2] + 0.95), (0.04, 0.32, 1.35), wood, line=line, rot=(0, 0, rotz))
    book_row(name + "_b0", (loc[0] - 0.55, loc[1], loc[2] + 0.37), n=9, rotz=rotz, line=line * 0.8)
    book_row(name + "_b1", (loc[0] - 0.45, loc[1], loc[2] + 0.87), n=7, rotz=rotz, line=line * 0.8)

# ---------- light ----------

def _point(obj, target):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()

def daylight():
    """One motivated key: the window. Warm sun slanting in + cool sky fill, soft everything."""
    bpy.ops.object.light_add(type='SUN', location=(1.5, 4.5, 4.5))
    sun = bpy.context.object
    _point(sun, (-0.8, -1.5, 0.0))
    sun.data.energy = 3.0
    sun.data.angle = math.radians(14)  # big soft shadows
    sun.data.color = (1.0, 0.87, 0.72)
    bpy.ops.object.light_add(type='AREA', location=(0, 2.6, 2.1))
    fill = bpy.context.object
    _point(fill, (0, -2.0, 0.8))
    fill.data.energy = 420
    fill.data.shape = 'RECTANGLE'
    fill.data.size = 4.5
    fill.data.color = (0.74, 0.83, 0.96)
    bpy.ops.object.light_add(type='AREA', location=(-1.5, -1.5, 2.6))
    bounce = bpy.context.object
    _point(bounce, (0.5, 1.0, 1.0))
    bounce.data.energy = 180
    bounce.data.size = 3.5
    bounce.data.color = (1.0, 0.85, 0.7)
    w = bpy.context.scene.world or bpy.data.worlds.new("W")
    bpy.context.scene.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.42, 0.48, 0.6, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.9
    return sun

# ---------- cameras ----------

def camera(name, loc, look, lens=42):
    bpy.ops.object.camera_add(location=loc)
    cam = bpy.context.object
    cam.name = name
    direction = Vector(look) - Vector(loc)
    cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    cam.data.lens = lens
    return cam

def push_in(cam, loc0, look0, loc1, f0, f1):
    """Slow dolly toward the subject across a frame range — the only sanctioned camera move."""
    cam.location = loc0
    direction = Vector(look0) - Vector(loc0)
    cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    cam.keyframe_insert("location", frame=f0)
    cam.keyframe_insert("rotation_euler", frame=f0)
    cam.location = loc1
    direction = Vector(look0) - Vector(loc1)
    cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    cam.keyframe_insert("location", frame=f1)
    cam.keyframe_insert("rotation_euler", frame=f1)
    if cam.animation_data and cam.animation_data.action:
        for fc in each_fcurve(cam.animation_data.action):
            for kp in fc.keyframe_points:
                kp.interpolation = 'LINEAR'

# ---------- flat characters as textured planes ----------

def mat_tex(imgpath, alpha=True):
    m = bpy.data.materials.new("tex_" + imgpath.split("/")[-1][:20])
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(imgpath)
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    if alpha:
        nt.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
    set_alpha_clip(m)  # flat characters never throw hard 3D shadows; the blob shadow grounds them
    # unlit: characters keep their flat cel fill regardless of the set lighting — the format contract
    bsdf.inputs["Emission Color"].default_value = (1, 1, 1, 1)
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = 1.0
    bsdf.inputs["Roughness"].default_value = 1
    return m

def char_plane(name, imgpath, w_m, h_m):
    """A textured plane, y-up, origin at bottom-centre (the ground point of a standing character)."""
    mesh = bpy.data.meshes.new(name + "_m")
    hw = w_m / 2
    mesh.from_pydata([(-hw, 0, 0), (hw, 0, 0), (hw, 0, h_m), (-hw, 0, h_m)], [], [(0, 1, 2, 3)])
    uv = mesh.uv_layers.new(name="uv")
    for i, co in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv.data[i].uv = co
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(mat_tex(imgpath))
    return obj

def contact_shadow(name, loc, radius=0.35, opacity=0.4):
    mesh = bpy.data.meshes.new(name + "_m")
    n = 24
    verts = [(0, 0, 0)] + [(radius * math.cos(2 * math.pi * i / n), radius * math.sin(2 * math.pi * i / n), 0) for i in range(n)]
    faces = [(0, i + 1, (i + 1) % n + 1) for i in range(n)]
    mesh.from_pydata(verts, [], faces)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    m = bpy.data.materials.new(name + "_mat")
    m.use_nodes = True
    bsdf = m.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0, 0, 0, 1)
    bsdf.inputs["Alpha"].default_value = opacity
    bsdf.inputs["Emission Color"].default_value = (0, 0, 0, 1)
    bsdf.inputs["Emission Strength"].default_value = 1
    bsdf.inputs["Roughness"].default_value = 1
    set_alpha_blend(m)
    obj.data.materials.append(m)
    obj.location = (loc[0], loc[1], 0.004)
    return obj

def billboard(obj, cam):
    """Flat characters always face the camera around z only — they are cardboard, on purpose."""
    dx = cam.location.x - obj.location.x
    dy = cam.location.y - obj.location.y
    obj.rotation_euler = (0, 0, math.atan2(dy, dx) - math.pi / 2)

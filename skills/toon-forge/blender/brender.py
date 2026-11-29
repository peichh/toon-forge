"""brender.py — render a hybrid episode's 3D pass in headless Blender.

  xvfb-run -a blender -b -P brender.py -- scene.json

scene.json: {
  "fps": 30, "frames": 240, "res": [1080, 1920], "out": "/path/frames/",
  "samples": 8,
  "camera": { "loc0": [x,y,z], "look": [x,y,z], "loc1": [x,y,z] (optional push-in end), "lens": 42 },
  "characters": [ { "poses": "poses.json", "rig": "rig.json", "parts_dir": "/tmp/parts_x", "pos": [x,y], "height": 1.5 } ],
  "set": "office" | "empty"
}
Characters need their part PNGs extracted first: python3 brender.py --extract rig.json parts_dir
(positions part quads per-frame from the exported matrices — the exact same layout the Three.js hybrid renders).
Output: one PNG per frame, zero-padded. Assembly/captions happen in Remotion afterwards.
"""
import sys, json, math, os

# ---------- part extraction helper (runs outside blender too) ----------
def extract(rigpath, outdir):
    """Writes part PNGs with edge colours bled into the transparent zone: straight-alpha textures otherwise
    show a pale fringe where interpolation dips into the empty pixels (classic alpha halo)."""
    import base64, io
    try:
        from PIL import Image
    except ImportError:
        Image = None
    rig = json.load(open(rigpath))
    os.makedirs(outdir, exist_ok=True)
    for n, p in rig["parts"].items():
        if p.get("src"):
            data = base64.b64decode(p["src"].split(",", 1)[1])
            if Image is not None:
                im = Image.open(io.BytesIO(data)).convert("RGBA")
                px = im.load()
                w, h = im.size
                for _pass in range(3):  # three bleed passes reach 3px into the empty zone
                    src = [[px[x, y] for x in range(w)] for y in range(h)]
                    for y in range(h):
                        for x in range(w):
                            if src[y][x][3] == 0:
                                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                                    nx, ny = x + dx, y + dy
                                    if 0 <= nx < w and 0 <= ny < h and src[ny][nx][3] > 0:
                                        c = src[ny][nx]
                                        px[x, y] = (c[0], c[1], c[2], 0)
                                        break
                buf = io.BytesIO(); im.save(buf, "PNG")
                data = buf.getvalue()
            open(os.path.join(outdir, n + ".png"), "wb").write(data)
    print("extracted", len(rig["parts"]), "parts to", outdir)

if "--extract" in sys.argv:
    i = sys.argv.index("--extract")
    extract(sys.argv[i + 1], sys.argv[i + 2])
    sys.exit(0)

import bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import blenderkit as bk
from mathutils import Vector

# ---------- inside-blender scene build ----------
def argjson():
    return json.load(open(sys.argv[sys.argv.index("--") + 1]))

def applyM(m, x, y):
    return (m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5])

ORDER = ["footL", "shinL", "thighL", "footR", "shinR", "thighR", "armUpperL", "forearmL", "handL",
         "torso", "armUpperR", "forearmR", "handR", "head"]

def build_character(spec):
    """One quad object per part. Returns (parts dict, update(frame)->None)."""
    rig = json.load(open(spec["rig"]))
    poses = json.load(open(spec["poses"]))
    cx, cy = spec["pos"]
    k = spec["height"] / poses["restHeight"]
    parts = {}
    order_idx = {}
    for n in poses["frames"][0]["parts"]:
        imgname = poses["frames"][0]["parts"][n]["img"]
        p = rig["parts"][imgname]
        w_m, h_m = p["w"] * k, p["h"] * k
        mesh = bpy.data.meshes.new("cpart_" + n)
        mesh.from_pydata([(0, 0, 0)] * 4, [], [(0, 1, 2, 3)])
        uv = mesh.uv_layers.new(name="uv")
        for i, co in enumerate([(0, 1), (1, 1), (1, 0), (0, 0)]):
            uv.data[i].uv = co
        obj = bpy.data.objects.new("cpart_" + n, mesh)
        bpy.context.scene.collection.objects.link(obj)
        obj.data.materials.append(bk.mat_tex(os.path.join(spec["parts_dir"], imgname + ".png")))
        parts[n] = {"obj": obj, "mesh": mesh}
    def update(fr):
        frame = poses["frames"][min(fr, len(poses["frames"]) - 1)]
        for i, n in enumerate(ORDER):
            if n not in frame["parts"] or n not in parts:
                continue
            info = frame["parts"][n]
            rigp = rig["parts"][info["img"]]
            w, h = rigp["w"], rigp["h"]
            m = info["m"]
            depth = cy - 0.0012 * ORDER.index(n)
            verts = []
            for corner in [(0, 0), (w, 0), (w, h), (0, h)]:
                px, py = applyM(m, *corner)
                verts.append((cx + px * k, depth, -py * k))
            me = parts[n]["mesh"]
            for vi, v in enumerate(verts):
                me.vertices[vi].co = v
            me.update()
    return parts, update

def main():
    scn_spec = argjson()
    bk.clean()
    scn = bpy.context.scene
    fps = scn_spec.get("fps", 30)
    nframes = scn_spec.get("frames", 60)
    rx, ry = scn_spec.get("res", [1080, 1920])
    scn.render.resolution_x, scn.render.resolution_y = rx, ry
    # Blender 4.2-4.x call it EEVEE_NEXT; 5.x renamed it back to BLENDER_EEVEE
    for eng in ('BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE'):
        try:
            scn.render.engine = eng
            break
        except TypeError:
            continue
    if hasattr(scn, "eevee") and hasattr(scn.eevee, "taa_render_samples"):
        scn.eevee.taa_render_samples = scn_spec.get("samples", 8)  # 5.x may move/rename this; guarded
    scn.render.image_settings.file_format = 'PNG'
    scn.render.film_transparent = False
    # punchy flat colour for the toon look — AgX/Filmic mute cel fills into dust
    try:
        scn.view_settings.view_transform = 'Standard'
        scn.view_settings.exposure = scn_spec.get('exposure', -0.6)  # Standard blows daylight out; pull it back
    except Exception:
        pass
    os.makedirs(scn_spec["out"], exist_ok=True)

    # --- set ---
    if scn_spec.get("set", "office") == "office":
        bk.room()
        bk.window_wall(0)
        bk.desk("desk", (1.6, 1.4), rotz=0)
        bk.shelf("shelf", (-2.2, 2.6))
        bk.daylight()

    # --- camera ---
    cs = scn_spec["camera"]
    cam = bk.camera("cam", cs["loc0"], cs["look"], cs.get("lens", 42))
    scn.camera = cam
    loc0 = Vector(cs["loc0"]); loc1 = Vector(cs.get("loc1", cs["loc0"]))
    look = Vector(cs["look"])

    # --- characters ---
    chars = []
    for spec in scn_spec.get("characters", []):
        parts, update = build_character(spec)
        chars.append((spec, update))
        bk.contact_shadow("csh", (spec["pos"][0], spec["pos"][1]), radius=spec["height"] * 0.22, opacity=0.35)

    import time
    times = []
    for f in range(nframes):
        t0 = time.time()
        t = f / max(1, nframes - 1)
        cam.location = loc0.lerp(loc1, t)
        direction = look - cam.location
        cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
        for spec, update in chars:
            update(f)
            # billboard each part object group around character origin
        for spec, update in chars:
            dx = cam.location.x - spec["pos"][0]
            dy = cam.location.y - spec["pos"][1]
            yaw = math.atan2(dy, dx) - math.pi / 2
            for n, pp in parts.items():
                pass  # billboarding is baked into the per-frame quad positions below (v1: characters face -y)
        scn.frame_set(f)
        scn.render.filepath = os.path.join(scn_spec["out"], "f%04d.png" % f)
        bpy.ops.render.render(write_still=True)
        times.append(time.time() - t0)
        if f % 20 == 0:
            print("frame", f, "avg", round(sum(times) / len(times), 2), "s")

    print("RENDER-DONE avg", round(sum(times) / len(times), 2), "s/frame, total", round(sum(times) / 60, 1), "min")

main()

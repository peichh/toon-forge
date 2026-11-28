#!/usr/bin/env python3
"""Style from a reference: measure how a picture is made (not what it shows) and turn it into a look for lib/look.

  styleref.py extract <image> [<image> ...] --out work/style     style.json + style.png (palette, values, line)
  styleref.py compare <reference> <render>                        the same measures side by side, with what to change

style.json → `lookFromStyle(style)` (lib/look) gives a LookSpec with palette and line. Needs ffmpeg + numpy.
It measures general traits only: palette, value range, saturation, colour cast, line, flat vs soft shading, texture.
Do not use it to imitate one living artist's signature style; mix references (references/looks.md)."""
import argparse, json, os, subprocess, sys
import numpy as np

N = 360


def load(path, n=N):
    """RGB over white plus the alpha channel: (h, w, 4). Transparent padding is not part of the picture."""
    r = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", path, "-frames:v", "1", "-vf", f"scale={n}:{n}:force_original_aspect_ratio=decrease,format=rgba", "-f", "rawvideo", "-pix_fmt", "rgba", "-"], capture_output=True)
    p = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", path], capture_output=True, text=True)
    if r.returncode or not r.stdout or p.returncode: sys.exit(f"cannot read {path}: {r.stderr.decode()[-300:]}")
    sw, sh = map(int, p.stdout.strip().split(",")[:2]); k = n / max(sw, sh)
    px = np.frombuffer(r.stdout, np.uint8).astype(np.float32) / 255
    w = next((c for c in {round(sw * k), int(sw * k), int(sw * k) + 1} if c > 0 and px.size % (c * 4) == 0 and abs(px.size // (c * 4) - sh * k) <= 1), None)
    if w is None: sys.exit(f"cannot read {path}: unexpected frame size")
    x = px.reshape(-1, w, 4); a = x[..., 3:]
    return np.concatenate([x[..., :3] * a + (1 - a), a], -1)


def hexof(c): return "#%02X%02X%02X" % tuple(int(round(float(v) * 255)) for v in np.clip(c, 0, 1))
def lum(x): return x @ np.array([0.2126, 0.7152, 0.0722], np.float32)
def sat(x): mx, mn = x.max(-1), x.min(-1); return np.where(mx > 1e-4, (mx - mn) / np.maximum(mx, 1e-4), 0)
def box(a, r=1):
    """Mean over a (2r+1)² window, edges repeated."""
    p = np.pad(a, [(r, r), (r, r)] + [(0, 0)] * (a.ndim - 2), mode="edge"); out = np.zeros_like(a); k = 2 * r + 1
    for dy in range(k):
        for dx in range(k): out += p[dy:dy + a.shape[0], dx:dx + a.shape[1]]
    return out / (k * k)
def erode(m):
    p = np.pad(m, 1, constant_values=False); out = m.copy()
    for dy in range(3):
        for dx in range(3): out &= p[dy:dy + m.shape[0], dx:dx + m.shape[1]]
    return out
def dilate(m):
    p = np.pad(m, 1, constant_values=False); out = m.copy()
    for dy in range(3):
        for dx in range(3): out |= p[dy:dy + m.shape[0], dx:dx + m.shape[1]]
    return out


def kmeans(px, k=8, it=14, seed=1):
    rng = np.random.default_rng(seed); px = px[rng.choice(len(px), min(len(px), 20000), replace=False)]
    c = px[rng.choice(len(px), k, replace=False)].copy()
    for _ in range(it):
        lab = np.argmin(((px[:, None] - c[None]) ** 2).sum(-1), 1)
        c = np.array([px[lab == j].mean(0) if (lab == j).any() else c[j] for j in range(k)])
    return c, np.bincount(lab, minlength=k) / len(px)


def measure(imgs):
    vis = [x[..., 3] > 0.5 for x in imgs]; imgs = [x[..., :3] for x in imgs]
    if not any(v.any() for v in vis): sys.exit("the reference is fully transparent")
    px = np.concatenate([x[v] for x, v in zip(imgs, vis)])
    L = lum(px); S = sat(px)
    flat, soft, edge, tex, line_share, line_w, line_px, bright = [], [], [], [], [], [], [], []
    for x, v in zip(imgs, vis):
        if not v.any(): continue
        l = lum(x)
        gy, gx = np.gradient(box(l)); g = np.hypot(gx, gy)
        e = g > 0.06
        flat.append(float((g < 0.004)[v].mean())); soft.append(float(((g >= 0.004) & (g < 0.03))[v].mean())); edge.append(float(e[v].mean()))
        calm = v & ~(box(e.astype(np.float32), 2) > 0)  # away from any edge: what is left is paper, grain and brush texture
        tex.append(float(np.abs(l - box(l))[calm].mean()) if calm.any() else 0.0)
        dark = v & (l < min(0.38, float(np.percentile(l[v], 4)) + 0.16))
        thin = dark & ~dilate(dilate(erode(erode(dark))))  # dark shapes at most ~4 px wide at this size: drawn lines, not the rim of dark areas
        line_share.append(float(thin.sum() / v.sum()))
        t = np.pad(thin, 1); sides = int((t[1:] != t[:-1]).sum() + (t[:, 1:] != t[:, :-1]).sum())
        line_w.append(2 * float(thin.sum()) / sides if sides else 0.0)  # area / half the outline: the stroke width whichever way it runs
        if thin.any(): line_px.append(x[thin])
        bright.append(float((l > 0.93)[v].mean()))
    c, share = kmeans(px)
    order = np.argsort(-share); pal = [{"hex": hexof(c[j]), "share": round(float(share[j]), 3), "lum": round(float(lum(c[j])), 3), "sat": round(float(sat(c[j])), 3)} for j in order if share[j] > 0.005]
    mean = px.mean(0)
    hi = px[lum(px) >= np.percentile(L, 90)].mean(0)  # the colour of the lights is the cast of the picture; the mean is its subject
    return {
        "palette": pal, "values": {k: round(float(np.percentile(L, p)), 3) for k, p in (("p1", 1), ("p5", 5), ("p50", 50), ("p95", 95), ("p99", 99))},
        "saturation": round(float(S.mean()), 3), "temperature": round(float(mean[0] - mean[2]), 3), "cast": hexof(hi / max(hi.max(), 1e-3)),
        "shading": {"flat": round(float(np.mean(flat)), 3), "soft": round(float(np.mean(soft)), 3), "edge": round(float(np.mean(edge)), 3)},
        "texture": round(float(np.mean(tex)), 4), "bright": round(float(np.mean(bright)), 3),
        "line": {"share": round(float(np.mean(line_share)), 4), "weight": round(float(np.mean(line_w)) * 1080 / N, 1),
                 "color": hexof(np.median(np.concatenate(line_px), 0)) if line_px else "#2A2020"},
    }


def clamp(v, a, b): return round(float(max(a, min(b, v))), 2)


def to_look(m, kind=None):
    """Measures → LookSpec numbers. A first guess: render StyleMatch, compare, then move one number at a time."""
    sh, v = m["shading"], m["values"]
    light = [p for p in m["palette"] if p["lum"] > 0.82 and p["sat"] < 0.2]
    paper = light[0] if light and light[0]["share"] > 0.12 else None
    lines = m["line"]["share"] > 0.012
    tex = clamp((m["texture"] - 0.004) / 0.03, 0, 1)
    if kind: pass
    elif sh["flat"] > 0.55 and tex < 0.25: kind = "cel"
    elif paper and tex > 0.2 and sh["soft"] > 0.12: kind = "watercolour"
    elif sh["soft"] > 0.3 or tex > 0.35: kind = "painted"
    else: kind = "flat"
    look = {"saturate": clamp(m["saturation"] / 0.42, 0.55, 1.35)}
    if v["p1"] > 0.2: look["lift"] = clamp((v["p1"] - 0.2) * 0.6, 0, 0.15)  # no real darks anywhere: faded print or paper showing through
    if v["p99"] - v["p1"] < 0.6: look["contrast"] = 0.9
    mean_min = min(int(m["cast"][i:i + 2], 16) for i in (1, 3, 5)) / 255
    if 1 - mean_min > 0.08: look.update(tint=m["cast"], tintAmount=clamp((1 - mean_min) * 0.7, 0, 0.3))
    if kind == "watercolour":
        look.update(wobble=clamp(2 + tex * 5, 2, 6), boil=4, bleed=clamp(0.6 + sh["soft"] * 3, 0.6, 2), edge=clamp(0.25 + sh["edge"] * 3, 0.25, 0.6), granulate=clamp(tex * 0.8, 0.15, 0.6), bloom=clamp(sh["soft"] * 0.9, 0.1, 0.45), paper=paper["hex"] if paper else "#F6EFE2")
    elif kind == "painted":
        look.update(wobble=clamp(1 + tex * 3, 1, 4), boil=3, bleed=clamp(sh["soft"] * 2, 0.3, 1.4), edge=0.12, granulate=clamp(tex * 0.6, 0.1, 0.45))
        if paper: look["paper"] = paper["hex"]
    else:
        if tex > 0.12: look["grain"] = clamp(tex * 0.5, 0.04, 0.3)
        if m["bright"] > 0.04 and sh["soft"] > 0.15: look["glow"] = clamp(m["bright"] * 2 + sh["soft"] * 0.4, 0.1, 0.55)
    return kind, look, lines


def roles(pal):
    r = {}
    by = lambda f: sorted(pal, key=f)
    r["lightest"] = by(lambda p: -p["lum"])[0]["hex"]; r["darkest"] = by(lambda p: p["lum"])[0]["hex"]
    r["main"] = pal[0]["hex"]
    acc = [p for p in pal if p["share"] < 0.15]
    r["accent"] = by(lambda p: -p["sat"])[0]["hex"] if not acc else sorted(acc, key=lambda p: -p["sat"])[0]["hex"]
    return r


def sheet(m, out):
    pal = m["palette"]; w = 90
    sw = np.ones((150, w * len(pal), 3), np.float32)
    for i, p in enumerate(pal):
        col = np.array([int(p["hex"][k:k + 2], 16) for k in (1, 3, 5)], np.float32) / 255
        sw[:100, i * w:(i + 1) * w] = col; sw[100:100 + max(2, int(p["share"] * 120)), i * w + 8:(i + 1) * w - 8] = col * 0.6
    line = np.array([int(m["line"]["color"][k:k + 2], 16) for k in (1, 3, 5)], np.float32) / 255
    sw[140:140 + max(1, int(round(m["line"]["weight"] / 2))), :] = line
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{sw.shape[1]}x{sw.shape[0]}", "-i", "-", out], input=(np.clip(sw, 0, 1) * 255).astype(np.uint8).tobytes())


def cmd_extract(a):
    m = measure([load(p) for p in a.images])
    kind, look, lines = to_look(m, a.kind)
    style = {"source": [os.path.basename(p) for p in a.images], "kind": kind, "look": look, "palette": m["palette"], "roles": roles(m["palette"]),
             "line": {"color": m["line"]["color"], "weight": m["line"]["weight"] if lines else 0, "share": m["line"]["share"]}, "measures": {k: m[k] for k in ("values", "saturation", "temperature", "shading", "texture", "bright")}}
    os.makedirs(a.out, exist_ok=True)
    json.dump(style, open(os.path.join(a.out, "style.json"), "w", encoding="utf-8"), indent=1)
    sheet(m, os.path.join(a.out, "style.png"))
    print(f"kind: {kind}   line: {'yes, ' + str(style['line']['weight']) + ' px at 1080, ' + style['line']['color'] if lines else 'none or very light'}")
    print("palette:", "  ".join(f"{p['hex']} {p['share'] * 100:.0f}%" for p in m["palette"]))
    print("roles:", "  ".join(f"{k} {v}" for k, v in style["roles"].items()))
    print("look:", json.dumps(look))
    print(f"wrote {a.out}/style.json and style.png. Look at the reference yourself too: shapes, proportions and how light is drawn are not measured.")


def cmd_compare(a):
    A, B = measure([load(a.reference)]), measure([load(a.render)])
    rows = [("saturation", A["saturation"], B["saturation"], 0.05, "saturate"), ("darkest 5%", A["values"]["p5"], B["values"]["p5"], 0.04, "lift"),
            ("lightest 5%", A["values"]["p95"], B["values"]["p95"], 0.05, "contrast / paper"), ("mid value", A["values"]["p50"], B["values"]["p50"], 0.07, "palette values"),
            ("warm-cool", A["temperature"], B["temperature"], 0.04, "tint, tintAmount"), ("flat areas", A["shading"]["flat"], B["shading"]["flat"], 0.12, "bleed, bloom, gradients in the art"),
            ("soft areas", A["shading"]["soft"], B["shading"]["soft"], 0.1, "bleed, bloom, glow"), ("texture", A["texture"], B["texture"], 0.006, "granulate / grain"),
            ("line share", A["line"]["share"], B["line"]["share"], 0.008, "outline weight in the art")]
    print(f"{'measure':<14}{'reference':>10}{'render':>10}   change")
    for name, x, y, tol, knob in rows:
        d = y - x
        print(f"{name:<14}{x:>10.3f}{y:>10.3f}   " + ("ok" if abs(d) <= tol else f"render is {'higher' if d > 0 else 'lower'}: adjust {knob}"))
    pa, pb = (np.array([[int(p["hex"][k:k + 2], 16) for k in (1, 3, 5)] for p in M["palette"]], np.float32) for M in (A, B))
    dist = float(np.mean([np.sqrt(((pb - c) ** 2).sum(1)).min() for c in pa]))
    print(f"palette distance {dist:.0f} (0 = same colours; under 30 is close). Reference colours with no match in the render:")
    for c, p in zip(pa, A["palette"]):
        if np.sqrt(((pb - c) ** 2).sum(1)).min() > 45: print(f"  {p['hex']} ({p['share'] * 100:.0f}%)")


ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
sp = ap.add_subparsers(dest="cmd", required=True)
e = sp.add_parser("extract"); e.add_argument("images", nargs="+"); e.add_argument("--out", required=True); e.add_argument("--kind", choices=["watercolour", "painted", "cel", "flat"], help="say what it is when the guess is wrong"); e.set_defaults(fn=cmd_extract)
c = sp.add_parser("compare"); c.add_argument("reference"); c.add_argument("render"); c.set_defaults(fn=cmd_compare)
a = ap.parse_args(); a.fn(a)

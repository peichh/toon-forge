#!/usr/bin/env python3
"""Toon Forge: story check, project init, storyboard board, scene-cached rendering and QA for code-made animation.
Code only (React/SVG/Three.js in Remotion + FFmpeg): no AI image or video generators, no Blender.

  forge.py route "brief text"                    # capabilities → smallest toolset (+ --json)
  forge.py init  <project> --caps flat [--example life-time]   # project from the starter; installs only what the caps need
  forge.py check <storyboard.json | script.json>  # story shape + scene table
  forge.py board <project> <storyboard.json>      # one still per scene on a sheet, before the full render
  forge.py render <project> <storyboard.json> [--force] [--gl swangle] [--draft] [--formats 9:16,1:1,16:9]
  forge.py qa <video.mp4> [--storyboard sb.json]
  forge.py cover <video.mp4> [--project P --title "..." --font Prompt]
"""
import argparse, hashlib, json, math, os, re, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SKILL = os.path.dirname(HERE)
HOME = os.path.expanduser(os.environ.get("TOON_FORGE_HOME", "~/.toon-forge"))
TEMPLATE = os.path.join(HOME, "workspace")  # node_modules live here once (setup.sh); projects symlink them
EXAMPLES = {  # name → (caps, import line, <Composition>, Thai fonts, synth-sfx args, music file the film plays)
    "zombie-biology": (["character-2d", "diagram", "parallax"], "import { ZOMBIE_TOTAL, ZombieBiology } from './zombie-biology/ZombieBiology';", '<Composition id="ZombieBiology" component={ZombieBiology} durationInFrames={ZOMBIE_TOTAL} fps={30} width={1080} height={1920} />', ["Mali"], None, "zombie.mp3"),
    "life-time": (["flat"], "import { LifeTime, LIFE_TOTAL } from './life-time/LifeTime';", '<Composition id="LifeTime" component={LifeTime} defaultProps={{ subs: true }} durationInFrames={LIFE_TOTAL} fps={30} width={1920} height={1080} />', [], None, "bgm.mp3"),
    "paper-plane": (["handmade"], "import { PaperPlane, FPS as PAPER_PLANE_FPS, TOTAL as PAPER_PLANE_TOTAL } from './paper-plane/PaperPlane';", '<Composition id="PaperPlane" component={PaperPlane} durationInFrames={PAPER_PLANE_TOTAL} fps={PAPER_PLANE_FPS} width={1080} height={1920} />', ["Mali"], ("paper-plane", "96", "9"), None),
    "ref-character": (["refchar"], "import { RefMatch, RefSheet } from './ref-character/Comps';", '<Composition id="RefSheet" component={RefSheet} durationInFrames={1} fps={30} width={2000} height={1000} />\n    <Composition id="RefMatch" component={RefMatch} defaultProps={{ pose: { yaw: 0 }, x: 0, y: 0, scale: 1 }} durationInFrames={1} fps={30} width={1000} height={1000} />', [], None, None),
    "zombie-id": (["toon", "3d", "atmosphere"], "import { ZombieId, ZOMBIE_TOTAL as ZOMBIE_ID_TOTAL } from './zombie-id/ZombieId';", '<Composition id="ZombieId" component={ZombieId} defaultProps={{ subs: true }} durationInFrames={ZOMBIE_ID_TOTAL} fps={30} width={1080} height={1920} />', [], None, "bgm.mp3"),
    "cutout-lab": (["cutout", "flat"], "import { CutoutPoses, CutoutScene } from './cutout-lab/CutoutLab';", '<Composition id="CutoutPoses" component={CutoutPoses} durationInFrames={1} fps={30} width={2700} height={2100} />\n    <Composition id="CutoutScene" component={CutoutScene} durationInFrames={460} fps={30} width={1920} height={1080} />', [], None, None),
    "style-lab": (["look", "anime", "flat", "refchar"], "import { AnimeBodies, AnimeSheet, AnimeShot, AnimeTurn, AnimeWalk, InkCast, LookSheet, StyleMatch, WatercolorPortrait, WatercolorShot } from './style-lab/StyleLab';", '<Composition id="AnimeSheet" component={AnimeSheet} durationInFrames={1} fps={30} width={2400} height={1300} />\n    <Composition id="AnimeBodies" component={AnimeBodies} durationInFrames={1} fps={30} width={2400} height={1500} />\n    <Composition id="LookSheet" component={LookSheet} durationInFrames={1} fps={30} width={3280} height={2540} />\n    <Composition id="StyleMatch" component={StyleMatch} defaultProps={{ style: {} }} durationInFrames={1} fps={30} width={800} height={600} />\n    <Composition id="WatercolorShot" component={WatercolorShot} durationInFrames={150} fps={30} width={1080} height={1920} />\n    <Composition id="WatercolorPortrait" component={WatercolorPortrait} durationInFrames={120} fps={30} width={1080} height={1920} />\n    <Composition id="AnimeTurn" component={AnimeTurn} durationInFrames={1} fps={30} width={2700} height={3900} />\n    <Composition id="InkCast" component={InkCast} durationInFrames={1} fps={30} width={1920} height={1080} />\n    <Composition id="AnimeWalk" component={AnimeWalk} durationInFrames={150} fps={30} width={1080} height={1920} />\n    <Composition id="AnimeShot" component={AnimeShot} durationInFrames={150} fps={30} width={1080} height={1920} />', ["Mali"], None, None),
    "hybrid-lab": (["hybrid", "toon", "atmosphere", "cutout"], "import { HybridLab, HYBRID_TOTAL } from './hybrid-lab/HybridLab';", '<Composition id="HybridLab" component={HybridLab} durationInFrames={HYBRID_TOTAL} fps={30} width={1080} height={1920} />', [], None, None),
    "office-shift": (["toon", "atmosphere"], "import { OfficeShift, OFFICE_TOTAL } from './office-shift/OfficeShift';", '<Composition id="OfficeShift" component={OfficeShift} defaultProps={{ subs: true }} durationInFrames={OFFICE_TOTAL} fps={30} width={1080} height={1920} />', [], None, "bgm.mp3"),
    "apocalypse-observer": (["3d", "atmosphere"], "import { ApocalypseObserver, HORROR_TOTAL } from './apocalypse-observer/ApocalypseObserver';", '<Composition id="ApocalypseObserver" component={ApocalypseObserver} durationInFrames={HORROR_TOTAL} fps={30} width={1920} height={1080} />', ["Noto Serif Thai"], None, "horror.mp3"),
}
RV = "4.0.484"

# capability → (keywords EN/TH, technology, npm packages, kit files, note)
CAPS = {
    "thai-type":    (r"thai|ไทย|typograph|ตัวอักษร|ฟอนต์|font|title|ข้อความ", "CSS + lib/typography (Intl.Segmenter)", [], [], "pick a font from THAI_FONTS by mood; scripts/thai-fonts.sh"),
    "character-2d": (r"stick ?man|stickman|ก้างปลา|cartoon|การ์ตูน|character|ตัวละคร|mascot|vector", "SVG + lib/characters + lib/pose", [], [], "Stickman / VectorCharacter, gaits, key poses, talking"),
    "flat":         (r"flat[ -]?(2 ?d|cartoon|style|design|illustration|vector|explainer|character|people)|flat[ ,]+([a-z-]+[ ,]+){0,2}(style|look|design|illustration|cartoon)|(การ์ตูน|สไตล์|แบบ|ภาพ|ตัวละคร) ?แบน|หัวโต|big.?head|การ์ตูน ?2 ?(d|มิติ)|2 ?d (cartoon|explainer|story)|explainer story|youtube explainer|เวลาชีวิต", "SVG + lib/flat + lib/city + lib/story + scripts/story.py", [], [], "FlatCharacter (big head, outfits, expressions), Bangkok street sets, TimeBadge/NoteCard/TransferSlip; examples/life-time"),
    "handmade":     (r"hand.?drawn|hand.?made|handmade|วาดมือ|ลายมือ|ลายเส้น|เส้นหมึก|หมึก|\bink\b|brush|พู่กัน|watercolou?r|สีน้ำ|gouache|สีโปสเตอร์|paper cut|กระดาษ|crayon|ดินสอ|pencil|storybook|นิทาน|อบอุ่น|ไม่เหมือน ?ai|not ai", "SVG + lib/ink + lib/head + lib/motif", [], [], "Handmade wrapper (wobble, boil on twos, gouache), Ink/DryBrush/Wash/Paper, TurnHead (any yaw/pitch/roll), MotifLayer, lib/meter bars; synth-sfx.sh handmade set; examples/paper-plane; references/handmade.md"),
    "diagram":      (r"explain|อธิบาย|diagram|ไดอะแกรม|science|วิทยา|biology|ชีว|education|สอน|how .* works", "SVG + lib/diagram", [], [], "Draw, Arrow, Callout, Flow, Ecg, Blob, Virus"),
    "parallax":     (r"parallax|2\.5d|layer|landscape|วิว|ฉากหลัง|side.?scroll|storybook", "CSS transforms + lib/parallax", [], [], "Layer depth, Ridge, Skyline, FogBand"),
    "refchar":      (r"(จาก|ตาม|เหมือน|แบบ) ?(รูป|ภาพ|เรฟ)|reference (image|picture|photo)|from (a|this|my) (picture|photo|image|reference)|ref (pic|image)|ดีไซน์ตัวละคร|ออกแบบตัวละคร|character design", "SVG + lib/refchar (RefCharacter) + scripts/charref.py", [], [], "prep the reference grid, author a front-view spec, compare with charref.py, iterate; rights rules in references/character-from-reference.md"),
    "3d":           (r"\b3d\b|สามมิติ|three|camera|กล้อง|environment|world|ฉาก 3|product.*(render|3d)|cinematic", "@remotion/three + React Three Fiber + lib/three", [f"@remotion/three@{RV}", "three@0.178.0", "@react-three/fiber@9.3.0", "@types/three@0.178.0"], ["three/three.tsx"], "frame-driven only (no useFrame); --gl=swangle without a GPU"),
    "toon":         (r"toon|cel.?shad|การ์ตูน ?3 ?d|3d cartoon|cartoon story|เล่าเรื่อง|ตลกร้าย|skit|sketch|episode|ตอน(ที่)?|ซอมบี้|zombie", "lib/toon (cel shading, ink outlines, 360° characters, sets) + lib/props (furniture, interiors) + lib/story + scripts/story.py", [f"@remotion/three@{RV}", "three@0.178.0", "@react-three/fiber@9.3.0", "@types/three@0.178.0"], ["three/three.tsx", "three/toon.tsx", "three/props.tsx", "three/fx.tsx"], "references/toon-story.md; subtitles + SFX + music, voice only if asked; --gl=swangle without a GPU"),
    "look":         (r"watercolou?r|สีน้ำ|gouache|สีโปสเตอร์|painterly|ภาพวาด|เหมือนจริง|สมจริง|semi.?real|realistic|art style|สไตล์(ภาพ|จาก|ตาม|แบบ)|style (from|of|like|reference|ref)|เรฟ|moodboard|มู้ดบอร์ด|โทนสี", "SVG filter looks: lib/look (watercolour, gouache, anime finishes, style.json from scripts/styleref.py)", [], [], "references/looks.md; Look / LookFrame, PaintIn, lookFromStyle"),
    "cutout":       (r"cut.?out|ไดคัท|ตัดชิ้น|แยกชิ้น|puppet|หุ่นกระดาษ|parts sheet|generated (image|art)|เจน(ภาพ|รูป)", "lib/cutout (puppets from a parts sheet: scripts/cutout.py check/cut/rig, CutoutPuppet with every FlatPose)", [], [], "references/cutout.md; check the sheet against the reference before cutting"),
    "anime":        (r"anime|อนิเมะ|อะนิเมะ|manga|มังงะ|shou?nen|โชเน็น|shou?jo|โชโจ|chibi|จิบิ|moe|โมเอะ|seinen|cel look|เซล|ญี่ปุ่น|japanese animation", "lib/anime (animeSpec characters on lib/refchar, speed lines, impact frames, skies, petals) + lib/look", [], [], "references/anime.md; six genre presets, finish with an anime look"),
    "hybrid":       (r"hybrid|2\.5d|ไฮบริด|2d in 3d|flat.*3d|3d.*flat", "lib/hybrid (flat cutout puppets inside the lit 3D set, contact shadows, billboard) + lib/cutout + lib/toon or lib/props sets", [f"@remotion/three@{RV}", "three@0.178.0", "@react-three/fiber@9.3.0", "@types/three@0.178.0"], ["three/three.tsx", "three/hybrid.tsx"], "references/hybrid.md; the 2.5D history-short format: flat characters in lit sets, one voice, a true story"),
    "atmosphere":   (r"horror|สยอง|น่ากลัว|fog|หมอก|cinematic|ภาพยนตร์|mood|light|แสง|rain|ฝน|dust|apocalyp|ล่มสลาย|dark", "CSS/SVG + lib/atmosphere", [], [], "GodRays, Fog, Particles, Glow, Vignette, Letterbox"),
}
ALWAYS = ["thai-type"]


def caps_for(text):
    t = text.lower()
    found = [c for c, (rx, *_rest) in CAPS.items() if re.search(rx, t)]
    if "toon" in found and re.search(r"stick ?man|stickman|ก้างปลา|vector|flat[ -]?(2 ?d|cartoon|style|design|illustration|vector|explainer|character|people)|flat[ ,]+([a-z-]+[ ,]+){0,2}(style|look|design|illustration|cartoon)|(การ์ตูน|สไตล์|แบบ|ภาพ|ตัวละคร) ?แบน|2 ?d|2 ?มิติ", t) and not re.search(r"3 ?d|3 ?มิติ|สามมิติ|(?<!car)toon|cel.?shad", t):
        found = [c for c in found if c != "toon"]
    if "cutout" in found and ("toon" in found or "3d" in found) and "hybrid" not in found:
        found.append("hybrid")
    if "toon" in found:
        if "3d" not in found:
            found.append("3d")
        if not re.search(r"stick ?man|stickman|ก้างปลา|vector|flat[ -]?(2 ?d|cartoon|style|design|illustration|vector|explainer|character|people)|flat[ ,]+([a-z-]+[ ,]+){0,2}(style|look|design|illustration|cartoon)|(การ์ตูน|สไตล์|แบบ|ภาพ|ตัวละคร) ?แบน|2 ?d|2 ?มิติ", t):
            found = [c for c in found if c != "character-2d"]
    return list(dict.fromkeys(ALWAYS + found))


def plan(caps):
    pk, kits = [], []
    for c in caps:
        _, tech, p, k, _ = CAPS[c]
        pk += p; kits += k
    return list(dict.fromkeys(pk)), list(dict.fromkeys(kits))


def notebook(brief=""):
    """What this user taught the skill on this machine (scripts/learn.py); printed before every plan."""
    r = subprocess.run([sys.executable, os.path.join(SKILL, "scripts", "learn.py"), "show", "--brief", brief or ""], capture_output=True, text=True)
    if r.returncode == 0 and r.stdout.strip() and not r.stdout.startswith("notebook empty"):
        print(r.stdout.rstrip() + "\n(follow the rules and dislikes above; learn.py get <technique> <project> for saved code)\n")


def cmd_route(a):
    caps = a.caps.split(",") if a.caps else caps_for(a.brief)
    pk, kits = plan(caps)
    out = {"caps": caps, "tech": {c: CAPS[c][1] for c in caps}, "npm": pk, "kits": kits,
           "gl": "swangle (or angle with a GPU)" if "3d" in caps else "default", "notes": {c: CAPS[c][4] for c in caps}}
    if a.json:
        print(json.dumps(out, ensure_ascii=False, indent=1)); return
    notebook(a.brief)
    print("capability     technology")
    for c in caps:
        print(f"{c:14} {CAPS[c][1]}  ({CAPS[c][4]})")
    print("npm to install:", " ".join(pk) or "nothing (starter only)")
    if "3d" in caps:
        print("render flag: --gl=swangle on machines without a GPU (forge.py render picks it automatically)")


def installed(pkg):
    name = pkg.rsplit("@", 1)[0] if pkg.count("@") > (1 if pkg.startswith("@") else 0) else pkg
    return os.path.isdir(os.path.join(TEMPLATE, "node_modules", name))


def register(P, imp, comp):
    root = os.path.join(P, "src", "Root.tsx")
    r = open(root, encoding="utf-8").read()
    if imp in r: return
    r = r.replace("import { Composition } from 'remotion';", "import { Composition } from 'remotion';\n" + imp, 1)
    r = r.replace("  </>", "    " + comp + "\n  </>", 1)
    open(root, "w", encoding="utf-8").write(r)


def cmd_init(a):
    ex = [e for e in (a.example or "").split(",") if e]
    for e in ex:
        if e not in EXAMPLES: sys.exit(f"unknown example '{e}': {', '.join(EXAMPLES)}")
    caps = list(dict.fromkeys((a.caps.split(",") if a.caps else ALWAYS) + [c for e in ex for c in EXAMPLES[e][0]]))
    for c in caps:
        if c not in CAPS: sys.exit(f"unknown cap '{c}': {', '.join(CAPS)}")
    if not os.path.isdir(os.path.join(TEMPLATE, "node_modules", "remotion")):
        sys.exit(f"Remotion is not installed in {TEMPLATE}: run  bash {os.path.join(SKILL, 'scripts', 'setup.sh')}  first")
    pk, kits = plan(caps)
    P = os.path.abspath(a.project)
    for d in ("public/fonts", "public/audio/sfx", "out"):
        os.makedirs(os.path.join(P, d), exist_ok=True)
    for f in ("package.json", "tsconfig.json", "remotion.config.ts"):  # a second init adds kits; it never replaces the project's own files
        if not os.path.exists(os.path.join(P, f)): shutil.copy(os.path.join(SKILL, "template", f), P)
    nm = os.path.join(P, "node_modules")
    if not os.path.lexists(nm):
        os.symlink(os.path.join(TEMPLATE, "node_modules"), nm)
    if not os.path.exists(os.path.join(P, "src")):
        shutil.copytree(os.path.join(SKILL, "starter", "src"), os.path.join(P, "src"))
    for k in kits:
        dst = os.path.join(P, "src", "lib", os.path.basename(k))
        if not os.path.exists(dst): shutil.copy(os.path.join(SKILL, "starter", "kits", k), dst)
    if "three/toon.tsx" in kits:  # saved characters (story.py cast save) come with the toon kit; the project's own win
        cast, lib = os.path.join(P, "src", "lib", "cast.json"), os.path.join(SKILL, "characters", "cast.json")
        have = json.load(open(cast, encoding="utf-8")) if os.path.isfile(cast) else {}
        saved = json.load(open(lib, encoding="utf-8")) if os.path.isfile(lib) else {}
        open(cast, "w", encoding="utf-8").write(json.dumps({**saved, **have}, ensure_ascii=False, indent=2) + "\n")
    fonts = os.path.join(HOME, "fonts", "prompt")
    for f in (os.listdir(fonts) if os.path.isdir(fonts) else []):
        if f.endswith(".ttf"):
            shutil.copy(os.path.join(fonts, f), os.path.join(P, "public", "fonts"))
    if not os.path.exists(os.path.join(P, "public", "audio", "sfx", "pop.wav")):  # every sound is synthesized here: nothing to license
        r = run(["bash", os.path.join(SKILL, "scripts", "synth-sfx.sh"), os.path.join(P, "public", "audio", "sfx")])
        if r.returncode: print("WARN: SFX not written:", r.stderr.strip()[-300:])
    for e in ex:
        _, imp, comp, fams, synth, music = EXAMPLES[e]
        track = os.path.join(P, "public", "audio", music) if music else None
        if track and not os.path.exists(track):  # a synthesized stand-in so the example builds and renders at once
            tmp = __import__("tempfile").mkdtemp(prefix="toon-forge-bed-"); bed = os.path.join(tmp, "bed.wav")
            run(["bash", os.path.join(SKILL, "scripts", "synth-sfx.sh"), tmp, "96", "8"])
            r = run(["ffmpeg", "-loglevel", "error", "-y", "-stream_loop", "5", "-i", bed, track])
            shutil.rmtree(tmp, ignore_errors=True)
            print(f"WARN no music written for {e}" if r.returncode else f"music: public/audio/{music} is a synthesized stand-in; replace it with find-music.py --get <id> --out public/audio/{music}")
        if not os.path.exists(os.path.join(P, "src", e)):
            shutil.copytree(os.path.join(SKILL, "examples", e), os.path.join(P, "src", e))
        register(P, imp, comp)
        if fams: run(["bash", os.path.join(SKILL, "scripts", "thai-fonts.sh"), os.path.join(P, "public", "fonts"), *fams])
        if synth: run(["bash", os.path.join(SKILL, "scripts", "synth-sfx.sh"), os.path.join(P, "public", "audio", synth[0]), *synth[1:]])
    need = [p for p in pk if not installed(p)]
    if need:
        print("installing (only for these caps):", " ".join(need))
        keep = [x for c in CAPS for x in CAPS[c][2] if installed(x)]  # npm prunes unsaved packages it is not told about
        r = subprocess.run(["npm", "i", "--no-save", "--no-audit", "--no-fund", "--loglevel=error", *dict.fromkeys(keep + need)], cwd=TEMPLATE)
        if r.returncode: sys.exit("npm install failed")
    print(f"OK {P}  caps={','.join(caps)}  kits={','.join(kits) or '-'}  examples={','.join(ex) or '-'}")
    notebook(",".join(caps))


BEATS = ["hook", "setup", "want", "obstacle", "try", "turn", "climax", "payoff", "tag"]


def story_check(d):
    """Story shape of a storyboard.json or script.json (references/story.md). Prints notes, never stops the build."""
    sc = d.get("scenes", [])
    st = d.get("story") or {}
    for k, why in (("logline", "one sentence: who wants what, what is in the way, how it ends"),
                   ("want", "what the lead wants in this film"), ("obstacle", "what stops them"),
                   ("change", "what is different in the last shot from the first")):
        if not st.get(k): print(f"NOTE story.{k} is empty: {why}")
    beats = [s.get("beat") for s in sc]
    if not any(beats):
        if len(sc) >= 3: print('NOTE no scene has a "beat" (' + ", ".join(BEATS) + "): name each scene's job in the story")
        return
    print("beats:", " → ".join(f"{s['id']}:{b or '?'}" for s, b in zip(sc, beats)))
    for s, b in zip(sc, beats):
        if b and b not in BEATS: print(f"WARN scene {s['id']}: unknown beat '{b}'")
        if not b: print(f"WARN scene {s['id']}: no beat: if it has no job in the story, cut it")
    if beats[0] != "hook": print("WARN the first scene is not the hook: open on the strangest or funniest image, explain later")
    if not ({"turn", "climax"} & set(beats)): print("WARN no turn or climax: something must go differently from what the lead (and the viewer) expected")
    if "payoff" not in beats: print("WARN no payoff: the question the hook raised is never answered")
    elif beats.index("payoff") < len(beats) - 2: print("WARN the payoff is more than one scene from the end: what follows it will feel like a second film")
    cast = d.get("cast") or {}
    if cast and any("lines" in s for s in sc):
        said = {l.get("who") for s in sc for l in s.get("lines", [])}
        for who in cast:
            if who not in said and not any(who in (s.get("who") or []) for s in sc): print(f"NOTE cast '{who}' never speaks or appears in a scene's \"who\": cut the character or give them a moment")


def cmd_board(a):
    """One still per scene (at its "key" 0..1, default 0.6) tiled into out/<Comp>.board.jpg: the storyboard as pictures."""
    sb = load_sb(a.storyboard)
    P = os.path.abspath(a.project)
    caps = {c for s in sb["scenes"] for c in s.get("caps", [])}
    gl = a.gl or os.environ.get("TOON_FORGE_GL") or ("swangle" if caps & {"3d", "toon"} else None)
    bdir = os.path.join(P, "out", "board", sb["comp"]); os.makedirs(bdir, exist_ok=True)
    font = next((os.path.join(P, "public", "fonts", f) for f in sorted(os.listdir(os.path.join(P, "public", "fonts"))) if f.endswith(".ttf")), None)
    t, cells = 0, []
    for i, s in enumerate(sb["scenes"]):
        fr = t + min(s["dur"] - 1, int(s["dur"] * s.get("key", 0.6)))
        png = os.path.join(bdir, f"{i:02d}-{s['id']}.png")
        cmd = ["npx", "remotion", "still", "src/index.ts", sb["comp"], png, f"--frame={fr}", "--scale=0.25", "--timeout=120000", "--log=error"]
        if sb.get("props"): cmd.append("--props=" + json.dumps(sb["props"], ensure_ascii=False))
        if gl: cmd.append(f"--gl={gl}")
        print(f"STILL {s['id']} frame {fr}", flush=True)
        r = run(cmd, cwd=P)
        if r.returncode: sys.exit(f"FAIL {s['id']}:\n{r.stderr[-2000:]}")
        label = f"{i + 1} {s['id']}" + (f" [{s['beat']}]" if s.get("beat") else "") + f"  {t / sb['fps']:.1f}s +{s['dur'] / sb['fps']:.1f}s"
        cell = png[:-4] + ".cell.png"
        vf = "pad=iw:ih+36:0:36:color=white" + (f",drawtext=fontfile='{font}':text='{label}':x=8:y=8:fontsize={min(20, int(sb['width'] * 0.25 * 1.6 / len(label)))}:fontcolor=black" if font else "")
        r = run(["ffmpeg", "-loglevel", "error", "-y", "-i", png, "-vf", vf, cell])
        if r.returncode: sys.exit(r.stderr)
        cells.append(cell); t += s["dur"]
    cols = min(len(cells), 5 if sb["height"] > sb["width"] else 3)
    rows = math.ceil(len(cells) / cols)
    out = os.path.join(P, "out", f"{sb['comp']}.board.jpg")
    ins = [x for c in cells for x in ("-i", c)]
    lay = "|".join(f"{'+'.join(['w0'] * (k % cols)) or '0'}_{'+'.join(['h0'] * (k // cols)) or '0'}" for k in range(len(cells)))
    fc = f"xstack=inputs={len(cells)}:layout={lay}:fill=white" if len(cells) > 1 else "null"
    r = run(["ffmpeg", "-loglevel", "error", "-y", *ins, "-filter_complex", fc, "-frames:v", "1", "-q:v", "3", out])
    if r.returncode: sys.exit(r.stderr)
    print(f"board → {out}  ({len(cells)} scenes, {cols}x{rows}). Look at it: does each frame read alone, do neighbours differ in size and angle, is the lead always findable?")


def load_sb(path):
    sb = json.load(open(path, encoding="utf-8"))
    errs = []
    for k in ("comp", "fps", "width", "height", "scenes"):
        if k not in sb: errs.append(f"missing '{k}'")
    ids = set()
    mu = sb.get("music")
    if mu and any("bars" in s for s in sb.get("scenes", [])):
        # musical time → frames, same rounding as lib/meter.ts (Math.round, first scene from 0)
        bar = 60 / mu["bpm"] * sb.get("fps", 30) * mu.get("beats", 4)
        at = lambda b: math.floor(mu.get("offset", 0) + b * bar + 0.5)
        b = 0
        for s in sb["scenes"]:
            if "bars" in s:
                a0 = 0 if b == 0 else at(b)
                s["dur"] = at(b + s["bars"]) - a0
                b += s["bars"]
            else:
                b += s.get("dur", 0) / bar
    for i, s in enumerate(sb.get("scenes", [])):
        if not s.get("id") or s["id"] in ids: errs.append(f"scene {i}: missing or duplicate id")
        ids.add(s.get("id"))
        if not isinstance(s.get("dur"), int) or s["dur"] < 12: errs.append(f"scene {s.get('id')}: dur must be an int ≥ 12 frames")
        for c in s.get("caps", []):
            if c not in CAPS: errs.append(f"scene {s.get('id')}: unknown cap '{c}'")
    if errs: sys.exit("storyboard errors:\n  " + "\n  ".join(errs))
    return sb


def blender_status():
    import shutil, glob
    b = shutil.which("blender")
    if not b:
        for cand in [os.path.expanduser("~/tools/blender/blender"), "/opt/blender/blender"] + sorted(glob.glob(os.path.expanduser("~/blender*/blender"))):
            if os.path.exists(cand):
                b = cand; break
    if not b:
        return "blender: not installed — sets are built in Three.js (the default; the Blender path in references/hybrid.md activates when it is)"
    try:
        out = subprocess.run([b, "--version"], capture_output=True, text=True, timeout=15)
        ver = (out.stdout.splitlines() or ["?"])[0].strip()
    except Exception:
        ver = "present but --version failed"
    return f"blender: {ver} ({b}) — the blender/ toolkit path in references/hybrid.md is available; characters stay flat either way"


def cmd_check(a):
    raw = json.load(open(a.storyboard, encoding="utf-8"))
    if "scenes" in raw and raw["scenes"] and "dur" not in raw["scenes"][0] and "bars" not in raw["scenes"][0]:
        print(f"# {raw.get('title', '')} (script: lengths come from story.py build)\n"); story_check(raw); print(blender_status()); return
    sb = load_sb(a.storyboard)
    fps, t = sb["fps"], 0
    print(f"# {sb.get('title', sb['comp'])}  ({sb['width']}x{sb['height']} @ {fps} fps)\n")
    print("| # | scene | beat | at | length | caps | shot | motion | text | out |\n|---|---|---|---|---|---|---|---|---|---|")
    for i, s in enumerate(sb["scenes"]):
        print(f"| {i + 1} | {s['id']} | {s.get('beat', '')} | {t / fps:.1f}s | {s['dur'] / fps:.1f}s | {', '.join(s.get('caps', []))} | {s.get('shot', '')} | {s.get('motion', '')} | {s.get('text', '')} | {s.get('out', '')} |")
        t += s["dur"]
    lens = [s["dur"] for s in sb["scenes"]]
    print(f"\ntotal {t / fps:.1f}s, {len(lens)} scenes")
    story_check(sb)
    if len(set(lens)) == 1 and len(lens) > 2: print("WARN: every scene has the same length (looks generated); vary them")
    if any(not s.get("motion") for s in sb["scenes"]): print("WARN: a scene has no 'motion': every scene needs real movement")
    mu = sb.get("music")
    if mu:
        bar = 60 / mu["bpm"] * fps * mu.get("beats", 4); beat = bar / mu.get("beats", 4); off = mu.get("offset", 0)
        t, lens_b, off_beat = 0, [], []
        for s in sb["scenes"]:
            if t and abs((t - off) / beat - round((t - off) / beat)) * beat > 1.01: off_beat.append(f"{s['id']} ({t}f)")
            lens_b.append(round(s["dur"] / bar * 4) / 4); t += s["dur"]
        print(f"music {mu['bpm']} bpm {mu.get('beats', 4)}/4: bar = {bar:.2f} frames; scene lengths in bars:", ", ".join(f"{x:g}" for x in lens_b), f"(total {t / bar:.2f} bars)")
        if off_beat: print("WARN: these cuts are not on a beat (±1 frame):", ", ".join(off_beat), "— use \"bars\" or snap the durations")
        if len(set(lens_b)) == 1 and len(lens_b) > 2: print("WARN: every scene is the same number of bars; mix ½, 1, 1½ and 2")
    mo = sb.get("motif")
    sc = sb["scenes"]
    if mo:
        has = [bool(s.get("motif")) for s in sc]
        print(f"motif: {mo.get('name', mo) if isinstance(mo, dict) else mo} in {sum(has)}/{len(sc)} scenes")
        if not has[0]: print("WARN: the motif is not in the first scene: introduce it early")
        if not has[-1]: print("WARN: the motif is not in the last scene: end on it (changed, answered, or come home)")
        gap = max((sum(1 for _ in g) for k, g in __import__("itertools").groupby(has) if not k), default=0)
        if gap > 2: print(f"WARN: {gap} scenes in a row without the motif: bring back an echo of it (a shadow, a sound, a poster)")
    elif len(sc) >= 5:
        print("NOTE: no \"motif\": one object or sound carried through every scene ties the film together (references/storyboard.md)")
    pk, _ = plan(sorted({c for s in sb["scenes"] for c in s.get("caps", [])}))
    print("toolset:", ", ".join(sorted({CAPS[c][1] for s in sb["scenes"] for c in s.get("caps", [])})))
    print("npm:", " ".join(pk) or "nothing extra")
    print(blender_status())


def sha(paths, extra):
    h = hashlib.sha256(json.dumps(extra, sort_keys=True, ensure_ascii=False).encode())
    for p in sorted(paths):
        if os.path.isfile(p):
            h.update(p.encode()); h.update(open(p, "rb").read())
    return h.hexdigest()[:12]


def run(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, **kw)


def vsize(path):
    """Display size of the first video stream (ffmpeg auto-rotates frames, so swap for 90/270° phone video)."""
    st = json.loads(run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_streams", "-of", "json", path]).stdout)["streams"][0]
    rot = st.get("tags", {}).get("rotate") or next((d["rotation"] for d in st.get("side_data_list", []) if "rotation" in d), 0)
    w, h = int(st["width"]), int(st["height"])
    return (h, w) if abs(int(float(rot))) % 180 == 90 else (w, h)


def nframes(path):
    """Exact number of video frames (counts packets, does not trust the container's duration)."""
    r = run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", path])
    try: return int(r.stdout.strip().split(",")[0])
    except ValueError: return -1


def motion_score(path):
    """Mean absolute frame difference (0-255) at 6 fps; ~0 means a static slide."""
    r = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", path, "-vf", "fps=6,scale=96:-2,format=gray", "-f", "rawvideo", "-"], capture_output=True)
    raw = r.stdout
    w = 96; h = None
    vw, vh = vsize(path)
    h = round(96 * vh / vw / 2) * 2
    n = w * (h or 96)
    fr = [raw[i:i + n] for i in range(0, len(raw) - n + 1, n)]
    if len(fr) < 2: return 0.0, 0.0
    diffs = [sum(abs(a - b) for a, b in zip(fr[i], fr[i + 1])) / n for i in range(len(fr) - 1)]
    still = max((sum(1 for _ in g) for k, g in __import__("itertools").groupby(d < 0.15 for d in diffs) if k), default=0) / 6
    return round(sum(diffs) / len(diffs), 2), round(still, 2)


def fmt_size(sb, f):
    """'1:1' / '16:9' / '1080x1350' → (w, h); ratios keep the storyboard's short side."""
    if "x" in f:
        w, h = (int(v) for v in f.split("x")); return w, h
    rw, rh = (float(v) for v in f.split(":")); short = min(sb["width"], sb["height"])
    w, h = (short, short * rh / rw) if rw <= rh else (short * rw / rh, short)
    return int(round(w / 2) * 2), int(round(h / 2) * 2)


def cmd_render(a):
    sb = load_sb(a.storyboard)
    formats = [f.strip() for f in (a.formats or "").split(",") if f.strip()] or [None]
    outs = []
    for f in formats:
        w, h = fmt_size(sb, f) if f else (sb["width"], sb["height"])
        tag = "" if (w, h) == (sb["width"], sb["height"]) else f"-{w}x{h}"
        if len(formats) > 1: print(f"\n=== {f}  {w}x{h} ===")
        outs.append(render_one(a, sb, w, h, tag))
    if len(outs) > 1: print("\nformats:", *outs, sep="\n  ")


def render_one(a, sb, W, H, tag):
    P = os.path.abspath(a.project)
    fps = sb["fps"]
    scale = 0.5 if a.draft else 1
    tag += "-draft" if a.draft else ""
    caps = {c for s in sb["scenes"] for c in s.get("caps", [])}
    gl = a.gl or os.environ.get("TOON_FORGE_GL") or ("swangle" if caps & {"3d", "toon"} else None)
    src = os.path.join(P, "src")
    # cache key inputs: the composition folder (where the storyboard lives) + shared lib/transitions, not unrelated comps
    comp_dir = os.path.dirname(os.path.abspath(a.storyboard))
    roots = [comp_dir, os.path.join(src, "lib")] if comp_dir.startswith(src + os.sep) and comp_dir != src else [src]
    lib = [os.path.join(dp, f) for r in roots for dp, _, fs in os.walk(r) for f in fs if f.endswith((".ts", ".tsx", ".json"))]
    lib += [os.path.join(src, f) for f in ("transitions.tsx", "index.ts", "Root.tsx") if os.path.isfile(os.path.join(src, f))]
    pub = os.path.join(P, "public")  # assets (music, sfx, fonts, footage) by size+mtime, so a replaced file invalidates
    assets = {os.path.relpath(os.path.join(dp, f), pub): [os.path.getsize(os.path.join(dp, f)), int(os.path.getmtime(os.path.join(dp, f)))]
              for dp, _, fs in os.walk(pub) for f in fs if os.path.relpath(dp, pub).split(os.sep)[0] != "cover"}  # `cover` writes there
    fmt = {"fps": fps, "width": W, "height": H, "scale": scale}
    sdir = os.path.join(P, "out", "scenes", sb["comp"] + tag); os.makedirs(sdir, exist_ok=True)
    size = [] if (W, H) == (sb["width"], sb["height"]) else [f"--width={W}", f"--height={H}"]
    parts, t, rendered, cached = [], 0, 0, 0
    for i, s in enumerate(sb["scenes"]):
        a0, a1 = t, t + s["dur"] - 1
        nb = sb["scenes"][max(0, i - 1):i + 2]
        own = [os.path.join(P, f) for n in nb for f in n.get("files", [])]  # transitions draw the neighbours too
        shared = [x for x in lib if "/lib/" in x or x.endswith(("transitions.tsx", "index.ts", "Root.tsx"))]
        files = own + (shared if all(n.get("files") for n in nb) else lib)
        key = sha(files, {"comp": sb["comp"], "range": [a0, a1], "scenes": nb, "props": sb.get("props"), "fmt": fmt, "assets": assets})
        out = os.path.join(sdir, f"{i:02d}-{s['id']}-{key}.mp4")
        if os.path.exists(out) and not a.force and nframes(out) == s["dur"]:
            cached += 1; print(f"CACHED {s['id']} frames {a0}-{a1}")
        else:
            for old in os.listdir(sdir):
                if old.startswith(f"{i:02d}-{s['id']}-"): os.remove(os.path.join(sdir, old))
            cmd = ["npx", "remotion", "render", "src/index.ts", sb["comp"], out, f"--frames={a0}-{a1}", "--muted", "--timeout=120000", "--log=error"] + size
            if scale != 1: cmd.append(f"--scale={scale}")
            if sb.get("props"): cmd.append("--props=" + json.dumps(sb["props"], ensure_ascii=False))
            if gl: cmd.append(f"--gl={gl}")
            if a.concurrency: cmd.append(f"--concurrency={a.concurrency}")
            print(f"RENDER {s['id']} frames {a0}-{a1}{' gl=' + gl if gl else ''}", flush=True)
            r = run(cmd, cwd=P)
            if r.returncode:
                sys.exit(f"FAIL {s['id']}:\n{r.stderr[-3000:]}")
            rendered += 1
            n = nframes(out)
            if n != s["dur"]:
                os.remove(out); sys.exit(f"FAIL {s['id']}: rendered {n} frames, storyboard says {s['dur']} (frames {a0}-{a1})")
        m, still = motion_score(out)
        flag = "  WARN static" if m < 0.4 or still > 1.0 else ""
        print(f"   motion {m}  longest still {still}s{flag}")
        parts.append(out); t += s["dur"]
    lst = os.path.join(sdir, "concat.txt")
    open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
    video = os.path.join(P, "out", f"{sb['comp']}{tag}.video.mp4")
    r = run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", video])
    if r.returncode: sys.exit(r.stderr)
    audio = os.path.join(P, "out", f"{sb['comp']}.audio.wav")
    akey = sha(lib, {"comp": sb["comp"], "total": t, "fps": fps, "assets": assets})  # the mix does not depend on frame size
    astamp = audio + ".key"
    stale = a.force or not os.path.exists(audio) or not os.path.exists(astamp) or open(astamp).read() != akey
    if stale:
        r = run(["npx", "remotion", "render", "src/index.ts", sb["comp"], audio, "--codec=wav", "--log=error", "--timeout=120000"] + ([f"--gl={gl}"] if gl else []) + (["--props=" + json.dumps(sb["props"], ensure_ascii=False)] if sb.get("props") else []), cwd=P)
        if r.returncode: sys.exit(f"FAIL audio:\n{r.stderr[-2000:]}")
        open(astamp, "w").write(akey)
    final = os.path.join(P, "out", f"{sb['comp']}{tag}.mp4")
    r = run(["ffmpeg", "-loglevel", "error", "-y", "-i", video, "-i", audio, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", final])
    if r.returncode: sys.exit(r.stderr)
    print(f"\n{rendered} scenes rendered, {cached} from cache → {final}" + ("  (DRAFT: half resolution, for checking only)" if a.draft else ""))
    a.video = final; cmd_qa(a, sb)
    return final


def cmd_qa(a, sb=None):
    v = a.video
    if sb is None and getattr(a, "storyboard", None): sb = load_sb(a.storyboard)
    d = run(["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_name,width,height,r_frame_rate", "-of", "json", v]).stdout
    info = json.loads(d)
    print("streams:", ", ".join(f"{s.get('codec_name')} {s.get('width', '')}x{s.get('height', '')}".strip() for s in info["streams"]), f"duration {float(info['format']['duration']):.2f}s")
    if sb:
        want = sum(s["dur"] for s in sb["scenes"]); got = nframes(v)
        print(f"frames {got}/{want}" + (" OK" if got == want else f"  WARN {got - want:+d} frames vs storyboard: a scene was dropped, doubled or cut short"))
        exp = want / sb["fps"]
        if abs(exp - float(info["format"]["duration"])) > 0.2: print(f"WARN duration differs from storyboard ({exp:.2f}s)")
    lo = run(["ffmpeg", "-nostats", "-i", v, "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr
    I = re.findall(r"I:\s+(-?[\d.]+) LUFS", lo); TP = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", lo)
    if I: print(f"loudness {I[-1]} LUFS (target -16..-12), true peak {TP[-1] if TP else '?'} dBFS (keep below -1)")
    bl = run(["ffmpeg", "-i", v, "-vf", "blackdetect=d=0.4:pix_th=0.06", "-an", "-f", "null", "-"]).stderr
    blacks = re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", bl)
    if blacks: print("black stretches (intentional?):", ", ".join(f"{float(s):.1f}-{float(e):.1f}s" for s, e in blacks))
    sheet = os.path.splitext(v)[0] + ".sheet.jpg"
    run(["ffmpeg", "-loglevel", "error", "-y", "-i", v, "-vf", "fps=1,scale=240:-2,tile=8x3", "-frames:v", "1", sheet])
    print("contact sheet:", sheet, "(look at it: text inside the frame, nothing clipped, every scene moving)")
    W, H = vsize(v)
    z = safe_zone(W, H)
    boxes = ",".join(f"drawbox=x={x}:y={y}:w={w}:h={h}:color=red@0.45:t=fill" for x, y, w, h in z["ui"])
    safe = os.path.splitext(v)[0] + ".safe.jpg"
    run(["ffmpeg", "-loglevel", "error", "-y", "-i", v, "-vf", f"fps=1,{boxes},scale=240:-2,tile=8x3", "-frames:v", "1", safe])
    print(f"safe-zone sheet: {safe} ({z['name']}: red = covered by app UI; no title, caption, logo or CTA may sit in red)")
    if sb and sb.get("scenes"):
        bad = [s["id"] for s in sb["scenes"] if s.get("text") and s.get("textY") is not None and not (z["top"] <= s["textY"] <= 1 - z["bottom"])]
        if bad: print("WARN text outside the safe zone in:", ", ".join(bad))


SAFE = {"vertical": (0.12, 0.25, 0.06, 0.13), "feed": (0.06, 0.1, 0.06, 0.06), "landscape": (0.08, 0.12, 0.06, 0.06)}  # = lib/layout.ts


def safe_zone(W, H):
    name = "vertical" if H / W > 1.5 else "landscape" if W / H > 1.3 else "feed"
    t, b, l, r = SAFE[name]
    ui = [(0, 0, W, int(H * t)), (0, int(H * (1 - b)), W, int(H * b)), (0, 0, int(W * l), H), (int(W * (1 - r)), 0, int(W * r), H)]
    return {"name": f"{name} {W}x{H}", "ui": ui, "top": t, "bottom": b}


def frames_gray(path, fps, w=96):
    vw, vh = vsize(path)
    h = round(w * vh / vw / 2) * 2
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", path, "-vf", f"fps={fps},scale={w}:{h},format=gray", "-f", "rawvideo", "-"], capture_output=True).stdout
    n = w * h
    return [raw[i:i + n] for i in range(0, len(raw) - n + 1, n)], w, h


def cmd_cover(a):
    """Best still for a thumbnail: sharp (edge energy), contrasty, not mid-transition (low change vs neighbours)."""
    v = os.path.abspath(a.video)
    dur = float(json.loads(run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "json", v]).stdout)["format"]["duration"])
    base = os.path.splitext(v)[0]
    frame = base + ".cover-frame.jpg"
    tmp = base + ".cover-frame.tmp.jpg"  # keep the previous cover frame until a new one exists
    if os.path.exists(tmp): os.remove(tmp)
    if a.at is not None:
        best = min(max(a.at, 0), max(0, dur - 0.1))  # ffmpeg returns nothing when -ss lands inside the last frame
        r = run(["ffmpeg", "-loglevel", "error", "-y", "-ss", f"{best:.3f}", "-i", v, "-frames:v", "1", "-q:v", "2", tmp])
    else:
        fr, w, h = frames_gray(v, 4)
        scores = []
        for i, f in enumerate(fr):
            mean = sum(f) / len(f); con = (sum((p - mean) ** 2 for p in f[::3]) / len(f[::3])) ** 0.5
            edge = sum(abs(f[j] - f[j + 1]) for j in range(0, len(f) - 1, 2)) / (len(f) / 2)
            ch = max((sum(abs(x - y) for x, y in zip(f[::4], fr[k][::4])) / len(f[::4]) for k in (i - 1, i + 1) if 0 <= k < len(fr)), default=0)
            t = i / 4
            edge_ok = 0.6 <= t <= dur - 0.3
            scores.append((edge * con / (1 + ch * 0.8) * (1 if edge_ok else 0.2), t, i))
        _, best, idx = max(scores)
        # same fps filter as the scoring pass, so the exported frame is exactly the one that won
        r = run(["ffmpeg", "-loglevel", "error", "-y", "-i", v, "-vf", f"fps=4,select=eq(n\\,{idx})", "-frames:v", "1", "-q:v", "2", tmp])
    if r.returncode or not os.path.exists(tmp): sys.exit(f"FAIL no frame at {best:.2f}s\n{r.stderr}")
    os.replace(tmp, frame)
    print(f"cover frame at {best:.2f}s → {frame}")
    if not a.title: return
    P = os.path.abspath(a.project or os.path.dirname(os.path.dirname(v)))
    pr = vsize(v)
    os.makedirs(os.path.join(P, "public", "cover"), exist_ok=True)
    shutil.copy(frame, os.path.join(P, "public", "cover", "frame.jpg"))
    props = {"image": "cover/frame.jpg", "title": a.title.replace("\\n", "\n"), "sub": a.sub, "font": a.font, "place": a.place, "card": a.card, "width": int(pr[0]), "height": int(pr[1])}
    out = base + ".cover.jpg"
    r = run(["npx", "remotion", "still", "src/index.ts", "Cover", out, "--props=" + json.dumps({k: x for k, x in props.items() if x is not None}, ensure_ascii=False), "--log=error"], cwd=P)
    if r.returncode:
        sys.exit(f"FAIL cover still (is Cover registered in src/Root.tsx? copy starter/src/Cover.tsx and its <Composition id=\"Cover\">):\n{r.stderr[-1500:]}")
    print("cover →", out)


ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
sp = ap.add_subparsers(dest="cmd", required=True)
r = sp.add_parser("route"); r.add_argument("brief", nargs="?", default=""); r.add_argument("--caps"); r.add_argument("--json", action="store_true"); r.set_defaults(fn=cmd_route)
i = sp.add_parser("init"); i.add_argument("project"); i.add_argument("--caps"); i.add_argument("--example", help="comma list: " + ", ".join(EXAMPLES)); i.set_defaults(fn=cmd_init)
c = sp.add_parser("check"); c.add_argument("storyboard"); c.set_defaults(fn=cmd_check)
b_ = sp.add_parser("board"); b_.add_argument("project"); b_.add_argument("storyboard"); b_.add_argument("--gl"); b_.set_defaults(fn=cmd_board)
re_ = sp.add_parser("render"); re_.add_argument("project"); re_.add_argument("storyboard"); re_.add_argument("--force", action="store_true"); re_.add_argument("--gl"); re_.add_argument("--concurrency", type=int); re_.add_argument("--draft", action="store_true", help="half resolution, own cache: fast check before the full render"); re_.add_argument("--formats", help="e.g. 9:16,1:1,16:9 or 1080x1350; the composition must lay out from useVideoConfig()"); re_.set_defaults(fn=cmd_render)
q = sp.add_parser("qa"); q.add_argument("video"); q.add_argument("--storyboard"); q.set_defaults(fn=lambda a: cmd_qa(a))
cv = sp.add_parser("cover"); cv.add_argument("video"); cv.add_argument("--at", type=float); cv.add_argument("--project"); cv.add_argument("--title", help="Thai title; \\n for a new line"); cv.add_argument("--sub"); cv.add_argument("--font", default="Prompt"); cv.add_argument("--place", choices=["top", "center", "bottom"], default="top"); cv.add_argument("--card", help="title card colour, e.g. 'rgba(255,255,255,0.8)'"); cv.set_defaults(fn=cmd_cover)
a = ap.parse_args(); a.fn(a)

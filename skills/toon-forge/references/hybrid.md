# Hybrid 2.5D — flat characters in lit 3D sets

The format behind the history-short channels (flat round-head cartoons inside film-lit 3D rooms, one narrator,
one true story, ~60 s vertical). This file is the house-rules contract: every hybrid episode starts from these
rules. They exist to protect the five things that keep the format from reading as AI slop: deliberately simple
characters, deliberately rich sets, every shot has a reason, one human voice, a checkable true story.

## The format contract

- 1080x1920, 30 fps, 55-70 s. Render at exactly this size, never crop or upscale.
- Flat 2D characters inside lit 3D sets. Characters NEVER get realistic shading — in hybrid.tsx this is enforced
  by meshBasicMaterial; do not "improve" it with lights.
- Line style: the characters carry a thick, even hand-drawn outline in a dark warm brown (not pure black), flat cel
  fills, one simple shadow tone per shape at most. The contrast between this naive line and the film-lit set IS the
  format — never thin the line to "blend in", never add outlines to the set.
- A contact shadow under every character, always. It is the detail that grounds them. Never 0 in a lit set.
- A new shot on every new idea in the script, roughly every 2 s. Never cut on a timer.
- Camera: slow push-in or dolly with a reason. No random drift, no constant orbit.
- Captions: 1-2 words per card, bold white with dark outline, centre-low, changing exactly on word starts
  (scripts/captions.py). Not full sentences — sentences are subtitles, this format uses word cards.
- True stories only when the episode claims facts: every claim gets a line in sources.md. Check sources yourself —
  this is the one step never handed off. The hook is line 1; the twist lands near second 40; the last line pays off.

## Choosing the story: pick what people are already curious about

The strongest history shorts answer a why/how question a viewer cannot answer on the spot: "why could 22 orphans
save millions of lives?" — not a retelling of a famous event everyone knows. Before writing anything, state the
episode's question in one line. Tests, in order:
1. Can the question be asked in under 12 words? If not, the story is too complicated for 60 s.
2. Is the answer non-obvious even to someone who knows the topic? If yes — curiosity is built in.
3. Is there one person (or very few) at the centre? This format is one human story, not a survey.
4. Does the answer contain a twist near second 40? A flat chronological retelling loses the middle.
If a candidate fails two tests, pick a different story — no amount of craft rescues a story nobody wondered about.

## Banned (the slop tells)

- Centred title on a gradient. Corner labels, timecodes, frame borders.
- Everything fading in. A whoosh on every cut (never repeat a whoosh more than twice).
- Any number or claim on screen that is not in sources.md.
- Idle bounce: a character that waves and bobs without thinking. See acting lines below.
- Random camera drift, constant orbit, motion for motion's sake.

## Acting lines — write one per shot BEFORE animating

```
SHOT 07 (2.1 s)  "the whole court laughed"
  thought:      he knows he is right
  anticipation: eyes narrow first, 4 frames before anything moves
  action:       head turns to camera on the word "laughed"
  hold:         10 frames on the look so it reads
RULES  no idle bounce; every move starts with a look; swap mouths only on stressed words
```

In story.py shots, put this in the shot's `act` field (thought/anticipation/action/hold with frame offsets).
The fastest way to spot generated animation is a character that never thinks: nothing happens in its face before
it moves. Anticipation is 3-5 frames of a small counter-move or a look BEFORE the action.

## Physics honesty

Compute falls and throws in frames, not vibes. A ball dropping 30 cm takes ~0.25 s = 7-8 frames at 30 fps.
Slower reads as floaty even to viewers who cannot say why. Write key beats as frame numbers in the episode plan:
"the hit lands on frame 1260" is an edit an agent cannot misread.

## Building a set: block, light, dress — stop after each pass

1. BLOCK: grey shapes for walls/furniture/floor; place every camera from the shot list. Look at each camera.
2. LIGHT: one motivated key (the windows, a lamp), warm practicals, soft fill. No 3-point studio light.
   With lib/props this is the daylight recipe in toon-story.md.
3. DRESS: wear and variation, small props. Nothing perfectly clean.
The hero prop — the thing the story is about — is built as a proper object and gets its close-up.

## Blender, when it is available

The hybrid pipeline does not require Blender — the Three.js path above renders everything. When Blender IS
installed (`forge.py check` says so), the `blender/` toolkit renders the same hybrid format with real line art:
inverted-hull ink on the set, filmic-soft daylight, and the SAME flat unlit characters with contact shadows.

The pipeline, end to end:

```bash
# 1. rig the character as usual, grow the neck, then extract parts with edge bleed (kills the alpha halo)
python3 scripts/cutout.py neck src/boy/front.rig.json
python3 blender/brender.py --extract src/boy/front.rig.json work/parts

# 2. export the pose timeline — the same cutoutLayout math the Three.js hybrid renders, as matrices per frame
node blender/export_poses.js src/boy/front.rig.json work/poses.json --fps 30 --frames 240 --script anim.json
#    anim.json: [{ "frame": 0, "pose": {shR: 10}, "swap": {...} }, ...] — keys interpolate linearly

# 3. render the 3D pass headless (xvfb-run gives EEVEE a software GL context; GPU machines skip xvfb-run)
xvfb-run -a blender -b -P blender/brender.py -- scene.json
#    scene.json: fps/frames/res/out, camera loc0/look/loc1 (push-in), characters[], set "office"
#    output: one PNG per frame → assemble with ffmpeg or drop into a Remotion comp for word captions + audio
```

Rules that survive the move to Blender: characters stay FLAT (unlit emission materials — never let the set
lighting shade them), the contact shadow is a soft blob not a cast shadow, cameras only push in slowly, and the
ink lives on the SET (thick even dark-warm-brown hulls), never on the characters' fill. Render speed on a GPU-less
box is ~8 s/frame at half-res with samples=8 — draft there, final renders belong on any machine with a GPU.
Never make an episode depend on Blender: without it, everything above falls back to lib/hybrid + Three.js.

## The review loop — before anyone sees the episode

1. Render, then `python3 scripts/review.py contact-sheet project out/episode.mp4` — one frame per second on a sheet.
2. Look at the sheet. List every problem with a timestamp: floating characters, missing contact shadows,
   a shot that runs past 3 s without a new idea, captions unreadable at phone size, light that shades a character.
3. Fix the 3 worst. Re-render. Repeat until the sheet is clean.

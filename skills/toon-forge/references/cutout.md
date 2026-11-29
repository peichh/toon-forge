# Cut-out puppets from generated art

A character drawn by an image generator (the session's image tool, Gemini, ChatGPT) or by hand, cut into parts and moved
by code. The picture stays exactly as drawn; only the joints turn. Use it when the user has a design they want kept
pixel for pixel. Use the vector characters (`flat`, `slim`, `anime`) when the face must talk, blink and turn freely.

Only use art the user owns or may use. A reference of an existing character gives a look to measure, not a design to copy.

## 1. Generate the parts sheet

Ask for an **exploded view**, not a loose collection of parts. Loose parts come back with wrong proportions (arms as
long as the legs); an exploded view keeps the sizes of the original figure and lets `rig auto` name the parts by position.
Pass the user's reference image as the input image and say which view to use.

```
Make an EXPLODED-VIEW cut-out puppet parts sheet of the character in the attached image, using the FRONT view and
exactly the same art style, colours, outline weight and shading. Imagine the figure standing straight with arms hanging
down, then cut apart at the neck, shoulders, elbows, wrists, hips, knees and ankles, and each piece slid outward so
there is a clear empty gap of at least 40 px around every piece. KEEP THE TRUE PROPORTIONS AND SIZES of the original
figure; pieces stay in their anatomical positions. Exactly 14 pieces, no more: 1 head with a short neck stub; 1 torso
with no arms attached, sides fully painted; 2 upper arms (shoulder to elbow, rounded ends, no cuff); 2 forearms (elbow
to wrist, rounded top); 2 hands with a wrist stub; 2 thighs (hip to knee, rounded ends); 2 lower legs (knee to ankle,
rounded top); 2 feet. All limb pieces vertical and straight. NO CUT FACES: every joint end is a plain smooth rounded
dome in the garment's own colour, closed by the normal outline only; no cross-section, sleeve opening, hole, rim or
ellipse at any end. Pure flat white background, no shadows, no pale halo around the pieces, no text, no labels, no
numbers, no lines connecting the pieces. No two pieces touch or overlap.
```

Look at every joint end before cutting. A sheet with cut faces (an oval panel on top of an arm, a dark opening under a
sleeve or a trouser leg) shows them as patches on the shoulders, elbows and knees of the puppet. Repair it by giving
the sheet back as the input image: "keep everything exactly as it is; change only the cut ends so that no cut face,
opening or ellipse is visible" plus the NO CUT FACES sentence. Positions stay, so `rig auto` still works.

A full character is five sheets and a background. Give the reference **and the accepted front sheet** as input images
for every later sheet, so sizes and style carry over:

| Sheet | Ask for | Check with |
|---|---|---|
| front parts | the prompt above | `--parts 14` |
| side parts | same wording, "SIDE VIEW (pure profile, facing RIGHT)", 8 pieces: head, torso with no arm, one upper arm, one forearm, one hand, one thigh, one lower leg, one shoe pointing right | `--parts 8` |
| back parts | "seen from directly BEHIND; copy the layout, sizes and positions of the attached front sheet, draw every piece from the back", 14 pieces, no face, no logo | `--parts 14` |
| heads | 8 heads at the same size, two rows: front (neutral, eyes closed, mouth a little open, mouth wide open) and side profile facing right (the same four); "identical head and hair, only the eyes and mouth change" | `--parts 8 --partial` |
| hands | 6 hands, wrist stub at the bottom, fingers up: open palm facing the viewer, fist, pointing; second row the mirror images | `--parts 6 --partial` |
| background | "NO characters; the lower 30% is a wide, empty, flat path seen side-on, left edge to right edge; details stay in the upper 65%; no text" in the reference's style | look at it |

Leave out what hangs on the body (a backpack) or ask for it as its own piece; on a side set it hides the arm.

## 2. Check before cutting

```
python3 scripts/cutout.py check sheet.png --ref reference.png --parts 14
```

It fails the sheet when the background is not plain, a part is cut by the edge, the part count is wrong, or the style
moved away from the reference (palette, saturation, shading, outline share and colour, a main colour missing). On
`NOT USABLE AS IS`, generate again and put the failures into the prompt in plain words; do not cut a failed sheet
without telling the user what failed. A warning about a small missing colour usually means the sheet left out a prop
(a bag) — look, then decide.

A white or very pale piece with no outline cannot be told from a white background and is lost: for such art ask for
a flat green background instead.

The check does not see faces or proportions. Open the sheet beside the reference and compare: face, hair shape, arm and
leg length against the body, logos and details. Count on two or three generations.

## 3. Cut and rig

```
python3 scripts/cutout.py cut sheet.png --out work/boy          # part-NN.png + index.jpg (numbered boxes)
python3 scripts/cutout.py rig work/boy auto --embed --out <project>/src/boy.rig.json
```

`auto` names the 14 parts of an exploded view by where they lie; anything after it adds to or replaces those names. For
any other layout open `index.jpg` and name the parts. L is the side on the left of the picture. A value is:

| Value | Meaning |
|---|---|
| `head=0` | part 0 of this folder |
| `headBlink=../heads:1` | part 1 of another cut folder |
| `footR=~footL` | mirrored copy of a part named in this call (`~3` mirrors part 3) |
| `handRPalm=^../hands:0@0.4` | `^` turns it upside down (a fingers-up hand becomes one that hangs from the wrist), `@0.4` resizes it |
| `armUpperL=armUpperR` | the same drawing again (a side set has one arm and one leg) |

Sizes are not shared between sheets: set `@scale` so a head variant is as wide as the head it replaces and a palm fits
the wrist, then check in `CutoutPoses`. Names the puppet knows: `handLPalm` / `handRPalm` are shown by themselves when
that forearm points up (a raised hand shows its palm); everything else (`headBlink`, `headTalk`, `headShout`,
`handLPoint`) is shown through `swap`.

```
cutout.py rig work/front auto head=../heads:0 headBlink=../heads:1 headTalk=../heads:2 headShout=../heads:3 \
    handRPalm=^../hands:0@0.4 handLPalm=^../hands:3@0.4 --embed --max 330 --out src/boy/front.rig.json
cutout.py rig work/side head=../heads:4@0.9 headBlink=../heads:5@0.9 torso=2 armUpperR=1 forearmR=3 handR=5 thighR=4 shinR=6 footR=7 \
    armUpperL=armUpperR forearmL=forearmR handL=handR thighL=thighR shinL=shinR footL=footR --view side --embed --max 330 --out src/boy/side.rig.json
cutout.py rig work/back auto --embed --max 330 --out src/boy/back.rig.json
```

`--view side` hangs both arms from one shoulder and both legs from one hip; the far arm and leg are drawn darker. In
every view the head is drawn behind the torso, so the collar covers the neck stub (in the side view the neck stands
over the shoulder). If the chin sinks into the collar or the neck shows, move `torso.neck` in the JSON; for a
character whose chin must overlap the chest, list the parts back to front in `order` with `head` after `torso`.
`--embed` puts the pictures inside the JSON (0.7 to 1.5 MB a view at `--max 330`); without it the folder must sit under
`public/`.

**The neck**: generated sheets put the chin right at the collar, so the assembled puppet reads as a head sitting on
shoulders — especially in close-ups and in hybrid scenes. Fix it after rigging with `cutout.py neck boy.rig.json`:
it grows the neck column of every head part downward (`--px`, default 52) and moves the pivot to the neck base, which
is the correct head-tilt centre anyway. The puppet then assembles itself: the head rises, the neck shows, and its base
disappears under the collar. Always run it for hybrid work.

Pivots and sockets are estimates: each limb turns at the centre of its rounded top, the torso's shoulders, neck and
hips sit at fixed fractions of its box. Render `CutoutPoses` from the `cutout-lab` example (rest and T first) and move
the numbers in the rig JSON until no joint opens: `pivot` is where a part turns (in its own pixels), `end` is where the
next part hangs, `torso.shoulderL/R`, `torso.neck`, `torso.hipL/R` are the sockets.

## 4. Animate

```tsx
const rigs: CutRigs = { front, side, back };
<CutoutActor rigs={rigs} x={x} y={ground} height={650} dir={1}
             pose={{ ...flatStride(frame / 26), yaw }}            // yaw 0 front · 1 side · 2 back
             swap={{ head: talking ? 'headTalk' : blink ? 'headBlink' : undefined }} />
```

Same `FlatPose` as `lib/flat`: `flatPose('wave')`, `flatStride` (side view walk), `flatWalk` (front), `flatJump`,
`flatIdle`, `mixFlat` between poses. `CutoutActor` picks the view from `pose.yaw`; `CutoutPuppet` draws one rig.
`dir={-1}` faces left, `props` puts things in the hands, `rig.order` changes what is in front.

- **Walk across the screen** in the side view: move x by `layout.stride * height / layout.restHeight` per
  cycle (`layout = cutoutLayout(rigs.side)`), or the feet slide. The `cutout-lab` scene shows it.
- **Turn** by animating yaw over 10 to 14 frames. The view changes at 0.5 and 1.5; the figure narrows as it passes, so
  the change reads as a turn. It is a swap between drawings, not a rotation: do not hold a yaw between views.
- **Talk** by cycling `headTalk` / `headShout` / the plain head every 3 to 5 frames on the voice; blink for 3 or 4 frames
  every 2 to 4 seconds.
- **Background**: `<Img>` the generated picture behind the SVG and put the feet on its path; add the puppet's `shadow`.

Limits to tell the user: there is no three-quarter view unless one is generated (same recipe, `front` layout); a front
or back rig has no depth, so its legs bend by getting shorter; the face only changes between the drawings supplied;
generated sheets differ a little in size and detail from one view to the next, which shows at the moment of a turn.

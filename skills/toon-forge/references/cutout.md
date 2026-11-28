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
rounded top); 2 feet. All limb pieces vertical and straight. Pure flat white background, no shadows, no text, no
labels, no numbers, no lines connecting the pieces. No two pieces touch or overlap.
```

Add what the film needs, each as its own sheet with the same wording about style: the head again with eyes closed and
with the mouth open (for blinks and talk), and a side-view set for walking across the screen.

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

`auto` names the 14 parts of an exploded view by where they lie. For any other layout open `index.jpg` and name them:
`head=0 torso=1 armUpperL=2 forearmL=3 handL=4 ... footR=~footL` (`~` mirrors a twin the sheet lacks; L is the side on
the left of the picture). Extra drawings go in the same call: `headBlink=14`. `--view side` for a side-view set.
`--embed` puts the pictures inside the JSON (about 1 MB a character); without it the folder must sit under `public/`.

Pivots and sockets are estimates: each limb turns at the centre of its rounded top, the torso's shoulders, neck and
hips sit at fixed fractions of its box. Render `CutoutPoses` from the `cutout-lab` example (rest and T first) and move
the numbers in the rig JSON until no joint opens: `pivot` is where a part turns (in its own pixels), `end` is where the
next part hangs, `torso.shoulderL/R`, `torso.neck`, `torso.hipL/R` are the sockets.

## 4. Animate

```tsx
import rig from './boy.rig.json';
<CutoutPuppet rig={rig as unknown as CutRig} x={540} y={1500} height={900} pose={flatWalk(frame / 22)}
              swap={{ head: blink ? 'headBlink' : undefined }} />
```

Same `FlatPose` as `lib/flat`: `flatPose('wave')`, `flatWalk`, `flatStride` (side rigs), `flatJump`, `flatIdle`,
`mixFlat` between poses. `flip` faces the other way, `props` puts things in the hands, `rig.order` changes what is in
front.

Limits to tell the user: a front rig has no depth, so legs bend by getting shorter and a walk reads as stepping in
place — walking across the screen needs a side set; turning the body means swapping to another set, not a rotation; the
face only changes between the drawings supplied.

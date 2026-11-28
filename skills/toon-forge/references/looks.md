# Looks: watercolour, ink, paint, print and style from a reference

A look is how the picture is made, separate from what it shows. In Toon Forge a look is data (`LookSpec` in
`lib/look`) applied by one filter stack, so the same characters and sets can be finished in any of them, and a look
can be measured from a reference image.

```tsx
<LookFrame look="inkWash">…the whole shot: SVG, HTML or a 3D canvas…</LookFrame>   // paper underneath, paint on top
<svg …><Look look={LOOKS.gouache}>…only this group…</Look></svg>
```

## 1. The looks

| look | reads as | use for |
|---|---|---|
| `inkWash` | thin pen line, watercolour that pools and mottles | realistic-proportion people, model sheets, drama |
| `watercolor` | loose storybook wash, wandering edges | children's stories, gentle films |
| `watercolorReal` | controlled glazes, soft light | semi-realistic portraits and landscapes |
| `gouache` | flat matte paint, dry texture | bold storybook, posters |
| `pencil` | graphite sketch on paper | flashbacks, plans, animatics that are meant to be seen |
| `crayon` | waxy strokes with gaps | a child's drawing, playful explainers |
| `cutout` | paper shapes lifted by a shadow | craft look, stop-motion feel (animate on twos) |
| `manga` | black and white with screentone | manga panels, memories, dramatic stills |
| `comic` | few flat tones, dot screen | action, pop humour |
| `vintage` | faded warm print with grain | period scenes, old photographs |
| `animeCel`, `animeFilm`, `anime90s`, `shoujo`, `shonen`, `pastel` | anime finishes | see `anime.md` |

`examples/style-lab` → `LookSheet` renders one scene under every look. Render it and choose by eye with the user.
One look per film; a second one only for a different layer of reality (a memory, a dream, a screen).

Every number in a `LookSpec` can be changed: `{ ...LOOKS.inkWash, mottle: 0.3, paper: '#EFE6D2' }`. Fields: `wobble`,
`boil`, `bleed`, `edge`, `granulate`, `mottle`, `bloom`, `rough`, `shadow`, `halftone`, `posterize`, `glow`, `grain`,
`saturate`, `contrast`, `lift`, `tint` + `tintAmount`, `paper`. Each is documented on the type.

## 2. Thin ink + watercolour people (realistic proportions)

The cast sheet in `examples/style-lab` → `InkCast` is the pattern. The figure is `SlimCharacter` (every `FlatPose`
works: walk, sit, turn, jump) with these `SlimLook` fields:

| field | does |
|---|---|
| `outline: { color, width }` | a pen line around every part; 1.0–1.3 is thin ink, 2+ is a marker |
| `headScale: 0.8` | about 7½ heads tall, an adult; 0.9 a teenager; 1 the kit's cartoon |
| `coat: { color, length, sleeveless, closed }` | jacket (length 0), long coat (120+), vest (`sleeveless`); `top` shows in the opening |
| `skirt` + `skirtLen` | 62 knee, 120 midi, 172 to the ankle (robe, sarong); `bottom` is then socks or bare legs |
| `sash`, `neckline` (`shirt`, `vneck`, `sailor`, `blazer`, `hood`) | waist band, collar |
| `glasses`, `mustache`, `old`, `lashes`, `hairStyle` | the face and hair |
| `build` | shoulder and hip width |

Rules that make it read as painted, not as a filter:

- **Line**: one dark warm colour (`#3A2C2A`), never pure black; the same width on every character.
- **Colour**: 3–4 pigments per character, slightly greyed; one owner colour each (`character-identity.md` §2).
  Whites are the paper: keep them warm (`#F3EEE4`), never `#FFFFFF`.
- **Light**: one side of every form a step darker (the kit does this); no gradients, no highlights.
- **Wash behind**: a `WashBlock` in the character's secondary colour, and a grey-violet one on the ground instead of
  a drawn shadow.
- **Lettering** goes on top, outside the `LookFrame`, so small Thai marks stay sharp. Use a hand-lettered font (Mali).
- **Props** are drawn with the same line, at the hand position from `slimJoints(pose, look)`.
- **Motion**: `boil: 0` for the paint (a boiling wash reads as noise); move the bodies, the camera and `PaintIn`.

`PaintIn` (paint spreading onto paper), `Splatter` and `WashBlock` are in `lib/look`. `examples/style-lab` →
`WatercolorShot` and `WatercolorPortrait` show a painted-in landscape and a soft-shaded portrait.

## 3. A style from a reference image

Use when the user sends pictures and says "make it look like this". It is for the *look*; for a character from a
picture see `character-from-reference.md`.

**Rights first.** A genre, a medium, a period or a palette is free to use. One living artist's signature style, or
a studio's house style applied to their kind of character, is not: do not reproduce it and do not name it in the
film. With such a reference, take the measurable traits below and change at least two of: shape language, line,
palette. Three or more references mixed give a style that is yours.

1. **Measure.** `python3 $TF/scripts/styleref.py extract ref1.png [ref2.png …] --out work/style` (needs NumPy)
   writes `style.json` and `style.png`: palette with shares and roles, value range, saturation, colour cast, line
   colour and weight, flat vs soft shading, texture, and a first-guess `look`. Add `--kind watercolour|painted|cel|flat`
   when its guess of the medium is wrong.
2. **Look at the reference yourself** and write down what the script cannot measure: proportions (heads tall), shape
   language, how eyes and hands are drawn, where the line breaks, how light is shown (split, rim, none), background
   treatment, lettering. These decide the character kit (`flat`, `slim` + outline, `anime`, `handmade`) and its settings.
3. **Apply.** `const L = lookFromStyle(style)`; use `L.palette` (with `pick(L.palette, colour)` to snap a design to
   it), `L.line` for outlines, and `<LookFrame look={L}>`.
4. **Compare and adjust.** Render a still of your scene and run `styleref.py compare ref.png out/still.png`: it lists
   which measures differ and which `LookSpec` field moves each. Change one number at a time; three rounds is normal.
   Then put the still next to the reference and judge by eye; the numbers are a guide.
5. **Save it** in the project (`src/<slug>/style.json`) and, if the user will reuse it, `learn.py save style-<name> …`.

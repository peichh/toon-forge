# Characters that are unmistakably yours

`character-design.md` covers drawing a good-looking 2D body in code and `toon-characters.md` the 3D one. This file is
the step before: deciding who the character is and what makes them recognisable and original. Output: a character
sheet (section 4) and a passed line-up test (section 5).

## 1. Start from the story, not the look

Answer in one line each:

- **Role**: what they do to the lead's want (chase it, block it, tempt, mirror).
- **Trait + contradiction**: "meticulous but always late", "terrifying but shy". The contradiction is what people remember.
- **Want in this film** and **what they do under pressure** (freeze, joke, tidy, shout).
- **Where they come from**: job, age, place. Specific and local beats generic.

Every design choice below must show one of these answers. A choice that shows none is decoration; remove it.

## 2. The identity stack

Build recognition in this order. Each level must work before the next is added.

1. **Shape language.** One dominant primitive for the whole body: circle (warm, harmless), square (steady, stubborn),
   triangle (fast, sharp, dangerous). Mix on purpose for the contradiction: a square body with a tiny round head.
   No two cast members share a dominant shape.
2. **Proportion.** Push one ratio far from average: head-to-body, leg length, shoulder width, neck. In code:
   `height`, `build` and `scale` (2D `FlatLook` / `SlimLook`); `head`, `build`, `height` (3D `ToonLook`). Keep a short visible neck and
   natural clothing unless the brief says otherwise.
3. **Silhouette hook.** One feature readable in solid black from any side: a hair shape, a hat, a tail of fabric, a
   prop that never leaves (delivery box, umbrella, lanyard). One hook per character, not three.
4. **Colour identity.** One owner hue per character at 60–70% of the body, one neutral, one small accent (≤ 10%)
   that repeats on two places. Owner hues are ≥ 60° apart on the wheel across the cast and differ in value, so the
   cast separates in grayscale. The lead owns the most saturated colour in the film; backgrounds stay below it.
5. **Face code.** The fewest marks that carry expression: eye shape and spacing, brow, mouth. Give each character a
   different eye shape (dot / half-lid / wide ring / glasses) so close-ups differ too.
6. **Signature pose and gesture.** How they stand when nothing happens, and one repeated gesture (pushes glasses,
   checks watch, hugs the bag). This is animation identity: two characters with the same body still read apart.
7. **Movement.** Tempo and weight: bouncy and early, heavy and late, sliding and smooth. Set it in the gait
   (`flatWalk` / `flatStride` phase speed and `bob`, `lib/pose` `gait`, `lib/physics` `settle`) and keep it in every scene.
8. **Sound.** A footstep, a jingle or a short instrument phrase from `synth-sfx.sh` that plays when they enter.

## 3. Originality rules

- Never reproduce an existing character, mascot, logo or a living artist's signature style, even "in the style of".
  Take the general idea (rubber-hose arms, thick outlines), not the specific design.
- **Three-source rule.** A character built from one reference is a copy. Combine at least three unrelated sources (a
  job uniform + an animal's posture + a household object's shape) and it becomes new.
- **Change four things** when a design feels close to a known one: silhouette, proportions, palette and face code.
  Changing only colour is not enough.
- **Real people**: stylise; never a likeness without the person's permission (`character-from-reference.md`).
- **Local truth beats cliché.** Draw the actual things people here wear and carry. Avoid costume shorthand for
  nationality, job, age or gender; give the grandmother a tablet, not only a bun.
- **Cut generic defaults.** Hoodie + sneakers + neutral smile is nobody. Ask "what would only this person have?".
- Write the sources in the sheet's `credits`.

## 4. Character sheet

Keep it next to the film (`src/<slug>/cast.md` or in `script.json` → `cast`) and follow it in every scene.

```json
"mali": {
  "name": "ป้ามะลิ", "role": "blocks the lead, then saves him",
  "trait": "strict but soft on stray cats",
  "shape": "triangle skirt + round bun", "hook": "bun with a pencil through it",
  "palette": { "owner": "#E86A92", "neutral": "#F4EFE6", "accent": "#2E9E8F" },
  "eyes": "glasses, half-lid", "pose": "hipsL", "gesture": "taps the queue ticket twice",
  "move": "small quick steps, stops dead", "sound": "ding",
  "body": "flat", "base": "auntie", "look": { "shirt": "#E86A92", "hairStyle": "bun" },
  "never": ["no smile before the turn", "ticket always in the left hand"],
  "credits": "original; sources: district-office clerk uniform, wading bird posture, bell shape"
}
```

- `body` / `base` / `look` are what the code uses: `flat` → `FLAT_LOOKS` + `FlatCharacter`, `slim` → `SLIM_LOOKS` +
  `SlimCharacter`, `toon` → `ToonLook` presets + `ToonCharacter` (3D), `ref` → `lib/refchar` spec from
  `charref.py`, `stick` → `lib/characters` + `lib/pose`, `ink` → `lib/head` + `lib/ink` (hand-drawn turning head).
- `never` is the list of hook-ups the animator must not break.
- Evolve across episodes by changing one layer of the stack at a time (new outfit, same silhouette hook and face code).

## 5. The line-up test (do this before any scene)

Put the cast in `props.cast` and render one still:

```bash
npx remotion still src/index.ts CastSheet out/cast.png --props='{"cast":{"ton":{"base":"office"},"mali":{"base":"auntie","pose":"hipsL","expr":"smug"}}}'
```

The sheet shows colour, grayscale, silhouette at rest, the five turns of the first character and everyone at
thumbnail size. Look at the PNG and check:

- **Silhouette**: can each character be named from the black row? If two match, change shape or hook, not colour.
- **Grayscale**: do the characters differ in value, and is each face the lightest area of its body?
- **Thumbnail**: at 60 px high, is the lead still the first one you see?
- **Turns**: is the hook visible from the side and the back?
- **Pose**: does the signature pose alone say the trait?
- **Scale**: do heights differ? A cast of equal heights reads as clones.

For 3D characters use `story.py cast` and the turnaround in `toon-characters.md` section 3; for reference-image
characters the `RefSheet` / `RefMatch` comps in `examples/ref-character`. Fix and re-render until every check passes,
then show the sheet to the user when the character is theirs to approve.

## 6. Keep them on model

- One source of truth per character: the look object in one file, imported by every scene. No per-scene colour tweaks.
- Lighting may tint the whole frame (`lib/atmosphere` grade); it never changes the character's own palette.
- When a scene needs a new angle or pose, add it to the kit (`character-design.md` section 12), then reuse it.
- Save a character the user likes: `story.py cast save` (3D) or `learn.py save flat-character-<name> <files>` (2D).

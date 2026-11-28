# Anime in code

`lib/anime` makes original anime-style characters as data and gives the screen language of anime. Finish every
shot with an anime look from `lib/look`. Conventions of a genre are free to use; a specific series' characters,
costumes and a studio's house style are not (`character-identity.md` §3).

## 1. Genre presets

| `style` | proportions and face | default finish | typical story |
|---|---|---|---|
| `shonen` | sharp eyes, thick brows, spiky hair, strong line | `shonen`, `animeCel` | action, sport, rivalry |
| `shoujo` | tall eyes with three highlights, long lashes, thin line | `shoujo`, `pastel` | romance, feelings |
| `moe` | round face, very large low eyes, tiny nose and mouth | `pastel`, `animeCel` | slice of life, comedy |
| `seinen` | narrow eyes, longer face, real proportions | `animeFilm`, `vintage` | drama, thriller |
| `chibi` | head as big as the body | `animeCel` | gags, reactions, mascots |
| `retro` | tall eyes with one big highlight, heavy line, bold hair shine | `anime90s` | nostalgia, adventure |

`STYLES` holds the numbers. A new character should not sit exactly on a preset: pass `over: { ew: 40, jw: 0.7 }`,
`sharp`, `strands`, hair (`short spiky bob long twin ponytail`), colours and `outfit` (`blazer sailor hoodie tee`).

## 2. Characters

```tsx
const hana = animeFigure({ style: 'shoujo', hair: 'long', hairColor: '#8A5A44', eye: '#4A9A7A', outfit: 'sailor', skirt: true });
<AnimeFigure fig={hana} x={540} y={1700} scale={2.5} pose={flatStride(f / 26, { yaw: FLAT_VIEW.side })} expr="happy" blink={b} mouth={m} />
```

- **Whole body**: `AnimeFigure` puts the anime head on the posable body of `lib/slim`. Every `FlatPose` works
  (`flatPose` presets, `flatWalk`, `flatStride`, `flatJump`, sitting, lying); `skirt`, `shorts`, `bottom`, `build`,
  `headScale`, `bodyScale` shape it. `expr` takes the ten `FlatExpr` names; `mouthShape` picks an anime mouth
  (`neutral smile frown cat open shout`).
- **Every side**: the head is three drawings chosen by yaw, like key angles on a model sheet: the turning front
  design (to about 42°), a drawn profile (42–122°) and the back. A turn therefore pops between them; put the change
  on a fast frame (2–3 frames of the turn) the way drawn anime does. `AnimeHead` is the head alone.
- **Bust and close-up**: `<RefCharacter spec={animeSpec({...})} pose={{ yaw, pitch, roll, blink, gaze, brow, expr, talk }} />`
  (yaw in radians, ±0.7 at most). Add your own parts to `spec.parts` (scar, hairpin, glasses): `character-from-reference.md`.
- **Check before animating**: render `AnimeTurn` (nine sides, head and body) and `AnimeBodies` (poses, turns, a walk)
  from `examples/style-lab` with your cast in place of the samples. Then the line-up test (`character-identity.md` §5).

## 3. Acting and timing the anime way

- **Limited animation**: hold a strong pose and move one thing (hair, eyes, mouth, a hand). Animate bodies on twos
  or threes (`onTwos(f, 2)` from `lib/ink`), camera and effects on ones.
- **Mouth flaps**: three shapes (closed, half, open) from `mouth`; lips do not need to match sounds.
- **Blinks**: 2 frames closed, every 2–4 s, and always before a change of expression or gaze.
- **Snap and settle**: reach a pose in 3–4 frames with overshoot, hold 8–20, then drift a little.
- **Hair and cloth follow**: 2–4 frames late, overshoot, settle (`lib/physics` `settle`).
- **Emotion marks** replace acting in comedy: `Emote` (`sweat vein shock heart question gloom sparkle sleep`).

## 4. Screen language (`lib/anime`)

| piece | use |
|---|---|
| `SpeedLines kind="focus"` | a shock, a decision, a punchline: lines toward the face, 8–20 frames |
| `SpeedLines kind="side"` | running, a dash, wind; replace the background with them |
| `ImpactFrame` | a hit: white flash, 2–3 inverted frames, back. Once or twice per film |
| `AnimeSky` | `day sunset night dawn` with piled clouds that drift; hold on it for 1–2 s as a breath between scenes |
| `Petals` | sakura, leaves, snow, embers (change `color`) |
| `Glint` | a blade, glasses, an idea |
| pans over a still | a wide painted frame with a slow pan and one moving element is a legitimate anime shot |

Camera: push in on a held face, whip pan between speakers, low angle for power, a tilted frame for unease
(`storyboard.md` §3, §6). Cut on sound.

## 5. Finishes

`animeCel` clean TV cel · `animeFilm` luminous feature look · `anime90s` painted cel on film · `shoujo` pale glow ·
`shonen` punchy · `pastel` soft slice of life · `manga` black-and-white screentone for a panel or a memory.
Backgrounds are painted softer and less saturated than characters; the look goes over both.

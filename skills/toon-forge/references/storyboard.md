# Storyboard: from beats to shots

The storyboard is `storyboard.json` (written by hand, or by `story.py build` from `script.json`) plus the picture
sheet from `forge.py board`. Fix problems here: a still costs one second to render, a scene costs minutes.

## 1. One scene entry

```json
{
  "id": "offer", "beat": "obstacle", "dur": 219,
  "shot": "two-shot, eye level: rider leans in from the right with the price tag",
  "who": ["ton", "rider"],
  "motion": "rider slides in on the bike and brakes; price tag drops and swings; ton's counter ticks",
  "text": "สามชั่วโมง!? แพงกว่าค่าข้าวอีก",
  "out": "wipe", "motif": "counter", "key": 0.55, "caps": ["flat"]
}
```

- `dur` in frames, or `bars` when the storyboard has `bpm` (cuts then land on the music).
- `motion` is required in spirit: `forge.py check` warns when it is empty. Name what moves, not "animated".
- `key`: the moment (0..1 of the scene) that `forge.py board` draws; pick the storytelling pose.
- `out`: how this scene leaves (`cut`, `wipe`, `zoom`, `whip`, a match cut on the motif).
- Top level: `comp`, `fps`, `width`, `height`, `story` (from `story.md`), `motif`, optional `bpm`/`beats`/`offset`.

## 2. Shot sizes: what each one is for

| shot | shows | use for |
|---|---|---|
| extreme wide | the world, the lead tiny | setup, loneliness, scale of the obstacle |
| wide | whole bodies and the floor | action, where everyone stands |
| medium | waist up | talk, gestures |
| close-up | face | a decision, a reaction, the turn |
| extreme close-up / insert | a hand, a stamp, a number | plants and payoffs, the rule of the world |
| over-shoulder / POV | what the lead sees | making the viewer share the want |

- Change size or angle by a clear step at every cut (wide → close, not medium → slightly closer medium).
- Do not use the same size three scenes running. The board sheet makes this visible at once.
- The closest shot of the film belongs to the turn or the climax. Do not spend it earlier.

## 3. Angle, lens and height

- **Eye level** is neutral. **Low** camera makes a character strong or threatening; **high** makes them small.
- **Tilt (Dutch)** only when the world is wrong, and only a few degrees.
- In 3D, use a long lens (fov 25–35) for faces and comedy, wide (fov 50–65) for space and speed. In 2D, the same
  effect is scale contrast between layers (`lib/parallax`).
- A child's or animal's story is shot from their eye height.

## 4. Composition

- **One focal point per shot.** The eye goes to the highest contrast, the only saturated colour, the only moving
  thing, or where everyone on screen is looking. Make those four agree.
- **Clear silhouette.** Hands, props and profiles sit against plain background, not in front of the body or clutter.
- **Thirds and lead room.** Put the face on a third line with empty space on the side it looks or moves toward.
- **Depth in three layers**: something near (out of focus or dark), the action, the far background. Flat staging is
  a choice for comedy, not a default.
- **Vertical 9:16**: stack, do not spread. Faces in the upper-middle third; the bottom 20% and the top 12% are covered
  by app UI and subtitles (overlay `lib/SafeGuides` while blocking). Two characters stand at different depths
  rather than side by side.

## 5. Continuity

- **180° rule.** Draw a line between two characters; keep the camera on one side so A always looks right and B left.
  Cross it only on purpose (the turn), and show the move.
- **Screen direction.** Toward the goal is one direction all film long (left → right reads as progress for Thai and
  English readers). Coming home or failing goes the other way.
- **Eyeline match.** A look off-screen is answered by what they see, at the matching height.
- **30° rule.** Two shots of the same subject differ by 30° or a clear size step, or it reads as a glitch.
- **Hook-ups.** Props stay in the same hand, the counter keeps counting, the light stays on the same side.

## 6. Camera moves mean something

| move | meaning |
|---|---|
| push in | this matters; a thought landing |
| pull out | reveal, or leaving them alone |
| pan / track with | we go with them |
| whip pan | time or place jump; a gag |
| orbit | a moment held, showing off a character or object |
| handheld drift (`lib/noise`) | unease, documentary feel |
| locked off | comedy, formality, waiting |

One move per shot. A move starts after the shot is readable (6–10 frames) and settles before the cut unless the cut
is on motion.

## 7. Staging and acting

- **Pose-to-pose.** Decide the 2–4 key poses of the scene first (the `key` frame is the strongest). Each key pose
  should tell the story as a still.
- **Anticipation → action → reaction.** The wind-up and the reaction are longer than the action itself.
- **One thing at a time.** While one character acts, the other holds a living pose (blink, breathe, small shift).
- **Reactions are the story.** Cut to the listener on the important line.
- **Holds.** After a punchline or a shock, hold 8–14 frames with only breathing. Stillness is timing, not a missing animation.

## 8. Timing and rhythm

- A shot needs about 1 s to read plus the reading time of its text (Thai: ~10 characters per second).
- Vary lengths: long establishing, short exchanges, shortest toward the climax, long payoff. `forge.py check` warns
  when all scenes are the same length.
- With music: set `bpm` and give scenes `bars` (½, 1, 1½, 2 mixed). Actions hit on beats; cuts land on bar lines
  (`lib/meter`, `scripts/beat-grid.py`).
- Sound leads picture: start the next scene's sound 3–6 frames before the cut.

## 9. Transitions

- A plain cut is right nine times out of ten. Use a designed transition when time or place jumps.
- **Match cut**: the same shape, motion or motif across the cut (the counter becomes the clock tower). The strongest
  tool for the motif.
- **Cut on action**: start a move in one shot, finish it in the next.
- **Wipe by an object**: a bus, a door, a character crossing the lens.
- `starter/src/transitions.tsx` has the coded ones; each can carry a sound.

## 10. Motif

One object, colour or sound that appears in every scene and changes meaning by the end (a counter, a paper plane, a
queue ticket). Set `"motif"` at the top and per scene; `forge.py check` reports scenes without it. In `handmade`
films `lib/motif` carries its position across cuts.

## 11. The board, then the animatic

1. `forge.py check storyboard.json`: beat order, lengths, motion, motif.
2. Block the scenes with characters in key poses and no detail, then `forge.py board <project> storyboard.json`
   → `out/<Comp>.board.jpg`. Look at it yourself and fix before going on:
   - Does each frame read alone at thumbnail size? Is the lead findable in under a second?
   - Do neighbouring frames differ in size and angle?
   - Does screen direction hold? Are faces clear of the UI zones?
   - Can you follow the story from the pictures alone?
3. `forge.py render <project> storyboard.json --draft`: half-size animatic with sound. Watch the rhythm, not the polish.
4. Only then add secondary motion, atmosphere and final detail, and render full size.

Show the board to the user at step 2 when the story or look is still open; it is the cheapest point to change direction.

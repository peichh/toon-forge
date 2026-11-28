# Plot and story structure

Do this before any drawing or code. A film with a weak story cannot be fixed by animation. The output of this file is
the `story` block and the `beat` of every scene in `script.json` / `storyboard.json`; `forge.py check` reads them.

## 1. Premise: one "what if" with a rule

Start from one sentence the viewer can repeat to a friend.

- **What if + rule.** "What if time could be transferred like money" → rule: every transfer shows on a counter above
  the head. The rule is what makes scenes: each scene is the rule meeting a new situation.
- **Collide two ordinary things** from the viewer's own life: a zombie + renewing an ID card, a ghost + a food-delivery
  rating, a cat + a job interview. One strange thing, everything else normal. Two strange things cancel out.
- **Make it local.** A specific place, queue, form, sound or phrase the audience knows beats a generic setting.
- Reject a premise if you cannot name three different scenes it produces, or if it only works with narration explaining it.

## 2. Logline (fill every slot)

`<lead with one trait> wants <concrete thing> but <obstacle>, so <what they try>, until <turn>.`

- The want is visible and has a deadline: "catch the 8:00 meeting", not "be happy".
- The obstacle is a person, a rule or the lead's own flaw. Bad luck alone is not an obstacle.
- If the logline needs "and then" twice, it is two films. Pick one.

## 3. The story block

```json
"story": {
  "logline": "A late office worker sells three hours of his life to a rider to beat a red light, then learns who buys the rest.",
  "theme": "time is the only thing you cannot earn back",
  "want": "reach the meeting on time",
  "need": "to see what his hours are worth",
  "obstacle": "the red light; then the price",
  "stakes": "his job now, his lifespan later",
  "change": "first shot: he runs. last shot: he stands still and asks the viewer",
  "tone": "dark comedy, bright daylight"
}
```

- `theme` is a claim someone could disagree with, never said aloud by a character.
- `want` vs `need`: the lead chases the want; the ending gives them (or refuses them) the need. That gap is the story.
- `change`: describe the first and last image. If they are the same picture, nothing happened.

## 4. Beats

Every scene has one job. Use these names in each scene's `"beat"`:

| beat | job | typical share |
|---|---|---|
| `hook` | the strangest, funniest or most worrying image; raises a question | first 1–3 s |
| `setup` | who, where, the rule of the world, in pictures | 10–15% |
| `want` | the lead commits to the goal; the clock starts | 5–10% |
| `obstacle` | the thing in the way shows its teeth | 10–15% |
| `try` | an attempt; each one costs more than the last (repeat 1–3 times) | 25–35% |
| `turn` | new information flips what the goal means | 5–10% |
| `climax` | the last, biggest choice or action | 10–15% |
| `payoff` | the answer to the hook's question; the changed image | 5–10% |
| `tag` | one extra laugh or chill after the ending; optional, short | 0–5% |

Shapes by length (scene count is a guide, not a rule):

| film | scenes | beats |
|---|---|---|
| 15–20 s gag | 3–4 | hook → try → turn → payoff |
| 30–45 s short | 5–7 | hook → setup → want → try → turn → payoff (+ tag) |
| 60–90 s story | 8–12 | hook → setup → want → obstacle → try → try → turn → climax → payoff → tag |
| 2–3 min episode | 14–24 | the 60–90 s shape with a second obstacle and a false win before the turn |

Other shapes that work for short films:

- **Rule of three**: same action three times; the third breaks the pattern. Each `try` is one repetition.
- **Kishōtenketsu** (no villain): introduce → develop → an unrelated-looking twist → the link that joins them. Map to
  `setup`, `want`, `turn`, `payoff`. Good for gentle or poetic films.
- **Loop**: the last image is the first image with one thing changed. Works well for reels that replay.
- **Explainer with a story spine**: a character has the question the lesson answers. Lesson steps are the `try` beats;
  the misconception being corrected is the `turn`.

## 5. Scenes that work

- **Enter late, leave early.** Cut the walking in and the goodbye.
- **One change per scene.** Something is different at the end: who has the power, what the lead knows, what they hold.
  A scene where nothing changes is cut or merged.
- **Cause, not sequence.** Join scenes with "so" or "but", never "and then". Read the beat list aloud that way.
- **Escalate.** Each `try` costs more, is louder, closer or faster than the one before. Scene lengths get shorter
  toward the climax, then the payoff holds longer.
- **Plant and pay.** Anything the ending depends on appears once earlier as a harmless detail (the counter, the paper
  plane, the queue number). List plants in the storyboard's `motif`.
- **The turn must be fair.** The viewer could have guessed it from what they saw, but did not.

## 6. Show, do not tell

Animation with subtitles and no voice lives on pictures.

- Write the scene as an action first. Add a line only when the action cannot carry it.
- A line is ≤ 12 Thai words, one idea, and sounds like speech. People do not explain their feelings; they dodge,
  joke, order, bargain. Give each character a different way of talking (short and blunt / polite and long / all questions).
- Replace "I am scared" with a prop, a gesture or a sound: the hand that will not let go of the ticket.
- At most one piece of on-screen text explaining the world, and only in `setup`.

## 7. Comedy and dread (the two most used tones)

- **Comedy** = a serious character in an absurd situation who never notices it is absurd. Timing: set-up, a held
  beat of stillness (8–14 frames), then the punch on a cut or a sound. Never explain the joke after it.
- **Dark comedy** stays bright and polite on the surface; the horror is in a small precise detail (a number, a stamp).
- **Dread** = the viewer knows more than the character. Show the threat first, then the character walking toward it.
  Slow moves, long holds, one sudden fast action.

## 8. Cast

- One lead. At most 3 speaking characters under 90 s; every extra one costs 5 s of introduction.
- Each character wants something that blocks or tests the lead. A character with no want is a prop.
- Opposites make scenes: fast/slow, polite/rude, tall/round. Design the look from the same contrast
  (`character-identity.md`).

## 9. From story to script.json

Write the beat sheet as a table first and show it to the user if the story is theirs to approve:

| # | beat | what we see (action) | line (if any) | change at the end |
|---|---|---|---|---|

Then each row becomes a scene: `id`, `beat`, `shot` (framing and action), `motion` (what moves), `who`, `lines`, `sfx`.
Run `forge.py check script.json`. It notes an empty logline/want/obstacle/change, a first scene that is not the
hook, a missing turn/climax or payoff, a payoff far from the end and cast members who never appear.

## 10. Last pass

- Can you tell the story in three sentences without "and then"?
- Mute test: do the pictures alone tell who wants what?
- Is the first image the best one to stop a scroll?
- Does the last image differ from the first, and answer the hook?
- Which scene would nobody miss? Cut it.
- Is anything here someone else's plot, character or catchphrase? Change it until it is yours.

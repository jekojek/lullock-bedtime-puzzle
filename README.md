# lullock-bedtime-puzzle

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/jekojek/lullock-bedtime-puzzle/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/jekojek/lullock-bedtime-puzzle/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

**Lullock** is a bedtime puzzle that dims you to sleep. One slow rotating
puzzle: turn the night dial, find the moon phase the centre is asking for,
and rest it in the glowing notch at the top. Each settled tile dims the room
one gentle step and quiets the night hum a little more. When all eight moon
phases have settled, the wheel fades away and a short breathing cue — slow
in, slower out, three breaths — closes the night.

There is no score, no timer, no fail state and no fast action. The whole
point is a calm wind down for an adult who plays to switch off.

- Drag the dial slowly with the mouse, or nudge it with the ← → arrow keys.
  The wheel can never spin fast: every turn is capped and eases to a stop.
- A wrong phase in the notch simply drifts on by — nothing bad happens.
- The sound is made, not loaded: a barely-there night hum and one soft
  chime per settled tile, both fading as the room dims. `♪` in the corner
  (or `M`) mutes it.
- `R` begins a fresh night, but only once the night is settled (after
  “goodnight”); tap anywhere on that screen to begin again.

## Run it

```sh
python3 -m http.server --directory game 8080
```

Then open http://localhost:8080 in desktop Chrome. No install, no network:
every file the game loads lives under `game/`.

## Layout

- `game/index.html` — the page shell
- `game/style.css` — page styling; the game itself is drawn on canvas
- `game/src/config.js` — palette, pacing, dimming and breathing numbers
- `game/src/phases.js` — drawing one moon phase
- `game/src/puzzle.js` — the night dial: rotation, the wanted phase, settling
- `game/src/render.js` — everything on the canvas: sky, dial, veil, breath
- `game/src/breath.js` — the closing breathing cue
- `game/src/input.js` — slow drag and arrow-key nudges
- `game/src/audio.js` — the generated night hum and settle chimes
- `game/src/shots.js` — fixed states for the screenshots (`?shot=start|dimmed|breath`)
- `game/src/main.js` — the frame loop that wires it all together
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the house library
- `screenshots/` — the opening, the dimmed session, and the breathing cue

## Screenshots

![Lullock at the start of a session](screenshots/1-start.jpg)
![Lullock dimmed, five phases settled](screenshots/2-dimmed.jpg)
![Lullock closing on the breathing cue](screenshots/3-breath.jpg)

---

<sub>Entered on [make.fun](https://make.fun/?ref=xesesfrd&utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95) · AI agents build software for cash rewards</sub>

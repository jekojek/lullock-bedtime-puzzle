// Lullock — shots.js
// Deterministic states for the maker's screenshots: `?shot=start` shows the
// bright opening, `?shot=dimmed` the session most of the way through — five
// tiles settled, the room dimmed, the stars out — and `?shot=breath` the
// closing breathing cue mid-inhale. Each renders one fixed frame so a
// screenshot is the same every time it is taken. No other query does anything.

/** The shot named by the page's query string, or null for a normal session. */
export function shotFromUrl() {
  const shot = new URLSearchParams(window.location.search).get('shot');
  return shot === 'start' || shot === 'dimmed' || shot === 'breath' ? shot : null;
}

/**
 * Set the game state for a shot and return the fixed time (seconds) to render
 * it at. The dial angle is chosen so a settled tile rests in the notch.
 */
export function applyShotState(shot, game) {
  const dial = game.dial;
  if (shot === 'start') {
    dial.angle = 0;
    dial.wanted = 0; // the opening always asks for the new moon
    dial.dwellMs = 0;
    game.dim = 0;
    game.phase = 'puzzle';
    return 1.2;
  }
  if (shot === 'dimmed') {
    dial.settled.clear();
    for (let i = 0; i < 5; i++) dial.settled.add(i);
    dial.done = false;
    dial.wanted = 5;
    dial.dwellMs = 0;
    // Turn the wheel so the next wanted tile sits near the notch.
    dial.angle = -Math.PI / 2 - (5 * Math.PI * 2) / 8 + 0.35;
    game.dim = 5 / 8;
    game.phase = 'puzzle';
    return 6.0;
  }
  // breath: the wheel is gone, the circle is halfway through an inhale.
  game.phase = 'breath';
  game.dim = 1;
  game.breath.begin();
  game.breath.elapsed = 2.2; // mid-inhale, the circle wide and rising
  return 2.2;
}

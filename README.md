# Note Reading Drill

Sight-reading trainer in the style of keybr: drill single notes, then short chunks, with adaptive stats choosing what comes next.
The unit of practice is one note on the stave mapped to one key.
Fingering, rhythm and dynamics are out of scope until note reading is automatic.

The app is one self-contained file, `public/index.html`, with no build step.
It is served statically over HTTPS, which the browser requires for microphone access.

## Method

1. Start tiny: three notes around middle C.
2. Add one note at a time, only when every unlocked note is fast and accurate.
3. Measure every response and drill the weakest notes most.
4. Space out what is mastered so it returns at growing intervals.

A note unlocks when every unlocked note in its track has 8+ attempts, at least 90% first-try accuracy (EMA) and an average time at or under the target (default 2 s).

## Input

- Microphone (acoustic piano): onset-gated McLeod NSDF pitch detection.
- On-screen keyboard.
- Web MIDI (Chrome/Edge desktop and Android).

## Persistence

Progress is one small JSON object in `localStorage` under `ndrill`.
The block under `// --- persistence` that polls `window.claude` only matters inside the Claude artifact viewer; it falls back to `localStorage` after about 5 s when hosted elsewhere.

## Deploy

```
fly launch --no-deploy --copy-config
fly deploy
```

## Roadmap

1. Real-piano tuning: log detected vs expected notes, check bass octave errors, adjust thresholds.
2. Interval/pair stats: weight chunk generation toward weak jumps.
3. Grand staff: both clefs at once, then two-hand cards.
4. Chords (needs polyphonic input; MIDI first).
5. Key signatures.
6. Fingering and hand position, after reading is automatic.
7. Rhythm, as a separate track from pitch reading.

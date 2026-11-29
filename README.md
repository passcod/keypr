# Note Reading Drill

Sight-reading trainer in the style of keybr: drill single notes, then short chunks, with adaptive stats choosing what comes next.
The unit of practice is one note on the stave mapped to one key.
Fingering, rhythm and dynamics are out of scope until note reading is automatic.

The client is one self-contained file, `public/index.html`, with no build step; the server has no dependencies.
It is served by a small Node server (`server.mjs`) over HTTPS, which the browser requires for microphone access.

## Method

1. Start tiny: five natural notes around middle C per clef.
2. Add one note at a time, only when every unlocked note is fast and accurate.
3. Measure every response and drill the weakest notes most.
4. Space out what is mastered so it returns at growing intervals.

A note unlocks when every unlocked note in its track has 8+ attempts, at least 90% first-try accuracy (EMA) and an average time at or under the target (default 2 s).

## Practice modes

Guided is the default.
It starts with five natural notes per clef, brings in bass once eight treble notes are unlocked, grows cards from 1 to 6 notes as clean cards accumulate, opens sharps and flats per clef after its first eight notes, and tightens the target time from 3 s towards 1.5 s.
Custom practice exposes the stave, chunk length, accidentals, target, labels, octave and sound settings, and shares the same per-note stats.

A note unlocks when every unlocked note in its track has 5+ attempts, at least 85% first-try accuracy (EMA) and an average time at or under the target.

## Input

- Microphone (acoustic piano): onset-gated McLeod NSDF pitch detection. Listening starts on a tap, or on load once the browser has remembered mic permission.
- MIDI (Chrome/Edge desktop and Android).
- On-screen keyboard, shown only when the mic fails, or when switched on under Input.

Add `?debug` to the URL to log mic onsets, pitch frames and emitted notes to the console.

## Saves and pairing

Progress lives in `localStorage` and syncs to the server as one small JSON save per user.
First launch generates a save id and secret in the browser.
"Devices and backup" shows a six character pairing code (valid 10 minutes, single use); entering it on another device makes both share the save.
Joining merges the joining device's progress into the shared save: per note, the entry with more attempts wins.
The server stores saves as files on a Fly volume mounted at `/data`.

## Development

```
npm run dev
```

serves `public/` and the API on `http://localhost:8080`, storing saves in `./data`.
The browser needs HTTPS for the mic; `tailscale serve --bg 8080` gives a tailnet HTTPS URL for testing on a phone.

## Deploy

```
fly volumes create keypr_data -r syd -s 1
fly deploy --ha=false
```

## Roadmap

1. Real-piano tuning: log detected vs expected notes, check bass octave errors, adjust thresholds.
2. Interval/pair stats: weight chunk generation toward weak jumps.
3. Grand staff: both clefs at once, then two-hand cards.
4. Chords (needs polyphonic input; MIDI first).
5. Key signatures.
6. Fingering and hand position, after reading is automatic.
7. Rhythm, as a separate track from pitch reading.

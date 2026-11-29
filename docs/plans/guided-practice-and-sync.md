# Guided practice, mic-first UI and synced saves

## Goals

1. Mic is the default input; the on-screen keyboard is hidden unless needed.
2. Learning thresholds are lower and the starting pool is larger than three notes.
3. Default mode is fully guided: no clef, chunk length or accidental choices.
   The existing settings move under a separate custom practice mode.
4. A small backend stores one save per user, and a pairing code lets a second device share it.

## Architecture

The app stays a single static `public/index.html`, served by a small Node server (built-in `http`, no dependencies) that also exposes `/api`.
The Dockerfile changes from nginx to `node:alpine`; HTTPS termination stays with Fly.

### Storage

A Fly volume mounted at `/data` holds one JSON file per save, written by atomic rename, plus a pairing-code table in memory with a 10 minute expiry.
Backups use volume snapshots.
The machine keeps `auto_stop_machines`, `min_machines_running = 0`.

### Identity and pairing

No accounts.
First launch generates a save id and a random secret in the browser and stores them in `localStorage`.
The secret authorises reads and writes of that save (bearer token, compared in constant time; only its hash is stored server-side).
Pairing: device A calls `POST /api/pair` and gets a six character code valid for 10 minutes, single use.
Device B enters the code at `POST /api/pair/claim` and receives the save id and secret.
Both devices then hold the same credentials.

### Sync

`GET /api/save` and `PUT /api/save` carry the whole progress object (a few KB).
The client pulls on load and on tab focus, and pushes debounced after changes (replacing the current claude-artifact sync block, which is deleted).
Merge is per note key: the entry with the higher attempt count wins; `unl` takes the per-track maximum; `trial` takes the maximum; guided state and settings come from the newest `saved`.
The server stores whatever the client sends after merging, and rejects bodies over 64 KB.

## Mic-first UI

- Mic listening starts when the page loads where the browser allows it (it needs a tap on iOS and a permission prompt everywhere), so the first screen shows a single "Start" button that begins listening.
- The virtual keyboard is hidden while the mic or MIDI is active.
- It shows when mic permission is denied, the mic is unsupported, or the user picks "Use on-screen keyboard".
- The status line keeps the level readout but moves into a collapsed diagnostics section.
- Console logging of mic frames stays but is gated behind `?debug`.

## Thresholds and starting pool

- Treble and bass each start with five natural notes in a five-finger position (C4 to G4 treble, C3 to G3 bass) instead of three.
- Unlock requires 5 attempts (was 8), 85% first-try accuracy (was 90%) and an average at or under the target, with the target defaulting to 3 s (was 2 s).
- Selection weights keep their shape; the "not enough data" bonus switches at 5 attempts.

## Guided mode

Guided is the default and has no pickers.
It sequences itself from the existing per-note stats:

1. Treble naturals first.
   Bass starts once the treble pool has at least eight notes unlocked, then the two interleave by weakness.
2. Chunk length grows by itself: single notes until the pool is mastered at length 1, then 2, 3, 4, 6, each step needing the pool mastered at the previous length.
3. Accidentals open per track once the natural ladder for that track has reached its first octave of notes, then follow the existing accidental ladder.
4. The octave setting is exact, sound follows the mic state, and target time follows a slowly tightening schedule once everything unlocked is mastered (3 s, 2.5 s, 2 s, 1.5 s).

Custom practice is a second mode toggled from the header.
It keeps today's settings panel (stave, notes per card, accidentals, target, labels, octave, sound, mic sensitivity) and the same mastery stats, so progress carries across both modes.

## Implementation steps

1. Server: `server.mjs` with static serving, `/api/save`, `/api/pair`, `/api/pair/claim`, volume storage and rate limiting per IP on the pairing routes.
2. Container and Fly config: Node image, volume mount, `fly volumes create`, secrets not needed.
3. Client sync layer: credentials, pull/push, merge, pairing UI under "Devices".
4. Mic-first and keyboard hiding.
5. Lowered thresholds and larger starting pool, with a migration that leaves existing progress intact and only widens `unl`.
6. Guided mode state machine and the mode toggle; move the settings panel under custom practice.
7. Update the README for the server, pairing and development.

## Explicitly rejected

- Accounts, email login or OAuth.
- A managed database.

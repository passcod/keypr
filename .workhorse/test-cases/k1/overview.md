# K1: automated tests

All covered by `node:test` suites in `test/`, run by `npm test` and `npm run check`.

## Server API (`test/api.test.mjs`)

- [x] PUT with rev 0 creates a save; GET returns `{rev, saved, data}` (verifies spec: API)
- [x] PUT with the current rev bumps the rev by one and sets the modification time
- [x] PUT with a stale rev, or rev 0 on an existing save, answers 409 with the current rev, saved and data
- [x] PUT with rev above 0 where no save exists answers 409 with rev 0 and null data
- [x] Unknown save answers 404; wrong, missing or malformed secret answers 401 and changes nothing
- [x] Only a SHA-256 hash of the secret is on disk
- [x] A non-JSON body or a body of the wrong shape answers 400
- [x] A body over 64 KiB answers 413; one exactly at the limit is accepted
- [x] Concurrent writes with one rev: one wins, the rest conflict; no temporary files remain
- [x] Pairing code: six characters from the permitted set, `expiresIn` 600
- [x] A code is usable once, and expires after ten minutes on the server's clock
- [x] A claim ignores case and non-alphanumeric characters; unknown codes answer 404
- [x] Pairing needs the save's own secret
- [x] Rate limits: 120 save requests a minute, 20 new saves an hour, 10 code requests and 10 claims a minute, per address, each recovering as the window passes
- [x] Static files: index, content type, revalidation, HEAD, 404, 405
- [x] Path traversal, plain, percent-encoded and with backslashes, serves nothing outside `public/`

## Save merging (`test/merge.test.mjs`)

- [x] A greater epoch wins whole (verifies spec: SYNC)
- [x] Mode, guided state and settings come from the greater `saved`
- [x] `trial` and each unlocked count are the greater of the two
- [x] Per note, more attempts wins, then greater `last`
- [x] Merging is idempotent, order-independent where saved times differ, and leaves its inputs unchanged

## Notes, mastery, selection and guided progression (`test/practice.test.mjs`)

- [x] Track orders, accidental ladders and what an accidental track offers (verifies spec: NOTE)
- [x] Statistics update rules for accuracy, time, streak, trial counter and introduction showings (verifies spec: MAST)
- [x] Mastered thresholds, in both modes' targets
- [x] Unlocking opens at most one note per track and starts its introduction
- [x] Selection weight terms, proportional sampling and no immediate repeat
- [x] Card composition: length, shared clef, no adjacent repeat, empty pool (verifies spec: CARD)
- [x] Answer judging by pitch, exact and any octave
- [x] Guided progression: twelve-card window, eleven clean, length steps and pool sizes, target steps down to 1.5 s (verifies spec: MODE)
- [x] Reset keeps mode and settings and raises the epoch (verifies spec: PROG)

## Smoke

- [x] The page loads `logic.js` as a module, draws a card, scores key presses and saves to the server

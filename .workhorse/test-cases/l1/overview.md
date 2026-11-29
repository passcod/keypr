# Error behaviour: test cases

Scenarios that show a wrong key restarts or keeps going as the specs say.
A case is ticked when `test/practice.test.mjs` exercises the rule it describes. The rest need a browser run, because they depend on the page's replay timing, the card on screen or what the player sees.

## Guided practice

- [x] With the guided card length at 1, a wrong key keeps the current note and does not restart the card. verifies spec: CARD
- [ ] With the guided card length at 2, 3 or 4, a wrong key shows the miss, pauses briefly and replays the card from its first note, with no earlier note still accented. verifies spec: CARD#restart
- [x] With the guided card length at 6, a wrong key keeps the current note and does not restart. verifies spec: MODE#guided-practice
- [ ] A card with a wrong key before a restart is not counted as clean when the replay finishes without another wrong key. verifies spec: MODE#guided-practice

## Statistics on restart

- [x] A restart counts the abandoned note as an attempt that lowers its first-try accuracy, leaves its first-try count and time unchanged, and resets its consecutive fast-attempt count. verifies spec: MAST#statistics
- [x] A restart does not count down an introduction showing of the abandoned note. verifies spec: MAST#unlocking
- [ ] A replayed note whose attempt had no wrong key counts as a first-try success. verifies spec: CARD#restart

## Wrong-key counts across restarts

- [ ] A note that has had two wrong keys across restarts shows its name on the next replay. verifies spec: CARD#feedback

## Custom practice

- [x] A save with no "On a wrong key" value restarts the card on a wrong key. verifies spec: MODE#custom-practice
- [ ] With "Keep going" set, a wrong key keeps the current note, and the note's attempt is recorded as not first-try. verifies spec: CARD#keep-going
- [ ] Changing "On a wrong key" does not replace the card on screen. (operational)
- [ ] Keys pressed while a restart pause is running do not advance the card. (operational)

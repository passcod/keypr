---
id: CARD
---

# Cards

A card is the unit of drilling: the notes shown at once and played in order.

## Terminology

### Card

A sequence of one or more notes shown together on one stave and played in order.

## Composition

A card MUST hold as many notes as the practice mode's card length.
The first note MUST be chosen from the pool as specified by [MAST](mastery.md#selection).
Every later note MUST be chosen from the pool notes that share the first note's clef.
A note MUST differ from the note before it on the card.
The first note of a card MUST differ from the last note of the previous card where the pool offers another choice.

Notes MUST be shown left to right in the order they are to be played.
Where a card has more than one note, the current note SHOULD be marked, and notes already played SHOULD be drawn in an accent colour.
A new card MUST follow a completed card after a short pause.

## Answering

A key is correct if its pitch equals the current note's pitch.
Where the octave setting is any octave, a key is correct if its pitch class equals the current note's pitch class.

When a correct key is played, the current note MUST advance, and the attempt MUST be recorded as specified by [MAST](mastery.md#statistics).
The attempt MUST be recorded as a first-try success only if no wrong key was played for that note.

When a wrong key is played, Keypr MUST keep the current note and MUST NOT advance.
Keypr MUST draw the played pitch on the stave at the position of the current note, or beside it where the card has one note, in a colour that marks it as a miss, until the current note is answered.

## Feedback

Keypr MUST show a note's name under it in the following cases.

- The player has played two wrong keys for the note.
- The note is in its first three showings after being unlocked.

Where the on-screen keyboard is shown, a correct key SHOULD flash in the accent colour and a wrong key SHOULD flash in the miss colour.
Where sound is on and the microphone is not listening, Keypr SHOULD play a tone at the pitch of every key played.

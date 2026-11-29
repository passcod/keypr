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
A note MUST differ in pitch class from the note before it on the card.
The first note of a card MUST differ in pitch class from the last note of the previous card where the pool offers another choice.

> [!NOTE]
> A repeated pitch class soon after a note is taken for that note's overtones by the microphone, which drops it, so a card never asks for one.
> See [MIC](../input/microphone.md#emitting-a-note).

Notes MUST be shown left to right in the order they are to be played.
Where a card has more than one note, the current note SHOULD be marked, and notes already played SHOULD be drawn in an accent colour.
A new card MUST follow a completed card after a short pause.

## Answering

A key is correct if its pitch equals the current note's pitch.
Where the octave setting is any octave, a key is correct if its pitch class equals the current note's pitch class.

When a correct key is played, the current note MUST advance, and the attempt MUST be recorded as specified by [MAST](mastery.md#statistics).
The attempt MUST be recorded as a first-try success only if no wrong key was played during that attempt.

When a wrong key is played, Keypr MUST draw the played pitch on the stave at the position of the current note, or beside it where the card has one note, in a colour that marks it as a miss, and MUST then act on the practice mode's error behaviour, as specified by [MODE](modes.md#error-behaviour).
A card of one note MUST behave as if the error behaviour were keep going.

### Keep going

Keypr MUST keep the current note and MUST NOT advance.
The miss MUST stay drawn until the current note is answered.

### Restart

Keypr MUST record the current note's attempt as specified by [MAST](mastery.md#statistics), as abandoned.
Keypr MUST leave the miss drawn for a short pause, and MUST then return the card to its first note, with no note counted as played.
The first note MUST become the current note again when the pause ends, and its time MUST be measured from then.
The card keeps its notes across a restart, and MUST NOT be replaced by a new card until it is completed.
A note MUST keep its count of wrong keys across restarts of the card.

## Feedback

Keypr MUST show a note's name under it in the following cases.

- The player has played two wrong keys for the note.
- The note is in its first three showings after being introduced.

Where the on-screen keyboard is shown, a correct key SHOULD flash in the accent colour and a wrong key SHOULD flash in the miss colour.
Where sound is on and the microphone is not listening, Keypr SHOULD play a tone at the pitch of every key played.

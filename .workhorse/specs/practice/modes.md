---
id: MODE
---

# Practice modes

A mode decides the settings a card is built from.
The mode is part of the save and applies on every device that shares it.

## Terminology

### Guided practice

The mode in which Keypr chooses the clefs, card length, accidentals and target time from the player's progress.
Guided practice is the default mode.

### Custom practice

The mode in which the player chooses those settings.

## Guided practice

In guided practice the settings are as follows.

| setting | value |
| --- | --- |
| clefs | Treble only while fewer than 8 treble naturals are unlocked, otherwise treble and bass. |
| card length | The guided card length, starting at 1. |
| accidentals | For each clef, in use once at least 8 of that clef's naturals are unlocked. |
| target time | The guided target time, starting at 3000 ms. |
| key labels | Only the C keys labelled. |
| octave | The exact key. |

Keypr MUST NOT offer the player a choice of clef, card length, accidentals, target time, key labels or octave in guided practice.

After each completed card, Keypr MUST record whether the card was clean, meaning no wrong key was played on it, and MUST keep the last 12 such records.
When 12 records are held and at least 11 are clean, Keypr MUST progress as follows, and MUST then discard the records.

- If the card length is below 6 and the pool holds at least 5 + 2 × i notes, where i is the zero-based position of the card length in the sequence 1, 2, 3, 4, 6, the card length MUST become the next value in that sequence.
- Otherwise, if the card length is 6, the target time is above 1500 ms and every note in the pool is mastered, the target time MUST decrease by 500 ms.

Keypr SHOULD tell the player when the card length or target time changes.

## Custom practice

In custom practice the player chooses each of the following settings, which are kept in the save.

| setting | values |
| --- | --- |
| clef | Treble, bass, or both mixed. |
| notes per card | 1, 2, 3, 4 or 6. |
| sharps and flats | On or off, for every clef in use. |
| target per note | 3 s, 2 s, 1.5 s, 1 s or 0.7 s. |
| key labels | None, C only, or all. |
| octave | Exact key, or any octave. |
| sound | On or off. |

Custom practice MUST use the same note statistics and unlocked notes as guided practice.
Changing mode MUST NOT discard statistics or unlocked notes.

## Settings in both modes

The microphone sensitivity, specified by [MIC](../input/microphone.md#sensitivity), applies in both modes and MUST be chosen by the player.
Sound MUST apply in both modes.

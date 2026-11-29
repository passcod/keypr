---
id: NOTE
---

# Notes and tracks

Practice draws on notes in the treble and bass clefs, each opened one at a time along a fixed order.

## Borrowed terms

| term | meaning |
| --- | --- |
| scientific pitch notation | Note names with an octave number, where C4 is middle C and 60 in MIDI. |

## Terminology

### Note key

The identifier of one note within one clef, written as the clef letter (`t` or `b`), a colon and the note name.
A natural is written as a letter and an octave, a sharp as a letter, `#` and an octave, and a flat as a letter, `b` and an octave, so `t:C4`, `t:F#4` and `b:Bb2` are note keys.

### Track

An ordered ladder of notes for one clef.
A natural track holds the clef's natural notes, and an accidental track holds the sharps and flats of the same clef.
There are four tracks: treble naturals, bass naturals, treble accidentals and bass accidentals.

## Natural tracks

A natural track MUST hold the notes in the following order.

| track | order |
| --- | --- |
| treble naturals | C4 E4 G4 D4 F4 A4 B4 C5 D5 E5 F5 G5 B3 A3 A5 B5 C6 G3 F3 |
| bass naturals | C3 E3 G3 D3 F3 A3 B3 C4 B2 A2 G2 F2 E2 D2 C2 D4 E4 |

A natural track MUST open its notes in that order.
The treble naturals MUST start with their first five notes unlocked, and the bass naturals MUST start with none unlocked.
A natural track's unlocked count MUST NOT decrease except by a reset of progress.

## Accidental tracks

An accidental track MUST list, for each note of its clef's natural track in order, the sharp of that note unless the note is E or B, then the flat of that note unless the note is C or F.
An accidental track MUST offer a note only if that note's natural is unlocked in the same clef's natural track.
A group that unlocks a natural of a clef whose natural track has eight or more notes unlocked MUST also unlock the next three notes that clef's accidental track offers, as specified by [MAST](mastery.md#unlocking).

A sharp and the flat of the neighbouring natural name the same piano key and are separate notes in a track.
A player's answer MUST be judged by pitch, so either spelling of a key is answered by the same key.

## Display

A note MUST be drawn on a five-line stave under the clef of its track, with ledger lines where the note lies outside the stave.
A sharp or flat MUST be drawn as an accidental sign before the note head.
A note's name MUST be written with `♯` for sharps and `♭` for flats wherever it is shown as text.

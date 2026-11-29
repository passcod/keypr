---
id: KEYPR
---

# Keypr

Keypr is a web app that teaches sight-reading of staff notation through adaptive drills played on an instrument.

## Requirements notation

The key words MUST, MUST NOT, REQUIRED, SHALL, SHALL NOT, SHOULD, SHOULD NOT, RECOMMENDED, NOT RECOMMENDED, MAY and OPTIONAL in Keypr's specifications are to be interpreted as described in BCP 14 ([RFC 2119](https://www.rfc-editor.org/rfc/rfc2119), [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174)) when, and only when, they appear in all capitals, as here.

## External documents

| document | what it covers |
| --- | --- |
| [Scientific pitch notation](https://en.wikipedia.org/wiki/Scientific_pitch_notation) | Octave numbering of note names, with C4 as middle C. |
| [MIDI 1.0 Detailed Specification](https://www.midi.org/specifications/midi1-specifications) | Note numbers and note-on messages. |
| [Web MIDI API](https://www.w3.org/TR/webmidi/) | Access to MIDI input devices from a browser. |
| [Media Capture and Streams](https://www.w3.org/TR/mediacapture-streams/) | Microphone access and capture constraints. |
| [Web Audio API](https://www.w3.org/TR/webaudio/) | Audio contexts and time-domain analysis. |
| [A Smarter Way to Find Pitch](https://www.cs.otago.ac.nz/tartini/papers/A_Smarter_Way_to_Find_Pitch.pdf) | The normalised square difference function used for pitch detection. |
| [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110) | HTTP methods, status codes and headers. |
| [RFC 6750](https://www.rfc-editor.org/rfc/rfc6750) | Bearer token authorisation. |
| [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259) | JSON. |
| [FIPS 180-4](https://csrc.nist.gov/pubs/fips/180-4/upd1/final) | SHA-256. |

## Terminology

### Player

The person practising.

### Note key

The identifier of one note within one clef, written as the clef letter, a colon and the note name, as in `t:C4`.
Defined in [NOTE](practice/notes.md#note-key).

### Track

An ordered ladder of notes for one clef, either its natural notes or its sharps and flats.
Defined in [NOTE](practice/notes.md#track).

### Unlocked note

A note that a group has opened, which waits until it is introduced.
Defined in [MAST](practice/mastery.md#unlocking).

### Introduced note

An unlocked note that has been picked for introduction, and so is in the pool.
Defined in [MAST](practice/mastery.md#introduction).

### Pool

The introduced notes of every track in use.
Defined in [MAST](practice/mastery.md#pool).

### Mastered

The state of a note the player reads quickly and accurately.
Defined in [MAST](practice/mastery.md#mastered).

### Card

A sequence of notes shown together on the stave.
Defined in [CARD](practice/cards.md#card).

### Guided practice

The mode in which Keypr chooses the practice settings.
Defined in [MODE](practice/modes.md#guided-practice).

### Custom practice

The mode in which the player chooses the practice settings.
Defined in [MODE](practice/modes.md#custom-practice).

### Onset

The start of a played note as heard through the microphone.
Defined in [MIC](input/microphone.md#onset).

### Save

The progress of one player, stored locally and optionally shared between devices.
Defined in [PROG](saves/progress.md#save).

### Pairing code

A short single-use code that lets a second device join a save.
Defined in [SYNC](saves/sync.md#pairing-code).

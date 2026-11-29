---
id: KBD
---

# On-screen keyboard

The on-screen keyboard is an input of last resort and a visual aid, and is hidden while another input is working.

## Visibility

The player MUST be able to choose between showing the keyboard only when needed and always showing it.
The choice MUST be stored on the device and MUST NOT be part of the save.
The default MUST be to show it only when needed.

The keyboard is needed when the microphone has failed and no MIDI input is connected.
Where the keyboard is not shown, Keypr MUST offer a way to show it from the place where listening is started.

## Locking

While the microphone is listening, or while a MIDI input is connected, the keyboard MUST NOT accept presses, and SHOULD be drawn dimmed.
The keyboard MUST still show the correct and wrong flashes for notes that arrive from those inputs.

## Range

The keyboard MUST span whole octaves from a C to a B, MUST span at least three octaves, and MUST include middle C and the two semitones on each side of it, and every note in the pool.
It MUST be scrolled to its middle when shown.

## Labels

The keyboard MUST label keys as the key labels setting says: no keys, the C keys with their octave numbers, or every white key with its note name, naming the octave on C keys only.

## Presses

A key MUST be pressed on the pointer going down on it, so that a press is not delayed by waiting for release.

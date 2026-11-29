---
id: MIDI
---

# MIDI input

A connected MIDI keyboard plays notes without ambiguity and is more accurate and faster than the microphone.

## Borrowed terms

| term | meaning |
| --- | --- |
| note-on | The MIDI message that starts a note, carrying a note number and a velocity. |

## Connecting

Keypr MUST connect to MIDI inputs only when the player asks.
Where the browser offers no MIDI access, Keypr MUST say so and MUST NOT treat it as an error elsewhere.
Keypr MUST listen to every MIDI input present, and MUST pick up inputs that appear or disappear afterwards.

## Key presses

A note-on message with a velocity above zero MUST be a key press of the pitch with that MIDI note number.
Keypr MUST ignore all other messages and MUST NOT use velocity.

While at least one MIDI input is connected, [KBD](keyboard.md#locking) applies.

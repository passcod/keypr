---
id: MIC
---

# Microphone input

The primary input is an acoustic instrument heard through the device microphone.
The microphone path turns sound into a stream of played notes, one per struck note.

## Borrowed terms

| term | meaning |
| --- | --- |
| time-domain buffer | The most recent samples of the audio signal, as read from an analyser node of the Web Audio API. |
| RMS | The root mean square of a block of samples. |
| NSDF | The normalised square difference function of the pitch method in A Smarter Way to Find Pitch. |

## Terminology

### Onset

The moment a played note starts, found by a sudden rise in signal level.

## Capture

Keypr MUST ask the browser for audio input only, with echo cancellation, noise suppression and automatic gain control requested off.
Keypr MUST create and resume its audio context in a user gesture handler where the browser requires a gesture to start audio.
Keypr SHOULD start listening without a gesture on load where the browser reports microphone permission already granted, and SHOULD then resume the audio context on the next user gesture.
Keypr MUST connect the analyser to the audio destination through a node of zero gain.
Keypr MUST NOT play its own tones while listening.

Listening needs a secure context.
Where the microphone cannot be used, Keypr MUST report the failure and MUST make [KBD](keyboard.md) available.

## Level

For each animation frame Keypr MUST compute the RMS of the newest 1024 samples of the time-domain buffer, and call it the level.
Keypr MUST track a noise floor that follows the level downwards immediately, rises by at most 0.2% per frame, and ignores frames whose level is exactly zero.
Keypr MUST track an envelope that is the larger of the level and 93% of the envelope of the previous frame.

## Onset detection

An onset MUST be detected on a frame when all of the following hold.

- The level exceeds the sensitivity threshold.
- The level exceeds three times the noise floor.
- The level exceeds 1.8 times the envelope of the previous frame.
- At least 200 ms have passed since the previous onset, or 400 ms if the previous onset produced a note.

### Sensitivity

The player MUST choose among three sensitivities, with thresholds of 0.0025 (low, for noisy rooms), 0.0012 (medium) and 0.0006 (high, for soft playing).
The default MUST be medium.

> [!NOTE]
> Phone microphones deliver played notes at levels of about 0.001 to 0.2, and often deliver exact zeros between notes.
> Thresholds an order of magnitude higher than these miss most notes.

## Pitch detection

From 30 ms after an onset until 320 ms after it, on every frame, Keypr SHOULD estimate a pitch from the newest 2048 samples and record it as a vote.
A pitch estimate MUST follow the method of [A Smarter Way to Find Pitch](https://www.cs.otago.ac.nz/tartini/papers/A_Smarter_Way_to_Find_Pitch.pdf), searching periods for frequencies between 60 Hz and 2200 Hz, rejecting a frame whose highest NSDF peak is below 0.6, choosing the first peak at or above 0.88 of the highest peak, and refining the peak by parabolic interpolation.
A vote MUST be the MIDI note number nearest to the estimated frequency, taking 440 Hz as A4.

## Emitting a note

Keypr MUST emit at most one note for each onset, and MUST emit it as a key press of that pitch as specified by [CARD](../practice/cards.md#answering).
Keypr MUST emit a note when any of the following holds, using the most common vote.

- Three votes agree.
- Two votes agree and no other vote has been cast.
- Two votes agree and more than 260 ms have passed since the onset.

If none holds by 320 ms after the onset, Keypr MUST emit nothing for it.

Keypr MUST NOT emit a note whose pitch class equals that of the previously emitted note if the previous note was emitted less than 1500 ms earlier.
Keypr MUST NOT emit a note outside the pitch range of the on-screen keyboard.

> [!NOTE]
> A struck piano string keeps sounding and beats against its neighbours, which shows as further onsets and as overtones one or more octaves up.
> Both are heard after the note a player intended.
> Cards never repeat a note immediately, so a repeated pitch class soon after a note is an echo of it.

## Diagnostics

Keypr SHOULD show the audio context state, the current level, the threshold in force and the last note heard, in a section the player can open.
Keypr SHOULD log onsets, pitch estimates and emitted notes to the browser console only when the page address carries a `debug` query parameter.

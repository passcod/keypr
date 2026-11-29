---
id: MAST
---

# Mastery and selection

Keypr measures every answer and uses the measurements to decide which notes to open and which to show next.

## Statistics

Keypr MUST keep the following statistics for each note key it has seen.

| member | meaning |
| --- | --- |
| `n` | Attempts: the number of times the note was answered correctly, after any number of wrong keys, or abandoned by a restart. |
| `c` | The number of attempts answered correctly on the first key pressed. |
| `a` | First-try accuracy, an exponential moving average. |
| `t` | Time to answer, in milliseconds, an exponential moving average. |
| `k` | The number of consecutive first-try attempts answered within the target time. |
| `last` | The trial counter's value when the note was last answered. |

An attempt MUST be recorded when the correct key is pressed, and when a wrong key restarts the card, as specified by [CARD](cards.md#restart).
An attempt abandoned by a restart is a first-try failure whose time is not measured, so it MUST NOT increase `c`, MUST NOT update `t` and MUST end the run counted by `k`.
A wrong key that does not restart the card MUST NOT record an attempt.
After each attempt, Keypr MUST increase the trial counter by one.
The first attempt on a note MUST set `a` to 1 if it was a first-try success and to 0 otherwise.
Each later attempt MUST move `a` towards 1 or 0 by a factor of 0.2.
Time MUST be updated only by first-try successes, the first of them setting `t` to the measured time and each later one moving `t` towards the measured time by a factor of 0.25.
The time of an attempt MUST be measured from when the note became the current note to when its correct key was pressed.

## Mastered

A note is mastered when its `n` is at least 5, its `a` is at least 0.85 and its `t` is at most the target time.
The target time is the current practice mode's target per note.

## First level of mastery

A note is at the first level of mastery when its progress toward mastery is at least one half.
A note's progress is the product of three fractions, each limited to 1: its `n` over 5, its `a` over 0.9, and the target time over its `t`, which is 1 while no time has been measured.
A note with no statistics has no progress.

## Pool

The pool is the introduced notes of every track in use.
A track is in use according to the practice mode, as specified by [MODE](modes.md).

## Unlocking

A note is unlocked when a group opens it.
A group is the next natural of one clef in use, with the accidentals that [NOTE](notes.md#accidental-tracks) attaches to it.
Keypr MUST open a group only when no unlocked note of a track in use is waiting to be introduced and every introduced note of a track in use is mastered.
Keypr MUST open the group of the clef in use with the fewest unlocked naturals, the treble clef on a tie.
Keypr MUST open at most one group per attempt.

## Introduction

An unlocked note is waiting until it is introduced.
A note is introduced once it is picked for introduction, and a note with statistics is introduced too.
Keypr MUST open a due group before it introduces a note, so that the first note of a new group can be introduced on the same attempt.
Keypr MUST introduce a waiting note of a track in use, picked at random, only once every introduced note of a track in use is at the first level of mastery.
Keypr MUST introduce at most one note per attempt.
When a note is introduced, Keypr SHOULD tell the player its name.

An introduced note is in the pool.
For its first three showings, [CARD](cards.md#feedback) shows its name, and selection favours it.
Keypr MUST count a showing down when the note is answered.

## Selection

Keypr MUST choose each card's notes by sampling the pool with probability proportional to a weight per note.
A note with no statistics MUST have weight 4.
Any other note's weight MUST be the sum of the following terms.

| term | value |
| --- | --- |
| baseline | 0.25 |
| inaccuracy | 4 × (1 − `a`) |
| slowness | 1.5 × `t` / target − 1.5, limited to between 0 and 3 |
| too few attempts | 1.5 if `n` is below 5, else 0 |
| overdue | 0.6 × (trial counter − `last`) / 2^min(`k`, 6), limited to between 0 and 1.2 |
| introduction | 3 if the note still has introduction showings left, else 0 |

Keypr MUST NOT choose the same note twice in a row, except where the pool holds one note.

> [!NOTE]
> The weights make weak and slow notes frequent, and mastered notes return at growing intervals as `k` rises.

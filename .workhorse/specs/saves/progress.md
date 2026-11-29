---
id: PROG
---

# Progress

A player's progress is one small JSON document, held on the device and optionally shared between devices.

## Borrowed terms

| term | meaning |
| --- | --- |
| JSON | The data format of [RFC 8259](https://www.rfc-editor.org/rfc/rfc8259). |

## Terminology

### Save

The progress of one player, as one JSON object with the members below.

## Shape

A save MUST have the following members.

| member | type | meaning |
| --- | --- | --- |
| `v` | number | The format version, which MUST be 1. |
| `saved` | number | Milliseconds since the Unix epoch when the save was last changed by the player. |
| `trial` | number | The trial counter of [MAST](../practice/mastery.md#statistics). |
| `epoch` | number | How many times the player has reset progress. |
| `mode` | string | `guided` or `custom`, as specified by [MODE](../practice/modes.md). |
| `g` | object | The guided state: `len` (the card length), `tgt` (the target time in milliseconds) and `hist` (the clean-card records). |
| `unl` | object | The unlocked counts of tracks `t`, `b`, `ta` and `ba`, as specified by [NOTE](../practice/notes.md). |
| `st` | object | The statistics of [MAST](../practice/mastery.md#statistics) by note key. |
| `intro` | object | The remaining introduction showings by note key, for each introduced note as specified by [MAST](../practice/mastery.md#introduction). |
| `set` | object | The custom practice settings, and the microphone sensitivity, each as a string. |

A reader MUST fill a missing member with its default.
A reader MUST raise the unlocked count of `t` to at least five.
A reader MUST reject a document whose `v` is not 1.

## Local storage

A device MUST keep the save in its local browser storage after every change, and MUST read it at start.
Local storage MUST keep working where the server is unreachable.

The save MUST be stored under the key `ndrill`, the device preferences under `ndrill-dev`, and the sync credentials of [SYNC](sync.md#credentials) under `ndrill-sync`.

## Reset

A reset MUST clear every statistic, unlocked count, introduction and guided state, MUST keep the mode and the settings, and MUST increase `epoch` by one.
Keypr MUST ask the player to confirm a reset with a second press.

## Manual transfer

Keypr SHOULD let the player copy the save as text, and load a save from pasted text.
Loading MUST replace the device's save with the pasted save, and MUST reject text that is not a save.

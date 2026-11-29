# Keypr design system

Keypr is a quiet practice tool, like a keybr session for the stave: no fuss, just the next card.
The idea is a sheet of manuscript paper resting on a piano's fallboard.
This file is the visual language that UI work follows; the shipped code in `public/index.html` is its source of truth where the two differ in detail.

## Principles

- The current card is the screen: the stave is large and sits above everything else.
- Settings, input and the mastery map sit below the card, in bands, and never compete with it.
- Colour carries meaning only: ink for the card, cobalt for hits and progress, felt red for misses.
- The page is one column, readable on a phone first, and widens to 980 px at most.
- There is no build step and no dependency beyond web fonts, so a design must be expressible in plain HTML, CSS and inline SVG.

## Colour

The palette is a set of custom properties on `:root`, each a `light-dark()` pair.
Pages follow the system colour scheme unless `data-theme` forces one.

| token | light | dark | use |
| --- | --- | --- | --- |
| `--bg` | `#ffffff` | `#15171b` | page and button background |
| `--ink` | `#16181d` | `#ecebe7` | text, stave lines, notes not yet played |
| `--mute` | `#646a73` | `#9aa0a8` | secondary text, row labels, stats |
| `--line` | `#d9dce1` | `#2c3038` | borders and empty bars |
| `--band` | `#f3f4f6` | `#1d2026` | settings and map bands |
| `--paper` | `#ffffff` | `#1b1e23` | the stave sheet and note-head centres |
| `--ok` | `#2451c4` | `#7ea3ff` | hits, played notes, progress, focus ring |
| `--bad` | `#cf2e3a` | `#ff6f78` | misses |

Piano keys do not change with the scheme: white keys are `#fbfbfa` with a `#9aa0a8` border, black keys are `#1c1d21`.
A key lit by a hit or a miss takes `--ok` or `--bad` with white label text.

## Type

- Atkinson Hyperlegible, 400 and 700, from Google Fonts (copies in `assets/fonts/`), falling back to `system-ui`.
- Body text is 16 px at 1.5 line height.
- The title is `clamp(24px, 4vw, 34px)`, tight and balanced.
- Band headings are 20 px, and map sub-headings 17 px.
- Controls are 15 px; notes, hints and row labels are 14 px; tile detail and the sync status are 13 px.
- Numbers that change use tabular figures.
- Pairing and join codes are bold monospace, 24 px to show and 18 px to type, with wide letter spacing.
- Music symbols (𝄞 𝄢 ♯ ♭) come from Noto Music, loaded for those four characters only.
  Sharps and flats in text are written ♯ and ♭, never `#` and `b`.

## Layout and spacing

- `.wrap` is centred, at most 980 px wide, with `max(4vw, 14px)` side padding.
- Vertical rhythm uses 8, 12, 14, 16 and 18 px; the radius is 14 px for sheets and bands, 10 px for buttons and the keyboard, 8 px for tiles.
- Controls are at least 44 px tall so they are easy to hit on a phone.
- Settings rows are a label (8.5 em, muted) followed by a segmented control or a button, wrapping on narrow screens.
- Motion is limited to a 0.12 s background fade on keys, and only where the user has not asked for reduced motion.

## Components

### Header

The title on the left and four session stats on the right (session count, accuracy, average time, pool size), muted, with the values in bold ink.

### Sheet and stave

A bordered `--paper` sheet holding an SVG stave.
The stave is five 1.3 px ink lines at 75% opacity, a clef, and one to six note heads that are ink until played and `--ok` once hit.
A miss is shown as a `--bad` ghost head at 80% opacity where the player went.
The note being asked for gets a short `--ok` underline when the card has more than one note, and a bold note-name label under it once a hint is due.
A one-line banner in bold `--ok` sits at the sheet's top left and announces unlocks and progression.

### Start row and keyboard

A filled ink button, "Start listening", with a muted text link to use the on-screen keyboard instead.
The keyboard is a scrolling row of white keys with overlaid black keys, at least 34 px per white key, 130 to 190 px tall.
It is dimmed and inert while the microphone or MIDI is live.

### Bands

Practice, Input and Mastery map are `--band` panels, 16 px padded, each with an `h2`.
Notes under a control are muted 14 px text.
Collapsible detail uses `details` with a 44 px summary row.

### Buttons and segmented controls

Buttons are outlined with `--line`, `--bg` fill and a 10 px radius.
The chosen option of a segmented control (`aria-pressed=true`) is filled with `--ink` and `--bg` text.
The primary action is filled the same way and bold.
A link-style button is underlined muted text with no border.
Keyboard focus is a 3 px `--ok` outline offset by 2 px.
A destructive action asks for a second tap and changes its own label to say so.

### Mastery tiles

An auto-fill grid of tiles at least 64 px wide: the note name, then accuracy and average time in muted 13 px, then a 4 px progress bar filled with `--ok`.
A mastered note has a `--ok` border; a locked note is dashed at 40% opacity and says "locked".
"Next up" and prompts to raise difficulty sit under each grid in muted 14 px text, the prompt in `--ok`.

## Voice

Copy is plain, short and second person, in Australian/NZ English: "Read the note, play it."
Errors say what failed and what to do next.
There are no exclamation marks and no celebration beyond the banner.

## Snapshots

`snapshots/` holds faithful captures of the shipped screen, with the real CSS and markup, as standalone HTML with no script.
Each opens with a `<!-- snapshot: … -->` comment naming the state and a `<!-- captured: … -->` comment recording the source and commit.
The fonts are stored under `assets/fonts/` (the product loads the same files from Google Fonts), so a snapshot renders identically offline.
Start a mockup from the snapshot that covers the screen, then change only what the work changes.

| snapshot | state |
| --- | --- |
| `practice.html` | guided mode, first visit, microphone-first, keyboard hidden |
| `practice-keyboard.html` | the same with the on-screen keyboard shown |
| `practice-keyboard-miss.html` | three-note card part-way through, first note hit, a wrong key shown as a red ghost head and a red key |
| `practice-keyboard-miss-dark.html` | the same in the dark theme |
| `practice-custom.html` | custom practice, treble and bass, four-note cards, all key labels |
| `practice-custom-unlocked.html` | custom practice with sharps and flats unlocked and the mastery map filled in |
| `devices-and-backup.html` | the devices and backup panel open, showing a pairing code |

Regenerate the snapshots when the screen's look changes: run the page in a browser with the local storage keys `ndrill` and `ndrill-dev` set to the state wanted, a fixed random seed so the same card is drawn each time, and the API stubbed, then save the document without its scripts and with the font faces pointing at `assets/fonts/`.

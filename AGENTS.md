# Working on Keypr

Keypr is a personal tool for learning to sight-read staff notation, in the manner of keybr: adaptive drills on single notes, then short chunks, played on a piano heard through the microphone.
Prefer the simplest change that does the job.

`README.md` is the pitch.
`.workhorse/specs/` says what the app must do, and this file is the rules for changing it.

## The specs

The specs are the normative description of Keypr, in RFC 2119 voice.
Read the specs covering a subject before changing the code that implements it.

| area | subject |
| --- | --- |
| `practice/` | notes and tracks, mastery and selection, cards, the practice modes |
| `input/` | the microphone, MIDI and the on-screen keyboard |
| `saves/` | the save document and how devices share it |
| `service/` | the server API and deployment |

`specs/overview.md` carries the requirements notation, the external documents and the glossary.
Each spec carries a short id in its frontmatter.
Code points at the requirement it implements with `// spec: ID#section-slug`, at the rule rather than in a module header.

Changing behaviour means changing a spec first.
A bug fix does not, unless the bug existed because a spec was unclear or missing.
Write specs one sentence per line in the standards voice (the `spec-voice` skill has the rules), in Australian/NZ English.
`npm run check` fails on a spec link or heading anchor that does not resolve, so deep links are safe to use.

## Design

`.workhorse/design/design-system.md` is the visual language, and `.workhorse/design/snapshots/` holds captures of the shipped screens to start mockups from.
Changing how the screen looks means updating them too.

## Layout

The client is `public/index.html`, with no build step and no dependencies beyond web fonts.
Its logic that needs no browser (notes and tracks, mastery, selection, guided progression and save merging) is in `public/logic.js`, a module the page and the tests both load; the rest of the script is the page's own wiring, and calls that logic with the save `S` it works on.
Installing to a home screen takes `public/manifest.webmanifest`, the service worker `public/sw.js` and the icons in `public/icons/`, which `npm run icons` renders from `icons/keys.svg`; the PNGs are committed.
The server is plain Node with no dependencies, `app.mjs` building it and `server.mjs` starting it; keep it that way unless a requirement cannot be met without one.
The only dependency is a dev-only icon renderer, which the server does not load.
Use npm, never another package manager.

## Persisted formats

Progress on a player's devices is real history.
The local storage keys `ndrill`, `ndrill-dev` and `ndrill-sync`, and the shape of the save, are specified by [PROG](.workhorse/specs/saves/progress.md); changing either needs a migration that keeps existing progress.

## Running it

```sh
npm run dev
```

serves the client and API on `http://localhost:8080` and keeps saves in `./data`.
Browsers allow the microphone only over HTTPS, so test it on a phone through the tailnet with `tailscale serve --bg 8080`.
Add `?debug` to the page address to log mic onsets, pitch frames and emitted notes to the console.

```sh
npm run check
```

parses the server and the client's script, checks the spec links and runs the tests; `npm test` runs the tests alone.
The tests use Node's own runner, with no dependencies: `test/api.test.mjs` runs the server in process with a clock it can move, and `test/merge.test.mjs` and `test/practice.test.mjs` exercise `public/logic.js`.
A change to behaviour comes with a test of it.

## Deploying

A push to `main` runs the checks and deploys to Fly.io (app `keypr`, region `syd`) from `.github/workflows/ci.yml`, using the `FLY_API_TOKEN` repository secret.
To deploy by hand use `fly deploy --ha=false`: the saves live on one volume, so a second machine would have none.

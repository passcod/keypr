# Install to a home screen

Implements the [installing spec](../../specs/service/install.md). The manifest and icons let Chrome on Android and Safari on iOS install Keypr; a service worker lets the installed app run practice offline.

## Decisions

- The icon source is `icons/keys.svg`, rendered to PNG by `scripts/make-icons.mjs` with `@resvg/resvg-js` as an exact-pinned dev dependency. The PNGs are committed, so the Docker image and the server need no build step.
- The manifest and the iOS icon both sit on a transparent ground, as the spec says.
- The service worker is network-first for same-origin and font requests, and falls back to its stored copy only when the network fails. API requests bypass it entirely, since saves must come from the server.
- Theme colour is the ink token and background colour the page token, both from `design-system.md`.

## Checklist

- [x] Icon source `icons/keys.svg`, from the approved mockup geometry.
- [x] `scripts/make-icons.mjs` and an `icons` npm script, producing `public/icons/icon-192.png`, `icon-512.png` and `apple-touch-icon.png`.
- [x] `@resvg/resvg-js` added as an exact-pinned dev dependency.
- [x] `public/manifest.webmanifest`.
- [x] `public/index.html` head: manifest link, touch icon link, service worker registration.
- [x] `public/sw.js`: precache the shell, network-first fetch, no caching of `/api/`.
- [x] `test/install.test.mjs`, covering the criteria in the spec.
- [x] `.workhorse/test-cases/p1/overview.md`, with the manual scenarios unticked.
- [x] `npm run check` passes.

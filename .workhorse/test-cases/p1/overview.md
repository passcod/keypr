# Installing to a home screen: test cases

The scenarios that show Keypr installs to a phone's home screen and runs practice offline.
Automated scenarios are in `test/install.test.mjs`; the rest need a phone and are for a tester.

## Automated

- [x] The manifest is served as a web app manifest. verifies spec: INST#manifest
- [x] The manifest names the app Keypr, starts at the root and asks for standalone display. verifies spec: INST#manifest
- [x] The manifest gives a theme colour and a background colour from the palette. verifies spec: INST#manifest
- [x] The manifest names a 192 and a 512 pixel PNG icon, and both files are served. verifies spec: INST#manifest
- [x] The 192, 512 and iOS icons are PNGs of their stated sizes. verifies spec: INST#icons
- [x] The ground around the keys in the 512 icon is transparent. verifies spec: INST#icons
- [x] The keys in the 512 icon are inverted: the middle white key is black and the C sharp is white. verifies spec: INST#icons
- [x] The iOS icon has the same transparent ground and keys. verifies spec: INST#iOS
- [x] The page links the manifest and the iOS icon, and registers the service worker. verifies spec: INST#iOS
- [x] Installing the service worker stores the app shell. verifies spec: INST#offline-use
- [x] An online load gets the newest copy and stores it. verifies spec: INST#offline-use
- [x] An offline load is answered from the stored shell. verifies spec: INST#offline-use
- [x] An offline load of a file stored by an earlier online load is answered from the store. verifies spec: INST#offline-use
- [x] An offline load of a file never stored fails. verifies spec: INST#offline-use
- [x] A failed response does not replace a stored copy. verifies spec: INST#offline-use
- [x] API requests are never answered from or stored in the cache. verifies spec: INST#offline-use

## Manual

- [ ] On Chrome for Android, Keypr can be installed to the home screen. verifies spec: INST#installing
- [ ] The installed Keypr opens at the start path without browser controls. verifies spec: INST#manifest
- [ ] After one online visit, the installed Keypr runs practice with the phone in airplane mode. verifies spec: INST#offline-use
- [ ] With the phone online after a deployment, the installed Keypr loads the new version. verifies spec: INST#offline-use
- [ ] On iOS Safari, Share then Add to Home Screen uses the keys icon. verifies spec: INST#iOS
- [ ] The iOS icon's transparent ground reads on a light and a dark home screen, with the black keys visible. Confirms the open risk noted in the plan.
- [ ] Progress saved in the browser on Android is visible in the installed app. Open question in the plan; nothing in the spec depends on it yet.

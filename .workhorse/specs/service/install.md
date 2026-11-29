---
id: INST
---

# Installing to a home screen

Applies to installing Keypr to a phone's home screen, the manifest and icons that make installation possible, and running Keypr without a connection.

## Borrowed terms

| term | meaning |
| --- | --- |
| web app manifest | A JSON file linked from a page that describes a web application, as defined by the [Web Application Manifest](https://www.w3.org/TR/appmanifest/) specification. |

## Manifest

The app MUST publish a web app manifest at `/manifest.webmanifest`.
Every page of the app MUST link that manifest.

The manifest MUST give the app the name Keypr and the short name Keypr.
The manifest MUST give a start path of the root path, and its scope MUST cover the root path.
The manifest MUST ask for the app to be displayed in standalone mode, without browser controls.
The manifest MUST give a theme colour and a background colour, each taken from the design system's palette.

## Icons

The manifest MUST name an icon 192 pixels square and an icon 512 pixels square.
Each icon MUST show the keys from C up to and including E, with the white keys drawn in black and the black keys drawn in white.
Each icon MUST have a transparent ground around its keys.

> [!NOTE]
> A transparent ground lets the platform set the icon against its own background, so the keys read on a light or a dark one.

## Installing

Chrome on Android MUST offer to install Keypr to the home screen.

## iOS

Safari on iOS MUST add Keypr to the home screen with an icon showing the same keys on a transparent ground.
The page MUST name that icon in its head.

> [!NOTE]
> Safari on iOS ignores the icons in the manifest and reads its own icon link instead.

## Offline use

Once Keypr has loaded over a connection, it MUST start and run practice with no network connection.
Syncing a save, as [SYNC](../saves/sync.md) describes, needs a connection.
When a connection is available, the player MUST receive the newest deployed version of Keypr's files, rather than the copy stored on the device.
The page and the module it loads MUST be stored and answered as one pair, so a player never runs a page with another version's module.

> [!NOTE]
> A stored copy that never refreshed would keep running code that no longer matches the server's API after a deployment.

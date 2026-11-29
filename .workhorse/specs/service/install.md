---
id: INST
---

# Installing to a home screen

Applies to the web app manifest and icons that let a phone's browser install Keypr to its home screen.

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
Each icon's keys MUST lie within the central safe area, so that the keys stay whole when a platform crops the icon to its own shape.

## Installing

Chrome on Android MUST offer to install Keypr to the home screen.

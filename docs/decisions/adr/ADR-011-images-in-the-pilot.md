---
id: ADR-011
title: Images in the pilot app
status: accepted
date: 2026-12-12
deciders: Claude (senior systems engineer); approved by the PO's merge (D-101)
sources: D-110, D-113, ADR-002, ADR-010
traces to: SYS-002, SYS-003, SYS-041, SYS-042
---

# ADR-011 Images in the pilot app

## Context

- **Items name images.** The content schema lets several kinds of item name an image file in the package's `media` folder:
  - A question can have an image, marked as needed to answer or not.
  - An answer option can be an image.
  - Every road sign has an image.

  The app shows a text stand-in for each of them today (WP-007, part 1).
- **The app must show them.** The question screen shows the question's image (SWR-APP-003), which opens in full screen and zooms to at least three times its size (SWR-APP-004). The road sign library and practice show the signs (SWR-APP-043 to SWR-APP-046).
- **The pilot's content ships inside the app.** It is part of the JavaScript bundle and reaches the testers through over-the-air updates (SWR-APP-112, D-113, ADR-010). The pilot runs on Android only (D-110).
- **Conversion is a launch feature.** SWR-CMS-022 converts every image to AVIF or WebP at the sizes the app displays. It is a launch requirement, like the content releases that the app downloads from the API (SWR-API-060, SWR-APP-114).
- **The pilot's images are drawings.** They are road signs and diagrams of traffic situations. The test package has 12 road signs as SVG files. No photos are planned for the pilot.
- **The libraries are in the app.** react-native-svg is in the app for the icons and is built into Expo Go; its `SvgXml` draws an SVG from its text. Gesture Handler and Reanimated are in the app for Expo Router and are built into Expo Go too.

## Decision

1. **SVG only in the pilot.** Every image of a bundled release is an SVG file. The content build refuses any other image format in a bundled release. It also refuses an SVG with a `style` or `script` element or an external reference, which react-native-svg would not draw as a browser does.
2. **The SVG text travels next to the release.** For each release that the app carries, the content build writes a JSON file with the SVG text of every image that the release's items name, by file name. `pnpm content:dev-release` writes them for the two development releases. The app requires each file as it requires the release, and the development files only in a `__DEV__` branch.
3. **The app draws the SVG.** It uses react-native-svg's `SvgXml` at the width that the screen gives the image, with the aspect ratio of the SVG's `viewBox`. The image's text alternative is its accessibility label. A road sign's name serves as its text alternative.
4. **Zoom with gestures and buttons.** The full-screen view uses Gesture Handler's pinch, pan and tap gestures with Reanimated:
   - The image zooms from 1 to 4 times its size.
   - Buttons zoom in and out, and a tap centres the point that the learner taps. One pointer can then zoom and move the image without dragging (WCAG 2.2, success criteria 2.5.1 and 2.5.7).
5. **Video waits.** A video stays a text stand-in until the app plays videos (SWR-APP-052, phase later).

## Consequences

- No new dependency.
- Drawings stay sharp at every zoom level.
- The SVG text is part of the JavaScript bundle, so every update carries it again. A road sign takes a few kilobytes, so 300 signs add a few megabytes at most. If the images outgrow that, they can move to separate assets.
- An image that react-native-svg cannot draw fails in the content build, not on a tester's phone.
- At the launch, the content build converts images to AVIF or WebP for the downloaded releases (SWR-CMS-022), and the app gets a second source of images: the files on the device. This ADR is reviewed then.

## Alternatives considered

- **Raster images as assets.** WebP or PNG files that Metro bundles through generated `require` calls. Rejected for the pilot: the build would need an image converter, and a raster image blurs at four times its size unless it is large.
- **Images inside the release file**, as base64 text. Rejected: a third larger, and raster formats only.
- **SVG files as assets**, loaded with `SvgUri`. Rejected for the pilot: the images would load asynchronously and need asset lookups. It remains an option if the SVG text grows too large for the bundle.
- **expo-image.** Rejected: a new dependency that the pilot's SVG images do not need.

## Sources

- [react-native-svg: SvgXml](https://github.com/software-mansion/react-native-svg/blob/main/USAGE.md)
- [WCAG 2.2: 2.5.1 Pointer Gestures](https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html) and [2.5.7 Dragging Movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)

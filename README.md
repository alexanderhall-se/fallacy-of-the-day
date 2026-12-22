# Fallacy of the Day

Wallpapers and screensaver images helping you recognize and become familiar with logical fallacies.

For regular reminders, set the images as your operating system’s screensaver and enable a slideshow that rotates between them regularly.

Minimalist designs, one fallacy per image. Generate them at your screen's resolution, with space reserved above and below the text for the clock and sign-in controls. The included PNGs are 2880 × 1864.

<!-- gallery:start -->
[![strawman argument wallpaper](wallpapers/01-strawman-argument.png)](gallery/01-strawman-argument.md)

[← Previous](gallery/25-regression-fallacy.md) · **1 / 25** · [Next →](gallery/02-false-cause.md) · [Browse the collection](gallery/01-strawman-argument.md)

Click the image to browse individual wallpapers. Use the arrow links above or below each image to move through the collection.

<details>
<summary>Show all 25 wallpapers</summary>

![Collection overview](collection-preview.png)

</details>
<!-- gallery:end -->

- **wallpapers/** — finished PNGs.
- **[source.md](source.md)** — editable names, definitions, and examples.
- **assets/background.png** — shared illustration.
- **scripts/generate.cjs** — typography and layout renderer.
- **gallery/** — individual wallpaper previews with previous/next navigation.

## Change wording and regenerate

Requires Node.js 20+ and npm. For matching typography, run on macOS with Helvetica Neue and Optima installed; other systems may substitute fonts. The checked-in PNGs are generated from the reviewed wording in source.md; regeneration may have small rendering differences across library or system versions.

```sh
npm ci
# Edit source.md in your text editor, keeping its heading structure.
npm run generate
```

This rebuilds the PNGs, collection preview, and linked gallery from `source.md`. Run `npm run gallery` to refresh only the gallery and README preview. No API key is required. Text wraps to fit the screen and automatically scales down as a collection to keep every entry within the reserved middle band. If you rename or remove an entry, delete its old PNG from `wallpapers/` before committing.

## Other screen resolutions

```sh
npm run generate -- --size 1920x1080
npm run generate -- --size 3840x2160
npm run generate -- --size 3440x1440
npm run generate -- --width 1080 --height 1920
```

Custom sizes go in `build/WIDTHxHEIGHT/`, with a `wallpapers/` folder, collection preview, individual preview, and layout audit. They do not overwrite the included originals. With no arguments, the generator rebuilds `wallpapers/` at the default 2880 × 1864 resolution.

Landscape, square, and ultrawide layouts keep the upper 35% and lower 35% free of text. Portrait screens use a dedicated reading layout: larger type, 7% side margins, and a taller text area between 30% and 74% of the screen height. This leaves space for the clock above and the statue and controls below; the laptop layout stays unchanged. The background keeps its proportions and crops to fill the screen, anchored to the lower-right corner so the statue stays visible in portrait and ultrawide layouts. Previews preserve the selected aspect ratio.

Dimensions must be positive integers, with at most 100 million pixels per image. Extremely small sizes that cannot hold the text are rejected. Small images can have tiny text; use your screen's native pixel resolution. Actual lock-screen controls vary by operating system and settings.

The initial wording was transcribed from the supplied *Thou shalt not commit logical fallacies* poster by Jesse Richardson (2012), yourlogicalfallacyis.com. New background artwork was generated with ImageGen; its prompt is in [assets/background-prompt.md](assets/background-prompt.md). This is a personal adaptation; the original poster states a Creative Commons No Derivative Works license. No new license is granted over the source text.

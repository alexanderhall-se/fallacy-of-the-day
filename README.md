# Fallacy of the Day

24 minimalist wallpapers, one logical fallacy per image, at **2880 × 1864** for the 15-inch MacBook Air M4. The middle text band leaves space above and below for the macOS clock and sign-in controls. Exact lock-screen placement varies with settings.

![Collection preview](collection-preview.png)

- **wallpapers/** — finished PNGs.
- **[source.md](source.md)** — editable names, definitions, and examples.
- **assets/background.png** — shared illustration.
- **scripts/generate.cjs** — typography and layout renderer.

## Change wording and regenerate

Requires Node.js 20+ and npm. For matching typography, run on macOS with Helvetica Neue and Optima installed; other systems may substitute fonts. The checked-in PNGs are the original delivered collection; regeneration may have small rendering differences across library or system versions.

```sh
npm ci
# Edit source.md in your text editor, keeping its heading structure.
npm run generate
```

This rebuilds the PNGs and collection preview from `source.md`. No API key is required. The renderer reports an error when text exceeds the reserved layout area. If you rename or remove an entry, delete its old PNG from `wallpapers/` before committing.

The initial wording was transcribed from the supplied *Thou shalt not commit logical fallacies* poster by Jesse Richardson (2012), yourlogicalfallacyis.com. New background artwork was generated with ImageGen; its prompt is in [assets/background-prompt.md](assets/background-prompt.md). This is a personal adaptation; the original poster states a Creative Commons No Derivative Works license. No new license is granted over the source text.

const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const sharp = require('sharp');
process.chdir(path.join(__dirname, '..'));
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function options() {
  const { values } = parseArgs({ options: {
    size: { type: 'string' }, width: { type: 'string' }, height: { type: 'string' },
    help: { type: 'boolean', short: 'h' }
  }});
  if (values.help) {
    console.log('Usage: npm run generate -- [--size WIDTHxHEIGHT | --width WIDTH --height HEIGHT]\nDefault: 2880x1864. Custom sizes are saved under build/WIDTHxHEIGHT/.');
    return null;
  }
  if (values.size && (values.width || values.height)) throw Error('Use --size or --width and --height, not both.');
  let dimensions;
  if (values.size) {
    const match = values.size.match(/^([1-9]\d*)[x×]([1-9]\d*)$/);
    if (!match) throw Error('--size must be WIDTHxHEIGHT (for example 3840x2160).');
    dimensions = match.slice(1);
  } else {
    if (Boolean(values.width) !== Boolean(values.height)) throw Error('Supply both --width and --height.');
    dimensions = [values.width || '2880', values.height || '1864'];
  }
  if (dimensions.some(s => !/^[1-9]\d*$/.test(s))) throw Error('Dimensions must be positive whole numbers.');
  const [width, height] = dimensions.map(Number);
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width * height > 100_000_000) {
    throw Error('Choose a resolution of at most 100 million pixels.');
  }
  return { width, height, custom: Boolean(values.size || values.width) };
}

function readEntries() {
  const entries = fs.readFileSync('source.md', 'utf8').split(/^## /m).slice(1).map((section, index) => {
    const match = section.match(/^([^\n]+)\n+### Definition\s*\n([\s\S]*?)\n### Example\s*\n([\s\S]*?)\s*$/);
    if (!match) throw Error(`Invalid heading structure in source entry ${index + 1}`);
    const fields = match.slice(1).map(s => s.trim().replace(/\s+/g, ' '));
    if (fields.some(s => !s)) throw Error(`Empty text in source entry ${index + 1}`);
    return fields;
  });
  if (!entries.length) throw Error('No fallacies found in source.md');
  return entries;
}

async function text(value, font, color, width, spacing) {
  const { data, info } = await sharp({ text: {
    text: `<span foreground="${color}" font="${font}">${esc(value)}</span>`,
    width, rgba: true, dpi: 72, spacing
  }}).png().toBuffer({ resolveWithObject: true });
  return { input: data, height: info.height, width: info.width };
}

async function layout(entry, width, height, scale) {
  const portrait = height > width;
  const column = Math.max(1, Math.floor(portrait ? width * 0.86 : Math.min(width * 0.8, 1680 * Math.min(width / 2200, height / 1864))));
  const left = Math.round((width - column) / 2);
  const top = Math.ceil(height * (portrait ? 0.30 : 660 / 1864));
  const limit = Math.floor(height * (portrait ? 0.74 : 1210 / 1864));
  const [name, definition, example] = entry;
  // Portrait uses the available vertical space instead of shrinking the desktop column.
  const specs = portrait ? [
    ['Fallacy of the Day', 'Helvetica Neue', 30, '#436273', 22],
    [name, 'Optima Bold', 88, '#17394a', 32],
    [definition, 'Helvetica Neue Medium', 46, '#1c4052', 28],
    [example, 'Helvetica Neue', 42, '#36566a', 0]
  ] : [
    ['Fallacy of the Day', 'Helvetica Neue', 39, '#436273', 40, 0],
    [name, 'Optima Bold', 76, '#17394a', 24, 10],
    [definition, 'Helvetica Neue Medium', 36, '#1c4052', 40, 12],
    [example, 'Helvetica Neue', 31, '#36566a', 0, 14]
  ];
  let y = top;
  const placements = [];
  for (const [value, family, size, color, gap, spacing = 10] of specs) {
    const rendered = await text(value, `${family} ${size * scale}`, color, column, Math.max(0, Math.round(spacing * scale)));
    placements.push({ ...rendered, left, top: y });
    y += rendered.height + Math.round(gap * scale);
  }
  return { placements, fits: y <= limit && placements.every(p => p.width <= column),
    textBounds: { left, top, right: Math.max(...placements.map(p => left + p.width)), bottom: y }, scale };
}

async function main() {
  const config = options();
  if (!config) return;
  const { width, height, custom } = config;
  const entries = readEntries();
  // Fit every entry before writing output; share one type scale across the collection.
  const portrait = height > width;
  let scale = portrait ? Math.min(width / 1080, height / 1920) : Math.min(width / 2200, height / 1864);
  let layouts;
  for (let attempt = 0; attempt < 100; attempt++) {
    layouts = [];
    for (const entry of entries) layouts.push(await layout(entry, width, height, scale));
    if (layouts.every(result => result.fits)) break;
    scale *= 0.9;
    if (attempt === 99 || scale * 26 < 1) throw Error('This resolution is too small to fit readable text in the reserved middle band.');
  }
  const root = custom ? path.join('build', `${width}x${height}`) : '.';
  const dest = path.join(root, 'wallpapers');
  fs.mkdirSync(dest, { recursive: true });
  // Cover preserves proportions; anchor the crop to keep the lower-right statue visible.
  const bg = await sharp('assets/background.png').resize(width, height, { fit: 'cover', position: 'southeast' }).png().toBuffer();
  const audit = [];
  for (let i = 0; i < entries.length; i++) {
    const [name, definition, example] = entries[i];
    const filename = `${String(i + 1).padStart(2, '0')}-${name.replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-')}.png`;
    const result = layouts[i];
    await sharp(bg).composite(result.placements.map(({ input, left, top }) => ({ input, left, top }))).png().toFile(path.join(dest, filename));
    audit.push({ filename, name, definition, example, textBounds: result.textBounds });
  }
  const auditDir = custom ? root : 'build';
  fs.mkdirSync(auditDir, { recursive: true });
  fs.writeFileSync(path.join(auditDir, 'layout-audit.json'), JSON.stringify({ resolution: [width, height], layout: portrait ? 'portrait' : 'landscape', scale, entries: audit }, null, 2));
  const thumbs = [];
  for (let i = 0; i < audit.length; i++) {
    // Contain avoids stretching or cropping unusual screen ratios in the overview.
    const input = await sharp(path.join(dest, audit[i].filename)).resize(576, 373, { fit: 'contain', background: '#f0f5f7' }).png().toBuffer();
    thumbs.push({ input, left: (i % 4) * 600 + 12, top: Math.floor(i / 4) * 397 + 12 });
  }
  await sharp({ create: { width: 2400, height: Math.ceil(audit.length / 4) * 397, channels: 3, background: '#f0f5f7' } })
    .composite(thumbs).png().toFile(path.join(root, 'collection-preview.png'));
  await sharp(path.join(dest, audit[0].filename)).resize({ width: 1440, height: 932, fit: 'inside' }).png().toFile(path.join(auditDir, 'wallpaper-preview.png'));
  if (!custom) await require('./gallery.cjs').writeGallery(audit);
  console.log(`Generated ${audit.length} wallpapers at ${width} × ${height} in ${dest}`);
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });

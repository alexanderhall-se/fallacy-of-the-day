const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const escape = value => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

async function writeGallery(entries, root = path.join(__dirname, '..')) {
  const images = entries.map((entry, index) => {
    const name = typeof entry === 'string' ? entry : entry.name;
    const stem = `${String(index + 1).padStart(2, '0')}-${name.replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-')}`;
    return { name, image: `wallpapers/${stem}.png`, thumbnail: `assets/thumbnails/${stem}.jpg` };
  });
  if (!images.length) throw Error('Cannot build an empty gallery');
  const thumbnailDirectory = path.join(root, 'assets', 'thumbnails');
  fs.mkdirSync(thumbnailDirectory, { recursive: true });
  for (const image of images) {
    await sharp(path.join(root, image.image)).resize({ width: 480, height: 320, fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 85 }).toFile(path.join(root, image.thumbnail));
  }
  const expected = new Set(images.map(image => path.basename(image.thumbnail)));
  for (const file of fs.readdirSync(thumbnailDirectory)) {
    if (/^\d+-[a-z0-9-]+\.jpg$/.test(file) && !expected.has(file)) fs.unlinkSync(path.join(thumbnailDirectory, file));
  }
  const rows = [];
  for (let index = 0; index < images.length; index += 4) {
    const cells = images.slice(index, index + 4).map(image =>
      `<td align="center" width="25%"><a href="${image.image}"><img src="${image.thumbnail}" alt="${escape(image.name)}" width="220"></a><br><sub>${escape(image.name)}</sub></td>`);
    while (cells.length < 4) cells.push('<td></td>');
    rows.push(`<tr>\n${cells.join('\n')}\n</tr>`);
  }
  const first = images[0];
  const section = `<!-- gallery:start -->\n## Examples\n\n[![${first.name} wallpaper](${first.image})](${first.image})\n\n### All wallpapers\n\nClick any image to open its full-resolution file.\n\n<table>\n${rows.join('\n')}\n</table>\n<!-- gallery:end -->`;
  const readme = path.join(root, 'README.md');
  const content = fs.readFileSync(readme, 'utf8');
  if (!/<!-- gallery:start -->[\s\S]*?<!-- gallery:end -->/.test(content)) throw Error('README gallery markers are missing');
  fs.writeFileSync(readme, content.replace(/<!-- gallery:start -->[\s\S]*?<!-- gallery:end -->/, () => section));
}

module.exports = { writeGallery };
if (require.main === module) {
  const root = path.join(__dirname, '..');
  const names = [...fs.readFileSync(path.join(root, 'source.md'), 'utf8').matchAll(/^## (.+)$/gm)].map(match => match[1]);
  writeGallery(names, root).then(() => console.log(`Updated README grid for ${names.length} wallpapers.`))
    .catch(error => { console.error(error.message); process.exitCode = 1; });
}

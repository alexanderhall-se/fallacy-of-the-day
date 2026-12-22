const fs = require('node:fs');
const path = require('node:path');

function writeGallery(entries, root = path.join(__dirname, '..')) {
  const slides = entries.map((entry, index) => {
    const name = typeof entry === 'string' ? entry : entry.name;
    const stem = `${String(index + 1).padStart(2, '0')}-${name.replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-')}`;
    return { name, image: `${stem}.png`, page: `${stem}.md` };
  });
  if (!slides.length) throw Error('Cannot build an empty gallery');
  const directory = path.join(root, 'gallery');
  fs.mkdirSync(directory, { recursive: true });
  for (let index = 0; index < slides.length; index++) {
    const slide = slides[index];
    const previous = slides[(index + slides.length - 1) % slides.length];
    const next = slides[(index + 1) % slides.length];
    const navigation = `[← Previous](${previous.page}) · **${index + 1} / ${slides.length}** · [Next →](${next.page}) · [Back to README](../README.md)`;
    const content = `# ${slide.name}\n\n${navigation}\n\n[![${slide.name} wallpaper](../wallpapers/${slide.image})](../wallpapers/${slide.image})\n\n${navigation}\n\nClick the image to open the full-resolution wallpaper.\n`;
    fs.writeFileSync(path.join(directory, slide.page), content);
  }
  // Clean only old gallery Markdown pages created by this generator.
  const expected = new Set(slides.map(slide => slide.page));
  for (const file of fs.readdirSync(directory)) {
    if (/^\d+-[a-z0-9-]+\.md$/.test(file) && !expected.has(file)) fs.unlinkSync(path.join(directory, file));
  }
  const first = slides[0];
  const last = slides.at(-1);
  const next = slides[slides.length > 1 ? 1 : 0];
  const section = `<!-- gallery:start -->\n[![${first.name} wallpaper](wallpapers/${first.image})](gallery/${first.page})\n\n[← Previous](gallery/${last.page}) · **1 / ${slides.length}** · [Next →](gallery/${next.page}) · [Browse the collection](gallery/${first.page})\n\nClick the image to browse individual wallpapers. Use the arrow links above or below each image to move through the collection.\n\n<details>\n<summary>Show all ${slides.length} wallpapers</summary>\n\n![Collection overview](collection-preview.png)\n\n</details>\n<!-- gallery:end -->`;
  const readme = path.join(root, 'README.md');
  const content = fs.readFileSync(readme, 'utf8');
  if (!/<!-- gallery:start -->[\s\S]*?<!-- gallery:end -->/.test(content)) throw Error('README gallery markers are missing');
  fs.writeFileSync(readme, content.replace(/<!-- gallery:start -->[\s\S]*?<!-- gallery:end -->/, () => section));
}

module.exports = { writeGallery };
if (require.main === module) {
  const root = path.join(__dirname, '..');
  const names = [...fs.readFileSync(path.join(root, 'source.md'), 'utf8').matchAll(/^## (.+)$/gm)].map(match => match[1]);
  writeGallery(names, root);
  console.log(`Updated gallery for ${names.length} wallpapers.`);
}

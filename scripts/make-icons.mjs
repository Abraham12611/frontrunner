// Logo mark, favicon and apple-touch icon from the card-back "F" emblem.
import sharp from 'sharp';
const src = 'assets/raw/card-back.png';
const box = { left: 124, top: 356, width: 520, height: 440 };
const crop = await sharp(src).extract(box).png().toBuffer();
// rounded-square tile on night background for small sizes
const tile = async (size, out) => {
  const inner = await sharp(crop).resize(Math.round(size * 0.92), Math.round(size * 0.78), { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  const r = Math.round(size * 0.22);
  const mask = Buffer.from(`<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${r}" ry="${r}" fill="#fff"/></svg>`);
  await sharp({ create: { width: size, height: size, channels: 4, background: '#140b2e' } })
    .composite([{ input: inner, gravity: 'center' }, { input: mask, blend: 'dest-in' }])
    .png().toFile(out);
};
await sharp(crop).resize(256, 256, { fit: 'cover' }).webp({ quality: 92 }).toFile('web/public/art/logo-mark.webp');
await tile(64, 'web/public/favicon.png');
await tile(180, 'web/public/apple-touch-icon.png');
await tile(512, 'web/public/icon-512.png');
await sharp(crop).png().toFile('assets/raw/_logo.png');
console.log('ok');

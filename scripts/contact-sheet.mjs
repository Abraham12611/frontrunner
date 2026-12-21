import sharp from 'sharp'; import fs from 'fs';
const d = 'web/public/art/';
const names = fs.readdirSync(d).filter(f => !f.startsWith('bg-') && f !== 'og.webp' && f !== 'trump.webp');
const T = 160, cols = 8, rows = Math.ceil(names.length / cols);
const comps = [];
for (let i = 0; i < names.length; i++) {
  const b = await sharp(d + names[i]).resize(T - 10, T - 10, { fit: 'inside' }).png().toBuffer();
  comps.push({ input: b, left: (i % cols) * T + 5, top: Math.floor(i / cols) * T + 5 });
}
await sharp({ create: { width: cols * T, height: rows * T, channels: 3, background: '#1a1030' } }).composite(comps).png().toFile('assets/raw/_sheet.png');
console.log(names.join(','));

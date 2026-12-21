// Chroma-key, slice and export Fish-generated art to web/public/art. Run: node scripts/process-assets.mjs
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const RAW = 'assets/raw';
const OUT = 'web/public/art';
fs.mkdirSync(OUT, { recursive: true });

// score: how "key-like" a pixel is, 0..255. alpha ramps from lo to hi.
const KEYS = {
  magenta: (r, g, b) => Math.min(r, b) - g,
  green: (r, g, b) => g - Math.max(r, b),
};

async function key(input, mode) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const f = KEYS[mode];
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const s = f(r, g, b);
    const a = s >= 150 ? 0 : s <= 60 ? 255 : Math.round(255 * (1 - (s - 60) / 90));
    data[i + 3] = a;
    if (a > 0 && s > 10) {
      // despill: pull key channel back toward neutral
      if (mode === 'magenta') { const m = Math.max(g, 0) + 20; data[i] = Math.min(r, Math.max(m, r - s * 0.8)); data[i + 2] = Math.min(b, Math.max(m, b - s * 0.8)); }
      else { data[i + 1] = Math.min(g, Math.max(r, b) + 10); }
    }
  }
  return sharp(data, { raw: info });
}

// Remove a smooth, non-key background by flood-filling from the border, following the local gradient.
async function flood(input, tol = 9) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const seen = new Uint8Array(w * h);
  const q = [];
  const push = (x, y) => { const i = y * w + x; if (!seen[i]) { seen[i] = 1; q.push(i); } };
  for (let x = 0; x < w; x++) { push(x, 0); push(x, h - 1); }
  for (let y = 0; y < h; y++) { push(0, y); push(w - 1, y); }
  const diff = (a, b) => Math.max(Math.abs(data[a * 4] - data[b * 4]), Math.abs(data[a * 4 + 1] - data[b * 4 + 1]), Math.abs(data[a * 4 + 2] - data[b * 4 + 2]));
  for (let k = 0; k < q.length; k++) {
    const i = q[k]; const x = i % w, y = (i / w) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx;
      if (!seen[j] && diff(i, j) <= tol) { seen[j] = 1; q.push(j); }
    }
  }
  for (const i of q) data[i * 4 + 3] = 0;
  // soften: pixels adjacent to removed area get half alpha
  const out = Buffer.from(data);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    if (data[i * 4 + 3] && (!data[(i - 1) * 4 + 3] || !data[(i + 1) * 4 + 3] || !data[(i - w) * 4 + 3] || !data[(i + w) * 4 + 3])) out[i * 4 + 3] = 150;
  }
  return sharp(out, { raw: info });
}

async function save(img, name, { width, trim = true, quality = 90 } = {}) {
  let p = img;
  if (trim) p = sharp(await p.png().toBuffer()).trim({ threshold: 1 });
  if (width) p = p.resize({ width, withoutEnlargement: true });
  await p.webp({ quality, alphaQuality: 95 }).toFile(path.join(OUT, name + '.webp'));
  console.log('ok', name);
}

async function single(file, name, mode, opts) {
  await save(await key(path.join(RAW, file), mode), name, opts);
}

async function grid(file, names, cols, rows, mode, opts) {
  const meta = await sharp(path.join(RAW, file)).metadata();
  const cw = Math.floor(meta.width / cols), ch = Math.floor(meta.height / rows);
  for (let i = 0; i < names.length; i++) {
    const c = i % cols, r = Math.floor(i / cols);
    const cell = await sharp(path.join(RAW, file)).extract({ left: c * cw, top: r * ch, width: cw, height: ch }).png().toBuffer();
    await save(opts.flood ? await flood(cell) : await key(cell, mode), names[i], opts);
  }
}

const bg = async (file, name, width = 1920) => sharp(path.join(RAW, file)).resize({ width, withoutEnlargement: true }).webp({ quality: 82 }).toFile(path.join(OUT, name + '.webp')).then(() => console.log('ok', name));

await single('btn-primary.png', 'btn-primary', 'magenta', { width: 640 });
await single('btn-long.png', 'btn-long', 'magenta', { width: 640 });
await single('btn-short.png', 'btn-short', 'green', { width: 640 });
await single('btn-lock.png', 'btn-lock', 'magenta', { width: 640 });
await single('card-back.png', 'card-back', 'magenta', { width: 720 });
await single('card-frame.png', 'card-frame', 'magenta', { width: 720 });
await single('pack.png', 'pack', 'green', { width: 720 });
await single('coin-trump.png', 'coin-trump', 'magenta', { width: 256 });
await grid('coins-1.png', ['sol', 'btc', 'eth', 'bnb', 'xrp', 'doge', 'hype', 'sui'], 4, 2, 'magenta', { width: 256, flood: true });
await grid('coins-2.png', ['bonk', 'wif', 'pepe', 'fartcoin', 'popcat', 'pengu', 'trump-unused', 'jup'], 4, 2, 'magenta', { width: 256, flood: true });
await grid('icons-sheet.png', ['crown', 'trophy', 'chest', 'padlock', 'bolt', 'coins', 'flip', 'rocket', 'cards'], 3, 3, 'magenta', { width: 256, flood: true });
await grid('avatars-sheet.png', ['dave', 'wendy', 'sniper', 'hedger'], 2, 2, 'magenta', { width: 512 });
for (const n of ['hero', 'draft', 'battle', 'win', 'loss']) await bg('bg-' + n + '.png', 'bg-' + n);
await bg('og.png', 'og', 1200);
fs.copyFileSync(path.join(OUT, 'coin-trump.webp'), path.join(OUT, 'trump.webp'));
fs.rmSync(path.join(OUT, 'trump-unused.webp'), { force: true });

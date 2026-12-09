// Reduz imagens (jpg/png/webp, qualquer conteúdo) para no máximo 512px, mantendo o formato real.
// Uso: node reduzir.mjs <entrada> <saída>
import sharp from 'sharp';
const [, , inp, out] = process.argv;
const img = sharp(inp, { failOn: 'none' });
const m = await img.metadata();
if (Math.max(m.width, m.height) <= 512) { await (await import('fs/promises')).copyFile(inp, out); process.exit(0); }
let p = img.resize({ width: 512, height: 512, fit: 'inside' });
p = m.format === 'webp' ? p.webp({ quality: 82 }) : m.format === 'png' ? p.png() : p.jpeg({ quality: 82, mozjpeg: true });
await p.toFile(out);

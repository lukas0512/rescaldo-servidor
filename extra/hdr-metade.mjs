// Reduz um céu .hdr (Radiance RGBE) pela metade em cada lado, para celular.
// uso: node hdr-metade.mjs entrada.hdr saida.hdr
import { readFileSync, writeFileSync } from 'node:fs';

const [, , ent, sai] = process.argv;
const b = readFileSync(ent);
let p = 0;
const linha = () => { const i = b.indexOf(10, p); const s = b.toString('latin1', p, i); p = i + 1; return s; };
let l;
while ((l = linha()) !== '') { /* cabeçalho */ }
const m = /-Y (\d+) \+X (\d+)/.exec(linha());
if (!m) throw new Error('orientação não suportada');
const H = +m[1], W = +m[2];
const px = new Float32Array(W * H * 3);
const sc = new Uint8Array(W * 4);
for (let y = 0; y < H; y++) {
  if (b[p] === 2 && b[p + 1] === 2 && ((b[p + 2] << 8) | b[p + 3]) === W) {
    p += 4;
    for (let c = 0; c < 4; c++) {
      let x = 0;
      while (x < W) {
        let n = b[p++];
        if (n > 128) { n -= 128; const v = b[p++]; while (n--) sc[(x++) * 4 + c] = v; }
        else { while (n--) sc[(x++) * 4 + c] = b[p++]; }
      }
    }
  } else { b.copy(sc, 0, p, p + W * 4); p += W * 4; }
  for (let x = 0; x < W; x++) {
    const e = sc[x * 4 + 3], f = e ? Math.pow(2, e - 136) : 0, o = (y * W + x) * 3;
    px[o] = sc[x * 4] * f; px[o + 1] = sc[x * 4 + 1] * f; px[o + 2] = sc[x * 4 + 2] * f;
  }
}
const w = W >> 1, h = H >> 1;
const out = Buffer.alloc(w * h * 4);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const rgb = [0, 0, 0];
  for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    const o = ((2 * y + dy) * W + 2 * x + dx) * 3;
    rgb[0] += px[o] / 4; rgb[1] += px[o + 1] / 4; rgb[2] += px[o + 2] / 4;
  }
  const mx = Math.max(...rgb), q = (y * w + x) * 4;
  if (mx < 1e-32) continue;
  const e = Math.ceil(Math.log2(mx) + 1e-9), f = 256 / Math.pow(2, e);
  out[q] = Math.min(255, rgb[0] * f); out[q + 1] = Math.min(255, rgb[1] * f); out[q + 2] = Math.min(255, rgb[2] * f); out[q + 3] = e + 128;
}
writeFileSync(sai, Buffer.concat([Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${h} +X ${w}\n`, 'latin1'), out]));

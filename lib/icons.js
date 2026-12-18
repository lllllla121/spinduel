// App icons for the installable app. Drawn once at startup (a 6-colour spinning wheel) and encoded as PNG,
// so the repo needs no image files.
const zlib = require('zlib');

const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = (buf) => { let c = -1; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const BG = hex('#0d0c22');
const SLICES = ['#ff4fd8', '#7c5cff', '#29e3ff', '#ffd23f', '#3dff9a', '#ff6b3d'].map(hex);
const RING_A = hex('#ff4fd8'), RING_B = hex('#29e3ff');

// colour of one point in a 1x1 square (0..1 coordinates)
function colorAt(x, y) {
  const dx = x - 0.5, dy = y - 0.5, r = Math.hypot(dx, dy);
  if (r < 0.072) return [10, 10, 24];            // hub
  if (r < 0.101) return [255, 255, 255];         // hub ring
  if (r < 0.375) {                               // slices, first one starting at 12 o'clock
    let a = Math.atan2(dx, -dy); if (a < 0) a += Math.PI * 2;
    return SLICES[Math.floor(a / (Math.PI / 3)) % 6];
  }
  if (r > 0.395 && r < 0.443) {                  // outer ring with a pink→cyan gradient
    const t = Math.min(1, Math.max(0, (x + y) / 2));
    return RING_A.map((v, i) => Math.round(v + (RING_B[i] - v) * t));
  }
  return BG;
}

function png(size) {
  const S = 3; // 3x3 samples per pixel for smooth edges
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let py = 0; py < size; py++) {
    const row = py * (size * 3 + 1);
    raw[row] = 0;
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0;
      for (let sy = 0; sy < S; sy++) for (let sx = 0; sx < S; sx++) {
        const c = colorAt((px + (sx + 0.5) / S) / size, (py + (sy + 0.5) / S) / size);
        r += c[0]; g += c[1]; b += c[2];
      }
      const o = row + 1 + px * 3;
      raw[o] = Math.round(r / (S * S)); raw[o + 1] = Math.round(g / (S * S)); raw[o + 2] = Math.round(b / (S * S));
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0; // 8-bit RGB
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

module.exports = { '/icon-512.png': png(512), '/icon-192.png': png(192), '/apple-touch-icon.png': png(180) };

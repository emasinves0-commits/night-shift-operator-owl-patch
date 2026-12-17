// Night Shift Operator — retro-futuristic mission patch.
// One autonomous operator, drawn as a headset-wearing owl: one eye is the
// crescent moon, the other is a clock stopped at 03:00. Pure Node builtins,
// deterministic, no network, no assets. Writes a 1024x1024 PNG.
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";

const W = 1024;
const SS = 2; // supersample factor, box-downsampled for clean edges
const SW = W * SS;

type RGB = [number, number, number];
const INK: RGB = [8, 14, 32];
const NAVY: RGB = [10, 22, 48];
const CREAM: RGB = [247, 231, 196];
const AMBER: RGB = [255, 176, 32];
const RED: RGB = [224, 64, 48];
const TEAL: RGB = [18, 138, 138];

const buf = new Uint8Array(SW * SW * 3);

function put(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= SW || y >= SW) return;
  const i = (y * SW + x) * 3;
  buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
}

// Paint every supersampled pixel whose centre (in 1024-space) passes `inside`.
function paint(inside: (x: number, y: number) => boolean, c: RGB,
               x0 = 0, y0 = 0, x1 = W, y1 = W): void {
  const sx0 = Math.max(0, Math.floor(x0 * SS)), sx1 = Math.min(SW, Math.ceil(x1 * SS));
  const sy0 = Math.max(0, Math.floor(y0 * SS)), sy1 = Math.min(SW, Math.ceil(y1 * SS));
  for (let sy = sy0; sy < sy1; sy++) {
    const y = (sy + 0.5) / SS;
    for (let sx = sx0; sx < sx1; sx++) {
      if (inside((sx + 0.5) / SS, y)) put(sx, sy, c);
    }
  }
}

const circle = (cx: number, cy: number, r: number) =>
  (x: number, y: number) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r;

const ellipse = (cx: number, cy: number, rx: number, ry: number) =>
  (x: number, y: number) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;

// Elliptical ring (orbit swoosh / headset band sector).
function ellipseRing(cx: number, cy: number, rx: number, ry: number, w: number,
                     a0 = -Math.PI, a1 = Math.PI) {
  return (x: number, y: number) => {
    const dx = x - cx, dy = y - cy;
    const q = Math.sqrt((dx / rx) ** 2 + (dy / ry) ** 2);
    if (Math.abs(q - 1) * Math.min(rx, ry) > w / 2) return false;
    const a = Math.atan2(dy / ry, dx / rx);
    return a >= a0 && a <= a1;
  };
}

function roundRect(x0: number, y0: number, x1: number, y1: number, r: number) {
  return (x: number, y: number) => {
    if (x < x0 || x > x1 || y < y0 || y > y1) return false;
    const cx = Math.max(x0 + r, Math.min(x1 - r, x));
    const cy = Math.max(y0 + r, Math.min(y1 - r, y));
    return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
  };
}

function polygon(pts: [number, number][]) {
  return (x: number, y: number) => {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
        inside = !inside;
    }
    return inside;
  };
}

// Thick line segment with round caps.
function segment(x0: number, y0: number, x1: number, y1: number, w: number) {
  const dx = x1 - x0, dy = y1 - y0, len2 = dx * dx + dy * dy;
  return (x: number, y: number) => {
    const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / len2));
    const px = x0 + t * dx, py = y0 + t * dy;
    return (x - px) ** 2 + (y - py) ** 2 <= (w / 2) ** 2;
  };
}

function star(cx: number, cy: number, r: number): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.3;
    pts.push([cx + rad * Math.cos(a), cy + rad * Math.sin(a)]);
  }
  return pts;
}

// 5x7 block glyphs for the patch lettering (chunky screen-print style).
const GLYPHS: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
};

// Lettering set along an arc, each glyph rotated to the tangent.
function arcText(text: string, cx: number, cy: number, radius: number,
                 a0deg: number, a1deg: number, cell: number, c: RGB,
                 flip: boolean): void {
  const n = text.length;
  for (let i = 0; i < n; i++) {
    const glyph = GLYPHS[text[i]];
    if (!glyph) continue;
    const t = n > 1 ? i / (n - 1) : 0.5;
    const a = ((a0deg + (a1deg - a0deg) * t) * Math.PI) / 180;
    const gx = cx + radius * Math.cos(a), gy = cy + radius * Math.sin(a);
    // Glyph axes: u = reading direction (tangent), v = glyph down.
    const rot = a + (flip ? -Math.PI / 2 : Math.PI / 2);
    const ux = Math.cos(rot), uy = Math.sin(rot);
    const vx = -uy, vy = ux;
    const half = 4.2 * cell;
    paint((x, y) => {
      const dx = x - gx, dy = y - gy;
      const u = dx * ux + dy * uy, v = dx * vx + dy * vy;
      const col = Math.floor(u / cell + 2.5), row = Math.floor(v / cell + 3.5);
      if (col < 0 || col > 4 || row < 0 || row > 6) return false;
      return glyph[row][col] === "#";
    }, c, gx - half, gy - half, gx + half, gy + half);
  }
}

function draw(): void {
  paint(() => true, INK);
  // Patch rings: red rim, cream stitch band, midnight field.
  paint(circle(512, 512, 480), RED, 32, 32, 992, 992);
  paint(circle(512, 512, 454), CREAM, 58, 58, 966, 966);
  paint(circle(512, 512, 426), NAVY, 86, 86, 938, 938);
  // Stitch dots on the field edge.
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const x = 512 + 437 * Math.cos(a), y = 512 + 437 * Math.sin(a);
    paint(circle(x, y, 4), CREAM, x - 6, y - 6, x + 6, y + 6);
  }
  // Orbit ring behind the operator.
  paint(ellipseRing(512, 495, 347, 165, 12), AMBER, 150, 315, 874, 675);
  paint(polygon(star(205, 655, 19)), CREAM, 184, 634, 226, 676);
  paint(polygon(star(819, 655, 19)), CREAM, 798, 634, 840, 676);
  // Owl head and ear tufts.
  paint(ellipse(512, 515, 240, 260), CREAM, 272, 255, 752, 775);
  paint(polygon([[315, 340], [285, 235], [420, 285]]), CREAM, 280, 230, 425, 345);
  paint(polygon([[709, 340], [739, 235], [604, 285]]), CREAM, 600, 230, 745, 345);
  // Headset: band, ear cups, microphone boom.
  paint(ellipseRing(512, 485, 250, 250, 30, -Math.PI * 0.98, -Math.PI * 0.02),
        RED, 240, 220, 784, 500);
  paint(roundRect(248, 440, 312, 590, 30), RED, 248, 440, 312, 590);
  paint(roundRect(712, 440, 776, 590, 30), RED, 712, 440, 776, 590);
  paint(segment(745, 575, 640, 640, 16), RED, 630, 565, 755, 650);
  paint(segment(640, 640, 575, 625, 16), RED, 565, 615, 650, 650);
  paint(circle(575, 625, 17), AMBER, 555, 605, 595, 645);
  // Eyes: navy discs; left holds the crescent, right a 03:00 clock.
  paint(ellipse(417, 442, 95, 102), NAVY, 322, 340, 512, 545);
  paint(ellipse(607, 442, 95, 102), NAVY, 512, 340, 702, 545);
  const moon = circle(417, 435, 57), bite = circle(445, 420, 47);
  paint((x, y) => moon(x, y) && !bite(x, y), AMBER, 355, 373, 480, 498);
  paint(circle(607, 435, 57), AMBER, 545, 373, 670, 498);
  paint(segment(607, 435, 607, 392, 12), INK, 595, 385, 620, 445);
  paint(segment(607, 435, 646, 435, 12), INK, 600, 423, 655, 447);
  paint(circle(607, 435, 12), INK, 593, 421, 621, 449);
  // Beak.
  paint(polygon([[512, 500], [560, 552], [512, 625], [464, 552]]), RED,
        460, 495, 565, 630);
  // Chest console: three status lamps over a shift bar.
  paint(roundRect(402, 655, 622, 755, 26), TEAL, 402, 655, 622, 755);
  const lamps: RGB[] = [AMBER, CREAM, RED];
  lamps.forEach((c, i) => {
    const x = 452 + i * 60;
    paint(circle(x, 698, 16), c, x - 18, 680, x + 18, 716);
  });
  paint(roundRect(442, 728, 582, 743, 7), CREAM, 442, 728, 582, 743);
  // Lettering.
  arcText("NIGHT SHIFT", 512, 512, 378, -141, -39, 8.4, CREAM, false);
  arcText("AUTONOMOUS OPERATOR", 512, 512, 378, 141, 39, 6.1, AMBER, true);
}

// --- PNG encoding (zlib + CRC32, no dependencies) ---
const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++)
    c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

function encodePng(): Uint8Array {
  // Box-downsample SSxSS -> 1024x1024, prepend filter byte 0 per row.
  const raw = new Uint8Array(W * (1 + W * 3));
  for (let y = 0; y < W; y++) {
    const rowStart = y * (1 + W * 3);
    raw[rowStart] = 0;
    for (let x = 0; x < W; x++) {
      let r = 0, g = 0, b = 0;
      for (let dy = 0; dy < SS; dy++)
        for (let dx = 0; dx < SS; dx++) {
          const i = ((y * SS + dy) * SW + x * SS + dx) * 3;
          r += buf[i]; g += buf[i + 1]; b += buf[i + 2];
        }
      const o = rowStart + 1 + x * 3, n = SS * SS;
      raw[o] = Math.round(r / n); raw[o + 1] = Math.round(g / n);
      raw[o + 2] = Math.round(b / n);
    }
  }
  const ihdr = new Uint8Array(13);
  const hv = new DataView(ihdr.buffer);
  hv.setUint32(0, W); hv.setUint32(4, W);
  ihdr[8] = 8; ihdr[9] = 2; // 8-bit truecolour
  const parts = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", new Uint8Array(0)),
  ];
  const total = parts.reduce((s, p) => s + p.length, 0);
  const png = new Uint8Array(total);
  let off = 0;
  for (const p of parts) { png.set(p, off); off += p.length; }
  return png;
}

draw();
const png = encodePng();
try {
  mkdirSync("/output", { recursive: true });
  writeFileSync("/output/entry.png", png);
} catch {
  writeFileSync("entry.png", png);
}
console.log(`wrote entry.png ${png.length} bytes`);

import { LEFT, BAY, PIER, POST, RIGHT, TOP, TOPF, bayX, bayC, hi, size } from "./scene-layout.mjs";
export { hi, size, codex } from "./scene-layout.mjs";

// onlinesourdough.com · Walk-In Counter · Fable light (Council Round 24)
// The locked scene of scene.mjs (same exports, same geometry, same crops, same goods and actors) lifted into the
// craft of resources/hero-fable.mjs: a painterly room without cartoon outlines, two tall arched windows with
// slanting golden light, a brick oven with a voussoir arch and live fire, moonlight, lamp pools and firelight in
// the evening, all printed through the same 45 warm inks and 4×4 ordered dither. Pure ES module, no DOM, no images.
// Built beside scene.mjs so the two can be compared; the kit, goods and case painters below are the locked ones.

const VARIANT = "N";

// ───────────────────────────────────────────────────────────── kit (Neon 2× Scene Up)
// Native 2× fine-grid pixel buffer (1104 × 630), warm production-art palette, 2× materials,
// hand-crafted 2× bakery props, Gustav, brick oven, and soft warm lofi light pass.

const hex = (value) => parseInt(value.slice(1), 16);

function noise(x, y, seed = 0) {
  let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 2147483647);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

const EMIS = 1, FLAT = 2, EMIS_SOFT = 3, EMIS_HOT = 4; // 3: dim emitter (night sky), 4: hot emitter (bulbs, moon)

function makeBuffer(data, w, h) {
  let ox = 0, oy = 0;
  const zb = new Uint8Array(w * h), mb = new Uint8Array(w * h);
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const b = {
    w, h, d: data, zb, mb, z: 0, m: 0,
    clear() { data.fill(0); zb.fill(0); mb.fill(0); },
    depth(z, fn, m = 0) { const z0 = b.z, m0 = b.m; b.z = z; b.m = m; try { fn(); } finally { b.z = z0; b.m = m0; } },
    at(dx, dy, fn) { const px0 = ox, py0 = oy; ox += dx; oy += dy; try { fn(); } finally { ox = px0; oy = py0; } },
    get(x, y) {
      x = Math.round(x + ox); y = Math.round(y + oy);
      if (!inside(x, y)) return -1;
      const i = (y * w + x) * 4;
      return data[i + 3] === 0 ? -1 : (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
    },
    px(x, y, color, alpha = 1) {
      x = Math.round(x + ox); y = Math.round(y + oy);
      if (!inside(x, y) || alpha <= 0) return;
      const i = (y * w + x) * 4;
      const r = (color >> 16) & 255, g = (color >> 8) & 255, bl = color & 255;
      if (alpha >= 1 || data[i + 3] === 0) {
        data[i] = r; data[i + 1] = g; data[i + 2] = bl;
        data[i + 3] = alpha >= 1 ? 255 : Math.round(alpha * 255);
        if (b.m !== FLAT) { zb[y * w + x] = b.z; mb[y * w + x] = b.m; }
        return;
      }
      data[i] += (r - data[i]) * alpha;
      data[i + 1] += (g - data[i + 1]) * alpha;
      data[i + 2] += (bl - data[i + 2]) * alpha;
    },
    rect(x, y, rw, rh, color, alpha = 1) {
      x = Math.round(x); y = Math.round(y); rw = Math.round(rw); rh = Math.round(rh);
      for (let j = y; j < y + rh; j++) for (let i = x; i < x + rw; i++) b.px(i, j, color, alpha);
    },
    rrect(x, y, rw, rh, color, alpha = 1) {
      x = Math.round(x); y = Math.round(y); rw = Math.round(rw); rh = Math.round(rh);
      if (rw < 3 || rh < 3) { b.rect(x, y, rw, rh, color, alpha); return; }
      b.rect(x + 1, y, rw - 2, 1, color, alpha);
      b.rect(x, y + 1, rw, rh - 2, color, alpha);
      b.rect(x + 1, y + rh - 1, rw - 2, 1, color, alpha);
    },
    tint(x, y, color, alpha) {
      x = Math.round(x + ox); y = Math.round(y + oy);
      if (!inside(x, y) || alpha <= 0) return;
      const i = (y * w + x) * 4;
      if (data[i + 3] === 0) return;
      data[i] += (((color >> 16) & 255) - data[i]) * alpha;
      data[i + 1] += (((color >> 8) & 255) - data[i + 1]) * alpha;
      data[i + 2] += ((color & 255) - data[i + 2]) * alpha;
    },
    tintRect(x, y, rw, rh, color, alpha) {
      x = Math.round(x); y = Math.round(y); rw = Math.round(rw); rh = Math.round(rh);
      for (let j = y; j < y + rh; j++) for (let i = x; i < x + rw; i++) b.tint(i, j, color, alpha);
    },
    /** Soft 2-step warm ambient shadow directly under a prop. */
    shadow(x, y, rw, rh = 3, strength = 0.28) {
      b.tintRect(x, y, rw, 1, ink.out, strength);
      if (rh > 1) b.tintRect(x + 1, y + 1, Math.max(1, rw - 1), 1, ink.out, strength * 0.58);
      if (rh > 2) b.tintRect(x + 2, y + 2, Math.max(1, rw - 2), rh - 2, ink.out, strength * 0.28);
    },
    disc(cx, cy, rx, ry, color, alpha = 1) {
      const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx), y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1.02) b.px(x, y, color, alpha);
      }
    },
    sprite(rows, palette, x, y, flip = false) {
      for (let j = 0; j < rows.length; j++) {
        const row = rows[j];
        for (let i = 0; i < row.length; i++) {
          const color = palette[row[i]];
          if (color === undefined) continue;
          b.px(x + (flip ? row.length - 1 - i : i), y + j, color);
        }
      }
    },
    line(x0, y0, x1, y1, color, alpha = 1) {
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
      for (let i = 0; i <= steps; i++) {
        b.px(Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), color, alpha);
      }
    },
    frame(x, y, rw, rh, color, alpha = 1) {
      b.rect(x, y, rw, 1, color, alpha); b.rect(x, y + rh - 1, rw, 1, color, alpha);
      b.rect(x, y, 1, rh, color, alpha); b.rect(x + rw - 1, y, 1, rh, color, alpha);
    },
  };
  return b;
}

const paletteOf = (colors) => Object.fromEntries(Object.entries(colors).map(([k, v]) => [k, hex(v)]));

// Warm bakery palette + expanded 4-step production-art ramps & warm espresso outlines
const ink = {
  page: hex("#f8f2e8"), pageDark: hex("#18120e"), espresso: hex("#2b1b12"),
  out: hex("#2e1a10"), outWarm: hex("#492817"), outSoft: hex("#5f3720"),
  wall: hex("#f2e6d4"), wallTop: hex("#f6ecdc"), wallShade: hex("#e9dac2"), wallLine: hex("#d8c4a8"), wallRail: hex("#ccb596"), wallLight: hex("#fcf6e8"),
  deep: hex("#302018"), walnut: hex("#3c2418"), dark: hex("#543018"), shade: hex("#6c3c24"), wood: hex("#844824"),
  mid: hex("#9c5a34"), warm: hex("#b46c3c"), top: hex("#bd7e4d"), pale: hex("#cf9562"), lip: hex("#e2b481"),
  woodHi: hex("#ecc596"), woodDeep: hex("#472615"),
  floor: hex("#c9a27a"), floorSeam: hex("#9e744e"), floorLight: hex("#d8b68f"), floorDark: hex("#b88e66"),
  paper: hex("#fcf0e4"), card: hex("#fffaf0"), cream: hex("#f1e2c6"), flour: hex("#e2c8a2"), tan: hex("#c8aa84"),
  leather: hex("#c8692a"), leatherDark: hex("#a85418"), leatherDeep: hex("#8a4a2c"), leatherLight: hex("#dc8a48"),
  orange: hex("#e4843c"), ember: hex("#f0a25a"), fire: hex("#f8d294"), fireCore: hex("#fff2cf"),
  blue: hex("#6ca8d8"), blueDark: hex("#4f86b8"), blueDeep: hex("#36618a"), bluePale: hex("#cfe0ee"), sky: hex("#dfe9ee"),
  steel: hex("#9c9c9c"), steelLight: hex("#c8c6c0"), char: hex("#2f2a27"), charLight: hex("#4f4842"), charMid: hex("#3d3632"),
  slateDark: hex("#25303b"), slate: hex("#394857"), slateMid: hex("#4f6377"), slateLight: hex("#748a9f"), screenGlow: hex("#cbe4f4"),
  brick0: hex("#7d3f22"), brickDark: hex("#93502e"), brick: hex("#a8623a"), brickLight: hex("#bc764c"), brickHi: hex("#ce895c"),
  mortar: hex("#d5b696"), mortarDark: hex("#bd9e7e"), mortarLight: hex("#e3cab0"),
  leaf: hex("#5c6b3a"), leafLight: hex("#858e49"), leafHi: hex("#a4aa5e"), leafDark: hex("#3b4726"), leafOut: hex("#252d16"),
  pot: hex("#b46030"), potLight: hex("#d17c46"), potDark: hex("#864220"), potOut: hex("#492110"),
  claude: hex("#d97757"), night: hex("#1a2532"), nightLight: hex("#2c3c4e"),
  board: hex("#332721"), boardLight: hex("#44362e"), boardEdge: hex("#221914"), chalk: hex("#f1e5d2"),
  cardDark: hex("#281d17"), cardDarkLine: hex("#69462d"), line: hex("#d4bd9f"),
  brass: hex("#d4a45a"), brassLight: hex("#efd08e"), brassHi: hex("#fbf0c6"), brassDark: hex("#8f642c"), brassOut: hex("#462e12"),
  ledGreen: hex("#c6e59a"), ledDim: hex("#8ab86a"),
  crustOut: hex("#452312"), crustDeep: hex("#6d381b"), crustDark: hex("#8f4d25"), crustMid: hex("#b56c36"), crustGold: hex("#d59252"), crustHi: hex("#ecc286"),
  crumb: hex("#f5e3be"), crumbShade: hex("#e1c596"), crumbHole: hex("#c29c68"),
};

// ───────────────────────────────────────────────────────────── 2× materials & helpers

function mixColor(a, b, k) {
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
  const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
  return (Math.round(ar + (br - ar) * k) << 16) | (Math.round(ag + (bg - ag) * k) << 8) | Math.round(ab + (bb - ab) * k);
}

/** Rich 2× lofi wood grain inspired by complete-bake-lofi-v3-transparent.png's workbench. */
function woodGrain2x(b, x0, y0, rw, rh, tone, seed, vertical = false, density = 1) {
  for (let j = 0; j < rh; j++) {
    for (let i = 0; i < rw; i++) {
      const x = x0 + i, y = y0 + j;
      if (b.get(x, y) === -1) continue;
      const u = vertical ? y : x, v = vertical ? x : y;
      // Wide plank bands + fine grain streaks + occasional darker pore flecks.
      const band = noise(Math.floor(u / 28), Math.floor(v / 5), seed + 3);
      const streak = noise(Math.floor((u + v * 2) / 9), Math.floor(v / 2), seed + 11);
      const pore = noise(Math.floor(u / 4), v, seed + 23);
      if (band > 0.62 && streak < 0.36 * density) b.tint(x, y, tone.dark, 0.55);
      else if (band < 0.28 && streak > 1 - 0.32 * density) b.tint(x, y, tone.light, 0.45);
      if (pore > 0.965 && density > 0.7) b.tint(x, y, tone.deep || tone.dark, 0.55);
    }
  }
}

function grain(b, x0, y0, rw, rh, tone, seed, density = 1) {
  woodGrain2x(b, x0, y0, rw, rh, tone, seed, false, density);
}

const tones = {
  front: { base: ink.wood, dark: ink.shade, deep: ink.dark, light: ink.mid },
  top: { base: ink.top, dark: ink.warm, deep: ink.shade, light: ink.pale },
  dark: { base: ink.dark, dark: ink.walnut, deep: ink.out, light: ink.shade },
  frame: { base: ink.mid, dark: ink.wood, deep: ink.shade, light: ink.warm },
};

function archInset(row, width, maxRadius = 20) {
  const radius = Math.min(maxRadius, width / 2);
  if (row >= radius) return 0;
  const dy = radius - row - 0.5;
  return Math.round(radius - Math.sqrt(Math.max(0, radius * radius - dy * dy)));
}

/** The onlinesourdough boule mark, 10×7 logical pixels (drawn crisply at 2× when needed). */
const bouleMark = [
  "0001111000",
  "0111111110",
  "1110110110",
  "1101101101",
  "1111111111",
  "1111111111",
  "0111111110",
];

// ───────────────────────────────────────────────────────────── Fable kit (shared craft with resources/hero-fable.mjs)
// Painterly helpers: smooth value noise, warm form shading on a packed colour, turned forms without
// outlines. Everything the room is rebuilt from (plaster, arched windows, brick oven, pendants).

const fclamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const fsmooth = (a, b, x) => { const t = fclamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = noise(xi, yi, s), b = noise(xi + 1, yi, s), c = noise(xi, yi + 1, s), d = noise(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s, oct = 3) {
  let f = 0, amp = 0.5, tot = 0;
  for (let o = 0; o < oct; o++) { f += vnoise(x, y, s + o * 17) * amp; tot += amp; x *= 2.03; y *= 2.03; amp *= 0.5; }
  return f / tot;
}
/** Form shading: above 1 lifts towards warm white, below 1 sinks towards warm umber (never grey). */
function shd(c, k) {
  let r = (c >> 16) & 255, g = (c >> 8) & 255, bl = c & 255;
  if (k >= 1) { const t = Math.min(1, (k - 1) * 1.6); r += (255 - r) * t; g += (246 - g) * t; bl += (226 - bl) * t; }
  else { const t = Math.min(1, (1 - k) * 1.15); r += (34 - r) * t; g += (16 - g) * t; bl += (10 - bl) * t; }
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl);
}
const UMBER = 0x22100a;
const FK = paletteOf({
  plaster: "#f3e2ca", wains: "#ead5b8", rail: "#f3e4cc", railHi: "#fdf4e4", railLo: "#c6a882",
  oak: "#a8683a", floor: "#c9a27a",
  brickD: "#8a4326", brick: "#a85633", brickL: "#bf6b42", brickH: "#d08355", mortar: "#cfa680", soot: "#2a1710", stone: "#e6d3b4",
  brass: "#c99848", brassLo: "#7d5524", enamel: "#3b2a20", cord: "#2a1810",
});
const SKY_DAY = paletteOf({
  top: "#d6dfd2", mid: "#fbe8bd", low: "#f7c684", sun: "#fff8e0", cloudHi: "#fff5dc", cloudLo: "#efbf94",
  hillFar: "#d3a877", hillFarLo: "#bf8f60", hillNear: "#8c6a3e", hillNearLo: "#6a4c2c",
});
const SKY_NIGHT = paletteOf({
  top: "#0e1520", mid: "#19263a", low: "#2a3c56", cloud: "#3f5876", moon: "#fdf3d8", moonGlow: "#5a7ba0",
  star: "#e6ecea", starDim: "#7fa3c4", hillFar: "#111a27", hillNear: "#090d14", lit: "#f0a25a",
});
/** A turned form lit from the upper left: row by row, no outline. */
function cyl(b, x, y, w, h, c, amt = 0.3, kf = null) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = w > 1 ? ((i + 0.5) / w) * 2 - 1 : 0;
    let k = 1 - u * amt - u * u * amt * 0.45 + amt * 0.12;
    if (kf) k *= kf(i, j, u);
    b.px(x + i, y + j, shd(c, k));
  }
}
function ball(b, cx, cy, rx, ry, c, amt = 0.4) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const nx = (x - cx) / rx, ny = (y - cy) / ry, r2 = nx * nx + ny * ny;
    if (r2 <= 1.02) b.px(x, y, shd(c, 1 + (-nx * 0.5 - ny * 0.78) * amt - r2 * r2 * amt * 0.4));
  }
}
/** Multiplies what is already painted by a form-shading factor: grain, falloff, soft modelling. */
function model(b, x0, y0, w, h, kf) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const c = b.get(x0 + i, y0 + j);
    if (c !== -1) b.tint(x0 + i, y0 + j, shd(c, kf(i, j, x0 + i, y0 + j)), 1);
  }
}

// ───────────────────────────────────────────────────────────── 2× lush potted plant

/** Lush 2× terracotta potted plant modeled after the production art (~24×24 fine px). */
function paintPlant2x(b, cx, baseY, scale = 1) {
  const s = scale;
  // Soft contact shadow
  b.shadow(cx - Math.round(7 * s), baseY + 1, Math.round(14 * s), 2, 0.25);
  // Terracotta pot (tapered, rimmed, 3-tone curved shading + warm outline)
  const pw = Math.round(12 * s), ph = Math.round(9 * s), py = baseY - ph + 1;
  // Rim
  const rw = pw + 4;
  b.rect(cx - (rw >> 1) - 1, py - 1, rw + 2, 4, ink.potOut);
  b.rect(cx - (rw >> 1), py, rw, 2, ink.pot);
  b.rect(cx - (rw >> 1), py, Math.max(3, Math.round(rw * 0.4)), 1, ink.potLight);
  b.rect(cx + (rw >> 1) - 3, py, 3, 2, ink.potDark);
  // Pot body
  for (let j = 2; j < ph; j++) {
    const shrink = Math.floor((j - 1) * 0.35);
    const w = Math.max(4, pw - shrink * 2);
    const x0 = cx - (w >> 1);
    b.px(x0 - 1, py + j, ink.potOut);
    b.px(x0 + w, py + j, ink.potOut);
    b.rect(x0, py + j, w, 1, ink.pot);
    if (j === 2) b.tintRect(x0, py + j, w, 1, ink.potOut, 0.32); // under-rim shadow
    else {
      b.rect(x0 + 1, py + j, Math.max(1, Math.round(w * 0.26)), 1, ink.potLight);
      b.rect(x0 + w - Math.max(2, Math.round(w * 0.28)), py + j, Math.max(2, Math.round(w * 0.28)), 1, ink.potDark);
    }
  }
  b.rect(cx - Math.max(2, (pw - 4) >> 1), baseY + 1, Math.max(4, pw - 4), 1, ink.potOut);

  // Dark soil line
  b.rect(cx - (pw >> 1), py - 1, pw, 1, ink.outWarm);

  // Organic layered 2× leaves (dark outlines + 4-step olive/sage ramp)
  const leaves = [
    // [dx, dy, rx, ry, shade]: drawn back-to-front
    [-6, -7, 4.2, 2.8, 0], [6, -7, 4.2, 2.8, 0], [0, -11, 3.8, 3.8, 0],
    [-8, -4, 3.5, 2.3, 1], [8, -4, 3.5, 2.3, 1], [-4, -10, 3.4, 2.6, 1], [4, -10, 3.4, 2.6, 1],
    [-3, -5, 4.0, 2.8, 2], [4, -5, 3.8, 2.6, 2], [0, -8, 3.5, 2.6, 2],
    [-5, -8, 2.2, 1.5, 3], [2, -11, 2.1, 1.5, 3], [5, -6, 2.0, 1.4, 3], [-1, -6, 2.2, 1.4, 3],
  ];
  const cols = [ink.leafDark, ink.leaf, ink.leafLight, ink.leafHi];
  // Stems
  b.line(cx, py - 1, cx - Math.round(5 * s), py - Math.round(7 * s), ink.leafOut);
  b.line(cx, py - 1, cx + Math.round(5 * s), py - Math.round(7 * s), ink.leafOut);
  b.line(cx, py - 1, cx, py - Math.round(10 * s), ink.leafOut);
  // Outlines first
  for (const [dx, dy, rx, ry, sh] of leaves) {
    if (sh === 3) continue;
    b.disc(cx + dx * s, py + dy * s, rx * s + 0.9, ry * s + 0.9, ink.leafOut);
  }
  // Leaf fills
  for (const [dx, dy, rx, ry, sh] of leaves) {
    b.disc(cx + dx * s, py + dy * s, rx * s, ry * s, cols[sh]);
  }
}

// ───────────────────────────────────────────────────────────── 2× wall fixtures

/** Pinned weather card & blue sticky note modeled directly after content-lofi-v3-transparent.png. */
function paintPinnedNotes(b, x0, y0) {
  b.depth(1, () => b.at(x0, y0, () => {
    // Weather card (36 × 30 fine px)
    b.tintRect(3, 6, 36, 30, ink.out, 0.12); // soft wall drop shadow
    b.rect(0, 4, 36, 30, ink.tan);
    b.rect(1, 5, 34, 28, ink.paper);
    b.rect(1, 5, 34, 1, ink.card);
    b.rect(1, 31, 34, 2, ink.flour);
    b.rect(34, 5, 1, 28, ink.flour);
    // Blue masking tape at top center
    b.rect(15, 0, 6, 7, ink.blueDeep);
    b.rect(16, 1, 4, 5, ink.blue);
    b.rect(16, 1, 4, 1, ink.bluePale);
    // Golden sun + rays on upper right
    b.disc(26, 15, 4.2, 4.2, ink.leatherDark);
    b.disc(26, 15, 3.3, 3.3, ink.orange);
    b.disc(25, 14, 1.8, 1.8, ink.ember);
    for (const [rx, ry, rw, rh] of [[25, 8, 2, 2], [25, 21, 2, 2], [19, 14, 2, 2], [32, 14, 2, 2], [21, 10, 1, 1], [30, 10, 1, 1], [21, 19, 1, 1], [30, 19, 1, 1]]) {
      b.rect(rx, ry, rw, rh, ink.orange);
    }
    // Fluffy blue cloud on lower left (3 tones + outline)
    b.disc(11, 22, 4.5, 3.4, ink.blueDark);
    b.disc(16, 20, 4.8, 4.2, ink.blueDark);
    b.disc(20, 22, 4.0, 3.2, ink.blueDark);
    b.rect(8, 21, 15, 4, ink.blueDark);
    b.disc(11, 21.5, 3.6, 2.5, ink.blue);
    b.disc(16, 19.5, 3.8, 3.2, ink.blue);
    b.disc(20, 21.5, 3.0, 2.3, ink.blue);
    b.rect(9, 21, 13, 3, ink.blue);
    b.rect(13, 17, 5, 2, ink.bluePale);

    // Blue sticky note below-right (24 × 22 fine px)
    b.tintRect(17, 46, 24, 22, ink.out, 0.13);
    b.rect(14, 44, 24, 22, ink.blueDark);
    b.rect(15, 45, 22, 20, ink.blue);
    b.rect(15, 45, 22, 1, ink.bluePale);
    b.rect(15, 63, 22, 2, ink.blueDark);
    // Orange masking tape tab
    b.rect(23, 40, 6, 7, ink.leatherDeep);
    b.rect(24, 41, 4, 5, ink.orange);
    b.rect(24, 41, 4, 1, ink.ember);
    // 3 ruled note lines
    b.rect(18, 50, 14, 2, ink.blueDeep);
    b.rect(18, 54, 16, 2, ink.blueDeep);
    b.rect(18, 58, 10, 2, ink.blueDeep);
  }));
}

/** 2× wall shelf modeled after complete-bake-lofi-v3-transparent.png: potted plant, books, stoneware jar. */
function paintShelf(b, x0, y) {
  const w = 84;
  b.depth(6, () => {
    // Wall drop shadow under shelf & corbels
    b.tintRect(x0 + 2, y + 6, w, 4, ink.out, 0.14);
    for (const cx of [x0 + 10, x0 + w - 16]) {
      b.tintRect(cx + 2, y + 8, 7, 10, ink.out, 0.12);
      // Corbel bracket with outline & highlight
      b.rect(cx - 1, y + 6, 8, 10, ink.out);
      b.rect(cx, y + 6, 6, 9, ink.shade);
      b.rect(cx, y + 6, 2, 9, ink.wood);
      b.rect(cx + 4, y + 6, 2, 9, ink.dark);
      b.rect(cx + 1, y + 14, 4, 2, ink.out);
    }
    // Shelf plank with crisp outline, top bevel & wood grain
    b.rect(x0 - 1, y - 1, w + 2, 8, ink.out);
    b.rect(x0, y, w, 6, ink.wood);
    b.rect(x0, y, w, 2, ink.pale);
    b.rect(x0, y, w, 1, ink.lip);
    b.rect(x0, y + 4, w, 2, ink.shade);
    woodGrain2x(b, x0, y + 1, w, 4, tones.front, 61, false, 0.9);

    // Left: lush 2× potted plant
    paintPlant2x(b, x0 + 13, y - 1, 0.95);

    // Middle: 4 detailed books with outlines, spine bands & top highlights
    const books = [
      [8, 26, hex("#6b8eb3"), hex("#8aaac9"), hex("#47678a")],
      [7, 23, ink.mid, ink.pale, ink.shade],
      [9, 29, ink.cream, ink.paper, ink.tan],
      [7, 25, ink.leather, ink.leatherLight, ink.leatherDeep],
    ];
    let bx = x0 + 28;
    for (const [bw, bh, col, hi, sh] of books) {
      b.rect(bx - 1, y - bh - 1, bw + 2, bh + 1, ink.out);
      b.rect(bx, y - bh, bw, bh, col);
      b.rect(bx, y - bh, 2, bh, hi);
      b.rect(bx + bw - 2, y - bh, 2, bh, sh);
      b.rect(bx, y - bh, bw, 1, hi);
      // Spine decorative bands
      b.rect(bx, y - bh + 4, bw, 1, sh);
      b.rect(bx, y - 6, bw, 1, sh);
      bx += bw + 1;
    }

    // Right: glazed stoneware jar with wood lid
    const jx = x0 + 64, jw = 16, jh = 18;
    b.rrect(jx - 1, y - jh - 1, jw + 2, jh + 1, ink.out);
    b.rrect(jx, y - jh, jw, jh, ink.cream);
    b.rect(jx + 1, y - jh + 1, 3, jh - 2, ink.paper);
    b.rect(jx + jw - 4, y - jh + 1, 3, jh - 2, ink.flour);
    b.rect(jx, y - 8, jw, 7, ink.tan);
    b.rect(jx + 1, y - 8, 3, 7, ink.flour);
    b.rect(jx + jw - 3, y - 8, 2, 7, hex("#a88b68"));
    // Lid
    b.rrect(jx - 2, y - jh - 5, jw + 4, 6, ink.out);
    b.rect(jx - 1, y - jh - 4, jw + 2, 4, ink.wood);
    b.rect(jx - 1, y - jh - 4, jw + 2, 1, ink.pale);
    b.rect(jx + jw - 3, y - jh - 3, 4, 3, ink.shade);
  });
}

/** Pendant lamp, painted without outlines: thin cord, brass collar, enamel dome, glowing bulb. */
function paintPendant(b, x, cordTop, shadeY) {
  b.rect(x - 1, cordTop, 2, shadeY - cordTop - 5, FK.cord);
  b.rect(x - 1, cordTop, 1, shadeY - cordTop - 5, shd(FK.cord, 1.3));
  cyl(b, x - 4, shadeY - 6, 8, 6, FK.brass, 0.34, (i, j) => (j === 0 ? 1.2 : 1));
  const widths = [12, 18, 24, 30, 34, 38, 41, 44, 46, 47, 48, 48, 48];
  widths.forEach((w, j) => cyl(b, x - (w >> 1), shadeY + j, w, 1, FK.enamel, 0.5, (i, jj, u) => (u < -0.35 && u > -0.7 ? 1.5 : 1)));
  b.rect(x - 24, shadeY + 13, 48, 2, FK.brassLo);
  b.rect(x - 22, shadeY + 13, 20, 1, FK.brass);
  b.depth(b.z, () => {
    b.rect(x - 17, shadeY + 15, 34, 2, ink.ember);
    b.rect(x - 13, shadeY + 17, 26, 1, ink.fire);
    b.rect(x - 9, shadeY + 18, 18, 2, ink.fireCore);
  }, EMIS_HOT);
}

// ───────────────────────────────────────────────────────────── brick oven (hero-fable craft on the fine grid)

function brickAt(x, y, seed) {
  const bh = 8, bw = 18, row = Math.floor(y / bh), ir = ((y % bh) + bh) % bh;
  const sx = x + (row & 1) * 9, col = Math.floor(sx / bw), ic = ((sx % bw) + bw) % bw;
  if (ir === bh - 1 || ic === bw - 1) return shd(FK.mortar, 0.9 + noise(x >> 1, y >> 1, seed) * 0.12);
  const pick = noise(col, row, seed + 1);
  const c = pick < 0.2 ? FK.brickD : pick < 0.56 ? FK.brick : pick < 0.86 ? FK.brickL : FK.brickH;
  return shd(c, 1 + (fbm(x / 7, y / 6, seed + 2, 2) - 0.5) * 0.22 + (ir === 0 ? 0.07 : ir === bh - 2 ? -0.08 : 0));
}
/** How far the round arch of the mouth has closed in on row y (−1 outside the mouth). */
function mouthInset(m, y) {
  if (y < m.y || y >= m.y + m.h) return -1;
  const R = m.w / 2, j = y - m.y;
  if (j >= R) return 0;
  const dy = R - j - 0.5;
  return Math.round(R - Math.sqrt(Math.max(0, R * R - dy * dy)));
}
const FLAME = ["#1a0d08", "#4a1c0c", "#8a3414", "#cf6120", "#f0a25a", "#f8c676", "#fff4d2"].map(hex);

/** Live fire: a smooth noise flame field, charred logs with breathing embers, a few sparks. */
function paintFire(b, mouth, time, k = 0.86) {
  const R = mouth.w / 2, mcx = mouth.x + R, mbot = mouth.y + mouth.h - 1, mh = mouth.h - 1, t = time;
  for (let y = mouth.y; y <= mbot; y++) {
    const ins = mouthInset(mouth, y), xa = mouth.x + ins, xb = mouth.x + mouth.w - ins;
    for (let x = xa; x < xb; x++) {
      const yy = (mbot - y) / mh, ddx = (x - mcx + 0.5) / R;
      let f = (1 - yy * 1.12) * (1 - Math.abs(ddx) ** 2.2 * 0.82);
      f += (vnoise(x / 4.6, (y + t * 44) / 9, 5) - 0.5) * 0.78 * (0.35 + yy) + (vnoise(x / 9.5, (y + t * 25) / 15, 8) - 0.5) * 0.3;
      f = fclamp(f * k * 1.08, 0, 0.999) * (FLAME.length - 1);
      const n = f | 0;
      b.px(x, y, mixColor(FLAME[n], FLAME[n + 1], f - n));
    }
  }
  const beat = Math.floor(t * 4), half = Math.round(R * 0.62), cx = Math.round(mcx);
  for (let x = -half; x < half; x++) {
    b.rect(cx + x, mbot - 1, 1, 2, 0x2a120a); b.rect(cx + x, mbot - 3, 1, 2, 0x3a1b0e);
    if (Math.abs(x) < R * 0.46) b.rect(cx + x, mbot - 5, 1, 2, noise(x >> 2, beat, 31) > 0.62 ? ink.ember : 0x4a2212);
    if (Math.abs(x) < R * 0.3) b.rect(cx + x, mbot - 7, 1, 2, noise(x >> 2, beat, 37) > 0.7 ? ink.orange : 0x522613);
  }
  for (let s = 0; s < 4; s++) {
    const ph = (t * 0.42 + s * 0.27) % 1;
    const sx = Math.round(mcx + (noise(s, Math.floor(t * 0.42 + s * 0.27), 33) - 0.5) * R * 1.2) & ~1, sy = Math.round(mbot - mh * 0.35 - ph * mh * 0.6) & ~1;
    const ins = mouthInset(mouth, sy);
    if (ph < 0.8 && ins >= 0 && Math.abs(sx - mcx) < R - ins - 3) b.rect(sx, sy, 2, 2, ph < 0.4 ? ink.fireCore : ink.fire);
  }
}

function paintMouth(b, mouth) {
  for (let y = mouth.y; y < mouth.y + mouth.h; y++) {
    const ins = mouthInset(mouth, y);
    b.rect(mouth.x + ins, y, mouth.w - ins * 2, 1, 0x1a0d08);
  }
}
function paintClock(b, cx, cy, time) {
  b.disc(cx, cy, 7.5, 7.5, ink.paper);
  b.px(cx, cy - 6, ink.shade); b.px(cx, cy + 6, ink.shade);
  b.px(cx - 6, cy, ink.shade); b.px(cx + 6, cy, ink.shade);
  b.rect(cx - 1, cy - 5, 2, 6, ink.walnut);
  b.rect(cx, cy - 1, 5, 2, ink.walnut);
  if (time !== undefined) {
    const tips = [[0, -6], [4, -4], [6, 0], [4, 4], [0, 6], [-4, 4], [-6, 0], [-4, -4]];
    const [dx, dy] = tips[(Math.floor(time) + 2) % 8];
    b.line(cx, cy, cx + dx, cy + dy, ink.orange);
  }
  b.px(cx, cy, ink.walnut);
}

/** Static brickwork: breast lit from the window side, soot above the mouth, voussoir arch with a
    stone key, dark mouth, stone hearth slab and the brass oven clock. No outlines anywhere. */
function paintOvenStatic(b, oven, baseY) {
  const { x0, x1, y0, mouth } = oven, R = mouth.w / 2, mcx = mouth.x + R, my = mouth.y, mbot = mouth.y + mouth.h - 1, msy = my + R;
  b.depth(4, () => {
    for (let y = y0; y < baseY; y++) for (let x = x0; x < x1; x++) {
      let c = brickAt(x, y, 21);
      if (x - x0 < 3) c = shd(c, 1.16 - (x - x0) * 0.05);          // edge that faces the window light
      else if (x1 - 1 - x < 4) c = shd(c, 0.7 + (x1 - 1 - x) * 0.07); // edge that turns away
      const sootX = 1 - ((x - mcx) / (mouth.w * 0.66)) ** 2;
      if (y < my + 6 && sootX > 0) c = mixColor(c, FK.soot, Math.exp(-(my + 6 - y) / 30) * sootX * 0.6);
      b.px(x, y, c);
    }
  });
  b.depth(5, () => {
    for (let y = my - 10; y <= mbot; y++) for (let x = Math.floor(mcx - R - 10); x <= Math.ceil(mcx + R + 10); x++) {
      const d = y >= msy ? Math.abs(x - mcx + 0.5) - R : Math.hypot(x - mcx + 0.5, y - msy) - R;
      if (d > 9.2 || d <= 0) continue;
      let m;
      if (y >= msy) m = (((y - msy) % 9) + 9) % 9 === 8;
      else { const a = (Math.atan2(msy - y, x - mcx + 0.5) / Math.PI) * 11; m = a - Math.floor(a) < 0.12; }
      const key = y < msy && Math.abs(x - mcx + 0.5) < 5;
      let c = m ? shd(FK.mortar, 0.9) : shd(key ? FK.stone : FK.brickH, (1.06 - d * 0.02) * (1 + (fbm(x / 6, y / 6, 25, 2) - 0.5) * 0.18));
      if (d < 1.5) c = shd(c, 0.72);
      const sootX = 1 - ((x - mcx) / (mouth.w * 0.7)) ** 2;
      if (y < msy && sootX > 0) c = mixColor(c, FK.soot, 0.3 * sootX);
      b.px(x, y, c);
    }
  });
  b.depth(1, () => paintMouth(b, mouth));
  b.depth(7, () => {
    const lx = Math.round(mcx - R - 13), lw = mouth.w + 26, ly = mbot + 1;
    for (let j = 0; j < 8; j++) for (let i = 0; i < lw; i++) {
      const k = (j === 0 ? 1.22 : j < 4 ? 1.04 : j < 7 ? 0.84 : 0.6) * (1 + (fbm((lx + i) / 9, j / 3, 27, 2) - 0.5) * 0.12);
      b.px(lx + i, ly + j, shd(FK.stone, k));
    }
    b.tintRect(lx + 2, ly + 8, lw - 2, 2, UMBER, 0.3); b.tintRect(lx + 3, ly + 10, lw - 4, 2, UMBER, 0.16);
    // brass oven clock above the arch
    const cx = Math.round(mcx), cy = oven.clockY + 11;
    b.disc(cx + 2, cy + 3, 11.2, 11.2, UMBER, 0.2);
    ball(b, cx, cy, 11.2, 11.2, FK.brass, 0.5);
    b.disc(cx, cy, 8.4, 8.4, FK.brassLo);
    paintClock(b, cx, cy);
  });
}

/** The animated part: flames in the mouth and the ticking second hand. */
function paintOvenDynamic(b, oven, time, k) {
  const { mouth } = oven;
  b.depth(1, () => paintFire(b, mouth, time, k), EMIS);
  b.depth(7, () => paintClock(b, Math.round(mouth.x + mouth.w / 2), oven.clockY + 11, time));
}

// ───────────────────────────────────────────────────────────── 2× Gustav (native 2× likeness)

const gustavPalette = paletteOf({
  o: "#28170e", h: "#362014", H: "#4f301d", i: "#73482b", j: "#96613b", J: "#b0764a",
  s: "#efbf98", S: "#f8d4b2", d: "#daa27c", D: "#be835f", r: "#e8a084",
  b: "#d2a181", q: "#b08566", B: "#5e3d28",
  e: "#291810", w: "#fffaf2", m: "#a4513d", M: "#8a4533", t: "#fbf5eb",
  n: "#e1ad87", N: "#c18762",
  k: "#383331", K: "#58514c", z: "#dad2c6",
  g: "#9b8b7b", G: "#7d6e5e", l: "#b5a695", L: "#625549",
  T: "#f7f1e7", U: "#ddd2c2",
});

// The head, authored directly on the fine grid (40 × 44), one character per fine pixel: wavy dark
// brown hair lifted off the forehead, a long oval face, small ears, and light stubble along the jaw,
// chin and upper lip. Brows, eyes, nose and mouth are drawn on top by paintGustav, as they move.
const gustavHead = [
  ".............HHHHH....HHHH..............",
  "...........HHHHHHHHHHHHHHHHH............",
  ".........HHHHHHjjjjiiHHHHHHHHH..........",
  ".......HHHHHHjjiiiiiiHHHHHHHHHHH........",
  "......HHHiHHjiiiHHhhHHHHHHjjjHHHH.......",
  ".....HHHiHHHiiiHhhhhhhhHHiiiiiHHHH......",
  ".....HHiHHhHiHhhhjjjjihHHiiHhiiHHHH.....",
  "....HHHiHhhiiHhhiiiiiiiiHHhhhhiHHHHH....",
  "....HHiHHhHiHhhHiHHHHhiiHhhhHihHHHHH....",
  "....HHiHhhiiHhHiiHHhhhhhhhHHiHihHHHH....",
  "....HHHHhHiHhhHiHHHhhHHhhhHiHHihHHHH....",
  "....HHHHhHHHhHHHHddddddHhHHHHHHiHHHH....",
  "....HHhHhHHHHHHddssssssddddHHHHHhHHH....",
  "....HHhHhHHHHHsssssssssssssddHHHhHHH....",
  "....HHhHhHHddssssssssssssssssHHHHhHH....",
  "....HHhHhddssssssssssssssssssddHHhHH....",
  ".....HhHHssssssssssssssssssssssHHhH.....",
  ".....HhHHssssssssssssssssssssssHHhH.....",
  ".....HHHHssssssssssssssssssssssHHHH.....",
  "......HHHssssssssssssssssssssssHHH......",
  "......HHssssssssssssssssssssssssHH......",
  ".......HssssssssssssssssssssssssH.......",
  "......dsbssssssssssssssssssssssbsd......",
  ".....ddsbssssssssssssssssssssssbsdd.....",
  ".....ddsbbssssssssssssssssssssbbsdd.....",
  ".....ddsbbssssssssssssssssssssbbsdd.....",
  "......dsbbssssssssssssssssssssbbsd......",
  ".......dbbbssssssssssssssssssbbbd.......",
  "........bbbssssssssssssssssssbbb........",
  "........bbbssssssssssssssssssbbb........",
  "........bbbbssssssssssssssssbbbb........",
  "........bbbbbbssssssssssssbbbbbb........",
  "........bbbbbbbbbbbbbbbbbbbbbbbb........",
  "........qbbbbbbbbbbbbbbbbbbbbbbq........",
  "........qbbbbbbbbbbbbbbbbbbbbbbq........",
  "........qbbbbbbbbbbbbbbbbbbbbbbq........",
  ".........qbbbbbbbbbbbbbbbbbbbbq.........",
  ".........qbbbbbbbbbbbbbbbbbbbbq.........",
  "..........qbbbbbbbbbbbbbbbbbbq..........",
  "...........qbbbbbbbbbbbbbbbbq...........",
  "............qbbbbbbbbbbbbbbq............",
  ".............qqbbbbbbbbbbqq.............",
  "...............qqqqqqqqqq...............",
  ".................qqqqqq.................",
];

const torsoHalves = [
  ["..............NNnn", "n"],
  ["............kkKnnn", "n"],
  ["............kkKTTT", "T"],
  ["..........gkkkKTTT", "T"],
  ["........ggggkkkKTT", "U"],
  ["......ggggggggkkKT", "U"],
  ["....gggggggggggkkK", "z"],
  ["..gggggggggggggggg", "z"],
  [".Ggggggggggggggggg", "z"],
  ["Gggggggggggggggggg", "z"],
];
const mirrorRow = ([half, mid]) => half + mid + [...half].reverse().join("");
const gustavTorso = torsoHalves.map(mirrorRow);
const TORSO_W = gustavTorso[0].length * 2; // 74 fine px

/**
 * Paints Gustav natively at 2× (`x`, `y`, `cutY` in fine px), preserving his exact silhouette,
 * warm smile, tousled hair and heathered quarter-zip, raised to the production art's 2× polish.
 */
function paintGustav(b, x, y, cutY, pose = {}) {
  const p = { eyeX: 0, down: false, blink: false, smile: true, ...pose };
  const pal = gustavPalette;
  const hw = 40, hh = 44;
  const hx = x + Math.floor((TORSO_W - hw) / 2) + (p.headX ?? 0), sy = y + hh;

  // ── 1. Torso & sweater at 2× with warm outline & fine 2× heathered knit
  const rows = [];
  for (let j = 0; j < gustavTorso.length; j++) { rows.push(gustavTorso[j]); rows.push(gustavTorso[j]); }
  const full = gustavTorso[gustavTorso.length - 1];
  for (let ty = sy + rows.length; ty < cutY; ty++) {
    const j1 = (ty - sy) >> 1;
    let row = full;
    if (j1 > 13) row = row.slice(0, 18) + "g" + row.slice(19);
    if (j1 === 13) row = row.slice(0, 18) + "K" + row.slice(19);
    if (p.desk) {
      // The upright laptop pose includes straight sleeves. Cut the torso to
      // its actual waist so the articulated desk sleeves replace them.
      row = "......."+row.slice(7,30)+".......";
    } else if (j1 > 8) row = row.slice(0, 6) + "L" + row.slice(7, 30) + "L" + row.slice(31);
    rows.push(row);
  }
  const tw = TORSO_W;
  const getT = (fx, fy) => {
    if (fy < 0 || fy >= rows.length || fx < 0 || fx >= tw) return ".";
    const c = rows[fy][fx >> 1];
    return c || ".";
  };
  for (let fy = 0; fy < rows.length && sy + fy < cutY; fy++) {
    for (let fx = 0; fx < tw; fx++) {
      let key = getT(fx, fy);
      // Smooth diagonal shoulder staircase on 2× grid
      if (key === "." && fy > 0) {
        const below = getT(fx, fy + 1), left = getT(fx - 1, fy), right = getT(fx + 1, fy);
        if (below !== "." && ((fx < tw / 2 && right !== ".") || (fx >= tw / 2 && left !== "."))) key = below;
      }
      if (key === "." || pal[key] === undefined) continue;
      // Tailored 1-fine-px outline around shoulders & neck edge (warm charcoal on knit, espresso on collar)
      const edge = getT(fx - 1, fy) === "." || getT(fx + 1, fy) === "." || (fy === 0) || getT(fx, fy - 1) === ".";
      if (edge && key !== "T" && key !== "U" && key !== "n" && key !== "N") {
        b.px(x + fx, sy + fy, key === "k" || key === "K" ? pal.o : hex("#463b33"));
        continue;
      }
      let color = pal[key];
      if (key === "g") {
        // Fine 2× heathered wool knit (subtle 2×1 flecks + warm directional shading)
        const dash = noise((x + fx + (fy & 1)) >> 1, fy, 92);
        if (dash > 0.85) color = pal.l;
        else if (dash < 0.08) color = pal.G;
        // Left shoulder warm daylight lift, right shoulder deeper shade
        if (fx < 12) color = mixColor(color, pal.l, 0.2);
        else if (fx > tw - 12) color = dash > 0.85 ? pal.g : pal.G;
        // Soft collar shadow on upper chest
        if (fy < 18 && fx > 22 && fx < 52 && getT(fx, fy - 2) === "k") color = pal.G;
      } else if (key === "z") {
        // Fine metallic zipper track (alternating teeth)
        color = (fy & 1) ? pal.z : pal.K;
      } else if (key === "T" && fy < 6) {
        color = pal.U; // subtle chin shadow on white tee
      }
      b.px(x + fx, sy + fy, color);
    }
  }

  y += p.headY ?? 0;
  // ── 2. Head: the hand-drawn fine-grid map, with a warm outline only where it meets the wall
  const cell = (fx, fy) => (fy < 0 || fy >= hh || fx < 0 || fx >= hw ? "." : gustavHead[fy][fx]);
  const jawLine = mixColor(pal.o, pal.D, 0.45);
  for (let fy = 0; fy < hh; fy++) for (let fx = 0; fx < hw; fx++) {
    const key = cell(fx, fy);
    if (key === ".") continue;
    const hairy = key === "h" || key === "H" || key === "i" || key === "j";
    const open = cell(fx - 1, fy) === "." || cell(fx + 1, fy) === "." || cell(fx, fy - 1) === "." || (cell(fx, fy + 1) === "." && fy < hh - 1);
    let col = pal[key];
    if (open) col = hairy ? pal.o : jawLine;
    else if (!hairy) {
      // Daylight comes from the window on the left: the far cheek and jaw sit one soft step down.
      const stubble = key === "b" || key === "q";
      if (stubble && noise(fx, fy, 114) > 0.7) col = mixColor(col, pal.q, 0.4);
      if (fx >= 29) col = mixColor(col, stubble ? pal.q : pal.d, 0.5);
    }
    b.px(hx + fx, y + fy, col);
  }

  // Brows: dark, nearly straight, dropping a little at the outer ends
  b.rect(hx + 10, y + 18, 7, 1, pal.B); b.rect(hx + 12, y + 17, 4, 1, pal.B);
  b.rect(hx + 23, y + 18, 7, 1, pal.B); b.rect(hx + 24, y + 17, 4, 1, pal.B);

  // Eyes: a small dark iris with one catchlight and a soft shade under it
  for (const ex of [hx + 12, hx + 25]) {
    if (p.blink) { b.rect(ex - 1, y + 24, 5, 1, pal.B); continue; }
    if (p.down) {
      // Looking down at the screen: the lid comes halfway over the iris
      b.rect(ex - 1, y + 22, 5, 1, pal.D);
      b.rect(ex, y + 23, 3, 2, pal.e);
      continue;
    }
    const ox = p.eyeX < 0 ? -1 : p.eyeX > 0 ? 1 : 0;
    b.rect(ex + ox, y + 21, 3, 4, pal.e);
    b.px(ex + ox, y + 21, pal.w);
    b.rect(ex - 1, y + 25, 5, 1, pal.d);
  }

  // Nose: a soft shade down the far side of the bridge, a lit tip and one shadow under it
  b.rect(hx + 21, y + 25, 1, 4, pal.d);
  b.rect(hx + 18, y + 29, 2, 1, pal.S);
  b.rect(hx + 20, y + 29, 2, 1, pal.d);
  b.rect(hx + 18, y + 30, 4, 1, pal.D);
  b.px(hx + 17, y + 30, pal.d); b.px(hx + 22, y + 30, pal.d);

  // Mouth: closed. A gentle smile with the corners lifted, or a level line while he reads.
  if (p.smile) {
    b.rect(hx + 15, y + 35, 10, 1, pal.M);
    b.px(hx + 14, y + 34, pal.M); b.px(hx + 25, y + 34, pal.M);
    b.px(hx + 13, y + 33, pal.q); b.px(hx + 26, y + 33, pal.q);
    b.rect(hx + 17, y + 36, 6, 1, pal.r);
  } else {
    b.rect(hx + 16, y + 35, 8, 1, pal.M);
    b.rect(hx + 17, y + 36, 6, 1, pal.r);
  }
}

/** 2× hands resting on the keyboard either side of the laptop lid. */
function paintHands(b, x, y, tapL = 0, tapR = 0) {
  const pal = gustavPalette;
  for (const [hx, tap] of [[x, tapL * 2], [x + 66, tapR * 2]]) {
    // Cuff
    b.rrect(hx - 1, y - 7 - tap, 12, 5, pal.o);
    b.rect(hx, y - 6 - tap, 10, 3, pal.L);
    b.rect(hx, y - 6 - tap, 10, 1, pal.G);
    // Hand & fingers
    b.rrect(hx - 1, y - 3 - tap, 12, 7, pal.o);
    b.rect(hx, y - 2 - tap, 10, 5, pal.s);
    b.rect(hx + 1, y - 2 - tap, 8, 1, pal.S);
    b.rect(hx, y + 2 - tap, 10, 1, pal.d);
    b.rect(hx + 2, y - tap, 1, 3, pal.d);
    b.rect(hx + 5, y - tap, 1, 3, pal.d);
    b.rect(hx + 7, y - tap, 1, 3, pal.d);
  }
}

// ───────────────────────────────────────────────────────────── 2× Fermentary & Bakery Goods

/** 2× Ceramic/Terracotta coffee mug modeled after the production drawings (14×15 fine px). */
function paintMug(b, x, y, handleRight = true, orange = false) {
  const out = orange ? ink.potOut : hex("#6b4c34");
  const body = orange ? ink.leather : hex("#e8d3b5");
  const light = orange ? ink.leatherLight : ink.paper;
  const hi = orange ? ink.ember : ink.card;
  const dark = orange ? ink.leatherDark : hex("#c4a886");
  const deep = orange ? ink.leatherDeep : hex("#a48768");

  // Handle (curved D-shape with open hole & dark outline)
  const hx = handleRight ? x + 11 : x - 4;
  b.rrect(hx, y + 3, 5, 8, out);
  b.rect(handleRight ? hx : hx + 1, y + 4, 3, 6, body);
  b.px(handleRight ? hx + 2 : hx + 1, y + 4, light);
  b.rect(handleRight ? hx : hx + 2, y + 6, 2, 2, out); // inner hole shadow

  // Mug body (12×13 fine px with dark outline)
  b.rrect(x - 1, y - 1, 14, 15, out);
  b.rrect(x, y, 12, 13, body);
  // Left glaze highlight + right cylindrical shadow
  b.rect(x + 1, y + 2, 3, 10, light);
  b.rect(x + 2, y + 3, 1, 8, hi);
  b.rect(x + 9, y + 2, 3, 10, dark);
  b.rect(x + 11, y + 2, 1, 10, deep);
  // Rounded rim + dark espresso coffee meniscus inside
  b.rect(x + 1, y, 10, 2, light);
  b.rect(x + 2, y + 1, 8, 2, ink.walnut);
  b.rect(x + 3, y + 1, 5, 1, ink.out);
  b.px(x + 4, y + 2, ink.shade); // tiny coffee glint
  b.rect(x + 1, y + 12, 10, 1, deep);
}

/** Delicate curling 2× translucent steam wisps. */
function paintSteam(b, x, y, time, seed, k = 1) {
  for (let i = 0; i < 4; i++) {
    const phase = (time * 0.28 + i / 4 + seed * 0.19 + 0.15) % 1;
    const sway = Math.round(Math.sin((phase + seed) * 6.4) * 2.4);
    const py = y - Math.round(phase * 20);
    const alpha = (phase < 0.18 ? phase / 0.18 : 1 - phase) * 0.58 * k;
    b.tint(x + sway, py, ink.wallLight, alpha);
    b.tint(x + sway + 1, py, ink.wallLight, alpha * 0.65);
    if (phase > 0.15 && phase < 0.85) {
      b.tint(x + sway + (phase > 0.5 ? 1 : -1), py - 2, ink.wallLight, alpha * 0.5);
    }
  }
}

/**
 * 2× Living sourdough starter jar (28×42 fine px), modeled directly on content-lofi-v3-transparent.png
 * (pleated linen cloth lid + twine bow + curved glass reflections) while keeping Gustav's breathing
 * levain, bubbles and blue elastic band.
 */
function paintJar(b, x, y, time, fillRatio = null) {
  const out = hex("#68472e"), clothOut = hex("#7c593c"), glass = hex("#eadbc2"), glassShade = hex("#d2bc9a"), rim = hex("#9d7b56");
  const starter = hex("#f4dfb1"), starterShade = hex("#e0c28c"), bubble = hex("#c89f69"), bubbleHi = hex("#fbf0d4");
  const breath = fillRatio === null ? Math.round((Math.sin(time * 1.25 + 1.2) * 0.5 + 0.5) * 4) : 0;
  const level = fillRatio === null
    ? y + 20 - breath
    : Math.round(y + 39 - fillRatio * 26);

  // Ground contact shadow
  b.shadow(x + 3, y + 41, 22, 3, 0.26);

  // Outer rounded glass jar silhouette with selective warm glass outline
  b.rrect(x + 2, y + 10, 24, 31, out);
  b.rrect(x + 1, y + 12, 26, 28, out);
  b.rrect(x + 2, y + 12, 24, 28, glass);
  b.rect(x + 3, y + 11, 22, 29, glass);
  // Subtle curved glass rim shading
  b.rect(x + 2, y + 13, 2, 26, ink.cream);
  b.rect(x + 23, y + 13, 3, 26, glassShade);
  b.rect(x + 4, y + 38, 20, 2, rim);
  b.rect(x + 3, y + 11, 22, 2, rim);

  // Living sourdough levain body (omitted when fillRatio === 0 for the empty jar in Step 01)
  if (fillRatio === null || fillRatio > 0.02) {
    const lh = Math.max(4, y + 39 - level);
    b.rect(x + 2, level, 24, lh, starter);
    // Domed airy surface
    b.rect(x + 5, level - 2, 18, 2, ink.paper);
    b.rect(x + 3, level - 1, 22, 2, ink.card);
    b.rect(x + 2, level, 24, 1, ink.paper);
    // Cylindrical side shading inside starter
    b.rect(x + 21, level + 1, 5, Math.max(0, lh - 1), starterShade);
    b.rect(x + 24, level + 1, 2, Math.max(0, lh - 1), hex("#cca974"));
    b.rect(x + 4, y + 37, 20, 2, starterShade);

    // Subtle oat-tan sourdough grain & animated 2× organic fermentation bubbles
    for (let py = level + 2; py < y + 37; py += 2) for (let px = x + 3; px < x + 24; px += 3) {
      if (noise(px, py, 161) > 0.78) b.px(px, py, hex("#dfc08e"));
    }
    const sets = [
      [[6, 29, 3], [16, 33, 3], [11, 23, 2], [20, 26, 2], [8, 35, 2]],
      [[8, 31, 3], [18, 29, 3], [6, 24, 2], [14, 35, 2], [13, 25, 2]],
      [[5, 33, 3], [15, 23, 3], [12, 31, 2], [19, 34, 2], [9, 26, 2]],
    ];
    for (const [bx, by, br] of sets[Math.floor(time / 1.6) % sets.length]) {
      if (y + by > level + 2 && y + by < y + 37) {
        b.rect(x + bx, y + by, br, br, bubble);
        b.px(x + bx, y + by, bubbleHi);
      }
    }
  }

  // Curved glass specular reflection streaks
  b.rect(x + 4, y + 14, 2, 22, ink.card, 0.72);
  b.rect(x + 7, y + 16, 1, 13, ink.card, 0.35);
  b.rect(x + 24, y + 15, 1, 20, ink.card, 0.28);

  // Blue elastic level marker band
  b.rect(x + 1, y + 26, 26, 3, ink.blueDeep);
  b.rect(x + 2, y + 26, 24, 2, ink.blue);
  b.rect(x + 4, y + 26, 8, 1, ink.bluePale);

  // Pillowed cream linen cloth cover (soft domed top + ruffled skirt, selective warm outline)
  const lid = y + (breath > 2 ? 0 : 1);
  b.tintRect(x + 2, lid + 12, 24, 3, out, 0.2);
  // Domed cloth outline & fill
  b.rrect(x + 5, lid, 18, 4, clothOut);
  b.rrect(x + 2, lid + 2, 24, 7, clothOut);
  b.rrect(x, lid + 6, 28, 6, clothOut);
  b.rrect(x + 6, lid + 1, 16, 3, ink.card);
  b.rrect(x + 3, lid + 3, 22, 6, ink.paper);
  b.rect(x + 1, lid + 7, 26, 4, ink.cream);
  b.rect(x + 3, lid + 5, 7, 4, ink.card);
  b.rect(x + 19, lid + 5, 6, 6, ink.flour);
  // Scalloped pleated skirt tabs
  for (let fx = 1; fx <= 25; fx += 4) {
    b.rect(x + fx, lid + 11, 3, 2, ink.paper);
    b.rect(x + fx + 2, lid + 11, 1, 2, ink.flour);
    b.rect(x + fx, lid + 13, 3, 1, clothOut);
  }
  // Tied warm walnut twine ribbon + cute bow with hanging strings
  b.rect(x + 1, lid + 8, 26, 2, ink.shade);
  b.rect(x + 2, lid + 8, 24, 1, ink.warm);
  b.rect(x + 12, lid + 8, 4, 3, ink.dark);
  b.rect(x + 13, lid + 9, 2, 1, ink.pale);
  b.line(x + 12, lid + 10, x + 9, lid + 15, ink.dark);
  b.line(x + 13, lid + 10, x + 10, lid + 15, ink.warm);
  b.line(x + 15, lid + 10, x + 18, lid + 15, ink.dark);
  b.line(x + 14, lid + 10, x + 17, lid + 15, ink.warm);
}

/** 2× Artisan Sourdough Boule (~42×22 fine px): plump flat-bottomed bakery dome with caramelized crust & scoring. */
function paintBoule2x(b, cx, baseY) {
  const rx = 20, ry = 18, cy = baseY - 2;
  b.shadow(cx - 18, baseY + 1, 37, 3, 0.28);
  // Dome silhouette sitting flat and wide on its toasted base
  for (let y = cy - ry - 1; y <= baseY + 1; y++) {
    const dy = y <= cy ? (y - cy) / (ry + 1) : (y - cy) / 5.5;
    const w = Math.round((rx + 1) * Math.sqrt(Math.max(0, 1 - dy * dy)));
    if (w <= 0) continue;
    b.rect(cx - w, y, w * 2, 1, ink.crustOut);
  }
  // 4-tone golden-to-mahogany dome shading
  for (let y = cy - ry; y <= baseY; y++) {
    const dy = y <= cy ? (y - cy) / ry : (y - cy) / 4.8;
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - dy * dy)));
    if (w <= 1) continue;
    for (let x = cx - w + 1; x < cx + w - 1; x++) {
      const nx = (x - cx) / rx, ny = (y - (cy - 5)) / 14;
      const lit = -nx * 0.4 - ny * 0.72 + (noise(x >> 1, y >> 1, 201) - 0.5) * 0.14;
      let col = lit > 0.42 ? ink.crustGold : lit > 0.08 ? ink.crustMid : lit > -0.32 ? ink.crustDark : ink.crustDeep;
      if (y >= baseY - 2) col = ink.crustDeep;
      b.px(x, y, col);
    }
  }
  // Diagonal sourdough scoring slashes (golden ear highlight + cream flour + warm crust shadow)
  for (const sx of [-9, -1, 7]) {
    for (let i = 0; i < 8; i++) {
      const px = cx + sx + Math.round(i * 0.55), py = cy - 13 + i;
      b.px(px - 1, py, ink.crustHi);
      b.px(px, py, ink.cream);
      b.px(px + 1, py, ink.crustDark);
    }
  }
  for (let y = cy - ry + 2; y < cy - 5; y++) for (let x = cx - 14; x <= cx + 10; x++) {
    if (noise(x, y, 204) > 0.91 && b.get(x, y) !== ink.crustOut) b.tint(x, y, ink.cream, 0.5);
  }
}

/** 2× Seeded Rye Loaf on upper Bay 4 left shelf (~34×20 fine px). */
function paintSeededLoaf2x(b, cx, baseY) {
  const rx = 16, ry = 10, cy = baseY - 7;
  b.shadow(cx - 14, baseY + 1, 28, 2, 0.24);
  for (let y = cy - ry - 1; y <= baseY + 1; y++) {
    const dy = (y - cy) / (ry + 1);
    const w = Math.round((rx + 1) * Math.sqrt(Math.max(0, 1 - dy * dy)));
    if (w > 0) b.rect(cx - w, y, w * 2, 1, ink.crustOut);
  }
  for (let y = cy - ry; y <= baseY; y++) {
    const dy = (y - cy) / ry;
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - dy * dy)));
    if (w <= 1) continue;
    for (let x = cx - w + 1; x < cx + w - 1; x++) {
      const nx = (x - cx) / rx, ny = (y - cy) / ry;
      const lit = -nx * 0.38 - ny * 0.68;
      let col = lit > 0.42 ? ink.crustGold : lit > 0.08 ? ink.crustMid : lit > -0.25 ? ink.crustDark : ink.crustDeep;
      if (y >= baseY - 1) col = ink.crustDeep;
      b.px(x, y, col);
    }
  }
  // Sesame & oat seeds sprinkled over upper crust
  for (const [sx, sy] of [[-9, -6], [-5, -8], [-1, -7], [4, -8], [8, -5], [-11, -3], [-6, -4], [0, -4], [5, -4], [10, -2], [-3, -2], [3, -1]]) {
    b.rect(cx + sx, cy + sy, 2, 1, ink.cream);
    b.px(cx + sx + 1, cy + sy + 1, ink.crustDeep);
  }
}

/** 2× Golden Tin Loaf (Pain de Mie) on upper Bay 4 right shelf (~30×24 fine px). */
function paintTinLoaf2x(b, cx, baseY) {
  b.shadow(cx - 12, baseY + 1, 25, 2, 0.24);
  // Lower straight loaf body
  b.rrect(cx - 12, baseY - 14, 24, 15, ink.crustOut);
  b.rect(cx - 11, baseY - 13, 22, 13, ink.crustMid);
  b.rect(cx - 11, baseY - 13, 5, 13, ink.crustGold);
  b.rect(cx + 6, baseY - 13, 5, 13, ink.crustDark);
  b.rect(cx - 11, baseY - 2, 22, 2, ink.crustDeep);
  // Subtle pan ribs
  for (const rx of [-6, 0, 6]) b.tintRect(cx + rx, baseY - 12, 1, 10, ink.crustDeep, 0.28);
  // Plump mushroomed golden crown
  b.disc(cx, baseY - 15, 14.2, 7.5, ink.crustOut);
  b.disc(cx, baseY - 15, 13.0, 6.4, ink.crustMid);
  b.disc(cx - 2, baseY - 16.5, 9.5, 4.2, ink.crustGold);
  b.disc(cx - 4, baseY - 18, 5.2, 2.2, ink.crustHi);
  // Under-crown overhang shadow
  b.tintRect(cx - 11, baseY - 10, 22, 2, ink.crustOut, 0.28);
}

// ───────────────────────────────────────────────────────────── production illustrations
// Generated by sprites.mjs from shared/*-lofi-v3-transparent.png: the same drawings as the
// offer cards on onlinesourdough.com. Do not edit by hand.
// GOODS: the things behind the glass, on a grid PROD_HI times as fine as the scene's (w, h in sprite
// pixels); `hang` scene pixels of it hang below the row it stands on, `lit` lists the colours that
// are lights, `blink` the lights that go on and off, `marks` places the scene needs to find.
const PROD_HI = hi;
const GOODS = {
  notebook: { w: 76, h: 57, hang: 4, pal: { a: 0x2e2422, b: 0x442727, c: 0x602927, d: 0x913f35, e: 0xb55a42, f: 0xd68256, g: 0x163c37, i: 0x4c9076, j: 0xcc9562, k: 0xdfb98b, l: 0xd6bb9d, m: 0xf0d7b4, n: 0xffefd6, o: 0xfff7e6, p: 0xfffef6, q: 0x987968, r: 0x755b50, s: 0xdb5925, t: 0xee7f3c, v: 0x141925, w: 0x222937, x: 0x33353f, y: 0x50535e, z: 0x797981, A: 0x869dad, B: 0xb7c8d3, C: 0xe0ecf4, D: 0xffffff, E: 0x796650 }, lit: "", blink: [], marks: {},
    rows: ["............................................................................", "............................................................................", "............................................................................", "............aaaaa...........................................................", "..........cccccccaaaaaaa....................................................", ".........adeeopppppccccccaaaaaa.............................................", ".........defdonnnnppppppppppppppppnca...aaaaa...............................", ".........efennnnnnnnnnnnnnnnppppppmmccaaaccnnnnnaaa.........................", ".........eennnnnnnnnnnnnnnnnnnnnnnmmmnccnnnnppppnnnnnnnaaa..................", "........aeennnnnqnnnqnnnnnnnnnnnnnmmmklmnnoooooooooooooppppppnnnnaa.........", "........aejnonqqnqqqnnnnnnnnqnnnnnmmmklmnnoooooooooooooooooooppppndaa.......", "........aennonnnnnnnnnnnnnnqnqqqnnmmmklmnnoooooooooooooooooooooopnddaa......", "........aennokkkkkknnnnnnnnnnnnnnnmmmklmnnooooooooooooooooooooooopedca......", ".......adennonnnnnnnnnnnnnnnkkkkkkmmmklmnnoroorrorrrroooooooooooopjdda......", ".......aebnnonnnnnnnnnnnnnnnnnnnnnmmmklmnnoooorooooooroorrroooooopjfda......", ".......aejnnorrrrnnnnnnnlnnnnnnnnnmmmklmnnoooooooooooorrooorroooopjfdc......", ".......aennnornnrnnqnqnnlnnnnnnnnnmmmklmnnoooooooooooooooooooooooojbdd......", "......acennonrrrrnnnnnnnlnqnnnqnqnmmklmmnooqooqqoooqooqoooqooooooonjfd......", "......aeennonnnnnnnnnnnnlnqqnnnnnnmmklmmnoooooqoqqqoqqooqqoqoqqooonjfd......", "......aeennonnnnnnntsnnnlnnnnnnnnnmmklmmnooooooooooooooooooqqooooonjfd......", "......aeennonnnnnntssnnnlnnnnnnnnnmmklmmnoooqqooqqoooooooooooooooonjeda.....", "......ceennontrrsssnnnnnlnnnnnnnnnmmklmmnooooooooooqoooooooooooooopjeda.....", "......debnoontnstnqnnnnnlnnnnnnnnnmmklmmnooooooooooooooooooooooooopjbea.....", "......eebnoonsttsqnqqnnnlnqqnnnqnnmmklmmnooooooooooooooooooooooooopjbea.....", "......eejnoonstssnnnnnnnlnqnnnqnqnmmklmmnoonvBlooooooooooooooooooopnjea.....", ".....aeejnonnssnnnnnnnnlnnnnnnnnnnmmklmmnoooqxCAzooooooooooooooooopnjeaa....", ".....aebnnonnnnnnnnnnnnlnnnnnnnnnnmmklmmnoookrxxxxlooooooooooooooopnjeca....", ".....aebnnonnnnnnnnnnnnlnnnnnnnnnmmmklmmnooookxaxAwroooooooooooooopnjdca....", "....acejnoonrnrnnqnnqnnlnnnnnnnnnmmmklmmnoommmmrwwzxwAooooooooooooopjbda....", "....acejnoonrnrnqnqqnnnlnqqqnnqnnmmmklmnnooooookqxwxBwxmmmooooooooopjbda....", "....adbjnoonrrrnnnnnnnnlnqnqnqnqnmmmklmnooooooookkxxwzywlommmmmoooopnbda....", "....adbnnonnnnnnnnnnnnnlnqqqnnnnnmmmklmnooooooooookrwxxAxynoooooooonnjeaa...", "...acejnnonnnnnnnnnnnnnlnnnnnnnnnmmmklmnoooooooooookjxaxxzDACnoooooonjeca...", "...acejnnonnnnnnnnnnnnnlnnnnnnnnnmmmklmnooommmmmoooookraxCyBzBDooooonjeca...", "...adejnnonrrrnnnnnnnnnlnnnnnnnnnmmmklmnoooooooommmmmmkEBxAyzxACnooonjeca...", "...adejnnonrnrnnnnnnnnnlnnnnnnnnnmmmklmnoooooooooooooookjxawxzxrBCoonjeda...", "..aceennnonrrrnnnnnnnnlnnnnnnnnnnmmmlmmnooooooooooooooooooqxxwzyxABBnjdeaa..", "..aceennnnnnnnnnnnnnnnlnnnnnnnnnnmmmlmmnoooooooooooooooooookxxaxzxzAmndeca..", "..acebnnnnnnnnnnnnnnnnlnnnnnnnnnnmmmlmmnooommmmmooooooooooookExxxAxynndeca..", "..adebnnnnnnnnnnnnnnnnlnnnnnnnnnnmmmlmmnoooooooommmmmmmmmmmookjxaxyBCndeca..", "..ceebnmonnnnnnnnnnnnnlnnnnnnnnnnmmmlmmnoooooooooooooooooooooookqxywzBbeca..", "..ceebnmooooonnnnnnnnnnnnnnnnnnnnmmmlmmnoooooooooooooooooooooooookrrvlbeda..", "..cebjnnmoooooooooooonnnnnnnnnnnnmmmlmmnooooooooooooooooooooooooookkjkbeda..", "..debjnnmmmmmnooooooooooooooonnnnmmmlmmnoooooooooooooooooooooooooookkkbedc..", ".adddbnnnnnkknnnnnnnnmmmmmmmmnnnnmmmlmmnoonnnnnoooooooooooooooooooooonbdec..", ".acddbjjjjjnnnnnnnnkknnnnnnnnmmmmmmmlkmnnnnnnnnnnnnnnnnooooooooooooonnjdec..", ".acdeebbbbbjjjjjjjjnnnnnnnnkknnnnnmmlkmmnnkkkkknnnnnnnnnnnnnnnnooonnnnjdec..", "..aacccccddddeeeeeebbbbbbbbbjjjjjnnnkknknjjjjjjnnnnnnnnkkkkkkkknnnnnnkjbeda.", "...aaacccccccccccccddddddeeebbbbbjjjnnnjjbbbbbbjjjjjjjjnnnnnnnnnkkkkknjbeda.", ".....aaaaaccccccccccccccccccdddddbbbjjjbbddddddbbbbbbbbjjjjjjjjjnnnnnjbbeda.", "..........aaaaaaaaaacccccccccccccccdbbbdddddddddddddddddbbbbbbbbbjjjjjbedda.", ".............................aaaaaaaccccaaaaaaaccccccccccccccccddddddddccc..", "...............................gi...aaaa.gg....aaaaaaaaaacccccccccccccccca..", "................................ii.....iggg.............aaaaaaaaaaccccccaa..", "................................ggiiiiiggg........................aaaaaa....", "...................................ggggg....................................", "............................................................................"] },
  camera: { w: 46, h: 38, hang: 0, pal: { a: 0x342822, b: 0x573b2c, c: 0x221a15, d: 0x1a1512, e: 0x6c513f, f: 0xb89d86, g: 0xc9b5a0, h: 0x88694f, i: 0xa95020, j: 0x223649, k: 0x2d4a66, l: 0x5287b1, m: 0xa3bfd0, n: 0x35638d, o: 0xe4843c, p: 0xa85418, q: 0x342820, r: 0x241c18, s: 0x201814, t: 0x1c1414, u: 0x181410, v: 0x281c18, w: 0x382824, x: 0x382c24, y: 0x3c3028, z: 0x2c2018 }, lit: "op", blink: [{"x":35,"y":23,"w":5,"h":5,"every":2,"on":1.4,"off":0.4}], marks: {},
    rows: ["..............................................", "........aqbbbbbbbbbbr.........................", "........qaabbbbbaaaac.........................", ".......qbbbacccccacaascc.......tar............", ".......qbbbbcccccccccccccsaasssccbqas.........", ".......aaabbcccccccccdddcaaadaaaccacd.........", ".......rbbbacccccccccdddabaddcaabcaad.........", "........scdddddddddddcabeafggghbgdccd.........", ".........uddddddddd..qbbbcaaaaddgdccd.........", ".....................rbbacaaaacdddccd.........", ".......................sacccddcd.dd...........", ".......................acdddd....uc...........", ".......................acdddd....sc...........", "...................vwxtdacccabqbbacswxxxqq....", "..............bbwqweehaaddcccdcaaaaaehhhbbqq..", "..........rbbyeeebbbbfffffddddaaacehhhaacabbq.", "..........zhffebeeeeebbbffhdaehhheaaaaaaaaaaat", ".........rbchhffhheeeeeebbeeeeeabaaaacabcacaad", ".........saddddffffeeeeehhebbaaaaaacceehhedaad", "......ccsdddcddcbbbfffheaaaaaaccaeeeheeaaadaad", ".....bccbbhacaaddbbbbhaaaaacaceheehaaaaaaadaad", "...ebddcfffheaaaccbbbbaaaabhheaaaaaaaaaaaadadd", "..aacdccffeheadabbdbbeaaaacbbaaaaaaaaaaaaadca.", "..rddcccddheebadbbddbeaaaacbaaaaaaaaiiicaadc..", "sqbdccdcccdebbbcacddabaaaadbbaaaaaadooicaadc..", "ccccccjjkcdebbbadccdabaaaadbbaaaaaadppcdaadc..", ".bdccjklmnceeaaadccdaeaaaacbaaaaaaaaddcaaadcu.", ".bdccknmmmkcheaadccdaeaaeedbbaaaaaaaaaacaadcc.", ".qccdknlmmkdhaaadccdabaaeedbbaaaaaaddddcaadcc.", ".aaccjknllkdhaaadccdabaaccdbaaaaaaaadaaaacdac.", ".xhcccnnnnkchaaadccdabaaaadbbaaaaaaaaaaaadcac.", "..edcaakkkaceaaadcddabaaaadabaaaaaacaaddddadd.", "..wedccdccdeeaaccdddabaaaadbbaaaaadddddacadd..", "...bedcaacdeaccddddcabaaaacbbaacdddaacdddc....", "...sbhhcccbeacdddccaabaaaadcddddccaaac........", "....sceheeecddddddcaabaacdccccaacdddd.........", ".....cccddddaacddddddddddaaa..................", ".....uddddddaa................................"] },
  folder: { w: 88, h: 72, hang: 0, pal: { a: 0xcf7a40, b: 0xe18c45, c: 0x522e17, d: 0xc66a2b, e: 0xa55521, f: 0x3c2517, g: 0x333a40, h: 0xb36432, i: 0x6da7d4, j: 0x5487b1, k: 0x844a27, l: 0xfcf6eb, m: 0x69391e, n: 0xd9bf9c, o: 0xebdac2, p: 0x496a85, q: 0x351e10, r: 0x9e9c9b, s: 0xcec8c0, t: 0x56524e, u: 0xcadbe8, v: 0x848990, w: 0x807268, x: 0x8eb6d6, y: 0x5c341c, z: 0x583018, A: 0x442818, B: 0x543018, C: 0x502c18, D: 0x583418, E: 0x402818, F: 0x402410, G: 0x382010, H: 0x341c10, I: 0x3c2418 }, lit: "", blink: [], marks: {},
    rows: ["........................................................................................", ".............abyabbbbbbbbbbbbbyc........................................................", "............zdeeeeeeeeeeeeeeeeec........................................................", "...........AeeeeeeeeeeeeeeeeeeeeB....ggggggggggg........................................", "...........zheeeeeeeeeeeeeeeeeeeeB..giijiiiiiiij.........kkkkkkkkkk.....................", "..........Bekkkkklklkkllkkkklklkme..gjjjjjjjjjjjg.......knnoooooonnk....................", "..........Cmlooooooooooooooooooolllgjjjjjjjjjjjjjgbbbby.nnnooooooonn.DDDD...............", "..........CclonnnnnnnnnnnnnnnnnnnnnnpppppppppppppckkkkkknnoooooooonokaaaaaD.............", ".........EkconlllllllllllllllllllllllllllllllllllllllllnnnnnnnnnnnnnmmkkkkkC............", ".........CkconlonnnnnnnnnnnnnnnnnnnnnnnnnnnnnnoooooollollllllllllllllllllllmC...........", "........Cmmcnnonlllllllllllllllllllllllllllllllnnnnnnnnnnnnnnnnnnnnnnnnnnnllmm..........", "........Fdbfmannllllllllllllllllllllllllllllllllllllllllllllllllllllllllllnboc..........", "........Gmbmaknallnnnnnnnnnnnnnnnnnnnnnnnnnnnnlllllllllllllllllllollllllllnnoc..........", "........Gkmmcekconnllnllnlllnlnllnllllllnllnllnnnnnnnnnnnnnnnnnnnnnnnnnlllnnoc..........", "........Gkmmmcaamnlllllllllllllllllllllllllllllllllllllllllllllllllllllollnnofc.........", "........Gkmmmchmcolllmlmllllllllllllllllllllllllllllllllllllllllllllllllnonnoqf.........", "........Gkmmmkddhcbbbbmbmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmcmnqq.........", "........Gkmmmfdddkdddddddbebbabebebbbbbhbabbbbhbbbebbhbebbbabbhbbebbhbbebbbbccq.........", "........Gkmmmfdddeddddddddddddddddddddddddddddddddddddddddddddddddddddddddddbcc.........", "........Gkmmmfdddeddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddf.........", "........Gkmmmfdddkddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddf.........", "........Gkmmmfdddkddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddf.........", "........Gkmmmfdddkddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddf.........", "........Gkmmmfdddkdddddddddddddddddddhddddddddddddddddddddddddddddddddddddddddf.........", "........Gkmmmfdddkddddddddddddddddddeadddddddddeedddddddddddddddddddddddddddddf.........", "........Gkmmmfdddkddddddddddddddddddeaedddddddeeddddddeeddddddmccccccmmmmmmdddq.........", "........Gkmmmfdddkdddddddddddddddddeadeddddddeaedddddkrkdddddmeaadhaabaadaecddf.........", "........Gkmmmfdddkddddddddddddddddeaadedddddehdedddddsrcrtdddceeukeeeekkkkefddf.........", "........Hcmkmfdddkdddddddddddddddedhhhddddddeaheddddmsrmrrmddfektkkekkekkkkfddf.........", "........Gkccmfdddkdddddddddddddddedheedddddaehededddtrrvrrmddcfekekkkkkkwkkqhdf.........", ".......Gkccmmfdddkdcccdddddddddddeaeeaedddedaaaeddddkrrtrrmddgtqfffeqckkkkkfhdf.........", "........Gkqfcccddkcbeemddddddddddhdeadeddddheaeddddhrrmvrrkdcorrvwwtftfqqcmkddf.........", "........fqfqkqqkcqaeeeedddddddddeaeehedddeaeeeeddddmrvtwrthhcsrrrrrvvvtttwfeddf.........", "........Gkcqmfkqqceefeefddddddddeaaeeaeddeaeaaeddddmrtttrchhmrrrrrrrrrrvvwfhddq.........", "........Gkcmmcdhdqeeqqekfdddddddedaeadedaedededddddkmwttrkhmmrrrrrrrrrrrwcehddq.........", ".......Gkcqfqfkmcqeeeeefddddddddehdeddedeaeheadddddhkrvckehcrrrrrrrrrvrvvcehhcc.........", "........Gqqqqqqqkkcqkkckdddddddeaeeddeddeaeeadddddddertmedhsrrrrrrrvrrrwrmehixc.........", "........Gmcccfekdekmfqkddddddddeaaeheaededadedddddddmrckhdmurrrrrrrrrrrvrkkfulf.........", "........Gkmqmfdddkdecmdddddddddeddeeaddaaedhaddddddmmrmedhmrrrrrrrrrrvvrfejillf.........", "........Gkcmmfdddkddfddddddddddhedeaaeddaeeadddddddkbecedhcrrrrrrrrrvvwrcfiillf.........", "........Gmmmmfdddkdfcdddddddddeaededdedddaadddddddmhbkcedmrrrrrrrrrrvvwtfuiiiqf.........", "........Gkmmmfdddkdqqdddddddddedaeedeaddedddddddddmbekcehfrrrrrrrrvvvvfpiuiillf.........", "........Gkmmmfdddkcqddddddddddedaaeeaeddedddddddddmaemchhcrrrrrrrvvvvvfiiiiillq.........", "........Gkmmmfdddkqmhddddddddddedaeadededddedddddhkaemehcsrrrrrrvvvvvgiiiiiillq.........", "........Gkmmmfdddkccddddddddddaehdeddededeeddddddcahecehcurrrrrvvvvvfiiiiiiillq.........", "........Gkmmmfdddkecdddddddddddaehdhededeeaddddddmaeeckhsrrrrrvrvvvfxiiiiuiilqf.........", "........Gkmmmfdddkdccddddddddddddeeeadedeaddddddhmbekcecrrrrrvvvvwfxxiiiiuiixlf.........", "........Gkmmmfdddkddcddddddddddddeaaddheadddddddmhaemkhccvrvvvvvwgiiiiiiixiillf.........", "........Gkmmmfdddkddcddddddddddddedddheaddddddddcdeemkhkctvvvvvwfiiixiiiiuiillf.........", "........Gkmmmfdddkdkkddddddddddddedddedddddddddhmaeecehdemfcwwwciiiixiiiiiiilqq.........", "........Gkmmmfdddkddkddddddddddddeddeddddddddddecbekfeddddhekffiiiiixiiiiuiillq.........", "........Gkmmmfdddkdddddddddddddddaddeddddddddddmeaemchdddddhhfiiiiiixiiiixiiiqq.........", "........Gkmmmfdddkddddddddddddddeddeadddddddddhmaeefkehdcddhfuxxxxxixxiiiuxxllq.........", "........Gkmmmfdddkddddddddddddddededddddddddddhmaekcemkckkffiiiiiiiiuuiiiuiillq.........", "........Gkmmmfdddkdddddddddddddhedadddddddddddecekkqmemmmmfiiiiiiiiixiiiiiiixqf.........", "........Ekmmmfdddkdddddddddddddeddddddddddddddeckkmckkmmmfiuuuuuuuuuuuuuuuiillf.........", "........Gkmmmfdddkdddddddddddddaddddddddddddddhcmmckkmmmqiixiiiiiiiixiiiiiiillf.........", "........Ekmmmfdddkddddddddddddddddddddddddddddhecckmmmmfjiiiiiiiiiiixixiiiiixqf.........", ".........Gcccfedkkekkhekkkdeeeeeeeeeeeeeeekkeekecmcmmmfgllilllillillxlliiillllq.........", ".zzzzzzzzcffqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqczzzzzzzz.", "zdhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhA", "Daakaadhaakakaakaakaadaakaaaaakaakaddddddakaaakaaaakadaakaaahhaaakaaakakaakaakaakadddhhf", "Bkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkmkkkmkkkkkkkkkkkkkkkmkkkkkkkkkkkkkkkkkkmmmkkkcf", "ekkkkekkkkkeeeekkkkkkkkkkkkkeekkkeeekkkkkkkkmkkkkkkkkkkkkkkkkkkkkkekkkkkkkkkkkkkkkmkkkef", "Aekkkkkkkkkkkkkkkekeekkkeekkkkekkkkkeekkkkkkkkkeeeeeeekmmmmmmmmkmmmmkkkkkkkkkkkeeeekkkm.", ".Bkkkmmkmmmkkkkckkfkfkkmfmmkkkkmmkkqkkkckkkckkfkfkkfkckkfkkfkkckkkkmkkkckkckkqkkqkkckm..", "..Effffffffffqfffffffffqqqffffqffffffqffffffffffffqqfffffffffqffffffffffffffqqfqqffff...", ".......mfmmmmk...........................................................Cmmmmfm........", "........Ekkff.............................................................Ifckfq........", "........Ckemc..............................................................mkkc.........", "........Ckkkc..............................................................mkkc.........", "........ccccc..............................................................Cccc........."] },
  server: { w: 34, h: 40, hang: 0, pal: { a: 0x2f2a29, b: 0x241e1c, c: 0x836449, d: 0x917661, e: 0xc7a988, f: 0xb29073, g: 0x3f3835, h: 0x50463d, i: 0x654f40, j: 0x191617, k: 0xcae69a, l: 0x76c0eb, m: 0x342c28, n: 0x2c2420, o: 0x3c3430, p: 0x28201c, q: 0x201c1c, r: 0x201c18, s: 0x1c1818 }, lit: "kl", blink: [{"x":25,"y":8,"w":5,"h":4,"every":1.3,"on":1,"off":0.55}], marks: {"plug":[17,38]},
    rows: ["....mnnnnnnnnnnnnnnnnnnnnnnnnnn...", "..nncccccccccccccccccccccccccccnn.", ".ndccccccccccccccccccccccccccccccn", ".oeeeffffffffffffffffffffffffffdfb", ".ncggggggggggggggggggggggggggggghb", ".piggggggggggggggggggggggggggggggj", ".pigggjjjjjjjjjjjjjjjjjjjjjjjjgggj", ".piggjjjjjjjjjjjjjjjjjjjjjjjjjjggj", ".piggjhgggggggggggggggggaaaaaajggj", ".qcggjigjjggjjjjjgggggggaakkaajggj", ".riggjhjjjggjjjjjgggggggaakkaajggj", ".piggjhggggggggggggggggaaaaaaajggj", ".riggjjjjjjjjjjjjjjjjjjjjjjjjjjggj", ".piggjcciiiiiiiiiiiiiiiigggggajggj", ".piggjigajggggggbgggggggaakkabjggj", ".riggjhjjjjbbjjjjjggggggaakkaajggj", ".riggjhgggggggggggggggggaaaaaajggj", ".riggjhgggggggggggggggggaaaaaajggj", ".riggjjjjjjjjjjjjjjjjjjjjjjjjjjggj", ".riggjiiiiiiiiiiiiiiiihiaaaaaajggj", ".riggjggggggggggggggggggaaagaajggj", ".riggjgjjjggjjjgjjjgjjbgaallaajggj", ".riggjggjjggjjggjjggjjggaallgajggj", ".riggjgggggggbggggggbaggaaggaajggj", ".riggjgjjjjjjjjjjjjjjjjgaaaaaajggj", ".riggjggajggajggjjgggjagaaaaaajggj", ".riggjggjjggjjggjjggjjggaaaaaajggj", ".riggjgjjjjjjjjjjjjbjjjgaaaaaajggj", ".riggjggggggggggggggggggaaaaaajggj", ".riggjaggggggggggggggggaaaaaaajggj", ".riggjjjjjjjjjjjjjjjjjjjjjjjjjjggj", ".riggggggggggggggggggggggggggbgggj", ".rigggggggggggjjjjjbgggggggggggggj", ".riggggggggggjefffdfjggggggggggggj", ".riggggggggggjccghhfjggggggggggggj", ".riigggggggggjcckkhcjggggggggggggj", ".shggggggggggjiikkhhjggggggggggggj", ".sjjjjjggggggjghhkagjjggggbjjjjjjj", ".hjjjjjj......sggibjj......jjjjjjc", ".cjjgajj......jjbbbjj......jjaajjc"] },
  oven: { w: 36, h: 44, hang: 0, pal: { a: 0x3c241b, b: 0x1d1616, c: 0xab613a, d: 0xd98648, e: 0xc66d37, f: 0x955130, g: 0xfaedc7, h: 0x603824, i: 0xeb9f5a, j: 0x834728, k: 0xfaedc7, l: 0xf2ce8e, m: 0xae8f69, n: 0x876a46, o: 0xf0f47d, p: 0x3b4726, q: 0x6c3c24, r: 0x44281c, s: 0x482c1c, t: 0x48281c, u: 0x281c18, v: 0x40281c, w: 0x3c241c, x: 0x40241c, y: 0x241818, z: 0x201814, A: 0x28201c }, lit: "klo", blink: [{"x":8,"y":17,"w":21,"h":18,"flicker":true}], marks: {"plug":[16,42]},
    rows: ["....................................", "..............rsstrur...............", ".............tcddecccu..............", "............teddaaaccfv.............", "............sddaagghafaa............", "............sdaagggghcfb............", "...........sdcagggpggacb............", "...........tefaggqgggachhw..........", "..........seefaggggggacfhh..........", ".........sdeecgggggggacffhw.........", "........seidechagggghfcccjhw........", ".......sddddcccfaaaaccccccjhww......", "......sddddccccffcffffcfccfjhh......", ".....xjeddcccccffcccffcffjfjjhw.....", ".....scccccccedddddddeccjjjjjjhw....", "....sddeeccciiececccfcceecjjjjja....", "...tedeeeiiiccfcccccccffffecjjhhw...", "...teeeeiiccfaaaaaaccchffffffhhjaa..", "...teecdicccfaaaaaaaaahhhfffffhhha..", ".ateceiiccaaahheeddcehhhaafffffhhhw.", ".aaecicfcahhjcddccccdiejhhaffffhhaa.", ".aaeiccfahhhdccklklleefddjhaffffhha.", ".aaciccaahjcdkkkkkkkkllddjhaaffjhha.", ".teeicffahdcekkkkkkkkllkeehaafffhha.", "teeeecaahcdddkkkkkkkkkkkcdehhaffhhhw", "rcceccahheddkkkkkkikkkkkedehhaffhhha", "rcccccahhcikkkeiiiddeekkkiehhaffhhha", "aaccccahheikkdlllidkiickkiehhaffhhha", "rcccfcahhedlellldillliiffiehhaffhhha", "aacffcahheiiciliillllidecdehhaffhhha", "vffffcahheifeiiiiliiiddcjdehhaffhhha", "aaffcfahhfjjdddiidddddeccjehhafhhhha", "vfffffaahcejjjhhjjjhjjjjfechaafhhjha", "vfffffhfdddiilllllhlljleiiddefahhhha", "vffffajjffjjjjjjjfjjjjjjjffjhhajjhha", "vffffajjffjjjjjjffffjjjjjjjjhhahhhha", "yjjfhahhjfjjjjjjjffffjjjjjfhhhahhhha", "aahhhhaaaaaaaaaaaaaaaaaaaaaaaahhhhha", "zaahhhhhhhhhhhhhhhhhhhhhhhhhhhhhhhab", ".zbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb.", ".bbaaaabb....Ammmnb.........zaaabbh.", ".bbahaabb....nmhhhb.........zaaabbh.", "..zahaabh....nhohhb.........zahabbh.", "..bbbbbbh.....ho.hb.........bbbbbhh."] },
};
// PRINTS_FINE: the two framed wall prints on the exact same 2× fine pixel grid as the scene.
const PRINTS_FINE = {
  printFermentary: { w: 76, h: 64, pal: { a: 0xfbf4e6, b: 0xf9e1ba, c: 0x464826, d: 0x636234, e: 0x877137, f: 0xeec599, g: 0x3b331b, h: 0x281d17, i: 0x3d261b, j: 0x584b43, k: 0x4b80a9, l: 0x944e2b, m: 0x824324, n: 0xc3642e, o: 0xe5b98a, p: 0xd4c4af, q: 0xd1a273, r: 0xe38440, s: 0x6a3c24, t: 0x56321f, u: 0x1d1511, v: 0xc07644, w: 0x9b6039, x: 0xe1d9c9, y: 0xa3784f, z: 0x90735c, A: 0x7c6048, B: 0xbd926a, C: 0xc3aa90, D: 0xaf8c6b },
    rows: ["aaaaaaaaaaaaaaaaaaaaaaabbbbbbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaabbbbbaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaabbbbbaaaaaaaaaaaaaaaaaaaaaaaaaaaacaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaabbbbbaaaaaaaaaaaaaaaaaaaaaaaaaaacaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaabbbbbaaaaaaaaaaaaaaaaaaaaaaaaaacccaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaaabbbbbaaaaaaaaaaaaaaaaaaaaaaaaaacccddaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaabbbbbaaaaaaaaaaaaaaaaaaaaaaaaacceddcaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaabbbbbaaaaaaaaaaaaaaaaaaaaaaaaacddaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaabbbbbaaaaaaaaaaaaaaaaaaacaaaedaafaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaabbbbbaaaaaaaaaaaaaaaaedcgaaadaafcccaaaaaaaaa", "aaaaaaaaaabaaaaaaaaaaaaaaaaaaaaaabbbbbaaaaaaaaaaaaaeeeedcggadaggccccaaaaaaaa", "aaaaaaaaaabaaaaaaaaaaaaaaaaaaaaaaabbbbbaaaaaaaaaaaaaaaacccgaagggccfffaaaaaaa", "aaaaaaaaaabbaaaaaaaaaaaaaaaaaaaaaaabbbbbaaaaaaaaaaaaaaaaaccacggggfffffaaaaaa", "aaaaaaaaaabbbaaaaaaaaaaaaaaaaaaaaaaabbbbbaaaaaaaaaaaaaaaaaacagagffffffaaaaaa", "aaaaaaaaaabbbbaaaaaaaaaaaaaaaaaaaaaaabbbbbaaaaaaaaaaaaaeddaacaaaaffaaaaaaaaa", "aaaaaaaaaabbbbbaaaaaaaaaaaaaaaaaaaaaaabbbbbaaaaaaaaaaaecggdacaacccffaaaaaaaa", "aaaaaaaaaabbbbbbaaaaaaaaaaaaaaaaaaaaaaabbbbbaaaaaaaaaedccggacacdceefaaaaaaaa", "aaaaaaaaaabbbbbbbaaaaaaaaaaaaaahhihhhiiiihhhbaaaaaaaaaaaacccacgddffffaaaaaaa", "aaaaaaaaaabbbbbbbbaaaaaaaaaaaaijaaaaaaaaaaaahhaaaaaaaaaaaaaccgggfffffaaaaaaa", "aaaaaaaaaabbbbbbbbbaaaaaaaaaaaajakkkaaaaaaaahbbaaaaaaaaaaaaaacaaffffffaaaaaa", "aaaaaaaaaabbbbbbbbbbaaaalmnaaaajkkkkkoopopaahbbbaaaaaaaaannlclnnffffffaaaaaa", "aaaaaaaaaabbbbbbbbbbbaaqhhnlaaajkkkkaafaaaaahbbbbnlnaaaarhhhhhhsofffffaaaaaa", "aaaaaaaaaabbbbbbbbbbbbanqrmhtaajkkkkkaoapoaahbbbrhuvaaaanvhhhhnlwfaffffaaaaa", "aaaaaarrrabbbbbbbbbvvvvlnnmwvvvjaxxxaaxaaaaahnvvrvrtnbvvlllrmmwmmffaaafaaaaa", "aaaaarrrrrbbbbbbbbwvvvvlnnllwvvjaxaxaaxaaaaahvnvvvnmnwvvwlnmmmmlfffffaaaaaaa", "aaaaallrrrrbbbbbbbvvvvvvssttmwhhhhhhhhuhuhhuhyvvmnnshvvvvvnlllllofrrrmaaaaaa", "aaaasmlrrrrrbbbbbvvvvvvwvvvvvvvzAzzhzzzhhhhiAmllmttimmmwwwvnllllorrrrraaaaaa", "aaaaimllrrrrrbbbnwwyvBaaaaaawwwiihhhhhhhhhhiismwwlmmfqqwwwwwllllrrrrrllaaaaa", "aaaaahlwwrrnnbbwllwfaafaooaawwwCiCiDDiiDiiDiDDmwwmfqqfBotwwwwllrrrrlwmhaaaaa", "aaaaaimmwlhnnbbwwwfffaaoaaaswwCCCCCCjjjjDDDDDDmwbmfffBfotfwwwlrrrrrllhaaaaaa", "aaaaaimmlliwnbwwwlmffffaaamwwwihhhhhhhhhhhhhhhmwbqmssfqmifmwwwqrnwlmmhhaaaaa", "aaaaaallmlhnnllwwwwssfffftwwwwsstsssssssssssssmwtbbywtmsfylwwrlmtllmmhaaaaaa", "aaaaaammmmhllmlwwwwwlssstlilllilllllilllllllimllmsiyiBotisllwwlillmmmhaaaaaa", "aaaaaaalmmhsnniiiiitiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiiirlimmmmiaaaaaaa", "aaaaaaalmmmhmnauuuaauuaaaiaahhhhhhhhhhhhhhhhhhhuauauaauuaaaurnmsmmmmiaaaaaaa", "aaaaaaahmmhhsnaahuammuaaaaaaahihhhhhhhhhhhhhhuiuaaaaaauuaaaurnstmmmmhaaaaaaa", "aaaaaathammhtlnnnnnnnmnaaaaaauiaaaaaaaaaaaaaaiuuaaaaamnnnaaurnsimmmihaaaaaaa", "aaaaaaaihbmhhlnnnnnnnnnnaaaaaihaaaaaaaaaaaaaaiihaaaannnnnnnnnnsmmmmiiaaaaaaa", "aaaaaaathmmhtlnnnnnnnnnnqqqqqiiqqqqqqqqqqqqqqqihqqqnnnnnnnnnnmsmmmhtaaaaaaaa", "aaaaaaashimhtlnnnnnnnnnnnnfffthffffffffffffffhihffnnnnnnnnnnrthmmmhiaaaaaaaa", "aaaaaaashhimhtnnnnnnnrnrlnlffiifffffffffffffffihnvnnnnnnnnnnnshnmshtaaaaaaaa", "aaaaaaathbhthtnnnnrrrlmmmmmfhtifffffffffffffffihlnnrnnnnnnnnmsiwmihtaaaaaaaa", "aaaaaawwhbbihthrrrmmmmmmmmmffiffffffffffffffffihmllmllrrnnnnntisihhtBaaaaaaa", "aaaaaaahbbbbhshmmmmmmmhihiffhiffffffffffffffffihlimlllllvrrnnthihbutqaaaaaaa", "aaaaaaahbbbbhthmiiihihfhhtfffhqfffffffffffffffuufihhhhlmmlllithhffiitqaaaaaa", "aaaaaqyhbbbbbshhhufhifffhtffBhBBBBBffffffffffffuqsiffhhhhmlmhshffffhtBaaaaaa", "aaaaaqwbbbbbbshfhufhhfffhtsBBBBBBBBBffffffffffffDshfffuuffhhhthffffhtBaaaaaa", "aaaaqthbbbbbvthfhuffhhBfhitqBBBBBBBBBBBfffffffffstifffiuffffhthffffhtqBaaaaa", "aaaaBBhbbbbbsihffBBBBBBBBhtffBBBBBBBBBBBBBfffffftifffBhBBBBBBshfffffitDaaaaa", "aaaBBohqqqbbshfffffBBBBBBitqffBBBBBBBBBBBBBBBffoshfBBBBBBBBBBhthffffhtfyaaaa", "aaaBbbqqqqqqshfffffffBBBBBhtBfffBBBBBBBBBBBBBBBBiBBBBBBBBBBBBhthBBBfiiByaaaa", "aaaBbbbbqqqmthffffffffBBBBhtBBBfoBBBBBBBBBBBBBBshBBBBBBBBBBBBhthBBBBBhByyaaa", "aaBbbbbbbbqsiBqBBBffffffqBhBBBBBBfBBBBBBBBBBBBBBhBBBBBBBBBBBBBtiBBBBBBBByDaa", "aBBbbbbbbbbfhBqBBBBBBffffBBBBBBBBBfBBBBBBBBBBBBBiBBBBBBBBBBBBBitBBBBBBBByyaa", "aBbbbbbbbbbthBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBhtBBBBBBBBByaa", "BDbbbbbbbbbfiBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBhiBBBBBBBBBBya", "Byyyyyyyyyywwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwhwwwwwwwwwwyy", "BBBBBBBBBBByyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyyya", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"] },
  printBakes: { w: 76, h: 64, pal: { a: 0xfbf2e4, b: 0x5e3a29, c: 0x515037, d: 0x2c211d, e: 0x1d1718, f: 0x483228, g: 0xb9754b, h: 0x362721, i: 0x433934, j: 0x7286a0, k: 0x6d4631, l: 0xdc975b, m: 0x654f43, n: 0xa6623c, o: 0xb28f71, p: 0xce8757, q: 0x7d5944, r: 0x874e33, s: 0x965d3d, t: 0x171617, u: 0x94775d, v: 0x2e3137, w: 0xf9e5b7, x: 0xdfccb3, y: 0x434954, z: 0x5c6370, A: 0x3a4350, B: 0x6ca8d8, C: 0xfcf0e4, D: 0xe4843c, E: 0xc6e59a },
    rows: ["aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaabaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaabaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaabaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaabaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaabaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaccaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaadeaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaacacaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaadfeaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaacacaaaaaaaddgaaaaaaaaaaaaaaaaaaaaaaaaadhhaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaacacaiacaaajdklgaaaaaaaaaaaaaaaaaaaaaaaabbbhhaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaciiicaaahjdklgaaaaaaaaaaaaaaaaaaaaaaakbbbbihaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaacihaahhhjdkghhdhdaaaaaaaaaaaaaaaaaafbbmmkbbdaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaknbbfollhjdkggfbhaaaaaaaaaaaaaaaaaadbgpqqakpbheaaaaaaaaaaaaaaaa", "aaaaaaaaaaaahbnfbhoghhjdkggdoodaaaaaaaaaaaaaaaaaaabklallkfaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaannrbdogghjdbggmmsdaaaaaaaaaaaaaaaaaaaaaggllaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaagggggbgggggggggggggganaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaasnnrssggssnsssssssrrshhaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaannnnnnnnnbbbnnnnbffffhaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaddaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaabaaaaaaaaaaaaaaaadaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaafaaaaaaaaaaaaaaaadaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaggnraaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaapaaraaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaddddddddddddaaaaaaaaaaagfaaanaaaaaaaaaaaaaa", "aaaaaaaaaaaaaataaaaataaaaaaaaaadquqqoqqqqqoqqaaaaaaaaaaagfaafnraaaaaaaaaaaaa", "aaaaaaaaaaaastsssssstskaaaaaaaaaiittiitttiieeaaaaaaaaaapnghfnnnraaaaaaaaaaaa", "aaaaaaaaaaaaqtttttttttthaaaaaaaaitmiieiiidheeaaaaaaaaagpnnpnpnrrkaaaaaaaaaaa", "aaaaaaaaaaadtddjBBCdddthaaaaaaaaittiieiiidEditaaaaaaagpnnngnnnngkkaaaaaaaaaa", "aaaaaaaaaaaatdddddddddthaaaaaaaaitttmmtmtetetaaaaaaaagglnfhfffssskaaaaaaaaaa", "aaaaaaaaaaaatddDdCCdddthaaaaaaaaittieeiiidEdiaaaaaaahnnnfnnnggbfsbdaaaaaaaaa", "aaaaaaaaaaadtddhddddddthaaaaaaaaitttttttttttttaaaaaahnnfnwwwwwpfsrhaaaaaaaaa", "aaaaaaaaaaaatdddBBddddtdaaaaaaaaitiiiiiiivvhiaaaaaaanghnpwwwwwgghrbaaaaaaaaa", "aaaaaaaaaaaatdddddddddtdaaaaaaaaittitititvBhtaaaaaahnnhglglllwlghrkaaaaaaaaa", "aaaaaaaaaaaatttttttttttdaaaaaaaamtettttithhhitaaaaahnnhgnlplllpghrbaaaaaaaaa", "aaaaaaaaaaaadddddddddddaaaaaaaaamttitittthhhtaaaaaaarnhrnggpgnnghkkaaaaaaaaa", "aaaaaaaaaaabhhhhhhhhhhhdaaaaaaaaitititiiitttitaaaaadrdrplrrrxxlpbkkaaaaaaaaa", "aaaaaaaaaaebbbbhbbbbbfbbaaaaaaaamiiiitteiiiiiaaaaaadrdkrrrrsrrrrhkkaaaaaaaaa", "aaaaaaaaaabhhhhhhhhhhhhhaaaaaaaamiiiiqooiiiiiaaaaaaafbbbhbhbhffffbdaaaaaaaaa", "aaaaaaaakrhhhhhhhhhhhhhhtssssssntiiitmovtiiiitssrrskefeebootbtbehhebbaaaaaaa", "aaaaaaaanntttttttttwttttbpppnnlpttttttotkktttslllllstbekbqwekkbbdtbkgkaaaaaa", "aaaaaaabggngggggggtieggppppppppllllllimnllllslllpplllggnnutbrnpppgngggaaaaaa", "aaaaaaagkngpggggppgkegggpgppplpplllllummlllllggllllllllluikgpppppgnggnnaaaaa", "aaaaaakggggggggpppgggdmhdhhhhhhhhhhhdrlphdhhhddhhdhhhhheerppppggprrggggaaaaa", "aaaaaflggbppggplggglgpppllpppplleltllllllltlllelelltlllelppgglpppggggpgbaaaa", "aaaaadkkkkbkkkkbbkbkkbkbbbrbbkkkkbbbbkkkkbrkbbbbbkbbbkbkrkkkkkkbbbbkfkkhaaaa", "aaaaadkbbkebkkkkkkkkbkkdbkbbbbkkkkkkkkkkbbbkkkkkkdkbbkbkkbfffbbfbbbfbkkhaaaa", "aaaaaaddddedddddddddddheddhddddddddddddddddddddddddddddddddddddddddddddaaaaa", "aaaaaaadeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeaaaaaa", "aaaaaaadfhedeeeeeeeeeeeeeeefhhdfffffffffffffffffffeeeeeyeeeeeeeeedehfdaaaaaa", "aaaaaaadkbeeeddddddddddddeebkhrkkkkkddddhkkrrkdnkkeyebheeeenheeeedhrbdaaaaaa", "aaaaaaadkbdeedeeetttteeedeerbfkrrrkdennndfrkrrddkkeyebheyerbheededhrbeaaaaaa", "aaaaaaadkbdeevvvvvvvvveteeerbfrkkkkkfhhhhfkkkkfnkkeyebhezekdeeeddderkeaaaaaa", "aaaaaaadrkhtAAAAAAAAAAdthhekbfkkkkkkkkkkkkkbfkfnkheyebhievsteeeeedhrkdaaaaaa", "aaaaaaadrkhttttedrtttedskhekkhdeeeeeeddddeedddddkbeyebheuoudthhhfdhbkeaaaaaa", "aaaaaaadkkhtvvvvrbevvvtfsdskkheeeheeheehheeheednbkeyebheiqmdtfffkkerkeaaaaaa", "aaaaaaadkkhtyAAAvvvAyvtkehtkbhehhhhhhhhhhhhhhednkbeyebheiqmdthhhhherbdaaaaaa", "aaaaaaahkkheyAvAAAAAAvtkkhnkkdefbfffffffffffffenbbeyebheimmvtbbdbberbdaaaaaa", "aaaaaaarbkdkdtddttdttdhhbhtkkdebbbkkkkkkrkkkkkenbbedehhhtiiddfbhbferbeaaaaaa", "aaaaaaakfkesbssssbbbbbssssrbkdsrrsnsksksssssksesbferrrsbbbbbfssrsrekbdaaaaaa", "aaaaaaadbbdhhfhffhhhhhhhhdrbbdhhhhhhhhhhhhhhhhddbhehhhhhhhhhhdhhhddbbdaaaaaa", "aaaaaaaaadaaaaaaaaaaaaaaaaaadaaaaaaaaaaaaaaaaaaaadaaaaaaaaaaaaaaaaadaaaaaaaa"] },
};
// PROD: 1× fallback prints.
const PROD = {
  printFermentary: { w: 38, h: 32, pal: { a: 0xfff8e4, b: 0xfffffb, c: 0xffedb9, d: 0x44331a, e: 0x69522b, f: 0xfff8d6, g: 0x5e321a, h: 0x8c724d, i: 0xf2b87d, j: 0xcd945e, k: 0xe5aa6f, l: 0xffcc94, m: 0x28180f, n: 0xd59d68, o: 0x828e93, p: 0xffe4b2, q: 0xb07746, r: 0xdb6d26, s: 0xdbdcd1, t: 0xd15c1a, u: 0xa54818, v: 0xff8832, w: 0x7a3917, x: 0xeceee1, y: 0x9b5e32 },
    rows: ["aaabbbbbbbbbccccaaaaaaaaaaaaaddaaaaaaa", "aaabbbbbbbbbbcccccaaaaaaaaaaadddeeaaaa", "aaabbbbbbbbbbacccccaaaaaaaaaaadeeeaaaa", "aaabbbbbbbbbbaaccccaaaaaaahheddeieaaaa", "aaaccbbbbbbbbaacccccaaaaaahheddddheaaa", "aaacccbbbbbbbaaacccccaaaaaaadddddhllla", "aaaccccbbbbbbaaaaacccccaaaahheeddillla", "aaacccccaaabbaammmdllliaaaahhdddeellaa", "aaaccccccaabbaaeooooooepaaaaaddddlllla", "aaacccccccarraahoosppfhpaaaaatuuulllla", "aaacccccccrrtughoosppfhpkuuaatddulllla", "avvvcccccrrrturhhsspffhtttuqjttuunllla", "wwvvvcccjrrruurhhhhhhhetttwyrrtuuivvta", "wgvvvccjjrriiithddddddeyuuqqqytuuvvvwa", "agutttyynncppqqnjjhhqqjyqjiiqyyurvvrda", "amuuttyynnilqyyggggggggwqjqqqnytrtwwma", "amwwgtwwwwggwwwwwwwwwwwwwgyyegwtuwwwma", "aawugwwmmmmmmmmmmmmmmmmmmmmmmmmruwwwma", "aadugwttttuuaammaaaaaammmmrttttrwwwdaa", "aaddwwtttttttidjiiiiiikeqrrttttrwwwdaa", "aadwwwtttttttidkllllllleqtttttttwwddaa", "aawnhdurrtuuwiillllllllhqttrrtttwggdaa", "aawppwggggyyylllllllllljqwwwuttgmjhqaa", "ajjppjgmhhlneknnnlllllllngkhhggghlleja", "nnjppqqehhkkkkjjjjjkllllnekhhikqqllyja", "nnnppelllnnnnnnijjjjjjiijjkjjjjqdllyjj", "kpplkwlllllnhyinnjjjjjjjejnjjjjqdjjjjj", "ppppkynnnlinjjjjnnjjjjjjejnjjjjjgjjjjj", "ppppkhnnnnnnnnjjjnjjjjjjjjjjjjjjghjjjj", "jjjjjqqqqqqqqqqqqqqqqqqqqqqqqqqqyyqqqq", "jjjjjqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqq", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"] },
  printBakes: { w: 38, h: 32, pal: { a: 0xfff8e4, b: 0x613724, c: 0x464b42, d: 0x1d1214, e: 0x3e241b, f: 0x2a1b19, g: 0x6c563d, h: 0x6e3f28, i: 0x824527, j: 0x4d3125, k: 0xa4643a, l: 0x9e532a, m: 0xe88e46, n: 0xf4d19e, o: 0xc9773f, p: 0x342e2e, q: 0x272223 },
    rows: ["aaaaaaaaaaaaaaaaaaaaaaaaaaabaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaabaaaaaaaaaa", "aaaacccaaaaaaaaaaaaaaaaaaaaefaaaaaaaaa", "aaaaccccaahhaaaaaaaaaaaaaafjfaaaaaaaaa", "aaaggcccaggkkaaaaaaaaaaaabbjfaaaaaaaaa", "aaaggcckkgglggaaaaaaaaaaabbhhfaaaaaaaa", "aaaailbkkghllkjaaaaaaaaaalmmmkaaaaaaaa", "aaalilikkgillkkiaaaaaaaaaammmaaaaaaaaa", "aaalkkkkkkkkkkiiaaaaaaaaaaaaaaaaaaaaaa", "aaaeeebbbbbbbeeeaaaaaaaaaaaaaaaaaaaaaa", "aaaaaeaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaalaaaaaaa", "aaaaaaaaaaaaaaaffffffffaaaaaakkkaaaaaa", "aaaadddddddaaaagkkkkkkgaaaaakkkklaaaaa", "aaajjjjjjjeaaaappppppqqaaaaaookkllaaaa", "aaajpccqqffaaaapqqqpqqqaaaaooollllbaaa", "aaajpcccqffaaaapppppppqaaaiollllllhaaa", "aaajppcpqfeaaaapqpppqpqaaalolmnnmiieaa", "aaajppppqqeaaaapqqqqqqqaaalllmmmmiieaa", "aaajjjjjjjeaaaapqpqqpqqaaalllmmmmiieaa", "aaagggghhgbaaaapppppppqaaabhiiiiibbbaa", "aajhppppppqoooopppgppppkoobeeiheeebeaa", "hkkhhhhbghiooookkkgikkkmmmookgiikliooi", "kkoooooookloooooooiioooooooooogmmooook", "kkooooooolkkkkkkkkmmkkkkkkkkkoooooookk", "bbhhhhhhhhhhhhiiiiiiiiiihhhhhhhhhhhhbb", "efffffffffddeeeeeeeeeeeeeffffffffffffe", "ajjdddddddddbbhhhbbbjhhheeedfpffddfjja", "ahjddqqdddddibbiibhhbiiiiechpphdddfhba", "ahbqcccccpffibbhhhbbbbbbijpbqpjdddfhba", "ahbfpppppphjihdddddddddfijpbqggebbehba"] },
};

// ───────────────────────────────────────────────────────────── R6 Style Council 2 · Neon ("Scene up")
// Full native 2× fine-grid renderer (1104 × 630): lifts the entire bakery room, counter, case,
// frames, lighting and props to the production illustrations' warm lofi pixel language so the
// production goods and framed prints sit completely natively on one unified pixel grid.


const W = size.w, H = size.h, CX = W / 2;
const S = PROD_HI; // 2 fine px per scene px
const FW = W * S, FH = H * S, FCX = CX * S;

const CL = 44, CR = W - 44;
const GLASS0 = TOPF + 3, SHELF = GLASS0 + 16, DECK = GLASS0 + 44, CASEB = DECK + 4;
const APRON = 3, PLATE_H = 14, PLINTH0 = CASEB + APRON, CARD_H = 88;
const PLATE0 = PLINTH0 + 3, CARD0 = PLATE0 + PLATE_H, FOOT = CARD0 + CARD_H + 4, KICK = FOOT + 3;
const WAINSCOT = 90, WALLBASE = 144, VP = { x: CX, y: 60 };
const LAMPS = [CX - 140, CX, CX + 140], LAMP_Y = 12;
const OVEN = { x0: CR - 70, x1: CR, y0: 0, clockY: 13, mouth: { x: CR - 52, y: 40, w: 34, h: 28 } };
const OVEN2 = { x0: OVEN.x0 * S, x1: OVEN.x1 * S, y0: OVEN.y0 * S, clockY: OVEN.clockY * S, mouth: { x: OVEN.mouth.x * S, y: OVEN.mouth.y * S, w: OVEN.mouth.w * S, h: OVEN.mouth.h * S } };

const inner = (n) => ({ x0: bayX(n) + 3, x1: bayX(n) + BAY - 3 });
const G0 = LEFT, G1 = RIGHT;
const MULLIONS = [bayX(1), bayX(3)];
const SHELF_W = 30;
const BASE = DECK - 1, ON_SHELF = SHELF - 1, ON_TOP = TOPF - 2;

/** Exported layout boxes in logical scene pixels, identical to scene.mjs, so fold & cards stay exact. */
export const cards = [0, 1, 2, 3].map((n) => ({ x: bayX(n) + 3, y: CARD0, w: BAY - 6, h: CARD_H }));
export const tags = [0, 1, 2, 3].map((n) => ({ x: bayX(n) + 3, y: PLATE0, w: BAY - 6, h: PLATE_H }));
export const columns = [0, 1, 2, 3].map((n) => ({ x: bayX(n), y: TOPF, w: BAY, h: FOOT - TOPF, glass: GLASS0 }));
export const board = { x: CX - 32, y: TOPF - 4 - 54, w: 64, h: 54 };
export const boardFace = { x: board.x + 4, y: board.y + 4, w: board.w - 8, h: board.h - 12 };



const GOODS_AT = { notebook: [0, -12], camera: [0, 17], folder: [1, 0], server: [3, -22], oven: [3, -2] };
export const goods = Object.entries(GOODS_AT).map(([name, [bay, dx]]) => {
  const sp = GOODS[name], w = sp.w / hi, h = sp.h / hi, x = Math.round(bayC(bay) + dx - w / 2);
  return { name, bay, x, y: BASE - h + 1 + sp.hang, w, h };
});
// Round 11 (Gustav, 9 December): one picture on the wall. The Complete Bakes print between the left and
// middle lamps is gone; The Fermentary print stays above Gustav, a little up and to the right, so it
// clears his hair. It no longer sits exactly between the lamps. [x, y] is the frame's top left corner.
const PRINTS_AT = { printFermentary: [CX + 70 - 23 + 7, 11] };
export const prints = Object.entries(PRINTS_AT).map(([name, [x, y]]) => ({ name, x: x + 4, y: y + 4, w: 38, h: 32 }));
export const crops = [0, 1, 2, 3].map((n) => ({ x: bayX(n) - 2, y: n === 2 ? TOP - 58 : n === 0 ? TOP - 36 : TOP - 30, w: BAY + 4, h: PLINTH0 - (n === 2 ? TOP - 58 : n === 0 ? TOP - 36 : TOP - 30) }));

const toVP = (x0, y0) => (x) => y0 + ((x - x0) * (y0 - VP.y * S)) / (x0 - VP.x * S);
const baseL = toVP(CL * S, WALLBASE * S), railL = toVP(CL * S, WAINSCOT * S);
const baseR = toVP(CR * S, WALLBASE * S), railR = toVP(CR * S, WAINSCOT * S);

export const PAPER = "#fbf3e2", PLATE = "#3a2c25", PLATE_NIGHT = "#2a1f19";

const caseInk = {
  backTop: hex("#f9ebd0"), backGlow: hex("#f4e2c2"), back: hex("#ebd6b4"), backLow: hex("#dfc59d"),
  light: hex("#fff5d8"),
  shelfHi: hex("#f7fbfa"), shelf: hex("#dfefef"), shelfMid: hex("#b7d0d2"), shelfEdge: hex("#8ba7ad"),
  deckHi: hex("#f0cf9e"), deck: hex("#e5bc89"), deckShade: hex("#cf9b66"),
  paper: hex(PAPER), paperLine: hex("#d4bc98"),
  plate: hex(PLATE), plateLow: hex("#261c17"), plateHi: hex("#493a31"), plateDust: hex("#45372f"),
  plateNight: hex(PLATE_NIGHT), plateNightLow: hex("#19120e"),
};

function smoothNoise(t, seed) {
  const i = Math.floor(t), f = t - i, s = f * f * (3 - 2 * f);
  return noise(i, 0, seed) * (1 - s) + noise(i + 1, 0, seed) * s;
}

// ───────────────────────────────────────────────────────────── 2× room architecture

/** Warm plaster wall, chair rail and beadboard, painted as smooth colour with a hand-trowelled drift.
    The side walls keep their perspective and sit one step deeper in tone. No corner lines. */
function paintWall(b) {
  const cl = CL * S, cr = CR * S, wains = WAINSCOT * S, topLim = (TOP + 12) * S;
  const drift = (x, y) => 1 + (fbm(x / 96, y / 64, 3) - 0.5) * 0.12 + (fbm(x / 14, y / 11, 9, 2) - 0.5) * 0.035;
  const surface = (x, y, rail, k0, groove) => {
    const m = drift(x, y) * k0;
    if (y < rail - 3) return shd(FK.plaster, m);
    if (y < rail + 3) return y === rail - 3 ? shd(FK.railHi, k0) : y === rail + 2 ? shd(FK.railLo, k0) : shd(FK.rail, m);
    return shd(FK.wains, m * groove * (y === rail + 3 ? 0.9 : 1));
  };
  for (let y = 0; y < topLim; y++) for (let x = cl; x <= cr; x++) {
    const gx = (((x - FCX) % 20) + 20) % 20;
    b.px(x, y, surface(x, y, wains, 1, gx === 0 ? 0.87 : gx === 1 ? 1.05 : 1));
  }
  const side = (x, base, rail, k0, groove) => {
    for (let y = 0; y < base; y++) {
      if (y >= base - 8) { b.px(x, y, shd(FK.rail, k0 * (y === base - 8 ? 1.08 : y > base - 3 ? 0.8 : 0.95))); continue; }
      b.px(x, y, surface(x, y, rail, k0, groove));
    }
  };
  const seams = [10, 24, 40, 58, 78];
  for (let x = 0; x < cl; x++) {
    const d = cl - x;
    side(x, Math.round(baseL(x)), Math.round(railL(x)), 0.95 - (d / cl) * 0.05, seams.includes(d) ? 0.87 : seams.includes(d + 1) ? 1.05 : 1);
  }
  for (let x = cr + 1; x < FW; x++) {
    const d = x - cr;
    side(x, Math.round(baseR(x)), Math.round(railR(x)), 0.9 - (d / (FW - cr)) * 0.05, seams.includes(d) ? 0.87 : seams.includes(d - 1) ? 1.05 : 1);
  }
  // the corners only gather a little shade
  for (let d = 0; d < 10; d++) {
    const a = (10 - d) * 0.016;
    b.tintRect(cl - d, 0, 1, WALLBASE * S, UMBER, a); b.tintRect(cl + 1 + d, 0, 1, WALLBASE * S, UMBER, a * 0.7);
    b.tintRect(cr + d, 0, 1, WALLBASE * S, UMBER, a); b.tintRect(cr - 1 - d, 0, 1, WALLBASE * S, UMBER, a * 0.7);
  }
}

// One wide, grand arched bakery window on the left wall (matching Resources' tall window proportions).
const WINS = [{ cx: 100 * S, top: 6 * S, hw: 28 * S, bot: (WAINSCOT - 2) * S, moon: true }];
let skyM = EMIS;
function skyDay(x, y, w) {
  const v = (y - w.top) / (w.bot - w.top), D = SKY_DAY;
  let c = v < 0.46 ? mixColor(D.top, D.mid, v / 0.46) : mixColor(D.mid, D.low, (v - 0.46) / 0.54);
  const n = fbm(x / 40 + 3, y / 13, 41, 3);
  const cl = fsmooth(0.5, 0.68, n) * (1 - fsmooth(0.6, 0.86, v));
  if (cl > 0) c = mixColor(c, mixColor(D.cloudLo, D.cloudHi, fsmooth(0.42, 0.62, fbm(x / 40 + 3.12, (y + 4) / 13, 41, 3))), cl * 0.9);
  const sd = Math.hypot(x - (w.cx - w.hw * 1.2), y - (w.top + w.hw * 0.7));
  c = mixColor(c, D.sun, 0.62 * Math.exp(-((sd / (w.hw * 1.5)) ** 2)));
  const hb = w.bot - 5;
  const far = hb - 11 - fbm(x / 30, 1, 51, 2) * 13;
  if (y > far) c = mixColor(D.hillFar, D.hillFarLo, fclamp((y - far) / 18, 0, 1));
  const near = hb - 4 - fbm(x / 14, 2, 53, 2) * 8 - vnoise(x / 3.2, 7, 57) * 3;
  if (y > near) c = mixColor(D.hillNear, D.hillNearLo, fclamp((y - near) / 10, 0, 1));
  skyM = EMIS;
  return c;
}
function skyNight(x, y, w, stars) {
  const v = (y - w.top) / (w.bot - w.top), N = SKY_NIGHT, qx = x >> 1, qy = y >> 1;
  let c = v < 0.6 ? mixColor(N.top, N.mid, v / 0.6) : mixColor(N.mid, N.low, (v - 0.6) / 0.4);
  const cl = fsmooth(0.56, 0.76, fbm(x / 34 + 9, y / 11, 43, 3)) * 0.42;
  c = mixColor(c, N.cloud, cl);
  skyM = EMIS_SOFT;
  if (w.moon) {
    const mx = w.cx - w.hw * 0.3, my = w.top + w.hw * 1.02;
    const d1 = Math.hypot(qx * 2 + 1 - mx, qy * 2 + 1 - my), d2 = Math.hypot(qx * 2 + 1 - (mx + 4.6), qy * 2 + 1 - (my - 3));
    c = mixColor(c, N.moonGlow, 0.55 * Math.exp(-((Math.hypot(x - mx, y - my) / 20) ** 2)));
    if (d1 < 8.6 && d2 > 7.2) { skyM = EMIS_HOT; return N.moon; }
  }
  const hb = w.bot - 5;
  const far = hb - 10 - fbm(x / 28, 1, 51, 2) * 12;
  const near = hb - 4 - fbm(x / 13, 2, 53, 2) * 7 - vnoise(x / 3.2, 7, 57) * 3;
  if (y > near) {
    if (!w.moon && qx === ((w.cx + Math.round(w.hw * 0.42)) >> 1) && qy === (Math.round(near) + 5) >> 1) { skyM = EMIS; return N.lit; }
    return N.hillNear;
  }
  if (y > far) return N.hillFar;
  if (cl < 0.1 && noise(qx, qy, 77) > 0.987) {
    skyM = EMIS;
    if (stars && !(x & 1) && !(y & 1)) stars.push(x, y);
    return noise(qx, qy, 78) > 0.62 ? N.star : N.starDim;
  }
  return c;
}
function paintWindow(b, w, dark, stars) {
  const { cx, top, hw, bot } = w, R = hw, sy = top + R, FT = 5, span = bot - sy;
  const bars = [sy, sy + Math.round(span * 0.36), sy + Math.round(span * 0.7)];
  const isBar = (y) => bars.some((v) => y >= v && y < v + 2);
  for (let y = top - 4; y <= bot; y++) for (let x = cx - hw - 4; x <= cx + hw + 4; x++) {
    const d = y >= sy ? Math.min(hw - Math.abs(x - cx + 0.5), bot - y) : R - Math.hypot(x - cx + 0.5, y - sy);
    if (d < -3.4) continue;
    if (d < 0) { b.tint(x, y, UMBER, 0.1 + (d + 3.4) * 0.035); continue; } // the reveal where the plaster turns in
    if (d < FT) {
      const k = (d < 1.5 ? 0.74 : d < 3.6 ? 1.06 : 0.64) * (1 + (fbm(x / 3.6, y / 18, 31, 2) - 0.5) * 0.18);
      b.depth(2, () => b.px(x, y, shd(FK.oak, k)));
      continue;
    }
    if (x === cx || x === cx - 1 || isBar(y)) { b.depth(2, () => b.px(x, y, shd(FK.oak, dark ? 0.86 : 0.6))); continue; }
    const c = dark ? skyNight(x, y, w, stars) : skyDay(x, y, w);
    b.depth(0, () => b.px(x, y, c), skyM);
  }
  // oak sill
  const sx = cx - hw - 6, sw = hw * 2 + 12;
  b.depth(4, () => {
    for (let j = 0; j < 7; j++) for (let i = 0; i < sw; i++) {
      const k = (j === 0 ? 1.3 : j < 4 ? 1.08 : j < 6 ? 0.9 : 0.66) * (1 + (fbm((sx + i) / 24, j / 2, 33, 2) - 0.5) * 0.16);
      b.px(sx + i, bot + 1 + j, shd(FK.oak, k));
    }
  });
  for (let j = 0; j < 6; j++) b.tintRect(sx + 3, bot + 8 + j, sw - 3, 1, UMBER, 0.2 - j * 0.033);
}

/** Perspective floorboards as soft planks: tone drift and gentle seams, no hard lines. */
function paintFloor(b) {
  const cl = CL * S, cr = CR * S, vpx = VP.x * S, vpy = VP.y * S;
  const plank = (x, y) => Math.floor(((x - vpx) / (y - vpy)) * 5.6 + 400.5);
  const joint = (p, y) => Math.floor((18800 / (y - vpy)) * 0.1 + noise(p, 0, 7) * 3);
  b.depth(33, () => {
    for (let x = 0; x < FW; x++) {
      const y0 = x < cl ? Math.round(baseL(x)) : x > cr ? Math.round(baseR(x)) : WALLBASE * S;
      for (let y = y0; y < FH; y++) {
        const p = plank(x, y), seam = plank(x + 1, y) !== p || joint(p, y) !== joint(p, y + 1);
        let k = 0.9 + noise(p, joint(p, y), 41) * 0.2 + (fbm(x / 34, y / 3, 42, 2) - 0.5) * 0.12 - ((y - y0) / (FH - y0)) * 0.06;
        if (seam) k *= 0.8;
        b.px(x, y, shd(FK.floor, k));
      }
    }
  });
}

/** 2× Walnut frame with crisp dark espresso outline, wood grain, beveled mat, fine hanging wire & 2× production print. */
function prodFrame(b, name, x1x, y1x) {
  const x = x1x * S, y = y1x * S, fw = 92, fh = 80;
  const sp = PRINTS_FINE[name];
  b.depth(3, () => {
    // Soft wall cast shadow right & bottom of frame
    b.tintRect(x + 3, y + fh, fw, 4, ink.out, 0.14);
    b.tintRect(x + fw, y + 3, 4, fh, ink.out, 0.14);
    // Fine 2× hanging wire + delicate wall shadow + brass nail
    const nx = x + (fw >> 1), ny = y - 10;
    b.line(nx, ny + 3, nx - 15, y, ink.out, 0.13);
    b.line(nx + 2, ny + 3, nx + 17, y, ink.out, 0.13);
    b.line(nx - 1, ny + 2, nx - 16, y, ink.walnut);
    b.line(nx + 1, ny + 2, nx + 16, y, ink.walnut);
    b.rect(nx - 1, ny - 1, 3, 3, ink.out);
    b.px(nx, ny, ink.brassLight); b.px(nx, ny + 1, ink.brassDark);

    // Mitred walnut frame (4 fine px thick: outer dark outline, warm bevel, walnut body, inner rebate)
    b.rect(x, y, fw, fh, ink.out);
    b.rect(x + 1, y + 1, fw - 2, fh - 2, ink.mid);
    woodGrain2x(b, x + 1, y + 1, fw - 2, fh - 2, tones.frame, 88, false, 0.7);
    b.rect(x + 1, y + 1, fw - 2, 1, ink.lip); b.rect(x + 1, y + 1, 1, fh - 2, ink.pale);
    b.rect(x + 1, y + fh - 2, fw - 2, 1, ink.shade); b.rect(x + fw - 2, y + 1, 1, fh - 2, ink.shade);
    b.frame(x + 4, y + 4, fw - 8, fh - 8, ink.dark);

    // Cream archival mat with beveled cutout window
    b.rect(x + 5, y + 5, fw - 10, fh - 10, ink.paper);
    b.tintRect(x + 5, y + 5, fw - 10, 1, ink.out, 0.14); // top frame cast shadow onto mat
    b.tintRect(x + 5, y + 5, 1, fh - 10, ink.out, 0.1);
    const ax = x + 8, ay = y + 8;
    b.rect(ax - 1, ay - 1, sp.w + 2, 1, ink.flour);
    b.rect(ax - 1, ay - 1, 1, sp.h + 2, ink.flour);
    b.rect(ax - 1, ay + sp.h, sp.w + 2, 1, ink.card);
    b.rect(ax + sp.w, ay - 1, 1, sp.h + 2, ink.card);

    // Paint the 2× production print directly on the scene's own 2× grid!
    b.sprite(sp.rows, sp.pal, ax, ay);
  });
}

function paintWallThings(b) {
  // Round 25: single wide arched window left, wall shelf restored to its original calm spot beside it,
  // and The Fermentary print above Gustav. Clean, balanced wall with no crowded corner notes.
  paintShelf(b, 168 * S, 62 * S);
  for (const [name, [x, y]] of Object.entries(PRINTS_AT)) prodFrame(b, name, x, y);
}

// ───────────────────────────────────────────────────────────── 2× display case & counter

/** Rich 2× honey-oak counter top with horizontal wood grain & beveled bullnose edge. */
function paintTop(b) {
  const x0 = (LEFT - POST - 3) * S, w = (RIGHT - LEFT + POST * 2 + 6) * S;
  const top = TOP * S, topf = TOPF * S;
  for (let y = top; y < topf; y++) {
    const col = y === top ? ink.out : y === top + 1 ? ink.shade : y === top + 2 ? ink.warm : mixColor(ink.top, ink.pale, ((y - top) / (topf - top)) * 0.35);
    b.depth(16 + Math.floor((y - top) / 2), () => b.rect(x0, y, w, 1, col));
  }
  // Subtle wood plank seam halfway across top surface
  b.tintRect(x0 + 2, top + 8, w - 4, 1, ink.shade, 0.25);
  woodGrain2x(b, x0 + 1, top + 2, w - 2, topf - top - 2, tones.top, 51, false, 1.0);
  // long soft oak figure over the plank grain, as on the Resources counter
  model(b, x0 + 1, top + 2, w - 2, topf - top - 2, (i, j, x, y) => 0.99 + (fbm(x / 74, y / 2.6, 91, 3) - 0.5) * 0.3);
  // Crisp outer left/right edge outlines
  b.depth(24, () => {
    b.rect(x0, top, 1, topf - top + 5, ink.out);
    b.rect(x0 + w - 1, top, 1, topf - top + 5, ink.out);
    // Beveled bullnose front face (6 fine px)
    b.rect(x0 + 1, topf, w - 2, 1, ink.woodHi);
    b.rect(x0 + 1, topf + 1, w - 2, 1, ink.lip);
    b.rect(x0 + 1, topf + 2, w - 2, 1, ink.pale);
    b.rect(x0 + 1, topf + 3, w - 2, 1, ink.warm);
    b.rect(x0 + 1, topf + 4, w - 2, 1, ink.shade);
    b.rect(x0 + 2, topf + 5, w - 4, 1, ink.out);
  });
}

/** 2× Case interior: smooth illuminated gradient back, beadboard grooves, crisp 2× glass shelves & oak deck. */
function paintCaseBack(b) {
  const g0 = G0 * S, g1 = G1 * S, gl0 = GLASS0 * S, sh = SHELF * S, dk = DECK * S;
  b.depth(26, () => {
    // Smooth warm vertical lighting falloff down the case back
    for (let y = gl0; y < dk; y++) {
      const u = (y - gl0) / (dk - gl0);
      const col = u < 0.16 ? mixColor(caseInk.backTop, caseInk.backGlow, u / 0.16)
        : u < 0.55 ? mixColor(caseInk.backGlow, caseInk.back, (u - 0.16) / 0.39)
        : mixColor(caseInk.back, caseInk.backLow, (u - 0.55) / 0.45);
      b.rect(g0, y, g1 - g0, 1, col);
    }
    // Delicate 2× vertical beadboard joints (shadow + highlight pair)
    for (let x = g0 + 4; x < g1 - 4; x++) {
      const m = ((x - FCX) % 38 + 38) % 38;
      if (m === 0) b.tintRect(x, gl0 + 6, 1, dk - gl0 - 6, ink.tan, 0.32);
      else if (m === 1) b.tintRect(x, gl0 + 6, 1, dk - gl0 - 6, ink.card, 0.25);
    }
    // Top header recess shadow + warm ambient occlusion at deck join
    b.rect(g0, gl0, g1 - g0, 2, ink.shade);
    b.tintRect(g0, gl0 + 4, g1 - g0, 3, ink.out, 0.08);
    b.tintRect(g0, dk - 3, g1 - g0, 3, ink.out, 0.08);
  });
  // Emissive warm showcase tube light along the top
  b.depth(26, () => {
    b.rect(g0 + 2, gl0 + 2, g1 - g0 - 4, 2, caseInk.light);
    b.rect(g0 + 2, gl0 + 2, g1 - g0 - 4, 1, ink.card);
  }, EMIS);

  // Short side glass shelves with true 2× glass bevel, underside shadow & brass brackets
  b.depth(27, () => {
    for (let n = 0; n < 4; n++) {
      const { x0, x1 } = inner(n);
      const fx0 = x0 * S, fx1 = x1 * S, sw = SHELF_W * S;
      for (const sx of [fx0, fx1 - sw]) {
        const isLeft = sx === fx0;
        // Soft shadow cast onto back wall below shelf
        b.tintRect(sx, sh + 4, sw, 4, ink.out, 0.09);
        b.tintRect(sx, sh + 8, sw, 2, ink.out, 0.04);
        // Glass slab (4 fine px thick)
        b.rect(sx, sh, sw, 1, caseInk.shelfHi);
        b.rect(sx, sh + 1, sw, 1, caseInk.shelf);
        b.rect(sx, sh + 2, sw, 1, caseInk.shelfMid);
        b.rect(sx, sh + 3, sw, 1, caseInk.shelfEdge);
        // Edge glass glint on open end
        b.rect(isLeft ? sx + sw - 1 : sx, sh, 1, 4, caseInk.shelfHi);
        // Wall post mounting clip + front brass pin bracket
        const kx = isLeft ? sx : sx + sw - 4;
        b.rect(kx, sh + 2, 4, 4, ink.out);
        b.rect(kx + 1, sh + 2, 2, 3, ink.shade);
        const bx = isLeft ? sx + sw - 7 : sx + 3;
        b.rect(bx, sh + 4, 4, 3, ink.brassOut);
        b.rect(bx + 1, sh + 4, 2, 2, ink.brass);
        b.px(bx + 1, sh + 4, ink.brassLight);
      }
    }
  });

  // Oak deck floor & beveled front trim
  b.depth(29, () => {
    b.rect(g0, dk, g1 - g0, 4, caseInk.deck);
    b.rect(g0, dk, g1 - g0, 1, caseInk.deckHi);
    b.rect(g0, dk + 3, g1 - g0, 1, caseInk.deckShade);
    woodGrain2x(b, g0, dk + 1, g1 - g0, 3, { dark: ink.pale, light: caseInk.deckHi }, 57, false, 0.65);
    b.rect(g0, dk + 4, g1 - g0, 4, ink.mid);
    b.rect(g0, dk + 4, g1 - g0, 1, ink.warm);
    b.rect(g0, dk + 7, g1 - g0, 1, ink.out);
  });
}

/** 2× Front showcase glass: smooth curved upper bend reflection + crisp diagonal glare ribbons. */
function paintGlass(b, theme, rect) {
  const dark = theme === "dark", shine = dark ? hex("#ffe8c2") : hex("#ffffff"), k = dark ? 0.52 : 1;
  const g0 = G0 * S, g1 = G1 * S, gl0 = GLASS0 * S, dk = DECK * S;
  const rx0 = rect ? Math.max(g0, rect[0]) : g0, rx1 = rect ? Math.min(g1, rect[2]) : g1;
  const ry0 = rect ? Math.max(gl0 + 4, rect[1]) : gl0 + 4, ry1 = rect ? Math.min(dk, rect[3]) : dk;
  if (rx0 >= rx1 || ry0 >= ry1) return;

  // Subtle cool/warm glass tint
  b.tintRect(rx0, ry0, rx1 - rx0, ry1 - ry0, dark ? ink.fire : ink.bluePale, dark ? 0.035 : 0.085);
  // Smooth 10-fine-px curved top specular band
  [0.54, 0.46, 0.38, 0.3, 0.24, 0.18, 0.13, 0.09, 0.06, 0.03].forEach((a, j) => {
    const y = gl0 + 4 + j;
    if (y >= ry0 && y < ry1) b.tintRect(rx0, y, rx1 - rx0, 1, shine, a * k);
  });
  const bendY = gl0 + 16;
  if (bendY >= ry0 && bendY < ry1) b.tintRect(rx0, bendY, rx1 - rx0, 1, dark ? ink.brassDark : ink.slateLight, dark ? 0.11 : 0.15);

  const len = dk - gl0 - 20;
  for (let n = 0; n < 4; n++) {
    const { x0, x1 } = inner(n);
    const fx0 = x0 * S, fx1 = x1 * S;
    if (fx1 < rx0 || fx0 > rx1) continue;
    // Primary crisp diagonal reflection ribbon
    for (let i = 0; i < len; i++) {
      const gx = fx0 + 30 - Math.floor(i * 0.5), gy = gl0 + 18 + i;
      if (gx < fx0 || gy < ry0 || gy >= ry1) continue;
      if (gx >= rx0 && gx < rx1) b.tint(gx, gy, shine, 0.28 * k);
      if (gx + 1 >= rx0 && gx + 1 < rx1) b.tint(gx + 1, gy, shine, 0.32 * k);
      if (gx + 2 >= rx0 && gx + 2 < rx1) b.tint(gx + 2, gy, shine, 0.22 * k);
      if (gx + 3 >= rx0 && gx + 3 < rx1) b.tint(gx + 3, gy, shine, 0.1 * k);
    }
    // Secondary thin diagonal glint
    for (let i = 0; i < len - 10; i++) {
      const gx = fx0 + 44 - Math.floor(i * 0.5), gy = gl0 + 22 + i;
      if (gx < fx0 || gy < ry0 || gy >= ry1) continue;
      if (gx >= rx0 && gx < rx1) b.tint(gx, gy, shine, 0.16 * k);
      if (gx + 1 >= rx0 && gx + 1 < rx1) b.tint(gx + 1, gy, shine, 0.12 * k);
    }
    // Subtle vertical glass-edge highlight
    for (let y = Math.max(gl0 + 16, ry0); y < Math.min(dk - 4, ry1); y++) {
      if (fx1 - 8 >= rx0 && fx1 - 8 < rx1) b.tint(fx1 - 8, y, shine, 0.14 * k);
      if (fx1 - 7 >= rx0 && fx1 - 7 < rx1) b.tint(fx1 - 7, y, shine, 0.08 * k);
    }
  }
}

/** 2× Beveled walnut end posts & slim mullions with dark hairline outlines. */
function paintPosts(b) {
  const gl0 = GLASS0 * S, cb = CASEB * S, ft = FOOT * S;
  b.depth(33, () => {
    for (const x1x of MULLIONS) {
      const x = x1x * S - 2;
      b.rect(x - 1, gl0, 8, cb - gl0, ink.out);
      b.rect(x, gl0, 6, cb - gl0, ink.mid);
      b.rect(x, gl0, 1, cb - gl0, ink.lip);
      b.rect(x + 1, gl0, 1, cb - gl0, ink.pale);
      b.rect(x + 4, gl0, 1, cb - gl0, ink.wood);
      b.rect(x + 5, gl0, 1, cb - gl0, ink.shade);
      woodGrain2x(b, x + 1, gl0, 4, cb - gl0, tones.frame, 91, true, 0.6);
    }
  });
  b.depth(33, () => {
    for (const [x1x, lit] of [[LEFT - POST, true], [RIGHT, false]]) {
      const x = x1x * S;
      b.rect(x - 1, gl0 - 2, 10, ft - gl0 + 2, ink.out);
      b.rect(x, gl0 - 2, 8, ft - gl0 + 2, ink.mid);
      woodGrain2x(b, x + 1, gl0, 6, ft - gl0, tones.frame, 93, true, 0.7);
      b.rect(x, gl0 - 2, 1, ft - gl0 + 2, lit ? ink.lip : ink.pale);
      b.rect(x + 1, gl0 - 2, 1, ft - gl0 + 2, lit ? ink.pale : ink.warm);
      b.rect(x + 6, gl0 - 2, 1, ft - gl0 + 2, ink.wood);
      b.rect(x + 7, gl0 - 2, 1, ft - gl0 + 2, ink.shade);
    }
  });
}

/** 2× Panelled wooden base, recessed frames, centre slats & crisp 2× inlaid boule mark, foot & kickboard. */
function paintBase(b) {
  const x0 = LEFT * S, w = (RIGHT - LEFT) * S, ends = (LEFT - POST) * S, span = (RIGHT - LEFT + POST * 2) * S;
  const cb = CASEB * S, pl0 = PLINTH0 * S, ft = FOOT * S, kk = KICK * S;
  b.depth(39, () => b.rect(x0, cb, w, ft - cb, ink.wood));
  woodGrain2x(b, x0, cb, w, ft - cb, tones.front, 53, false, 1.0);
  b.depth(39, () => {
    b.rect(x0, cb, w, 1, ink.pale);
    b.rect(x0, cb + 1, w, 1, ink.mid);
    const y = pl0, h = ft - pl0 - 2;
    const recess = (x, pw, fill) => {
      b.frame(x, y, pw, h, ink.out);
      b.frame(x + 1, y + 1, pw - 2, h - 2, ink.dark);
      b.rect(x + 2, y + 2, pw - 4, 2, ink.shade);
      b.rect(x + 2, y + 2, 2, h - 4, ink.shade);
      b.rect(x + 2, y + h - 4, pw - 4, 2, ink.mid);
      b.rect(x + pw - 4, y + 2, 2, h - 4, ink.mid);
      if (fill) b.rect(x + 4, y + 4, pw - 8, h - 8, ink.shade);
    };
    for (let n = 0; n < 4; n++) recess(bayX(n) * S + 2, BAY * S - 4, true);

    // Centre panel: three grooved slats & inlaid 2× boule medallion
    const px0 = (bayX(1) + BAY + 2) * S, pw = (PIER - 4) * S, my = y + Math.round(h / 2) - 14;
    recess(px0, pw, false);
    for (const sx of [px0 + 12, px0 + 24]) {
      b.rect(sx, y + 6, 1, h - 12, ink.dark);
      b.rect(sx + 1, y + 6, 1, h - 12, ink.shade);
      b.rect(sx + 2, y + 6, 1, h - 12, ink.mid);
    }
    b.rect(px0 + 6, my, pw - 12, 26, ink.wood);
    b.frame(px0 + 6, my, pw - 12, 26, ink.shade);
    bouleMark.forEach((row, j) => [...row].forEach((cell, i) => {
      if (cell === "1") {
        b.rect(FCX - 10 + i * 2, my + 6 + j * 2, 2, 2, ink.pale);
        b.px(FCX - 10 + i * 2, my + 6 + j * 2, ink.lip);
      }
    }));

    // Sculpted baseboard molding
    b.rect(ends - 1, ft, span + 2, 7, ink.out);
    b.rect(ends, ft, span, 6, ink.wood);
    b.rect(ends, ft, span, 1, ink.pale);
    b.rect(ends, ft + 1, span, 1, ink.mid);
    b.rect(ends, ft + 4, span, 2, ink.shade);
  });
  // Recessed kickboard + soft floor shadow beneath
  b.depth(36, () => {
    b.rect(ends + 6, kk, span - 12, 12, ink.dark);
    b.rect(ends + 6, kk, span - 12, 2, ink.out);
    b.rect(ends + 6, kk + 11, span - 12, 1, ink.out);
    b.tintRect(ends + 4, kk + 12, span - 8, 4, ink.out, 0.2);
  });
  woodGrain2x(b, ends + 6, kk + 2, span - 12, 9, tones.dark, 54, false, 0.8);
}

/** 2× Paper menu card with crisp border & subtle shadow inside panel recess. */
function paintCard(b, r, theme) {
  const dark = theme === "dark", face = dark ? ink.cardDark : caseInk.paper, edge = dark ? ink.cardDarkLine : caseInk.paperLine;
  const x = r.x * S, y = r.y * S, w = r.w * S, h = r.h * S;
  if (!dark) {
    b.tintRect(x + 2, y + h, w, 2, ink.out, 0.28);
    b.tintRect(x + w, y - PLATE_H * S + 2, 2, h + PLATE_H * S, ink.out, 0.28);
  }
  b.rect(x, y, w, h, face);
  b.rect(x, y + h - 2, w, 2, edge);
  b.rect(x + w - 2, y, 2, h, edge);
  if (dark) b.rect(x, y, 2, h, edge);
}

/** 2× Slate name plate with subtle chalk dust & recessed inner bevel. */
function paintTag(b, r, theme) {
  const dark = theme === "dark", face = dark ? caseInk.plateNight : caseInk.plate, low = dark ? caseInk.plateNightLow : caseInk.plateLow;
  const x = r.x * S, y = r.y * S, w = r.w * S, h = r.h * S;
  b.rect(x, y, w, h, face);
  if (!dark) for (let j = y + 2; j < y + h - 2; j++) for (let i = x + 2; i < x + w - 2; i++) {
    if (noise(Math.floor(i / 14), Math.floor(j / 6), 311) > 0.76 && noise(Math.floor(i / 3), j >> 1, 312) > 0.68) b.px(i, j, caseInk.plateDust);
  }
  b.rect(x, y, w, 2, low);
  b.rect(x, y, 2, h, low);
  b.rect(x, y + h - 2, w, 2, low);
  if (!dark) b.rect(x + 2, y + 2, w - 4, 1, caseInk.plateHi);
}

// ───────────────────────────────────────────────────────────── 2× case shelf & bay goods

function clapper2x(b, cx, base) {
  const x = cx - 10, y = base - 16;
  b.shadow(x + 1, base + 1, 20, 2, 0.22);
  // Slate body with crisp outline & chalk lines
  b.rect(x - 1, y + 5, 22, 13, ink.out);
  b.rect(x, y + 6, 20, 11, ink.char);
  b.rect(x, y + 6, 20, 1, ink.charLight);
  b.rect(x + 2, y + 10, 12, 2, ink.steelLight);
  b.rect(x + 2, y + 14, 9, 1, ink.steel);
  b.rect(x + 15, y + 10, 3, 2, ink.steel);
  // Lower hinge striped bar
  b.rect(x - 1, y + 3, 22, 4, ink.out);
  for (let i = 0; i < 20; i++) b.rect(x + i, y + 4, 1, 2, Math.floor(i / 4) % 2 ? ink.paper : ink.char);
  // Slightly lifted upper clapper stick
  for (let i = 0; i < 19; i++) {
    const dy = i < 7 ? 2 : i < 14 ? 1 : 0;
    b.rect(x + 1 + i, y + dy - 1, 1, 4, ink.out);
    b.rect(x + 1 + i, y + dy, 1, 2, Math.floor((i + 2) / 4) % 2 ? ink.char : ink.paper);
  }
  b.rect(x, y + 2, 2, 3, ink.steel);
}

function notebooks2x(b, cx, base) {
  const x = cx - 13;
  b.shadow(x + 1, base + 1, 26, 2, 0.22);
  const stack = [
    [hex("#c89b6e"), hex("#e4c39c"), hex("#9a6d45"), hex("#5c3a24"), 0, 24],
    [ink.cream, ink.card, ink.tan, hex("#7c5b3e"), 2, 22],
    [hex("#913f35"), hex("#b55a42"), hex("#602927"), hex("#442727"), 0, 24],
  ];
  stack.forEach(([col, hi, sh, out, dx, w], n) => {
    const y = base - 5 * (n + 1) + 1;
    b.rect(x + dx - 1, y - 1, w + 2, 6, out);
    b.rect(x + dx, y, w, 4, col);
    b.rect(x + dx, y, w, 1, hi);
    b.rect(x + dx, y + 3, w, 1, sh);
    // Cream page block on right end
    b.rect(x + dx + w - 5, y + 1, 4, 2, ink.paper);
    b.px(x + dx + w - 5, y + 2, ink.flour);
    // Gustav green bookmark loop on the top oxblood notebook
    if (n === 2) {
      b.rect(x + dx + w - 3, y + 3, 2, 2, hex("#163c37"));
      b.px(x + dx + w - 3, y + 4, hex("#4c9076"));
    }
  });
  // Slim black & silver-grid ballpoint pen resting on top of the oxblood notebook
  const py = base - 17;
  b.rect(x + 2, py, 19, 2, hex("#141925"));
  b.px(x + 2, py, hex("#b7c8d3")); b.px(x + 3, py, hex("#e0ecf4")); // silver cone tip
  b.px(x + 6, py, hex("#797981")); b.px(x + 9, py, hex("#869dad")); // silver barrel grid
  b.rect(x + 11, py, 2, 2, hex("#b7c8d3")); b.px(x + 11, py, hex("#ffffff")); // double center band
  b.rect(x + 14, py - 1, 5, 1, hex("#b7c8d3")); b.px(x + 15, py - 1, hex("#e0ecf4")); // silver arrow clip
  b.px(x + 16, py, hex("#797981")); b.px(x + 20, py, hex("#b7c8d3")); // chrome end cap
}

function rolledPlan2x(b, cx, base) {
  const x = cx - 16, y = base - 7, out = hex("#2e5174");
  b.shadow(x + 1, base + 1, 32, 2, 0.22);
  b.rrect(x - 1, y - 1, 34, 10, out);
  b.rrect(x, y, 32, 8, ink.blue);
  b.rect(x + 1, y, 30, 2, hex("#94c3e8"));
  b.rect(x + 1, y + 6, 30, 2, ink.blueDark);
  // Spiral open ends
  b.rect(x, y + 1, 3, 6, ink.bluePale); b.rect(x + 1, y + 3, 2, 2, ink.blueDeep);
  b.rect(x + 29, y + 2, 3, 4, ink.bluePale); b.px(x + 30, y + 3, ink.blueDeep);
  // Leather tie band
  b.rect(x + 13, y - 1, 4, 10, ink.outWarm);
  b.rect(x + 14, y, 2, 8, ink.leather);
  b.px(x + 14, y + 1, ink.leatherLight);
}

function indexCards2x(b, cx, base) {
  const x = cx - 12, out = hex("#7a593d");
  b.shadow(x + 1, base + 1, 25, 2, 0.22);
  // Protruding coloured divider tabs with selective coloured outlines
  b.rrect(x + 3, base - 14, 8, 5, hex("#32587d"));
  b.rect(x + 4, base - 13, 6, 3, ink.blue); b.rect(x + 4, base - 13, 6, 1, ink.bluePale);
  b.rrect(x + 15, base - 16, 8, 7, ink.leatherDeep);
  b.rect(x + 16, base - 15, 6, 5, ink.orange); b.rect(x + 16, base - 15, 6, 1, ink.ember);
  // Card stack with selective warm brown outline & ruled lines
  b.rect(x - 1, base - 11, 26, 13, out);
  b.rect(x, base - 10, 24, 11, ink.cream);
  b.rect(x, base - 10, 24, 2, ink.paper);
  for (let j = base - 7; j <= base - 1; j += 3) b.rect(x + 2, j, 20, 1, ink.tan);
  b.rect(x, base, 24, 1, ink.flour);
}

function flourSack2x(b, cx, base) {
  const x = cx - 10, out = hex("#745236");
  b.shadow(x + 1, base + 1, 20, 2, 0.22);
  // Flared gathered linen cloth ears above the twine tie (unmistakably a rustic flour sack!)
  b.rrect(x + 3, base - 22, 6, 5, out);
  b.rrect(x + 11, base - 22, 6, 5, out);
  b.rrect(x + 5, base - 21, 10, 5, out);
  b.rect(x + 4, base - 21, 4, 3, ink.card);
  b.rect(x + 12, base - 21, 4, 3, ink.paper);
  b.rect(x + 6, base - 20, 8, 3, ink.cream);
  // Twine tie cinched tightly around neck
  b.rect(x + 4, base - 17, 12, 2, ink.shade);
  b.rect(x + 5, base - 17, 10, 1, ink.warm);
  // Plump pear-shaped linen body with warm cloth folds & selective warm outline
  const shape = [[4, 12], [2, 16], [1, 18], [0, 20], [0, 20], [0, 20], [0, 20], [0, 20], [0, 20], [0, 20], [0, 20], [0, 20], [1, 18], [2, 16]];
  shape.forEach(([dx, w], j) => {
    const y = base - 15 + j;
    b.rect(x + dx - 1, y, w + 2, 1, out);
    b.rect(x + dx, y, w, 1, ink.cream);
    b.rect(x + dx + 1, y, 5, 1, ink.paper);
    b.rect(x + dx + w - 4, y, 4, 1, ink.flour);
  });
  b.rect(x + 2, base + 1, 16, 1, out);
  b.rect(x + 3, base - 1, 14, 2, ink.tan);
  // Subtle cloth gather crease lines near top
  b.px(x + 6, base - 14, ink.tan); b.px(x + 13, base - 14, ink.tan);
  // Blue bakery stamp emblem on front
  b.rect(x + 4, base - 10, 12, 5, ink.blueDark);
  b.rect(x + 5, base - 9, 10, 3, ink.blue);
  b.rect(x + 6, base - 9, 8, 1, ink.bluePale);
}

/** 2× Sourdough Bread Slice on Ceramic Plate (Bay 3), modeled directly after inner-circle-lofi-v3-transparent.png. */
function breadPlate2x(b, cx, base) {
  const plateOut = hex("#755338");
  b.shadow(cx - 17, base + 1, 35, 3, 0.25);
  // Oval cream stoneware plate with selective warm outline, specular lip & recessed well
  b.disc(cx, base - 2, 18.8, 4.2, plateOut);
  b.disc(cx, base - 2.5, 17.4, 3.2, ink.paper);
  b.disc(cx, base - 2.2, 13.4, 2.0, ink.flour);
  b.rect(cx - 14, base - 3, 9, 1, ink.card);
  b.rect(cx - 15, base, 30, 1, ink.tan);

  // Rustic asymmetric sourdough slice leaning slightly on the plate
  const sx = cx - 13, sy = base - 17;
  b.tintRect(sx + 2, base - 4, 24, 2, ink.out, 0.22);
  const rows = [
    [5, 13], [3, 18], [2, 20], [1, 22], [1, 23], [0, 25], [0, 25], [0, 25], [0, 25], [1, 24], [2, 22], [3, 20],
  ];
  rows.forEach(([dx, w], j) => b.rect(sx + dx - 1, sy + j - 1, w + 2, 3, ink.crustOut));
  rows.forEach(([dx, w], j) => {
    const col = j < 3 ? ink.crustGold : j < 9 ? ink.crustMid : ink.crustDark;
    b.rect(sx + dx, sy + j, w, 1, col);
  });
  // Warm open sourdough crumb interior
  const crumbRows = [
    [6, 11], [4, 16], [3, 18], [2, 20], [2, 21], [2, 21], [2, 21], [3, 20], [4, 18],
  ];
  crumbRows.forEach(([dx, w], j) => {
    b.rect(sx + dx, sy + j + 2, w, 1, j > 6 ? ink.crumbShade : ink.crumb);
    if (j === 0) b.rect(sx + dx + 1, sy + 2, Math.max(2, w - 3), 1, ink.paper);
  });
  // Organic sourdough crumb alveoli (air pockets)
  for (const [hx, hy, hw, hh] of [[6, 5, 2, 2], [12, 4, 3, 2], [9, 8, 2, 2], [17, 6, 3, 2], [14, 9, 2, 1], [6, 8, 1, 2], [20, 8, 2, 1]]) {
    b.rect(sx + hx, sy + hy, hw, hh, ink.crumbHole);
  }
  b.rect(sx + 3, sy + 11, 20, 2, ink.crustDeep);
}

/** Paints one 2× production good directly into the 2× buffer with proper depth & grounded contact shadow. */
function paintGood2x(b, name) {
  const g = goods.find((item) => item.name === name), sp = GOODS[name];
  const gx = g.x * S, gy = g.y * S, gw = sp.w, gh = sp.h, baseY = BASE * S;
  // Grounded contact shadows tailored to each object's exact footprint
  if (name === "folder") {
    b.tintRect(gx + 10, baseY, gw - 20, 2, ink.out, 0.12);
    b.shadow(gx + 8, baseY + 1, 12, 3, 0.3);
    b.shadow(gx + gw - 20, baseY + 1, 12, 3, 0.3);
  } else if (name === "notebook") {
    b.shadow(gx + 6, baseY + 1, gw - 12, 3, 0.28);
  } else {
    b.shadow(gx + 2, baseY + 1, gw - 4, 3, 0.28);
  }
  for (let j = 0; j < gh; j++) {
    const row = sp.rows[j];
    for (let i = 0; i < gw; i++) {
      const c = row[i], color = sp.pal[c];
      if (color === undefined) continue;
      if (sp.lit.includes(c)) b.depth(31, () => b.px(gx + i, gy + j, color), EMIS);
      else b.px(gx + i, gy + j, color);
    }
  }
}

/** Crisp 2× braided cable connecting the production server plug to the little oven plug. */
function cable2x(b) {
  const end = (name) => goods.find((item) => item.name === name).x * S + GOODS[name].marks.plug[0];
  const y = BASE * S - 1;
  const x0 = end("server") - 1, x1 = end("oven") + 1;
  b.tintRect(x0, y + 2, x1 - x0 + 1, 2, ink.out, 0.22);
  for (let fx = x0; fx <= x1; fx++) {
    b.px(fx, y - 1, ink.out);
    b.px(fx, y, (fx % 3 === 0) ? ink.steel : ink.charLight);
    b.px(fx, y + 1, (fx % 3 === 1) ? ink.charMid : ink.char);
    b.px(fx, y + 2, ink.out);
  }
}

function paintStaticGoods(b) {
  const c = [0, 1, 2, 3].map((n) => bayC(n) * S);
  const back = (fn) => b.depth(28, fn), front = (fn) => b.depth(30, fn);
  const sideL = (n) => (inner(n).x0 + SHELF_W / 2) * S, sideR = (n) => (inner(n).x1 - SHELF_W / 2) * S;
  const onShelf = ON_SHELF * S, base = BASE * S;

  // 01 Content: production notebook & camera + 2× clapperboard & notebooks
  back(() => { clapper2x(b, sideL(0), onShelf); notebooks2x(b, sideR(0), onShelf); });
  front(() => { paintGood2x(b, "notebook"); paintGood2x(b, "camera"); });
  // 02 Resources: production leather folder + 2× rolled plan & index cards
  back(() => { rolledPlan2x(b, sideL(1), onShelf); indexCards2x(b, sideR(1), onShelf); });
  front(() => paintGood2x(b, "folder"));
  // 03 The Fermentary: 2× bread slice on plate, 2× terracotta mug (+ plant & flour sack); starter jar is painted dynamically!
  back(() => { paintPlant2x(b, sideL(2), onShelf, 0.92); flourSack2x(b, sideR(2), onShelf); });
  front(() => {
    breadPlate2x(b, c[2] - 44, base);
    b.shadow(c[2] + 30, base + 1, 16, 3, 0.26);
    paintMug(b, c[2] + 30, base - 13, true, true);
  });
  // 04 Complete Bakes: production server & oven + braided cable + 2× sourdough boule; 2× seeded & tin loaves above
  back(() => { paintSeededLoaf2x(b, sideL(3), onShelf); paintTinLoaf2x(b, sideR(3), onShelf); });
  front(() => { paintGood2x(b, "server"); paintGood2x(b, "oven"); cable2x(b); paintBoule2x(b, c[3] + 42, base); });
}

// ───────────────────────────────────────────────────────────── 2× on-counter props & characters

/** 2× Articulated orange desk lamp modeled directly on content-lofi-v3-transparent.png. */
function deskLamp2x(b, cx, base) {
  b.shadow(cx - 10, base + 1, 24, 3, 0.28);
  // Rounded beveled orange base
  b.rrect(cx - 11, base - 6, 22, 8, ink.out);
  b.rrect(cx - 10, base - 5, 20, 6, ink.leatherDark);
  b.rrect(cx - 9, base - 6, 18, 4, ink.leather);
  b.rect(cx - 7, base - 6, 12, 2, ink.leatherLight);
  b.rect(cx - 4, base - 6, 5, 1, ink.ember);
  // Base pivot block
  b.rrect(cx - 4, base - 11, 8, 6, ink.out);
  b.rect(cx - 3, base - 10, 6, 4, ink.leatherDark);
  b.px(cx - 2, base - 10, ink.leatherLight);

  // Double-rod articulated metal spring arm (lower segment up-right, elbow joint, upper segment up-left)
  const ex = cx + 9, ey = base - 44;
  b.line(cx - 1, base - 10, ex - 2, ey, ink.out);
  b.line(cx, base - 10, ex - 1, ey, ink.shade);
  b.line(cx + 3, base - 10, ex + 2, ey, ink.out);
  b.line(cx + 2, base - 10, ex + 1, ey, ink.wood);
  // Upper arm connecting cleanly into shade neck collar
  const nx = cx - 26, ny = base - 64;
  b.line(ex, ey - 1, nx + 2, ny - 3, ink.out);
  b.line(ex, ey, nx + 2, ny - 2, ink.shade);
  b.line(ex, ey + 3, nx + 2, ny + 1, ink.out);
  b.line(ex, ey + 2, nx + 2, ny, ink.wood);
  // Round elbow hinge joint
  b.disc(ex, ey + 1, 4.2, 4.2, ink.out);
  b.disc(ex, ey + 1, 3.0, 3.0, ink.leatherDark);
  b.px(ex - 1, ey, ink.leatherLight);

  // Shade neck collar
  b.rrect(nx - 6, ny - 6, 10, 7, ink.out);
  b.rect(nx - 5, ny - 5, 8, 5, ink.leatherDark);
  b.rect(nx - 4, ny - 5, 3, 3, ink.leatherLight);

  // Curved terracotta lamp cone shade (facing down-left toward bell/case)
  const sx = nx - 8, sy = ny + 1;
  const rows = [
    [-6, 12], [-9, 18], [-11, 22], [-13, 26], [-14, 28], [-15, 30],
    [-16, 32], [-17, 34], [-17, 34], [-17, 34], [-16, 32],
  ];
  rows.forEach(([dx, w], j) => {
    const ry = sy + j;
    b.rect(sx + dx - 1, ry, w + 2, 1, ink.out);
    b.rect(sx + dx, ry, w, 1, ink.leather);
    // Warm sunlit left highlight curve
    b.rect(sx + dx + 2, ry, Math.max(2, Math.round(w * 0.24)), 1, ink.leatherLight);
    if (j > 1 && j < 8) b.rect(sx + dx + 3, ry, Math.max(1, Math.round(w * 0.1)), 1, ink.ember);
    // Deep warm right shade
    b.rect(sx + dx + w - Math.max(3, Math.round(w * 0.25)), ry, Math.max(3, Math.round(w * 0.25)), 1, ink.leatherDark);
    if (j > 6) b.rect(sx + dx + w - 2, ry, 2, 1, ink.leatherDeep);
  });
  // Glowing warm inner bulb underside (EMIS)
  b.rect(sx - 16, sy + 11, 32, 1, ink.out);
  b.depth(b.z, () => {
    b.rect(sx - 13, sy + 12, 26, 2, ink.fire);
    b.rect(sx - 9, sy + 13, 18, 2, ink.fireCore);
  }, EMIS);
  return { x: sx - 13, y: sy + 12, w: 26 };
}

/** 2× Polished brass counter service bell. */
function bell2x(b, cx, base) {
  b.shadow(cx - 8, base + 1, 18, 2, 0.26);
  // Ebony base
  b.rrect(cx - 9, base - 3, 18, 5, ink.out);
  b.rect(cx - 8, base - 2, 16, 3, ink.char);
  b.rect(cx - 7, base - 2, 14, 1, ink.charLight);
  // Brass dome with curved highlight & outline
  b.rrect(cx - 9, base - 5, 18, 3, ink.brassOut);
  b.rect(cx - 8, base - 4, 16, 1, ink.brassDark);
  const dome = [[6, 12], [7, 14], [8, 16], [8, 16]];
  dome.forEach(([hx, w], j) => {
    const ry = base - 9 + j;
    b.rect(cx - hx - 1, ry, w + 2, 1, ink.brassOut);
    b.rect(cx - hx, ry, w, 1, ink.brass);
    b.rect(cx - hx + 2, ry, 3, 1, ink.brassLight);
    if (j < 2) b.px(cx - hx + 3, ry, ink.brassHi);
    b.rect(cx + hx - 3, ry, 3, 1, ink.brassDark);
  });
  // Top plunger button
  b.rect(cx - 2, base - 12, 4, 3, ink.brassOut);
  b.rect(cx - 1, base - 11, 2, 2, ink.brassLight);
}

/** 2× Vintage brass cash register (till) with detailed ivory keys, wooden drawer & crank. */
function till2x(b, cx, base) {
  const x = cx - 24;
  b.shadow(x + 2, base + 1, 49, 3, 0.28);
  // Wooden cash drawer
  b.rect(x - 1, base - 9, 50, 11, ink.out);
  b.rect(x, base - 8, 48, 9, ink.wood);
  b.rect(x, base - 8, 48, 2, ink.pale);
  b.rect(x, base - 1, 48, 2, ink.shade);
  woodGrain2x(b, x + 1, base - 6, 46, 5, tones.front, 73, false, 0.8);
  // Drawer brass pull & keyhole
  b.rrect(x + 19, base - 5, 10, 4, ink.brassOut);
  b.rect(x + 20, base - 4, 8, 2, ink.brassLight);

  // Sculpted brass register body
  b.rrect(x + 3, base - 31, 42, 23, ink.brassOut);
  b.rrect(x + 4, base - 30, 40, 21, ink.brass);
  b.rect(x + 5, base - 30, 38, 2, ink.brassHi);
  b.rect(x + 4, base - 29, 3, 19, ink.brassLight);
  b.rect(x + 40, base - 29, 4, 19, ink.brassDark);
  b.rect(x + 4, base - 11, 40, 2, ink.brassDark);
  // Decorative embossed front border
  b.frame(x + 6, base - 28, 36, 17, ink.brassDark);
  // 3 rows of crisp 2× ivory keys with tiny dark stems
  for (let row = 0; row < 3; row++) for (let k = 0; k < 5; k++) {
    if (row === 0 && k === 4) continue;
    const kx = x + 9 + k * 6 + (row === 0 ? 2 : 0), ky = base - 26 + row * 5;
    b.rect(kx - 1, ky - 1, 5, 4, ink.brassOut);
    b.rect(kx, ky, 3, 2, ink.card);
    b.rect(kx, ky + 2, 3, 1, ink.brassDark);
  }
  // Top amount display hood
  b.rrect(x + 11, base - 41, 26, 11, ink.brassOut);
  b.rect(x + 12, base - 40, 24, 9, ink.brassDark);
  b.rect(x + 13, base - 40, 22, 1, ink.brassLight);
  b.rect(x + 14, base - 38, 20, 6, ink.char);
  b.rect(x + 15, base - 37, 18, 1, ink.charLight);
  // Tiny illuminated price flags inside window
  b.rect(x + 17, base - 36, 3, 3, ink.orange);
  b.rect(x + 22, base - 36, 3, 3, ink.paper);
  b.rect(x + 27, base - 36, 3, 3, ink.paper);

  // Side brass crank handle with dark wooden grip
  b.rect(x + 44, base - 21, 6, 3, ink.brassOut);
  b.rect(x + 45, base - 20, 4, 1, ink.brass);
  b.rect(x + 48, base - 26, 3, 7, ink.brassOut);
  b.rect(x + 49, base - 25, 1, 5, ink.brassLight);
  b.rrect(x + 47, base - 28, 6, 4, ink.out);
  b.rect(x + 48, base - 27, 4, 2, ink.charLight);
}

/** 2× Claude segmented terracotta mascot (36×26 fine px) with crisp warm espresso outline & gentle animations. */
const lobe = paletteOf({ o: "#381c12", c: "#d97757", C: "#b5563b", l: "#ec9778", e: "#2c1912" });
function claudeMove(time) {
  const c = time % 14, far = 12, ease = (u) => Math.round(far * Math.min(1, Math.max(0, u)));
  const dx = c < 4 ? 0 : c < 5.2 ? -ease((c - 4) / 1.2) : c < 9 ? -far : c < 10.2 ? -far + ease((c - 9) / 1.2) : 0;
  const walking = (c > 4 && c < 5.2) || (c > 9 && c < 10.2);
  const hop = (c > 11.6 && c < 11.9) || (c > 12.3 && c < 12.6) ? -4 : 0;
  return { dx, hop, walking, wave: c > 6.4 && c < 7.4, blink: (time + 2.1) % 5.2 < 0.16 };
}
function paintClaudeLobe(b, x, y, time) {
  const m = claudeMove(time), beat = Math.floor(time * 5) % 2, cx = x + m.dx, cy = y + m.hop;
  b.shadow(cx + 3, y + 26, 30, 3, m.hop ? 0.16 : 0.3);
  // 4 legs with dark outline
  [[6, 0], [11, 1], [22, 0], [27, 1]].forEach(([lx, n]) => {
    const lh = m.walking && n === beat ? 4 : 6;
    b.rect(cx + lx - 1, cy + 20, 4, lh + 1, lobe.o);
    b.rect(cx + lx, cy + 20, 2, lh, lobe.C);
    b.px(cx + lx, cy + 20, lobe.c);
  });
  // Left & right stubby arms with dark outline
  b.rrect(cx - 1, cy + 10, 6, 7, lobe.o);
  b.rect(cx, cy + 11, 4, 5, lobe.c); b.rect(cx, cy + 11, 4, 1, lobe.l);
  const wy = m.wave ? -6 : 0;
  b.rrect(cx + 31, cy + 10 + wy, 6, 7, lobe.o);
  b.rect(cx + 32, cy + 11 + wy, 4, 5, lobe.c); b.rect(cx + 32, cy + 11 + wy, 4, 1, lobe.l);
  // Main terracotta body block with warm dark outline, bevel highlight & shadow
  b.rrect(cx + 3, cy + 1, 30, 20, lobe.o);
  b.rrect(cx + 4, cy + 2, 28, 18, lobe.c);
  b.rect(cx + 5, cy + 2, 26, 2, lobe.l);
  b.rect(cx + 4, cy + 3, 2, 15, lobe.l);
  b.rect(cx + 29, cy + 3, 3, 16, lobe.C);
  b.rect(cx + 5, cy + 18, 26, 2, lobe.C);
  // Crisp dark tall eyes (or blink)
  if (m.blink) {
    b.rect(cx + 8, cy + 10, 4, 2, lobe.e);
    b.rect(cx + 24, cy + 10, 4, 2, lobe.e);
  } else {
    b.rect(cx + 9, cy + 7, 3, 6, lobe.e);
    b.rect(cx + 24, cy + 7, 3, 6, lobe.e);
  }
}

/** 2× Framed menu chalkboard with mitred walnut grain, dark outline, textured slate & chalk stubs. */
function paintBoard(b, r) {
  const x = r.x * S, y = r.y * S, w = r.w * S, h = r.h * S, footY = y + h + 6;
  // Cast shadow on oak counter top
  b.shadow(x + 2, footY + 1, w + 4, 4, 0.28);
  // Stepped wooden plinth foot
  b.rect(x - 5, footY - 3, w + 10, 5, ink.out);
  b.rect(x - 4, footY - 2, w + 8, 3, ink.dark);
  b.rect(x - 4, footY - 2, w + 8, 1, ink.shade);
  b.rect(x - 3, y + h - 2, w + 6, 6, ink.out);
  b.rect(x - 2, y + h - 1, w + 4, 4, ink.shade);
  b.rect(x - 2, y + h - 1, w + 4, 1, ink.mid);
  // Outer mitred walnut frame
  b.rect(x - 1, y - 1, w + 2, h + 2, ink.out);
  b.rect(x, y, w, h, ink.mid);
  woodGrain2x(b, x, y, w, h, tones.frame, 77, false, 0.8);
  b.rect(x, y, w, 2, ink.pale); b.rect(x, y, 2, h, ink.pale);
  b.rect(x, y, w, 1, ink.lip);
  b.rect(x, y + h - 2, w, 2, ink.shade); b.rect(x + w - 2, y, 2, h, ink.shade);
  // Recessed dark slate with subtle chalk dust clouds
  const sx = x + 6, sy = y + 6, sw = w - 12, sh = h - 12;
  b.frame(sx - 1, sy - 1, sw + 2, sh + 2, ink.out);
  b.rect(sx, sy, sw, sh, ink.board);
  for (let j = sy; j < sy + sh; j++) for (let i = sx; i < sx + sw; i++) {
    if (noise(Math.floor(i / 14), Math.floor(j / 7), 301) > 0.72 && noise(Math.floor(i / 3), j >> 1, 302) > 0.64) b.px(i, j, ink.boardLight);
  }
  b.rect(sx, sy, sw, 2, ink.boardEdge); b.rect(sx, sy, 2, sh, ink.boardEdge);
  // Chalk ledge & two tiny shadowed chalk sticks (cream & orange)
  b.rect(x + 4, y + h - 9, w - 8, 5, ink.out);
  b.rect(x + 5, y + h - 8, w - 10, 3, ink.mid);
  b.rect(x + 5, y + h - 8, w - 10, 1, ink.lip);
  b.rect(x + 15, y + h - 11, 11, 3, ink.out);
  b.rect(x + 16, y + h - 10, 9, 2, ink.paper); b.rect(x + 16, y + h - 10, 9, 1, ink.card);
  b.rect(x + 30, y + h - 11, 9, 3, ink.out);
  b.rect(x + 31, y + h - 10, 7, 2, ink.orange); b.rect(x + 31, y + h - 10, 7, 1, ink.ember);
}

/** 2× Laptop back: Apple MacBook Pro brushed aluminum silver shell, diagonal specular sheen, crisp 2× boule mark & hinge. */
function paintLaptopBack(b, x, y, w, h, dark) {
  const silOut = hex("#656a71"), silDeep = hex("#8e949d"), silShade = hex("#aeb4bd");
  const silBody = hex("#d3d7dd"), silMid = hex("#dfe3e8"), silSheen = hex("#e9edf2"), silHi = hex("#f4f6f9");
  const hinge = hex("#2a2c30");
  // Subtle glowing screen edge peeking over top of lid
  b.depth(b.z, () => b.rect(x + 4, y - 2, w - 8, 2, ink.screenGlow, dark ? 0.72 : 0.3), EMIS);
  // Outer machined aluminum lid shell
  b.rrect(x - 1, y - 1, w + 2, h + 1, silOut);
  b.rrect(x, y, w, h - 1, silBody);
  b.rect(x + 2, y, w - 4, 2, silHi);
  // Diagonal brushed-aluminum metallic sheen across lid
  for (let j = 2; j < h - 3; j++) {
    b.rect(x + 6 + Math.floor(j * 0.5), y + j, 7, 1, silSheen);
    b.rect(x + 8 + Math.floor(j * 0.5), y + j, 2, 1, silHi);
  }
  b.rect(x, y + 2, 2, h - 4, silMid);
  b.rect(x + w - 2, y + 2, 2, h - 4, silShade);
  b.rect(x + 1, y + h - 2, w - 2, 2, silDeep);
  // Crisp 2× onlinesourdough boule emblem centered on lid (dark etched silver in daylight, warm glow in evening)
  const mx = x + Math.floor((w - 20) / 2), my = y + Math.floor((h - 14) / 2);
  b.depth(b.z, () => bouleMark.forEach((row, j) => [...row].forEach((cell, i) => {
    if (cell === "1") b.rect(mx + i * 2, my + j * 2, 2, 2, dark ? hex("#fff3df") : hex("#535961"));
  })), dark ? EMIS : 0);
  // Dark MacBook clutch hinge & slim machined silver aluminum base
  b.rect(x + 4, y + h, w - 8, 2, hinge);
  b.rrect(x - 7, y + h + 1, w + 14, 7, silOut);
  b.rect(x - 6, y + h + 2, w + 12, 5, silBody);
  b.rect(x - 6, y + h + 2, w + 12, 2, silHi);
  b.rect(x - 6, y + h + 5, w + 12, 2, silShade);
}

function gustavPose(time) {
  const cycle = time % 13, reading = cycle > 5 && cycle < 9.4, beat = Math.floor(time * 4);
  return {
    pose: { eyeX: reading ? 0 : cycle > 11.2 && cycle < 12.2 ? -1 : 0, down: reading, blink: !reading && (time + 2.6) % 4.3 < 0.14, smile: !reading },
    tapL: reading && beat % 3 === 0 ? 1 : 0, tapR: reading && beat % 3 === 1 ? 1 : 0,
  };
}

// ───────────────────────────────────────────────────────────── soft page edge melt

const EDGE_STEPS = [0, 0.2, 0.42, 0.66, 0.86];
export function melt(data, w, h, theme, seed = 0, reach = 1, flatBottom = false, scale = 1, yMax = null) {
  const page = theme === "dark" ? ink.pageDark : ink.page, pr = (page >> 16) & 255, pg = (page >> 8) & 255, pb = page & 255;
  const R = Math.round(24 * reach), step = Math.max(2, Math.round(3 * reach)), n = EDGE_STEPS.length, far = R + 4;
  const sway = (t, s) => (smoothNoise(t / 40, 801 + seed * 9 + s) - 0.5) * 4 * reach;
  const sw = w / scale, sh = h / scale;
  // yMax: a row limit, or a box [x0, y0, x1, y1] in scene pixels to re-melt only a patch.
  const box = Array.isArray(yMax) ? yMax : null;
  const yEnd = box ? Math.min(sh, box[3]) : yMax === null ? sh : Math.min(sh, yMax);
  const y0 = box ? Math.max(0, box[1]) : 0, x0 = box ? Math.max(0, box[0]) : 0, x1 = box ? Math.min(sw, box[2]) : sw;
  for (let y = y0; y < yEnd; y++) for (let x = x0; x < x1; x++) {
    const below = flatBottom ? 1e6 : sh - 1 - y;
    if (x > far && sw - 1 - x > far && y > far && below > far) continue;
    const l = x - sway(y, 1), r = sw - 1 - x - sway(y, 2), t = y - sway(x, 3), bt = flatBottom ? 1e6 : below - sway(x, 4);
    let d = Math.min(l, r, t, bt);
    const dx = Math.max(R - Math.min(l, r), 0), dy = Math.max(R - Math.min(t, bt), 0);
    if (dx > 0 && dy > 0) d = R - Math.hypot(dx, dy);
    const k = Math.floor((d - 1) / step) + 1;
    if (k >= n) continue;
    const keep = EDGE_STEPS[Math.max(0, k)];
    for (let j = 0; j < scale; j++) for (let i = 0; i < scale; i++) {
      const o = ((y * scale + j) * w + x * scale + i) * 4;
      data[o] = pr + (data[o] - pr) * keep; data[o + 1] = pg + (data[o + 1] - pg) * keep; data[o + 2] = pb + (data[o + 2] - pb) * keep;
    }
  }
}

// ───────────────────────────────────────────────────────────── actors, anchors and keylines

const G = { x: (CX + 58) * S, y: (TOP - 54) * S };
const L = { x: G.x + 6, y: (TOP - 14) * S, w: 60, h: 34 };
const CUP = { x: G.x + 92, y: (TOP - 2) * S };
const CLAUDE = { x: (OVEN.x0 - 25) * S, y: (ON_TOP - 12) * S };
const DESK_LAMP = { x: (bayC(0) + 22) * S, y: ON_TOP * S };

/* The props, Gustav and Claude were drawn with dark cartoon keylines. Here every keyline pixel takes
   the colour of the form it belongs to, sunk towards umber: the edge stays readable, as shading. */
const KEYLINES = new Set([ink.out, gustavPalette.o, lobe.o, ink.leafOut, ink.potOut, ink.brassOut, ink.crustOut]);
function soften(b, x0, y0, x1, y1, passes = 2) {
  const { w, h, d, zb } = b;
  x0 = Math.max(1, x0); y0 = Math.max(1, y0); x1 = Math.min(w - 1, x1); y1 = Math.min(h - 1, y1);
  for (let n = 0; n < passes; n++) {
    const hits = [];
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const p = y * w + x, i = p * 4;
      if (d[i + 3] !== 255 || !KEYLINES.has((d[i] << 16) | (d[i + 1] << 8) | d[i + 2])) continue;
      const z = zb[p];
      let r = 0, g = 0, bl = 0, c = 0, r2 = 0, g2 = 0, b2 = 0, c2 = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const q = p + dy * w + dx, k = q * 4;
        if (d[k + 3] !== 255 || KEYLINES.has((d[k] << 16) | (d[k + 1] << 8) | d[k + 2])) continue;
        if (zb[q] === z) { r += d[k]; g += d[k + 1]; bl += d[k + 2]; c++; }
        else { r2 += d[k]; g2 += d[k + 1]; b2 += d[k + 2]; c2++; }
      }
      if (c) hits.push(i, r / c, g / c, bl / c); else if (c2) hits.push(i, r2 / c2, g2 / c2, b2 / c2);
    }
    if (!hits.length) break;
    for (let k = 0; k < hits.length; k += 4) {
      const i = hits[k];
      d[i] = hits[k + 1] * SOFT + 34 * (1 - SOFT); d[i + 1] = hits[k + 2] * SOFT + 16 * (1 - SOFT); d[i + 2] = hits[k + 3] * SOFT + 10 * (1 - SOFT);
    }
  }
}
const SOFT = 0.6;

// ───────────────────────────────────────────────────────────── light (the hero-fable model on the fine grid)
// Paint is local colour only. Light is worked out once per theme on the scene grid (552 × 315):
// slanting beams through both arched windows, bloom around everything that emits light, soft cast
// shadows, a warm vignette (day); moonlight, lamp pools, the glowing case and firelight (evening).

const WALL = 0, MOUNT = 1, COUNTER = 2, FRONT = 3, PROP = 4, FRAME = 5, CASE = 6;
const EMIT = [0, 1, 0, 0.42, 1.5];
const BRD = { x0: board.x * S - 6, x1: (board.x + board.w) * S + 6, y0: board.y * S - 2 };
const CASE_Y0 = GLASS0 * S, CASE_Y1 = CASEB * S;
const SPILL_X0 = (LEFT - POST) * S, SPILL_X1 = (RIGHT + POST) * S;
function layerOf(z, x, y) {
  if (z === 0) return WALL;
  if (z === 2) return FRAME;
  if (z < 12) return MOUNT;
  if (z === 12) return PROP;
  if (z < 24) return COUNTER;
  if (z === 24) return FRONT;
  if (z < 32) {
    if (y >= CASE_Y0) return y < CASE_Y1 ? CASE : FRONT;
    return z === 30 && x >= BRD.x0 && x < BRD.x1 && y >= BRD.y0 ? FRAME : PROP; // the chalkboard stays calm
  }
  return FRONT;
}

function blur(a, w, h, r, it = 2) {
  const t = new Float32Array(a.length), inv = 1 / (2 * r + 1);
  for (let n = 0; n < it; n++) {
    for (let y = 0; y < h; y++) {
      const o = y * w; let s = 0;
      for (let x = -r; x <= r; x++) s += a[o + fclamp(x, 0, w - 1)];
      for (let x = 0; x < w; x++) { t[o + x] = s * inv; s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; }
    }
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let y = -r; y <= r; y++) s += t[fclamp(y, 0, h - 1) * w + x];
      for (let y = 0; y < h; y++) { a[y * w + x] = s * inv; s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; }
    }
  }
  return a;
}

const SUN_LIFT = [0.3, 0.34, 0.62, 0.2, 0.5, 0, 0], SUN_VEIL = [0.5, 0.42, 0.2, 0.1, 0.16, 0, 0];
const BEAM_GAIN = [0.56, 0.5, 0.96, 0.26, 0.6, 0, 0], MOON_VEIL = [0.56, 0.14, 0.9, 0.2, 0.42, 0, 0];
const FIRE_GAIN = [0.3, 0.56, 1, 0.34, 0.9, 0.24, 0];
const LAMP_POOL = [0.4, 0.8, 1, 0.9, 1, 0.6, 0], LAMP_ALL = [1, 1, 1, 1, 1, 0.7, 0], LAMP_FIGURE = [0.25, 0.4, 0.7, 0.4, 1, 0.3, 0];
const FIRE = { x: OVEN2.mouth.x + OVEN2.mouth.w / 2, y: OVEN2.mouth.y + Math.round(OVEN2.mouth.h * 0.7), R: 240 };

function lampF(lp, x, y) {
  const dyp = y - lp.y;
  let f = Math.max(0, 1 - Math.hypot((x - lp.x) / lp.R, dyp / (lp.R * (lp.squash || 1))));
  if (f > 0 && dyp < 0) f *= lp.up + (1 - lp.up) * Math.exp(-((dyp / (lp.R * 0.16)) ** 2));
  return f;
}
function makeLamps(dark, bulb) {
  const list = [];
  for (const lx of LAMPS) {
    list.push({ x: lx * S, y: LAMP_Y * S + 18, R: 216, I: dark ? 0.64 : 0.15, up: 0.16, lg: LAMP_ALL });
    list.push({ x: lx * S, y: TOP * S + 6, R: 210, I: dark ? 0.3 : 0.04, up: 1, squash: 0.44, lg: LAMP_POOL });
  }
  list.push({ x: bulb.x + 13, y: bulb.y + 2, R: 124, I: dark ? 0.7 : 0.12, up: 0.12, lg: LAMP_ALL });
  if (dark) {
    // Gustav works in the glow of his screen and the middle pendants; the print has its picture light
    list.push({ x: G.x + 37, y: G.y + 44, R: 120, I: 0.46, up: 1, lg: LAMP_FIGURE });
    for (const [px, py] of Object.values(PRINTS_AT)) list.push({ x: (px + 23) * S, y: (py + 8) * S, R: 96, I: 0.3, up: 0.4, lg: LAMP_ALL });
  }
  return list;
}

/** Everything that is worked out once per theme on the scene grid. `sb` is the unlit scene with the
    actors standing in, so Gustav and Claude throw their soft shadows too. */
function buildFields(sb, dark, lamps) {
  const n = W * H, d = sb.d, zb = sb.zb, mb = sb.mb;
  const bR = new Float32Array(n), bG = new Float32Array(n), bB = new Float32Array(n);
  const onWall = new Float32Array(n), onTop = new Float32Array(n);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const cp = y * W + x, fp = y * S * FW + x * S, e = EMIT[mb[fp]], z = zb[fp];
    if (e > 0) { bR[cp] = d[fp * 4] * e; bG[cp] = d[fp * 4 + 1] * e; bB[cp] = d[fp * 4 + 2] * e; }
    // casters, moved to where their shadow falls (light comes from the upper left)
    if (z >= 3 && z < 32 && y * S < CASE_Y0 && x + 3 < W && y + 2 < H) onWall[cp + 2 * W + 3] = 1;
    if ((z === 12 || (z >= 28 && z < 32)) && y * S < CASE_Y0 && x + 2 < W && y + 1 < H) onTop[cp + W + 2] = 1;
  }
  blur(bR, W, H, 11); blur(bG, W, H, 11); blur(bB, W, H, 11);
  blur(onWall, W, H, 2, 2); blur(onTop, W, H, 1, 2);

  const beam = new Float32Array(n), dx = 0.5, dy = 0.866, yStop = TOPF + 3;
  for (const w0 of WINS) {
    const cx = w0.cx / S, xa = Math.round(cx - w0.hw / S + 3), xb = Math.round(cx + w0.hw / S - 3);
    const ya = Math.round(w0.top / S + 4), yb = Math.round(w0.bot / S - 2), full = (xb - xa) / dx;
    for (let y = ya; y < yStop; y++) {
      const xEnd = Math.min(W - 1, Math.ceil(xb + ((y - ya) * dx) / dy) + 1);
      for (let x = xa; x <= xEnd; x++) {
        const lo = Math.max((x - xb) / dx, (y - yb) / dy, 0), hi = Math.min((x - xa) / dx, (y - ya) / dy);
        if (hi <= lo) continue;
        const q = x * dy - y * dx;
        let v = Math.min(1, ((hi - lo) / full) * 1.15);
        v *= 0.44 + 0.56 * vnoise(q / 5, cx * 0.13, 21) + 0.2 * (vnoise(q / 1.8, cx * 0.07, 22) - 0.5);
        v *= Math.exp(-lo / 230);
        if (v > beam[y * W + x]) beam[y * W + x] = v;
      }
    }
  }
  const haze = blur(Float32Array.from(beam), W, H, 5, 2);
  blur(beam, W, H, 1, 1);

  // where dust is visible: in the beams by day, in the lamp pools in the evening
  const mote = new Float32Array(n);
  for (let y = 0; y < TOP; y++) for (let x = 0; x < W; x++) {
    const cp = y * W + x, bm = (beam[cp] * 0.66 + haze[cp] * 0.62) * 0.56;
    let ls = 0;
    for (const lp of lamps) if (lp.lg === LAMP_ALL) ls += lampF(lp, x * S, y * S);
    mote[cp] = dark ? ls * 0.7 + bm * 0.4 : bm + ls * 0.3;
  }
  return { bR, bG, bB, shW: onWall, shP: onTop, beam, haze, mote };
}

let SR = 0, SG = 0, SB = 0;
/** Lights one fine pixel of local colour (r, g, b) on layer Lr; the result is left in SR, SG, SB. */
function shadePx(C, x, y, r, g, b, Lr) {
  const F = C.F, cp = (y >> 1) * W + (x >> 1), u = x / FW, v = y / FH;
  const e = ((u - 0.5) / 0.62) ** 2 + ((v - 0.46) / 0.78) ** 2, vg = fsmooth(0.3, 1.3, e);
  const s = Lr === WALL ? F.shW[cp] : Lr === COUNTER ? F.shP[cp] : 0;
  const inCase = Lr === CASE, tc = inCase ? (y - CASE_Y0) / (CASE_Y1 - CASE_Y0) : 0;
  const lamps = C.lamps;
  if (!C.dark) {
    // golden hour: a warm fill everywhere, the key light arriving as beams, glow and bloom
    let mr, mg, mb;
    if (inCase) { const k = 1.03 - tc * 0.1; mr = k; mg = 0.94 * k; mb = 0.82 * k; }
    else {
      const g1 = Math.exp(-(((u - 0.5) / 0.36) ** 2) - ((v - 0.2) / 0.5) ** 2);
      mr = (0.88 + 0.13 * g1) * (1 - 0.03 * vg); mg = (0.78 + 0.16 * g1) * (1 - 0.05 * vg); mb = (0.64 + 0.2 * g1) * (1 - 0.08 * vg);
      if (s > 0) { const k = Lr === COUNTER ? 1.6 : 1; mr *= 1 - 0.22 * s * k; mg *= 1 - 0.3 * s * k; mb *= 1 - 0.38 * s * k; }
    }
    const raw = F.beam[cp] * 0.74 + F.haze[cp] * 0.6, lift = 1 + raw * SUN_LIFT[Lr];
    r = Math.min(255, r * mr * lift); g = Math.min(255, g * mg * lift); b = Math.min(255, b * mb * (1 + (lift - 1) * 0.8));
    const a = Math.min(0.7, raw * SUN_VEIL[Lr]);
    r += (255 - r) * a; g += (242 - g) * a; b += (202 - b) * a;
    if (!inCase) for (let n = 0; n < lamps.length; n++) {
      const lp = lamps[n], f = lampF(lp, x, y);
      if (f > 0) { const k = f * f * lp.I * lp.lg[Lr]; r += (255 - r) * k; g += (232 - g) * k; b += (176 - b) * k; }
    }
    const k = Math.min(0.7, ((F.bR[cp] * 0.3 + F.bG[cp] * 0.5 + F.bB[cp] * 0.2) / 255) * 0.62);
    r += (255 - r) * k; g += (242 - g) * k; b += (206 - b) * k;
  } else {
    // evening: almost no fill, moonlight at the windows, lamp pools, the lit case, bloom in its own colour
    let mr, mg, mb, hz = 0;
    if (inCase) { const k = 0.98 - tc * 0.2; mr = k; mg = 0.8 * k; mb = 0.58 * k; }
    else {
      const fill = Lr === PROP ? 1.6 : Lr === COUNTER ? 1.4 : 1;
      mr = 0.2 * fill; mg = 0.152 * fill; mb = 0.128 * fill;
      for (let n = 0; n < WINS.length; n++) {
        const w = WINS[n], d = Math.hypot(Math.max(0, Math.abs(x - w.cx) - w.hw), Math.max(0, w.top - y, y - w.bot));
        if (d < 200) { const f = Math.exp(-((d / 90) ** 2)); mr += 0.012 * f; mg += 0.024 * f; mb += 0.042 * f; }
      }
      for (let n = 0; n < lamps.length; n++) {
        const lp = lamps[n];
        let f = lampF(lp, x, y);
        if (f > 0) { f = f * f * (3 - 2 * f) * lp.I * lp.lg[Lr]; mr += f; mg += f * 0.76; mb += f * 0.5; hz += f; }
      }
      // the lit case spills a little warmth onto the wood below it
      if (Lr === FRONT && y >= CASE_Y1) {
        const out = Math.max(0, SPILL_X0 - x, x - SPILL_X1), f = Math.exp(-(y - CASE_Y1) / 80 - out / 26) * 0.22;
        mr += f; mg += f * 0.74; mb += f * 0.46;
      }
      const dim = (1 - 0.3 * vg) * (1 - 0.44 * s);
      mr *= dim; mg *= dim; mb *= dim;
    }
    r = r * mr + hz * 12; g = g * mg + hz * 7; b = b * mb + hz * 3;
    // moonlight stays a whisper: a cool grey veil along the shafts
    const a = F.haze[cp] * MOON_VEIL[Lr] * 0.2;
    r += (214 - r) * a * 0.62; g += (222 - g) * a * 0.7; b += (236 - b) * a * 0.86;
    r += (255 - r) * (F.bR[cp] / 255) * 0.85; g += (255 - g) * (F.bG[cp] / 255) * 0.85; b += (255 - b) * (F.bB[cp] / 255) * 0.85;
  }
  SR = r; SG = g; SB = b;
}
/** How much firelight reaches a pixel (the flicker itself is applied per frame). */
function fireGain(dark, x, y, Lr) {
  const dx = (x - FIRE.x) / FIRE.R, dy = (y - FIRE.y) / (FIRE.R * 0.85);
  const d2 = dx * dx + dy * dy;
  if (d2 >= 1) return 0;
  const f = 1 - Math.sqrt(d2);
  return f * f * FIRE_GAIN[Lr] * (dark ? 1 : 0.42);
}

// ───────────────────────────────────────────────────────────── print: 45 warm inks + 4×4 ordered dither
// The same palette and the same rules as resources/hero-fable.mjs. One dither cell is one scene pixel
// (2 × 2 fine pixels), so the grain matches the Resources hero while every drawn detail stays fine.

const PAL = [
  "#120a07", "#1c110b", "#281810", "#352015", "#45291a", "#573320", "#6b3f27", "#80502f", "#96613b", "#ab7448",
  "#bf8858", "#d09c6c", "#ddb183", "#e8c59b", "#f0d6b3", "#f6e4c9", "#faeedb", "#fdf6ea",
  "#7a3519", "#9a4826", "#b85c33", "#cf7443", "#e08c54",
  "#f0a25a", "#f8c676", "#fde3a0", "#fff4d2",
  "#0e1520", "#16202e", "#1f2d40", "#2c3f57", "#3f5876", "#5a7ba0", "#7fa3c4", "#a9c5dc", "#cfe0ea", "#e6ecea",
  "#2c3519", "#47552b", "#687a3c", "#8f9a52", "#b4b874",
].map(hex);
/* inks only mix inside their own family (warm, blue, green); across families only where both are
   very light or both very dark, so shadows never break into stray cool or green speckles */
const NP = PAL.length, PR = new Uint8Array(NP), PG = new Uint8Array(NP), PB = new Uint8Array(NP);
PAL.forEach((c, i) => { PR[i] = (c >> 16) & 255; PG[i] = (c >> 8) & 255; PB[i] = c & 255; });
const FAM = PAL.map((c, i) => (i < 27 ? 0 : i < 37 ? 1 : 2)), LUM = PAL.map((c, i) => PR[i] * 0.3 + PG[i] * 0.5 + PB[i] * 0.2);
const LUT = new Uint32Array(64 * 64 * 64);
const BAYER = Uint8Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], (v) => Math.round(((v + 0.5) / 16) * 255));
const WR = 0.3, WG = 0.5, WB = 0.2;
function lutEntry(key) {
  const r = ((key >> 12) & 63) * 4 + 2, g = ((key >> 6) & 63) * 4 + 2, b = (key & 63) * 4 + 2;
  // cool and green inks are only offered to colours that really lean that way
  const okB = b > r * 0.8, okG = g > b + 40 && r - g < 14;
  let c1 = 0, bd = 1e12;
  for (let i = 0; i < NP; i++) {
    const fi = FAM[i];
    if (fi !== 0 && !(fi === 1 ? okB : okG)) continue;
    const dr = r - PR[i], dg = g - PG[i], db = b - PB[i];
    const d = WR * dr * dr + WG * dg * dg + WB * db * db;
    if (d < bd) { bd = d; c1 = i; }
  }
  let c2 = c1, bt = 0, be = bd;
  const er = r - PR[c1], eg = g - PG[c1], eb = b - PB[c1];
  const fc1 = FAM[c1], lc1 = LUM[c1];
  for (let j = 0; j < NP; j++) {
    if (j === c1) continue;
    const fj = FAM[j];
    if (fj !== 0 && !(fj === 1 ? okB : okG)) continue;
    if (fj !== fc1 && !(LUM[j] >= 200 && lc1 >= 200) && !(LUM[j] <= 84 && lc1 <= 84)) continue;
    const vr = PR[j] - PR[c1], vg = PG[j] - PG[c1], vb = PB[j] - PB[c1];
    const len2 = WR * vr * vr + WG * vg * vg + WB * vb * vb;
    if (len2 > 5200) continue;
    const t = fclamp((WR * er * vr + WG * eg * vg + WB * eb * vb) / len2, 0, 0.5);
    if (t <= 0.01) continue;
    const rr = er - t * vr, gg = eg - t * vg, bb = eb - t * vb;
    const err = WR * rr * rr + WG * gg * gg + WB * bb * bb + 0.03 * len2;
    if (err < be) { be = err; c2 = j; bt = t; }
  }
  return (1 << 24) | (Math.round(bt * 255) << 16) | (c2 << 8) | c1;
}
/** Prints a rectangle of the lit float picture `src` (FW × FH × 3) into the RGBA frame `out`. */
function printRect(src, out, x0, y0, x1, y1, zb = null) {
  for (let y = y0; y < y1; y++) {
    const row = ((y >> 1) & 3) << 2;
    let i = (y * FW + x0) * 3, o = (y * FW + x0) * 4;
    for (let x = x0; x < x1; x++, i += 3, o += 4) {
      const r = src[i], g = src[i + 1], b = src[i + 2];
      const key = ((r <= 0 ? 0 : r >= 255 ? 63 : r >> 2) << 12) | ((g <= 0 ? 0 : g >= 255 ? 63 : g >> 2) << 6) | (b <= 0 ? 0 : b >= 255 ? 63 : b >> 2);
      let e = LUT[key];
      if (!e) e = LUT[key] = lutEntry(key);
      // Gustav (12) and silver MacBook Pro + hands (28) keep clean natural tones without warm-brick palette snapping
      if (zb && (zb[y * FW + x] === 12 || zb[y * FW + x] === 28)) {
        out[o] = fclamp(Math.round(r), 0, 255);
        out[o + 1] = fclamp(Math.round(g), 0, 255);
        out[o + 2] = fclamp(Math.round(b), 0, 255);
        out[o + 3] = 255;
        continue;
      }
      const idx = ((e >>> 16) & 255) > BAYER[row | ((x >> 1) & 3)] ? (e >>> 8) & 255 : e & 255;
      out[o] = PR[idx]; out[o + 1] = PG[idx]; out[o + 2] = PB[idx]; out[o + 3] = 255;
    }
  }
}

// ───────────────────────────────────────────────────────────── build once per theme, then animate what lives

const staticCache = {};
const scratchPx = new Uint8ClampedArray(FW * FH * 4);
const scratchBuf = makeBuffer(scratchPx, FW, FH);
const litF = new Float32Array(FW * FH * 3);

// The same little agent appears on the monitor and beside Gustav's example.
function loomFace(b, x, y, blink = false) {
  b.disc(x,y,13,13,0x344962);
  b.disc(x,y,12,12,0x90bff0);
  b.disc(x,y-1,12,11,0xdbeeff);
  b.disc(x+1,y-2,11,10,0xffffff);
  for (const dx of [-3,4]) {
    const left = x + dx;
    if (blink) b.rect(left,y,4,2,0x427ecd);
    else for (let j=0;j<6;j++) b.rect(left+(j>>1),y-6+j,3,1,0x4583da);
  }
  b.rect(x-8,y+3,4,2,0xe2edff);
  b.rect(x+9,y,2,2,0xe2edff);
}

function easeAt(t,start,end) {
  const u = Math.max(0,Math.min(1,(t-start)/(end-start)));
  return u*u*(3-2*u);
}

// A single workspace. The small squares use the changing tile field from
// gustavonline. Each column settles as Gustav types from the source card.
const tileColors = [0xe8a16c,0xadb585,0xf5dfb9,0xc96a39,0xffcb9e,0x91a064];
function studioDisplay(b,t,dark) {
  const rim=0x72604f, metal=0xd3cdc1, shine=0xf4efe4;
  const paper=0xfff2d6, tea=0xb65d34, pen=0x68402f;
  b.depth(28,()=>{
    b.shadow(470,245,80,3,.24);
    b.rect(500,223,20,20,rim);
    b.rect(502,226,16,16,metal);
    b.rect(502,230,16,4,0xafa491);
    b.rrect(485,241,50,5,rim);
    b.rect(486,241,48,3,metal);
    b.rect(487,241,46,1,shine);
    b.rrect(450,154,120,78,rim);
    b.rrect(451,155,118,76,metal);
    b.rect(453,155,114,1,shine);
    b.rect(452,157,1,70,shine);
    b.rect(454,158,112,65,0x372f2a);
    b.rect(456,160,108,61,dark?0x46363a:0x684838);
    b.rect(508,226,4,2,rim);
    b.rect(561,226,2,1,ink.flour);
    b.rect(456,160,108,6,0xe7c7a2);
    for(let i=0;i<3;i++)b.rect(459+i*4,162,2,2,[tea,ink.pale,ink.leaf][i]);
    b.rect(495,162,30,2,0xba936d);

    const reset=easeAt(t,23.2,25.7);
    for(let i=0;i<9;i++){
      const dock=easeAt(t,8.7+.3*i,9.7+.3*i)-reset;
      const x=461+(i%3)*10, y=179+Math.floor(i/3)*10;
      const rise=Math.round((1-dock)*((i%3)-1)*2);
      b.rrect(x,y+rise,8,9,0x372f2a);
      b.rrect(x,y+rise,8,7,tileColors[i%6]);
      b.rect(x+1,y+rise,6,1,shine,.62);
      if(dock>0)b.rect(x+2,y+rise+3,4,1,pen,dock);
    }
    const progress=easeAt(t,11,13.7)-reset;
    for(let x=491;x<528;x+=3)b.rect(x,193,2,2,x<491+progress*38?paper:rim);
    loomFace(b,508,193+Math.round(Math.sin(t*Math.PI*8/DESK_CYCLE)),(t+1)%4.5>4.28);
    // A proposed plan grows row by row. Only the return key triggers approval.
    b.rrect(529,173,30,41,pen);
    b.rrect(528,172,30,41,paper);
    b.rect(534,176,16,3,tea);
    for(let i=0;i<4;i++){
      const fill=easeAt(t,13.65+i*1.1,14.55+i*1.1)-reset;
      const y=183+i*5;
      b.rect(532,y,3,3,ink.tan);
      b.rect(537,y,16,2,0xecd8ba);
      b.rect(537,y,[15,12,16,10][i]*fill,2,pen);
      b.rect(532,y,3,3,0x899558,fill);
    }
    const ok=easeAt(t,20.65,21.15)-reset;
    for(let j=0;j<3;j++){
      b.line(537,205+j,541,208+j,0x426437,ok);
      b.line(541,208+j,551,200+j,0x426437,ok);
    }
    paintLaptopBack(b,L.x,L.y,L.w,L.h,dark);
  });
  b.depth(29,()=>notebooks2x(b,322,245));
}

const DESK_CYCLE = 26;

// Desk pose only. Each shoulder, elbow and cuff belongs to a single sleeve.
// A foreshortened forearm projects towards the viewer as the wrist lifts.
function deskSleeve(b, side, cx, y, wristX, wristY) {
  const pal = gustavPalette;
  const edge = 0x463b33;
  const sx = cx + side * 27, sy = y + 63;
  const ex = Math.round(sx + side * 6 + (wristX - sx) * .32);
  const ey = Math.round(sy + 27 + (wristY - 231) * .18);
  function segment(x0,y0,x1,y1,r0,r1,edgeOnly){
    const steps=Math.max(1,Math.abs(x1-x0),Math.abs(y1-y0));
    for(let i=0;i<=steps;i++){
      const u=i/steps;
      const x=Math.round(x0+(x1-x0)*u), yy=Math.round(y0+(y1-y0)*u);
      const r=Math.round(r0+(r1-r0)*u);
      if(edgeOnly)b.disc(x,yy,r,r,edge);
      else {
        b.disc(x,yy,r-1,r-1,pal.G);
        b.disc(x-1,yy-1,r-2,r-2,pal.g);
        if(i%3===0)b.px(x-3,yy-2,pal.l);
      }
    }
  }
  for(const edgeOnly of [true,false]){
    segment(sx,sy,ex,ey,9,8,edgeOnly);
    segment(ex,ey,wristX,wristY,8,6,edgeOnly);
  }
  // Soften the joint into the shoulder and leave a single fold at the elbow.
  b.disc(sx-side*3,sy-2,7,6,pal.g);
  b.line(ex-side*6,ey-5,ex-side*2,ey-3,pal.L);
  b.line(ex-side*5,ey-4,ex-side*3,ey-3,pal.l);
  b.disc(wristX,wristY,6,5,pal.K);
  b.disc(wristX,wristY-1,5,4,pal.G);
}

function deskHand(b,x,y,side,hold,tap) {
  const pal=gustavPalette;
  const palm=x-side*2, top=y+2;
  b.rrect(palm-6,top-2,13,9,pal.B);
  b.rrect(palm-5,top-1,11,7,pal.d);
  b.rrect(palm-5,top-1,10,5,pal.s);
  b.rect(palm-3,top,6,1,pal.S);
  for(let i=0;i<3;i++){
    const fx=palm+side*(i*3-3),fy=top+3+(i===0?tap:0);
    b.rrect(fx-1,fy-1,4,5,pal.B);
    b.rect(fx,fy-1,2,4,pal.s);
    b.px(fx,fy+2,pal.d);
  }
  const thumbY=top+1-Math.round(hold*3);
  b.rrect(palm-side*5-3,thumbY-1,7,6,pal.B);
  b.rrect(palm-side*5-2,thumbY,5,4,pal.s);
  b.rect(palm-side*5-1,thumbY,3,1,pal.S);
}

// One uninterrupted review at the counter. Read the source, enter the
// decision, watch Loom prepare a plan, then check it before pressing return.
function paintArchitect(b,time,dark) {
  const t=(time+3.6)%DESK_CYCLE;
  const move=(a,end)=>easeAt(t,a,end);
  const reach=move(.15,1.9)-move(7,8.7);
  const lift=move(1.95,3.55)-move(5.45,7);
  const read=move(1.1,2.8)-move(6.6,8.65);
  const look=move(11.9,13.2)-move(19,20.2)+move(21,22)-move(24,25.9);
  const approve=move(19.2,20.4)-move(21.3,22.55);
  const nod=move(20.3,20.9)-move(20.9,21.6);
  const typing=(t>8.85&&t<10.15)||(t>10.7&&t<12.15);
  const breath=Math.sin(t*Math.PI*10/DESK_CYCLE);
  const cx=630-Math.round(4*read+3*look);
  const y=G.y+Math.round(.75*breath);
  const pose=gustavPose(time).pose;
  pose.eyeX=read>.2||look>.2?-1:approve>.4?1:0;
  pose.down=look<.5&&t<21.4;
  pose.smile=t>20.75||t<.48;
  pose.desk=true;
  pose.headX=Math.round(-2*read-3*look);
  pose.headY=Math.round(2*nod+read);
  const tapL=typing&&Math.sin(t*12)>.4?2:0;
  const tapR=typing&&Math.sin(t*12)<-.4?2:0;
  const press=Math.round(2*(move(20.4,20.7)-move(20.7,21.03)));
  const leftX=Math.round(613-23*reach+11*lift+2*read);
  const leftY=Math.round(231-5*reach-17*lift-6*Math.sin(Math.PI*reach)+tapL);
  const rightX=Math.round(646+9*approve+4*read);
  const rightY=Math.round(231-5*Math.sin(Math.PI*approve)+tapR+press);
  b.depth(12,()=>{
    paintGustav(b,cx-37,y,TOP*S,pose);
    deskSleeve(b,-1,cx,y,leftX,leftY);
    deskSleeve(b,1,cx,y,rightX,rightY);
  });
  b.shadow(cx-34,238,68,2,.14);
  studioDisplay(b,t,dark);
  b.depth(28,()=>{
    b.shadow(601,246,61,2,.21);
    b.rrect(600,235,62,11,0x635043);
    b.rrect(601,235,60,9,0xdfd7ca);
    for(let i=0;i<11;i++)for(let row=0;row<2;row++)
      b.rect(604+5*i,237+row*3,4,2,0x796e63);
    b.rect(652,240,6,2,press?0xd69356:0x746352);
    // Source cards stay on the desk. A single sheet turns upright in the
    // left hand, then settles exactly on the same spot before typing.
    b.shadow(573,244,26,2,.23);
    for(let i=0;i<3;i++){
      b.rrect(573+i,237-3*i,22,6,0x65402d);
      b.rect(574+i,238-3*i,20,3,tileColors[i]);
    }
    const px=Math.round(576+lift*17), bottom=Math.round(233-lift*19);
    const h=Math.round(8+lift*21),py=bottom-h;
    b.rrect(px,py,22,h,0x6a4835);
    b.rect(px+1,py+1,20,h-2,0xffefd0);
    b.rect(px+3,py+2,11,2,0xbd6036);
    for(let i=0;i<3;i++){
      const row=py+6+i*6;
      if(row+4>=bottom)break;
      b.rect(px+3,row,4,4,tileColors[(i+1)%3]);
      b.rect(px+9,row+1,8-i,1,0x68402f);
      b.rect(px+9,row+3,10,1,0xc0a482);
    }
    deskHand(b,leftX,leftY,-1,lift,tapL);
    deskHand(b,rightX,rightY,1,0,tapR+press);
  });
}

function paintActors(b, time, dark, architect) {
  if (architect) return paintArchitect(b, time, dark);
  const g = gustavPose(time);
  b.depth(12, () => paintGustav(b, G.x, G.y, TOP * S + 2, g.pose));
  b.depth(28, () => {
    paintLaptopBack(b, L.x, L.y, L.w, L.h, dark);
    paintHands(b, L.x - 8, L.y + L.h - 2, g.tapL, g.tapR);
  });
}

function buildStatic(theme, slices, noMelt = false, keepCards = false, architect = false) {
  const key = `${architect}:${theme}:${slices ? 1 : 0}:${noMelt ? 1 : 0}:${keepCards ? 1 : 0}`;
  if (staticCache[key]) return staticCache[key];

  const dark = theme === "dark";
  const unlit = new Uint8ClampedArray(FW * FH * 4);
  const b = makeBuffer(unlit, FW, FH);
  b.clear();
  const stars = [];

  paintWall(b);
  // bay slices keep windows and wall art (framed Fermentary print, shelf, oven, lamps),
  // and only skip the centre chalkboard and base cards so vertical bay crops stay clean
  for (const w of WINS) paintWindow(b, w, dark, stars);
  paintWallThings(b);
  paintOvenStatic(b, OVEN2, TOP * S);
  b.depth(10, () => { for (const x of LAMPS) if (!slices || x !== CX) paintPendant(b, x * S, 0, LAMP_Y * S); });

  paintFloor(b);
  paintTop(b);
  paintCaseBack(b);
  paintStaticGoods(b);
  paintGlass(b, theme);
  paintPosts(b);
  paintBase(b);

  let bulb;
  b.depth(29, () => {
    bulb = deskLamp2x(b, DESK_LAMP.x, DESK_LAMP.y);
    bell2x(b, (bayC(0) - 24) * S, ON_TOP * S);
  });
  if (!slices) b.depth(30, () => paintBoard(b, board));
  b.depth(29, () => {
    b.shadow(CUP.x + 1, CUP.y + 13, 14, 2, 0.25);
    paintMug(b, CUP.x, CUP.y, true, false);
  });
  b.depth(30, () => till2x(b, (bayC(3) + 16) * S, ON_TOP * S));
  soften(b, 0, 0, FW, FH);

  // the actors stand in while the soft shadows and the bloom are worked out
  const sb = makeBuffer(unlit.slice(), FW, FH);
  sb.zb.set(b.zb); sb.mb.set(b.mb);
  if (architect) studioDisplay(sb, 0, dark);
  else paintActors(sb, 0, dark, false);
  sb.depth(31, () => paintClaudeLobe(sb, CLAUDE.x, CLAUDE.y, 0));
  const lamps = makeLamps(dark, bulb);
  const C = { theme, dark, unlit, zb: b.zb, mb: b.mb, lamps, stars: Int32Array.from(stars), F: buildFields(sb, dark, lamps) };

  // the firelit region keeps its light without the fire, and how much firelight each pixel takes
  const even = (v) => v & ~1;
  const fr = {
    x0: even(Math.max(0, Math.floor(FIRE.x - FIRE.R))), x1: even(Math.min(FW, Math.ceil(FIRE.x + FIRE.R))),
    y0: even(Math.max(0, Math.floor(FIRE.y - FIRE.R * 0.85))), y1: even(Math.min(PLINTH0 * S, Math.ceil(FIRE.y + FIRE.R * 0.85))),
  };
  fr.w = fr.x1 - fr.x0; fr.h = fr.y1 - fr.y0;
  fr.base = new Float32Array(fr.w * fr.h * 3); fr.gain = new Float32Array(fr.w * fr.h);
  C.fr = fr;

  const page = dark ? ink.pageDark : ink.page, zb = b.zb, mb = b.mb;
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const p = y * FW + x, i = p * 4, o = p * 3;
    if (unlit[i + 3] === 0) { litF[o] = (page >> 16) & 255; litF[o + 1] = (page >> 8) & 255; litF[o + 2] = page & 255; continue; }
    const inFire = x >= fr.x0 && x < fr.x1 && y >= fr.y0 && y < fr.y1, q = inFire ? (y - fr.y0) * fr.w + x - fr.x0 : 0;
    if (EMIT[mb[p]] > 0) {
      litF[o] = unlit[i]; litF[o + 1] = unlit[i + 1]; litF[o + 2] = unlit[i + 2];
      if (inFire) { fr.base[q * 3] = unlit[i]; fr.base[q * 3 + 1] = unlit[i + 1]; fr.base[q * 3 + 2] = unlit[i + 2]; }
      continue;
    }
    const Lr = layerOf(zb[p], x, y);
    shadePx(C, x, y, unlit[i], unlit[i + 1], unlit[i + 2], Lr);
    if (inFire) {
      const f = fireGain(dark, x, y, Lr);
      fr.base[q * 3] = SR; fr.base[q * 3 + 1] = SG; fr.base[q * 3 + 2] = SB; fr.gain[q] = f;
      // the still frame already holds the fire's resting light
      SR += (unlit[i] + 16) * f * 0.86; SG += (unlit[i + 1] * 0.55 + 7) * f * 0.86; SB += (unlit[i + 2] * 0.22 + 1) * f * 0.86;
    }
    litF[o] = SR; litF[o + 1] = SG; litF[o + 2] = SB;
  }
  const lit = new Uint8ClampedArray(FW * FH * 4);
  printRect(litF, lit, 0, 0, FW, FH);

  // menu cards and name plates carry the page's own text, so they stay flat paper and slate
  const lb = makeBuffer(lit, FW, FH);
  if (!slices || keepCards) cards.forEach((card) => lb.depth(43, () => paintCard(lb, card, theme)));
  tags.forEach((tag) => lb.depth(43, () => paintTag(lb, tag, theme)));
  if (!noMelt) melt(lit, FW, FH, theme, 0, 1, false, S);

  // Index blinking LED & little-oven flicker fine pixels directly from the printed frame
  const lights = [];
  for (const g of goods) for (const l of GOODS[g.name].blink) {
    const offs = [], baseRgb = [];
    const gx = g.x * S, gy = g.y * S, sp = GOODS[g.name];
    for (let y = l.y; y < l.y + l.h; y++) for (let x = l.x; x < l.x + l.w; x++) {
      if (!sp.lit.includes((sp.rows[y] || "")[x])) continue;
      const o = ((gy + y) * FW + gx + x) * 4;
      offs.push(o); baseRgb.push(lit[o], lit[o + 1], lit[o + 2]);
    }
    lights.push({ ...l, offs: Int32Array.from(offs), rgb: Uint8Array.from(baseRgb) });
  }
  C.lit = lit; C.lights = lights;
  return (staticCache[key] = C);
}

/** Repaints one rectangle with something that moves: restore the unlit scene, paint, soften the
    keylines, light it with this frame's firelight and print it. */
function patch(out, C, rect, flick, paintFn) {
  const rx0 = Math.max(1, rect[0]), ry0 = Math.max(1, rect[1]), rx1 = Math.min(FW - 1, rect[2]), ry1 = Math.min(FH - 1, rect[3]);
  for (let y = ry0 - 1; y < ry1 + 1; y++) {
    const a = y * FW + rx0 - 1, e = y * FW + rx1 + 1;
    scratchBuf.zb.set(C.zb.subarray(a, e), a);
    scratchBuf.mb.set(C.mb.subarray(a, e), a);
    scratchPx.set(C.unlit.subarray(a * 4, e * 4), a * 4);
  }
  paintFn(scratchBuf);
  soften(scratchBuf, rx0, ry0, rx1, ry1);
  const zb = scratchBuf.zb, mb = scratchBuf.mb;
  for (let y = ry0; y < ry1; y++) for (let x = rx0; x < rx1; x++) {
    const p = y * FW + x, i = p * 4, o = p * 3;
    if (EMIT[mb[p]] > 0) { litF[o] = scratchPx[i]; litF[o + 1] = scratchPx[i + 1]; litF[o + 2] = scratchPx[i + 2]; continue; }
    if (zb[p] === 12) {
      // Natural warm daylight / gentle neutral-warm evening tone for Gustav so skin stays healthy and true
      if (!C.dark) {
        litF[o] = scratchPx[i] * 0.99;
        litF[o + 1] = scratchPx[i + 1] * 0.96;
        litF[o + 2] = scratchPx[i + 2] * 0.93;
      } else {
        litF[o] = scratchPx[i] * 0.72 + 12;
        litF[o + 1] = scratchPx[i + 1] * 0.65 + 7;
        litF[o + 2] = scratchPx[i + 2] * 0.58 + 4;
      }
      continue;
    }
    if (zb[p] === 28) {
      // Brushed Apple MacBook Pro Silver + hands: clean cool silver in daylight, warm-lit silver in evening
      if (!C.dark) {
        litF[o] = scratchPx[i] * 0.99;
        litF[o + 1] = scratchPx[i + 1] * 0.985;
        litF[o + 2] = scratchPx[i + 2] * 0.98;
      } else {
        litF[o] = scratchPx[i] * 0.66 + 10;
        litF[o + 1] = scratchPx[i + 1] * 0.63 + 8;
        litF[o + 2] = scratchPx[i + 2] * 0.62 + 8;
      }
      continue;
    }
    const Lr = layerOf(zb[p], x, y);
    shadePx(C, x, y, scratchPx[i], scratchPx[i + 1], scratchPx[i + 2], Lr);
    const f = fireGain(C.dark, x, y, Lr) * flick;
    if (f > 0) { SR += (scratchPx[i] + 16) * f; SG += (scratchPx[i + 1] * 0.55 + 7) * f; SB += (scratchPx[i + 2] * 0.22 + 1) * f; }
    litF[o] = SR; litF[o + 1] = SG; litF[o + 2] = SB;
  }
  printRect(litF, out, rx0, ry0, rx1, ry1, zb);
}

/**
 * Native 2× frame renderer (`out` is 1104 × 630 RGBA). The room, the goods and their light are built
 * once per theme; each frame only relights what the fire reaches and repaints the actors (oven fire,
 * Gustav, Claude, the breathing starter jar, steam, LEDs, dust in the light, stars).
 * Options: `theme` ("light" | "dark"), `t` (or `time`) in seconds, `slices` (no wall things, board or cards).
 */
const outBufs = new WeakMap();
export function paintFine(out, opts = {}) {
  const theme = opts.theme === "dark" ? "dark" : "light", dark = theme === "dark", time = opts.t ?? opts.time ?? 0;
  const slices = !!opts.slices, noMelt = !!opts.noMelt, keepCards = !!opts.cards;
  const architect = !!opts.architect;
  const C = buildStatic(theme, slices, noMelt, keepCards, architect);
  out.set(C.lit);

  // 1 · The hearth: flickering light on everything near the mouth
  const flick = 0.84 + (vnoise(time * 3.1, 0, 3) - 0.5) * 0.3 + Math.sin(time * 9.1) * 0.025;
  const fr = C.fr, un = C.unlit;
  for (let y = fr.y0, q = 0; y < fr.y1; y++) {
    let i = (y * FW + fr.x0) * 4, o = (y * FW + fr.x0) * 3;
    for (let x = fr.x0; x < fr.x1; x++, q++, i += 4, o += 3) {
      const f = fr.gain[q] * flick;
      litF[o] = fr.base[q * 3] + (un[i] + 16) * f; litF[o + 1] = fr.base[q * 3 + 1] + (un[i + 1] * 0.55 + 7) * f; litF[o + 2] = fr.base[q * 3 + 2] + (un[i + 2] * 0.22 + 1) * f;
    }
  }
  printRect(litF, out, fr.x0, fr.y0, fr.x1, fr.y1);

  // 2 · Live fire in the mouth and the ticking oven clock
  const m = OVEN2.mouth;
  patch(out, C, [m.x - 2, OVEN2.clockY - 2, m.x + m.w + 2, m.y + m.h + 1], flick, (b) => paintOvenDynamic(b, OVEN2, time, flick));

  // 3 · Gustav + laptop back + typing hands
  patch(out, C, [architect ? 218 : G.x - 10, G.y - 7, G.x + TORSO_W + 10, L.y + L.h + 10], flick, (b) => paintActors(b, time, dark, architect));

  // 4 · Claude on the oak top
  patch(out, C, [CLAUDE.x - 18, CLAUDE.y - 10, CLAUDE.x + 52, ON_TOP * S + 6], flick, (b) => {
    b.depth(31, () => paintClaudeLobe(b, CLAUDE.x, CLAUDE.y, time));
  });

  // 5 · The living sourdough starter behind the Bay 3 glass
  const jarX = bayC(2) * S - 12, jarY = (BASE - 20) * S;
  const jarRect = [jarX - 4, jarY - 4, jarX + 34, BASE * S + 4];
  patch(out, C, jarRect, flick, (b) => {
    b.depth(30, () => paintJar(b, jarX, jarY, time));
    // The cached case back already carries the glass tint, so tint only the jar's own pixels.
    for (let y = jarRect[1]; y < jarRect[3]; y++) for (let x = jarRect[0]; x < jarRect[2]; x++) {
      if (b.zb[y * FW + x] === 30) b.tint(x, y, dark ? ink.fire : ink.bluePale, dark ? 0.035 : 0.085);
    }
  });

  // The cached frame is already melted into the page; the reprinted hearth region needs it again.
  if (!noMelt) melt(out, FW, FH, theme, 0, 1, false, S, [fr.x0 / S, fr.y0 / S, fr.x1 / S, fr.y1 / S]);

  // 6 · Steam over the Bay 3 cup and Gustav's coffee
  let outBuf = outBufs.get(out);
  if (!outBuf) outBufs.set(out, (outBuf = makeBuffer(out, FW, FH)));
  const steamK = dark ? 0.4 : 1;
  paintSteam(outBuf, (bayC(2) + 18) * S, (BASE - 8) * S, time, 1, steamK);
  paintSteam(outBuf, CUP.x + 6, CUP.y - 3, time, 2, steamK);

  // 7 · Blinking camera & server LEDs + flickering little oven hearth
  for (const l of C.lights) {
    const gain = l.flicker ? 1 + (noise(Math.floor(time * 5), 0, 95) - 0.5) * 0.22 : time % l.every < l.on ? 1 : l.off || 0.45;
    if (gain === 1) continue;
    for (let k = 0; k < l.offs.length; k++) {
      const o = l.offs[k];
      out[o] = Math.min(255, l.rgb[k * 3] * gain);
      out[o + 1] = Math.min(255, l.rgb[k * 3 + 1] * gain);
      out[o + 2] = Math.min(255, l.rgb[k * 3 + 2] * gain);
    }
  }

  if (time > 0) {
    // 8 · Dust turning in the light (one scene pixel each), kept off the figures
    const wallH = TOP * S, mote = C.F.mote;
    for (let n = 0; n < 44; n++) {
      const mx = Math.floor(((noise(n, 1, 11) * FW + Math.sin(time * 0.23 + n * 1.9) * 12 + time * (1.2 + (n % 3) * 0.7)) % FW)) & ~1;
      const my = Math.floor((((noise(n, 2, 11) * wallH - time * (1.9 + (n % 4) * 0.6)) % wallH) + wallH) % wallH) & ~1;
      const p = my * FW + mx;
      const vis = mote[(my >> 1) * W + (mx >> 1)] * (0.55 + 0.45 * Math.sin(time * 1.4 + n * 2.3));
      if (mx < 60 || mx > FW - 60 || my < 60) continue; // not in the soft edge that melts into the page
      if (vis < 0.16 || C.zb[p] >= 12 || EMIT[C.mb[p]] > 0 || (mx > G.x - 12 && mx < G.x + TORSO_W + 12 && my > G.y - 4)) continue;
      const a = fclamp(vis * 1.5, 0.3, 0.9);
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
        const o = (p + j * FW + i) * 4;
        out[o] += (255 - out[o]) * a; out[o + 1] += ((dark ? 214 : 246) - out[o + 1]) * a; out[o + 2] += ((dark ? 150 : 214) - out[o + 2]) * a;
      }
    }
    // 9 · Stars
    const st = C.stars;
    for (let s = 0; s < st.length; s += 2) {
      if (noise(s, Math.floor(time * 1.6), 19) > 0.14) continue;
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
        const o = ((st[s + 1] + j) * FW + st[s] + i) * 4;
        out[o] = 63; out[o + 1] = 88; out[o + 2] = 118;
      }
    }
  }
}

/** Backwards-compatible exports for any caller expecting `paint` or `lay`. */
export function paint(px, opts = {}) {
  const tmp = new Uint8ClampedArray(FW * FH * 4);
  paintFine(tmp, opts);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4, i = (y * S * FW + x * S) * 4;
    px[o] = tmp[i]; px[o + 1] = tmp[i + 1]; px[o + 2] = tmp[i + 2]; px[o + 3] = 255;
  }
}

export function lay(out, _px, opts = {}) {
  paintFine(out, opts);
}

/** Size-agnostic 42-colour 4×4 Bayer dither print for baking matching framed vignettes (e.g. table-vignette). */
export function ditherPrint(src, out, w, h) {
  for (let y = 0; y < h; y++) {
    const row = ((y >> 1) & 3) << 2;
    let i = y * w * 3, o = y * w * 4;
    for (let x = 0; x < w; x++, i += 3, o += 4) {
      const r = src[i], g = src[i + 1], b = src[i + 2];
      const key = ((r <= 0 ? 0 : r >= 255 ? 63 : r >> 2) << 12) | ((g <= 0 ? 0 : g >= 255 ? 63 : g >> 2) << 6) | (b <= 0 ? 0 : b >= 255 ? 63 : b >> 2);
      let e = LUT[key];
      if (!e) e = LUT[key] = lutEntry(key);
      const idx = ((e >>> 16) & 255) > BAYER[row | ((x >> 1) & 3)] ? (e >>> 8) & 255 : e & 255;
      out[o] = PR[idx]; out[o + 1] = PG[idx]; out[o + 2] = PB[idx]; out[o + 3] = 255;
    }
  }
}

/** Warm up the static cache for a theme/mode in idle time so theme switches stay instant. */
export function prebuild(opts = {}) {
  const theme = opts.theme === "dark" ? "dark" : "light";
  buildStatic(theme, !!opts.slices, !!opts.noMelt, !!opts.cards, !!opts.architect);
}

/**
 * Renders one canonical 2× bakery prop from `scene.mjs` into a cached RGBA sprite with softened keylines,
 * so `resources/hero-fable.mjs` and `sub/src/step-vignettes.mjs` stamp the exact same props as the homepage.
 */
const propCache = {};
export function renderProp(name) {
  if (propCache[name]) return propCache[name];
  const specs = {
    plant:      { w: 42, h: 46, ax: 21, ay: 42, draw: (b) => b.depth(30, () => paintPlant2x(b, 21, 42, 0.94)) },
    flourSack:  { w: 32, h: 32, ax: 16, ay: 28, draw: (b) => b.depth(30, () => flourSack2x(b, 16, 28)) },
    starterJar: { w: 36, h: 48, ax: 18, ay: 45, draw: (b) => b.depth(30, () => paintJar(b, 4, 4, 0.4)) },
    jarEmpty:   { w: 36, h: 48, ax: 18, ay: 45, draw: (b) => b.depth(30, () => paintJar(b, 4, 4, 0.4, 0)) },
    jarHalf:    { w: 36, h: 48, ax: 18, ay: 45, draw: (b) => b.depth(30, () => paintJar(b, 4, 4, 0.4, 0.45)) },
    jarRisen:   { w: 36, h: 48, ax: 18, ay: 45, draw: (b) => b.depth(30, () => paintJar(b, 4, 4, 0.4, 0.88)) },
    breadPlate: { w: 48, h: 28, ax: 24, ay: 24, draw: (b) => b.depth(30, () => breadPlate2x(b, 24, 24)) },
    mug:        { w: 28, h: 22, ax: 12, ay: 18, draw: (b) => b.depth(30, () => paintMug(b, 6, 5, true, true)) },
    bell:       { w: 28, h: 22, ax: 14, ay: 18, draw: (b) => b.depth(30, () => bell2x(b, 14, 18)) },
    notebooks:  { w: 36, h: 24, ax: 18, ay: 21, draw: (b) => b.depth(30, () => notebooks2x(b, 18, 21)) },
    rolledPlan: { w: 40, h: 18, ax: 20, ay: 14, draw: (b) => b.depth(30, () => rolledPlan2x(b, 20, 14)) },
    loom: { w: 34, h: 32, ax: 17, ay: 16, draw: (b) => loomFace(b, 16, 15) },
    indexCards: { w: 36, h: 26, ax: 18, ay: 22, draw: (b) => b.depth(30, () => indexCards2x(b, 18, 22)) },
    boule:      { w: 52, h: 30, ax: 26, ay: 26, draw: (b) => b.depth(30, () => paintBoule2x(b, 26, 26)) },
    claude:     { w: 46, h: 34, ax: 23, ay: 30, draw: (b) => b.depth(31, () => paintClaudeLobe(b, 5, 4, 0)) },
    laptop:     { w: 66, h: 40, ax: 33, ay: 37, draw: (b) => b.depth(28, () => paintLaptopBack(b, 11, 5, 44, 24, false)), noSoften: true },
    laptopDark: { w: 66, h: 40, ax: 33, ay: 37, draw: (b) => b.depth(28, () => paintLaptopBack(b, 11, 5, 44, 24, true)), noSoften: true },
    notebook:   {
      w: GOODS.notebook.w + 4, h: GOODS.notebook.h + 4, ax: Math.round((GOODS.notebook.w + 4) / 2), ay: GOODS.notebook.h + 1,
      draw: (b) => b.depth(30, () => {
        const sp = GOODS.notebook;
        for (let j = 0; j < sp.h; j++) {
          const row = sp.rows[j];
          for (let i = 0; i < sp.w; i++) {
            const col = sp.pal[row[i]];
            if (col !== undefined) b.px(i + 2, j + 2, col);
          }
        }
      }),
    },
  };
  const sp = specs[name];
  if (!sp) return null;
  const data = new Uint8ClampedArray(sp.w * sp.h * 4);
  const b = makeBuffer(data, sp.w, sp.h);
  b.clear();
  sp.draw(b);
  if (!sp.noSoften) soften(b, 1, 1, sp.w - 1, sp.h - 1);
  return (propCache[name] = { w: sp.w, h: sp.h, ax: sp.ax, ay: sp.ay, data });
}

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

const outDir = join(process.cwd(), "assets", "images");

const files = [
  ["hero-product.png", 1200, 1500, "beauty"],
  ["thumb-beauty.png", 720, 900, "beauty"],
  ["thumb-tech.png", 720, 900, "tech"],
  ["before-card.png", 1400, 875, "before"],
  ["after-card.png", 1400, 875, "after"],
  ["work-home.png", 900, 1125, "home"],
  ["work-beauty.png", 900, 1125, "beauty"],
  ["work-kids.png", 900, 1125, "kids"],
  ["work-tech.png", 900, 1125, "tech"],
  ["feature-stack.png", 1400, 963, "stack"],
];

const palettes = {
  beauty: ["#fff7f3", "#ffd5c7", "#ff6b5f", "#111318", "#ffffff"],
  tech: ["#f3f8ff", "#b9dcff", "#1677ff", "#111318", "#ffffff"],
  home: ["#f8fbf6", "#cfead8", "#20b486", "#111318", "#ffffff"],
  kids: ["#fffaf0", "#ffe0a3", "#f5b841", "#111318", "#ffffff"],
  before: ["#eceff3", "#c8ced8", "#8e98a8", "#2b3038", "#ffffff"],
  after: ["#f6faff", "#c9e6ff", "#1677ff", "#111318", "#ffffff"],
  stack: ["#f7f8fb", "#d9efe8", "#20b486", "#111318", "#ffffff"],
};

const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

const crc32 = (buffer) => {
  let c = 0xffffffff;
  for (const byte of buffer) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

const chunk = (type, data) => {
  const typeBuffer = Buffer.from(type);
  const length = Buffer.alloc(4);
  const crc = Buffer.alloc(4);

  length.writeUInt32BE(data.length);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])));

  return Buffer.concat([length, typeBuffer, data, crc]);
};

const hex = (value) => {
  const clean = value.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
};

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const smooth = (t) => t * t * (3 - 2 * t);

const inRoundedRect = (x, y, rx, ry, rw, rh, radius) => {
  const qx = Math.max(rx - x, 0, x - (rx + rw));
  const qy = Math.max(ry - y, 0, y - (ry + rh));
  const outside = Math.hypot(qx, qy);
  const inside = Math.min(Math.max(rx - x, x - (rx + rw), ry - y, y - (ry + rh)), 0);
  return outside + inside <= radius;
};

const drawRounded = (pixels, width, height, rect, color, alpha = 1) => {
  const [rx, ry, rw, rh, radius] = rect;
  const [r, g, b] = color;
  const x0 = Math.max(0, Math.floor(rx));
  const y0 = Math.max(0, Math.floor(ry));
  const x1 = Math.min(width, Math.ceil(rx + rw));
  const y1 = Math.min(height, Math.ceil(ry + rh));

  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      if (!inRoundedRect(x, y, rx, ry, rw, rh, radius)) continue;
      const i = (y * width + x) * 3;
      pixels[i] = Math.round(pixels[i] * (1 - alpha) + r * alpha);
      pixels[i + 1] = Math.round(pixels[i + 1] * (1 - alpha) + g * alpha);
      pixels[i + 2] = Math.round(pixels[i + 2] * (1 - alpha) + b * alpha);
    }
  }
};

const drawCircle = (pixels, width, height, cx, cy, radius, color, alpha = 1) => {
  const [r, g, b] = color;
  const x0 = Math.max(0, Math.floor(cx - radius));
  const y0 = Math.max(0, Math.floor(cy - radius));
  const x1 = Math.min(width, Math.ceil(cx + radius));
  const y1 = Math.min(height, Math.ceil(cy + radius));

  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const d = Math.hypot(x - cx, y - cy) / radius;
      if (d > 1) continue;
      const localAlpha = alpha * (1 - smooth(Math.max(0, d - 0.64) / 0.36));
      const i = (y * width + x) * 3;
      pixels[i] = Math.round(pixels[i] * (1 - localAlpha) + r * localAlpha);
      pixels[i + 1] = Math.round(pixels[i + 1] * (1 - localAlpha) + g * localAlpha);
      pixels[i + 2] = Math.round(pixels[i + 2] * (1 - localAlpha) + b * localAlpha);
    }
  }
};

const drawScene = (width, height, key) => {
  const [bgA, bgB, accent, ink, white] = palettes[key].map(hex);
  const pixels = Buffer.alloc(width * height * 3);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const t = (x / width) * 0.35 + (y / height) * 0.65;
      const base = mix(bgA, bgB, smooth(t));
      const i = (y * width + x) * 3;
      pixels[i] = base[0];
      pixels[i + 1] = base[1];
      pixels[i + 2] = base[2];
    }
  }

  drawCircle(pixels, width, height, width * 0.8, height * 0.16, width * 0.28, accent, 0.22);
  drawCircle(pixels, width, height, width * 0.18, height * 0.78, width * 0.24, white, 0.5);

  const pad = width * 0.075;
  const top = height * 0.07;
  const panelW = width - pad * 2;
  const panelH = height * 0.86;
  drawRounded(pixels, width, height, [pad, top, panelW, panelH, width * 0.035], white, 0.62);

  const isWide = width > height;
  const productW = isWide ? width * 0.28 : width * 0.48;
  const productH = isWide ? height * 0.48 : height * 0.42;
  const productX = isWide ? width * 0.15 : width * 0.26;
  const productY = isWide ? height * 0.24 : height * 0.2;

  drawRounded(pixels, width, height, [productX + width * 0.025, productY + height * 0.04, productW, productH, width * 0.03], ink, 0.08);
  drawRounded(pixels, width, height, [productX, productY, productW, productH, width * 0.03], white, 0.98);
  drawRounded(pixels, width, height, [productX + productW * 0.17, productY + productH * 0.13, productW * 0.66, productH * 0.62, width * 0.025], accent, 0.85);
  drawRounded(pixels, width, height, [productX + productW * 0.27, productY + productH * 0.2, productW * 0.46, productH * 0.48, width * 0.018], white, 0.3);
  drawCircle(pixels, width, height, productX + productW * 0.62, productY + productH * 0.31, productW * 0.13, white, 0.62);

  const textX = isWide ? width * 0.52 : width * 0.16;
  const textY = isWide ? height * 0.28 : height * 0.68;
  const lineW = isWide ? width * 0.3 : width * 0.68;
  drawRounded(pixels, width, height, [textX, textY, lineW, height * 0.045, width * 0.012], ink, 0.9);
  drawRounded(pixels, width, height, [textX, textY + height * 0.07, lineW * 0.78, height * 0.03, width * 0.01], ink, 0.35);
  drawRounded(pixels, width, height, [textX, textY + height * 0.12, lineW * 0.62, height * 0.03, width * 0.01], ink, 0.22);

  for (let i = 0; i < 3; i += 1) {
    const chipX = textX + i * (lineW * 0.32);
    drawRounded(pixels, width, height, [chipX, textY + height * 0.21, lineW * 0.25, height * 0.055, width * 0.012], accent, 0.76);
  }

  if (key === "before") {
    drawRounded(pixels, width, height, [width * 0.54, height * 0.24, width * 0.27, height * 0.42, width * 0.018], hex("#ffffff"), 0.85);
    drawRounded(pixels, width, height, [width * 0.58, height * 0.72, width * 0.24, height * 0.026, width * 0.008], ink, 0.18);
  }

  if (key === "stack") {
    for (let i = 0; i < 4; i += 1) {
      drawRounded(
        pixels,
        width,
        height,
        [width * (0.47 + i * 0.06), height * (0.2 + i * 0.055), width * 0.24, height * 0.48, width * 0.018],
        i % 2 ? accent : white,
        i % 2 ? 0.64 : 0.92,
      );
    }
  }

  return pixels;
};

const png = (width, height, pixels) => {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;

  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (width * 3 + 1)] = 0;
    pixels.copy(raw, y * (width * 3 + 1) + 1, y * width * 3, (y + 1) * width * 3);
  }

  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
};

await mkdir(outDir, { recursive: true });

for (const [name, width, height, key] of files) {
  await writeFile(join(outDir, name), png(width, height, drawScene(width, height, key)));
}

console.log(`Generated ${files.length} placeholder images in ${outDir}`);
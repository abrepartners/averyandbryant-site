import { access, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = new URL("../", import.meta.url);
const fontfile = process.argv[2] ?? "/Library/Fonts/Manrope-Regular.ttf";
await access(fontfile);

async function text(value, size, color) {
  return sharp({
    text: {
      text: `<span foreground="${color}">${value}</span>`,
      font: `Manrope ${size}`,
      fontfile,
      dpi: 72,
      rgba: true,
    },
  }).png().toBuffer();
}

const photo = await sharp(fileURLToPath(new URL("public/images/branding/brand-session-seated-by-window.jpg", root)))
  .resize(500, 630, { fit: "cover", position: "top" })
  .toBuffer();
const mark = await sharp(fileURLToPath(new URL("public/images/brand/mark.svg", root)))
  .resize(56, 60)
  .png()
  .toBuffer();
const accent = Buffer.from(
  '<svg width="1200" height="630"><rect y="624" width="1200" height="6" fill="#C41230"/></svg>',
);

const output = new URL("public/og/call-branding.jpg", root);
await mkdir(new URL("public/og/", root), { recursive: true });
const result = await sharp({
  create: { width: 1200, height: 630, channels: 3, background: "#0a0a0a" },
})
  .composite([
    { input: photo, left: 700, top: 0 },
    { input: mark, left: 62, top: 52 },
    { input: await text("Avery &amp; Bryant", 26, "#e6e6e6"), left: 140, top: 69 },
    { input: await text("Book a free", 62, "#e6e6e6"), left: 62, top: 218 },
    { input: await text("brand strategy", 62, "#e6e6e6"), left: 62, top: 296 },
    { input: await text("call", 62, "#e6e6e6"), left: 62, top: 374 },
    { input: await text("Free, 30 minutes", 24, "#b6b6b6"), left: 64, top: 489 },
    { input: await text("averyandbryant.com", 20, "#b6b6b6"), left: 64, top: 558 },
    { input: accent, left: 0, top: 0 },
  ])
  .jpeg({ quality: 88, mozjpeg: true })
  .toFile(fileURLToPath(output));
if (result.size >= 300_000) throw new Error("Share image must be under 300 KB.");
console.log(`public/og/call-branding.jpg: ${result.width} x ${result.height}, ${result.size} bytes`);

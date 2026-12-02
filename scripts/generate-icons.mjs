// Gera os ícones PWA (PNG) a partir de public/favicon.svg.  Uso: npm run icons
import sharp from 'sharp';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public', 'icons');
mkdirSync(outDir, { recursive: true });

const svg = readFileSync(join(root, 'public', 'favicon.svg'));
const sizes = [72, 96, 128, 144, 152, 192, 384, 512];

for (const s of sizes) {
  await sharp(svg).resize(s, s).png().toFile(join(outDir, `icon-${s}x${s}.png`));
}

// Maskable: o desenho ocupa ~70% (zona segura) sobre fundo de gradiente sólido
const maskable = (size) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6366f1"/><stop offset="1" stop-color="#d946ef"/></linearGradient></defs>
    <rect width="512" height="512" fill="url(#g)"/>
    <g transform="translate(76.8 76.8) scale(0.7)"><path fill="#fff" d="M256 392c-8 0-16-3-22-8C168 330 120 290 120 232c0-39 30-68 68-68 28 0 52 15 68 40 16-25 40-40 68-40 38 0 68 29 68 68 0 58-48 98-114 152-6 5-14 8-22 8z"/></g>
  </svg>`);
await sharp(maskable(512)).png().toFile(join(outDir, 'icon-maskable-512x512.png'));
await sharp(maskable(180)).png().toFile(join(root, 'public', 'apple-touch-icon.png'));

// Atalhos do manifest e badge monocromático (notificações Android)
await sharp(svg).resize(192, 192).png().toFile(join(outDir, 'shortcut-mood.png'));
await sharp(svg).resize(192, 192).png().toFile(join(outDir, 'shortcut-partner.png'));
const badge = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 512 512"><path fill="#fff" d="M256 440c-9 0-18-3-25-9C150 362 80 305 80 224c0-55 42-96 96-96 31 0 59 15 80 40 21-25 49-40 80-40 54 0 96 41 96 96 0 81-70 138-151 207-7 6-16 9-25 9z"/></svg>`);
await sharp(badge).png().toFile(join(outDir, 'badge-72x72.png'));

console.log('Ícones gerados em public/icons');

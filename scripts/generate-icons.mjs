import sharp from 'sharp'
import { mkdirSync } from 'fs'

mkdirSync('public/icons', { recursive: true })

function makeSvg(size, { maskable = false } = {}) {
  const fontSize = Math.round(size * (maskable ? 0.27 : 0.34))
  const baseline = Math.round(size / 2 + fontSize * 0.36)
  // Maskable: full bleed square (Android clips to shape), no rounded corners
  // Regular: rounded corners so it looks good as-is
  const rx = maskable ? 0 : Math.round(size * 0.22)

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#b02a40"/>
      <stop offset="100%" stop-color="#7a1a28"/>
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" rx="${rx}" fill="url(#bg)"/>
  <text
    x="${size / 2}"
    y="${baseline}"
    text-anchor="middle"
    dominant-baseline="auto"
    font-family="Georgia, 'Times New Roman', serif"
    font-size="${fontSize}"
    font-weight="bold"
    fill="#c8972b"
    letter-spacing="${Math.round(size * 0.02)}"
  >RC</text>
</svg>`
}

const jobs = [
  { size: 192, maskable: false, out: 'public/icons/icon-192.png' },
  { size: 512, maskable: false, out: 'public/icons/icon-512.png' },
  { size: 192, maskable: true,  out: 'public/icons/icon-192-maskable.png' },
  { size: 512, maskable: true,  out: 'public/icons/icon-512-maskable.png' },
]

for (const { size, maskable, out } of jobs) {
  await sharp(Buffer.from(makeSvg(size, { maskable })))
    .png()
    .toFile(out)
  console.log(`Generated ${out}`)
}

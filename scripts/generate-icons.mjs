import sharp from 'sharp'
import { mkdirSync } from 'fs'

mkdirSync('public/icons', { recursive: true })

const sizes = [192, 512]

for (const size of sizes) {
  const fontSize = Math.round(size * 0.34)
  const baseline = Math.round(size / 2 + fontSize * 0.36)
  const rx = Math.round(size * 0.22)

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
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

  await sharp(Buffer.from(svg))
    .png()
    .toFile(`public/icons/icon-${size}.png`)

  console.log(`Generated public/icons/icon-${size}.png`)
}

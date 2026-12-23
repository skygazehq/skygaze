// GitHub omits page CSS in the README. Give the animated eye its own
// padded viewport so the site's blue shadow stays visible on white.
import {readFile, writeFile} from 'node:fs/promises'

const eye = await readFile('public/skygaze-logo-animated.svg', 'utf8')
const logo = `<!-- Generated with node scripts/readme-logo.mjs -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="-128 -117 768 640">
  <g style="filter:drop-shadow(0 4px 5px #6691fc99) drop-shadow(0 24px 52px #527bf752)">
    ${eye.trim().replace('<svg ', '<svg width="512" height="386" ')}
  </g>
</svg>
`
await writeFile('docs/readme-logo.svg', logo)

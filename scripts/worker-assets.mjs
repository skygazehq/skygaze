import { cp, mkdir, mkdtemp, appendFile, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { basename } from 'node:path'

// Netlify owns the custom-domain redirects. The Worker accepts only relative sources.
await mkdir('output', {recursive:true})
const dir = await mkdtemp('output/worker-')
await cp('public', dir, {recursive:true, filter:path=>!['_redirects','privacy.html','thanks.html'].includes(basename(path))})
await writeFile(dir + '/_redirects', '/privacy https://skygaze.co/privacy 302\n')
await appendFile(dir + '/_headers', '  X-Robots-Tag: noindex, nofollow\n')
execFileSync('wrangler', ['deploy','--assets',dir,...process.argv.slice(2)], {stdio:'inherit'})

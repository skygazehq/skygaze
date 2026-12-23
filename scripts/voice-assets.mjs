import assert from 'node:assert/strict'
import { copyFile, readFile, writeFile } from 'node:fs/promises'

// pico2wave.js 0.1.3 embeds six language files as JS arrays. Keep only the
// two used by --lang=en-US and fail the build if the package layout changes.
const pkg = 'node_modules/pico2wave.js'
const source = await readFile(pkg + '/dist/pico2wave.js', 'utf8')
const start = source.indexOf('var fileData0=[];')
const end = source.indexOf('}if(Module["calledRun"])', start)
assert(start > 0 && end > start, 'Unknown Pico language bundle')
const files = source.slice(start, end).split(/(?=var fileData\d+=\[\];)/)
const english = files.filter(file => file.includes('"en-US_'))
assert.equal(files.length, 6)
assert.equal(english.length, 2)
const header = '// Skygaze build of pico2wave.js with only the en-US data. See pico2wave-license.txt.\n'
await writeFile('public/pico2wave.js', header + source.slice(0, start) + english.join('') + source.slice(end))
await copyFile(pkg + '/LICENSE.txt', 'public/pico2wave-license.txt')

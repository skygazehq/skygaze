import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises'
import { basename } from 'node:path'

const cache = 'output/voice'
const target = 'public/amy-v1'
const model = 'https://huggingface.co/rhasspy/piper-voices/resolve/97f2183611472245675bc257b5849a85ad0e853e/en/en_US/amy/low'
await Promise.all([cache, target].map(path => mkdir(path, { recursive: true })))

async function asset(path, hash, name = basename(path)) {
  const file = cache + '/' + name
  const valid = bytes => bytes && createHash('sha256').update(bytes).digest('hex') === hash
  let bytes = await readFile(file).catch(() => null)
  if (!valid(bytes)) {
    const response = await fetch(path.startsWith('https:') ? path : model + '/' + path)
    if (!response.ok) throw new Error('Download failed for ' + name)
    bytes = new Uint8Array(await response.arrayBuffer())
    if (!valid(bytes)) throw new Error('Unexpected contents in ' + name)
    await writeFile(file, bytes)
  }
  // Keep each file below the static asset limit on the development server.
  if (name.endsWith('.onnx')) {
    const size = Math.ceil(bytes.length / 4)
    for (let i = 0; i < 4; i++) {
      await writeFile(target + '/model-' + i + '.bin', bytes.subarray(i * size, (i + 1) * size))
    }
  } else await writeFile(target + '/' + name, bytes)
}

await asset('en_US-amy-low.onnx', 'a5a91abb7de0f104358a25aded480ddacf1ff0762886325886ec406a2e86aab3')
await asset('en_US-amy-low.onnx.json', '2250a9a605b8dc35a116717fadc5056695dd809e34a15d02f72a0f52d53d3ebb')
await asset('MODEL_CARD', '71b07ded301a96346096a71d8f0d64cbb5f49d5d51004dce28bbb7504e3f65f0', 'amy-model-card.txt')
await asset('https://raw.githubusercontent.com/microsoft/onnxruntime/v1.24.3/LICENSE',
  '2f07c72751aed99790b8a4869cf2311df85a860b22ded05fa22803587a48922c', 'onnx-license.txt')
for (const file of ['ort.wasm.min.mjs', 'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm']) {
  await copyFile('node_modules/onnxruntime-web/dist/' + file, target + '/' + file)
}
await copyFile('node_modules/phonemizer/dist/phonemizer.js', target + '/phonemizer.js')
await copyFile('node_modules/phonemizer/LICENSE', target + '/apache-2.0.txt')

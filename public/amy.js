// Piper en_US-amy-low. See amy-v1/amy-model-card.txt.
// All assets are local to this site. Only the model files are cached.
import * as ort from './amy-v1/ort.wasm.min.mjs'
import { phonemize } from './amy-v1/phonemizer.js'

const base = new URL('./amy-v1/', import.meta.url)
const cache = self.caches?.open('skygaze.amy-v1').catch(() => null)
async function load(file) {
  const url = new URL(file, base).href
  const store = await cache
  const hit = await store?.match(url).catch(() => null)
  if (hit) return hit.arrayBuffer()
  const response = await fetch(url)
  if (!response.ok) throw new Error('Missing voice asset')
  const bytes = await response.arrayBuffer()
  store?.put(url, new Response(bytes)).catch(() => {})
  return bytes
}

async function initialize() {
  ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 2) : 1
  ort.env.wasm.wasmPaths = base.href
  const [wasm, json, ...parts] = await Promise.all([
    load('ort-wasm-simd-threaded.wasm'), load('en_US-amy-low.onnx.json'),
    ...[0, 1, 2, 3].map(i => load('model-' + i + '.bin'))
  ])
  ort.env.wasm.wasmBinary = wasm
  const config = JSON.parse(new TextDecoder().decode(json))
  const weights = new Uint8Array(63104526)
  let offset = 0
  for (const part of parts) {
    weights.set(new Uint8Array(part), offset)
    offset += part.byteLength
  }
  if (offset !== weights.length || config.audio.sample_rate !== 16000) throw new Error('Invalid voice assets')
  const model = await ort.InferenceSession.create(weights, { executionProviders: ['wasm'] })
  return { model, config }
}

async function synthesize(text, { model, config }) {
  // eSpeak drops punctuation. Keep clause boundaries and leave decimals intact.
  const pieces = text.replace(/[<>\x00-\x1f]/g, ' ').trim().split(/([;:,.!?]+)(?=\s|$)/u)
  let ipa = ''
  for (const [i, piece] of pieces.entries()) {
    if (i % 2) ipa += piece[0] + ' '
    else if (piece.trim()) ipa += (await phonemize(piece.trim(), config.espeak.voice)).join(', ')
  }
  ipa = ipa.trim()
  if (!ipa || ipa.length > 600) throw new Error('Unsupported input')
  if (!/[.!?]$/.test(ipa)) ipa += '.'

  // Piper expects a start token, each phoneme followed by padding, then an end token.
  const map = config.phoneme_id_map
  const ids = [...map['^']]
  for (const char of ipa) {
    if (map[char]) ids.push(...map[char], ...map['_'])
  }
  ids.push(...map['$'])
  const { noise_scale, length_scale, noise_w } = config.inference
  const { output } = await model.run({
    input: new ort.Tensor('int64', BigInt64Array.from(ids, BigInt), [1, ids.length]),
    input_lengths: new ort.Tensor('int64', BigInt64Array.of(BigInt(ids.length)), [1]),
    scales: new ort.Tensor('float32', Float32Array.of(noise_scale, length_scale, noise_w), [3])
  })
  const samples = output.data
  const peak = samples.reduce((p, s) => Math.max(p, Math.abs(s)), 0)
  if (!(peak > 0.001) || samples.length > config.audio.sample_rate * 40) throw new Error('Invalid audio')
  const gain = Math.min(2, 0.94 / peak) * 32767
  return Int16Array.from(samples, s => s * gain)
}

// Run only one inference at a time. Superseded messages never queue up.
let model, latest, busy = false
self.onmessage = async ({data}) => {
  latest = data
  if (busy) return
  busy = true
  try {
    model ??= await initialize()
    while (latest) {
      const { id, text } = latest
      latest = null
      try {
        const pcm = await synthesize(text, model)
        if (!latest) self.postMessage({ id, pcm }, [pcm.buffer])
      } catch { self.postMessage({ id, failed: true }) }
    }
  } catch {
    self.postMessage({ unavailable: true })
  } finally { busy = false }
}

// The screen synthesizes only its own most recent text, and only if the
// receiving phone asks for it. Audio uses the existing ordered data channel.
const chunkBytes = 16 * 1024
const sampleRate = 16000
const maxBytes = 40 * sampleRate * 2

export function voiceChannel(channel, phone) {
  channel.binaryType = 'arraybuffer'
  let worker, last, unavailable = false
  let pending, sequence = 0

  function offer(id, text) {
    last = { id, text }
    return !unavailable && window.Worker && window.WebAssembly ? 'amy' : undefined
  }

  function sendClip(token, pcm) {
    if (channel.readyState !== 'open' || token !== last?.token) return
    const bytes = pcm?.byteLength || 0
    try {
      channel.send(JSON.stringify({ clip: token, bytes }))
      for (let i = 0; i < bytes; i += chunkBytes) {
        channel.send(pcm.buffer.slice(i, i + chunkBytes))
      }
    } catch { /* The phone can fall back if the transfer is interrupted. */ }
  }

  function fail() {
    unavailable = true
    worker?.terminate()
    worker = null
    if (last?.token) sendClip(last.token)
  }

  function generate({ requestVoice, token }) {
    if (!last || last.id !== requestVoice || !Number.isSafeInteger(token) || token <= 0) return
    if (last.token && token <= last.token) return
    last.token = token
    if (unavailable) return sendClip(token)
    if (last.complete) return sendClip(token, last.pcm)
    try {
      if (!worker) {
        worker = new Worker('/amy.js', { type: 'module' })
        worker.onerror = fail
        worker.onmessage = ({ data }) => {
          if (data.unavailable) return fail()
          if (last?.id !== data.id) return
          last.complete = true
          last.text = null
          last.pcm = data.pcm
          sendClip(last.token, data.pcm)
        }
      }
      if (!last.generating) {
        last.generating = true
        worker.postMessage({ id: last.id, text: last.text })
      }
    } catch { fail() }
  }

  function finish(clip = null) {
    if (!pending) return
    clearTimeout(pending.timeout)
    pending.resolve(clip)
    pending = null
  }

  function request(id) {
    finish()
    if (!id || channel.readyState !== 'open') return null
    return new Promise(resolve => {
      const token = ++sequence
      pending = { token, resolve, timeout: setTimeout(finish, 35000) }
      try { channel.send(JSON.stringify({ requestVoice: id, token })) }
      catch { finish() }
    })
  }

  function receive(packet) {
    if (!phone) return generate(packet)
    if (!pending) return
    if (packet instanceof ArrayBuffer) {
      const { pcm, offset } = pending
      if (!pcm) return
      if (packet.byteLength > chunkBytes || offset + packet.byteLength > pcm.length) return finish()
      pcm.set(new Uint8Array(packet), offset)
      pending.offset += packet.byteLength
      if (pending.offset === pcm.length) finish(wave(pcm))
    } else if (packet.clip === pending.token) {
      const size = packet.bytes
      if (!Number.isInteger(size) || size <= 0 || size > maxBytes || size % 2) return finish()
      pending.pcm = new Uint8Array(size)
      pending.offset = 0
    }
  }

  function close() {
    finish()
    last = null
    worker?.terminate()
  }
  return { offer, request, receive, close, cancel: () => finish() }
}

// Construct the container locally from bounded 16 kHz mono PCM.
export function wave(pcm) {
  const wav = new Uint8Array(44 + pcm.byteLength)
  const view = new DataView(wav.buffer)
  const tag = (offset, text) => wav.set(new TextEncoder().encode(text), offset)
  tag(0, 'RIFF')
  view.setUint32(4, wav.length - 8, true)
  tag(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  tag(36, 'data')
  view.setUint32(40, pcm.byteLength, true)
  wav.set(pcm, 44)
  return wav
}

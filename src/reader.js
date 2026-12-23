// Play speech separately from the outgoing microphone.
export function mediaReader(player, replayButton, notice, failed, played) {
  let worker, url, timeout, watchdog, hint
  let prepared, context, source, clip
  let id = 0

  // The first message can outlast the camera tap's audio permission.
  // Reserve a playback context on that tap, without playing anything.
  function prepare() {
    if (prepared || context || !window.AudioContext || !navigator.userActivation?.isActive) return
    try {
      prepared = new AudioContext()
      prepared.resume().catch(() => {})
    } catch { /* The media element may still work. */ }
  }

  // During camera capture WebKit can allow Web Audio even when an audio
  // element needs a tap. Only try this for a generated message.
  async function playDuringCapture() {
    const current = id
    try {
      const audio = context ??= prepared ?? new AudioContext()
      prepared = null
      // A denied resume can stay pending. Offer the tap prompt promptly.
      clearTimeout(watchdog)
      watchdog = setTimeout(failed, 2500)
      const decode = clip.arrayBuffer().then(bytes => audio.decodeAudioData(bytes))
      const [buffer] = await Promise.all([decode, audio.state === 'running' || audio.resume()])
      if (current !== id) return
      source = audio.createBufferSource()
      source.buffer = buffer
      source.connect(audio.destination)
      source.onended = () => { if (current === id) played() }
      source.start()
      clearTimeout(watchdog)
    } catch {
      if (current === id) failed()
    }
  }

  function play() {
    if (context) return playDuringCapture()
    const src = player.src
    // Some mobile interruptions leave play() pending without an error.
    clearTimeout(watchdog)
    watchdog = setTimeout(() => {
      if (!player.ended && player.currentTime === 0) failed()
    }, 10000)
    player.play().catch(error => {
      if (player.src !== src || error.name === 'AbortError') return
      if (clip && error.name === 'NotAllowedError' && window.AudioContext) playDuringCapture()
      else failed()
    })
  }

  function clearTimers() {
    clearTimeout(timeout)
    timeout = null
    clearTimeout(hint)
    notice.hidden = true
  }

  function clear() {
    ++id
    clearTimers()
    clearTimeout(watchdog)
    source?.stop()
    source = clip = null
    if (!player.hasAttribute('src')) return
    player.pause()
    player.removeAttribute('src')
    player.load()
    if (url) URL.revokeObjectURL(url)
    url = null
  }

  function warm() {
    if (worker) return
    try {
      const current = worker = new Worker('/voice-worker.js')
      worker.onerror = () => {
        if (worker !== current) return
        worker.terminate()
        worker = null
        // An idle preload failure should be retried on the first message.
        if (timeout) failed()
      }
      worker.onmessage = ({ data }) => {
        if (data.id !== id || worker !== current) return
        clearTimers()
        if (!data.wav || data.wav.length <= 44) return failed()
        clip = new Blob([data.wav], { type: 'audio/wav' })
        url = URL.createObjectURL(clip)
        player.src = url
        replayButton.disabled = false
        play()
      }
    } catch { /* Report failure only when speech is requested. */ }
  }

  function speak(message) {
    clear()
    replayButton.disabled = true
    warm()
    if (!worker) return failed()
    hint = setTimeout(() => {
      notice.textContent = 'Preparing voice…'
      notice.hidden = false
    }, 1500)
    timeout = setTimeout(failed, 10000)
    try { worker.postMessage({ id, message }) }
    catch { failed() }
  }

  function start(message, automatic) {
    try {
      player.onended = () => {
        if (!player.ended) return
        clearTimeout(watchdog)
        if (url && !context) played()
      }
      player.onerror = failed
      if (message) {
        if (!automatic) prepare()
        speak(message)
      } else if (!automatic) {
        player.src = '/read-aloud.wav'
        play()
      }
    } catch { failed() }
  }

  function replay() {
    if (!url) return
    ++id
    source?.stop()
    player.currentTime = 0
    play()
  }

  function stop() {
    player.onended = player.onerror = null
    clear()
    worker?.terminate()
    worker = null
    context?.close().catch(() => {})
    prepared?.close().catch(() => {})
    prepared = null
    context = null
  }

  return { prepare, warm, start, speak, replay, cancel: clear, stop }
}

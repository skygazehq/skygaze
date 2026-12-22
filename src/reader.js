// Play speech separately from the outgoing microphone.
export function mediaReader(player, replayButton, notice, failed, played, requestVoice) {
  let worker, url, timeout, greeting, pending, watchdog, hint
  let prepared, context, source, clip
  let id = 0

  // A first model download can outlast the camera tap's audio permission.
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

  function playMessage() {
    if (greeting || !pending) return
    clip = new Blob([pending], { type: 'audio/wav' })
    url = URL.createObjectURL(clip)
    pending = null
    player.src = url
    replayButton.disabled = false
    play()
  }

  function clear() {
    ++id
    clearTimeout(timeout)
    clearTimeout(hint)
    notice.hidden = true
    source?.stop()
    source = clip = null
    pending = null
    if (greeting || !player.hasAttribute('src')) return
    clearTimeout(watchdog)
    player.pause()
    player.removeAttribute('src')
    player.load()
    if (url) URL.revokeObjectURL(url)
    url = null
  }

  function backup(message) {
    notice.textContent = 'Using the backup voice.'
    notice.hidden = false
    hint = setTimeout(() => { notice.hidden = true }, 3500)
    try {
      if (!worker) {
        const current = worker = new Worker('/voice-worker.js')
        worker.onerror = () => { if (worker === current) failed() }
        worker.onmessage = ({ data }) => {
          if (data.id !== id || worker !== current) return
          clearTimeout(timeout)
          if (!data.wav || data.wav.length <= 44) return failed()
          pending = data.wav
          playMessage()
        }
      }
      timeout = setTimeout(failed, 10000)
      worker.postMessage({ id, message })
    } catch { failed() }
  }

  async function speak(message) {
    clear()
    const current = id
    replayButton.disabled = true
    hint = setTimeout(() => {
      notice.textContent = 'Preparing Amy’s voice…'
      notice.hidden = false
    }, 1500)
    const wav = await requestVoice()
    if (current !== id) return
    clearTimeout(hint)
    notice.hidden = true
    if (!wav) return backup(message)
    pending = wav
    playMessage()
  }

  function start(message, automatic) {
    try {
      greeting = !automatic
      player.onended = () => {
        if (!player.ended) return
        clearTimeout(watchdog)
        if (!greeting && url && !context) played()
        greeting = false
        playMessage()
      }
      player.onerror = failed
      if (greeting) {
        player.src = '/amy-on.wav'
        play()
      }
      if (message) speak(message)
    } catch { failed() }
  }

  function replay() {
    if (!url) return
    ++id
    source?.stop()
    player.currentTime = 0
    play()
  }

  function cancel() {
    greeting = false
    clear()
  }

  function stop() {
    player.onended = player.onerror = null
    cancel()
    worker?.terminate()
    worker = null
    context?.close().catch(() => {})
    prepared?.close().catch(() => {})
    prepared = null
    context = null
  }

  return { prepare, start, speak, replay, cancel, stop }
}

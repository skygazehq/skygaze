export function audioControls(reveal) {
  const mic = document.getElementById('mic')
  const notice = document.getElementById('micNotice')
  const speaker = document.getElementById('speaker')
  const sound = document.getElementById('sound')
  let session, track, noticeTimer
  let silenced = false, blocked = false
  let reading = false

  // iOS can treat speech as a silenced alert. Use media playback unless
  // the user also wants to share their microphone.
  function setReading(active) {
    if (!reading && !active) return
    reading = active
    if (!navigator.audioSession) return
    try {
      navigator.audioSession.type = !reading ? 'auto' : track || mic.disabled ? 'play-and-record' : 'playback'
    } catch { /* Audio session selection is optional. */ }
  }

  function showMic(on) {
    mic.classList.toggle('on', on)
    mic.querySelector('span').textContent = on ? 'Mute' : 'Unmute'
    mic.title = on ? 'Mute microphone' : 'Unmute microphone'
  }

  function message(text) {
    clearTimeout(noticeTimer)
    notice.textContent = text
    notice.hidden = !text
    if (text) noticeTimer = setTimeout(() => message(''), 6000)
  }

  function releaseMic() {
    if (track) {
      track.onended = null
      track.stop()
      track = null
    }
    showMic(false)
    if (!mic.disabled) setReading(reading)
  }

  function enable(sender, notify) {
    if (session?.sender === sender) return
    session = { sender, notify }
    mic.hidden = false
  }

  mic.onclick = async () => {
    const call = session
    if (!call || mic.disabled) return
    mic.disabled = true
    message('')
    try {
      if (track) {
        releaseMic()
        call.notify(false)
        await call.sender.replaceTrack(null)
        return
      }
      setReading(reading)
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      // A permission prompt can outlive the call that opened it.
      if (call !== session) {
        stream.getTracks().forEach(t => t.stop())
        return
      }
      track = stream.getAudioTracks()[0]
      if (!track || track.readyState !== 'live') throw new Error('No microphone')
      track.onended = () => {
        releaseMic()
        call.notify(false)
        message('Microphone disconnected. Tap Unmute to try again.')
      }
      await call.sender.replaceTrack(track)
      if (call !== session || !track) return
      if (!call.notify(true)) throw new Error('Connection lost')
      showMic(true)
    } catch (error) {
      if (call !== session) return
      releaseMic()
      message(error.name === 'NotAllowedError'
        ? 'Allow microphone access in your browser settings, then tap Unmute.'
        : 'Microphone unavailable. Tap Unmute to try again.')
    } finally {
      if (call === session) {
        mic.disabled = false
        setReading(reading)
      }
    }
  }

  // Keep audio separate so a blocked play() never pauses the video.
  function showSpeaker() {
    sound.hidden = !speaker.srcObject
    sound.classList.toggle('quiet', silenced || blocked)
    sound.querySelector('span').hidden = !blocked
    sound.title = blocked ? 'Play sound' : silenced ? 'Unmute sound' : 'Mute sound'
    sound.setAttribute('aria-label', sound.title)
    reveal()
  }

  async function play() {
    const stream = speaker.srcObject
    try {
      await speaker.play()
    } catch {
      if (stream !== speaker.srcObject || silenced) return
      blocked = true
      showSpeaker()
    }
  }

  function receive(remote) {
    speaker.pause()
    speaker.srcObject = remote ? new MediaStream([remote]) : null
    blocked = false
    showSpeaker()
    if (remote && !silenced) play()
  }

  sound.onclick = () => {
    silenced = !blocked && !silenced
    blocked = false
    if (silenced) speaker.pause()
    else play()
    sound.blur()
    showSpeaker()
  }

  function reset() {
    session = null
    releaseMic()
    mic.disabled = false
    mic.hidden = true
    message('')
    silenced = false
    if (speaker.srcObject) receive(null)
  }

  return { enable, receive, reset, setReading, needsTap: () => blocked }
}

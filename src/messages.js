import { mediaReader } from './reader.js'
import { voiceChannel } from './voice.js'

export function messageControls(setReading) {
  const $ = id => document.getElementById(id)
  const form = $('messageForm')
  const input = $('messageInput')
  const send = $('sendMessage')
  const receipt = $('messageReceipt')
  const panel = $('phoneMessage')
  const text = $('messageText')
  const toggle = $('readAloud')
  const replay = $('replayMessage')
  const notice = $('speechNotice')
  const synth = window.speechSynthesis
  let voice, voiceId
  const reader = window.Worker ? mediaReader($('reader'), replay, notice, speechFailed, played,
    () => voice?.request(voiceId)) : null
  const supported = !!reader || (!!synth && typeof SpeechSynthesisUtterance === 'function')
  let channel, nextId = 0, pending, timer, reading, displayed
  let screen = null, connected = false

  function confirm(packet) {
    if (channel?.readyState !== 'open') return
    try { channel.send(JSON.stringify(packet)) } catch { /* The call closed. */ }
  }

  function played() {
    if (displayed == null) return
    confirm({ played: displayed })
    displayed = null
  }

  function silence() {
    voice?.cancel()
    if (reader) return reader.cancel()
    if (!reading) return
    reading = null
    synth.cancel()
  }

  function disable() {
    voice?.cancel()
    toggle.setAttribute('aria-pressed', 'false')
    replay.hidden = true
    if (reader) {
      reader.stop()
      setReading(false)
    } else silence()
  }

  function speechFailed() {
    disable()
    notice.textContent = 'Tap Read aloud to hear this message.'
    notice.hidden = false
  }

  function speak(message) {
    if (toggle.getAttribute('aria-pressed') !== 'true') return
    if (reader) return reader.speak(message)
    silence()
    try {
      const line = reading = new SpeechSynthesisUtterance(message)
      line.onend = () => {
        if (reading !== line) return
        reading = null
        played()
      }
      line.onerror = () => { if (reading === line) speechFailed() }
      synth.speak(line)
    } catch { speechFailed() }
  }

  function enable(automatic = false) {
    notice.hidden = true
    toggle.setAttribute('aria-pressed', 'true')
    replay.hidden = false
    if (reader) {
      setReading(true)
      reader.start(text.textContent, automatic)
    } else speak(text.textContent || 'Read aloud is on.')
  }
  toggle.onclick = () => toggle.getAttribute('aria-pressed') === 'true' ? disable() : enable()
  replay.onclick = () => reader ? reader.replay() : speak(text.textContent)

  function dismiss() {
    displayed = voiceId = null
    silence()
    panel.hidden = true
    text.textContent = ''
    notice.hidden = true
  }
  $('dismissMessage').onclick = dismiss

  function clearReceipt() {
    clearTimeout(timer)
    pending = null
    receipt.textContent = ''
  }
  // The composer belongs to a paired screen. Only Send depends on the call.
  function updateComposer() {
    const available = connected && channel?.readyState === 'open'
    send.disabled = !available || !input.value.trim()
    send.title = available ? 'Send (Enter)' : 'Send when streaming resumes'
    input.placeholder = available ? 'Message your phone…' : 'Write a draft…'
  }

  function setConnected(value) {
    connected = value
    updateComposer()
  }

  function setScreen(id) {
    if (screen === id) return
    input.value = ''
    try {
      if (screen) sessionStorage.removeItem('ok.new.draft.' + screen)
      if (id) input.value = (sessionStorage.getItem('ok.new.draft.' + id) || '').slice(0, input.maxLength)
    } catch { /* Drafts still survive a disconnected call in memory. */ }
    screen = id
    form.hidden = !id
    clearReceipt()
    updateComposer()
  }

  function saveDraft() {
    if (!screen) return
    const key = 'ok.new.draft.' + screen
    try {
      if (input.value) sessionStorage.setItem(key, input.value)
      else sessionStorage.removeItem(key)
    } catch { /* Session storage may be unavailable. */ }
    updateComposer()
  }
  input.oninput = saveDraft
  input.onkeydown = event => {
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing || event.keyCode === 229) return
    event.preventDefault()
    if (!event.repeat && !send.disabled) form.requestSubmit()
  }
  form.onsubmit = event => {
    event.preventDefault()
    const message = input.value.trim()
    if (!screen || !connected || !message || message.length > input.maxLength) return
    clearReceipt()
    if (channel?.readyState !== 'open') {
      receipt.textContent = 'Disconnected'
      return
    }
    const id = ++nextId
    try {
      channel.send(JSON.stringify({ id, message, voice: voice.offer(id, message) }))
    } catch {
      receipt.textContent = 'Send failed'
      return
    }
    pending = id
    input.value = ''
    saveDraft()
    input.focus()
    receipt.textContent = 'Sent'
    timer = setTimeout(() => { receipt.textContent = 'Unconfirmed' }, 6000)
  }

  function reset() {
    voice?.close()
    voice = null
    channel = null
    clearReceipt()
    setConnected(false)
    toggle.hidden = true
    disable()
    dismiss()
  }

  function attach(connection, phone) {
    channel = connection
    voice = voiceChannel(connection, phone)
    const ready = () => {
      if (channel !== connection) return
      if (!phone) updateComposer()
    }
    connection.onopen = ready
    if (connection.readyState === 'open') ready()
    connection.onclose = () => { if (channel === connection) reset() }
    connection.onmessage = ({ data }) => {
      if (channel !== connection) return
      if (phone && data instanceof ArrayBuffer) return voice.receive(data)
      if (typeof data !== 'string' || data.length > 2048) return
      let packet
      try { packet = JSON.parse(data) } catch { return }
      if (!phone) {
        if (packet?.requestVoice) return voice.receive(packet)
        if (pending && packet?.ack === pending) {
          clearTimeout(timer)
          receipt.textContent = 'Delivered'
        } else if (pending && packet?.played === pending) {
          clearReceipt()
          receipt.textContent = 'Read aloud'
        }
        return
      }
      if (packet?.clip) return voice.receive(packet)
      if (!Number.isSafeInteger(packet?.id) || typeof packet.message !== 'string') return
      const message = packet.message.trim()
      if (!message || message.length > input.maxLength) return
      displayed = packet.id
      voiceId = packet.voice === 'amy' ? packet.id : null
      text.textContent = message
      text.classList.toggle('long', message.length > 90)
      panel.hidden = false
      text.scrollTop = 0
      confirm({ ack: packet.id })
      // Reveal once per stream. Later messages respect a manual mute.
      if (supported && toggle.hidden) {
        toggle.hidden = false
        enable(true)
      } else speak(message)
    }
  }

  return { attach, reset, setScreen, setConnected, prepare: () => reader?.prepare() }
}

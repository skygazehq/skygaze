import { randomKey } from './identity.js'

// Only the phone offers video. Fresh call IDs keep late ICE messages from a previous
// camera, network or tab out of the current negotiation.
export function videoLink({ send, display, connected, failed, audio, messages, frames }) {
  let active, nextRelay

  function close() {
    nextRelay = null
    if (!active) return
    clearTimeout(active.timer)
    clearTimeout(active.fallback)
    frames.show(false)
    messages.reset()
    audio.reset()
    active.pc.close()
    active = null
  }

  function create(id, servers = []) {
    close()
    const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }, ...servers] })
    const call = active = { id, pc, pending: [] }
    const timeout = ms => {
      clearTimeout(call.timer)
      call.timer = setTimeout(() => {
        if (call === active) failed()
      }, ms)
    }
    timeout(servers.length ? 16000 : 18000)
    pc.onicecandidate = ({ candidate }) => {
      if (!candidate || active !== call) return
      if (call.pending) call.pending.push(candidate)
      else send('ice', candidate, id)
    }
    pc.ontrack = ({ track }) => {
      if (active !== call) return
      if (track.kind === 'audio') call.remoteMic = track
      else display(new MediaStream([track]))
    }
    pc.ondatachannel = ({ channel }) => {
      if (call !== active || call.mic || channel.label !== 'messages') return channel.close()
      messages.attach(channel, false)
    }
    pc.onconnectionstatechange = () => {
      if (active !== call) return
      if (!call.mic) messages.setConnected(pc.connectionState === 'connected')
      if (pc.connectionState === 'connected') {
        clearTimeout(call.timer)
        clearTimeout(call.fallback)
        call.fallback = null
        call.connected = true
        if (call.mic) audio.enable(call.mic, on => send('mic', on, id))
        connected()
      } else if (pc.connectionState === 'disconnected') timeout(5000)
      else if (pc.connectionState === 'failed' && !call.fallback) failed()
    }
    return call
  }

  async function describe(call, description) {
    if (active !== call) return
    await call.pc.setLocalDescription(description)
    if (active !== call) return
    send(description.type, call.pc.localDescription, call.id)
    for (const candidate of call.pending) send('ice', candidate, call.id)
    call.pending = null
  }

  async function start(stream, id = randomKey(), servers = []) {
    const call = create(id, servers)
    try {
      call.pc.addTrack(stream.getVideoTracks()[0], stream)
      // Reserve an empty sender so Unmute never has to renegotiate the video.
      call.mic = call.pc.addTransceiver('audio', { direction: 'sendonly', streams: [stream] }).sender
      // The phone makes the offer. Only the screen can send text on this channel.
      if (call.pc.createDataChannel) messages.attach(call.pc.createDataChannel('messages'), true)
      await describe(call, await call.pc.createOffer())
      if (active === call && !servers.length && !call.connected) {
        // Don't issue any relay credentials on a healthy direct connection.
        call.fallback = setTimeout(() => {
          if (active === call && !call.connected) send('relay', null, call.id)
        }, 5000)
      }
    } catch { if (active === call) failed() }
  }

  function relay({ call, next, servers }, stream) {
    // The screen may already have closed a failed direct connection.
    if (active && (active.id !== call || active.connected)) return
    if (stream?.active && active?.mic) return start(stream, next, servers)
    if (!active?.mic) nextRelay = { next, servers }
  }

  async function signal({ type, value, call: id }) {
    const call = type === 'offer' ? create(id, nextRelay?.next === id ? nextRelay.servers : []) : active
    if (!call || call.id !== id) return
    if (type === 'mic') {
      if (call.remoteMic) audio.receive(value === true ? call.remoteMic : null)
      return
    }
    try {
      if (type === 'ice') return await call.pc.addIceCandidate(value)
      await call.pc.setRemoteDescription(value)
      if (type === 'offer') await describe(call, await call.pc.createAnswer())
    } catch { if (call === active) failed() }
  }
  // Count a stream only when the receiving browser renders video.
  async function frame() {
    const call = active
    if (!call || call.mic || call.reported) return
    call.reported = true
    let path = 'unknown'
    try {
      const stats = await call.pc.getStats()
      const all = [...stats.values()]
      const pair = stats.get(all.find(s => s.type === 'transport')?.selectedCandidatePairId) ||
        all.find(s => s.type === 'candidate-pair' && s.nominated && s.state === 'succeeded')
      if (pair) {
        const types = [pair.localCandidateId, pair.remoteCandidateId].map(id => stats.get(id)?.candidateType)
        path = types.includes('relay') ? 'relay' : 'direct'
      }
    } catch { /* Playback still counts when browser statistics aren't available. */ }
    if (call === active) send('playing', path, call.id)
  }
  return { close, start, signal, relay, frame }
}

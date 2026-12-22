import { DurableObject } from 'cloudflare:workers'
import { fingerprint, validKey, randomKey } from './identity.js'
import { signalHost, webOrigins } from './hosts.js'
import { count, relayServers } from './launch.js'

const lifetime = 5 * 60 * 1000
const installLifetime = 7 * 24 * 60 * 60 * 1000
const other = role => role === 'screen' ? 'phone' : 'screen'
const send = (socket, type, data = {}) => {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type, ...data }))
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const id = url.pathname.split('/')[2]
    if (!validKey(id) || url.pathname !== '/link/' + id) return new Response('Not found', { status: 404 })
    const origin = request.headers.get('Origin')
    const sameOrigin = origin === url.origin
    const allowed = sameOrigin || (url.host === signalHost && webOrigins.has(origin))
    if (!allowed || request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return new Response('Forbidden', { status: 403 })
    }
    const ip = request.headers.get('CF-Connecting-IP') || 'local'
    if (!(await env.CONNECT_LIMIT.limit({ key:ip })).success) {
      return new Response('Try again later', { status:429, headers:{ 'Retry-After':'60' } })
    }
    return env.PAIRS.getByName(sameOrigin ? id : origin + '/' + id).fetch(request)
  }
}

export class Pair extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
  }

  fetch(request) {
    for (const pending of this.ctx.getWebSockets()) {
      const state = pending.deserializeAttachment()
      if (state?.id && Date.now() - state.opened > 15000) pending.close(4002, 'Timeout')
    }
    if (this.ctx.getWebSockets().length >= 10) return new Response('Room busy', {status:429})
    const site = request.headers.get('Origin') === 'https://skygaze.co' ? 'production' : 'preview'
    const [client, socket] = Object.values(new WebSocketPair())
    this.ctx.acceptWebSocket(socket)
    socket.serializeAttachment({ id: new URL(request.url).pathname.split('/')[2], opened:Date.now(), site })
    return new Response(null, { status: 101, webSocket: client })
  }

  find(role) {
    return this.ctx.getWebSockets().find(s => s.readyState === WebSocket.OPEN && s.deserializeAttachment()?.role === role)
  }

  invite(screen) {
    const code = randomKey()
    screen.serializeAttachment({ ...screen.deserializeAttachment(), code, until: Date.now() + lifetime })
    send(screen, 'invite', { code, lifetime })
  }

  // The QR grants one camera slot. It never contains a credential for watching video.
  async authenticate(ws, id, { role, key, code, paired, install }, site) {
    if (!validKey(key) || !['phone', 'screen'].includes(role)) return ws.close(4003, 'Invalid key')
    const hash = await fingerprint(key)
    const installHash = role === 'phone' && validKey(install) ? await fingerprint(install) : null
    if (ws.readyState !== WebSocket.OPEN) return
    const kv = this.ctx.storage.kv
    const phoneHash = kv.get('phone')
    const installed = role === 'phone' && !!phoneHash && hash !== phoneHash
    const peer = this.find(other(role))
    if (role === 'screen') {
      if (hash !== id || (paired && !phoneHash)) return ws.close(4003, 'Pair removed')
    } else if (!phoneHash) {
      const invite = peer?.deserializeAttachment()
      if (!validKey(code) || invite?.code !== code || invite.until <= Date.now()) return ws.close(4003, 'Invalid invite')
      kv.put('phone', hash)
      peer.serializeAttachment({ role:'screen', site:invite.site })
    } else if (installed && kv.get('appPhone') !== hash) {
      const ticket = kv.get('install')
      if (!installHash || ticket?.hash !== installHash || ticket.until <= Date.now()) {
        return ws.close(4003, 'Already paired')
      }
      // Consume the ticket and authorize one app key without replacing the browser key.
      kv.delete('install')
      kv.put('appPhone', hash)
    }
    const previous = this.find(role)
    if (previous) {
      previous.serializeAttachment(null)
      previous.close(4001, 'Opened in another tab')
    }
    ws.serializeAttachment({ role, installed, site })
    if (role === 'screen' && !phoneHash) return this.invite(ws)
    const stopped = !!kv.get('stopped')
    send(ws, 'paired', { online: !!peer, stopped })
    send(peer, 'paired', { online: true, stopped })
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > 32768) return ws.close(4002, 'Bad message')
    let msg
    try { msg = JSON.parse(raw) } catch { return ws.close(4002, 'Bad message') }
    const state = ws.deserializeAttachment()
    if (!state || !msg?.type) return ws.close(4002, 'Bad state')
    if (state?.id && msg.type === 'hello') {
      ws.serializeAttachment(null)
      return this.authenticate(ws, state.id, msg, state.site)
    }
    if (!state?.role) return ws.close(4002, 'Not paired')
    const now = Date.now()
    if (!state.start || now - state.start >= 60000) {
      state.start = now
      state.signals = state.offers = 0
    }
    if (++state.signals > 300) return ws.close(4008, 'Too many messages')
    ws.serializeAttachment(state)
    if (state.code) {
      if (msg.type === 'renew' && state.until - now < 30000) this.invite(ws)
      return
    }
    if (msg.type === 'prepareInstall' && state.role === 'phone' && !state.installed) {
      const previous = validKey(msg.value) ? await fingerprint(msg.value) : null
      const code = randomKey()
      const hash = await fingerprint(code)
      if (ws.deserializeAttachment()?.role !== 'phone' || ws.readyState !== WebSocket.OPEN) return
      // Reconnecting Safari must not invalidate a copy awaiting its first app launch.
      const ticket = this.ctx.storage.kv.get('install')
      const reuse = ticket?.hash === previous && ticket.until > Date.now()
      this.ctx.storage.kv.put('install', { hash: reuse ? previous : hash, until: Date.now() + installLifetime })
      send(ws, 'install', { code: reuse ? msg.value : code, lifetime: installLifetime })
      return
    }
    const peer = this.find(other(state.role))
    if (msg.type === 'forget') {
      this.ctx.storage.kv.delete('phone')
      this.ctx.storage.kv.delete('appPhone')
      this.ctx.storage.kv.delete('install')
      this.ctx.storage.kv.delete('stopped')
      for (const socket of [ws, peer]) {
        if (!socket) continue
        socket.serializeAttachment(null)
        send(socket, 'forgotten')
        socket.close(4003, 'Pair removed')
      }
      return
    }
    if (state.role === 'phone') {
      if (msg.type === 'paused') {
        if (msg.value === true) this.ctx.storage.kv.put('stopped', true)
        delete state.call
        ws.serializeAttachment(state)
      }
      if (msg.type === 'resume') {
        this.ctx.storage.kv.delete('stopped')
        return
      }
      if (msg.type === 'offer') {
        if (!peer || !validKey(msg.call) || msg.call === state.call) return
        if (++state.offers > 20) return ws.close(4008, 'Too many attempts')
        const retry = msg.call === state.next
        state.call = msg.call
        state.offered = now
        state.reported = false
        state.requested = retry
        delete state.next
        ws.serializeAttachment(state)
        if (!retry) this.ctx.waitUntil(count(this.env, state.site || 'preview', 'attempt'))
      }
      if (msg.type === 'relay') {
        if (!peer || !state.call || state.call !== msg.call || state.reported || state.requested ||
            now - state.offered < 2500 || now - (state.lastRelay || 0) < 30000) return
        state.requested = true
        state.lastRelay = now
        ws.serializeAttachment(state)
        const servers = await relayServers(this.env, state.site || 'preview')
        const current = ws.deserializeAttachment()
        if (!servers.length || current?.call !== msg.call || current.reported ||
            ws !== this.find('phone') || peer !== this.find('screen')) return
        current.next = randomKey()
        ws.serializeAttachment(current)
        const config = { servers, call:current.call, next:current.next }
        send(peer, 'turn', config)
        send(ws, 'turn', config)
        return
      }
    } else if (msg.type === 'playing') {
      const sender = peer?.deserializeAttachment()
      if (sender?.call && sender.call === msg.call && !sender.reported) {
        sender.reported = true
        peer.serializeAttachment(sender)
        this.ctx.waitUntil(count(this.env, sender.site || 'preview', msg.value === 'relay' ? 'relay' : 'direct'))
      }
      return
    }
    const allowed = state.role === 'phone' ? ['offer', 'paused', 'denied', 'mic'] : ['answer', 'retry']
    if (msg.type === 'ice' || allowed.includes(msg.type)) send(peer, msg.type, { value: msg.value, call: msg.call })
  }

  webSocketClose(ws) {
    const role = ws.deserializeAttachment()?.role
    if (role) send(this.find(other(role)), 'offline')
    ws.close()
  }
  webSocketError(ws) { this.webSocketClose(ws) }
}

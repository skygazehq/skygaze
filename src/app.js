import QRCode from 'qrcode'
import { randomKey, fingerprint, validKey } from './identity.js'
import { readInstall, saveInstall, clearInstall } from './install.js'
import { videoLink } from './video.js'
import { audioControls } from './audio.js'
import { messageControls } from './messages.js'
import { frameControls } from './frames.js'
import { signalHost, webOrigins } from './hosts.js'
import { readInvitation, watchQR } from './scanner.js'

const $ = id => document.getElementById(id)
const favicon = document.querySelector('link[rel="icon"]')
const lightIcon = favicon.href
const darkMode = matchMedia('(prefers-color-scheme: dark)')
function updateFavicon() {
  favicon.href = darkMode.matches && favicon.dataset.dark ? favicon.dataset.dark : lightIcon
}
updateFavicon()
darkMode.addEventListener('change', updateFavicon)

const video = $('video')
const storageKey = 'pocketview.v1'
const address = location.host
const signalAddress = webOrigins.has(location.origin) ? signalHost : address
const openOn = 'Open ' + address
const introTitle = 'Let your computer & Skydive see through your phone’s camera.'
const introDetail = 'Stream live video to your browser for free. No app or account required.'
const mobile = /Android.+Mobile|iPhone|iPod|Windows Phone/i.test(navigator.userAgent)
const apple = /iPhone|iPod/i.test(navigator.userAgent)
const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches
const canShowShortcut = mobile && !standalone
let device, socket, camera, wake, reconnect, renew, heartbeat, idle
let wakePending = false
let conflictingPair = false
let online = false, paused = false, ended = false, attempts = 0, failures = 0, capture = 0
let facing = 'environment', lastPing = 0
let scanner = null
const phone = () => device?.role === 'phone'
const audio = audioControls(reveal)
const messages = messageControls(audio.setReading)
const frames = frameControls(video)
const link = videoLink({ send, display, connected, failed, audio, messages, frames })

function status(text, kind = 'waiting') {
  $('status').hidden = !text
  $('label').textContent = text
  $('status').dataset.kind = kind
}

function showShortcut() {
  if (!canShowShortcut) return
  $('status').before($('addHome'))
  $('addHome').hidden = false
}

function phoneLayout() {
  const handset = mobile && device?.role !== 'screen'
  const indicator = $('status')
  const manage = $('manage')
  document.body.classList.toggle('handset', handset)
  // A paired phone keeps this role until unpairing reloads the page.
  // Use the status itself as the pairing button, including during a stream.
  if (handset && device?.paired && !indicator.contains(manage)) {
    manage.replaceChildren(indicator.querySelector('i'), $('label'))
    indicator.prepend(manage)
  }
}

function view(title, detail, button, callback, visual) {
  clearTimeout(idle)
  if (!$('wakeOption').hidden) {
    hideWakeOption()
    releaseWake()
  }
  document.body.classList.remove('live', 'idle', 'scanHome')
  const showCode = visual === 'frame' && device?.role === 'screen'
  document.body.classList.toggle('landing', showCode)
  document.body.classList.toggle('viewerNotice', visual === 'statusLogo')
  $('help').title = showCode ? $('help').querySelector('span').textContent : 'Help'
  $('help').setAttribute('aria-label', $('help').title)
  $('desktopSteps').hidden = !showCode
  phoneLayout()
  $('title').textContent = title
  $('detail').textContent = detail
  $('title').hidden = !title
  $('detail').hidden = !detail
  $('action').hidden = !button
  $('action').textContent = button || ''
  $('action').onclick = callback || null
  $('addHome').hidden = true
  $('alternate').hidden = true
  $('visual').hidden = !visual
  for (const id of ['frame', 'statusLogo', 'loading']) $(id).toggleAttribute('hidden', visual !== id)
  $('controls').hidden = $('full').hidden = true
  $('manage').hidden = !device?.paired
}

function reveal() {
  document.body.classList.remove('idle')
  clearTimeout(idle)
  if (!phone() && document.body.classList.contains('live') && !audio.needsTap()) {
    idle = setTimeout(() => document.body.classList.add('idle'), 3000)
  }
}

function wakeWanted() {
  return !document.hidden && (!!video.srcObject || (!$('wakeOption').hidden && device.keepAwake))
}

function releaseWake() {
  const lock = wake
  wake = null
  lock?.release().catch(() => {})
}

function renderWake(note) {
  const supported = !!navigator.wakeLock?.request
  $('keepAwake').disabled = !supported
  $('keepAwake').setAttribute('aria-checked', String(supported && !!device.keepAwake))
  $('wakeNote').classList.toggle('hint', supported && !note)
  $('wakeNote').textContent = !supported ? 'This browser doesn’t support Keep awake.' :
    note || 'Keeps the screen on while this tab is visible.'
}

function showWakeOption(stopped = false) {
  if (mobile || device.role !== 'screen' || !device.paired) return
  $('wakeOption').hidden = false
  $('pairingHelp').hidden = !stopped
  renderWake()
  keepAwake()
}

function hideWakeOption() {
  $('wakeOption').hidden = true
  $('pairingHelp').hidden = true
}

function setWakePreference(enabled, note) {
  device.keepAwake = enabled
  try { save() } catch { note = 'This choice only applies until you reload.' }
  renderWake(note)
  if (enabled) keepAwake()
  else releaseWake()
}

$('keepAwake').onclick = () => setWakePreference(!device.keepAwake)

function wakeUnavailable() {
  if (!$('wakeOption').hidden && device.keepAwake && !document.hidden) {
    setWakePreference(false, 'Couldn’t keep the screen awake. Check power settings and try again.')
  }
}

async function keepAwake() {
  if (!navigator.wakeLock || wake || wakePending || !wakeWanted()) return
  wakePending = true
  try {
    const lock = await navigator.wakeLock.request('screen')
    // Stop, unpair, tab changes and toggle clicks can all happen during the request.
    if (!wakeWanted()) {
      lock.release().catch(() => {})
      return
    }
    if (lock.released) return wakeUnavailable()
    wake = lock
    lock.onrelease = () => {
      if (wake !== lock) return
      wake = null
      wakeUnavailable()
    }
  } catch { wakeUnavailable() }
  finally { wakePending = false }
}

function display(stream) {
  hideWakeOption()
  document.body.classList.add('live')
  frames.show(!phone())
  $('controls').hidden = !phone()
  $('full').hidden = phone() || !document.fullscreenEnabled
  $('manage').hidden = false
  video.srcObject = stream
  if (!phone()) {
    const rendered = () => { if (video.srcObject === stream) link.frame() }
    if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(rendered)
    else video.addEventListener('playing', rendered, { once:true })
  }
  video.play().catch(error => {
    if (video.srcObject === stream && error.name === 'NotAllowedError') {
      view('Video ready', 'Your browser paused playback.', 'Show video', () => display(stream))
    }
  })
  reveal()
  keepAwake()
}

function connected() {
  failures = 0
  status('Live', 'live')
}

function releaseCamera() {
  capture++
  if (scanner) {
    scanner.stop?.()
    scanner.preview.srcObject = null
    scanner.preview.remove()
    scanner = null
    document.body.classList.remove('scanning')
  }
  camera?.getTracks().forEach(t => t.stop())
  camera = null
}

function closeFeed() {
  link.close()
  releaseCamera()
  video.srcObject = null
  hideWakeOption()
  releaseWake()
}

function failed() {
  link.close()
  if (phone() && camera && online && failures++ === 0) {
    status('Reconnecting')
    link.start(camera)
    return
  }
  closeFeed()
  if (phone()) send('paused')
  status('Connection interrupted', 'error')
  view('Can’t connect', 'Try connecting both devices to the same Wi-Fi. Guest networks may block video.', 'Try again', () => {
    failures = 0
    if (phone()) startCamera()
    else {
      send('retry')
      waiting()
    }
  })
}

function pausedView() {
  if (phone() && mobile && !conflictingPair) {
    status('Paired', 'paired')
    view('', '', 'Start camera', resumeCamera)
    showShortcut()
    return
  }
  status(phone() ? 'Camera off' : '')
  if (conflictingPair) {
    view('Already paired', 'Unpair this phone first, then scan the code on your new computer.', 'Manage pairing', () => showInfo('pairing'))
  } else if (phone()) {
    view('Camera stopped', 'Your computer is still paired.', 'Start camera', resumeCamera)
  } else {
    view('Camera stopped', 'Tap Start camera on your phone to resume.', null, null, 'statusLogo')
    showWakeOption(true)
  }
}

function stop() {
  paused = true
  closeFeed()
  device.stopped = true
  // Never resume automatically with a stale saved key if storage is full.
  try { save() } catch { localStorage.removeItem(storageKey) }
  send('paused', true)
  pausedView()
}

function resumeCamera() {
  delete device.stopped
  save()
  send('resume')
  startCamera()
}

function waiting() {
  if (phone() && paused) return pausedView()
  if (online) {
    status('Connecting')
    view('Connecting…', phone() ? 'Starting your camera.' : 'Waiting for video from your phone.', null, null, 'loading')
  } else if (phone()) {
    status('Waiting for computer')
    view('Computer paired', openOn + ' on your computer to start streaming.')
    showShortcut()
  } else {
    status('')
    view('Phone paired', 'Open the website on your phone to start streaming or ', null, null, 'statusLogo')
    const replace = document.createElement('button')
    replace.textContent = 'connect a new phone'
    replace.onclick = () => showInfo('pairing')
    $('detail').append(replace, '.')
    showWakeOption()
  }
}

function requestCamera() {
  messages.prepare()
  return navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } }
  })
}

function shareCamera(stream) {
  camera = stream
  const track = stream.getVideoTracks()[0]
  track.onended = () => { if (camera === stream) stop() }
  facing = track.getSettings().facingMode || facing
  display(stream)
  link.start(stream)
}

async function startCamera() {
  paused = false
  if (!online) return waiting()
  closeFeed()
  const generation = capture
  waiting()
  try {
    const stream = await requestCamera()
    if (generation !== capture) return stream.getTracks().forEach(track => track.stop())
    shareCamera(stream)
  } catch (error) {
    if (generation !== capture) return
    paused = true
    send('denied')
    status('Camera off', 'error')
    const denied = error.name === 'NotAllowedError'
    view(denied ? 'Allow camera access' : 'Camera unavailable',
      denied ? 'Allow camera access in your browser’s site settings, then try again.' :
      'Open this page in Safari or Chrome and close other apps using the camera.', 'Try again', startCamera)
  }
}

function send(type, value, call) {
  if (socket?.readyState !== WebSocket.OPEN) return false
  socket.send(JSON.stringify({ type, value, call }))
  return true
}

function save() {
  localStorage.setItem(storageKey, JSON.stringify(device))
}

function prepareInstall() {
  if (!apple || standalone || !phone() || !device.paired) return
  const current = readInstall()
  send('prepareInstall', current?.id === device.id ? current.code : undefined)
}

function forgetLocal() {
  ended = true
  closeFeed()
  messages.setScreen(null)
  if (phone()) clearInstall(device.id)
  if (JSON.parse(localStorage.getItem(storageKey) || 'null')?.key === device.key) localStorage.removeItem(storageKey)
  history.replaceState(null, '', '/')
  location.reload()
}

async function receive(msg) {
  switch (msg.type) {
    case 'install':
      if (apple && !standalone && phone() && device.paired) {
        saveInstall(device.id, msg.code, msg.lifetime)
        updateShortcutHint()
      }
      break
    case 'invite':
      $('qr').innerHTML = await QRCode.toString(location.origin + '/#' + device.id + '.' + msg.code, {
        type: 'svg', margin: 4, color: { dark: '#15181f' }
      })
      status('')
      view(introTitle, introDetail, null, null, 'frame')
      clearTimeout(renew)
      renew = setTimeout(() => send('renew'), msg.lifetime - 10000)
      break
    case 'paired': {
      clearTimeout(renew)
      // Reuse the scanner's camera only after the computer accepts the pairing.
      const scanned = !device.paired && phone() && msg.online && camera?.active
      device.paired = true
      if (phone() && msg.stopped) {
        device.stopped = true
        paused = true
      }
      if (!phone()) messages.setScreen(device.id)
      delete device.code
      delete device.install
      save()
      if (standalone && phone()) clearInstall(device.id)
      else prepareInstall()
      history.replaceState(null, '', '/')
      online = msg.online
      if (!scanned) closeFeed()
      failures = 0
      waiting()
      if (phone() && (online || device.stopped)) {
        if (paused) send('paused', device.stopped)
        else if (scanned) shareCamera(camera)
        else startCamera()
      }
      break
    }
    case 'offline':
      online = false
      closeFeed()
      waiting()
      break
    case 'forgotten': return forgetLocal()
    case 'denied':
      closeFeed()
      status('Camera off', 'error')
      view('Check your phone', 'Allow camera access on your phone to see the video here.')
      break
    case 'paused':
      closeFeed()
      pausedView()
      break
    case 'retry':
      if (paused) send('paused')
      else if (camera) link.start(camera)
      else startCamera()
      break
    case 'offer':
      status('Connecting')
      break
    case 'turn':
      if (online && !paused) return link.relay(msg, camera)
      break
  }
  if (online && ['offer', 'answer', 'ice', 'mic'].includes(msg.type)) return link.signal(msg)
}

function disconnect() {
  clearTimeout(renew)
  clearInterval(heartbeat)
  clearTimeout(reconnect)
  const old = socket
  socket = null
  old?.close()
  online = false
  closeFeed()
}

function connect() {
  if (ended) return
  disconnect()
  if (device.role === 'screen' && device.paired) messages.setScreen(device.id)
  status(attempts ? 'Reconnecting' : 'Connecting')
  view('Connecting…', attempts ? 'Check your internet connection. Trying again automatically.' : '', null, null, 'loading')
  const ws = socket = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + signalAddress + '/link/' + device.id)
  let queue = Promise.resolve()
  ws.onopen = () => {
    if (ws !== socket) return
    // Once the server claims the invite, switching back requires unpairing.
    $('alternate').hidden = true
    // The waiting-screen preference belongs to this browser only.
    const { keepAwake: localPreference, ...identity } = device
    ws.send(JSON.stringify({ type: 'hello', ...identity }))
    lastPing = Date.now()
    heartbeat = setInterval(() => {
      if (Date.now() - lastPing > 45000) connect()
      else ws.send('ping')
    }, 20000)
  }
  ws.onmessage = ({ data }) => {
    if (ws !== socket) return
    lastPing = Date.now()
    if (data === 'pong') return
    attempts = 0
    queue = queue.then(() => {
      if (ws === socket) return receive(JSON.parse(data))
    }).catch(() => { if (ws === socket) failed() })
  }
  ws.onclose = ({ code }) => {
    if (ws !== socket || ended) return
    disconnect()
    if (code === 4001) {
      ended = true
      status('Inactive')
      view('Open in another tab', 'Only one tab can stream at a time.', 'Use this tab', () => location.reload(),
        device.role === 'screen' ? 'statusLogo' : null)
    } else if (code === 4003) {
      if (device.paired) return forgetLocal()
      ended = true
      status('Not paired', 'error')
      history.replaceState(null, '', '/')
      view('Code expired', 'Scan the latest code on your computer.', 'Scan again', scanCamera)
    } else {
      attempts++
      status('Reconnecting', 'error')
      view('Connection lost', 'Trying again automatically.', 'Retry now', connect)
      reconnect = setTimeout(connect, Math.min(10000, 800 * 2 ** Math.min(attempts - 1, 4)))
    }
  }
}

async function newScreen() {
  const key = randomKey()
  device = { role: 'screen', key, id: await fingerprint(key), paired: false }
  save()
  connect()
}

function phoneHome() {
  releaseCamera()
  status('Not paired')
  view(introTitle, introDetail, 'Scan QR code', scanCamera)
  document.body.classList.add('scanHome')
  if ($('scanIcon')) $('action').prepend($('scanIcon').content.cloneNode(true))
  showShortcut()
  $('alternate').hidden = false
  $('alternate').textContent = 'Use this device as a screen'
  $('alternate').onclick = newScreen
}

function pairPhone(id, code, stream = null) {
  ended = false
  device = { role: 'phone', id, code, key: randomKey(), paired: false }
  connect()
  camera = stream
  if (stream) {
    $('alternate').hidden = false
    $('alternate').textContent = 'Cancel'
    $('alternate').onclick = () => {
      disconnect()
      device = null
      phoneHome()
    }
  }
}

async function scanCamera() {
  device = null
  ended = false
  const preview = document.createElement('video')
  preview.muted = preview.playsInline = true
  const session = scanner = { preview }
  const failedScan = error => {
    if (scanner !== session) return
    releaseCamera()
    status('Camera off', 'error')
    const denied = error.name === 'NotAllowedError'
    view(denied ? 'Allow camera access' : 'Camera unavailable',
      denied ? 'Allow camera access in your browser settings, then try again.' :
      'Try again or use your phone’s Camera app to scan the code.', 'Try again', scanCamera)
    $('alternate').hidden = false
    $('alternate').textContent = 'Cancel'
    $('alternate').onclick = phoneHome
  }
  status('Opening camera')
  view('Opening camera…', 'Allow camera access to scan the code.', 'Cancel', phoneHome, 'loading')
  document.body.classList.add('scanning')
  try {
    const stream = await requestCamera()
    if (session !== scanner) return stream.getTracks().forEach(t => t.stop())
    camera = stream
    stream.getVideoTracks()[0].onended = () => failedScan(new Error('Camera stopped'))
    $('qr').replaceChildren(preview)
    status('Scanning')
    view('Scan QR code', 'Fit the code on your computer inside the frame. Streaming starts automatically.', 'Cancel', phoneHome, 'frame')
    preview.srcObject = stream
    await preview.play()
    if (session !== scanner) return
    session.stop = watchQR(preview, invite => {
      if (!invite) {
        $('detail').textContent = 'Use the QR code shown at ' + address + ' on your computer.'
        return
      }
      camera = null
      releaseCamera()
      pairPhone(invite.id, invite.code, stream)
    }, failedScan)
  } catch (error) { failedScan(error) }
}

async function init() {
  // Keep one browser identity even when following the previous site's wildcard aliases.
  if (location.hostname.endsWith('.ok.new') || location.hostname.endsWith('.skygaze.co') || location.hostname === 'norm4l-nor93-20260316083624.netlify.app') {
    location.replace('https://skygaze.co/' + location.hash)
    return
  }
  for (const label of document.querySelectorAll('[data-site]')) label.textContent = address
  const stored = JSON.parse(localStorage.getItem(storageKey) || 'null')
  const { id, code } = readInvitation(location.href) || {}
  if (stored?.paired && validKey(stored.id) && validKey(stored.key)) {
    device = stored
    history.replaceState(null, '', '/')
    conflictingPair = phone() && validKey(code) && id !== device.id
    paused = conflictingPair || (phone() && stored.stopped === true)
    connect()
    return
  }
  const ticket = apple && standalone && !code && readInstall()
  if (ticket) {
    // A fresh app key becomes persistent only after the server accepts the ticket.
    device = { role: 'phone', id: ticket.id, key: randomKey(), install: ticket.code, paired: true }
    connect()
    return
  }
  if (validKey(id) && validKey(code)) {
    status('Ready to pair')
    view('Use this camera?', 'Share video with the computer showing the code. Opening this site again will reconnect you automatically.', 'Start camera', () => {
      messages.prepare()
      pairPhone(id, code)
    })
  } else if (mobile) {
    phoneHome()
  } else {
    if (stored?.role === 'screen' && validKey(stored.id) && validKey(stored.key)) {
      device = stored
      connect()
    } else await newScreen()
  }
}

$('stop').onclick = stop
$('flip').onclick = () => {
  facing = facing === 'environment' ? 'user' : 'environment'
  startCamera()
}
$('full').onclick = () => {
  if (document.fullscreenElement) document.exitFullscreen()
  else document.documentElement.requestFullscreen()
}
document.onfullscreenchange = () => {
  $('full').title = document.fullscreenElement ? 'Exit full screen' : 'Full screen'
  $('full').setAttribute('aria-label', $('full').title)
  $('full').blur()
  reveal()
}
const helpBanner = $('helpBanner')
helpBanner.onclick = () => {
  const demo = helpBanner.firstElementChild
  if (demo.paused) demo.play().catch(() => {})
  else demo.pause()
}
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) helpBanner.firstElementChild?.pause()
})
function selectGuide(agent) {
  $('guide').hidden = agent
  $('agentGuide').hidden = !agent
  $('toAgentGuide').hidden = agent
  $('toUserGuide').hidden = !agent
  $(agent ? 'agentGuide' : 'guide').scrollTop = 0
  if (agent) return hideBanner()
  // Keep both the poster and the video out of the initial page load.
  const demo = document.importNode($('helpDemo').content.firstElementChild, true)
  demo.autoplay = !reducedMotion.matches && !navigator.connection?.saveData
  demo.onplay = () => helpBanner.setAttribute('aria-label', 'Pause walkthrough')
  demo.onpause = () => helpBanner.setAttribute('aria-label', 'Play walkthrough')
  demo.onerror = hideBanner
  helpBanner.hidden = false
  helpBanner.append(demo)
}
$('guideSwitch').onclick = () => selectGuide($('agentGuide').hidden)
function hideBanner() {
  helpBanner.hidden = true
  const demo = helpBanner.firstElementChild
  if (!demo) return
  demo.onerror = demo.onplay = demo.onpause = null
  helpBanner.setAttribute('aria-label', 'Play walkthrough')
  demo.pause()
  demo.removeAttribute('src')
  demo.load() // Cancel any remaining download and release the decoder.
  demo.remove()
}
$('info').addEventListener('close', () => {
  if (!$('info').open) hideBanner()
})
function showInfo(section) {
  hideBanner()
  const titles = { guide: mobile ? 'How it works' : 'Help', pairing: 'Paired devices', shortcut: 'Add to Home Screen' }
  $('heading').textContent = titles[section]
  $('heading').hidden = section === 'guide'
  for (const id of Object.keys(titles)) $(id).hidden = id !== section
  $('guideSwitch').hidden = mobile || section !== 'guide'
  $('agentGuide').hidden = true
  $('forgetError').hidden = true
  $('pairedDetails').textContent = 'This browser remembers your ' + (phone() ? 'computer' : 'phone') + '. ' + openOn + ' on both devices to reconnect automatically.'
  $('info').showModal()
  $('info').scrollTop = 0
  if (section === 'guide') selectGuide(false)
}
$('help').onclick = () => showInfo('guide')
$('manage').onclick = () => showInfo('pairing')
$('pairingHelp').onclick = () => {
  showInfo('pairing')
  $('close').focus()
}
function updateShortcutHint() {
  if (!apple) return
  $('shortcutHint').textContent = !phone() || !device.paired
    ? 'Open this site from your Home Screen and scan the code on your computer once.'
    : readInstall()?.id === device.id
      ? 'Open this site from your Home Screen to reconnect. Allow camera access if asked.'
      : 'If your pairing doesn’t carry over, unpair on your computer, then scan again from the Home Screen app.'
}
$('addHome').onclick = () => {
  $('appleSteps').hidden = !apple
  $('androidSteps').hidden = apple
  prepareInstall()
  updateShortcutHint()
  showInfo('shortcut')
}
$('close').onclick = () => $('info').close()
$('info').onclick = event => { if (event.target === $('info')) $('info').close() }
$('forget').onclick = () => {
  if (!send('forget')) {
    $('forgetError').hidden = false
    $('forgetError').textContent = 'Waiting for a connection. Try again in a moment.'
  }
}
for (const name of ['pointermove', 'pointerdown', 'keydown']) document.addEventListener(name, reveal)
window.addEventListener('pagehide', disconnect)
window.addEventListener('pageshow', event => { if (event.persisted) location.reload() })
window.addEventListener('online', () => { if (device && !socket) connect() })
document.addEventListener('visibilitychange', () => {
  if (document.hidden) releaseWake()
  if (document.hidden && scanner) return phoneHome()
  if (document.hidden || !device || ended) return
  if (socket?.readyState === WebSocket.OPEN && Date.now() - lastPing > 45000) return connect()
  if (camera?.getVideoTracks()[0]?.muted) startCamera()
  else {
    if (video.srcObject) video.play().catch(() => {})
    keepAwake()
  }
})
init().catch(() => {
  status('Unavailable', 'error')
  view('Browser storage needed', 'Allow site data and open this page in a regular browser tab.', 'Try again', () => location.reload())
})

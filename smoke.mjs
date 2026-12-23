import assert from 'node:assert/strict'
import { chromium, webkit, devices } from 'playwright'
import jsQR from 'jsqr'
import QRCode from 'qrcode'
import { PNG } from 'pngjs'
import { mkdir } from 'node:fs/promises'
const url = new URL(process.argv[2] || 'http://localhost:8794/').origin + '/'
const safari = process.argv.includes('--webkit')
const forceRelay = process.argv.includes('--relay')
const out = 'output/playwright/' + (url.startsWith('https') ? 'live-' : 'dev-') + (safari ? 'wk-' : 'cr-')
await mkdir('output/playwright', { recursive: true })
const browser = await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']})
const engine = process.env.WEBKIT_DRIVER ? (await import(process.env.WEBKIT_DRIVER)).webkit : webkit
const mobile = safari ? await engine.launch() : browser
const phoneOptions = { ...devices[safari ? 'iPhone 13' : 'Pixel 5'], permissions: safari ? [] : ['camera', 'microphone'] }
const errors = []
let viewer, phone
async function page(browser, options, label) {
  const p = await browser.newPage(options)
  if (forceRelay) await p.addInitScript(() => {
    window.RTCPeerConnection = class extends RTCPeerConnection {
      constructor(options) {
        super({ ...options, iceTransportPolicy:'relay' })
        window.testPeer = this
      }
    }
  })
  // A generated track keeps the WebKit check independent of camera hardware.
  if (safari && browser === mobile) await p.addInitScript(() => {
    const fakeCamera = async () => {
      const c = document.createElement('canvas')
      c.width = 640
      c.height = 360
      const g = c.getContext('2d')
      const stream = c.captureStream(20)
      const tick = setInterval(() => {
        if (stream.getVideoTracks()[0].readyState === 'ended') return clearInterval(tick)
        g.fillStyle = '#365'
        g.fillRect(0, 0, 640, 360)
        g.fillStyle = 'white'
        g.font = '40px sans-serif'
        g.fillText(String(Date.now()), 60, 160)
      }, 50)
      return stream
    }
    Object.defineProperty(MediaDevices.prototype, 'getUserMedia', {value: fakeCamera, configurable:true})
  })
  p.setDefaultTimeout(12000)
  p.on('pageerror', e => { errors.push(e.message); console.error(label, e.message) })
  p.on('console', m => { if (m.type()==='error') console.error(label,m.text().split('#')[0]) })
  return p
}
async function checkPairingIntro(p, next) {
  const heading = p.getByRole('heading', { name:'Let your computer & Skydive see through your phone’s camera.', exact:true })
  const subtitle = p.locator('#detail')
  await heading.waitFor()
  await subtitle.waitFor()
  assert.equal(await subtitle.innerText(), 'Stream live video to your browser for free. No app or account required.')
  assert(await p.locator('header .brand').isHidden())
  const eye = p.locator('#landingEye')
  await eye.evaluate(img => img.decode())
  const animate = await p.evaluate(() => matchMedia('(prefers-reduced-motion: no-preference)').matches)
  assert.equal(await eye.evaluate(img => new URL(img.currentSrc).pathname),
    animate ? '/skygaze-logo-animated.svg' : '/skygaze-eye-blue.png')
  const logo = await eye.boundingBox()
  const [h, s, content] = await Promise.all([heading, subtitle, p.locator(next)].map(el => el.boundingBox()))
  assert(logo && logo.y + logo.height <= h.y)
  assert(Math.abs(logo.x + logo.width/2 - h.x - h.width/2) < 1)
  assert(Math.abs(s.x + s.width/2 - h.x - h.width/2) < 1, 'Subtitle centered under heading')
  assert(h.y + h.height <= s.y && s.y + s.height < content.y)
}
async function checkDesktopFooter(p, paired) {
  const footer = p.locator('footer')
  const help = footer.getByRole('button', {name:paired ? 'Help' : 'How it works', exact:true})
  const left = await help.boundingBox()
  const { width, height } = p.viewportSize()
  assert(left && left.x < width / 4 && left.y > height / 2)
  assert.equal(await help.innerText(), paired ? '' : 'How it works')
  assert.equal(await help.locator('svg').isVisible(), paired)
  assert.doesNotMatch(await footer.textContent(), /Waiting for phone/)
  const pairing = footer.getByRole('button', {name:'Paired', exact:true})
  assert.equal(await pairing.isVisible(), paired)
  if (!paired) return
  const right = await pairing.boundingBox()
  assert(right.x > left.x + left.width && right.x < left.x + left.width + 20)
  assert(Math.abs(right.y + right.height/2 - left.y - left.height/2) < 1)
  assert(await pairing.locator('i').isVisible() && await pairing.locator('svg').isHidden())
  assert(await footer.locator('#status i').isHidden())
}
async function scan(p) {
  await p.locator('#frame').waitFor()
  await p.locator('#desktopSteps').waitFor()
  assert(await p.locator('#keepAwake').isHidden())
  await checkPairingIntro(p, '#frame')
  const [privacy, github, help] = await Promise.all(['.privacyLink', '#github', '#help'].map(sel =>
    p.locator('footer ' + sel).boundingBox()))
  await checkDesktopFooter(p, false)
  assert(await p.locator('#status').isHidden())
  assert.equal(await p.locator('footer .privacyLink').getAttribute('href'), '/privacy')
  assert.equal(await p.locator('#github').getAttribute('href'), 'https://github.com/skygazehq/skygaze')
  assert(Math.abs(github.x + github.width/2 - p.viewportSize().width/2) < 1)
  assert(help && help.x + help.width < github.x)
  assert(privacy && privacy.x > github.x + github.width)
  assert(Math.abs(help.y + help.height/2 - github.y - github.height/2) < 1)
  assert.equal(await p.locator('p#desktopSteps').innerText(), 'Scan the code to start streaming')
  assert((await p.locator('#qr').boundingBox()).width <= 200)
  const im = PNG.sync.read(await p.locator('#qr').screenshot())
  const qr = jsQR(new Uint8ClampedArray(im.data), im.width, im.height)
  assert(qr && qr.data.startsWith(url + '#'), 'QR must be readable and contain the right host')
  return qr.data
}
async function live(label) {
  await viewer.locator('body.live #status[data-kind=live]').waitFor({state:'attached'})
  await phone.locator('#label').filter({hasText:/^Live$/}).waitFor()
  await checkDesktopFooter(viewer, true)
  assert(await viewer.locator('header .brand').isHidden())
  assert(await viewer.locator('#label').isHidden())
  await checkVideoBar()
  assert(await viewer.locator('#keepAwake').isHidden())
  assert(await phone.locator('#keepAwake').isHidden())
  await checkPhoneLayout(phone, 'Live')
  await viewer.waitForFunction(() => {
    const v = document.querySelector('video')
    return v.readyState >= 2 && !v.paused && v.videoWidth && v.currentTime > 0.3 && v.srcObject?.getVideoTracks()[0].readyState === 'live'
  })
  const evidence = await viewer.locator('video').evaluate(async v => {
    const first = v.getVideoPlaybackQuality().totalVideoFrames
    await new Promise(r=>setTimeout(r, 450))
    return { size:[v.videoWidth,v.videoHeight], audio:v.srcObject?.getAudioTracks().length, frames:v.getVideoPlaybackQuality().totalVideoFrames-first }
  })
  assert.equal(evidence.audio, 0)
  assert(evidence.frames > 0)
  console.log(label,evidence)
}
async function visible(p, text) { await p.getByRole('heading', {name:text,exact:true}).waitFor() }
async function checkViewerLogo(landingBounds) {
  const eye = viewer.locator('#statusLogo img')
  await eye.waitFor()
  assert(await viewer.locator('header .brand').isHidden())
  assert(await viewer.locator('#landingEye').isHidden())
  const bounds = await eye.boundingBox()
  for (const key of ['x','y','width','height']) {
    assert(Math.abs(bounds[key] - landingBounds[key]) < 1, 'Match the landing eye ' + key)
  }
  for (const colorScheme of ['dark','light']) {
    await viewer.emulateMedia({colorScheme})
    await viewer.waitForFunction(theme => {
      const image = document.querySelector('#statusLogo img')
      return image.currentSrc.endsWith('/skygaze-eye-' + theme + '.png') && image.complete && image.naturalWidth
    }, colorScheme)
  }
}
async function checkDesktopType() {
  for (const [id, max] of [['title',28], ['detail',14], ['desktopSteps',14]]) {
    const text = viewer.locator('#' + id)
    if (await text.isVisible()) {
      const px = await text.evaluate(el => parseFloat(getComputedStyle(el).fontSize))
      assert(px <= max, id + ' is ' + px + 'px')
    }
  }
}
async function checkDialogTheme(p) {
  const original = await p.evaluate(() => matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  for (const colorScheme of ['light', 'dark']) {
    await p.emulateMedia({ colorScheme })
    const { camera, background, dots, panel, backdrop } = await p.locator('dialog[open]').evaluate(dialog => ({
      camera: document.body.matches('.live,.scanning'),
      background: getComputedStyle(document.documentElement).backgroundColor,
      dots: getComputedStyle(document.body, '::before').display,
      panel: getComputedStyle(dialog).backgroundColor,
      backdrop: getComputedStyle(dialog, '::backdrop').backgroundColor
    }))
    const light = colorScheme === 'light'
    assert.equal(background, light ? 'rgb(255, 255, 255)' : 'rgb(22, 23, 25)')
    if (!camera) {
      assert.notEqual(dots, 'none')
      assert.equal(panel, light ? 'rgb(255, 255, 255)' : 'rgb(32, 33, 35)')
    }
    assert.equal(backdrop, light && !camera ? 'rgba(224, 230, 239, 0.6)' : 'rgba(4, 5, 7, 0.69)')
  }
  await p.emulateMedia({ colorScheme: original })
}
async function checkHelpOverlay(dialog) {
  const panel = await dialog.boundingBox()
  const video = await dialog.locator('#helpBanner video').boundingBox()
  assert(Math.abs(video.y - panel.y) <= 1 && Math.abs(video.width - panel.width) <= 2,
    'Help video fills the top of the dialog up to its border')
  assert(Math.abs(video.height - video.width * 9 / 16) < 1, 'Help video fits without cropping')
  for (const button of await dialog.locator('#close:visible, #guideSwitch:visible').all()) {
    const box = await button.boundingBox()
    assert(box.y >= video.y && box.y + box.height <= video.y + video.height,
      'Help controls sit over the video')
  }
  return video
}
async function testDesktopHelp() {
  const help = viewer.locator('footer #help')
  const dialog = viewer.getByRole('dialog', {name:'Help'})
  const users = dialog.getByRole('region', {name:'User guide'})
  const agents = dialog.getByRole('region', {name:'Agent guide'})
  const toAgents = dialog.getByRole('button', {name:'Agent guide', exact:true})
  const toUsers = dialog.getByRole('button', {name:'User guide', exact:true})
  await help.click()
  await users.waitFor()
  await checkDialogTheme(viewer)
  assert.equal(await dialog.getByRole('tablist').count(), 0)
  assert(await dialog.locator('#heading').isHidden())
  const banner = dialog.locator('#helpBanner')
  const demo = banner.locator('video')
  await demo.waitFor()
  assert(await demo.evaluate(el => el.muted && el.playsInline && el.loop && !el.controls && el.preload === 'none'))
  await viewer.waitForFunction(() => document.querySelector('#helpBanner video')?.currentTime > 0)
  await dialog.getByRole('button', {name:'Pause walkthrough'}).click()
  assert(await demo.evaluate(el => el.paused))
  await dialog.getByRole('button', {name:'Play walkthrough'}).press('Space')
  await dialog.getByRole('button', {name:'Pause walkthrough'}).waitFor()
  const box = await checkHelpOverlay(dialog)
  const link = await toAgents.boundingBox()
  const close = await dialog.locator('#close').boundingBox()
  assert(link.x + link.width < close.x && Math.abs(link.y - close.y) < 1)
  assert(Math.abs((await users.boundingBox()).y - box.y - box.height - 16) < 1)
  assert(await users.evaluate(el => el.scrollTop === 0))
  assert.doesNotMatch(await users.innerText(), /Look closer|Freeze|Resume|zoom|pan\b/)
  await toAgents.press('Enter')
  await agents.waitFor()
  assert(await banner.isHidden())
  assert.equal(await demo.count(), 0)
  const top = (await agents.boundingBox()).y
  const back = await toUsers.boundingBox()
  assert(Math.abs(top - back.y - back.height - 16) < 1, 'Agent guide starts just below the controls')
  assert.equal(await agents.getByRole('heading').count(), 5)
  assert(await agents.getByRole('heading', {name:'Look closer'}).isVisible())
  assert.match(await agents.innerText(), /Click Freeze, zoom in and drag to pan\. Click Resume for live video\./)
  assert.match(await agents.innerText(), /Read aloud means playback finished/)
  assert(await users.isHidden())
  assert(await toUsers.evaluate(el => el === document.activeElement))
  await toUsers.press('Space')
  await users.waitFor()
  await demo.waitFor()
  await users.evaluate(el => { el.scrollTop = el.scrollHeight })
  await toAgents.click()
  await agents.waitFor()
  await viewer.keyboard.press('Escape')
  await dialog.waitFor({state:'hidden'})
  await viewer.locator('#helpBanner[hidden]').waitFor({state:'attached'})
  assert(await help.evaluate(el => el === document.activeElement))
}
async function checkVideoBar() {
  const bar = await viewer.locator('footer').evaluate(footer => {
    const style = selector => getComputedStyle(footer.querySelector(selector))
    return {
      divider: getComputedStyle(footer).borderTopColor,
      outline: style('#messageForm').borderColor,
      paired: style('#manage').fontSize,
      sizes: ['#messageInput','#messageReceipt','#sendMessage','#freeze','#sound','#frozenLabel']
        .map(selector => style(selector).fontSize)
    }
  })
  assert.equal(bar.outline, bar.divider)
  for (const size of bar.sizes) assert.equal(size, bar.paired)
}
async function testFrames() {
  assert(await phone.locator('#freeze').isHidden())
  assert(await phone.locator('#help').isHidden())
  await viewer.waitForFunction(() => document.body.classList.contains('idle'))
  const help = viewer.locator('#help')
  assert(await help.evaluate(el => {
    const rect = el.getBoundingClientRect()
    return el.contains(document.elementFromPoint(rect.left + rect.width/2, rect.top + rect.height/2))
  }))
  await testDesktopHelp()
  const still = viewer.locator('#still')
  await viewer.getByRole('button', {name:'Freeze frame'}).click()
  await viewer.getByText('Frozen', {exact:true}).waitFor()
  assert(await viewer.locator('header .brand').isHidden())
  await checkDesktopFooter(viewer, true)
  for (const colorScheme of ['dark', 'light']) {
    await viewer.emulateMedia({colorScheme})
    const margin = colorScheme === 'light' ? 'rgb(255, 255, 255)' : 'rgb(0, 0, 0)'
    for (const selector of ['#video', '#inspection']) {
      assert.equal(await viewer.locator(selector).evaluate(el => getComputedStyle(el).backgroundColor), margin)
    }
    assert.equal(await phone.locator('#video').evaluate(el => getComputedStyle(el).objectFit), 'cover')
  }
  assert(await still.evaluate(c => {
    const v = document.querySelector('#video')
    window.frozenPixels = c.toDataURL()
    window.startTime = v.currentTime
    return !!c.width && c.width === v.videoWidth && c.height === v.videoHeight
  }))
  await viewer.getByRole('button', {name:'Zoom in'}).click()
  await viewer.locator('#zoomIn').click()
  assert.equal(await viewer.locator('#fit').textContent(), '2×')
  await testDesktopHelp()
  assert(await still.isVisible())
  assert.equal(await viewer.locator('#fit').textContent(), '2×')
  const start = await still.boundingBox()
  await viewer.mouse.move(500,300)
  await viewer.mouse.down()
  await viewer.mouse.move(570,365)
  await viewer.mouse.up()
  const end = await still.boundingBox()
  assert(end.x > start.x && end.y > start.y)
  await viewer.waitForFunction(() => document.querySelector('#video').currentTime > window.startTime + 0.4)
  assert(await still.evaluate(c => c.toDataURL() === window.frozenPixels))
  assert(await viewer.locator('#messageForm').isVisible())
  await viewer.screenshot({path:out+'frozen.png'})
  await viewer.locator('#zoomOut').click()
  assert.equal(await viewer.locator('#fit').textContent(), '1.5×')
  await viewer.getByRole('button', {name:'Reset zoom'}).click()
  assert.equal(await viewer.locator('#fit').textContent(), '1×')
  await viewer.getByRole('button', {name:'Resume live video'}).click()
  assert(await still.isHidden())
  assert(await still.evaluate(c => c.width === 0 && c.height === 0))
  await live('Freeze, zoom, pan, reset, frame disposal and return to live')
}
async function monitorReader() {
  await phone.evaluate(() => {
    const player = document.querySelector('#reader')
    const log = window.waveLog = []
    const create = URL.createObjectURL.bind(URL)
    URL.createObjectURL = blob => {
      if (blob.type === 'audio/wav') {
        blob.slice(0,44).arrayBuffer().then(header => { window.voiceRate = new DataView(header).getUint32(24,true) })
      }
      return create(blob)
    }
    // Measure the actual player signal without sending test speech to a speaker.
    const ctx = window.readerContext = new AudioContext()
    const analyser = ctx.createAnalyser()
    ctx.createMediaElementSource(player).connect(analyser)
    analyser.connect(ctx.createMediaStreamDestination())
    document.querySelector('#action').addEventListener('click', () => ctx.resume(), { capture: true, once: true })
    player.onplaying = () => log.push({
      voice: player.src.startsWith('blob:'), peak: 0, duration: player.duration, muted: player.muted, volume: player.volume,
      rate: window.voiceRate, start: Date.now()
    })
    // Capture the fallback Web Audio output too, without changing its permissions.
    const connect = AudioBufferSourceNode.prototype.connect
    AudioBufferSourceNode.prototype.connect = function(dest) {
      if (dest !== this.context.destination) return connect.call(this, dest)
      const meter = this.context.createAnalyser()
      meter.connect(this.context.createMediaStreamDestination())
      const entry = { voice:true, peak:0, duration:this.buffer.duration, muted:false, volume:1, start:Date.now() }
      log.push(entry)
      const samples = new Float32Array(meter.fftSize)
      const timer = setInterval(() => {
        entry.rate = window.voiceRate
        meter.getFloatTimeDomainData(samples)
        entry.peak = Math.max(entry.peak, ...samples)
      }, 30)
      this.addEventListener('ended', () => clearInterval(timer))
      return connect.call(this, meter)
    }
    const samples = new Float32Array(analyser.fftSize)
    window.sampleTimer = setInterval(() => {
      if (player.paused || !log.length) return
      analyser.getFloatTimeDomainData(samples)
      const wave = log.at(-1)
      wave.peak = Math.max(wave.peak, ...samples)
    }, 30)
  })
}
async function heardMessage(index, voice = true) {
  await phone.waitForFunction(i => window.waveLog[i]?.peak > 0.01, index, { timeout: 5000 })
  const wave = await phone.evaluate(i => window.waveLog[i], index)
  assert.equal(wave.voice, voice)
  if (voice) {
    assert.equal(wave.rate, 16000)
    assert(phone.workers().some(w => w.url() === url + 'voice-worker.js'))
  }
  assert(!wave.muted && wave.volume === 1)
  console.log(voice ? 'Message audio' : 'Read aloud confirmation', wave.duration, 'seconds, peak', wave.peak.toFixed(3))
  return wave.duration
}
async function testMessages() {
  const field = viewer.getByRole('textbox', { name: 'Message phone' })
  const send = viewer.getByRole('button', { name: 'Send', exact: true })
  const delivered = viewer.locator('#messageReceipt').filter({ hasText: 'Delivered' })
  const spoken = viewer.locator('#messageReceipt').filter({ hasText: 'Read aloud' })
  const toggle = phone.getByRole('button', { name: 'Read aloud', exact: true })
  const overlay = phone.locator('#phoneMessage')
  const message = phone.locator('#messageText')
  const dismiss = phone.getByRole('button', { name: 'Dismiss message' })
  const replay = phone.getByRole('button', { name: 'Replay message' })
  await field.waitFor()
  assert(phone.workers().some(w => w.url() === url + 'voice-worker.js'), 'Preload Pico before Send')
  assert.equal(viewer.workers().length, 0)
  await viewer.locator('#messageReceipt').evaluate(el => {
    window.receipts = []
    new MutationObserver(() => window.receipts.push(el.textContent)).observe(el, {childList:true})
  })
  assert(await phone.locator('#readAloud').isHidden())
  assert(await phone.locator('#messageForm').isHidden() && await viewer.locator('#readAloud').isHidden())
  await field.fill('   ')
  await field.press('Enter')
  assert(await overlay.isHidden())
  assert(await toggle.isHidden())
  assert.deepEqual(await phone.evaluate(() => window.waveLog), [])
  const first = 'Move the camera closer\nto the white pipe.'
  await field.fill('Move the camera closer')
  await field.press('Shift+Enter')
  await field.pressSequentially('to the white pipe.')
  assert.equal(await field.inputValue(), first)
  assert(await overlay.isHidden() && await send.isEnabled())
  for (const colorScheme of ['dark', 'light']) {
    await viewer.emulateMedia({ colorScheme })
    assert(await field.evaluate(e => e === document.activeElement))
    await checkVideoBar()
    assert.notEqual(await field.evaluate(e => getComputedStyle(e.form).boxShadow), 'none')
    assert.equal(await field.inputValue(), first)
  }
  const firstSent = await phone.evaluate(() => Date.now())
  await field.press('Enter')
  await delivered.waitFor()
  assert.equal(await message.innerText(), first)
  assert.equal(await field.inputValue(), '')
  await toggle.waitFor()
  assert.equal(await toggle.getAttribute('aria-pressed'), 'true')
  assert(await replay.isVisible())
  const firstDuration = await heardMessage(0)
  console.log('First Pico message started after', await phone.evaluate(() => window.waveLog[0].start) - firstSent, 'ms')
  if (!safari) {
    await phone.screenshot({path:out+'message-phone.png',scale:'css'})
    await viewer.screenshot({path:out+'message-desktop.png'})
  }
  await spoken.waitFor()
  await replay.click()
  assert.equal(await heardMessage(1), firstDuration)
  assert.deepEqual(await viewer.evaluate(() => window.receipts.filter(Boolean).slice(0,3)), ['Sent','Delivered','Read aloud'])
  const second = 'Point slightly to the left.'
  await field.fill(second)
  const secondSent = await phone.evaluate(() => Date.now())
  await send.click()
  await delivered.waitFor()
  assert.equal(await message.innerText(), second)
  assert.notEqual(await heardMessage(2), firstDuration)
  console.log('Warm Pico message started after', await phone.evaluate(() => window.waveLog[2].start) - secondSent, 'ms')
  await dismiss.click()
  assert(await overlay.isHidden())
  assert(await toggle.isVisible())
  assert(await phone.locator('#reader').evaluate(a => a.paused && !a.hasAttribute('src')))
  await toggle.click()
  const literal = '<b>Test</b> ' + 'x'.repeat(228)
  await field.fill(literal)
  await field.press('Enter')
  await delivered.waitFor()
  assert.equal(await message.textContent(), literal)
  assert.equal(await message.locator('*').count(),0)
  assert.equal(await toggle.getAttribute('aria-pressed'), 'false')
  assert(await replay.isHidden())
  assert.equal(await phone.evaluate(() => window.waveLog.length), 3)
  assert.equal(await viewer.locator('#messageReceipt').textContent(), 'Delivered')
  const initial = phone.viewportSize()
  for (const [width,height] of [[320,568],[390,844],[844,390]]) {
    await phone.setViewportSize({width,height})
    assert(await phone.evaluate(() => {
      const header = document.querySelector('header')
      const panel = document.querySelector('#phoneMessage').getBoundingClientRect()
      return header.scrollWidth <= innerWidth && panel.top >= document.querySelector('#readAloud').getBoundingClientRect().bottom &&
        panel.bottom <= document.querySelector('#controls').getBoundingClientRect().top && panel.left >= 0 && panel.right <= innerWidth
    }), 'Message must stay clear of controls at ' + width)
  }
  await phone.setViewportSize(initial)
  await field.fill('Look down.')
  await field.press('Enter')
  await message.filter({hasText:'Look down.'}).waitFor()
  await phone.locator('#reader').evaluate(a => {
    a.play = () => {
      delete a.play
      return Promise.reject(new DOMException('Playback failed','NotSupportedError'))
    }
  })
  await toggle.click()
  await phone.locator('#speechNotice').filter({hasText:'Tap Read aloud'}).waitFor()
  assert.equal(await viewer.locator('#messageReceipt').textContent(), 'Delivered')
  assert(await overlay.isVisible())
  assert.equal(await toggle.getAttribute('aria-pressed'), 'false')
  await toggle.click()
  await heardMessage(3)
  await toggle.click()
  await dismiss.click()
  await toggle.click()
  await heardMessage(4, false)
  await field.fill('Look up.')
  await field.press('Enter')
  await delivered.waitFor()
  await heardMessage(5)
  await dismiss.click()
  console.log('Hidden until first message, automatic speech, replay, mute, dismissal and retry verified')
}
async function testMicrophone() {
  const unmute = phone.getByRole('button', {name:'Unmute',exact:true})
  const mute = phone.getByRole('button', {name:'Mute',exact:true})
  const mic = phone.locator('#mic')
  await unmute.waitFor()
  assert(await viewer.locator('#mic').isHidden())
  assert(await viewer.locator('#sound').isHidden())
  assert(await phone.locator('#video').evaluate(v => v.muted && !v.srcObject.getAudioTracks().length))
  const initialSize = phone.viewportSize()
  for (const width of [320, 360, 375, 390, 430, 480]) {
    await phone.setViewportSize({width,height:740})
    assert(await phone.evaluate(() => {
      const items = ['status','flip','mic','stop'].map(id=>document.getElementById(id).getBoundingClientRect())
      return items.every((r,i)=>r.left>=0 && r.right<=innerWidth && r.height>=44*(i>0) && (!i || r.left>=items[i-1].right))
    }), 'Live controls must fit at '+width)
  }
  await phone.setViewportSize(initialSize)
  // Wait for the mobile visual viewport to follow the last rotation before tapping.
  await phone.waitForFunction(({width, height}) =>
    Math.round(visualViewport.width) === width && Math.round(visualViewport.height) === height,
    initialSize)
  if (!safari) await phone.screenshot({path:out+'muted.png',scale:'css'})
  await phone.evaluate(safari => {
    const media = navigator.mediaDevices
    const original = media.getUserMedia.bind(media)
    let deny = true
    media.getUserMedia = async opts => {
      if (!opts.audio) return original(opts)
      if (opts.video !== false) throw Error('Unmute requested the camera')
      if (deny) {
        deny = false
        throw new DOMException('Test denial', 'NotAllowedError')
      }
      let stream
      if (safari) {
        const ctx = window.toneContext ??= new AudioContext()
        const dest = ctx.createMediaStreamDestination()
        const oscillator = ctx.createOscillator()
        oscillator.connect(dest)
        oscillator.start()
        await ctx.resume()
        stream = dest.stream
        stream.getAudioTracks()[0].addEventListener('ended', () => oscillator.stop())
      } else stream = await original(opts)
      window.testMic = stream.getAudioTracks()[0]
      return stream
    }
  },safari)
  await viewer.evaluate(() => {
    window.firstVideo = document.querySelector('#video').srcObject
    const audio = document.querySelector('#speaker')
    audio.play = () => {
      delete audio.play
      return Promise.reject(new DOMException('Test autoplay block','NotAllowedError'))
    }
  })
  await unmute.tap()
  await phone.locator('#micNotice').filter({hasText:'Allow microphone'}).waitFor()
  await live('microphone denial kept video live')
  await unmute.click()
  await mute.waitFor()
  assert(await phone.evaluate(() => window.testMic.readyState === 'live'))
  if (safari) {
    assert(await phone.evaluate(() => !navigator.audioSession || navigator.audioSession.type === 'play-and-record'))
    await viewer.locator('#messageInput').fill('Keep the camera there.')
    await viewer.locator('#messageInput').press('Enter')
    await heardMessage(6)
  }
  if (!safari) await phone.screenshot({path:out+'unmuted.png',scale:'css'})
  const play = viewer.getByRole('button',{name:'Play sound',exact:true})
  await play.waitFor()
  if (!safari) await viewer.screenshot({path:out+'play-sound.png'})
  await play.click()
  await viewer.waitForFunction(() => !document.querySelector('#speaker').paused)
  await viewer.evaluate(async () => {
    const ctx = window.testAudioContext = new AudioContext()
    const source = ctx.createMediaStreamSource(document.querySelector('#speaker').srcObject)
    window.analyser = ctx.createAnalyser()
    source.connect(window.analyser)
    await ctx.resume()
  })
  await viewer.waitForFunction(() => {
    const data = new Float32Array(window.analyser.fftSize)
    window.analyser.getFloatTimeDomainData(data)
    return data.some(v=>Math.abs(v)>0.001)
  })
  await viewer.getByRole('button',{name:'Mute sound', exact:true}).click()
  assert(await viewer.locator('#speaker').evaluate(a=>a.paused))
  await viewer.getByRole('button',{name:'Unmute sound',exact:true}).click()
  await viewer.waitForFunction(() => !document.querySelector('#speaker').paused)
  await viewer.evaluate(() => window.testAudioContext.close())
  await mute.click()
  await unmute.waitFor()
  await viewer.locator('#sound').waitFor({state:'hidden'})
  assert(await phone.evaluate(()=>window.testMic.readyState === 'ended'))
  if (safari) assert(await phone.evaluate(() => !navigator.audioSession || navigator.audioSession.type === 'playback'))
  assert(await viewer.locator('#speaker').evaluate(a=>!a.srcObject))
  assert(await viewer.locator('#video').evaluate(v=>v.srcObject===window.firstVideo && !v.paused))
  await mic.click()
  await mute.waitFor()
  await viewer.waitForFunction(() => !document.querySelector('#speaker').paused)
  await phone.evaluate(() => { delete navigator.mediaDevices.getUserMedia })
  console.log('Non-silent audio received, autoplay fallback, local volume and mic release verified')
}
async function testLatePermission() {
  await phone.evaluate(() => {
    navigator.mediaDevices.getUserMedia = () => new Promise(resolve => {
      const ctx = window.pendingContext = new AudioContext()
      const stream = ctx.createMediaStreamDestination().stream
      window.lateMic = stream.getAudioTracks()[0]
      window.approve = () => resolve(stream)
    })
  })
  await phone.locator('#mic').tap()
  await phone.waitForFunction(() => window.lateMic?.readyState === 'live')
  await phone.locator('#stop').tap()
  await visible(viewer, 'Camera stopped')
  await phone.evaluate(() => {
    delete navigator.mediaDevices.getUserMedia
    window.approve()
  })
  await phone.waitForFunction(() => window.lateMic.readyState === 'ended')
  await phone.evaluate(() => window.pendingContext.close())
  assert(await viewer.locator('#speaker').evaluate(a => !a.srcObject))
  await phone.locator('#action').tap()
  await live('late microphone approval discarded after Stop')
}
async function checkWakeFooter() {
  const toggle = viewer.locator('footer').getByRole('switch', { name:'Keep awake' })
  const box = await toggle.boundingBox()
  const form = await viewer.locator('#messageForm').boundingBox()
  assert(box && form && box.x > form.x + form.width)
  assert(Math.abs(box.y + box.height/2 - form.y - form.height/2) < 1)
  return toggle
}
async function checkPhoneLayout(p, state) {
  const mid = box => box.x + box.width / 2
  const center = p.viewportSize().width / 2
  const status = await p.locator('#status').boundingBox()
  const logo = p.locator(state === 'Not paired' ? '#landingEye' : '.brand')
  assert(Math.abs(mid(await logo.boundingBox()) - center) < 1)
  assert.equal(await p.locator('#label').textContent(), state)
  assert.equal(await p.locator('#status i').evaluate(el => getComputedStyle(el).backgroundColor),
    ['Paired', 'Live'].includes(state) ? 'rgb(0, 218, 60)' : 'rgb(255, 224, 0)')
  assert(await p.locator('header #manage').isHidden())
  assert.equal(await p.locator('#status #manage').isVisible(), state !== 'Not paired')
  if (state === 'Live') {
    assert(await p.locator('#help').isHidden())
    assert(status.x + status.width <= (await p.locator('#controls').boundingBox()).x)
  } else {
    const help = await p.locator('footer #help').boundingBox()
    assert(help.x + help.width < status.x)
    assert(Math.abs(help.y + help.height/2 - status.y - status.height/2) < 1)
    assert(Math.abs(mid(status) - center) < 1)
  }
}
async function shortcut(p) {
  const state = await p.locator('#label').textContent()
  assert(['Paired', 'Not paired', 'Waiting for computer'].includes(state))
  await checkPhoneLayout(p, state)
  if (state === 'Paired') {
    await p.getByRole('button', {name:'Paired', exact:true}).tap()
    await visible(p, 'Paired devices')
    await p.locator('#close').tap()
  }
  const inFooter = await p.locator('footer #addHome').isVisible()
  const name = inFooter ? 'Add to Home Screen' : 'Add this website to your Home Screen'
  if (inFooter) {
    const shortcutBox = await p.locator('#addHome').boundingBox()
    const statusBox = await p.locator('#status').boundingBox()
    assert(statusBox.x + statusBox.width < shortcutBox.x)
    assert(Math.abs(statusBox.y + statusBox.height / 2 - shortcutBox.y - shortcutBox.height / 2) < 1)
    assert(shortcutBox.x + shortcutBox.width <= p.viewportSize().width)
    assert(shortcutBox.y + shortcutBox.height <= p.viewportSize().height)
  }
  await p.getByRole('button', {name, exact:true}).tap()
  await visible(p,'Add to Home Screen')
  await checkDialogTheme(p)
  assert(await p.locator('#helpBanner').isHidden())
  await p.locator(safari ? '#appleSteps' : '#androidSteps').waitFor()
  assert(await p.locator(safari ? '#androidSteps' : '#appleSteps').isHidden())
  if (safari) {
    const steps = p.locator('#appleSteps li')
    assert.equal(await steps.count(), 2)
    assert.match(await steps.first().innerText(), /^Tap Share\s+in your browser\.$/)
    assert.match(await steps.last().innerText(), /Add to Home Screen/)
    if (await p.locator('#manage').isVisible()) {
      await p.locator('#shortcutHint').filter({ hasText: 'from your Home Screen to reconnect' }).waitFor()
    }
    assert.doesNotMatch(await p.locator('#shortcut').innerText(), /\b(?:7|seven)[ -]days?\b/i)
  }
  assert(await p.locator('#forget').isHidden())
  if (!safari) await p.screenshot({path:out+'shortcut.png',scale:'css'})
  await p.locator('#close').tap()
  await p.locator('#help').tap()
  await p.locator('#guide').waitFor()
  assert(await p.locator('#heading').isHidden())
  await p.locator('#helpBanner video').waitFor()
  await checkHelpOverlay(p.locator('#info'))
  assert(await p.locator('#guideSwitch').isHidden())
  assert(await p.locator('#shortcut').isHidden())
  await p.locator('#close').tap()
  await p.locator('#helpBanner video').waitFor({state:'detached'})
}
async function unpair(p) {
  await p.mouse.move(50,50)
  await p.locator('#manage').click()
  assert((await p.locator('#pairedDetails').innerText()).includes('Open ' + new URL(url).host))
  await p.locator('#forget').click()
}
async function brand(p) {
  assert.equal(await p.title(), 'Skygaze')
  const logo = p.locator('header img.brand')
  assert.equal(await logo.getAttribute('alt'), 'Skygaze')
  assert.doesNotMatch(await p.locator('header').innerText(), /skygaze/i)
  await logo.evaluate(image => image.decode())
  assert.equal(await logo.evaluate(image => new URL(image.currentSrc).pathname), '/skygaze-eye.png')
  assert.equal(await p.locator('meta[name="apple-mobile-web-app-title"]').getAttribute('content'), 'Skygaze')
  const host = new URL(url).host
  assert.deepEqual(await p.locator('[data-site]').allTextContents(), [host, host])
  // The isolated Netlify preview still has "pocketview" in its hostname.
  const copy = (await p.locator('body').textContent()).replaceAll(host, '')
  assert.doesNotMatch(copy, /pocketview|ok\.new/i)
}
async function testHomeScreen() {
  const original = phone
  await original.locator('#stop').tap()
  await visible(viewer, 'Camera stopped')
  await shortcut(original)
  const cookieName = url.startsWith('https:') ? '__Host-ok-install' : 'ok-install-dev'
  await original.waitForFunction(name => document.cookie.includes(name + '='), cookieName)
  const [ticket] = (await original.context().cookies(url)).filter(c => c.name === cookieName)
  assert(ticket && ticket.path === '/' && ticket.sameSite === 'Strict')
  const remaining = ticket.expires - Date.now() / 1000
  const week = 7 * 24 * 60 * 60
  assert(remaining > week - 60 && remaining <= week + 1, 'Expected a seven-day transfer cookie')
  console.log('iPhone shows two steps, transfer cookie lifetime in seconds:', Math.round(remaining))
  if (url.startsWith('https:')) assert(ticket.secure)
  const identity = p => p.evaluate(() => JSON.parse(localStorage.getItem('pocketview.v1')))
  const saved = await identity(original)
  assert(!ticket.value.includes(saved.key))
  assert.equal((await viewer.context().cookies(url)).length, 0)

  // Like iOS installation, start with a cookie copy and no browser localStorage.
  async function launch() {
    const app = await page(mobile, { ...phoneOptions, storageState: { cookies: [ticket], origins: [] } }, 'home-screen')
    await app.addInitScript(() => Object.defineProperty(navigator, 'standalone', {value:true}))
    await app.goto(url)
    return app
  }
  phone = await launch()
  await phone.getByRole('button',{name:'Start camera'}).waitFor()
  assert(await phone.locator('#video').evaluate(v=>!v.srcObject))
  await phone.locator('#action').tap()
  await live('Home Screen app inherited Stop and resumed without another QR')
  await visible(original, 'Open in another tab')
  const appKey = await identity(phone)
  assert(appKey.id === saved.id && appKey.key !== saved.key && !appKey.install)
  assert(!(await phone.context().cookies(url)).some(c => c.name === cookieName))
  await phone.reload()
  await live('Home Screen reopened without cookie')
  const replay = await launch()
  await replay.getByRole('button', {name:'Scan QR code'}).waitFor()
  assert.equal(await identity(replay), null)
  await replay.close()
  await live('used cookie rejected without interrupting app')
  const app = phone
  phone = original
  await original.reload()
  await original.getByRole('button',{name:'Start camera'}).waitFor()
  await original.locator('#action').tap()
  await live('original browser still paired')
  await visible(app, 'Open in another tab')
  await unpair(viewer)
  await original.getByRole('button', {name:'Scan QR code'}).waitFor()
  await app.reload()
  await app.getByRole('button', {name:'Scan QR code'}).waitFor()
  assert.equal(await identity(app), null)
  assert(!(await original.context().cookies(url)).some(c => c.name === cookieName))
  await app.close()
  console.log('Unpair revoked both the browser and the installed app')
}
// Feed the real desktop QR pixels through a simulated camera, including a
// different site's code first. Exercise the production decoder without a hook.
async function scanWithPhone() {
  await phone.goto(url)
  const scanButton = phone.getByRole('button', {name:'Scan QR code', exact:true})
  await scanButton.waitFor()
  await checkPairingIntro(phone, '#action')
  assert.equal(await phone.locator('main li').count(), 0)
  assert(await phone.getByRole('button', {name:'Use this device as a screen'}).isVisible())
  await phone.locator('footer #addHome + #status').waitFor()
  await shortcut(phone)
  if (!safari) await phone.screenshot({path:out+'scan-home.png',scale:'css'})
  await phone.evaluate(() => {
    let denied = true
    const media = MediaDevices.prototype
    const original = Object.getOwnPropertyDescriptor(media, 'getUserMedia')
    window.restoreCamera = () => Object.defineProperty(media, 'getUserMedia', original)
    Object.defineProperty(media, 'getUserMedia', { configurable:true, value:async constraints => {
      if (denied) {
        denied = false
        throw new DOMException('Test denial', 'NotAllowedError')
      }
      if (constraints.audio !== false || constraints.video.facingMode.ideal !== 'environment') throw new Error('Wrong camera request')
      const c = document.createElement('canvas')
      c.width = 640
      c.height = 480
      const g = c.getContext('2d')
      const stream = c.captureStream(24)
      window.scannerTrack = stream.getVideoTracks()[0]
      let qr
      window.showCode = (width, data) => {
        qr = document.createElement('canvas')
        qr.width = qr.height = width
        const pixels = Uint8ClampedArray.from(atob(data), ch => ch.charCodeAt(0))
        qr.getContext('2d').putImageData(new ImageData(pixels,width,width),0,0)
      }
      const tick = setInterval(() => {
        if (!stream.active) return clearInterval(tick)
        g.fillStyle = '#28282a'
        g.fillRect(0,0,640,480)
        if (qr) g.drawImage(qr,160,80,320,320)
        g.fillStyle = 'white'
        g.fillText(String(Date.now()),100,460)
      }, 50)
      return stream
    }})
  })
  const pointAt = async bytes => {
    const image = PNG.sync.read(bytes)
    const side = Math.min(image.width,image.height)
    const square = new PNG({width:side,height:side})
    PNG.bitblt(image,square,0,0,side,side,0,0)
    await phone.evaluate(([w,d]) => window.showCode(w,d),[side,square.data.toString('base64')])
  }
  await scanButton.click()
  await visible(phone,'Allow camera access')
  await phone.getByRole('button',{name:'Try again'}).tap()
  await phone.locator('#qr video').waitFor()
  assert(await phone.locator('#landingEye').isHidden())
  await phone.getByRole('button',{name:'Cancel'}).tap()
  await checkPairingIntro(phone, '#action')
  assert(await phone.evaluate(()=>window.scannerTrack.readyState === 'ended'))
  await scanButton.click()
  await phone.locator('#qr video').waitFor()
  await pointAt(await QRCode.toBuffer('https://example.com/#'+'a'.repeat(32)+'.'+'b'.repeat(32)))
  await phone.getByText('Use the QR code shown at', {exact:false}).waitFor()
  assert.equal(phone.url(),url)
  await viewer.locator('#desktopSteps').waitFor()
  if (!safari) await phone.screenshot({path:out+'scanning.png',scale:'css'})
  await pointAt(await QRCode.toBuffer(url + '#' + 'a'.repeat(32) + '.' + 'b'.repeat(32)))
  await visible(phone,'Code expired')
  assert(await phone.evaluate(()=>window.scannerTrack.readyState === 'ended'))
  await phone.getByRole('button',{name:'Scan again'}).tap()
  await phone.locator('#qr video').waitFor()
  await pointAt(await viewer.locator('#qr').screenshot())
  await live('in-page scan, automatic streaming')
  assert(await phone.evaluate(()=>document.querySelector('#video').srcObject.getVideoTracks()[0] === window.scannerTrack))
  await phone.evaluate(()=>{window.restoreCamera()})
  console.log('denial, cancel, foreign QR rejection and scanner camera reuse verified')
}
try {
  viewer = await page(browser,{viewport:{width:1366,height:820}},'screen')
  await viewer.goto(url)
  await brand(viewer)
  await scan(viewer)
  assert(await viewer.evaluate(() => !performance.getEntriesByType('resource').some(r => r.name.includes('/guide-v1/'))),
    'The Help video and poster should load only when the user guide is open')
  const landingBounds = await viewer.locator('#landingEye').boundingBox()
  // Before pairing, the inactive tab uses the regular footer instead of the fixed message bar.
  const second = await page(browser,{storageState:await viewer.context().storageState()},'second-screen')
  await second.goto(url)
  await visible(viewer,'Open in another tab')
  await checkViewerLogo(landingBounds)
  assert((await viewer.locator('footer').boundingBox()).y > (await viewer.locator('#action').boundingBox()).y)
  await viewer.getByRole('button',{name:'Use this tab'}).click()
  await visible(second,'Open in another tab')
  await second.close()
  const invitation = await scan(viewer)
  for (const colorScheme of ['dark', 'light']) {
    await viewer.emulateMedia({ colorScheme })
    const dark = colorScheme === 'dark'
    assert.equal(await viewer.locator('html').evaluate(el => getComputedStyle(el).backgroundColor),
      dark ? 'rgb(22, 23, 25)' : 'rgb(255, 255, 255)')
    assert.equal(await scan(viewer) === invitation, true, 'Switching themes must preserve the pairing code')
  }
  if (forceRelay) {
    phone = await page(mobile,phoneOptions,'phone')
    await phone.goto(invitation)
    await phone.locator('#action').tap()
    await viewer.locator('body.live #status[data-kind=live]').waitFor({state:'attached',timeout:30000})
    await live('Relay video')
    const route = await viewer.evaluate(async () => {
      const stats = await window.testPeer.getStats()
      const reports = [...stats.values()]
      const pair = stats.get(reports.find(s=>s.type==='transport')?.selectedCandidatePairId) ||
        reports.find(s=>s.type==='candidate-pair' && s.nominated && s.state==='succeeded')
      return stats.get(pair.localCandidateId).candidateType
    })
    assert.equal(route,'relay')
    await viewer.locator('#messageInput').fill('Relay test')
    await viewer.locator('#messageInput').press('Enter')
    await phone.locator('#messageText').filter({hasText:'Relay test'}).waitFor()
    await unpair(viewer)
    await phone.getByRole('button', {name:'Scan QR code'}).waitFor()
    assert.deepEqual(errors,[])
    console.log('Selected relay confirmed, message received and pair removed')
  } else {
  assert(await viewer.locator('#addHome').isHidden())
  await viewer.screenshot({path:out+'screen.png'})
  await checkDesktopType()
  await testDesktopHelp()
  console.log('QR decoded, both guides, keyboard switching and focus return verified')
  phone = await page(mobile, phoneOptions,'phone')
  await phone.goto(invitation)
  await brand(phone)
  await visible(phone,'Use this camera?')
  await monitorReader()
  assert(await phone.locator('#addHome').isHidden())
  if (!safari) await phone.screenshot({path:out+'consent.png', scale:'css'})
  if (safari) assert(await phone.evaluate(() => navigator.mediaDevices.getUserMedia.name === 'fakeCamera'))
  if (!safari) await phone.evaluate(() => {
    const media = navigator.mediaDevices
    media.getUserMedia = () => {
      delete media.getUserMedia
      return Promise.reject(new DOMException('Test denial', 'NotAllowedError'))
    }
  })
  await phone.locator('#action').tap()
  if (!safari) {
    await visible(phone, 'Allow camera access')
    await visible(viewer, 'Check your phone')
    assert(await viewer.locator('video').evaluate(v => !v.srcObject))
    await phone.locator('#action').tap()
    console.log('camera denial and retry')
  }
  await live('paired')
  assert(await phone.locator('#addHome').isHidden())
  assert.equal(phone.url(),url)
  if (!safari) await phone.screenshot({path:out+'camera.png', scale:'css'})
  await viewer.screenshot({path:out+'stream.png'})
  await viewer.mouse.move(80,80)
  await viewer.locator('#full').click()
  await viewer.waitForFunction(() => document.fullscreenElement !== null)
  await viewer.locator('#full').click()
  await viewer.waitForFunction(() => document.fullscreenElement === null)
  console.log('full screen toggled')
  const replay = await page(browser,{...devices['iPhone 13']},'replay')
  await replay.goto(invitation)
  await replay.locator('#action').tap()
  await visible(replay,'Code expired')
  await replay.close()
  console.log('rejected used QR')
  if (process.argv.includes('--soak')) {
    await phone.waitForTimeout(10000)
    console.log('sender dimensions', await phone.locator('video').evaluate(v => [v.videoWidth, v.videoHeight]))
  }
  await live('original feed still live')
  await testFrames()
  await testMessages()
  await testMicrophone()
  const draft = viewer.locator('#messageInput')
  const sendButton = viewer.locator('#sendMessage')
  await draft.fill('Unsent draft')
  await viewer.locator('#freeze').click()
  await phone.locator('#stop').tap()
  await visible(viewer,'Camera stopped')
  await checkViewerLogo(landingBounds)
  assert(await viewer.locator('#status').isHidden())
  assert.equal(await sendButton.innerText(), '')
  assert(await sendButton.locator('svg').isVisible())
  await checkDesktopType()
  await testDesktopHelp()
  await checkDesktopFooter(viewer, true)
  const help = viewer.locator('footer').getByRole('button', { name:'Help' })
  await help.press('Enter')
  await viewer.getByRole('button', { name:'Manage pairing' }).click()
  await viewer.getByRole('dialog', { name:'Paired devices' }).waitFor()
  assert(await viewer.locator('#helpBanner').isHidden())
  assert(await viewer.locator('#forget').isVisible())
  await viewer.keyboard.press('Escape')
  assert(await help.evaluate(el => el === document.activeElement))
  assert(await phone.locator('#keepAwake').isHidden())
  // The headless Chromium shell denies screen wake locks by default.
  const cdp = await viewer.context().newCDPSession(viewer)
  const { targetInfo: { browserContextId } } = await cdp.send('Target.getTargetInfo')
  const permission = { browserContextId, origin:new URL(url).origin, permission:{ name:'screen-wake-lock' } }
  await cdp.send('Browser.setPermission', { ...permission, setting:'granted' })
  const keepAwake = await checkWakeFooter()
  assert.equal(await keepAwake.getAttribute('aria-checked'), 'false')
  await keepAwake.press('Space')
  assert.equal(await keepAwake.getAttribute('aria-checked'), 'true')
  assert(await phone.locator('#phoneMessage').isHidden() && await viewer.locator('#messageForm').isVisible())
  assert(await viewer.locator('#still').isHidden() && await viewer.locator('#freeze').isHidden())
  assert.equal(await draft.inputValue(),'Unsent draft')
  await draft.fill('After reconnect')
  await draft.press('Enter')
  assert(await sendButton.isDisabled())
  assert.equal(await draft.inputValue(),'After reconnect')
  await viewer.screenshot({path:out+'draft.png'})
  assert.equal(await phone.locator('#readAloud').getAttribute('aria-pressed'), 'false')
  assert(await phone.locator('#reader').evaluate(a => a.paused && !a.hasAttribute('src')))
  assert(await phone.evaluate(() => !navigator.audioSession || navigator.audioSession.type === 'auto'))
  await phone.evaluate(() => { delete AudioBufferSourceNode.prototype.connect })
  assert(await phone.evaluate(()=>window.testMic.readyState === 'ended'))
  assert(await viewer.locator('#speaker').evaluate(a=>!a.srcObject))
  assert(await phone.locator('#mic').isHidden())
  assert(await viewer.locator('#addHome').isHidden())
  await shortcut(phone)
  assert(await phone.locator('video').evaluate(v=>!v.srcObject))
  if (safari) assert(await phone.evaluate(() => navigator.mediaDevices.getUserMedia.name === 'fakeCamera'))
  await phone.locator('#action').tap()
  await live('resumed')
  assert(await phone.locator('#readAloud').isHidden())
  if (safari) await phone.locator('#reader').evaluate(a => {
    // Simulate an iPhone that only allows Web Audio while capturing.
    a.play = () => {
      delete a.play
      return Promise.reject(new DOMException('Playback blocked','NotAllowedError'))
    }
    const connect = AudioBufferSourceNode.prototype.connect
    AudioBufferSourceNode.prototype.connect = function(dest) {
      const ctx = this.context
      const analyser = window.capturedSpeech = ctx.createAnalyser()
      analyser.connect(ctx.createMediaStreamDestination())
      window.captureContext = ctx
      return connect.call(this, analyser)
    }
  })
  await viewer.waitForFunction(() => !document.querySelector('#sendMessage').disabled)
  assert.equal(await draft.inputValue(),'After reconnect')
  assert(await phone.locator('#phoneMessage').isHidden())
  await viewer.locator('#messageInput').press('Enter')
  assert.equal(await draft.inputValue(),'')
  assert(await viewer.evaluate(() => !Object.keys(sessionStorage).some(k => k.startsWith('ok.new.draft.'))))
  await phone.locator('#messageText').filter({hasText:'After reconnect'}).waitFor()
  assert.equal(await phone.locator('#readAloud').getAttribute('aria-pressed'), 'true')
  if (safari) {
    await phone.waitForFunction(() => {
      if (!window.capturedSpeech) return false
      const samples = new Float32Array(window.capturedSpeech.fftSize)
      window.capturedSpeech.getFloatTimeDomainData(samples)
      return samples.some(s => Math.abs(s) > 0.01)
    })
    await phone.evaluate(() => { delete AudioBufferSourceNode.prototype.connect })
    await viewer.locator('#messageReceipt').filter({hasText:'Read aloud'}).waitFor()
    await phone.locator('#readAloud').tap()
    await phone.waitForFunction(() => window.captureContext.state === 'closed')
    console.log('Automatic playback after reconnect with media element blocked verified')
  } else await viewer.locator('#messageReceipt').filter({hasText:'Read aloud'}).waitFor({timeout:30000})
  await phone.evaluate(() => { clearInterval(window.sampleTimer); return window.readerContext.close() })
  await phone.getByRole('button',{name:'Unmute',exact:true}).waitFor()
  assert(await viewer.locator('#sound').isHidden())
  await testLatePermission()
  await phone.locator('#flip').tap()
  await live('camera restarted after Flip')
  const oldPhone = await phone.context().storageState()
  const oldScreen = await viewer.context().storageState()
  await phone.close()
  await visible(viewer,'Phone paired')
  await checkViewerLogo(landingBounds)
  await checkDesktopType()
  await checkDesktopFooter(viewer, true)
  assert(await viewer.locator('#status').isHidden())
  const pairedButton = viewer.getByRole('button', {name:'Paired', exact:true})
  await pairedButton.press('Enter')
  await viewer.getByRole('dialog', {name:'Paired devices'}).waitFor()
  await viewer.keyboard.press('Escape')
  assert(await pairedButton.evaluate(el => el === document.activeElement))
  await checkWakeFooter()
  assert.equal(await keepAwake.getAttribute('aria-checked'), 'true')
  await viewer.addInitScript(() => {
    const request = navigator.wakeLock.request.bind(navigator.wakeLock)
    navigator.wakeLock.request = async type => window.testLock = await request(type)
  })
  assert(await draft.isVisible() && await sendButton.isDisabled())
  await draft.fill('Offline draft')
  await viewer.reload()
  await visible(viewer,'Phone paired')
  await viewer.waitForFunction(() => window.testLock?.type === 'screen' && !window.testLock.released)
  assert.equal(await keepAwake.getAttribute('aria-checked'), 'true')
  await keepAwake.click()
  await viewer.waitForFunction(() => window.testLock.released)
  await cdp.send('Browser.setPermission', { ...permission, setting:'denied' })
  await keepAwake.click()
  await viewer.locator('#wakeNote').filter({hasText:'power settings'}).waitFor()
  assert.equal(await keepAwake.getAttribute('aria-checked'), 'false')
  await cdp.detach()
  console.log('Keep awake default, keyboard, reload, release and denial verified')
  assert.equal(await draft.inputValue(),'Offline draft')
  assert(await sendButton.isDisabled())
  assert.equal(await viewer.locator('#detail').textContent(), 'Open the website on your phone to start streaming or connect a new phone.')
  await viewer.screenshot({path:out+'idle.png'})
  await viewer.getByRole('button', {name:'connect a new phone'}).click()
  await viewer.locator('#forget').waitFor()
  await viewer.locator('#close').click()
  console.log('paired idle message, change-phone confirmation and cancel')
  await viewer.close()
  phone = await page(mobile,{...phoneOptions, storageState:oldPhone},'phone-reopened')
  await phone.goto(url)
  await visible(phone,'Computer paired')
  assert(await phone.locator('#keepAwake').isHidden())
  if (!safari) await phone.screenshot({path:out+'phone-idle.png',scale:'css'})
  await shortcut(phone)
  console.log(safari ? 'iPhone' : 'Android', 'shortcut help while stopped and waiting')
  assert(await phone.locator('video').evaluate(v=>!v.srcObject))
  viewer = await page(browser,{storageState:oldScreen},'screen-reopened')
  await viewer.goto(url)
  await live('reopened both browsers without QR')
  await viewer.reload()
  await live('reloaded screen')
  if (!safari) {
    // A failed preload should stay silent and retry on the first message.
    await phone.context().route(url + 'voice-worker.js', route => route.fulfill({ status: 503 }), { times: 1 })
  }
  await phone.reload()
  await live('reloaded phone')
  if (!safari) {
    assert(await phone.locator('#speechNotice').isHidden())
    assert(!phone.workers().some(w => w.url() === url + 'voice-worker.js'))
    await viewer.locator('#messageInput').fill('Move closer.')
    await viewer.locator('#messageInput').press('Enter')
    await viewer.locator('#messageReceipt').filter({hasText:'Read aloud'}).waitFor()
    assert(phone.workers().some(w => w.url() === url + 'voice-worker.js'))
    console.log('Pico recovered after a failed preload')
  }
  await viewer.locator('#messageInput').fill('Clear on unpair')
  await unpair(viewer)
  await phone.getByRole('button', {name:'Scan QR code'}).waitFor()
  await phone.locator('#addHome').waitFor()
  assert.notEqual(await scan(viewer),invitation)
  assert(await viewer.locator('#messageForm').isHidden())
  assert(await viewer.evaluate(() => !Object.keys(sessionStorage).some(k => k.startsWith('ok.new.draft.'))))
  console.log('Draft recovery, send gating, playback receipts, and unpair cleanup verified')
  assert.equal((await phone.context().storageState()).origins.length,0)
  await scanWithPhone()
  await phone.locator('#stop').tap()
  await visible(viewer,'Camera stopped')
  await phone.addInitScript(() => {
    window.cameraRequests = 0
    const request = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      configurable:true, value:opts=>{ window.cameraRequests++; return request(opts) }
    })
  })
  await phone.reload()
  await phone.getByRole('button',{name:'Start camera'}).waitFor()
  await viewer.reload()
  await visible(viewer,'Camera stopped')
  assert(await phone.locator('#video').evaluate(v=>!v.srcObject && window.cameraRequests===0))
  await phone.locator('#action').tap()
  await live('Stop survived both reloads with no camera request, explicit Start resumed')
  await phone.reload()
  await live('phone reconnected after in-page scan')
  if (safari) await testHomeScreen()
  else await unpair(viewer)
  await phone.getByRole('button', {name:'Scan QR code'}).waitFor()
  assert.deepEqual(errors,[])
  console.log('unpaired both browsers, fresh QR, no page errors')
  }
} catch(e) {
  for(const p of [phone,viewer]) if (p && !p.isClosed()) {
    console.error((await p.locator('body').innerText()).slice(0,350))
    await p.screenshot({path:out+(p===phone?'failphone':'failscreen')+'.png'})
  }
  console.error(e.message.split('#')[0], e.stack?.match(/smoke\.mjs:\d+:\d+/)?.[0] || '')
  process.exitCode = 1
} finally {
  await browser.close()
  if(safari) await mobile.close()
}

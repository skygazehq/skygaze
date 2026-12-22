// The remote video keeps playing behind a single, in-memory frame.
export function frameControls(video) {
  const $ = id => document.getElementById(id)
  const panel = $('inspection')
  const canvas = $('still')
  const toggle = $('freeze')
  const fit = $('fit')
  const plus = $('zoomIn')
  const minus = $('zoomOut')
  const levels = [1, 1.5, 2, 3, 4, 6, 8]
  let step = 0, x = 0, y = 0, drag

  function draw() {
    if (panel.hidden) return
    const w = panel.clientWidth, h = panel.clientHeight
    const scale = levels[step]
    // Match object-fit:contain, including letterboxing for portrait cameras.
    const ratio = Math.min(w / canvas.width, h / canvas.height) * scale
    const bound = (n, excess) => Math.sign(n) * Math.min(Math.abs(n), Math.max(0, excess / 2))
    x = bound(x, canvas.width * ratio - w)
    y = bound(y, canvas.height * ratio - h)
    canvas.style.transform = `translate(${x}px,${y}px) scale(${scale})`
    canvas.classList.toggle('zoomed', step > 0)
    fit.textContent = scale + '×'
    minus.disabled = !step
    plus.disabled = step === levels.length - 1
  }

  function zoom(next, focusX = 0, focusY = 0) {
    next = Math.max(0, Math.min(levels.length - 1, next))
    const factor = levels[next] / levels[step]
    x = focusX + (x - focusX) * factor
    y = focusY + (y - focusY) * factor
    step = next
    draw()
  }
  plus.onclick = () => zoom(step + 1)
  minus.onclick = () => zoom(step - 1)
  fit.onclick = () => zoom(0)
  canvas.onwheel = event => {
    if (event.ctrlKey || !event.deltaY) return
    event.preventDefault()
    const rect = panel.getBoundingClientRect()
    zoom(step - Math.sign(event.deltaY), event.clientX - rect.left - rect.width / 2,
      event.clientY - rect.top - rect.height / 2)
  }
  canvas.onpointerdown = event => {
    if (!step || event.button !== 0 || !event.isPrimary) return
    canvas.setPointerCapture(event.pointerId)
    drag = { id: event.pointerId, x: event.clientX - x, y: event.clientY - y }
  }
  canvas.onpointermove = event => {
    if (drag?.id !== event.pointerId) return
    x = event.clientX - drag.x
    y = event.clientY - drag.y
    draw()
  }
  canvas.onlostpointercapture = () => { drag = null }
  canvas.onkeydown = event => {
    const keys = { ArrowLeft: [50, 0], ArrowRight: [-50, 0], ArrowUp: [0, 50], ArrowDown: [0, -50] }
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (event.key === '+' || event.key === '=') zoom(step + 1)
    else if (event.key === '-') zoom(step - 1)
    else if (event.key === '0') zoom(0)
    else if (Object.hasOwn(keys, event.key)) {
      const [dx, dy] = keys[event.key]
      x += dx
      y += dy
      draw()
    } else return
    event.preventDefault()
  }
  new ResizeObserver(draw).observe(panel)

  function freeze(on) {
    if (on) {
      if (!video.videoWidth || video.readyState < 2) return
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      canvas.getContext('2d').drawImage(video, 0, 0)
    } else {
      canvas.width = canvas.height = 0
      drag = null
    }
    panel.hidden = !on
    step = x = y = 0
    toggle.querySelector('span').textContent = on ? 'Resume' : 'Freeze'
    toggle.title = on ? 'Resume live video' : 'Freeze frame'
    toggle.setAttribute('aria-label', toggle.title)
    if (on) {
      draw()
      canvas.focus({ preventScroll: true })
    }
  }
  toggle.onclick = () => freeze(panel.hidden)
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden && !$('info').open) {
      freeze(false)
      toggle.focus()
    }
  })

  function available() {
    toggle.disabled = video.readyState < 2 || !video.videoWidth
  }
  video.addEventListener('loadeddata', available)
  video.addEventListener('playing', available)
  video.addEventListener('emptied', available)
  return { show(viewer) {
    if (!panel.hidden) freeze(false)
    toggle.hidden = !viewer
    available()
  } }
}

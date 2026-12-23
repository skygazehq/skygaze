// Preserve the artwork's original coordinates, isolating its SVG and styles
// from the app's icon rules. Only mount it on the first visit to Help.
const qrPath = 'M0 0h7v1h-7zM9 0h1v1h-1zM14 0h1v1h-1zM18 0h7v1h-7zM0 1h1v1h-1zM6 1h1v1h-1zM11 1h1v1h-1zM13 1h2v1h-2zM16 1h1v1h-1zM18 1h1v1h-1zM24 1h1v1h-1zM0 2h1v1h-1zM2 2h3v1h-3zM6 2h1v1h-1zM9 2h1v1h-1zM12 2h2v1h-2zM16 2h1v1h-1zM18 2h1v1h-1zM20 2h3v1h-3zM24 2h1v1h-1zM0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM8 3h2v1h-2zM12 3h1v1h-1zM18 3h1v1h-1zM20 3h3v1h-3zM24 3h1v1h-1zM0 4h1v1h-1zM2 4h3v1h-3zM6 4h1v1h-1zM11 4h4v1h-4zM18 4h1v1h-1zM20 4h3v1h-3zM24 4h1v1h-1zM0 5h1v1h-1zM6 5h1v1h-1zM8 5h2v1h-2zM11 5h2v1h-2zM18 5h1v1h-1zM24 5h1v1h-1zM0 6h7v1h-7zM8 6h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM16 6h1v1h-1zM18 6h7v1h-7zM8 7h1v1h-1zM10 7h2v1h-2zM15 7h2v1h-2zM1 8h2v1h-2zM6 8h1v1h-1zM13 8h2v1h-2zM16 8h1v1h-1zM18 8h2v1h-2zM21 8h1v1h-1zM0 9h1v1h-1zM2 9h1v1h-1zM4 9h1v1h-1zM7 9h2v1h-2zM10 9h1v1h-1zM12 9h2v1h-2zM15 9h1v1h-1zM18 9h2v1h-2zM21 9h1v1h-1zM23 9h2v1h-2zM3 10h5v1h-5zM9 10h1v1h-1zM12 10h1v1h-1zM15 10h1v1h-1zM17 10h1v1h-1zM21 10h2v1h-2zM24 10h1v1h-1zM0 11h4v1h-4zM7 11h1v1h-1zM9 11h1v1h-1zM11 11h1v1h-1zM13 11h1v1h-1zM16 11h3v1h-3zM21 11h1v1h-1zM0 12h1v1h-1zM5 12h2v1h-2zM8 12h1v1h-1zM10 12h1v1h-1zM13 12h1v1h-1zM15 12h2v1h-2zM18 12h1v1h-1zM24 12h1v1h-1zM5 13h1v1h-1zM9 13h2v1h-2zM12 13h1v1h-1zM15 13h5v1h-5zM23 13h2v1h-2zM0 14h9v1h-9zM10 14h2v1h-2zM15 14h3v1h-3zM21 14h2v1h-2zM24 14h1v1h-1zM2 15h1v1h-1zM7 15h4v1h-4zM12 15h1v1h-1zM14 15h2v1h-2zM17 15h1v1h-1zM19 15h3v1h-3zM0 16h3v1h-3zM6 16h1v1h-1zM8 16h1v1h-1zM12 16h1v1h-1zM16 16h5v1h-5zM23 16h1v1h-1zM8 17h1v1h-1zM10 17h7v1h-7zM20 17h1v1h-1zM24 17h1v1h-1zM0 18h7v1h-7zM9 18h2v1h-2zM14 18h1v1h-1zM16 18h1v1h-1zM18 18h1v1h-1zM20 18h1v1h-1zM24 18h1v1h-1zM0 19h1v1h-1zM6 19h1v1h-1zM10 19h2v1h-2zM14 19h3v1h-3zM20 19h1v1h-1zM24 19h1v1h-1zM0 20h1v1h-1zM2 20h3v1h-3zM6 20h1v1h-1zM9 20h1v1h-1zM14 20h7v1h-7zM23 20h2v1h-2zM0 21h1v1h-1zM2 21h3v1h-3zM6 21h1v1h-1zM11 21h1v1h-1zM14 21h2v1h-2zM17 21h1v1h-1zM20 21h1v1h-1zM22 21h2v1h-2zM0 22h1v1h-1zM2 22h3v1h-3zM6 22h1v1h-1zM8 22h1v1h-1zM10 22h1v1h-1zM12 22h6v1h-6zM19 22h3v1h-3zM23 22h2v1h-2zM0 23h1v1h-1zM6 23h1v1h-1zM8 23h1v1h-1zM11 23h1v1h-1zM16 23h2v1h-2zM19 23h2v1h-2zM0 24h7v1h-7zM11 24h1v1h-1zM13 24h1v1h-1zM16 24h1v1h-1zM21 24h1v1h-1zM24 24h1v1h-1z'
const artwork = `
<link rel="stylesheet" href="/help-banner.css">
<div hidden role="img" aria-label="A laptop shows the Skygaze page with a QR code. A phone scans it and the two connect. The phone then films a desk. The arrow from the Skygaze eye carries the live picture from the phone to a laptop. The laptop's cursor types I can see the green paper on your desk, and it appears on the phone. Then the laptop's own cursor spots each object and checks it off in a note." class="scene">

<div data-k="glow" class="glow"><div data-k="halo" class="halo"></div></div>
<div data-k="pho" class="phone">
<div class="phone-screen">
<svg aria-hidden="true" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" class="phone-feed">
<g data-k="cam1">
<path d="M-400-400H1000V800H-400Z" fill="#e8e6e4"></path><path d="M-400 262L190 446L60 800H-400Z" fill="#6e4d35"></path><path d="M-400 252L196 438L190 446L-400 262Z" fill="#c4c0bc"></path>
<g transform="translate(215 24) rotate(9)"><rect x="3" y="7" width="250" height="92" rx="9" opacity=".16"></rect><rect width="250" height="92" rx="9" fill="#cfd2d7"></rect><path d="M8 14H243M8 30.5H243M8 47H243M8 63.500H243" stroke="#fcfcfd" stroke-width="13" stroke-dasharray="13.4 3.2" fill="none"></path><path d="M8 79.500H60M66 79.500H168M174 79.500H243" stroke="#fcfcfd" stroke-width="12" fill="none"></path></g>
<g transform="translate(492 108) rotate(4)"><rect x="3" y="7" width="50" height="84" rx="25" opacity=".16"></rect><rect width="50" height="84" rx="25" fill="#fafbfc" stroke="#cdd1d6" stroke-width="1.5"></rect></g>
<path d="M153 139L395 175L363 359L95 303Z" opacity=".16"></path><path d="M150 132L392 168L360 352L92 296Z" fill="#2f9a5f"></path>
<g transform="translate(262 205) rotate(50)"><rect x="4" y="-4" width="116" height="16" rx="7" opacity=".25"></rect><rect x="40" y="-7" width="70" height="14" fill="#c9cdd2"></rect><path d="M54 0H94" stroke="#2a2a2c" stroke-width="5"></path><rect y="-8" width="46" height="16" rx="5" fill="#1b1b1d"></rect><rect x="104" y="-6" width="15" height="12" rx="4" fill="#1b1b1d"></rect></g>
<g transform="translate(290 178) rotate(55)"><rect x="3" y="-1" width="132" height="9" opacity=".25"></rect><rect y="-5" width="12" height="10" rx="3" fill="#e6a39b"></rect><rect x="9" y="-5" width="12" height="10" fill="#c3c7cc"></rect><rect x="21" y="-5" width="100" height="10" fill="#eda42f"></rect><rect x="21" y="1.500" width="100" height="3.500" fill="#c97f18"></rect><path d="M121-5L141 0L121 5Z" fill="#efd3a8"></path><path d="M135-1.500L141 0L135 1.500Z" fill="#333333"></path></g>
</g></svg>
<svg data-k="scan" aria-hidden="true" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" class="scan">
<g data-k="cam3"><path d="M-900-500H1300V900H-900Z" fill="#d3d0cc"></path><path d="M-900 330H1300V900H-900Z" fill="#8a6a50"></path><rect x="-8" y="-60" width="900" height="560" rx="26" fill="#08090a"></rect><rect x="8" y="-44" width="868" height="528" rx="14" class="scan-desk"></rect>
<rect x="44" y="4" width="512" height="382" rx="18" class="scan-window" stroke-width="1.5"></rect><path d="M44 44V22A18 18 0 0 1 62 4H538A18 18 0 0 1 556 22V44Z" class="scan-bar"></path><circle cx="68" cy="24" r="7" fill="#ed6a5e"></circle><circle cx="93" cy="24" r="7" fill="#f4bf4f"></circle><circle cx="118" cy="24" r="7" fill="#61c554"></circle>
<g transform="translate(256 62) scale(.172)"><path d="M0 193C49.6 78 145.7 0 256 0S462.4 78 512 193C462.4 308 366.3 386 256 386S49.6 308 0 193Z" fill="#ffffff" class="edge" stroke-width="5"></path><circle cx="256" cy="193" r="147" fill="#6fa9f9"></circle><path transform="scale(.5)" d="M439 239L665 331A56 56 0 0 1 664 436L614 455A56 56 0 0 0 582 488L562 539A56 56 0 0 1 458 537L366 312A56 56 0 0 1 439 239Z" fill="#292929"></path></g><rect x="205" y="146" width="190" height="190" rx="20" fill="#ffffff" class="scan-border" stroke-width="1.5"></rect><g transform="translate(222 163) scale(6.2400)" shape-rendering="crispEdges"><path fill="#14181f" d="${qrPath}"></path></g>
<g data-k="brk" fill="none" stroke="#2f86ff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M193 172V152A18 18 0 0 1 211 134H231M369 134H389A18 18 0 0 1 407 152V172M407 310V330A18 18 0 0 1 389 348H369M231 348H211A18 18 0 0 1 193 330V310"></path></g></g></svg>
<div data-k="flash" class="flash"></div>
</div>
<div data-k="ban" class="phone-message">I can see the green paper on your desk</div>
<div class="camera"></div>
</div>

<div data-k="lap" class="laptop">
<div class="bezel"></div>
<div class="display"></div>
<div class="notch"></div>
<div class="base"></div>
<div class="groove"></div>
<div data-k="a0" class="start-point"></div>
<div data-k="page" class="window pair-page">
<div class="titlebar"><span class="red"></span><span class="amber"></span><span class="green"></span></div>
<div data-k="pe" class="eye-point"></div>
<div data-k="qr" class="qr"><svg aria-hidden="true" viewBox="0 0 25 25" shape-rendering="crispEdges" class="qr-code"><path fill="#14181f" d="${qrPath}"></path></svg></div>
<svg data-k="spin" aria-hidden="true" viewBox="-12 -12 24 24" class="spinner"><g fill="none" stroke-width="2.4" stroke-linecap="round" class="spokes"><path d="M0-5.500V-9.500" transform="rotate(0)" opacity="0.20"></path><path d="M0-5.500V-9.500" transform="rotate(45)" opacity="0.31"></path><path d="M0-5.500V-9.500" transform="rotate(90)" opacity="0.43"></path><path d="M0-5.500V-9.500" transform="rotate(135)" opacity="0.54"></path><path d="M0-5.500V-9.500" transform="rotate(180)" opacity="0.66"></path><path d="M0-5.500V-9.500" transform="rotate(225)" opacity="0.77"></path><path d="M0-5.500V-9.500" transform="rotate(270)" opacity="0.89"></path><path d="M0-5.500V-9.500" transform="rotate(315)" opacity="1.00"></path></g></svg>
</div>
<div data-k="win" class="window">
<div class="titlebar"><span class="red"></span><span class="amber"></span><span class="green"></span></div>
<svg aria-hidden="true" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" class="desktop-feed">
<g data-k="cam2">
<path d="M-400-400H1000V800H-400Z" fill="#e8e6e4"></path><path d="M-400 262L190 446L60 800H-400Z" fill="#6e4d35"></path><path d="M-400 252L196 438L190 446L-400 262Z" fill="#c4c0bc"></path>
<g transform="translate(215 24) rotate(9)"><rect x="3" y="7" width="250" height="92" rx="9" opacity=".16"></rect><rect width="250" height="92" rx="9" fill="#cfd2d7"></rect><path d="M8 14H243M8 30.5H243M8 47H243M8 63.500H243" stroke="#fcfcfd" stroke-width="13" stroke-dasharray="13.4 3.2" fill="none"></path><path d="M8 79.500H60M66 79.500H168M174 79.500H243" stroke="#fcfcfd" stroke-width="12" fill="none"></path></g>
<g transform="translate(492 108) rotate(4)"><rect x="3" y="7" width="50" height="84" rx="25" opacity=".16"></rect><rect width="50" height="84" rx="25" fill="#fafbfc" stroke="#cdd1d6" stroke-width="1.5"></rect></g>
<path d="M153 139L395 175L363 359L95 303Z" opacity=".16"></path><path d="M150 132L392 168L360 352L92 296Z" fill="#2f9a5f"></path>
<g transform="translate(262 205) rotate(50)"><rect x="4" y="-4" width="116" height="16" rx="7" opacity=".25"></rect><rect x="40" y="-7" width="70" height="14" fill="#c9cdd2"></rect><path d="M54 0H94" stroke="#2a2a2c" stroke-width="5"></path><rect y="-8" width="46" height="16" rx="5" fill="#1b1b1d"></rect><rect x="104" y="-6" width="15" height="12" rx="4" fill="#1b1b1d"></rect></g>
<g transform="translate(290 178) rotate(55)"><rect x="3" y="-1" width="132" height="9" opacity=".25"></rect><rect y="-5" width="12" height="10" rx="3" fill="#e6a39b"></rect><rect x="9" y="-5" width="12" height="10" fill="#c3c7cc"></rect><rect x="21" y="-5" width="100" height="10" fill="#eda42f"></rect><rect x="21" y="1.500" width="100" height="3.500" fill="#c97f18"></rect><path d="M121-5L141 0L121 5Z" fill="#efd3a8"></path><path d="M135-1.500L141 0L135 1.500Z" fill="#333333"></path></g>
<g fill="none" stroke="#2f86ff" stroke-width="6" stroke-linejoin="round">
<rect data-k="o1" stroke="#ffffff" transform="translate(262 205) rotate(50)" x="-11" y="-18" width="141" height="36" rx="18" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"></rect>
<rect data-k="o2" stroke="#ffffff" transform="translate(290 178) rotate(55)" x="-11" y="-15" width="164" height="30" rx="15" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"></rect>
<path data-k="o3" d="M142 122L403 161L368 363L82 303Z" pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="1"></path></g>
<circle data-k="a1" cx="330" cy="287" r="1" fill="none"></circle><circle data-k="a2" cx="364" cy="284" r="1" fill="none"></circle><circle data-k="a3" cx="172" cy="250" r="1" fill="none"></circle>
</g></svg>
<div data-k="gw" class="grab-point"></div>
<div data-k="cap" class="caption"><div class="message"><div data-k="l1" class="typed">I can see the green paper on your desk</div><div data-k="caret" class="caret"></div></div></div>
</div>
</div>

<div data-k="note" class="notes">
<div class="notes-bar"><span class="close"></span><span class="minimize"></span><span class="maximize"></span><span class="notes-label">Notes</span></div>
<div class="checklist">
<div class="title">On my desk</div>
<div class="row"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10" class="checkbox" stroke-width="2"></circle><g data-k="c1" class="checkmark"><circle cx="12" cy="12" r="11" fill="#2f86ff"></circle><path d="M7.500 12.400L10.700 15.500L16.500 9" stroke="#ffffff" stroke-width="2.4"></path></g></svg>Marker</div>
<div class="row"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10" class="checkbox" stroke-width="2"></circle><g data-k="c2" class="checkmark"><circle cx="12" cy="12" r="11" fill="#2f86ff"></circle><path d="M7.500 12.400L10.700 15.500L16.500 9" stroke="#ffffff" stroke-width="2.4"></path></g></svg>Pencil</div>
<div class="row"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10" class="checkbox" stroke-width="2"></circle><g data-k="c3" class="checkmark"><circle cx="12" cy="12" r="11" fill="#2f86ff"></circle><path d="M7.500 12.400L10.700 15.500L16.500 9" stroke="#ffffff" stroke-width="2.4"></path></g></svg>Green paper</div>
</div>
</div>

<div data-k="eye" class="eye">
<svg aria-hidden="true" viewBox="0 0 512 386" class="eyelid">
<defs><clipPath id="skLid"><path data-k="lidc" d="M0 193C54 67 152 0 256 0S458 67 512 193C458 319 360 386 256 386S54 319 0 193Z"></path></clipPath><linearGradient id="skIris" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#86d8fd"></stop><stop offset="1" stop-color="#5e8df6"></stop></linearGradient><radialGradient id="skRim"><stop offset=".8" stop-color="#ffffff" stop-opacity="0"></stop><stop offset="1" stop-color="#ffffff" stop-opacity=".26"></stop></radialGradient></defs>
<path data-k="lid" d="M0 193C54 67 152 0 256 0S458 67 512 193C458 319 360 386 256 386S54 319 0 193Z" fill="#ffffff" class="edge" stroke-width="3"></path>
<g clip-path="url(#skLid)"><g data-k="iris"><circle cx="256" cy="193" r="147" fill="url(#skIris)"></circle><circle cx="256" cy="193" r="147" fill="url(#skRim)"></circle></g></g>
</svg>
</div>

<svg data-k="mac" aria-hidden="true" viewBox="340 215 380 380" class="cursor"><path d="M439 239L665 331A56 56 0 0 1 664 436L614 455A56 56 0 0 0 582 488L562 539A56 56 0 0 1 458 537L366 312A56 56 0 0 1 439 239Z" fill="#292929"></path></svg>

<svg data-k="cur" aria-hidden="true" viewBox="340 215 380 380" class="cursor"><path d="M439 239L665 331A56 56 0 0 1 664 436L614 455A56 56 0 0 0 582 488L562 539A56 56 0 0 1 458 537L366 312A56 56 0 0 1 439 239Z" data-k="curp" fill="#292929" stroke="#ffffff" stroke-width="34" stroke-linejoin="round" paint-order="stroke" stroke-opacity="0"></path></svg>
</div>
`

export function playHelpBanner(host) {
  const root = host.shadowRoot || host.attachShadow({mode: 'open'})
  if (!root.firstChild) root.innerHTML = artwork
  const sheet = root.querySelector('link')
  const scene = root.querySelector('.scene')
  const draw = makeRenderer(scene)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let raf

  function fit() {
    scene.style.transform = 'scale(' + host.getBoundingClientRect().width / 1280 + ')'
  }
  const resize = new ResizeObserver(fit)
  function play() {
    cancelAnimationFrame(raf)
    if (reduced.matches) return draw(16.05)
    const start = performance.now()
    function tick(now) {
      draw(((now - start) / 1000) % 19.2)
      raf = requestAnimationFrame(tick)
    }
    draw(0)
    raf = requestAnimationFrame(tick)
  }
  function start() {
    scene.hidden = false
    fit()
    resize.observe(host)
    reduced.addEventListener('change', play)
    play()
  }
  if (sheet.sheet) start()
  else sheet.addEventListener('load', start, {once:true})

  return () => {
    sheet.removeEventListener('load', start)
    cancelAnimationFrame(raf)
    reduced.removeEventListener('change', play)
    resize.disconnect()
    scene.hidden = true
  }
}

function makeRenderer(el) {
  const k = Object.fromEntries([...el.querySelectorAll('[data-k]')].map(n => [n.dataset.k, n]))
  let cw
  // two pauses in the main clock: the grab (2.3 s to 3.5 s) and the caption (5.2 s to 10 s)
  return function frame(clock) {
    // the scan plays first; the hand-off follows from 4.15 s, then the rest
    const now = clock < 4.15 ? Math.min(clock, 2.3) : clock < 6.25 ? clock - 1.85 : clock - 1.15;
    const t = now < 2.3 ? now : now < 3.5 ? 2.3 : now < 5.2 ? now - 1.2 : now < 10 ? 4 : now - 6;
    const W = Math.PI * 2;
    const clamp = (x) => Math.max(0, Math.min(1, x));
    const seg = (a, b) => clamp((t - a) / (b - a));
    const io = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    const out = (x) => 1 - Math.pow(1 - x, 4);
    const back = (x) => x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.3 * Math.pow(x - 1, 3) + 1.3 * Math.pow(x - 1, 2);
    const mix = (a, b, u) => a + (b - a) * u;
    const osc = (n, ph) => Math.sin(W * (clock * n / 19.2 + ph));
    const rn = (a, b) => clamp((clock - a) / (b - a));
    const sg = (a, b) => clamp((now - a) / (b - a));
    const set = (n, tr, op) => { n.style.transform = tr; if (op !== undefined) n.style.opacity = op; };

    // devices drift in, float, then leave
    const pIn = out(rn(1.1, 2.45)), lIn = out(rn(0.75, 1.95)), lean = 1 - io(rn(3.45, 4.5)), gone = io(seg(10.1, 11.1)), near = io(seg(4.3, 5.6)) - io(seg(9.3, 10.3));
    set(k.pho, `translate3d(${mix(-560, 0, pIn) - 620 * gone + 232 * lean + 4 * osc(2, 0.2)}px, ${mix(60, 0, pIn) + 26 * lean + 7 * osc(3, 0)}px, ${-70 * near + 40 * lean}px) rotateY(${mix(50, 15, pIn) + 2 * osc(2, 0)}deg) rotateX(${4 + 2 * osc(3, 0.3)}deg) rotateZ(${mix(-9, -4, pIn) + 3 * lean + osc(2, 0.4)}deg)`, clamp(pIn * 3));
    k.pho.style.zIndex = lean > 0.001 ? 3 : 0;
    set(k.lap, `translate3d(${mix(640, 0, lIn) + 700 * gone - 4 * near}px, ${mix(70, 0, lIn) + 6 * osc(2, 0.55) - 4 * near}px, ${90 * near}px) rotateY(${mix(-46, -11, lIn) + 1.5 * osc(2, 0.3)}deg) rotateX(3deg) rotateZ(${mix(9, 1, lIn)}deg)`, clamp(lIn * 3));

    // one camera drives both pictures
    const zoom = io(seg(4.1, 5.2)) - io(seg(9.4, 10.2));
    const cs = mix(1, 1.2, zoom), cx = 300 + mix(0, -22, zoom) + 9 * osc(2, 0) , cy = 200 + mix(0, 36, zoom) + 7 * osc(3, 0.2);
    const cam = `translate(300 200) rotate(${1.3 * osc(2, 0.35)}) scale(${cs}) translate(${-cx} ${-cy})`;
    k.cam1.setAttribute('transform', cam); k.cam2.setAttribute('transform', cam);

    // the phone finds the code, locks on, and snaps it
    const aim = out(rn(1.25, 2.55)), lock = out(rn(2.35, 2.75)), snap = rn(2.95, 3.27);
    k.cam3.setAttribute('transform', `translate(300 200) rotate(${mix(5, 0, aim) + 0.8 * osc(3, 0.1)}) scale(${mix(0.74, 0.92, aim)}) translate(${-300 + mix(330, 0, aim) + 4 * osc(4, 0)} ${-241 + 3 * osc(5, 0.3)})`);
    const bs = mix(1.35, 1, lock) - 0.05 * Math.sin(Math.PI * snap);
    k.brk.setAttribute('transform', `translate(300 241) scale(${bs}) translate(-300 -241)`); k.brk.style.opacity = rn(2.3, 2.5);
    k.flash.style.opacity = 0.9 * Math.sin(Math.PI * Math.pow(snap, 0.6));
    k.scan.style.opacity = 1 - io(rn(3.55, 4.15));
    k.qr.style.opacity = 1 - io(rn(3.35, 3.85)); k.qr.style.transform = `scale(${1 + 0.05 * Math.sin(Math.PI * snap) - 0.12 * io(rn(3.35, 3.85))})`;

    // a small spinner while the window waits for the picture
    k.spin.style.opacity = rn(3.8, 4.1) * (1 - rn(5.75, 6.05)); k.spin.style.transform = `rotate(${Math.floor(clock * 9) * 45}deg)`;

    // the picture lifts off the phone and lands on the laptop
    const fly = io(sg(3.08, 4.2)), arc = Math.sin(Math.PI * fly);
    set(k.win, `translate3d(${mix(-566, 0, fly)}px, ${mix(12, 0, fly) - 8 * arc}px, ${60 * arc}px) rotateY(${mix(24, 0, fly)}deg) rotateZ(${mix(-5, 0, fly) + 5 * arc}deg) scale(${mix(1.16, 1, fly)})`, sg(2.96, 3.14));

    // eye: big in the middle, then small on top
    const box = el.getBoundingClientRect(), f = box.width / 1280 || 1;
    const at = (n) => { const r = n.getBoundingClientRect(); return [(r.left + r.width / 2 - box.left) / f, (r.top + r.height / 2 - box.top) / f]; };
    const pg = at(k.pe), land = io(rn(0.75, 1.85)), free = io(rn(3.35, 4.4)), back2 = io(seg(10.3, 11.4));
    const m3 = (a, b, c, d) => mix(mix(mix(a, b, land), c, free), d, back2);
    const es = m3(0.62, 0.125, 0.43, 0.62), ex = m3(0, pg[0] - 640, -47, 0), ey = m3(0, pg[1] - 220, 4 * osc(2, 0.1), 0) - 34 * Math.sin(Math.PI * free);
    k.eye.style.transform = k.glow.style.transform = `translate(${ex}px, ${ey}px) scale(${es})`;
    const blink = (a) => Math.sin(Math.PI * rn(a, a + 0.34));
    const o = 1 - 0.96 * Math.max(blink(0.4), blink(3.02), blink(16.15));
    const y = (v) => (193 + (v - 193) * o).toFixed(1);
    const d = `M0 193C54 ${y(67)} 152 ${y(0)} 256 ${y(0)}S458 ${y(67)} 512 193C458 ${y(319)} 360 ${y(386)} 256 ${y(386)}S54 ${y(319)} 0 193Z`;
    k.lid.setAttribute('d', d); k.lidc.setAttribute('d', d);

    // gaze: follows the picture, then the work
    const look = io(rn(1.6, 2.2)), side = io(sg(3.08, 4.2)), rest = io(seg(9.5, 10.1));
    const glance = io(sg(7.8, 8.3)) - io(sg(9.0, 9.6));
    const gx = mix(mix(mix(0, -30, look), 30, side), -30, glance) * (1 - rest);
    // the eye lights up while something passes between the two
    const pass = 1.3 * Math.sin(Math.PI * rn(3.1, 4.6)) + Math.sin(Math.PI * sg(3.0, 4.4)) + Math.sin(Math.PI * sg(7.6, 9.1));
    k.halo.style.opacity = `calc(var(--glow) * ${1 + 0.7 * pass})`; k.halo.style.transform = `scale(${1 + 0.16 * pass})`;
    k.iris.setAttribute('transform', `translate(${gx} 0)`);

    // once the picture has landed, the computer types under it
    if (!cw) {
      const c = document.createElement('canvas').getContext('2d'), s = k.l1.textContent; c.font = getComputedStyle(k.l1).font;
      const full = c.measureText(s).width; cw = [...s, ''].map((_, i) => c.measureText(s.slice(0, i)).width / full * 100);
    }
    const n = cw.length - 1, typed = Math.round(n * sg(6.15, 7.65)), pct = cw[typed], fade = 1 - io(sg(9.5, 10));
    k.l1.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
    k.caret.style.left = `${pct}%`;
    k.cap.style.opacity = sg(5.75, 6.1) * fade;
    // and it shows up over the phone's own picture
    k.ban.style.opacity = io(sg(7.85, 8.45)) * fade;

    const home = [640 + ex + (gx + 9.2) * es, 220 + ey + 9.5 * es], hw = 190 * es, tip = 0.4 * 50;
    const hot = (n) => { const p = at(n); return [p[0] + tip, p[1] + tip]; };
    const a1 = hot(k.a1), a2 = hot(k.a2), a3 = hot(k.a3), park = [a3[0] - 40, a3[1] + 88];
    const go = (from, to, u, bend) => { const s = Math.sin(Math.PI * u) * bend; return [mix(from[0], to[0], u) + s, mix(from[1], to[1], u) - Math.abs(s) * 0.4]; };
    const tap = (x, a) => 1 - 0.16 * Math.sin(Math.PI * clamp((x - a) / 0.24));
    // the eye's arrow fetches the picture from the phone, sets it down on the laptop, and goes home
    const lv = io(sg(2.3, 2.9)), rt = io(sg(5.1, 5.9)), away = now > 2.3 && now < 5.9;
    const grip = hot(k.gw), e = !away ? home : now < 5.1 ? go(home, grip, lv, -14) : go(grip, home, rt, 24);
    const ew = mix(hw, 56, lv * (1 - rt)) * tap(now, 2.9) * tap(now, 4.14);
    k.cur.style.transform = `translate(${e[0] - 50}px, ${e[1] - 50}px) scale(${ew / 100}, ${ew / 100 * (away ? 1 : clamp(o * 1.25 - 0.05))})`;
    k.curp.setAttribute('stroke-opacity', clamp(lv * 3) * (1 - clamp(rt * 3 - 2)));
    // the Mac's own cursor writes the caption, then does the work
    const a0 = hot(k.a0), pen = hot(k.caret); pen[0] += 4; pen[1] += 9;
    const p = now < 10 ? go(a0, pen, io(sg(5.3, 6.05)), -14) : t < 6.15 ? go(pen, a1, io(seg(4.6, 5.5)), 12) : t < 7.25 ? go(a1, a2, io(seg(6.15, 6.7)), 14) : t < 8.35 ? go(a2, a3, io(seg(7.25, 7.85)), -20) : go(a3, park, io(seg(8.35, 9.1)), -10);
    set(k.mac, `translate(${p[0] - 50}px, ${p[1] - 50}px) scale(${0.5 * tap(t, 5.5) * tap(t, 6.7) * tap(t, 7.85)})`, clamp(lIn * 3));

    // what it found
    const clear = 1 - seg(9.2, 9.6);
    [[k.o1, k.c1, 5.6], [k.o2, k.c2, 6.8], [k.o3, k.c3, 7.95]].forEach(([line, check, a]) => {
      line.setAttribute('stroke-dashoffset', 1 - io(seg(a, a + 0.5)));
      line.style.opacity = t < a ? 0 : clear * mix(1, 0.45, seg(a + 0.9, a + 1.3));
      check.style.transform = `scale(${back(seg(a + 0.3, a + 0.7))})`;
      check.style.opacity = t < a + 0.3 ? 0 : 1;
    });
    const nIn = back(seg(4.9, 5.6));
    set(k.note, `translate3d(${mix(-70, 0, nIn) + 460 * gone}px, ${mix(-60, 0, nIn) + 6 * osc(3, 0.7)}px, 60px) rotateY(${-12 + 2 * osc(2, 0.8)}deg) rotateZ(${mix(-7, 2.5, nIn)}deg) scale(${mix(0.5, 1, nIn)})`, seg(4.9, 5.15));
  }
}

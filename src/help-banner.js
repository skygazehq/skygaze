// Preserve the artwork's original coordinates, isolating its SVG and styles
// from the app's icon rules. Only mount it on the first visit to Help.
const artwork = `
<link rel="stylesheet" href="/help-banner.css">
<div hidden role="img" aria-label="A phone films a desk. The arrow from the Skygaze eye carries the live picture from the phone to a laptop. The laptop's cursor types I can see the green paper on your desk, and it appears on the phone. Then the laptop's own cursor spots each object and checks it off in a note." class="scene">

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
    if (reduced.matches) return draw(14.9)
    const start = performance.now()
    function tick(now) {
      draw(((now - start) / 1000) % 18)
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
  return function frame(now) {
    const t = now < 2.3 ? now : now < 3.5 ? 2.3 : now < 5.2 ? now - 1.2 : now < 10 ? 4 : now - 6;
    const W = Math.PI * 2;
    const clamp = (x) => Math.max(0, Math.min(1, x));
    const seg = (a, b) => clamp((t - a) / (b - a));
    const io = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    const back = (x) => x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.3 * Math.pow(x - 1, 3) + 1.3 * Math.pow(x - 1, 2);
    const mix = (a, b, u) => a + (b - a) * u;
    const osc = (n, ph) => Math.sin(W * (now * n / 18 + ph));
    const sg = (a, b) => clamp((now - a) / (b - a));
    const set = (n, tr, op) => { n.style.transform = tr; if (op !== undefined) n.style.opacity = op; };

    // devices drift in, float, then leave
    const pIn = back(seg(0.95, 2.05)), lIn = back(seg(1.2, 2.35)), gone = io(seg(10.1, 11.1)), near = io(seg(4.3, 5.6)) - io(seg(9.3, 10.3));
    set(k.pho, `translate3d(${mix(-560, 0, pIn) - 620 * gone + 4 * osc(2, 0.2)}px, ${mix(60, 0, pIn) + 7 * osc(3, 0)}px, ${-70 * near}px) rotateY(${mix(50, 15, pIn) + 2 * osc(2, 0)}deg) rotateX(${4 + 2 * osc(3, 0.3)}deg) rotateZ(${mix(-16, -4, pIn) + osc(2, 0.4)}deg)`, clamp(pIn * 3));
    set(k.lap, `translate3d(${mix(640, 0, lIn) + 700 * gone - 4 * near}px, ${mix(70, 0, lIn) + 6 * osc(2, 0.55) - 4 * near}px, ${90 * near}px) rotateY(${mix(-46, -11, lIn) + 1.5 * osc(2, 0.3)}deg) rotateX(3deg) rotateZ(${mix(9, 1, lIn)}deg)`, clamp(lIn * 3));

    // one camera drives both pictures
    const zoom = io(seg(4.1, 5.2)) - io(seg(9.4, 10.2));
    const cs = mix(1, 1.2, zoom), cx = 300 + mix(0, -22, zoom) + 9 * osc(2, 0) , cy = 200 + mix(0, 36, zoom) + 7 * osc(3, 0.2);
    const cam = `translate(300 200) rotate(${1.3 * osc(2, 0.35)}) scale(${cs}) translate(${-cx} ${-cy})`;
    k.cam1.setAttribute('transform', cam); k.cam2.setAttribute('transform', cam);

    // the picture lifts off the phone and lands on the laptop
    const fly = io(sg(3.5, 4.9)), arc = Math.sin(Math.PI * fly);
    set(k.win, `translate3d(${mix(-566, 0, fly)}px, ${mix(12, 0, fly) - 8 * arc}px, ${60 * arc}px) rotateY(${mix(24, 0, fly)}deg) rotateZ(${mix(-5, 0, fly) + 5 * arc}deg) scale(${mix(1.16, 1, fly)})`, sg(3.28, 3.5));

    // The eye moves between the devices. Its glow stays behind them.
    const up = io(seg(0.85, 1.9)) - io(seg(10.3, 11.4));
    const es = mix(0.62, 0.43, up), ex = mix(0, -47, up), ey = 4 * osc(2, 0.1) * up;
    k.eye.style.transform = k.glow.style.transform = `translate(${ex}px, ${ey}px) scale(${es})`;
    const blink = (a) => { const u = seg(a, a + 0.34); return Math.sin(Math.PI * u); };
    const o = 1 - 0.96 * Math.max(blink(0.4), blink(1.95), blink(9.0));
    const y = (v) => (193 + (v - 193) * o).toFixed(1);
    const d = `M0 193C54 ${y(67)} 152 ${y(0)} 256 ${y(0)}S458 ${y(67)} 512 193C458 ${y(319)} 360 ${y(386)} 256 ${y(386)}S54 ${y(319)} 0 193Z`;
    k.lid.setAttribute('d', d); k.lidc.setAttribute('d', d);

    // gaze: follows the picture, then the work
    const look = io(seg(1.7, 2.2)), side = io(sg(3.5, 4.9)), rest = io(seg(9.5, 10.1));
    const glance = io(sg(7.8, 8.3)) - io(sg(9.0, 9.6));
    const gx = mix(mix(mix(0, -30, look), 30, side), -30, glance) * (1 - rest);
    // the eye lights up while something passes between the two
    const pass = Math.sin(Math.PI * sg(3.3, 5.2)) + Math.sin(Math.PI * sg(7.6, 9.1));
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

    const box = el.getBoundingClientRect(), f = box.width / 1280 || 1;
    const at = (n) => { const r = n.getBoundingClientRect(); return [(r.left + r.width / 2 - box.left) / f, (r.top + r.height / 2 - box.top) / f]; };
    const home = [640 + ex + (gx + 9.2) * es, 220 + ey + 9.5 * es], hw = 190 * es, tip = 0.4 * 50;
    const hot = (n) => { const p = at(n); return [p[0] + tip, p[1] + tip]; };
    const a1 = hot(k.a1), a2 = hot(k.a2), a3 = hot(k.a3), park = [a3[0] - 40, a3[1] + 88];
    const go = (from, to, u, bend) => { const s = Math.sin(Math.PI * u) * bend; return [mix(from[0], to[0], u) + s, mix(from[1], to[1], u) - Math.abs(s) * 0.4]; };
    const tap = (x, a) => 1 - 0.16 * Math.sin(Math.PI * clamp((x - a) / 0.24));
    // the eye's arrow fetches the picture from the phone, sets it down on the laptop, and goes home
    const lv = io(sg(2.3, 3.15)), rt = io(sg(5.15, 6.0)), away = now > 2.3 && now < 6.0;
    const grip = hot(k.gw), e = !away ? home : now < 5.15 ? go(home, grip, lv, -14) : go(grip, home, rt, 24);
    const ew = mix(hw, 56, lv * (1 - rt)) * tap(now, 3.18) * tap(now, 4.88);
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

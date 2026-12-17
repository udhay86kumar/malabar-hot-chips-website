// Hero scene frames: opening (empty stage) and ending (Kunju + landed packet), plus storyboard beats.
// node brand/hero/generate.js <board.png>
const fs = require('fs');
const path = require('path');
const B = path.join(__dirname, '..');
const OUT = __dirname;
const C = { ink: '#2A241C', gold: '#C9972B', yellow: '#F2C14E', green: '#1F4D3A', maroon: '#7A1F2B', cream: '#FBF7EC', line: '#A8761A' };
const W = 1600, H = 900, GROUND = 792, THREAD_X = 1150;

let n = 0;
function embed(file, x, y, w, h, extra = '') {
  const p = `e${n++}_`;
  let s = fs.readFileSync(path.join(B, file), 'utf8');
  s = s.replace(/id="([^"]+)"/g, `id="${p}$1"`).replace(/url\(#([^)]+)\)/g, `url(#${p}$1)`).replace(/href="#([^"]+)"/g, `href="#${p}$1"`);
  return s.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" ${extra} `);
}

const palm = (x, y, s, flip = 1) => {
  const fronds = [[-150, -40], [-120, 10], [-70, 40], [60, 40], [120, 6], [150, -42], [20, -70], [-40, -72]];
  return `<g transform="translate(${x} ${y}) scale(${s * flip} ${s})">
  <path d="M0 0 C-10 -120 10 -260 40 -380" fill="none" stroke="#5B4326" stroke-width="22" stroke-linecap="round"/>
  ${[-60, -120, -180, -240, -300].map((yy, i) => `<path d="M${-8 + i * 6} ${yy} l22 -6" stroke="#3E2D18" stroke-width="3" opacity=".5"/>`).join('')}
  <g transform="translate(40 -380)">${fronds.map(([dx, dy]) => `<path d="M0 0 Q${dx * 0.5} ${dy - 40} ${dx} ${dy + 30}" fill="none" stroke="${C.green}" stroke-width="16" stroke-linecap="round"/><path d="M0 0 Q${dx * 0.5} ${dy - 40} ${dx} ${dy + 30}" fill="none" stroke="#2E6B4F" stroke-width="6" stroke-linecap="round" stroke-dasharray="2 9"/>`).join('')}
  <circle cx="-6" cy="10" r="11" fill="#6E8B3D"/><circle cx="10" cy="14" r="11" fill="#5E7A33"/><circle cx="2" cy="24" r="10" fill="#6E8B3D"/></g></g>`;
};
const farPalm = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="#3E6B55" stroke-linecap="round"><path d="M0 0 C-3 -30 3 -60 8 -90" stroke-width="4"/><g transform="translate(8 -90)" stroke-width="5">${[[-30, 6], [-20, 14], [20, 14], [30, 6], [0, -12]].map(([dx, dy]) => `<path d="M0 0 Q${dx / 2} ${dy - 14} ${dx} ${dy + 8}"/>`).join('')}</g></g>`;
const boat = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-70 0 Q0 18 70 0 L58 12 Q0 26 -58 12 Z" fill="#4A3318"/><path d="M-46 0 Q-46 -30 0 -32 Q46 -30 46 0 Z" fill="#8A6A3A"/><path d="M-46 -4 Q0 -10 46 -4" stroke="#C9972B" stroke-width="2" fill="none"/></g>`;

function thoranam() {
  let s = `<path d="M-20 34 Q${W / 2} 78 ${W + 20} 34" fill="none" stroke="#6B4A22" stroke-width="3"/>`;
  for (let i = 0; i < 30; i++) {
    const x = 20 + i * 54, t = x / W, y = 34 + 4 * 44 * t * (1 - t) + 2;
    const rot = (i % 2 ? 6 : -6);
    s += i % 5 === 2
      ? `<g transform="translate(${x} ${y + 10})"><circle r="11" fill="#E8892B"/><circle r="6" fill="#F2A93B"/><circle r="2.5" fill="#B5561C"/></g>`
      : `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 0 C14 18 12 52 0 70 C-12 52 -14 18 0 0 Z" fill="${i % 2 ? '#3E7A3A' : '#4E8C3F'}" stroke="#2D5E2B" stroke-width="1.5"/><path d="M0 4 V66" stroke="#9CC46E" stroke-width="1.5"/></g>`;
  }
  return s;
}

function scene(inner, { thread = 'hang', glow = 0.55 } = {}) {
  const threadSvg = thread === 'hang'
    ? `<path d="M${THREAD_X} 62 V430" stroke="${C.maroon}" stroke-width="3"/><g transform="translate(${THREAD_X} 430)"><circle r="9" fill="${C.gold}"/><path d="M-7 6 L-10 40 M-3 6 L-4 42 M0 6 V44 M3 6 L4 42 M7 6 L10 40" stroke="${C.gold}" stroke-width="2.5" stroke-linecap="round"/></g>`
    : thread === 'swing' ? `<path d="M${THREAD_X} 62 Q${THREAD_X + 30} 200 ${THREAD_X + 70} 300" fill="none" stroke="${C.maroon}" stroke-width="3"/><g transform="translate(${THREAD_X + 70} 300) rotate(-28)"><circle r="9" fill="${C.gold}"/><path d="M-7 6 L-10 40 M-3 6 L-4 42 M0 6 V44 M3 6 L4 42 M7 6 L10 40" stroke="${C.gold}" stroke-width="2.5" stroke-linecap="round"/></g><path d="M${THREAD_X + 96} 270 q14 10 10 26 M${THREAD_X + 110} 250 q20 16 14 40" fill="none" stroke="${C.maroon}" stroke-width="2.5" opacity=".5" stroke-linecap="round"/>` : thread;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6DFA4"/><stop offset=".55" stop-color="#FBEFCB"/><stop offset="1" stop-color="#FBF7EC"/></linearGradient>
<radialGradient id="sun" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFE7A0"/><stop offset=".45" stop-color="#F6CB5A" stop-opacity=".85"/><stop offset="1" stop-color="#F2C14E" stop-opacity="0"/></radialGradient>
<linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3B7A62"/><stop offset="1" stop-color="#1F4D3A"/></linearGradient>
<linearGradient id="sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EFDDAE"/><stop offset="1" stop-color="#E2C98E"/></linearGradient>
</defs>
<rect width="${W}" height="${H}" fill="url(#sky)"/>
<circle cx="${THREAD_X}" cy="560" r="${300}" fill="url(#sun)" opacity="${glow + 0.3}"/>
<circle cx="${THREAD_X}" cy="560" r="120" fill="#F7D774" opacity="${glow}"/>
<path d="M0 548 C200 538 420 552 640 544 C900 534 1200 550 1600 540 V600 H0 Z" fill="#2E5E4A"/>
${[[40, .6], [110, .5], [640, .7], [720, .55], [1330, 1], [1420, .85], [1500, 1.1]].map(([x, sc], i) => farPalm(x, 552 - (i % 3) * 3, sc)).join('')}
<rect x="0" y="592" width="${W}" height="140" fill="url(#water)"/>
<g fill="none" stroke="${C.gold}" stroke-linecap="round" opacity=".7">${[620, 650, 684, 716].map((y, i) => `<path d="M${-40 + i * 60} ${y} C${200 + i * 30} ${y - 12} ${400} ${y + 12} ${640 + i * 20} ${y} S${1100} ${y - 10} ${1640} ${y}" stroke-width="${2.5 - i * 0.4}" stroke-dasharray="${60 + i * 20} ${40 + i * 10}"/>`).join('')}</g>
<path d="M${THREAD_X - 110} 600 h220 M${THREAD_X - 70} 622 h140 M${THREAD_X - 40} 646 h80" stroke="#F7D774" stroke-width="4" opacity=".55" stroke-linecap="round"/>
${boat(330, 600)}
<path d="M0 742 C300 716 700 726 1000 724 C1250 722 1450 712 1600 720 V${H} H0 Z" fill="url(#sand)"/>
<path d="M0 742 C300 716 700 726 1000 724 C1250 722 1450 712 1600 720" fill="none" stroke="${C.gold}" stroke-width="3" opacity=".6"/>
${palm(-30, 920, 0.9)}${palm(1560, 900, 1.15, -1)}
${thoranam()}
${threadSvg}
${inner}
</svg>`;
}

// Pose placement: pose viewBox is 300x420 starting at (-150,-230); feet ~ y=176 -> 406/420 down.
const KH = 330, KW = KH * 300 / 420;
const kunjuAt = (file, cx, extra = '') => embed(file, cx - KW / 2, GROUND - KH * 0.967, KW, KH, extra);
// Packet: 400x560
const PH = 380, PW = PH * 400 / 560;
const packetAt = (cx, bottom, rot = -5) => `<g transform="rotate(${rot} ${cx} ${bottom})">${embed('packet/front-classic.svg', cx - PW / 2, bottom - PH, PW, PH)}</g>`;
const shadow = (cx, w, o = 0.18) => `<ellipse cx="${cx}" cy="${GROUND + 4}" rx="${w}" ry="14" fill="${C.ink}" opacity="${o}"/>`;
const leafMat = (cx) => `<g transform="translate(${cx} ${GROUND + 2})"><path d="M-190 0 C-120 -34 120 -34 200 0 C120 30 -120 30 -190 0 Z" fill="#3E7A3A" stroke="#2D5E2B" stroke-width="3"/><path d="M-188 0 H198" stroke="#9CC46E" stroke-width="3"/></g>`;
const chipAt = (x, y, r, rot) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(1 .6)"><ellipse rx="${r}" ry="${r * 0.9}" fill="#F2C14E" stroke="${C.line}" stroke-width="2"/><ellipse rx="${r * 0.55}" ry="${r * 0.47}" fill="none" stroke="${C.line}" stroke-opacity=".35" stroke-width="1.5"/></g>`;
const sparkle = (x, y, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -16 L4 -4 L16 0 L4 4 L0 16 L-4 4 L-16 0 L-4 -4 Z" fill="#FFF4C4" stroke="${C.gold}" stroke-width="1.5"/>`;

const PACK_X = THREAD_X + 10, KUNJU_END_X = 880;
const landed = leafMat(PACK_X) + shadow(PACK_X, 150) + packetAt(PACK_X, GROUND + 6) +
  chipAt(PACK_X - 170, GROUND + 4, 18, 10) + chipAt(PACK_X + 175, GROUND + 6, 16, -20) + chipAt(PACK_X + 140, GROUND - 2, 14, 30) +
  sparkle(PACK_X - 150, 470, 1.2) + sparkle(PACK_X + 160, 430, 0.9) + sparkle(PACK_X + 120, 560, 0.6);

const frames = {
  open: scene(''),
  end: scene(shadow(KUNJU_END_X, 70) + kunjuAt('mascot/pose-wave.svg', KUNJU_END_X) + landed, { thread: 'swing', glow: 0.7 }),
  beat2: scene(shadow(360, 60, 0.14) + kunjuAt('mascot/turnaround-threeq.svg', 360)),
  // pull pose: hand sits ~ (228,80) in its 300x420 box
  beat3: (() => {
    const s = KH / 420, x = THREAD_X - 228 * s, y = GROUND - KH * 0.967;
    return scene(shadow(x + 150 * s, 70) + embed('mascot/pose-pull-thread.svg', x, y, KW, KH), { thread: `<path d="M${THREAD_X} 62 V${y + 80 * s}" stroke="${C.maroon}" stroke-width="3"/>` });
  })(),
  beat4: scene(shadow(KUNJU_END_X, 70) + kunjuAt('mascot/pose-wave.svg', KUNJU_END_X) + shadow(PACK_X, 90, 0.1) +
    `<g opacity=".9">${packetAt(PACK_X, 430, 8)}</g>` + [-90, -40, 40, 90].map((d) => `<path d="M${PACK_X + d} 0 V${40 + Math.abs(d) / 3}" stroke="${C.gold}" stroke-width="4" stroke-linecap="round" opacity=".6"/>`).join(''), { thread: 'swing' }),
};
for (const [k, v] of Object.entries(frames)) fs.writeFileSync(path.join(OUT, `frame-${k}.svg`), v);

// Headline overlay on the final frame (the site reveals this in HTML after the clip ends).
const headline = `<div style="position:absolute;left:6.5%;top:17%;width:42%;color:${C.ink}">
<div style="font:800 14px system-ui;letter-spacing:.26em;color:${C.maroon}">FRESHLY MADE IN PALLAVARAM</div>
<div style="font:700 60px/1.04 Georgia,serif;margin-top:14px">The crunch of Kerala, <span style="color:${C.green}">fried fresh</span> in coconut oil.</div>
<div style="font:17px/1.55 system-ui;margin-top:16px;max-width:430px;opacity:.85">Thin-sliced Nendran bananas, salted while hot and packed the same day.</div>
<div style="display:flex;gap:12px;margin-top:22px"><span style="background:${C.green};color:${C.cream};font:700 16px system-ui;padding:14px 24px;border-radius:999px">Pick your crunch</span><span style="border:2px solid ${C.green};color:${C.green};font:700 16px system-ui;padding:12px 22px;border-radius:999px">See how it's made</span></div></div>`;

if (process.argv[2]) {
  const u = (s) => `data:image/svg+xml;base64,${Buffer.from(s).toString('base64')}`;
  const { chromium } = require('playwright');
  (async () => {
    const b = await chromium.launch();
    // standalone PNG frames (usable as Higgsfield start/end frames later)
    const p1 = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1.2 });
    for (const k of ['open', 'end']) { await p1.setContent(`<body style="margin:0"><img src="${u(frames[k])}" style="display:block;width:${W}px">`); await p1.waitForTimeout(300); await p1.screenshot({ path: path.join(OUT, `frame-${k}.png`) }); }
    await p1.setContent(`<body style="margin:0;position:relative"><img src="${u(frames.end)}" style="display:block;width:${W}px">${headline}`); await p1.waitForTimeout(300); await p1.screenshot({ path: path.join(OUT, 'frame-end-with-headline.png') });
    const card = (label, body) => `<div style="background:#fff;border-radius:18px;padding:16px 18px;box-shadow:0 6px 20px #0001"><div style="font:700 13px system-ui;letter-spacing:.18em;color:${C.maroon};margin:2px 0 10px">${label}</div>${body}</div>`;
    const img = (s, r = 12) => `<img src="${u(s)}" style="width:100%;border-radius:${r}px;display:block">`;
    const withHead = `<div style="position:relative;border-radius:12px;overflow:hidden"><div style="width:${W}px;height:${H}px;position:relative;transform:scale(var(--s));transform-origin:0 0">${`<img src="${u(frames.end)}" style="display:block;width:${W}px">`}${headline}</div></div>`;
    const html = `<html><body style="margin:0;background:#EFE7D6;color:${C.ink};font-family:Georgia,serif"><div style="padding:30px 40px">
<div style="font:700 13px system-ui;letter-spacing:.2em;color:${C.maroon}">MALABAR HOT CHIPS · HERO</div>
<div style="font-size:32px;font-weight:700;margin-top:6px">Opening and ending frames</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:16px">
${card('1 · OPENING FRAME · EMPTY STAGE, THREAD HANGING', img(frames.open))}
${card('2 · ENDING FRAME · PACKET LANDED, KUNJU WAVES', img(frames.end))}</div>
<div style="margin-top:20px">${card('3 · ENDING FRAME + HEADLINE REVEAL (HTML TEXT, NOT BAKED INTO THE VIDEO)', `<div id="hw" style="position:relative;width:100%;aspect-ratio:16/9;overflow:hidden;border-radius:12px"><div id="hs" style="width:${W}px;height:${H}px;position:absolute;left:0;top:0;transform-origin:0 0"><img src="${u(frames.end)}" style="display:block;width:${W}px">${headline}</div></div>`)}</div>
<div style="margin-top:20px">${card('STORYBOARD · ONE CONTINUOUS PLAY, THEN HOLD', `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px">${[['open', 'Still stage. Thread sways.'], ['beat2', 'Kunju walks in from the left.'], ['beat3', 'He tugs the thread.'], ['beat4', 'Packet drops into frame...'], ].map(([k, t]) => `<div>${img(frames[k], 8)}<div style="font:600 13px system-ui;margin-top:6px">${t}</div></div>`).join('')}</div><div style="font:600 13px system-ui;margin-top:10px">...lands on the leaf, Kunju waves, the final frame holds and the headline fades in.</div>`)}</div>
</div><script>const w=document.getElementById('hw').clientWidth;document.getElementById('hs').style.transform='scale('+(w/${W})+')';</script></body></html>`;
    const p = await b.newPage({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: +(process.argv[3] || 2) });
    await p.setContent(html); await p.waitForTimeout(500); await p.screenshot({ path: process.argv[2], fullPage: true }); await b.close();
  })();
}

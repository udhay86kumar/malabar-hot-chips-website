// Hero scene frames: opening (empty stage) and ending (Kunju + landed packet), plus storyboard beats.
// node brand/hero/generate.js <board.png>
const fs = require('fs');
const path = require('path');
const B = path.join(__dirname, '..');
const OUT = __dirname;
const C = { ink: '#2A241C', gold: '#C9972B', yellow: '#F2C14E', green: '#1F4D3A', maroon: '#7A1F2B', cream: '#FBF7EC', line: '#A8761A' };
const W = 1600, H = 900, GROUND = 744, THREAD_X = 1160;

let n = 0;
function embed(file, x, y, w, h, extra = '') {
  const p = `e${n++}_`;
  let s = fs.readFileSync(path.join(B, file), 'utf8');
  s = s.replace(/id="([^"]+)"/g, `id="${p}$1"`).replace(/url\(#([^)]+)\)/g, `url(#${p}$1)`).replace(/href="#([^"]+)"/g, `href="#${p}$1"`);
  return s.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" ${extra} `);
}

const seeded = (seed) => () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);

function roof() {
  let t = `<rect x="0" y="0" width="${W}" height="66" fill="#A84A28"/>`;
  for (let row = 0; row < 2; row++) for (let x = -40 + (row % 2) * 30; x < W + 60; x += 60) {
    const y = 4 + row * 30;
    t += `<path d="M${x} ${y} h60 v22 a30 10 0 0 1 -60 0 Z" fill="url(#tileG${row})" stroke="#7E3418" stroke-width="2"/><path d="M${x + 8} ${y + 6} h40" stroke="#D07A4E" stroke-width="3" opacity=".5" stroke-linecap="round"/>`;
  }
  return t + `<rect x="0" y="64" width="${W}" height="20" fill="#6B4A22"/><path d="M0 70 H${W}" stroke="#8A6234" stroke-width="2"/><path d="M0 84 H${W}" stroke="#3E2A12" stroke-width="3"/>`;
}
function thoranam(y0 = 84) {
  let s = `<path d="M-20 ${y0} Q${W / 2} ${y0 + 40} ${W + 20} ${y0}" fill="none" stroke="#5B3E1C" stroke-width="3"/>`;
  for (let i = 0; i < 30; i++) {
    const x = 20 + i * 54, t = x / W, y = y0 + 4 * 40 * t * (1 - t) - 2;
    s += i % 5 === 2
      ? `<g transform="translate(${x} ${y + 10})"><circle r="11" fill="#E8892B"/><circle r="6" fill="#F2A93B"/><circle r="2.5" fill="#B5561C"/></g>`
      : `<g transform="translate(${x} ${y}) rotate(${i % 2 ? 6 : -6})"><path d="M0 0 C14 18 12 52 0 70 C-12 52 -14 18 0 0 Z" fill="${i % 2 ? '#3E7A3A' : '#4E8C3F'}" stroke="#2D5E2B" stroke-width="1.5"/><path d="M0 4 V66" stroke="#9CC46E" stroke-width="1.5"/></g>`;
  }
  return s;
}
function jar(x, y, kind) {
  const r = seeded(x + y); const fills = { yellow: ['#F2C14E', '#E3AE3E'], brown: ['#9A5E26', '#7E4A1C'], red: ['#F0B84A', '#E3AE3E'], pepper: ['#F2C14E', '#E9B640'], mix: ['#E8892B', '#C96A1E'] }[kind];
  let chips = '';
  for (let i = 0; i < 26; i++) chips += `<ellipse cx="${(x - 34 + r() * 68).toFixed(1)}" cy="${(y - 70 + r() * 76).toFixed(1)}" rx="${(9 + r() * 5).toFixed(1)}" ry="${(5 + r() * 4).toFixed(1)}" fill="${fills[i % 2]}" stroke="#A8761A" stroke-width="1"/>` +
    (kind === 'red' && i % 2 ? `<circle cx="${(x - 30 + r() * 60).toFixed(1)}" cy="${(y - 66 + r() * 70).toFixed(1)}" r="2" fill="#B8321F"/>` : '') + (kind === 'pepper' && i % 2 ? `<circle cx="${(x - 30 + r() * 60).toFixed(1)}" cy="${(y - 66 + r() * 70).toFixed(1)}" r="2" fill="#2A241C"/>` : '');
  return `<g><clipPath id="j${x}${y}"><rect x="${x - 42}" y="${y - 96}" width="84" height="104" rx="16"/></clipPath>
  <g clip-path="url(#j${x}${y})">${chips}</g>
  <rect x="${x - 42}" y="${y - 96}" width="84" height="104" rx="16" fill="#DDEFF0" fill-opacity=".28" stroke="#9FB9B5" stroke-width="2.5"/>
  <path d="M${x - 30} ${y - 84} v70" stroke="#fff" stroke-width="5" opacity=".55" stroke-linecap="round"/>
  <rect x="${x - 34}" y="${y - 112}" width="68" height="18" rx="5" fill="${C.gold}" stroke="#8E6618" stroke-width="2"/><rect x="${x - 22}" y="${y - 50}" width="44" height="22" rx="4" fill="${C.cream}" stroke="${C.gold}" stroke-width="1.5"/><circle cx="${x}" cy="${y - 39}" r="6" fill="${C.green}"/></g>`;
}
function bananaBunch(x, y) {
  let s = `<path d="M${x} 84 V${y}" stroke="#5B3E1C" stroke-width="4"/><path d="M${x} ${y} V${y + 230}" stroke="#6B5A2A" stroke-width="14" stroke-linecap="round"/>`;
  for (let row = 0; row < 5; row++) for (const k of [-1, 1]) for (const spread of [0.6, 1.2]) {
    const by = y + 40 + row * 42, dx = k * 34 * spread;
    const d = `M${x} ${by} C${x + dx} ${by + 14} ${x + dx * 1.6} ${by - 4} ${x + dx * 1.8} ${by - 34}`;
    s += `<path d="${d}" fill="none" stroke="#7E7A22" stroke-width="22" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${row < 2 ? '#C9C24A' : '#B5B23E'}" stroke-width="17" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#E6DC86" stroke-width="5" stroke-linecap="round" opacity=".6"/><circle cx="${x + dx * 1.8}" cy="${by - 36}" r="4" fill="#3E3412"/>`;
  }
  return s;
}
function uruli(cx, top) {
  const steam = [-60, 0, 60].map((d, i) => `<path d="M${cx + d} ${top - 10} c-22 -40 22 -70 0 -110 c-10 -20 8 -36 2 -50" fill="none" stroke="#fff" stroke-width="${12 - i * 2}" stroke-linecap="round" opacity=".45" filter="url(#blur4)"/>`).join('');
  const r = seeded(cx); let chips = '';
  for (let i = 0; i < 14; i++) chips += `<ellipse cx="${(cx - 110 + r() * 220).toFixed(1)}" cy="${(top + 2 + r() * 14).toFixed(1)}" rx="${(13 + r() * 5).toFixed(1)}" ry="5" fill="${i % 2 ? '#F2C14E' : '#E9B640'}" stroke="#A8761A" stroke-width="1"/>`;
  return `${steam}<path d="M${cx - 170} ${top} C${cx - 160} ${top + 70} ${cx + 160} ${top + 70} ${cx + 170} ${top} Z" fill="url(#brass)" stroke="#7A5512" stroke-width="3"/>
  <ellipse cx="${cx}" cy="${top}" rx="170" ry="24" fill="#B8862A" stroke="#7A5512" stroke-width="3"/><ellipse cx="${cx}" cy="${top + 4}" rx="152" ry="17" fill="#D9A23A"/>${chips}
  ${[-120, -50, 30, 100].map((d) => `<circle cx="${cx + d}" cy="${top + 6}" r="3" fill="#FFF4C4" opacity=".8"/>`).join('')}
  <path d="M${cx - 178} ${top + 4} q-24 -6 -26 14 q10 10 26 2 M${cx + 178} ${top + 4} q24 -6 26 14 q-10 10 -26 2" fill="none" stroke="#8E6618" stroke-width="6" stroke-linecap="round"/>`;
}
function lamp(cx, base) {
  return `<g><ellipse cx="${cx}" cy="${base - 4}" rx="46" ry="10" fill="#8E6618"/><path d="M${cx - 40} ${base - 6} Q${cx} ${base - 40} ${cx + 40} ${base - 6} Z" fill="url(#brass)"/>
  <rect x="${cx - 7}" y="${base - 170}" width="14" height="140" fill="url(#brass)"/>${[0, 40, 80].map((d) => `<ellipse cx="${cx}" cy="${base - 60 - d}" rx="12" ry="6" fill="#B8862A"/>`).join('')}
  <path d="M${cx - 44} ${base - 172} Q${cx} ${base - 140} ${cx + 44} ${base - 172} Z" fill="url(#brass)" stroke="#7A5512" stroke-width="2"/>
  <path d="M${cx} ${base - 236} l8 -14 l8 14 l-8 10 z M${cx - 6} ${base - 212} h12 v40 h-12 z" fill="#B8862A"/>
  ${[-36, 36].map((d) => `<g transform="translate(${cx + d} ${base - 178})"><circle r="34" fill="#FFD36A" opacity=".25"/><path d="M0 -26 C10 -12 9 2 0 6 C-9 2 -10 -12 0 -26 Z" fill="#FFB43A"/><path d="M0 -16 C5 -8 4 0 0 3 C-4 0 -5 -8 0 -16 Z" fill="#FFF1B8"/></g>`).join('')}</g>`;
}

const MOODS = {
  evening: {
    label: 'EVENING · LAMP-LIT SHOP', wall: ['#C89A5E', '#DDB57A'], vignette: 0.62, ray: 0, sun: 0.55, grade: '#2B1E3A', gradeO: 0.34, liftDx: 0, liftDy: 16,
    head: { eyebrow: '#F2C14E', text: '#FBF7EC', accent: '#F2C14E', sub: '#FBF7EC', btnBg: '#F2C14E', btnFg: '#2A241C', line: '#FBF7EC' },
    h1: 'Fresh from our kadai, <span class="a">fried in coconut oil.</span>',
  },
  morning: {
    label: 'MORNING · DAYLIGHT THROUGH THE DOOR', wall: ['#F1DDAE', '#F8EBCB'], vignette: 0.26, ray: 0.55, sun: 0.75, grade: '#FFF1D0', gradeO: 0, liftDx: 18, liftDy: 10,
    head: { eyebrow: '#7A1F2B', text: '#2A241C', accent: '#1F4D3A', sub: '#2A241C', btnBg: '#1F4D3A', btnFg: '#FBF7EC', line: '#1F4D3A' },
    h1: 'Thin. Golden.<br><span class="a">Fried in coconut oil.</span>',
  },
};

function lantern(x, y) {
  return `<path d="M${x} 84 V${y - 40}" stroke="#5B3E1C" stroke-width="3"/>
  <circle cx="${x}" cy="${y}" r="170" fill="url(#lampGlow)" style="mix-blend-mode:screen"/>
  <path d="M${x - 26} ${y - 40} h52 l-8 -14 h-36 z" fill="url(#brass)"/><rect x="${x - 24}" y="${y - 40}" width="48" height="74" rx="6" fill="#FFE2A0" stroke="#8E6618" stroke-width="3"/>
  <path d="M${x - 8} ${y - 40} v74 M${x + 8} ${y - 40} v74" stroke="#8E6618" stroke-width="2.5"/><path d="M${x} ${y - 6} c8 10 6 22 0 26 c-6 -4 -8 -16 0 -26z" fill="#FF9F2E"/>
  <path d="M${x - 28} ${y + 34} h56 l-6 12 h-44 z" fill="url(#brass)"/>`;
}

function scene(inner, { thread = 'hang', glow = 0.55, mood = 'evening' } = {}) {
  const M = MOODS[mood];
  const tassel = (x, y, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot})"><circle r="10" fill="${C.gold}"/><path d="M-7 6 L-10 44 M-3 6 L-4 46 M0 6 V48 M3 6 L4 46 M7 6 L10 44" stroke="${C.gold}" stroke-width="2.8" stroke-linecap="round"/></g>`;
  const threadSvg = thread === 'hang'
    ? `<path d="M${THREAD_X} 100 V360" stroke="${C.maroon}" stroke-width="3.5"/>${tassel(THREAD_X, 360)}`
    : thread === 'swing' ? `<path d="M${THREAD_X} 100 Q${THREAD_X + 24} 200 ${THREAD_X + 62} 290" fill="none" stroke="${C.maroon}" stroke-width="3.5"/>${tassel(THREAD_X + 62, 290, -28)}<path d="M${THREAD_X + 92} 262 q14 10 10 26 M${THREAD_X + 106} 240 q20 16 14 40" fill="none" stroke="${C.maroon}" stroke-width="2.5" opacity=".5" stroke-linecap="round"/>` : thread;
  const evening = mood === 'evening';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<defs>
<linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${M.wall[0]}"/><stop offset="1" stop-color="${M.wall[1]}"/></linearGradient>
<radialGradient id="sun" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFE7A0"/><stop offset=".45" stop-color="#F6CB5A" stop-opacity=".7"/><stop offset="1" stop-color="#F2C14E" stop-opacity="0"/></radialGradient>
<radialGradient id="lampGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFD98A" stop-opacity=".95"/><stop offset=".35" stop-color="#FFB84D" stop-opacity=".45"/><stop offset="1" stop-color="#FF9F2E" stop-opacity="0"/></radialGradient>
<radialGradient id="vig" cx="55%" cy="48%" r="75%"><stop offset=".45" stop-color="#1A0F06" stop-opacity="0"/><stop offset="1" stop-color="#1A0F06" stop-opacity="${M.vignette}"/></radialGradient>
<linearGradient id="brass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7A5512"/><stop offset=".3" stop-color="#F0CC6A"/><stop offset=".45" stop-color="#FFF0B8"/><stop offset=".6" stop-color="#C9972B"/><stop offset="1" stop-color="#5E400C"/></linearGradient>
<linearGradient id="teak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7A5228"/><stop offset=".5" stop-color="#5E3E1C"/><stop offset="1" stop-color="#3A2610"/></linearGradient>
<linearGradient id="top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C08A4E"/><stop offset=".4" stop-color="#A8743E"/><stop offset="1" stop-color="#7E5428"/></linearGradient>
<linearGradient id="tileG0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C2613A"/><stop offset="1" stop-color="#8E3A1E"/></linearGradient>
<linearGradient id="tileG1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CC6B40"/><stop offset="1" stop-color="#97401F"/></linearGradient>
<linearGradient id="ray" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF6D8" stop-opacity=".9"/><stop offset="1" stop-color="#FFF6D8" stop-opacity="0"/></linearGradient>
<linearGradient id="eave" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1A0F06" stop-opacity=".45"/><stop offset="1" stop-color="#1A0F06" stop-opacity="0"/></linearGradient>
<filter id="soft" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="2.4"/></filter>
<filter id="blur4" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="4"/></filter>
<filter id="blur10" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="10"/></filter>
<filter id="plaster" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" seed="3"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .24  0 0 0 0 .12  0 0 0 .13 0"/></filter>
<filter id="wash" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".006 .012" numOctaves="3" seed="11"/><feColorMatrix values="0 0 0 0 .45  0 0 0 0 .3  0 0 0 0 .14  0 0 0 .55 -.18"/></filter>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".004 .28" numOctaves="2" seed="8"/><feColorMatrix values="0 0 0 0 .16  0 0 0 0 .09  0 0 0 0 .03  0 0 0 .5 -.08"/></filter>
<filter id="lift" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="${M.liftDx}" dy="${M.liftDy}" stdDeviation="12" flood-color="#2A1A0A" flood-opacity=".32"/></filter>
</defs>
<rect width="${W}" height="${H}" fill="url(#wall)"/>
<rect width="${W}" height="${GROUND}" filter="url(#wash)"/>
<rect width="${W}" height="${GROUND}" filter="url(#plaster)"/>
<g filter="url(#soft)" opacity=".9">
  <circle cx="${THREAD_X}" cy="500" r="340" fill="url(#sun)" opacity="${M.sun}"/>
  ${[350, 540].map((y) => `<rect x="790" y="${y}" width="620" height="16" rx="3" fill="#7A5228"/><rect x="790" y="${y + 16}" width="620" height="26" fill="#2A1A0A" opacity=".18" filter="url(#blur4)"/>`).join('')}
  ${[[850, 350, 'yellow'], [990, 350, 'pepper'], [1130, 350, 'red'], [1270, 350, 'brown'], [1360, 350, 'yellow'], [850, 540, 'mix'], [990, 540, 'yellow'], [1270, 540, 'yellow'], [1360, 540, 'pepper']].map(([x, y, k]) => jar(x, y, k)).join('')}
  ${bananaBunch(1500, 150)}
</g>
${M.ray ? `<path d="M0 84 L420 84 L1040 ${GROUND} L0 ${GROUND} Z" fill="url(#ray)" opacity="${M.ray}" style="mix-blend-mode:screen"/><path d="M80 84 L180 84 L640 ${GROUND} L460 ${GROUND} Z" fill="#FFF8E0" opacity=".25" style="mix-blend-mode:screen"/>` : ''}
<rect x="0" y="84" width="${W}" height="70" fill="url(#eave)"/>
${roof()}
${thoranam()}
${threadSvg}
<ellipse cx="250" cy="${GROUND - 4}" rx="190" ry="14" fill="#1A0F06" opacity=".35" filter="url(#blur4)"/>
${uruli(250, GROUND - 52)}
<rect x="0" y="${GROUND - 6}" width="${W}" height="30" fill="url(#top)"/><rect x="0" y="${GROUND - 6}" width="${W}" height="30" filter="url(#grain)"/><path d="M0 ${GROUND - 4} H${W}" stroke="#E2AE6E" stroke-width="2.5" opacity=".8"/>
<rect x="0" y="${GROUND + 24}" width="${W}" height="${H - GROUND}" fill="url(#teak)"/><rect x="0" y="${GROUND + 24}" width="${W}" height="${H - GROUND}" filter="url(#grain)"/>
<rect x="0" y="${GROUND + 24}" width="${W}" height="16" fill="#1A0F06" opacity=".35"/>
<path d="M0 ${GROUND + 44} H${W}" stroke="${C.gold}" stroke-width="7"/><path d="M0 ${GROUND + 42} H${W}" stroke="#F0CC6A" stroke-width="1.5"/><path d="M0 ${GROUND + 53} H${W}" stroke="${C.maroon}" stroke-width="2.5"/>
${Array.from({ length: 8 }, (_, i) => `<rect x="${24 + i * 200}" y="${GROUND + 70}" width="176" height="120" rx="6" fill="#4E3418" stroke="#2E1E0C" stroke-width="2"/><path d="M${26 + i * 200} ${GROUND + 72} h172" stroke="#8A6234" stroke-width="2" opacity=".6"/><circle cx="${112 + i * 200}" cy="${GROUND + 70}" r="4" fill="${C.gold}"/>`).join('')}
<ellipse cx="1530" cy="${GROUND - 4}" rx="60" ry="9" fill="#1A0F06" opacity=".35" filter="url(#blur4)"/>
${lamp(1530, GROUND - 4)}
${inner.replace(/<!--lift-->([\s\S]*?)<!--\/lift-->/g, '<g filter="url(#lift)">$1</g>')}
${M.gradeO ? `<radialGradient id="gradeG" cx="58%" cy="58%" r="70%"><stop offset="0" stop-color="${M.grade}" stop-opacity="${M.gradeO * 0.15}"/><stop offset=".55" stop-color="${M.grade}" stop-opacity="${M.gradeO * 0.8}"/><stop offset="1" stop-color="${M.grade}" stop-opacity="${M.gradeO * 1.5}"/></radialGradient><rect width="${W}" height="${H}" fill="url(#gradeG)" style="mix-blend-mode:multiply"/>` : ''}
${evening ? `${lantern(1340, 250)}<circle cx="1494" cy="${GROUND - 182}" r="150" fill="url(#lampGlow)" style="mix-blend-mode:screen"/><circle cx="1566" cy="${GROUND - 182}" r="150" fill="url(#lampGlow)" style="mix-blend-mode:screen"/>
<ellipse cx="250" cy="${GROUND - 50}" rx="260" ry="120" fill="url(#lampGlow)" opacity=".55" style="mix-blend-mode:screen"/>
<ellipse cx="${THREAD_X - 110}" cy="${GROUND - 220}" rx="480" ry="360" fill="url(#lampGlow)" opacity=".38" style="mix-blend-mode:soft-light"/><ellipse cx="${THREAD_X - 60}" cy="${GROUND - 260}" rx="300" ry="260" fill="url(#lampGlow)" opacity=".22" style="mix-blend-mode:screen"/>` : ''}
<rect width="${W}" height="${H}" fill="url(#vig)"/>
</svg>`;
}

// Pose placement: pose viewBox is 300x420 starting at (-150,-230); feet ~ y=176 -> 406/420 down.
const KH = 430, KW = KH * 300 / 420;
const kunjuAt = (file, cx) => `<!--lift-->${embed(file, cx - KW / 2, GROUND - KH * 0.967, KW, KH)}<!--/lift-->`;
// Packet: 400x560
const PH = 480, PW = PH * 400 / 560;
const packetAt = (cx, bottom, rot = -5) => `<!--lift--><g transform="rotate(${rot} ${cx} ${bottom})">${embed('packet/front-classic.svg', cx - PW / 2, bottom - PH, PW, PH)}</g><!--/lift-->`;
const shadow = (cx, w, o = 0.3) => `<ellipse cx="${cx}" cy="${GROUND + 2}" rx="${w}" ry="14" fill="#1A0F06" opacity="${o}" filter="url(#blur4)"/>`;
const leafMat = (cx) => `<g transform="translate(${cx} ${GROUND + 2})"><path d="M-230 0 C-150 -40 150 -40 240 0 C150 34 -150 34 -230 0 Z" fill="#3E7A3A" stroke="#2D5E2B" stroke-width="3"/><path d="M-230 0 C-150 -40 150 -40 240 0" fill="none" stroke="#6FA85A" stroke-width="3" opacity=".6"/><path d="M-228 0 H238" stroke="#9CC46E" stroke-width="3"/></g>`;
const chipAt = (x, y, r, rot) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(1 .6)"><ellipse rx="${r}" ry="${r * 0.9}" fill="#F2C14E" stroke="${C.line}" stroke-width="2"/><ellipse rx="${r * 0.55}" ry="${r * 0.47}" fill="none" stroke="${C.line}" stroke-opacity=".35" stroke-width="1.5"/></g>`;
const sparkle = (x, y, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -16 L4 -4 L16 0 L4 4 L0 16 L-4 4 L-16 0 L-4 -4 Z" fill="#FFF4C4" stroke="${C.gold}" stroke-width="1.5"/>`;

const PACK_X = THREAD_X + 10, KUNJU_END_X = 860;
const landed = () => leafMat(PACK_X) + shadow(PACK_X, 150) + packetAt(PACK_X, GROUND + 6) +
  chipAt(PACK_X - 205, GROUND + 4, 20, 10) + chipAt(PACK_X + 215, GROUND + 6, 18, -20) + chipAt(PACK_X + 180, GROUND - 2, 15, 30) +
  sparkle(PACK_X - 190, 390, 1.3) + sparkle(PACK_X + 200, 340, 1) + sparkle(PACK_X + 190, 560, 0.7);

const frames = {};
for (const mood of Object.keys(MOODS)) {
  frames[mood] = {
    open: scene('', { mood }),
    end: scene(shadow(KUNJU_END_X, 70) + kunjuAt('mascot/pose-wave.svg', KUNJU_END_X) + landed(), { thread: 'swing', mood }),
    beat2: scene(shadow(520, 60) + kunjuAt('mascot/turnaround-threeq.svg', 520), { mood }),
    beat3: (() => {
      const s = KH / 420, x = THREAD_X - 228 * s, y = GROUND - KH * 0.967;
      return scene(shadow(x + 150 * s, 70) + `<!--lift-->${embed('mascot/pose-pull-thread.svg', x, y, KW, KH)}<!--/lift-->`, { mood, thread: `<path d="M${THREAD_X} 100 V${y + 80 * s}" stroke="${C.maroon}" stroke-width="3.5"/>` });
    })(),
    beat4: scene(shadow(KUNJU_END_X, 70) + kunjuAt('mascot/pose-wave.svg', KUNJU_END_X) + shadow(PACK_X, 90, 0.15) + packetAt(PACK_X, 360, 8) +
      [-90, -40, 40, 90].map((d) => `<path d="M${PACK_X + d} 0 V${40 + Math.abs(d) / 3}" stroke="${C.gold}" stroke-width="4" stroke-linecap="round" opacity=".6"/>`).join(''), { thread: 'swing', mood }),
  };
  for (const [k, v] of Object.entries(frames[mood])) fs.writeFileSync(path.join(OUT, `frame-${mood}-${k}.svg`), v);
}

// Web assets for the animated hero (public/story/): empty morning stage + the pieces that move.
{
  const WEB = path.join(B, '..', 'public', 'story');
  fs.mkdirSync(WEB, { recursive: true });
  fs.writeFileSync(path.join(WEB, 'hero-stage.svg'), scene('', { mood: 'morning', thread: '' }));
  const copy = (from, to, fix = (x) => x) => fs.writeFileSync(path.join(WEB, to), fix(fs.readFileSync(path.join(B, from), 'utf8')));
  copy('mascot/walk-a.svg', 'kunju-walk-a.svg');
  copy('mascot/walk-b.svg', 'kunju-walk-b.svg');
  copy('mascot/pose-look-up.svg', 'kunju-look.svg');
  copy('mascot/pose-thumbs-up.svg', 'kunju-thumbs.svg');
  copy('mascot/pose-wave.svg', 'kunju-wave.svg');
  copy('mascot/pose-watch.svg', 'kunju-watch.svg');
  copy('mascot/pose-fan.svg', 'kunju-fan.svg');
  fs.mkdirSync(path.join(WEB, 'cup'), { recursive: true });
  for (const f of fs.readdirSync(path.join(B, 'mascot', 'cup'))) copy(`mascot/cup/${f}`, `cup/${f}`);
  // the pull pose carries its own thread; the page animates the real one
  copy('mascot/pose-pull-thread.svg', 'kunju-pull.svg', (x) => x.replace(/<path d="M78 -400 V-150"[^>]*\/><circle cx="78" cy="-206" r="4"[^>]*\/>/, ''));
  copy('packet/front-classic.svg', 'packet-classic.svg');
  copy('logos/kasavu-seal/horizontal.svg', 'logo-horizontal.svg');
}

// Headline overlay on the final frame (the site reveals this in HTML after the clip ends).
const headline = (mood) => { const h = MOODS[mood].head; return `<div style="position:absolute;left:5.5%;top:24%;width:44%;color:${h.text}">
<style>.a{color:${h.accent}}</style>
<div style="font:800 14px system-ui;letter-spacing:.26em;color:${h.eyebrow}">FRESHLY MADE IN PALLAVARAM</div>
<div style="font:700 62px/1.04 Georgia,serif;margin-top:14px;text-shadow:${mood === 'evening' ? '0 2px 18px #0006' : 'none'}">${MOODS[mood].h1}</div>
<div style="font:17px/1.55 system-ui;margin-top:16px;max-width:430px;opacity:.88;color:${h.sub}">Thin-sliced Nendran bananas, salted while hot and packed the same day.</div>
<div style="display:flex;gap:12px;margin-top:22px"><span style="background:${h.btnBg};color:${h.btnFg};font:700 16px system-ui;padding:14px 24px;border-radius:999px">Pick your crunch</span><span style="border:2px solid ${h.line};color:${h.line};font:700 16px system-ui;padding:12px 22px;border-radius:999px">See how it's made</span></div></div>`; };

if (process.argv[2]) {
  const u = (s) => `data:image/svg+xml;base64,${Buffer.from(s).toString('base64')}`;
  const { chromium } = require('playwright');
  (async () => {
    const b = await chromium.launch();
    const p1 = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1.2 });
    for (const mood of Object.keys(MOODS)) {
      for (const k of ['open', 'end']) { await p1.setContent(`<body style="margin:0"><img src="${u(frames[mood][k])}" style="display:block;width:${W}px">`); await p1.waitForTimeout(300); await p1.screenshot({ path: path.join(OUT, `frame-${mood}-${k}.png`) }); }
      await p1.setContent(`<body style="margin:0;position:relative"><img src="${u(frames[mood].end)}" style="display:block;width:${W}px">${headline(mood)}`); await p1.waitForTimeout(300); await p1.screenshot({ path: path.join(OUT, `frame-${mood}-end-with-headline.png`) });
    }
    const card = (label, body) => `<div style="background:#fff;border-radius:18px;padding:16px 18px;box-shadow:0 6px 20px #0001"><div style="font:700 13px system-ui;letter-spacing:.18em;color:${C.maroon};margin:2px 0 10px">${label}</div>${body}</div>`;
    const img = (s, r = 12) => `<img src="${u(s)}" style="width:100%;border-radius:${r}px;display:block">`;
    const big = (mood) => `<div class="hw" style="position:relative;width:100%;aspect-ratio:16/9;overflow:hidden;border-radius:12px"><div class="hs" style="width:${W}px;height:${H}px;position:absolute;left:0;top:0;transform-origin:0 0"><img src="${u(frames[mood].end)}" style="display:block;width:${W}px">${headline(mood)}</div></div>`;
    const block = (mood, letter) => `<div style="font:700 22px Georgia,serif;margin:26px 0 10px">Option ${letter} · ${MOODS[mood].label.toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:20px">${card('OPENING FRAME', img(frames[mood].open))}${card('ENDING FRAME', img(frames[mood].end))}</div>
<div style="margin-top:20px">${card('ENDING FRAME + HEADLINE', big(mood))}</div>`;
    const html = `<html><body style="margin:0;background:#EFE7D6;color:${C.ink};font-family:Georgia,serif"><div style="padding:30px 40px">
<div style="font:700 13px system-ui;letter-spacing:.2em;color:${C.maroon}">MALABAR HOT CHIPS · HERO</div>
<div style="font-size:32px;font-weight:700;margin-top:6px">Two moods, softer light and texture</div>
${block('evening', 'A')}${block('morning', 'B')}
</div><script>document.querySelectorAll('.hw').forEach(w=>w.querySelector('.hs').style.transform='scale('+(w.clientWidth/${W})+')');</script></body></html>`;
    const p = await b.newPage({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: +(process.argv[3] || 2) });
    await p.setContent(html); await p.waitForTimeout(800); await p.screenshot({ path: process.argv[2], fullPage: true }); await b.close();
  })();
}

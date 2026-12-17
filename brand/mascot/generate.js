// Mascot generator: Kunju, the Malabar Hot Chips banana. Writes SVGs + a character-sheet PNG.
const fs = require('fs');
const OUT = '/home/user/malabar-hot-chips-website/brand/mascot/';
fs.mkdirSync(OUT, { recursive: true });
const C = { ink: '#2A241C', gold: '#C9972B', yellow: '#F2C14E', green: '#1F4D3A', maroon: '#7A1F2B', cream: '#FBF7EC',
  peelD: '#D9A12C', peelL: '#F9DA74', line: '#A8761A', cheek: '#E98A5B', cloth: '#FFFDF6', clothS: '#EDE4D0', sandal: '#5B3A12' };

const defs = `<defs>
<linearGradient id="peel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E3A62A"/><stop offset=".38" stop-color="${C.peelL}"/><stop offset=".62" stop-color="#F6CF5C"/><stop offset="1" stop-color="#D79B24"/></linearGradient>
<linearGradient id="chip" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FBE08A"/><stop offset="1" stop-color="#E9B23A"/></linearGradient>
<linearGradient id="cupg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#174032"/><stop offset=".5" stop-color="${C.green}"/><stop offset="1" stop-color="#163B2E"/></linearGradient>
</defs>`;

const chip = (x, y, r, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot})"><ellipse rx="${r}" ry="${r * 0.86}" fill="url(#chip)" stroke="${C.line}" stroke-width="2"/><ellipse rx="${r * 0.55}" ry="${r * 0.46}" fill="none" stroke="${C.line}" stroke-opacity=".35" stroke-width="1.6"/><circle cx="${r * 0.3}" cy="${-r * 0.2}" r="${r * 0.08}" fill="${C.line}" opacity=".4"/></g>`;

function eye(x, y, kind, sx = 1) {
  if (kind === 'closed') return `<path d="M${x - 10 * sx} ${y + 3} Q${x} ${y - 9} ${x + 10 * sx} ${y + 3}" fill="none" stroke="${C.ink}" stroke-width="4.5" stroke-linecap="round"/>`;
  if (kind === 'wide') return `<ellipse cx="${x}" cy="${y}" rx="${12 * sx}" ry="15" fill="#fff" stroke="${C.ink}" stroke-width="3"/><ellipse cx="${x + 1}" cy="${y + 2}" rx="${6.5 * sx}" ry="8" fill="${C.ink}"/><circle cx="${x + 3}" cy="${y - 1}" r="2.4" fill="#fff"/>`;
  return `<ellipse cx="${x}" cy="${y}" rx="${9.5 * sx}" ry="13" fill="${C.ink}"/><circle cx="${x + 3 * sx}" cy="${y - 4}" r="3.4" fill="#fff"/><circle cx="${x - 2 * sx}" cy="${y + 5}" r="1.5" fill="#fff" opacity=".8"/>`;
}
function brow(x, y, kind, side, sx = 1) {
  const up = kind === 'up' ? -7 : 0;
  const tilt = kind === 'determined' ? 6 * side : kind === 'sad' ? -5 * side : 0; // side: -1 left, +1 right
  return `<path d="M${x - 10 * sx} ${y + up + (side < 0 ? 0 : tilt)} Q${x} ${y - 6 + up} ${x + 10 * sx} ${y + up + (side < 0 ? tilt : 0)}" fill="none" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>`;
}
function mouth(x, y, kind) {
  switch (kind) {
    case 'grin': return `<path d="M${x - 17} ${y - 2} Q${x} ${y + 24} ${x + 17} ${y - 2} Z" fill="${C.maroon}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/><path d="M${x - 8} ${y + 9} Q${x} ${y + 4} ${x + 8} ${y + 9} Q${x} ${y + 15} ${x - 8} ${y + 9}" fill="#E0727A"/><path d="M${x - 13} ${y} H${x + 13}" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;
    case 'o': return `<ellipse cx="${x}" cy="${y + 6}" rx="8" ry="10" fill="${C.maroon}" stroke="${C.ink}" stroke-width="3"/>`;
    case 'bite': return `<ellipse cx="${x}" cy="${y + 10}" rx="14" ry="11" fill="${C.maroon}" stroke="${C.ink}" stroke-width="3"/>`;
    case 'flat': return `<path d="M${x - 9} ${y + 4} Q${x} ${y + 8} ${x + 9} ${y + 3}" fill="none" stroke="${C.ink}" stroke-width="3.5" stroke-linecap="round"/>`;
    default: return `<path d="M${x - 13} ${y} Q${x} ${y + 16} ${x + 13} ${y}" fill="none" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>`;
  }
}
function moustache(x, y, s, t) {
  const lobe = (dir, k) => `<path d="M${x} ${y} C${x + dir * 8 * k} ${y - 7} ${x + dir * 26 * k} ${y - 8} ${x + dir * 33 * k} ${y + 4} C${x + dir * 26 * k} ${y + 1} ${x + dir * 14 * k} ${y + 9} ${x} ${y + 6} Z" fill="${C.ink}"/>`;
  const far = t > 0 ? -1 : 1, kNear = s * (1 - Math.abs(t) * 0.25), kFar = s * (1 - Math.abs(t) * 0.75);
  return t === 0 ? lobe(-1, s) + lobe(1, s) : lobe(far, kFar) + lobe(-far, kNear);
}

function face(t, e = {}) {
  const fx = 12 + t * 30, fy = -72, d = 25 * (1 - 0.3 * Math.abs(t));
  const near = t >= 0 ? 1 : -1, sxFar = 1 - Math.abs(t) * 0.45;
  const L = { x: fx - d, sx: near > 0 ? sxFar : 1 }, R = { x: fx + d, sx: near > 0 ? 1 : sxFar };
  const eyes = e.eyes || 'open';
  const showFar = Math.abs(t) < 0.8;
  let out = '';
  out += `<ellipse cx="${fx - d - 12 + Math.abs(t) * 22}" cy="${fy + 26}" rx="10" ry="6" fill="${C.cheek}" opacity="${showFar || near < 0 ? .5 : 0}"/><ellipse cx="${fx + d + 12 - Math.abs(t) * 22}" cy="${fy + 26}" rx="10" ry="6" fill="${C.cheek}" opacity="${showFar || near > 0 ? .5 : 0}"/>`;
  const lKind = eyes === 'wink' ? 'open' : eyes, rKind = eyes === 'wink' ? 'closed' : eyes;
  if (showFar || near < 0) out += eye(L.x, fy, lKind, L.sx) + brow(L.x, fy - 22, e.brows, -1, L.sx);
  if (showFar || near > 0) out += eye(R.x, fy, rKind, R.sx) + brow(R.x, fy - 22, e.brows, 1, R.sx);
  out += moustache(fx, fy + 26, 1, t);
  out += mouth(fx, fy + 40, e.mouth);
  if (e.mouth === 'bite') out += chip(fx + 6, fy + 54, 16, -20) + `<circle cx="${fx + 30}" cy="${fy + 58}" r="2.5" fill="${C.yellow}"/><circle cx="${fx + 38}" cy="${fy + 48}" r="2" fill="${C.yellow}"/><circle cx="${fx - 26}" cy="${fy + 60}" r="2" fill="${C.yellow}"/><path d="M${fx + 44} ${fy + 30} l10 -6 M${fx + 46} ${fy + 42} l12 0 M${fx + 44} ${fy + 54} l10 6" stroke="${C.maroon}" stroke-width="3" stroke-linecap="round"/>`;
  if (e.sweat) out += `<path d="M${fx + d + 30} ${fy - 30} q6 10 0 14 q-6 -4 0 -14z" fill="#8FC7E8"/>`;
  return out;
}

function arm(sx, sy, hx, hy, bend, hand = 'open', behind = false) {
  const mx = (sx + hx) / 2 + bend, my = (sy + hy) / 2;
  return `<path d="M${sx} ${sy} Q${mx} ${my} ${hx} ${hy}" fill="none" stroke="${C.line}" stroke-width="14" stroke-linecap="round" ${behind ? 'opacity=".9"' : ''}/><path d="M${sx} ${sy} Q${mx} ${my} ${hx} ${hy}" fill="none" stroke="#E4AE35" stroke-width="8" stroke-linecap="round"/>` +
    `<circle cx="${hx}" cy="${hy}" r="12" fill="${C.peelL}" stroke="${C.line}" stroke-width="3"/>` +
    (hand === 'thumb' ? `<path d="M${hx - 6} ${hy - 1} h12 M${hx - 6} ${hy + 5} h12" stroke="${C.line}" stroke-width="2" stroke-linecap="round"/><rect x="${hx - 5}" y="${hy - 30}" width="11" height="24" rx="5.5" fill="${C.peelL}" stroke="${C.line}" stroke-width="2.5"/>` : hand === 'fist' ? `<path d="M${hx - 6} ${hy - 3} h12 M${hx - 6} ${hy + 3} h12" stroke="${C.line}" stroke-width="2" stroke-linecap="round"/>` : `<circle cx="${hx + (hx > 0 ? -9 : 9)}" cy="${hy - 7}" r="5" fill="${C.peelL}" stroke="${C.line}" stroke-width="2.5"/>`);
}

// opts: t (-1..1 turn), back, e (expression), arms {L:[hx,hy,bend,hand], R:[...]}, prop, feet
function kunju(o = {}) {
  const t = o.t || 0, s = 1 - 0.28 * Math.abs(t), w = 70 * s, top = 12 + t * 10;
  const body = `M${top} -150 C${top + 58 * s} -150 ${w + 8} -92 ${w} -20 C${w} 60 ${w - 12} 108 ${w - 22} 128 L${-w + 22} 128 C${-w + 10} 108 ${-w} 60 ${-w} -20 C${-w} -95 ${top - 50 * s} -150 ${top} -150 Z`;
  const rx = (k) => (k + t * 0.5) * w;
  const ridges = `<path d="M${rx(-0.42)} -128 C${rx(-0.6)} -70 ${rx(-0.6)} 0 ${rx(-0.5)} 40" fill="none" stroke="#D69E25" stroke-width="2.5" opacity=".55"/><path d="M${rx(0.48)} -128 C${rx(0.62)} -70 ${rx(0.6)} 0 ${rx(0.5)} 40" fill="none" stroke="#D69E25" stroke-width="2.5" opacity=".55"/>`;
  const shine = o.back ? '' : `<path d="M${-w * 0.62} -96 C${-w * 0.78} -60 ${-w * 0.8} -20 ${-w * 0.74} 10" fill="none" stroke="#FFF4C4" stroke-width="7" stroke-linecap="round" opacity=".75"/>`;
  const spots = `<circle cx="${w * 0.55}" cy="-112" r="2.6" fill="#8A5A18" opacity=".55"/><circle cx="${w * 0.62}" cy="-100" r="1.8" fill="#8A5A18" opacity=".5"/><circle cx="${-w * 0.5}" cy="0" r="2" fill="#8A5A18" opacity=".45"/>`;
  const stem = `<path d="M${top - 8} -148 C${top - 8} -162 ${top - 2} -176 ${top + 8} -188 L${top + 22} -183 C${top + 14} -172 ${top + 10} -160 ${top + 10} -148 Z" fill="#7C9A3C" stroke="#55702A" stroke-width="3" stroke-linejoin="round"/><rect x="${top + 4}" y="-195" width="20" height="12" rx="4" transform="rotate(20 ${top + 14} -189)" fill="#4A3318"/>`;
  // mundu (white dhoti with gold kasavu border), wrapped at the waist
  const mw = 76 * s, ov = 20 * s + t * 26;
  const mundu = `<path d="M${-mw} 16 C${-mw - 2} 60 ${-mw - 8} 100 ${-mw - 10} 136 L${mw + 10} 136 C${mw + 8} 100 ${mw + 2} 60 ${mw} 16 Z" fill="${C.cloth}" stroke="#D8CBB0" stroke-width="2.5"/>` +
    `<path d="M${-mw - 1} 16 H${mw + 1} L${mw + 2} 30 H${-mw - 2} Z" fill="${C.clothS}" stroke="#D8CBB0" stroke-width="2"/>` +
    `<path d="M${-mw * 0.4} 40 C${-mw * 0.45} 80 ${-mw * 0.5} 110 ${-mw * 0.55} 132 M${mw * 0.7} 44 C${mw * 0.72} 80 ${mw * 0.75} 110 ${mw * 0.78} 132" fill="none" stroke="${C.clothS}" stroke-width="3"/>` +
    `<path d="M${-mw - 9} 116 H${mw + 9} L${mw + 10} 128 H${-mw - 10} Z" fill="${C.gold}"/><path d="M${-mw - 10} 131 H${mw + 10}" stroke="${C.maroon}" stroke-width="2.5"/>` +
    (o.back ? '' : `<path d="M${ov} 30 C${ov + 2} 70 ${ov + 4} 104 ${ov + 6} 136" fill="none" stroke="${C.gold}" stroke-width="7"/><path d="M${ov + 6} 30 C${ov + 8} 70 ${ov + 10} 104 ${ov + 12} 136" fill="none" stroke="${C.maroon}" stroke-width="1.6"/>` +
    `<path d="M${ov - 14} 18 q10 -10 22 0 q-6 12 -22 0z" fill="${C.cloth}" stroke="#D8CBB0" stroke-width="2"/>`);
  // feet: step = 0 standing, +1 right foot forward, -1 left foot forward (walk cycle)
  const st = o.step || 0;
  const fL = st > 0 ? [-42, 158, -14] : st < 0 ? [-12, 164, 0] : [-28, 164, 0];
  const fR = st > 0 ? [44, 164, 0] : st < 0 ? [14, 158, -14] : [28, 164, 0];
  const leg = (hx, [fx, fy]) => `M${hx} 134 L${fx} ${fy}`;
  const sandal = ([fx, fy, rot]) => `<g transform="translate(${fx - 4 + t * 8} ${fy + 6}) rotate(${rot})"><ellipse rx="20" ry="7" fill="${C.sandal}"/><path d="M-6 -4 q8 -6 14 0" fill="none" stroke="${C.gold}" stroke-width="3"/></g>`;
  const feet = `<path d="${leg(-24, fL)} ${leg(24, fR)}" stroke="${C.line}" stroke-width="13" stroke-linecap="round"/><path d="${leg(-24, fL)} ${leg(24, fR)}" stroke="#E4AE35" stroke-width="7" stroke-linecap="round"/>` + sandal(fL) + sandal(fR);
  const shL = [-w + 4, -12], shR = [w - 4, -12];
  const a = Object.assign({ L: [-w - 20, 44, -14], R: [w + 20, 44, 14] }, o.arms);
  const armsBack = o.back;
  const armL = arm(shL[0], shL[1], a.L[0], a.L[1], a.L[2], a.L[3], false);
  const armR = arm(shR[0], shR[1], a.R[0], a.R[1], a.R[2], a.R[3], false);
  const hideFarArm = Math.abs(t) > 0.8;
  const farArm = t > 0 ? armL : armR, nearArm = t > 0 ? armR : armL;
  return `<g>` +
    `<ellipse cx="${t * 8}" cy="174" rx="78" ry="10" fill="${C.ink}" opacity=".12"/>` +
    (o.prop && o.prop.behind ? o.prop.behind : '') +
    (hideFarArm ? '' : '') + feet + stem +
    `<path d="${body}" fill="url(#peel)" stroke="${C.line}" stroke-width="4" stroke-linejoin="round"/>` + ridges + shine + spots +
    (o.back ? '' : face(t, o.e)) + mundu +
    (hideFarArm ? nearArm : armL + armR) +
    (o.prop && o.prop.front ? o.prop.front : '') + `</g>`;
}

// props
// n = how many chips show above the rim (5 is a full cup; they disappear top-first)
const cup = (x, y, n = 5) => {
  const all = [[-18, -8, 12, -10], [0, -14, 13, 15], [18, -8, 12, 30], [-8, -2, 11, 5], [10, -1, 11, -25]];
  const keep = [3, 4, 0, 2, 1].slice(0, n);
  const chips = all.filter((_, i) => keep.includes(i)).map(([a, b, r, rot]) => chip(x + a, y + b, r, rot)).join('');
  const empty = n === 0 ? `<ellipse cx="${x}" cy="${y}" rx="33" ry="7" fill="#0E2A1F" stroke="#123326" stroke-width="2"/>` : '';
  return chips + empty + `<path d="M${x - 34} ${y} L${x + 34} ${y} L${x + 24} ${y + 56} L${x - 24} ${y + 56} Z" fill="url(#cupg)" stroke="#123326" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M${x - 33} ${y + 8} H${x + 33}" stroke="${C.gold}" stroke-width="5"/><path d="M${x - 25} ${y + 48} H${x + 25}" stroke="${C.gold}" stroke-width="4"/><circle cx="${x}" cy="${y + 28}" r="10" fill="${C.cream}" stroke="${C.gold}" stroke-width="2.5"/><circle cx="${x}" cy="${y + 28}" r="4.5" fill="${C.yellow}"/>`;
};

const svg = (vb, inner, bg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${defs}${bg ? `<rect x="-9999" y="-9999" width="99999" height="99999" fill="${bg}"/>` : ''}${inner}</svg>`;
const VB = '-130 -215 260 400';

const views = {
  front: kunju({ e: { mouth: 'smile' } }),
  threeq: kunju({ t: 0.55, e: { mouth: 'smile' }, arms: { L: [-58, 44, -10], R: [70, 44, 14] } }),
  side: kunju({ t: 0.9, e: { mouth: 'smile' }, arms: { R: [52, 46, 16] } }),
  back: kunju({ back: true }),
};
const expressions = {
  'Happy (default)': { mouth: 'smile' },
  'Big grin': { mouth: 'grin', eyes: 'closed' },
  'Cheeky wink': { mouth: 'grin', eyes: 'wink', brows: 'up' },
  'Surprised': { mouth: 'o', eyes: 'wide', brows: 'up' },
  'Crunch!': { mouth: 'bite', eyes: 'closed', brows: 'up' },
  'Focused': { mouth: 'flat', brows: 'determined' },
};
const poses = {
  'Namaskaram wave': kunju({ e: { mouth: 'grin', eyes: 'wink', brows: 'up' }, arms: { R: [104, -112, 34], L: [-90, 40, -14] } }),
  'Pulls the thread (hero)': kunju({ e: { mouth: 'flat', brows: 'determined' }, arms: { R: [78, -150, 30, 'fist'] }, prop: { behind: `<path d="M78 -400 V-150" stroke="${C.maroon}" stroke-width="3" stroke-dasharray="2 0"/><circle cx="78" cy="-206" r="4" fill="${C.gold}"/>` } }),
  'Cup of chips · crunch': kunju({ e: { mouth: 'bite', eyes: 'closed', brows: 'up' }, arms: { L: [-30, 40, -30], R: [44, 4, 24] }, prop: { front: cup(-10, 30) } }),
};

fs.writeFileSync(OUT + 'kunju-front.svg', svg(VB, views.front));
for (const [k, v] of Object.entries(views)) fs.writeFileSync(OUT + `turnaround-${k}.svg`, svg(VB, v));
const poseFiles = ['wave', 'pull-thread', 'cup-crunch'];
Object.values(poses).forEach((v, i) => fs.writeFileSync(OUT + `pose-${poseFiles[i]}.svg`, svg('-150 -230 300 420', v)));
// walk cycle (three-quarter, facing right): two contact frames with opposite arm and leg swing
fs.writeFileSync(OUT + 'walk-a.svg', svg('-150 -230 300 420', kunju({ t: 0.55, step: 1, e: { mouth: 'grin' }, arms: { L: [-28, 28, -26], R: [54, 52, 22] } })));
fs.writeFileSync(OUT + 'walk-b.svg', svg('-150 -230 300 420', kunju({ t: 0.55, step: -1, e: { mouth: 'grin' }, arms: { L: [-72, 48, -6], R: [94, 22, 4] } })));
// thumbs-up for the sealed packet
fs.writeFileSync(OUT + 'pose-thumbs-up.svg', svg('-150 -230 300 420', kunju({ e: { mouth: 'grin', eyes: 'wink', brows: 'up' }, arms: { R: [92, -36, 26, 'thumb'], L: [-90, 40, -14] } })));
// section 2: watching the slices drop in (hands up, delighted) and fanning (fist raised for the fan)
fs.writeFileSync(OUT + 'pose-watch.svg', svg('-150 -230 300 420', kunju({ e: { mouth: 'o', eyes: 'wide', brows: 'up' }, arms: { R: [58, -40, 30, 'fist'], L: [-58, -40, -30, 'fist'] } })));
fs.writeFileSync(OUT + 'pose-fan.svg', svg('-150 -230 300 420', kunju({ e: { mouth: 'grin', brows: 'up' }, arms: { R: [96, -70, 30, 'fist'], L: [-90, 40, -14] } })));
// section 5 bite sequence: ready (chip in hand) > lift (to the mouth) > bite (pose-cup-crunch) > chew
const cupArm = { L: [-30, 40, -30] };
const cupPose = {
  ready: (n) => kunju({ e: { mouth: 'smile', brows: 'up' }, arms: { ...cupArm, R: [62, 24, 22] }, prop: { front: cup(-10, 30, n) + chip(70, 8, 15, -15) } }),
  lift: (n) => kunju({ e: { mouth: 'o', eyes: 'wide', brows: 'up' }, arms: { ...cupArm, R: [52, -24, 30] }, prop: { front: cup(-10, 30, n) + chip(42, -38, 15, -25) } }),
  bite: (n) => kunju({ e: { mouth: 'bite', eyes: 'closed', brows: 'up' }, arms: { L: [-30, 40, -30], R: [44, 4, 24] }, prop: { front: cup(-10, 30, n) } }),
  chew: (n) => kunju({ e: { mouth: 'grin', eyes: 'closed', brows: 'up' }, arms: { ...cupArm, R: [64, 28, 22] }, prop: { front: cup(-10, 30, n) } }),
};
fs.writeFileSync(OUT + 'pose-cup-ready.svg', svg('-150 -230 300 420', cupPose.ready(5)));
fs.writeFileSync(OUT + 'pose-cup-lift.svg', svg('-150 -230 300 420', cupPose.lift(5)));
fs.writeFileSync(OUT + 'pose-cup-chew.svg', svg('-150 -230 300 420', cupPose.chew(5)));
// web frames for the emptying cup: -3 full, -2, -1, -0 empty (chips left in the cup)
const LEFT = { 3: 5, 2: 3, 1: 1, 0: 0 };
fs.mkdirSync(OUT + 'cup', { recursive: true });
for (const [k, f] of Object.entries(cupPose)) for (const [left, n] of Object.entries(LEFT)) fs.writeFileSync(OUT + `cup/${k}-${left}.svg`, svg('-150 -230 300 420', f(n)));
// empty cup: a shrug, one palm up, the empty cup tipped to show it
fs.writeFileSync(OUT + 'cup/shrug-0.svg', svg('-150 -230 300 420', kunju({ e: { mouth: 'flat', brows: 'up' }, arms: { L: [-74, 6, -24], R: [96, -14, 26] }, prop: { front: `<g transform="rotate(-16 -104 -22)">${cup(-104, -22, 0)}</g>` + arm(-52, 30, -74, 6, -24).replace(/<path[^>]*>/g, '') } })));
// looking up at the thread, before the tug
fs.writeFileSync(OUT + 'pose-look-up.svg', svg('-150 -230 300 420', kunju({ e: { mouth: 'o', eyes: 'wide', brows: 'up' }, arms: { R: [78, -150, 30] } })));
Object.entries(expressions).forEach(([k, e], i) => fs.writeFileSync(OUT + `expr-${i + 1}.svg`, svg('-70 -150 160 150', kunju({ e }))));

// board
const u = (s) => `data:image/svg+xml;base64,${Buffer.from(s).toString('base64')}`;
const cell = (label, s, h) => `<div style="text-align:center"><img src="${u(s)}" style="height:${h}px"><div style="font:600 14px system-ui;color:#5a4a36;margin-top:6px">${label}</div></div>`;
const sw = (c, n) => `<div style="display:flex;align-items:center;gap:8px;font:13px system-ui"><span style="width:26px;height:26px;border-radius:7px;background:${c};border:1px solid #0002"></span>${n} <span style="opacity:.55">${c}</span></div>`;
const sect = (t) => `<div style="font:700 13px system-ui;letter-spacing:.18em;color:${C.maroon};margin:26px 0 10px">${t}</div>`;
const html = `<html><body style="margin:0;background:#EFE7D6;color:${C.ink};font-family:Georgia,serif"><div style="padding:34px 44px">
<div style="font:700 13px system-ui;letter-spacing:.2em;color:${C.maroon}">MALABAR HOT CHIPS · MASCOT CHARACTER SHEET</div>
<div style="font-size:34px;font-weight:700;margin-top:6px">Meet Kunju <span style="font-size:17px;font-weight:400;opacity:.7">(working name, Malayalam for "little one")</span></div>
<div style="font:15px/1.5 system-ui;max-width:900px;margin-top:6px;opacity:.85">A ripe Nendran banana in a kasavu mundu with gold border, a proud Kerala moustache and leather sandals. Warm, cheeky, a little bit proud of his crunch.</div>
<div style="display:grid;grid-template-columns:2.2fr 1fr;gap:22px;margin-top:18px">
<div style="background:#fff;border-radius:18px;padding:18px 22px;box-shadow:0 6px 20px #0001">${sect('TURNAROUND')}<div style="display:flex;justify-content:space-around">
${cell('Front', svg(VB, views.front), 330)}${cell('Three-quarter', svg(VB, views.threeq), 330)}${cell('Side', svg(VB, views.side), 330)}${cell('Back', svg(VB, views.back), 330)}</div></div>
<div style="background:#fff;border-radius:18px;padding:18px 22px;box-shadow:0 6px 20px #0001">${sect('COLOURS')}<div style="display:grid;gap:9px">
${sw('#F9DA74', 'Peel highlight')}${sw('#E3A62A', 'Peel')}${sw(C.line, 'Outline')}${sw(C.cloth, 'Mundu')}${sw(C.gold, 'Kasavu zari')}${sw(C.maroon, 'Temple maroon')}${sw(C.sandal, 'Sandal')}${sw(C.ink, 'Ink')}</div>
${sect('RULES')}<div style="font:13px/1.55 system-ui">• Always wears the mundu, gold border at the hem<br>• Moustache + cheeks every time he faces us<br>• Stem tilts to his left<br>• Outline is warm brown, never black</div></div></div>
<div style="background:#fff;border-radius:18px;padding:18px 22px;box-shadow:0 6px 20px #0001;margin-top:22px">${sect('EXPRESSIONS')}<div style="display:flex;justify-content:space-around">
${Object.entries(expressions).map(([k, e]) => cell(k, svg('-70 -150 160 150', kunju({ e })), 150)).join('')}</div></div>
<div style="background:#fff;border-radius:18px;padding:18px 22px;box-shadow:0 6px 20px #0001;margin-top:22px">${sect('KEY POSES · FOR THE SITE SCENES')}<div style="display:flex;justify-content:space-around">
${Object.entries(poses).map(([k, v]) => cell(k, svg('-150 -230 300 420', v), 340)).join('')}</div></div>
</div></body></html>`;
if (process.argv[2]) (async () => { const { chromium } = require('playwright'); await (async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: +(process.argv[3] || 2) });
  await p.setContent(html); await p.waitForTimeout(400); await p.screenshot({ path: process.argv[2], fullPage: true }); await b.close(); })(); })();

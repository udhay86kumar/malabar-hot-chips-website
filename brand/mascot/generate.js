// Mascot generator: Kunju, the Malabar Hot Chips banana. Writes SVGs + a character-sheet PNG.
const fs = require('fs');
const OUT = '/home/user/malabar-hot-chips-website/brand/mascot/';
fs.mkdirSync(OUT, { recursive: true });
const C = { ink: '#2A241C', gold: '#C9972B', yellow: '#F2C14E', green: '#1F4D3A', maroon: '#7A1F2B', cream: '#FBF7EC',
  peelD: '#5C9C2A', peelL: '#B2DC62', line: '#4A8A24', cheek: '#E98A5B', cloth: '#FFFDF6', clothS: '#EDE4D0', sandal: '#5B3A12' };

const defs = `<defs>
<linearGradient id="peel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3F7E1E"/><stop offset=".14" stop-color="#6AAA30"/><stop offset=".36" stop-color="#B2DC62"/><stop offset=".55" stop-color="#93CB4C"/><stop offset=".82" stop-color="#5C9C2A"/><stop offset="1" stop-color="#386E1A"/></linearGradient>
<linearGradient id="peelV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9F7B8" stop-opacity=".28"/><stop offset=".35" stop-color="#E9F7B8" stop-opacity="0"/><stop offset=".72" stop-color="#0D2608" stop-opacity="0"/><stop offset="1" stop-color="#0D2608" stop-opacity=".6"/></linearGradient>
<radialGradient id="spec" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FBFFE8" stop-opacity=".95"/><stop offset=".5" stop-color="#E4F5B0" stop-opacity=".35"/><stop offset="1" stop-color="#E4F5B0" stop-opacity="0"/></radialGradient>
<radialGradient id="limb" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#D2EE8E"/><stop offset=".55" stop-color="#7DBA3E"/><stop offset="1" stop-color="#3C7420"/></radialGradient>
<radialGradient id="eyeG" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="#4A3A2A"/><stop offset=".6" stop-color="#1E1712"/><stop offset="1" stop-color="#0C0906"/></radialGradient>
<radialGradient id="shad" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#1A1208" stop-opacity=".42"/><stop offset=".6" stop-color="#1A1208" stop-opacity=".16"/><stop offset="1" stop-color="#1A1208" stop-opacity="0"/></radialGradient>
<linearGradient id="clothG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#D9CFB8"/><stop offset=".22" stop-color="#FFFDF6"/><stop offset=".45" stop-color="#FFFFFF"/><stop offset=".8" stop-color="#EDE4CF"/><stop offset="1" stop-color="#C9BC9F"/></linearGradient>
<linearGradient id="clothV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A2A10" stop-opacity=".22"/><stop offset=".18" stop-color="#3A2A10" stop-opacity="0"/><stop offset="1" stop-color="#3A2A10" stop-opacity="0"/></linearGradient>
<linearGradient id="zari" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6D77C"/><stop offset=".5" stop-color="#C9972B"/><stop offset="1" stop-color="#8A6414"/></linearGradient>
<linearGradient id="stemG" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#7DB83C"/><stop offset=".7" stop-color="#4E8A26"/><stop offset="1" stop-color="#2A4A16"/></linearGradient>
<radialGradient id="iris" cx="50%" cy="65%" r="55%"><stop offset="0" stop-color="#B9772F"/><stop offset=".55" stop-color="#7A4516"/><stop offset="1" stop-color="#3A1F0A"/></radialGradient>
<filter id="bl2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2"/></filter>
<filter id="bl5" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
<linearGradient id="chip" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FBE08A"/><stop offset="1" stop-color="#E9B23A"/></linearGradient>
<linearGradient id="cupg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#174032"/><stop offset=".5" stop-color="${C.green}"/><stop offset="1" stop-color="#163B2E"/></linearGradient>
</defs>`;

const chip = (x, y, r, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot})"><ellipse rx="${r}" ry="${r * 0.86}" fill="url(#chip)" stroke="#B07A1E" stroke-width="2"/><ellipse rx="${r * 0.55}" ry="${r * 0.46}" fill="none" stroke="${C.line}" stroke-opacity=".35" stroke-width="1.6"/><circle cx="${r * 0.3}" cy="${-r * 0.2}" r="${r * 0.08}" fill="${C.line}" opacity=".4"/></g>`;

function eye(x, y, kind, sx = 1) {
  if (kind === 'closed') return `<path d="M${x - 12 * sx} ${y + 3} Q${x} ${y - 11} ${x + 12 * sx} ${y + 3}" fill="none" stroke="${C.ink}" stroke-width="5.5" stroke-linecap="round"/>`;
  if (kind === 'wide') return `<ellipse cx="${x}" cy="${y}" rx="${14.5 * sx}" ry="18" fill="#FBFBF2" stroke="${C.ink}" stroke-width="3"/><ellipse cx="${x}" cy="${y + 6}" rx="${12 * sx}" ry="10" fill="#C9C9B4" opacity=".35"/><ellipse cx="${x + 1}" cy="${y + 2}" rx="${7.5 * sx}" ry="9.5" fill="url(#iris)"/><ellipse cx="${x + 1}" cy="${y + 2}" rx="${4 * sx}" ry="5" fill="#0A0705"/><circle cx="${x + 3.5}" cy="${y - 2.5}" r="3" fill="#fff"/>`;
  return `<ellipse cx="${x}" cy="${y + 2}" rx="${13.5 * sx}" ry="17.5" fill="#173A0E" opacity=".35"/><ellipse cx="${x}" cy="${y}" rx="${12.5 * sx}" ry="16.5" fill="#120D09"/><ellipse cx="${x}" cy="${y + 4}" rx="${9.5 * sx}" ry="10.5" fill="url(#iris)"/><ellipse cx="${x}" cy="${y + 4}" rx="${5 * sx}" ry="5.8" fill="#0A0705"/><ellipse cx="${x + 3.6 * sx}" cy="${y - 6}" rx="${5 * sx}" ry="5.6" fill="#fff"/><circle cx="${x - 3.6 * sx}" cy="${y + 7.5}" r="2.2" fill="#fff" opacity=".8"/>`;
}
function brow(x, y, kind, side, sx = 1) {
  const up = kind === 'up' ? -7 : 0;
  const tilt = kind === 'determined' ? 6 * side : kind === 'sad' ? -5 * side : 0; // side: -1 left, +1 right
  return `<path d="M${x - 11 * sx} ${y + up + (side < 0 ? 0 : tilt)} Q${x} ${y - 10 + up} ${x + 11 * sx} ${y + up + (side < 0 ? tilt : 0)}" fill="none" stroke="${C.ink}" stroke-width="6.5" stroke-linecap="round"/>`;
}
function mouth(x, y, kind) {
  switch (kind) {
    case 'grin': return `<path d="M${x - 17} ${y - 2} Q${x} ${y + 24} ${x + 17} ${y - 2} Z" fill="${C.maroon}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/><path d="M${x - 8} ${y + 9} Q${x} ${y + 4} ${x + 8} ${y + 9} Q${x} ${y + 15} ${x - 8} ${y + 9}" fill="#E0727A"/><path d="M${x - 13} ${y} H${x + 13}" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;
    case 'o': return `<ellipse cx="${x}" cy="${y + 6}" rx="8" ry="10" fill="${C.maroon}" stroke="${C.ink}" stroke-width="3"/>`;
    case 'bite': return `<ellipse cx="${x}" cy="${y + 10}" rx="14" ry="11" fill="${C.maroon}" stroke="${C.ink}" stroke-width="3"/>`;
    case 'flat': return `<path d="M${x - 9} ${y + 4} Q${x} ${y + 8} ${x + 9} ${y + 3}" fill="none" stroke="${C.ink}" stroke-width="3.5" stroke-linecap="round"/>`;
    default: return `<path d="M${x - 14} ${y + 1} Q${x - 1} ${y + 18} ${x + 15} ${y - 4}" fill="none" stroke="${C.ink}" stroke-width="4.5" stroke-linecap="round"/><path d="M${x + 13} ${y - 8} q5 3 4 8" fill="none" stroke="${C.ink}" stroke-width="2.6" stroke-linecap="round" opacity=".75"/><path d="M${x - 6} ${y + 10} q6 5 12 1" fill="#C25A5F" opacity=".0"/>`;
  }
}
function moustache(x, y, s, t) {
  const lobe = (dir, k) => `<path d="M${x} ${y} C${x + dir * 8 * k} ${y - 7} ${x + dir * 26 * k} ${y - 8} ${x + dir * 33 * k} ${y + 4} C${x + dir * 26 * k} ${y + 1} ${x + dir * 14 * k} ${y + 9} ${x} ${y + 6} Z" fill="${C.ink}"/>`;
  const far = t > 0 ? -1 : 1, kNear = s * (1 - Math.abs(t) * 0.25), kFar = s * (1 - Math.abs(t) * 0.75);
  const sheen = (dir, k) => `<path d="M${x + dir * 6 * k} ${y - 1} C${x + dir * 14 * k} ${y - 4} ${x + dir * 22 * k} ${y - 4} ${x + dir * 27 * k} ${y}" fill="none" stroke="#6B5A44" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>`;
  const curl = (dir, k) => { const ex = x + dir * 33 * k; return `<path d="M${ex - dir * 2} ${y + 4} C${ex + dir * 8 * k} ${y + 4} ${ex + dir * 9 * k} ${y - 8} ${ex + dir * 2 * k} ${y - 9} C${ex - dir * 2 * k} ${y - 9} ${ex - dir * 2 * k} ${y - 4} ${ex + dir * 1.5 * k} ${y - 3.5}" fill="none" stroke="${C.ink}" stroke-width="${3.6 * k}" stroke-linecap="round"/>`; };
  return t === 0 ? lobe(-1, s) + lobe(1, s) + curl(-1, s) + curl(1, s) + sheen(-1, s) + sheen(1, s) : lobe(far, kFar) + lobe(-far, kNear) + curl(-far, kNear) + sheen(-far, kNear);
}

function face(t, e = {}) {
  const fx = 18 + t * 30, fy = -74, d = 27 * (1 - 0.3 * Math.abs(t));
  const near = t >= 0 ? 1 : -1, sxFar = 1 - Math.abs(t) * 0.45;
  const L = { x: fx - d, sx: near > 0 ? sxFar : 1 }, R = { x: fx + d, sx: near > 0 ? 1 : sxFar };
  const eyes = e.eyes || 'open';
  const showFar = Math.abs(t) < 0.8;
  let out = '';
  out += `<ellipse cx="${fx - d - 12 + Math.abs(t) * 22}" cy="${fy + 28}" rx="13" ry="9" fill="${C.cheek}" filter="url(#bl2)" opacity="${showFar || near < 0 ? .62 : 0}"/><ellipse cx="${fx + d + 12 - Math.abs(t) * 22}" cy="${fy + 28}" rx="13" ry="9" fill="${C.cheek}" filter="url(#bl2)" opacity="${showFar || near > 0 ? .62 : 0}"/>`;
  const lKind = eyes === 'wink' ? 'open' : eyes, rKind = eyes === 'wink' ? 'closed' : eyes;
  if (showFar || near < 0) out += eye(L.x, fy, lKind, L.sx) + brow(L.x, fy - 27, e.brows, -1, L.sx);
  if (showFar || near > 0) out += eye(R.x, fy, rKind, R.sx) + brow(R.x, fy - 27, e.brows, 1, R.sx);
  out += moustache(fx, fy + 28, 1.2, t);
  out += mouth(fx, fy + 44, e.mouth);
  if (e.mouth === 'bite') out += chip(fx + 6, fy + 54, 16, -20) + `<circle cx="${fx + 30}" cy="${fy + 58}" r="2.5" fill="${C.yellow}"/><circle cx="${fx + 38}" cy="${fy + 48}" r="2" fill="${C.yellow}"/><circle cx="${fx - 26}" cy="${fy + 60}" r="2" fill="${C.yellow}"/><path d="M${fx + 44} ${fy + 30} l10 -6 M${fx + 46} ${fy + 42} l12 0 M${fx + 44} ${fy + 54} l10 6" stroke="${C.maroon}" stroke-width="3" stroke-linecap="round"/>`;
  if (e.sweat) out += `<path d="M${fx + d + 30} ${fy - 30} q6 10 0 14 q-6 -4 0 -14z" fill="#8FC7E8"/>`;
  return out;
}

function arm(sx, sy, hx, hy, bend, hand = 'open', behind = false) {
  const mx = (sx + hx) / 2 + bend, my = (sy + hy) / 2;
  const d = `M${sx} ${sy} Q${mx} ${my} ${hx} ${hy}`;
  return `<path d="${d}" fill="none" stroke="${C.line}" stroke-width="20" stroke-linecap="round" ${behind ? 'opacity=".9"' : ''}/><path d="${d}" fill="none" stroke="#6AAA30" stroke-width="16" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#3F7E1E" stroke-width="5" stroke-linecap="round" opacity=".45" transform="translate(2.5 2.5)"/><path d="${d}" fill="none" stroke="#D6F09A" stroke-width="5" stroke-linecap="round" opacity=".75" transform="translate(-3 -3)"/>` +
    `<ellipse cx="${hx}" cy="${hy}" rx="17" ry="16" fill="url(#limb)" stroke="${C.line}" stroke-width="1.5"/><ellipse cx="${hx - 5}" cy="${hy - 7}" rx="6" ry="3.6" fill="#F6FFDC" opacity=".75"/>` +
    (hand === 'thumb' ? `<path d="M${hx - 9} ${hy - 1} h18 M${hx - 9} ${hy + 6} h18" stroke="${C.line}" stroke-width="2" stroke-linecap="round"/><rect x="${hx - 7}" y="${hy - 38}" width="15" height="28" rx="7.5" fill="url(#limb)" stroke="${C.line}" stroke-width="2.5"/>` : hand === 'fist' ? `<path d="M${hx - 9} ${hy - 4} h18 M${hx - 9} ${hy + 4} h18" stroke="${C.line}" stroke-width="2" stroke-linecap="round"/>` : `<ellipse cx="${hx + (hx > 0 ? -13 : 13)}" cy="${hy - 9}" rx="7" ry="8" fill="url(#limb)" stroke="${C.line}" stroke-width="2.5"/>`);
}

// opts: t (-1..1 turn), back, e (expression), arms {L:[hx,hy,bend,hand], R:[...]}, prop, feet
function kunju(o = {}) {
  const t = o.t || 0, s = 1 - 0.28 * Math.abs(t), w = 70 * s, top = 34 + t * 10;
  // a Nendran leans and tapers to the stem: fuller, rounder back on his right, flatter belly on his left
  const body = `M${top} -154 C${top + 34 * s} -156 ${w + 24} -112 ${w + 10} -24 C${w + 4} 60 ${w - 12} 108 ${w - 22} 128 L${-w + 22} 128 C${-w + 8} 108 ${-w - 4} 60 ${-w} -10 C${-w + 6} -78 ${top - 30 * s} -150 ${top} -154 Z`;
  const rx = (k) => (k + t * 0.5) * w;
  // angled ridges of a raw Nendran: a dark crease with a lit edge beside it
  const ridge = (k, k2, k3) => { const d = `M${rx(k)} -132 C${rx(k2)} -70 ${rx(k2)} 0 ${rx(k3)} 44`; return `<path d="${d}" fill="none" stroke="#1F4512" stroke-width="4" opacity=".4" filter="url(#bl2)"/><path d="${d}" fill="none" stroke="#1F4512" stroke-width="1.6" opacity=".55"/><path d="${d}" fill="none" stroke="#D2EE96" stroke-width="2" opacity=".65" transform="translate(-2.6 0)"/>`; };
  const facet = `<path d="M${rx(-0.42)} -132 C${rx(-0.6)} -70 ${rx(-0.6)} 0 ${rx(-0.5)} 44 L${rx(0.5)} 44 C${rx(0.6)} 0 ${rx(0.62)} -70 ${rx(0.48)} -132 Z" fill="#DDF5A6" opacity=".12"/>`;
  const ridges = facet + ridge(-0.42, -0.6, -0.5) + ridge(0.48, 0.62, 0.5);
  const shine = o.back ? '' : `<path d="M${-w * 0.62 + t * 10} -60 C${-w * 0.66 + t * 10} -100 ${-w * 0.3 + t * 10} -138 ${top - 6} -146" fill="none" stroke="#FFFFF2" stroke-width="5" stroke-linecap="round" opacity=".55"/><ellipse cx="${-w * 0.4 + t * 10}" cy="-106" rx="${19 * s}" ry="38" fill="url(#spec)" transform="rotate(16 ${-w * 0.4 + t * 10} -106)"/><path d="M${-w * 0.6} -80 C${-w * 0.8} -46 ${-w * 0.86} -12 ${-w * 0.82} 20" fill="none" stroke="#F2FCD4" stroke-width="7" stroke-linecap="round" opacity=".7" filter="url(#bl2)"/><ellipse cx="${-w * 0.32 + t * 10}" cy="-122" rx="5" ry="7.5" fill="#FFFFF6" transform="rotate(20 ${-w * 0.32 + t * 10} -122)"/><circle cx="${-w * 0.42 + t * 10}" cy="-102" r="2.4" fill="#FFFFF6" opacity=".85"/>`;
  const rim = `<g clip-path="url(#kbody)"><path d="${body}" fill="none" stroke="#0B2206" stroke-width="22" opacity=".42" filter="url(#bl5)"/><path d="M${w + 6} -96 C${w + 14} -40 ${w + 10} 10 ${w - 2} 48" fill="none" stroke="#E8F7B0" stroke-width="9" stroke-linecap="round" opacity=".75" filter="url(#bl2)" transform="translate(-6 0)"/></g>`;
  const spots = `<circle cx="${w * 0.52}" cy="-108" r="1.6" fill="#1F4512" opacity=".45"/><circle cx="${w * 0.6}" cy="-96" r="1.2" fill="#1F4512" opacity=".4"/><circle cx="${-w * 0.48}" cy="-2" r="1.3" fill="#1F4512" opacity=".35"/>`;
  const stem = `<path d="M${top - 8} -148 C${top - 8} -162 ${top - 2} -176 ${top + 8} -188 L${top + 22} -183 C${top + 14} -172 ${top + 10} -160 ${top + 10} -148 Z" fill="url(#stemG)" stroke="#1E3F10" stroke-width="2.5" stroke-linejoin="round"/><path d="M${top - 3} -152 C${top - 3} -164 ${top + 1} -174 ${top + 8} -183" fill="none" stroke="#A9D46A" stroke-width="2" stroke-linecap="round" opacity=".7"/><rect x="${top + 4}" y="-195" width="20" height="12" rx="4" transform="rotate(20 ${top + 14} -189)" fill="#2B2416"/><rect x="${top + 7}" y="-194" width="9" height="3" rx="1.5" transform="rotate(20 ${top + 14} -189)" fill="#6A5B3E" opacity=".8"/>`;
  // mundu (white dhoti with gold kasavu border), wrapped at the waist
  const mw = 76 * s, ov = 20 * s + t * 26;
  const Y = (y) => +(38 + (y - 16) * 0.78).toFixed(1);
  const mundu = `<path d="M${-mw} ${Y(16)} C${-mw - 2} ${Y(60)} ${-mw - 8} ${Y(100)} ${-mw - 10} ${Y(136)} L${mw + 10} ${Y(136)} C${mw + 8} ${Y(100)} ${mw + 2} ${Y(60)} ${mw} ${Y(16)} Z" fill="url(#clothG)" stroke="#CFC1A2" stroke-width="2.5"/>` +
    `<path d="M${-mw} ${Y(16)} C${-mw - 2} ${Y(60)} ${-mw - 8} ${Y(100)} ${-mw - 10} ${Y(136)} L${mw + 10} ${Y(136)} C${mw + 8} ${Y(100)} ${mw + 2} ${Y(60)} ${mw} ${Y(16)} Z" fill="url(#clothV)"/>` +
    `<path d="M${-mw - 1} ${Y(16)} H${mw + 1} L${mw + 2} ${Y(30)} H${-mw - 2} Z" fill="url(#clothG)" stroke="#CFC1A2" stroke-width="2"/><path d="M${-mw - 2} ${Y(30)} H${mw + 2}" stroke="#3A2A10" stroke-opacity=".18" stroke-width="3" filter="url(#bl2)"/>` +
    `<path d="M${-mw * 0.4} ${Y(40)} C${-mw * 0.45} ${Y(80)} ${-mw * 0.5} ${Y(110)} ${-mw * 0.55} ${Y(132)} M${mw * 0.7} ${Y(44)} C${mw * 0.72} ${Y(80)} ${mw * 0.75} ${Y(110)} ${mw * 0.78} ${Y(132)}" fill="none" stroke="#D8CCB0" stroke-width="3" opacity=".8"/>` +
    `<path d="M${-mw - 9} ${Y(116)} H${mw + 9} L${mw + 10} ${Y(128)} H${-mw - 10} Z" fill="url(#zari)"/><path d="M${-mw - 9} ${Y(117.5)} H${mw + 9}" stroke="#FFF1BE" stroke-width="1.2" opacity=".8"/><path d="M${-mw - 10} ${Y(131)} H${mw + 10}" stroke="${C.maroon}" stroke-width="2.5"/>` +
    (o.back ? '' : `<path d="M${ov} ${Y(30)} C${ov + 2} ${Y(70)} ${ov + 4} ${Y(104)} ${ov + 6} ${Y(136)}" fill="none" stroke="url(#zari)" stroke-width="7"/><path d="M${ov + 6} ${Y(30)} C${ov + 8} ${Y(70)} ${ov + 10} ${Y(104)} ${ov + 12} ${Y(136)}" fill="none" stroke="${C.maroon}" stroke-width="1.6"/>` +
    `<path d="M${ov - 14} ${Y(18)} q10 -10 22 0 q-6 12 -22 0z" fill="${C.cloth}" stroke="#D8CBB0" stroke-width="2"/>`);
  const tx = w - 6, tw = 22, TL = tx - tw / 2, TR = tx + tw / 2;
  const towel = `<path d="M${TL - 6} -24 C${TL - 4} -2 ${TL - 9} 22 ${TL - 10} 46 L${TR - 8} 48 C${TR - 5} 22 ${TR + 3} -2 ${TR + 8} -16 Z" fill="url(#clothG)" stroke="#CFC1A2" stroke-width="1.8"/>` +
    `<path d="M${TL - 6} -24 C${tx - 2} -38 ${TR + 10} -34 ${TR + 12} -16 L${TR + 8} -16 Z" fill="#F1E8D2" stroke="#CFC1A2" stroke-width="1.8"/>` +
    `<path d="M${TL - 4} -12 C${TL - 3} 10 ${TL - 6} 28 ${TL - 7} 40" fill="none" stroke="#3A2A10" stroke-opacity=".12" stroke-width="4" filter="url(#bl2)"/>` +
    `<path d="M${TL - 9.4} 30 L${TR - 7.6} 31.4" stroke="url(#zari)" stroke-width="4.5"/><path d="M${TL - 9.6} 35.5 L${TR - 7.8} 37" stroke="${C.maroon}" stroke-width="1.8"/><path d="M${TL - 9.8} 40 L${TR - 7.9} 41.4" stroke="url(#zari)" stroke-width="2.2"/>` +
    Array.from({ length: 6 }, (_, i) => { const fx = TL - 9 + i * (tw - 2) / 5; return `<path d="M${fx} ${47 + i * 0.3} v6" stroke="#E4D8BE" stroke-width="1.8" stroke-linecap="round"/>`; }).join('');
  // back half of the thorthu, hanging behind him past the body edge
  const towelBack = `<path d="M${w - 6} -30 C${w + 12} -26 ${w + 18} 0 ${w + 18} 36 L${w - 2} 36 Z" fill="#E6DCC4" stroke="#CFC1A2" stroke-width="1.8"/><path d="M${w + 1} 24 H${w + 18}" stroke="url(#zari)" stroke-width="3.5"/><path d="M${w + 1} 29 H${w + 18}" stroke="${C.maroon}" stroke-width="1.5"/>`;
  // feet: step = 0 standing, +1 right foot forward, -1 left foot forward (walk cycle)
  const st = o.step || 0;
  const fL = st > 0 ? [-42, 158, -14] : st < 0 ? [-12, 164, 0] : [-28, 164, 0];
  const fR = st > 0 ? [44, 164, 0] : st < 0 ? [14, 158, -14] : [28, 164, 0];
  const leg = (hx, [fx, fy]) => `M${hx} 128 L${fx} ${fy}`;
  const sandal = ([fx, fy, rot]) => `<g transform="translate(${fx - 4 + t * 8} ${fy + 6}) rotate(${rot})"><ellipse rx="24" ry="8.5" fill="${C.sandal}"/><ellipse cx="-4" cy="-2" rx="12" ry="2.5" fill="#9A6A30" opacity=".6"/><path d="M-6 -4 q8 -6 14 0" fill="none" stroke="url(#zari)" stroke-width="3"/></g>`;
  const feet = `<path d="${leg(-24, fL)} ${leg(24, fR)}" stroke="${C.line}" stroke-width="19" stroke-linecap="round"/><path d="${leg(-24, fL)} ${leg(24, fR)}" stroke="#6AAA30" stroke-width="15" stroke-linecap="round"/><path d="${leg(-24, fL)} ${leg(24, fR)}" stroke="#D6F09A" stroke-width="4.5" stroke-linecap="round" opacity=".7" transform="translate(-2 0)"/>` + sandal(fL) + sandal(fR);
  const shL = [-w + 4, -12], shR = [w - 4, -12];
  const a = Object.assign({ L: [-w - 20, 44, -14], R: [w + 20, 44, 14] }, o.arms);
  const armsBack = o.back;
  const armL = a.L ? arm(shL[0], shL[1], a.L[0], a.L[1], a.L[2], a.L[3], false) : '';
  const armR = a.R ? arm(shR[0], shR[1], a.R[0], a.R[1], a.R[2], a.R[3], false) : '';
  const hideFarArm = Math.abs(t) > 0.8;
  const farArm = t > 0 ? armL : armR, nearArm = t > 0 ? armR : armL;
  return `<g>` +
    `<ellipse cx="${t * 8}" cy="174" rx="92" ry="14" fill="url(#shad)"/><ellipse cx="${t * 8}" cy="172" rx="52" ry="6" fill="#1A1208" opacity=".2" filter="url(#bl2)"/>` +
    (o.prop && o.prop.behind ? o.prop.behind : '') +
    (hideFarArm ? '' : '') + feet + stem +
    `<clipPath id="kbody"><path d="${body}"/></clipPath><path d="${body}" fill="url(#peel)"/><path d="${body}" fill="url(#peelV)"/>` + rim + `<g clip-path="url(#kbody)">${ridges}${shine}${spots}</g>` +
    `<ellipse cx="0" cy="42" rx="${w * 0.95}" ry="14" fill="#0D2608" opacity=".5" filter="url(#bl5)"/><path d="${body}" fill="none" stroke="#3C761C" stroke-width="1.6" stroke-linejoin="round" opacity=".6"/>` +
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

// fresh-prep kitchen scenes: Kunju cooking on the counter (frames -a/-b alternate for chopping, stirring, shaking)
const COOK = '/home/user/malabar-hot-chips-website/public/img/kunju/';
fs.mkdirSync(COOK, { recursive: true });
const focus = { mouth: 'smile', brows: 'determined' };
const cookPoses = {
  // working arm left off: the site draws it and moves it smoothly (src/ui/prep/scenes.jsx)
  'slice-body': kunju({ e: focus, arms: { R: null, L: [-86, 30, -14] } }),
  'plate': kunju({ e: { mouth: 'o', eyes: 'wide', brows: 'up' }, arms: { R: [108, -56, 26, 'fist'], L: [-86, 30, -14] } }),
  'stir-body': kunju({ e: { mouth: 'grin', brows: 'determined' }, arms: { R: null, L: [-86, 30, -14] } }),
  'salt-body': kunju({ e: { mouth: 'grin', eyes: 'wink', brows: 'up' }, arms: { L: null, R: [90, 40, 14] } }),
  'pack-watch': kunju({ e: { mouth: 'o', eyes: 'wide', brows: 'up' }, arms: { R: [58, -40, 30, 'fist'], L: [-58, -40, -30, 'fist'] } }),
  'pack-done': kunju({ e: { mouth: 'grin', eyes: 'wink', brows: 'up' }, arms: { R: [92, -40, 26, 'thumb'], L: [-86, 30, -14] } }),
};
// New Year banner: waving, in a striped party hat (upper body crop for a slim strip)
const partyHat = `<g transform="rotate(14 42 -150)"><path d="M10 -148 L46 -236 L80 -148 Z" fill="${C.maroon}" stroke="#4A1018" stroke-width="2.5" stroke-linejoin="round"/>` +
  `<clipPath id="hatc"><path d="M10 -148 L46 -236 L80 -148 Z"/></clipPath><g clip-path="url(#hatc)" fill="${C.gold}"><path d="M0 -170 L100 -196 L100 -184 L0 -158 Z"/><path d="M0 -204 L100 -230 L100 -220 L0 -194 Z"/></g>` +
  `<path d="M22 -176 L40 -220" stroke="#fff" stroke-opacity=".35" stroke-width="4" stroke-linecap="round"/>` +
  `<ellipse cx="45" cy="-148" rx="37" ry="7" fill="${C.gold}" stroke="#8A6414" stroke-width="2"/>` +
  `<circle cx="46" cy="-240" r="10" fill="#F6D77C" stroke="#C9972B" stroke-width="2"/><circle cx="43" cy="-243" r="3.5" fill="#fff" opacity=".7"/></g>`;
fs.writeFileSync(COOK + 'party.svg', svg('-150 -262 300 300', kunju({ e: { mouth: 'grin', eyes: 'wink', brows: 'up' }, arms: { R: [104, -112, 34], L: [-90, 40, -14] }, prop: { front: partyHat } })));
for (const [k, v] of Object.entries(cookPoses)) fs.writeFileSync(COOK + `cook-${k}.svg`, svg('-200 -210 600 420', v));

// board
const u = (s) => `data:image/svg+xml;base64,${Buffer.from(s).toString('base64')}`;
const cell = (label, s, h) => `<div style="text-align:center"><img src="${u(s)}" style="height:${h}px"><div style="font:600 14px system-ui;color:#5a4a36;margin-top:6px">${label}</div></div>`;
const sw = (c, n) => `<div style="display:flex;align-items:center;gap:8px;font:13px system-ui"><span style="width:26px;height:26px;border-radius:7px;background:${c};border:1px solid #0002"></span>${n} <span style="opacity:.55">${c}</span></div>`;
const sect = (t) => `<div style="font:700 13px system-ui;letter-spacing:.18em;color:${C.maroon};margin:26px 0 10px">${t}</div>`;
const html = `<html><body style="margin:0;background:#EFE7D6;color:${C.ink};font-family:Georgia,serif"><div style="padding:34px 44px">
<div style="font:700 13px system-ui;letter-spacing:.2em;color:${C.maroon}">MALABAR HOT CHIPS · MASCOT CHARACTER SHEET</div>
<div style="font-size:34px;font-weight:700;margin-top:6px">Meet Kunju <span style="font-size:17px;font-weight:400;opacity:.7">(working name, Malayalam for "little one")</span></div>
<div style="font:15px/1.5 system-ui;max-width:900px;margin-top:6px;opacity:.85">A raw green Nendran banana in a kasavu mundu with gold border, a proud twirled Kerala moustache and leather sandals. Warm, cheeky, a little bit proud of his crunch.</div>
<div style="display:grid;grid-template-columns:2.2fr 1fr;gap:22px;margin-top:18px">
<div style="background:#fff;border-radius:18px;padding:18px 22px;box-shadow:0 6px 20px #0001">${sect('TURNAROUND')}<div style="display:flex;justify-content:space-around">
${cell('Front', svg(VB, views.front), 330)}${cell('Three-quarter', svg(VB, views.threeq), 330)}${cell('Side', svg(VB, views.side), 330)}${cell('Back', svg(VB, views.back), 330)}</div></div>
<div style="background:#fff;border-radius:18px;padding:18px 22px;box-shadow:0 6px 20px #0001">${sect('COLOURS')}<div style="display:grid;gap:9px">
${sw('#B2DC62', 'Peel highlight')}${sw('#6AAA30', 'Peel')}${sw(C.line, 'Outline')}${sw(C.cloth, 'Mundu')}${sw(C.gold, 'Kasavu zari')}${sw(C.maroon, 'Temple maroon')}${sw(C.sandal, 'Sandal')}${sw(C.ink, 'Ink')}</div>
${sect('RULES')}<div style="font:13px/1.55 system-ui">• Always wears the mundu, gold border at the hem<br>• Moustache + cheeks every time he faces us<br>• Stem tilts to his left<br>• Soft leaf-green edges, never black</div></div></div>
<div style="background:#fff;border-radius:18px;padding:18px 22px;box-shadow:0 6px 20px #0001;margin-top:22px">${sect('EXPRESSIONS')}<div style="display:flex;justify-content:space-around">
${Object.entries(expressions).map(([k, e]) => cell(k, svg('-70 -150 160 150', kunju({ e })), 150)).join('')}</div></div>
<div style="background:#fff;border-radius:18px;padding:18px 22px;box-shadow:0 6px 20px #0001;margin-top:22px">${sect('KEY POSES · FOR THE SITE SCENES')}<div style="display:flex;justify-content:space-around">
${Object.entries(poses).map(([k, v]) => cell(k, svg('-150 -230 300 420', v), 340)).join('')}</div></div>
</div></body></html>`;
if (process.argv[2]) (async () => { const { chromium } = require('playwright'); await (async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: +(process.argv[3] || 2) });
  await p.setContent(html); await p.waitForTimeout(400); await p.screenshot({ path: process.argv[2], fullPage: true }); await b.close(); })(); })();

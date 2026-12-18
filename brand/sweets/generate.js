// Sweets generator: Palkova, Badusha and Gulab Jamun, each served on a brass plate. Writes SVGs
// to brand/sweets and copies them to public/story. node brand/sweets/generate.js [board.png]
const fs = require('fs');
const path = require('path');
const OUT = __dirname;
const PUB = path.join(__dirname, '..', '..', 'public', 'story');

const defs = `<defs>
<linearGradient id="brass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8A5E14"/><stop offset=".28" stop-color="#E9C46A"/><stop offset=".45" stop-color="#FFF0B8"/><stop offset=".62" stop-color="#D3A23E"/><stop offset="1" stop-color="#7A5210"/></linearGradient>
<radialGradient id="dish" cx="45%" cy="40%" r="70%"><stop offset="0" stop-color="#F7DE94"/><stop offset=".6" stop-color="#D9A947"/><stop offset="1" stop-color="#A8771E"/></radialGradient>
<radialGradient id="shad" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#2A1A0A" stop-opacity=".35"/><stop offset="1" stop-color="#2A1A0A" stop-opacity="0"/></radialGradient>
<radialGradient id="kova" cx="38%" cy="30%" r="75%"><stop offset="0" stop-color="#F6DDB0"/><stop offset=".55" stop-color="#DDB27A"/><stop offset="1" stop-color="#B9844A"/></radialGradient>
<radialGradient id="badu" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="#F6C46A"/><stop offset=".55" stop-color="#D98E2E"/><stop offset="1" stop-color="#A55E18"/></radialGradient>
<radialGradient id="jamun" cx="36%" cy="30%" r="72%"><stop offset="0" stop-color="#B5562A"/><stop offset=".5" stop-color="#7A3014"/><stop offset="1" stop-color="#3E1607"/></radialGradient>
<linearGradient id="syrup" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E7A445" stop-opacity=".85"/><stop offset="1" stop-color="#B86A1E" stop-opacity=".95"/></linearGradient>
<linearGradient id="leafG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5FA24A"/><stop offset="1" stop-color="#2F6B2C"/></linearGradient>
<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2"/></filter>
</defs>`;

// a brass thali seen from the front at a low angle
const plate = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy + ry * 0.5}" rx="${rx * 1.05}" ry="${ry * 0.7}" fill="url(#shad)"/>
<ellipse cx="${cx}" cy="${cy + 6}" rx="${rx}" ry="${ry}" fill="url(#brass)"/>
<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#brass)"/>
<ellipse cx="${cx}" cy="${cy + 2}" rx="${rx * 0.86}" ry="${ry * 0.8}" fill="url(#dish)"/>
<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="#7A5210" stroke-width="1.5" opacity=".6"/>
<path d="M${cx - rx * 0.7} ${cy - ry * 0.55} Q${cx - rx * 0.2} ${cy - ry * 0.95} ${cx + rx * 0.35} ${cy - ry * 0.82}" fill="none" stroke="#FFF6D0" stroke-width="3" stroke-linecap="round" opacity=".7"/>`;

// banana-leaf liner
const leaf = (cx, cy, w, h, rot = -6) => `<g transform="translate(${cx} ${cy}) rotate(${rot})"><path d="M${-w} 0 C${-w * 0.5} ${-h} ${w * 0.6} ${-h} ${w} 0 C${w * 0.6} ${h} ${-w * 0.5} ${h} ${-w} 0 Z" fill="url(#leafG)"/>
<path d="M${-w + 4} 0 H${w - 4}" stroke="#A9D47E" stroke-width="2.5"/>${[-0.6, -0.3, 0, 0.3, 0.6].map((k) => `<path d="M${k * w} 0 l${w * 0.16} ${-h * 0.55} M${k * w} 0 l${w * 0.16} ${h * 0.55}" stroke="#4E8E3E" stroke-width="1.5"/>`).join('')}</g>`;

let seed = 11;
const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);

// Palkova: soft, crumbly pieces of milk fudge, shaped by hand
function kova(x, y, s) {
  const pts = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2, r = s * (0.85 + rnd() * 0.3); return [x + Math.cos(a) * r * 1.15, y + Math.sin(a) * r * 0.8]; });
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; d += ` Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${((p[0] + q[0]) / 2).toFixed(1)} ${((p[1] + q[1]) / 2).toFixed(1)}`; }
  let crumbs = '';
  for (let k = 0; k < 7; k++) crumbs += `<circle cx="${(x + (rnd() - 0.5) * s * 1.6).toFixed(1)}" cy="${(y + (rnd() - 0.5) * s * 1).toFixed(1)}" r="${(1 + rnd() * 1.6).toFixed(1)}" fill="${rnd() > 0.5 ? '#A8723A' : '#FFF1D6'}" opacity=".7"/>`;
  return `<path d="${d} Z" fill="url(#kova)" stroke="#9E6B34" stroke-width="1.6"/>${crumbs}<ellipse cx="${x - s * 0.35}" cy="${y - s * 0.35}" rx="${s * 0.35}" ry="${s * 0.16}" fill="#FFF6E2" opacity=".55"/>`;
}
function palkova() {
  seed = 11;
  const pieces = [[150, 168, 30], [205, 160, 32], [258, 170, 29], [178, 196, 31], [234, 198, 30], [205, 140, 26]];
  return plate(200, 200, 168, 56) + leaf(200, 188, 140, 40) + pieces.map(([x, y, s]) => kova(x, y, s)).join('') +
    `<circle cx="196" cy="128" r="3" fill="#7FA83E"/><circle cx="214" cy="134" r="2.4" fill="#7FA83E"/><circle cx="168" cy="160" r="2.4" fill="#7FA83E"/>`;
}

// Badusha: flaky fried rounds with a dimple in the middle, glazed in syrup
function badushaPiece(x, y, r) {
  let layers = '';
  for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2; layers += `<path d="M${(x + Math.cos(a) * r * 0.55).toFixed(1)} ${(y + Math.sin(a) * r * 0.32).toFixed(1)} Q${(x + Math.cos(a + 0.2) * r * 0.85).toFixed(1)} ${(y + Math.sin(a + 0.2) * r * 0.5).toFixed(1)} ${(x + Math.cos(a + 0.3) * r * 0.98).toFixed(1)} ${(y + Math.sin(a + 0.3) * r * 0.58).toFixed(1)}" fill="none" stroke="#9A5414" stroke-width="1.6" opacity=".55"/>`; }
  return `<ellipse cx="${x}" cy="${y + r * 0.22}" rx="${r}" ry="${r * 0.48}" fill="#8E4C12"/>
<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.6}" fill="url(#badu)" stroke="#8E4C12" stroke-width="1.8"/>${layers}
<ellipse cx="${x}" cy="${y + 1}" rx="${r * 0.3}" ry="${r * 0.17}" fill="#A85E18"/><ellipse cx="${x}" cy="${y + 2}" rx="${r * 0.18}" ry="${r * 0.09}" fill="#6E3A0C" opacity=".7"/>
<path d="M${x - r * 0.62} ${y - r * 0.22} Q${x - r * 0.2} ${y - r * 0.55} ${x + r * 0.3} ${y - r * 0.48}" fill="none" stroke="#FFE6A6" stroke-width="3" stroke-linecap="round" opacity=".8"/>
<circle cx="${x + r * 0.4}" cy="${y - r * 0.1}" r="2" fill="#FFF3C8" opacity=".9"/>`;
}
function badusha() {
  return plate(200, 204, 168, 56) + [[140, 178, 44], [260, 178, 44], [200, 200, 48], [200, 150, 42]].map(([x, y, r]) => badushaPiece(x, y, r)).join('');
}

// Gulab Jamun: soft dark rounds in warm syrup, in a brass bowl on the plate
function jamun(x, y, r) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#jamun)"/><ellipse cx="${x - r * 0.35}" cy="${y - r * 0.4}" rx="${r * 0.32}" ry="${r * 0.2}" fill="#F0A070" opacity=".55"/><circle cx="${x - r * 0.42}" cy="${y - r * 0.46}" r="${r * 0.1}" fill="#FFF2DC"/>`;
}
function gulabJamun() {
  const cx = 200, cy = 176;
  return plate(200, 214, 168, 50) +
    `<ellipse cx="${cx}" cy="${cy + 44}" rx="120" ry="20" fill="url(#shad)"/>
<path d="M${cx - 116} ${cy} C${cx - 108} ${cy + 64} ${cx + 108} ${cy + 64} ${cx + 116} ${cy} Z" fill="url(#brass)"/>
<ellipse cx="${cx}" cy="${cy}" rx="116" ry="30" fill="#8A5E14"/>
<ellipse cx="${cx}" cy="${cy + 2}" rx="108" ry="25" fill="url(#syrup)"/><path d="M${cx - 104} ${cy + 6} Q${cx} ${cy + 26} ${cx + 104} ${cy + 6}" fill="none" stroke="#F2B455" stroke-width="2" opacity=".6"/>` +
    [[148, 176, 26], [200, 182, 28], [252, 176, 26], [174, 160, 24], [228, 160, 24]].map(([x, y, r]) => jamun(x, y, r)).join('') +
    `<path d="M${cx - 116} ${cy} A116 30 0 0 0 ${cx + 116} ${cy}" fill="none" stroke="#FFF0B8" stroke-width="2.5" opacity=".7"/>
<path d="M${cx - 96} ${cy + 18} Q${cx - 80} ${cy + 46} ${cx - 40} ${cy + 52}" fill="none" stroke="#FFF6D0" stroke-width="3" stroke-linecap="round" opacity=".6"/>`;
}

const svg = (inner, label) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 96 400 200" role="img" aria-label="${label}">${defs}${inner}</svg>`;
const SWEETS = {
  palkova: svg(palkova(), 'Palkova pieces on a banana leaf on a brass plate'),
  badusha: svg(badusha(), 'Four glazed Badusha on a brass plate'),
  jamun: svg(gulabJamun(), 'Gulab Jamun in syrup in a brass bowl'),
};
for (const [k, s] of Object.entries(SWEETS)) {
  fs.writeFileSync(path.join(OUT, `sweet-${k}.svg`), s);
  fs.writeFileSync(path.join(PUB, `sweet-${k}.svg`), s);
}

if (process.argv[2]) {
  const u = (s) => `data:image/svg+xml;base64,${Buffer.from(s).toString('base64')}`;
  const html = `<body style="margin:0;background:#F3E8CF;display:flex;gap:20px;padding:20px">${Object.values(SWEETS).map((s) => `<img src="${u(s)}" style="width:420px">`).join('')}</body>`;
  const { chromium } = require('playwright');
  (async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1340, height: 330 } });
    await p.setContent(html); await p.waitForTimeout(300); await p.screenshot({ path: process.argv[2] }); await b.close(); })();
}

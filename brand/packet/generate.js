// Packet generator: Malabar Hot Chips pillow pouch, front + back + flavour range.
// node brand/packet/generate.js <board.png>
const fs = require('fs');
const path = require('path');
const B = path.join(__dirname, '..');
const OUT = __dirname;
const C = { ink: '#2A241C', gold: '#C9972B', yellow: '#F2C14E', green: '#1F4D3A', maroon: '#7A1F2B', cream: '#FBF7EC', line: '#A8761A' };

// Embed an SVG file with its ids prefixed, so several can share one document.
let n = 0;
function embed(file, x, y, w, h, extra = '') {
  const p = `e${n++}_`;
  let s = fs.readFileSync(path.join(B, file), 'utf8');
  s = s.replace(/id="([^"]+)"/g, `id="${p}$1"`).replace(/url\(#([^)]+)\)/g, `url(#${p}$1)`).replace(/href="#([^"]+)"/g, `href="#${p}$1"`);
  return s.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" ${extra} `);
}

const FLAVOURS = {
  classic: { name: 'Classic Salted', field: C.green, fieldDark: '#163A2C', speck: null, note: 'Kerala-style, just salt' },
  pepper: { name: 'Kerala Pepper', field: '#2A241C', fieldDark: '#17130E', speck: '#2A241C', note: 'Cracked black pepper' },
  chilli: { name: 'Chilli Masala', field: '#A3301F', fieldDark: '#7E2216', speck: '#B8321F', note: 'Kashmiri chilli, curry leaf' },
  jaggery: { name: 'Sharkara Varatti', field: '#6B3F1A', fieldDark: '#4E2C10', speck: null, glaze: true, note: 'Jaggery-coated, ginger' },
  // more than banana: each names its own product and Tamil name, and draws its own chips in the window
  potato: { name: 'Potato', title: 'Potato Chips', tamil: 'உருளைக்கிழங்கு சிப்ஸ்', field: '#B8651B', fieldDark: '#8A4A12', speck: null, ridges: true, note: 'Thin-sliced, extra crisp', note2: '',
    tones: ['#F8E08C', '#F3D372', '#EBC257'], winBg: '#E9C764' },
  onion: { name: 'Onion', title: 'Onion Chips', tamil: 'வெங்காய சிப்ஸ்', field: '#6E2A57', fieldDark: '#4E1C3D', speck: ['#7A2F63', '#4F8A2E'], note: 'Savoury onion seasoning', note2: '',
    tones: ['#F4D46E', '#EEC458', '#E3AE3E'], winBg: '#D9A23A' },
  bittergourd: { name: 'Bitter Gourd', title: 'Bitter Gourd Chips', tamil: 'பாகற்காய் சிப்ஸ்', field: '#4E7A1F', fieldDark: '#35561A', speck: null, rings: true, note: 'Crisp pavakka rings', note2: '',
    tones: ['#E6C266', '#D8B055', '#C99E44'], winBg: '#B89A48' },
};

const zigTop = () => { let d = ''; for (let x = 36; x < 364; x += 12) d += ` L${x + 6} 19 L${x + 12} 26`; return d; };
const zigBot = () => { let d = ''; for (let x = 364; x > 36; x -= 12) d += ` L${x - 6} 543 L${x - 12} 536`; return d; };
const bagPath = `M36 26${zigTop()} L364 62 C378 190 378 380 364 500 L364 536${zigBot()} L36 500 C22 380 22 190 36 62 Z`;

function chip(x, y, r, rot, f, k) {
  const fill = f.glaze ? 'url(#pchipG)' : 'url(#pchip)';
  let specks = '';
  if (f.speck) for (let i = 0; i < 5; i++) { const a = (k * 7 + i * 2.1) % 6.28, d = r * (0.25 + ((k + i) % 3) * 0.2); specks += `<circle cx="${(Math.cos(a) * d).toFixed(1)}" cy="${(Math.sin(a) * d * 0.8).toFixed(1)}" r="${(1.2 + (i % 2)).toFixed(1)}" fill="${f.speck}" opacity=".8"/>`; }
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><ellipse rx="${r}" ry="${r * 0.86}" fill="${fill}" stroke="${C.line}" stroke-width="2"/><ellipse rx="${r * 0.56}" ry="${r * 0.47}" fill="none" stroke="${C.line}" stroke-opacity=".35" stroke-width="1.6"/>${specks}</g>`;
}
function pile(f) {
  const pts = [[110, 392, 30, -15], [160, 378, 32, 20], [212, 392, 30, 5], [84, 420, 28, 30], [136, 418, 31, -25], [188, 424, 30, 10], [238, 418, 27, -5], [112, 446, 26, 0], [166, 452, 28, 35], [218, 452, 26, -20]];
  return pts.map(([x, y, r, rot], i) => chip(x, y, r, rot, f, i)).join('');
}
const leaf = `<g transform="translate(140 424) rotate(-8) scale(.86)"><path d="M-130 0 C-80 -60 80 -60 140 0 C80 52 -80 52 -130 0 Z" fill="#3E7A3A"/><path d="M-130 0 C-80 -60 80 -60 140 0 C80 52 -80 52 -130 0 Z" fill="none" stroke="#2D5E2B" stroke-width="3"/><path d="M-128 0 H138" stroke="#9CC46E" stroke-width="3"/>${[-90, -50, -10, 30, 70, 110].map((x) => `<path d="M${x} 0 l26 -30 M${x} 0 l26 28" stroke="#5E9A4E" stroke-width="2"/>`).join('')}</g>`;

function shading(id) {
  return `<rect x="0" y="0" width="400" height="560" fill="url(#shadeX)" clip-path="url(#${id})"/>
  <path d="M70 70 C64 200 64 380 70 496" stroke="#fff" stroke-width="16" opacity=".16" fill="none" clip-path="url(#${id})"/>
  <path d="M300 70 C306 200 306 380 300 496" stroke="#fff" stroke-width="8" opacity=".12" fill="none" clip-path="url(#${id})"/>
  <path d="M36 62 C120 70 280 70 364 62 M36 500 C120 492 280 492 364 500" stroke="#000" stroke-width="3" opacity=".12" fill="none"/>
  <path d="${bagPath}" fill="none" stroke="#00000033" stroke-width="2"/>`;
}

const defs = (f) => `<defs>
<linearGradient id="pchip" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FBE08A"/><stop offset="1" stop-color="#E9B23A"/></linearGradient>
<linearGradient id="pchipG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#C98A3C"/><stop offset="1" stop-color="#7E4A1C"/></linearGradient>
<linearGradient id="shadeX" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".12" stop-color="#000" stop-opacity="0"/><stop offset=".85" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
<linearGradient id="crimp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D9AA45"/><stop offset="1" stop-color="#B7862A"/></linearGradient>
<clipPath id="bag"><path d="${bagPath}"/></clipPath>
</defs>`;

const crimpBand = (y0, y1) => `<rect x="20" y="${y0}" width="360" height="${y1 - y0}" fill="url(#crimp)" clip-path="url(#bag)"/>` +
  Array.from({ length: 27 }, (_, i) => `<path d="M${44 + i * 12} ${y0 + 4} V${y1 - 4}" stroke="#8E6618" stroke-width="1.2" opacity=".45" clip-path="url(#bag)"/>`).join('');

// see-through window cut in the shape of a banana leaf, packed with chips
const WIN = 'M38 392 C88 316 232 308 302 376 C244 452 104 468 38 392 Z';
function windowChips(f) {
  let seed = 7; const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const chips = [];
  for (let i = 0; i < 70; i++) chips.push([40 + rnd() * 262, 306 + rnd() * 164, 15 + rnd() * 10, rnd() * 180, 0.5 + rnd() * 0.5, rnd()]);
  chips.sort((p, q) => p[1] - q[1]);
  return chips.map(([x, y, r, rot, sq, tone], i) => {
    const T = f.tones || ['#F4D46E', '#EEC458', '#E3AE3E'];
    const fill = f.glaze ? (tone > .5 ? '#9A5E26' : '#B87634') : (tone > .66 ? T[0] : tone > .33 ? T[1] : T[2]);
    let specks = '';
    const sp = [].concat(f.speck || []);
    if (sp.length) for (let k = 0; k < 4; k++) specks += `<circle cx="${((k - 1.5) * r * 0.32).toFixed(1)}" cy="${(((k * 37 + i) % 7) - 3) * r * 0.08}" r="1.4" fill="${sp[(k + i) % sp.length]}" opacity=".85"/>`;
    if (f.ridges) for (let k = -2; k <= 2; k++) specks += `<path d="M${(k * r * 0.3 - r * 0.15).toFixed(1)} ${(-r * 0.75).toFixed(1)} q${(r * 0.15).toFixed(1)} ${(r * 0.75).toFixed(1)} 0 ${(r * 1.5).toFixed(1)}" fill="none" stroke="#C99A3A" stroke-opacity=".55" stroke-width="1.2"/>`;
    if (f.rings) {
      const bumps = 14; let d = '';
      for (let k = 0; k <= bumps; k++) { const a = (k / bumps) * Math.PI * 2, rr = r * (k % 2 ? 0.9 : 1); d += `${k ? 'L' : 'M'}${(Math.cos(a) * rr).toFixed(1)} ${(Math.sin(a) * rr).toFixed(1)} `; }
      return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(0)}) scale(1 ${sq.toFixed(2)})"><path d="${d}Z" fill="${fill}" stroke="#5E6A1C" stroke-width="2.2" stroke-linejoin="round"/><circle r="${(r * 0.72).toFixed(1)}" fill="none" stroke="#6E7E26" stroke-opacity=".55" stroke-width="2"/><ellipse rx="${(r * 0.34).toFixed(1)}" ry="${(r * 0.3).toFixed(1)}" fill="#5A4416" opacity=".75"/><circle cx="${(r * 0.12).toFixed(1)}" cy="${(-r * 0.05).toFixed(1)}" r="${(r * 0.1).toFixed(1)}" fill="#E8D08A" opacity=".8"/><path d="M${(-r * 0.6).toFixed(1)} ${(-r * 0.4).toFixed(1)} q${(r * 0.35).toFixed(1)} ${(-r * 0.3).toFixed(1)} ${(r * 0.8).toFixed(1)} -0" stroke="#fff" stroke-opacity=".3" stroke-width="2" fill="none"/></g>`;
    }
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(0)}) scale(1 ${sq.toFixed(2)})"><ellipse rx="${r.toFixed(1)}" ry="${(r * 0.9).toFixed(1)}" fill="${fill}" stroke="${f.glaze ? '#5E3512' : '#B07E22'}" stroke-width="1.6"/><ellipse rx="${(r * 0.55).toFixed(1)}" ry="${(r * 0.48).toFixed(1)}" fill="none" stroke="#9A6A16" stroke-opacity=".3" stroke-width="1.3"/><path d="M${(-r * 0.6).toFixed(1)} ${(-r * 0.35).toFixed(1)} q${(r * 0.4).toFixed(1)} ${(-r * 0.3).toFixed(1)} ${(r * 0.9).toFixed(1)} 0" stroke="#fff" stroke-opacity=".35" stroke-width="2" fill="none"/>${specks}</g>`;
  }).join('');
}

function front(key) {
  const f = FLAVOURS[key];
  const wave = 'M0 242 C90 220 150 262 210 244 C270 226 330 256 400 236';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 560" role="img" aria-label="Malabar Hot Chips ${f.title || `${f.name} banana chips`} packet, front">${defs(f)}
<defs><clipPath id="win"><path d="${WIN}"/></clipPath>
<radialGradient id="winShade" cx="50%" cy="45%" r="60%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></radialGradient>
<linearGradient id="glare" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
<g clip-path="url(#bag)">
  <rect width="400" height="560" fill="${C.cream}"/>
  <path d="M0 0 H400 V236 C330 256 270 226 210 244 C150 262 90 220 0 242 Z" fill="${f.field}"/>
  <path d="M0 0 H400 V90 C300 110 100 70 0 96 Z" fill="${f.fieldDark}" opacity=".5"/>
  <path d="${wave}" fill="none" stroke="${C.gold}" stroke-width="5"/>
  <path d="${wave}" transform="translate(0 10)" fill="none" stroke="${C.gold}" stroke-width="1.5" opacity=".8"/>
  <path d="M0 76 H400" stroke="${C.gold}" stroke-width="2" opacity=".7"/>
</g>
${embed('logos/kasavu-seal/primary.svg', 158, 70, 84, 84)}
<text x="200" y="196" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-weight="700" font-size="50" fill="${C.cream}">Malabar</text>
<text x="203" y="222" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="800" font-size="17" letter-spacing="10" fill="${C.yellow}">HOT CHIPS</text>
<text x="44" y="284" font-family="Georgia, serif" font-weight="700" font-size="${(f.title || 'Banana Chips').length > 13 ? 23 : 27}" fill="${f.field}">${f.title || 'Banana Chips'}</text>
<text x="45" y="304" font-size="12.5" fill="${C.maroon}"><tspan font-family="'Noto Serif Tamil', serif" font-weight="700" font-size="${f.tamil && f.tamil.length > 16 ? 11.5 : 13}">${f.tamil || 'நேந்திரம் சிப்ஸ்'}</tspan></text>
<rect x="250" y="266" width="126" height="28" rx="14" fill="${f.field}"/><text x="313" y="285" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="800" font-size="12.5" fill="${C.cream}">${f.name}</text>
<text x="313" y="309" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="10.5" fill="${C.ink}" opacity=".8">${f.note}</text>
${f.note2 === '' ? '' : `<text x="313" y="323" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="10.5" fill="${C.ink}" opacity=".8">fried in coconut oil</text>`}
<g clip-path="url(#win)"><rect x="30" y="300" width="280" height="176" fill="${f.glaze ? '#6B3F1A' : f.winBg || '#D9A23A'}"/>${windowChips(f)}<rect x="30" y="300" width="280" height="176" fill="url(#winShade)"/>
  <path d="M60 330 L150 316 L96 470 L40 470 Z" fill="url(#glare)" opacity=".7"/><path d="M168 314 L190 312 L130 470 L118 470 Z" fill="#fff" opacity=".18"/></g>
<path d="${WIN}" fill="none" stroke="${C.cream}" stroke-width="7"/><path d="${WIN}" fill="none" stroke="${C.gold}" stroke-width="2.5"/>
<path d="M44 392 C120 386 220 380 296 378" fill="none" stroke="${C.gold}" stroke-width="1.5" stroke-dasharray="3 5" opacity=".9"/>
${embed('mascot/pose-wave.svg', 270, 336, 120, 168)}
<g clip-path="url(#bag)"><path d="M0 470 H400 V500 H0 Z" fill="${C.cream}"/><path d="M0 470 H400 V486 H0 Z" fill="${C.gold}"/><path d="M0 491 H400" stroke="${C.maroon}" stroke-width="2.5"/></g>
<circle cx="62" cy="448" r="27" fill="${C.cream}" stroke="${C.gold}" stroke-width="3"/><text x="62" y="444" text-anchor="middle" font-family="system-ui" font-size="7.5" font-weight="700" letter-spacing="1" fill="${C.ink}">NET WT</text><text x="62" y="460" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="16" fill="${C.ink}">250 g</text>
<text x="200" y="483" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="800" font-size="9.5" letter-spacing="2.6" fill="${C.ink}">FRESHLY MADE IN PALLAVARAM</text>
${crimpBand(14, 62)}${crimpBand(500, 548)}
${shading('bag')}
</svg>`;
}

function icon(kind, x, y) {
  const g = (s) => `<g transform="translate(${x} ${y})"><circle r="24" fill="${C.cream}" stroke="${C.gold}" stroke-width="2.5"/>${s}</g>`;
  if (kind === 'slice') return g(`<path d="M-12 8 L10 -14 L14 -10 L-8 12 Z" fill="#9aa3a8"/><rect x="-16" y="6" width="10" height="5" rx="2" transform="rotate(-45 -11 8)" fill="#5B3A12"/><ellipse cx="8" cy="10" rx="6" ry="5" fill="${C.yellow}" stroke="${C.line}" stroke-width="1.5"/>`);
  if (kind === 'fry') return g(`<path d="M-16 -2 H16 C16 10 8 14 0 14 C-8 14 -16 10 -16 -2 Z" fill="${C.ink}"/><path d="M16 0 H24" stroke="${C.ink}" stroke-width="3"/><path d="M-8 -6 q3 -6 0 -10 M0 -6 q3 -6 0 -10 M8 -6 q3 -6 0 -10" stroke="${C.gold}" stroke-width="2" fill="none"/>`);
  if (kind === 'salt') return g(`<rect x="-8" y="-12" width="16" height="22" rx="4" fill="${C.cream}" stroke="${C.ink}" stroke-width="2"/><rect x="-8" y="-14" width="16" height="6" rx="2" fill="${C.ink}"/><circle cx="-10" cy="14" r="1.5" fill="${C.ink}"/><circle cx="12" cy="12" r="1.5" fill="${C.ink}"/>`);
  return g(`<path d="M-11 -12 H11 L13 14 H-13 Z" fill="${C.green}"/><path d="M-11 -12 l4 -4 l4 4 l4 -4 l4 4 l4 -4 l2 4" fill="none" stroke="${C.gold}" stroke-width="2"/><circle cy="2" r="4" fill="${C.yellow}"/>`);
}

function back(key) {
  const f = FLAVOURS[key];
  const T = (x, y, s, w = 400, extra = '') => `<text x="${x}" y="${y}" ${extra.includes('font-family') ? '' : 'font-family="system-ui, sans-serif"'} font-size="${s}" fill="${C.ink}" ${extra}>`;
  const ph = (txt) => `<tspan fill="${C.maroon}" font-weight="700">${txt}</tspan>`;
  const steps = [['slice', 'Sliced thin'], ['fry', 'Coconut oil'], ['salt', 'Salted hot'], ['pack', 'Packed fresh']];
  const nut = ['Energy (kcal)', 'Protein (g)', 'Carbohydrate (g)', 'Total fat (g)', 'Sodium (mg)'];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 560" role="img" aria-label="Malabar Hot Chips ${f.name} packet, back">${defs(f)}
<g clip-path="url(#bag)">
  <rect width="400" height="560" fill="${C.cream}"/>
  <path d="M0 0 H400 V128 C330 142 270 120 210 134 C150 148 90 122 0 136 Z" fill="${f.field}"/>
  <path d="M0 134 C90 120 150 146 210 132 C270 118 330 140 400 126" fill="none" stroke="${C.gold}" stroke-width="4"/>
  <path d="M0 470 H400 V486 H0 Z" fill="${C.gold}"/><path d="M0 491 H400" stroke="${C.maroon}" stroke-width="2.5"/>
</g>
${embed('logos/kasavu-seal/mark.svg', 52, 70, 52, 52)}
<text x="114" y="92" font-family="Georgia, serif" font-weight="700" font-size="22" fill="${C.cream}">Malabar Hot Chips</text>
<text x="114" y="108" font-family="system-ui" font-weight="700" font-size="10" letter-spacing="2.4" fill="${C.yellow}">${f.name.toUpperCase()} BANANA CHIPS</text>
<text x="114" y="123" font-size="10.5" fill="${C.cream}" opacity=".9"><tspan font-family="'Noto Serif Tamil', serif">நேந்திரம் சிப்ஸ்</tspan></text>
${T(52, 162, 11.5, 0, 'font-family="Georgia, serif" font-style="italic"')}Thin-sliced Nendran bananas, fried in coconut oil</text>
${T(52, 178, 11.5, 0, 'font-family="Georgia, serif" font-style="italic"')}and made in small batches in Pallavaram.</text>
${steps.map(([k, l], i) => icon(k, 76 + i * 70, 214) + `<text x="${76 + i * 70}" y="254" text-anchor="middle" font-family="system-ui" font-weight="700" font-size="9.5" fill="${C.ink}">${l}</text>`).join('')}
<rect x="52" y="272" width="170" height="134" rx="8" fill="#fff" stroke="${C.ink}" stroke-width="1.5"/>
${T(62, 290, 10.5, 0, 'font-weight="800"')}Nutrition · per 100 g</text>
${nut.map((r, i) => `<path d="M60 ${298 + i * 20} H214" stroke="${C.ink}" stroke-opacity=".25"/>${T(62, 312 + i * 20, 9.5)}${r}</text><text x="212" y="${312 + i * 20}" text-anchor="end" font-family="system-ui" font-size="9.5" font-weight="700" fill="${C.maroon}">[ — ]</text>`).join('')}
${T(234, 290, 10.5, 0, 'font-weight="800"')}Ingredients</text>
${T(234, 305, 9.5)}${ph('[confirm]')} Raw Nendran</text>${T(234, 318, 9.5)}banana, coconut oil, salt.</text>
${T(234, 340, 10.5, 0, 'font-weight="800"')}Store</text>${T(234, 355, 9.5)}Cool, dry place. Seal after</text>${T(234, 368, 9.5)}opening. Best eaten fresh.</text>
${T(234, 390, 9.5, 0, 'font-weight="800"')}MRP ₹125.00</text>${T(234, 402, 8.5)}incl. of all taxes · 250 g</text>
${T(52, 428, 9)}FSSAI Lic. No. ${ph('[ add licence no. ]')}</text>
${T(52, 442, 9)}Packed on / Best before: ${ph('[ printed on crimp ]')}</text>
${T(52, 456, 9)}Made by Malabar Hot Chips · ${ph('[ full address ]')}</text>
<g transform="translate(266 412)"><rect width="88" height="50" fill="#fff"/>${Array.from({ length: 30 }, (_, i) => `<rect x="${5 + i * 2.6}" y="5" width="${i % 3 === 0 ? 1.8 : 1}" height="32" fill="${C.ink}"/>`).join('')}<text x="44" y="46" text-anchor="middle" font-family="system-ui" font-size="7" fill="${C.maroon}" font-weight="700">BARCODE PLACEHOLDER</text></g>
${embed('mascot/pose-cup-crunch.svg', 314, 142, 64, 90)}
${crimpBand(14, 62)}${crimpBand(500, 548)}
${shading('bag')}
</svg>`;
}

for (const k of Object.keys(FLAVOURS)) fs.writeFileSync(path.join(OUT, `front-${k}.svg`), front(k));
fs.writeFileSync(path.join(OUT, 'back-classic.svg'), back('classic'));

// board
if (process.argv[2]) {
  const u = (f) => `data:image/svg+xml;base64,${Buffer.from(fs.readFileSync(path.join(OUT, f))).toString('base64')}`;
  const card = (body) => `<div style="background:#fff;border-radius:18px;padding:18px 22px;box-shadow:0 6px 20px #0001">${body}</div>`;
  const lab = (t) => `<div style="font:700 13px system-ui;letter-spacing:.18em;color:${C.maroon};margin:6px 0 12px">${t}</div>`;
  const html = `<html><body style="margin:0;background:#EFE7D6;color:${C.ink};font-family:Georgia,serif"><div style="padding:34px 44px">
<div style="font:700 13px system-ui;letter-spacing:.2em;color:${C.maroon}">MALABAR HOT CHIPS · PACKET</div>
<div style="font-size:34px;font-weight:700;margin-top:6px">The pillow pouch, 250 g</div>
<div style="display:grid;grid-template-columns:1fr 1fr 0.8fr;gap:22px;margin-top:18px">
${card(lab('FRONT · CLASSIC SALTED') + `<img src="${u('front-classic.svg')}" style="width:100%;filter:drop-shadow(0 18px 18px #0003)">`)}
${card(lab('BACK') + `<img src="${u('back-classic.svg')}" style="width:100%;filter:drop-shadow(0 18px 18px #0003)">`)}
${card(lab('WHAT CHANGED') + `<div style="font:14.5px/1.6 system-ui">
<p><b>Brand name, big:</b> "Malabar" in large cream serif with HOT CHIPS spaced in gold under it. The seal sits above as the stamp of quality.</p>
<p><b>Tamil name:</b> நேந்திரம் சிப்ஸ் (Nendran chips) under "Banana Chips", on the front and the back.</p>
<p><b>Clear window</b> cut in the shape of a banana leaf, with a gold edge and the leaf's midrib, so the real chips are the hero.</p>
<p style="color:${C.maroon}"><b>Back placeholders</b> (nutrition, FSSAI, address, barcode, ingredients) still need your real details before printing.</p></div>`)}
</div>
<div style="margin-top:22px">${card(lab('FLAVOUR RANGE · SUGGESTED, FOR "PICK YOUR CRUNCH"') + `<div style="display:flex;justify-content:space-around;align-items:end">
${Object.keys(FLAVOURS).map((k) => `<div style="text-align:center;width:13.5%"><img src="${u(`front-${k}.svg`)}" style="width:100%;filter:drop-shadow(0 14px 14px #0003)"><div style="font:700 15px system-ui;margin-top:8px">${FLAVOURS[k].title || FLAVOURS[k].name}</div></div>`).join('')}
</div>`)}</div></div></body></html>`;
  const { chromium } = require('playwright');
  (async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: +(process.argv[3] || 2) });
    await p.setContent(html); await p.waitForTimeout(500); await p.screenshot({ path: process.argv[2], fullPage: true }); await b.close(); })();
}

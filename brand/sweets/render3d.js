// Renders the 3D sweets in brand/sweets/scene.html to public/story/sweet-<name>.webp (1200×600, transparent).
// Needs three.js, which is not a project dependency: npm i --no-save three@0.170.0  (or set THREE_DIR).
// node brand/sweets/render3d.js
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const HERE = __dirname;
const PUB = path.join(HERE, '..', '..', 'public', 'story');
const THREE_DIR = process.env.THREE_DIR || path.dirname(path.dirname(require.resolve('three')));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript' };

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 600 } });
  p.on('pageerror', (e) => console.error('page error:', e.message));
  await p.route('http://sweets.local/**', (route) => {
    const u = new URL(route.request().url());
    const file = u.pathname.startsWith('/three/') ? path.join(THREE_DIR, u.pathname.slice(7)) : path.join(HERE, u.pathname);
    route.fulfill({ body: fs.readFileSync(file), contentType: TYPES[path.extname(file)] || 'application/octet-stream' });
  });
  for (const s of ['palkova', 'badusha', 'jamun']) {
    await p.goto(`http://sweets.local/scene.html?sweet=${s}`);
    await p.waitForFunction(() => window.done, null, { timeout: 120000 });
    const png = path.join(HERE, `sweet-${s}.png`);
    await p.locator('canvas').screenshot({ path: png, omitBackground: true });
    execFileSync('python3', ['-c', `from PIL import Image; Image.open('${png}').save('${path.join(PUB, `sweet-${s}.webp`)}', 'WEBP', quality=88, method=6)`]);
    console.log('rendered', s);
  }
  await b.close();
})();

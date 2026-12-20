// Sprawdza strony River Fly Shop w Chromium (Playwright) na 1366 px i 390 px: status, błędy 4xx/5xx zasobów, poziome przewijanie, zrzuty PNG w bieżącym katalogu.
// Użycie (w katalogu repo działa python3 -m http.server 8000): NODE_PATH=$(npm root -g) node _instrukcje/sprawdz_strone.cjs [http://localhost:8000]
(async () => {
const { chromium } = require('playwright');
const baza = process.argv[2] || 'http://localhost:8000';
const strony = ['/gry/river-fly-shop/', '/en/games/river-fly-shop/', '/gry/river-fly-shop/testy/',
  '/en/games/river-fly-shop/playtest/', '/gry/river-fly-shop/prywatnosc/', '/en/games/river-fly-shop/privacy/', '/gry/'];
const b = await chromium.launch();
let bledy = 0;
for (const w of [1366, 390]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 } });
  const zle = [];
  p.on('response', r => { if (r.status() >= 400) zle.push(`${r.status()} ${r.url()}`); });
  for (const s of strony) {
    zle.length = 0;
    const odp = await p.goto(baza + s, { waitUntil: 'networkidle' });
    const szer = await p.evaluate(() => document.documentElement.scrollWidth);
    const nazwa = s.replace(/\//g, '_') + w + '.png';
    await p.screenshot({ path: nazwa, fullPage: true });
    const ok = odp.status() < 400 && szer <= w && zle.length === 0;
    if (!ok) bledy++;
    console.log(`${ok ? 'OK ' : 'BŁĄD'} ${w}px ${s} status=${odp.status()} szerokość=${szer} ${zle.join(', ')}`);
  }
  await p.close();
}
await b.close();
process.exit(bledy ? 1 : 0);
})();

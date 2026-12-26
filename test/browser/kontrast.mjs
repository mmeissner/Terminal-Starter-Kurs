// Prüft Farbkontraste (WCAG AA), Beschriftungen und Größe der Tippflächen: node test/browser/kontrast.mjs
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
const url = 'file://' + new URL('../../docs/index.html', import.meta.url).pathname; const b = await chromium.launch(); let n = 0;
const pruefe = () => {
  const zahl = (c) => { const m = c.match(/[\d.]+/g).map(Number); return c.startsWith('color(') ? [m[0] * 255, m[1] * 255, m[2] * 255, m[3] ?? 1] : [m[0], m[1], m[2], m[3] ?? 1]; };
  const hell = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  const aus = new Set();
  for (const e of document.querySelectorAll('body *')) {
    if (!e.checkVisibility() || e.closest('[inert],[aria-hidden=true],.nur-vorlesen,script,style')) continue;
    if (e.matches('button,a,input') && !(e.textContent.trim() || e.getAttribute('aria-label') || e.labels?.length)) aus.add('ohne Namen: ' + e.outerHTML.slice(0, 80));
    if (e.matches('button') && innerWidth < 600 && e.getBoundingClientRect().height < 24) aus.add('zu klein: ' + e.textContent + ' ' + e.getBoundingClientRect().height);
    if (![...e.childNodes].some((x) => x.nodeType === 3 && x.data.trim())) continue;
    const s = getComputedStyle(e), v = zahl(s.color); if (v[3] === 0) continue; let h = [255, 255, 255];
    for (let x = e; x; x = x.parentElement) { const c = zahl(getComputedStyle(x).backgroundColor); if (c[3] > 0.95) { h = c; break; } if (getComputedStyle(x).backgroundImage !== 'none') { h = zahl(getComputedStyle(document.documentElement).getPropertyValue('--streif').trim().replace(/^#(..)(..)(..)$/, (m, r, g, b2) => `rgb(${parseInt(r, 16)},${parseInt(g, 16)},${parseInt(b2, 16)})`)); break; } }
    const [a, c] = [hell(v), hell(h)].sort((p, q) => q - p), k = (a + 0.05) / (c + 0.05), gross = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && s.fontWeight >= 700);
    if (k < (gross ? 3 : 4.5)) aus.add(`${k.toFixed(2)} ${e.className || e.tagName}: ${e.textContent.trim().slice(0, 40)}`);
  }
  return [...aus];
};
await Promise.all(['light', 'dark'].flatMap((farbe) => [{ width: 1280, height: 800 }, { width: 390, height: 760 }].map(async (viewport) => {
  const p = await (await b.newContext({ viewport, colorScheme: farbe })).newPage(); const alle = new Set(); const sammle = async (wo) => (await p.evaluate(pruefe)).forEach((x) => alle.add(wo + ': ' + x));
  await p.goto(url); await sammle('Start');
  for (const id of ['ort', 'rechte', 'gatekeeper', 'claude-rechte']) {
    await p.evaluate((i) => { location.hash = '#lektion/' + i; }, id); await p.waitForTimeout(150);
    for (const x of await p.locator('.wahl button').all()) { await x.click(); await sammle(id); }
    if (id !== 'gatekeeper') { if (viewport.width < 600) await p.locator('.zum-terminal').click(); for (const z of id === 'claude-rechte' ? ['claude', '/model', '', 'Schreib eine Einkaufsliste', '/mist'] : ['ls', 'grep', 'gibtsnicht', 'sudo ls']) { await p.evaluate((q) => { const t = Kurs.jetzt.term; t.k.setze(q); t.k.absenden(); }, z); await sammle(id + ' Terminal'); } if (viewport.width < 600) await p.locator('.pult-zu').click(); }
  }
  await p.locator('#b-spick').click(); await sammle('Spickzettel'); await p.keyboard.press('Escape'); await p.locator('#b-uebertragen').click(); await p.locator('summary').click(); await sammle('Übertragen');
  console.log(`${alle.size ? 'FEHLER' : 'ok'}  ${farbe} ${viewport.width}`); alle.forEach((x) => console.log('   ' + x)); n += alle.size;
})));
await b.close(); process.exit(n ? 1 : 0);

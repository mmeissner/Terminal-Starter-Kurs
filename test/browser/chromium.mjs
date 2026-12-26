// Lokaler Durchgang mit Playwright: node test/browser/chromium.mjs [adresse] [bilderordner]
import { createRequire } from 'node:module'; import { mkdirSync } from 'node:fs'; import { gang } from './gang.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const url = process.argv[2] || 'file://' + new URL('../../docs/index.html', import.meta.url).pathname, bilder = process.argv[3];
const TASTE = { 'ctrl+c': 'Control+c', 'shift+tab': 'Shift+Tab', esc: 'Escape', down: 'ArrowDown', up: 'ArrowUp', enter: 'Enter', tab: 'Tab' };
const LEISTE = { 'ctrl+c': 'Control C', 'shift+tab': 'Umschalttaste und Tab', esc: 'Escape', down: 'Pfeil nach unten', up: 'Pfeil nach oben', tab: 'Tab' };
const b = await chromium.launch(); let schlecht = 0;
async function lauf(name, opt, handy) {
  const c = await b.newContext(opt), p = await c.newPage(), netz = [], fehler = [];
  p.on('request', (r) => { if (!r.url().startsWith(url.split('#')[0]) && !r.url().startsWith('data:')) netz.push(r.url()); });
  p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  if (bilder) mkdirSync(`${bilder}/${name}`, { recursive: true });
  const t = {
    handy, warte: (ms) => p.waitForTimeout(ms), js: (f, ...w) => p.evaluate(`(${f})(...${JSON.stringify(w)})`),
    oeffne: async (u) => { await p.goto('about:blank'); await p.goto(u); }, tippe: (s) => p.keyboard.type(s),
    taste: (k) => handy && LEISTE[k] ? p.locator(`.t-tasten button[aria-label^="${LEISTE[k]}"]`).click() : p.keyboard.press(TASTE[k]),
    klick: (css) => p.locator(css).click({ timeout: 5000 }), bild: (n) => bilder ? p.screenshot({ path: `${bilder}/${name}/${n}.png` }) : null,
  };
  let r; try { r = await gang(t, url); } catch (e) { r = ['Abbruch: ' + e.message.split('\n').slice(0, 3).join(' ')]; await t.bild('abbruch'); }
  r.push(...fehler.map((x) => 'Skriptfehler: ' + x), ...netz.map((x) => 'Anfrage ins Netz: ' + x));
  console.log(`${r.length ? 'FEHLER' : 'ok'}  ${name}`); r.forEach((x) => console.log('   ' + x)); schlecht += r.length; await c.close();
}
await Promise.all([
  lauf('schreibtisch', { viewport: { width: 1440, height: 900 } }, false),
  lauf('klein', { viewport: { width: 1024, height: 700 } }, false),
  lauf('handy', { viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true }, true),
  lauf('handy-klein', { viewport: { width: 360, height: 600 }, hasTouch: true, isMobile: true, colorScheme: 'dark' }, true),
]);
await b.close(); process.exit(schlecht ? 1 : 0);

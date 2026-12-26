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
/* Eingaben, wie sie Handy-Tastaturen und die Zwischenablage liefern */
async function eingaben() {
  const c = await b.newContext({ viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true }), p = await c.newPage(), r = [];
  const gleich = (ist, soll, was) => { if (ist !== soll) r.push(`${was}: ${JSON.stringify(ist)} statt ${JSON.stringify(soll)}`); };
  const ein = (art, t) => p.evaluate(([a, x]) => document.execCommand(a, false, x), [art, t]), zeile = () => p.evaluate(() => Kurs.jetzt.term.k.zeile), verlauf = () => p.evaluate(() => Kurs.jetzt.term.k.sh.verlauf.join('|'));
  await p.goto(url + '#lektion/dateien'); await p.locator('.zum-terminal').click();
  await ein('insertText', 'echo Hallo'); await p.evaluate(() => Kurs.jetzt.term.feld.setSelectionRange(4, 4)); await ein('insertLineBreak');
  gleich(await verlauf(), 'echo Hallo', 'Return mitten in der Zeile'); gleich(await zeile(), '', 'Zeile nach Return');
  await ein('insertText', 'echo eins\necho zwei\n'); gleich(await zeile(), 'echo eins\necho zwei', 'Eingesetztes wartet'); await p.keyboard.press('Enter');
  gleich(await p.evaluate(() => Kurs.jetzt.term.k.ausgabe.at(-1).text), 'eins\nzwei\n', 'Eingesetztes nach Return');
  await ein('insertText', 'echo „schön“ –l'); gleich(await zeile(), 'echo "schön" -l', 'typografische Zeichen'); await p.locator('.t-tasten button[aria-label="Schrägstrich"]').click(); gleich(await zeile(), 'echo "schön" -l/', 'Zusatztaste');
  await p.locator('.t-tasten button[aria-label^="Control C"]').click(); await ein('insertText', 'exit'); await p.keyboard.press('Enter'); await p.getByText('Neues Terminal öffnen').click();
  await ein('insertText', 'pwd'); await p.keyboard.press('Enter'); gleich(await p.evaluate(() => Kurs.jetzt.term.k.ausgabe.at(-1).text), '/Users/alex\n', 'nach exit neu gestartet');
  await p.goto('about:blank'); await p.goto(url + '#fortschritt=ABC%'); gleich(await p.locator('#d-uebertragen .antwort').textContent(), 'Der Link ist unvollständig. Kopiere ihn bitte noch einmal ganz.', 'beschädigter Link');
  await p.evaluate(() => { document.querySelectorAll('dialog[open]').forEach((d) => d.close()); location.hash = ''; }); await p.waitForTimeout(300); await p.click('#b-uebertragen'); await p.waitForTimeout(150);
  const auf = () => p.evaluate(() => document.getElementById('d-uebertragen').open), rand = await p.evaluate(() => { const r = document.getElementById('d-uebertragen').getBoundingClientRect(); return [r.left, r.top + r.height * 0.2]; });
  await p.touchscreen.tap(rand[0] + 8, rand[1]); await p.waitForTimeout(100); gleich(await auf(), true, 'Tippen auf den Rand im Fenster schließt es');
  await p.touchscreen.tap(rand[0] / 2, rand[1]); await p.waitForTimeout(100); gleich(await auf(), false, 'Tippen neben das Fenster schließt es nicht');
  gleich(await p.evaluate(() => [...document.querySelectorAll('button, .knopf')].filter((x) => getComputedStyle(x).userSelect !== 'none').length), 0, 'Knöpfe mit markierbarer Beschriftung (langer Druck am Handy)');
  console.log(`${r.length ? 'FEHLER' : 'ok'}  eingaben`); r.forEach((x) => console.log('   ' + x)); schlecht += r.length; await c.close();
}
await Promise.all([
  eingaben().catch((e) => { console.log('FEHLER  eingaben ' + e.message); schlecht++; }),
  lauf('schreibtisch', { viewport: { width: 1440, height: 900 } }, false),
  lauf('klein', { viewport: { width: 1024, height: 700 } }, false),
  lauf('handy', { viewport: { width: 390, height: 760 }, hasTouch: true, isMobile: true }, true),
  lauf('handy-klein', { viewport: { width: 360, height: 600 }, hasTouch: true, isMobile: true, colorScheme: 'dark' }, true),
]);
await b.close(); process.exit(schlecht ? 1 : 0);

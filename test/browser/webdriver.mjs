// Durchgang in echten Browsern auf dem Mac: node test/browser/webdriver.mjs safari|chrome|iphone <adresse> <bilderordner>
import { spawn } from 'node:child_process'; import { mkdirSync, writeFileSync } from 'node:fs'; import { gang } from './gang.mjs';
const [was, url, bilder] = process.argv.slice(2); mkdirSync(bilder, { recursive: true });
const port = { safari: 4701, chrome: 4702, iphone: 4703 }[was], handy = was === 'iphone';
const prog = was === 'chrome' ? (process.env.CHROMEWEBDRIVER ? process.env.CHROMEWEBDRIVER + '/chromedriver' : 'chromedriver') : '/usr/bin/safaridriver';
const dienst = spawn(prog, was === 'chrome' ? [`--port=${port}`] : ['-p', String(port)], { stdio: 'inherit' });
const schlaf = (ms) => new Promise((r) => setTimeout(r, ms));
const ruf = async (m, p, b) => {
  const r = await fetch(`http://127.0.0.1:${port}${p}`, { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : m === 'POST' ? '{}' : undefined });
  const j = await r.json(); if (j.value && j.value.error) throw new Error(`${p.split('/').slice(3).join('/')}: ${j.value.error}: ${j.value.message}`); return j.value;
};
for (const bis = Date.now() + 150000; Date.now() < bis;) { try { await ruf('GET', '/status'); break; } catch (e) { await schlaf(500); } } // neben dem Simulator startet der Dienst langsam
const caps = {
  safari: { browserName: 'safari' },
  chrome: { browserName: 'chrome', 'goog:chromeOptions': { args: ['--headless=new', '--window-size=1440,900'] } },
  iphone: { browserName: 'safari', platformName: 'iOS', 'safari:useSimulator': true, 'safari:deviceType': 'iPhone' },
}[was];
let s; // Safari im Simulator ist nach dem Start manchmal noch nicht erreichbar
for (let i = 1; !s; i++) { try { s = await ruf('POST', '/session', { capabilities: { alwaysMatch: caps } }); } catch (e) { console.log(`Versuch ${i}: ${e.message}`); if (i === 4) { dienst.kill(); process.exit(1); } await schlaf(5000); } }
console.log(was, s.capabilities.browserVersion, s.capabilities.platformName, s.capabilities['safari:platformVersion'] || '', s.capabilities['safari:deviceName'] || '');
const S = `/session/${s.sessionId}`, ID = 'element-6066-11e4-a52e-4f735466cecf';
if (was === 'safari') await ruf('POST', S + '/window/rect', { width: 1440, height: 900 }).catch((e) => console.log(e.message));
const T = { 'ctrl+c': ['\uE009', 'c'], 'shift+tab': ['\uE008', '\uE004'], esc: ['\uE00C'], down: ['\uE015'], up: ['\uE013'], enter: ['\uE007'], tab: ['\uE004'] };
const LEISTE = { 'ctrl+c': 'Control C', 'shift+tab': 'Umschalttaste und Tab', esc: 'Escape', down: 'Pfeil nach unten', up: 'Pfeil nach oben', tab: 'Tab' };
const elem = async (css) => (await ruf('POST', S + '/element', { using: 'css selector', value: css }))[ID];
const tasten = (folge) => ruf('POST', S + '/actions', { actions: [{ type: 'key', id: 'k', actions: folge }] });
// Im Simulator hebt der Treiber den Finger erst bei der nächsten Berührung ab, sonst wird aus jedem Tippen ein langer Druck. Darum folgt sofort eine zweite am Rand.
const finger = (x, y) => ruf('POST', S + '/actions', { actions: [{ type: 'pointer', id: 'f', parameters: { pointerType: 'touch' }, actions: [{ type: 'pointerMove', duration: 0, x, y }, { type: 'pointerDown', button: 0 }, { type: 'pause', duration: 50 }, { type: 'pointerUp', button: 0 }] }] });
const js = (f, ...w) => ruf('POST', S + '/execute/sync', { script: `return (${f}).apply(null, arguments)`, args: w });
// Auf einer gerollten Seite zieht er außerdem die Rollstrecke von der Höhe ab und trifft daneben. Darum rollt die Seite in diesem Durchgang nicht, der Test verschiebt stattdessen den Inhalt.
// Beides ist an einer Seite mit nur einem Knopf nachgeprüft (iOS 26.2 und 26.5). Das Rollen selbst prüfen die Durchgänge in den anderen Browsern.
let nochmal = 0;
const tipp = async (css) => {
  const frisch = await js(() => {
    if (window.__treffer) return false; window.__treffer = [];
    for (const a of ['touchstart', 'click']) document.addEventListener(a, (e) => { const q = e.touches ? e.touches[0] : e; window.__treffer.push(`${a}:${e.target.id || e.target.className || e.target.nodeName}@${Math.round(q.clientX)},${Math.round(q.clientY)}`); }, { capture: true, passive: true });
    // Der wartende zweite Finger darf keinen Text markieren, sonst hebt das nächste Tippen nur die Markierung auf
    const s = document.createElement('style'); s.textContent = '*:not(textarea):not(input) { -webkit-user-select: none !important; }'; document.head.append(s);
    window.scrollTo({ top: 0, behavior: 'instant' }); window.scrollTo = window.scrollBy = window.scroll = Element.prototype.scrollIntoView = () => {}; return true;
  });
  if (frisch) await schlaf(600);
  for (let i = 1; i <= 4; i++) {
    if (await einmal(css)) return; nochmal++;
    console.log(`   Tippen ohne Klick: ${css}, Ziel ${ziel}, gerollt ${await js(() => Math.round(scrollY))}, getroffen: ${await js(() => window.__treffer.splice(0).join(' ') || 'nichts')}`); await schlaf(800);
  }
  throw new Error(`${css}: vier Mal getippt, kein Klick`);
};
let ziel;
const einmal = async (css) => {
  const p = ziel = await js((c) => {
    const e = document.querySelector(c), stil = document.body.style; if (!e) return 'fehlt'; window.__treffer.length = 0;
    const dialog = e.closest('dialog'); if (dialog) { const q = e.getBoundingClientRect(), d = dialog.getBoundingClientRect(); if (q.top < d.top || q.bottom > d.bottom) dialog.scrollTop += q.top + q.height / 2 - d.top - d.height / 2; }
    let r = e.getBoundingClientRect();
    if (!dialog && (r.top < 60 || r.bottom > innerHeight - 60)) { const vorher = stil.marginTop; stil.marginTop = Math.round((parseFloat(vorher) || 0) - (r.top + r.height / 2 - innerHeight / 2)) + 'px'; const n = e.getBoundingClientRect(); if (Math.abs(n.top - r.top) < 1) stil.marginTop = vorher; r = n; }
    const x = Math.round(r.left + r.width / 2), y = Math.round(r.top + r.height / 2), da = document.elementFromPoint(x, y);
    window.__geklickt = false; e.addEventListener('click', () => { window.__geklickt = true; }, { once: true, capture: true });
    return da && (e === da || e.contains(da)) ? [x, y] : 'verdeckt von ' + (da ? da.className || da.nodeName : 'nichts');
  }, css);
  if (typeof p === 'string') throw new Error(`${css}: ${p}`);
  await schlaf(80); await finger(...p); await finger(/^#b-|form/.test(css) ? 24 : 2, 300); // ein leerer Rand: neben einem Fenster würde der Finger es schließen
  for (let i = 0; i < 12; i++) { await schlaf(120); if (await js(() => window.__geklickt)) { await schlaf(150); return true; } }
  return false;
};
// Die Tastendrücke des Treibers erzeugen im Simulator keinen Text (auch nicht in einem leeren Textfeld ohne Kurs). Darum kommt der Text wie von der Bildschirmtastatur ins aktive Feld.
const schreibe = async (x) => { if (!(await js((v) => document.activeElement.className === 't-feld' && document.execCommand('insertText', false, v), x))) throw new Error('Das Eingabefeld ist nicht aktiv'); };
const t = {
  handy, warte: schlaf,
  js,
  oeffne: async (u) => { await ruf('POST', S + '/url', { url: 'about:blank' }).catch(() => {}); await ruf('POST', S + '/url', { url: u }); },
  tippe: async (x) => handy ? schreibe(x) : tasten([...x].flatMap((c) => [{ type: 'keyDown', value: c }, { type: 'keyUp', value: c }])),
  taste: async (k) => {
    if (!handy) return tasten([...T[k].map((value) => ({ type: 'keyDown', value })), ...[...T[k]].reverse().map((value) => ({ type: 'keyUp', value }))]);
    if (LEISTE[k]) return t.klick(`.t-tasten button[aria-label^="${LEISTE[k]}"]`);
    return tasten([{ type: 'keyDown', value: '\uE007' }, { type: 'keyUp', value: '\uE007' }]);
  },
  klick: async (css) => handy ? tipp(css) : ruf('POST', `${S}/element/${await elem(css)}/click`),
  // Safari zeichnet auf den virtuellen Macs von GitHub keinen Seiteninhalt ins Fenster (auch nicht bei einer einfachen Testseite). Bilder einzelner Elemente klappen.
  bild: async (n) => { try { writeFileSync(`${bilder}/${n}.png`, Buffer.from(await ruf('GET', was === 'safari' ? `${S}/element/${await elem(await t.js(() => document.querySelector('dialog[open]') ? 'dialog[open]' : 'body'))}/screenshot` : S + '/screenshot'), 'base64')); } catch (e) { console.log('Bild', n, e.message); } },
};
let r; const anfang = Date.now();
try { r = await gang(t, url); } catch (e) { r = ['Abbruch: ' + e.message]; await t.bild('abbruch'); }
console.log(`${r.length ? 'FEHLER' : 'ok'}  ${was}  (${Math.round((Date.now() - anfang) / 1000)} s)`); r.forEach((x) => console.log('   ' + x)); if (nochmal) console.log(`   (${nochmal} Mal musste der Test ein zweites Mal tippen)`);
await ruf('DELETE', S).catch(() => {}); dienst.kill(); process.exit(r.length ? 1 : 0);

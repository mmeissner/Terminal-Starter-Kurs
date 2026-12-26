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
const t = {
  handy, warte: schlaf,
  js: (f, ...w) => ruf('POST', S + '/execute/sync', { script: `return (${f}).apply(null, arguments)`, args: w }),
  oeffne: async (u) => { await ruf('POST', S + '/url', { url: 'about:blank' }).catch(() => {}); await ruf('POST', S + '/url', { url: u }); },
  tippe: async (x) => handy ? ruf('POST', `${S}/element/${await elem('.t-feld')}/value`, { text: x }) : tasten([...x].flatMap((c) => [{ type: 'keyDown', value: c }, { type: 'keyUp', value: c }])),
  taste: async (k) => {
    if (!handy) return tasten([...T[k].map((value) => ({ type: 'keyDown', value })), ...[...T[k]].reverse().map((value) => ({ type: 'keyUp', value }))]);
    if (LEISTE[k]) return t.klick(`.t-tasten button[aria-label^="${LEISTE[k]}"]`);
    return ruf('POST', `${S}/element/${await elem('.t-feld')}/value`, { text: '\uE007' });
  },
  klick: async (css) => ruf('POST', `${S}/element/${await elem(css)}/click`),
  // Safari zeichnet auf den virtuellen Macs von GitHub keinen Seiteninhalt ins Fenster (auch nicht bei einer einfachen Testseite). Bilder einzelner Elemente klappen.
  bild: async (n) => { try { writeFileSync(`${bilder}/${n}.png`, Buffer.from(await ruf('GET', was === 'safari' ? `${S}/element/${await elem(await t.js(() => document.querySelector('dialog[open]') ? 'dialog[open]' : 'body'))}/screenshot` : S + '/screenshot'), 'base64')); } catch (e) { console.log('Bild', n, e.message); } },
};
let r; const anfang = Date.now();
try { r = await gang(t, url); } catch (e) { r = ['Abbruch: ' + e.message]; await t.bild('abbruch'); }
console.log(`${r.length ? 'FEHLER' : 'ok'}  ${was}  (${Math.round((Date.now() - anfang) / 1000)} s)`); r.forEach((x) => console.log('   ' + x));
await ruf('DELETE', S).catch(() => {}); dienst.kill(); process.exit(r.length ? 1 : 0);

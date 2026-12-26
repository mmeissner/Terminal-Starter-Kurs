// Untersucht das Tippen im iPhone-Simulator: node test/mac/iphone-probe.mjs <adresse> <ordner>
import { spawn, execFileSync } from 'node:child_process'; import { mkdirSync, writeFileSync } from 'node:fs';
const [url, ziel] = process.argv.slice(2); mkdirSync(ziel, { recursive: true });
const schlaf = (ms) => new Promise((r) => setTimeout(r, ms)), B = 'http://127.0.0.1:4705', ID = 'element-6066-11e4-a52e-4f735466cecf';
const dienst = spawn('/usr/bin/safaridriver', ['-p', '4705'], { stdio: 'inherit' });
const ruf = async (m, p, b) => { const j = await (await fetch(B + p, { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : m === 'POST' ? '{}' : undefined })).json(); if (j.value && j.value.error) throw new Error(j.value.error + ': ' + j.value.message); return j.value; };
for (const bis = Date.now() + 150000; Date.now() < bis;) { try { await ruf('GET', '/status'); break; } catch (e) { await schlaf(500); } }
let s; for (let i = 1; !s; i++) { try { s = await ruf('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'safari', platformName: 'iOS', 'safari:useSimulator': true, 'safari:deviceType': 'iPhone' } } }); } catch (e) { console.log(`Versuch ${i}: ${e.message}`); if (i === 4) { dienst.kill(); process.exit(1); } await schlaf(5000); } }
const S = '/session/' + s.sessionId;
console.log(JSON.stringify(s.capabilities));
const js = (f, ...w) => ruf('POST', S + '/execute/sync', { script: `return (${f}).apply(null, arguments)`, args: w });
const el = async (css) => (await ruf('POST', S + '/element', { using: 'css selector', value: css }))[ID];
const klick = async (css) => ruf('POST', `${S}/element/${await el(css)}/click`), text = async (x) => ruf('POST', `${S}/element/${await el('.t-feld')}/value`, { text: x });
const tipp = (x, y) => ruf('POST', S + '/actions', { actions: [{ type: 'pointer', id: 'f', parameters: { pointerType: 'touch' }, actions: [{ type: 'pointerMove', duration: 0, x, y }, { type: 'pointerDown', button: 0 }, { type: 'pause', duration: 60 }, { type: 'pointerUp', button: 0 }] }] });
let n = 0; const bild = async (name) => { n++; try { writeFileSync(`${ziel}/${n}-${name}.png`, Buffer.from(await ruf('GET', S + '/screenshot'), 'base64')); } catch (e) { console.log('Bild', e.message); } try { execFileSync('xcrun', ['simctl', 'io', 'booted', 'screenshot', `${ziel}/${n}-${name}-geraet.png`], { stdio: 'ignore', timeout: 20000 }); } catch (e) { console.log('simctl', e.message); } };
const lage = () => js(() => { const r = (c) => { const e = document.querySelector(c); if (!e) return null; const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map(Math.round); }; const v = visualViewport, l = window.__l || []; window.__l = []; return { offen: document.body.className, innen: [innerWidth, innerHeight], schirm: [screen.width, screen.height], vv: [v.width, v.height, v.offsetTop, v.pageTop, v.scale], y: scrollY, knopf: r('.zum-terminal'), pult: r('.pult'), feld: r('.t-feld'), leiste: r('.t-tasten'), aktiv: document.activeElement.className, wert: (document.querySelector('.t-feld') || {}).value, ereignisse: l }; });
const schritt = async (name, f) => { try { await f(); console.log('+', name); } catch (e) { console.log('!', name, e.message); } await schlaf(1200); try { console.log('  ', JSON.stringify(await lage())); } catch (e) { console.log('  ?', e.message); } await bild(name); };
const lade = async () => { await ruf('POST', S + '/url', { url: 'about:blank' }).catch(() => {}); await ruf('POST', S + '/url', { url: url + '#lektion/start' }); await schlaf(1500); await js(() => { window.__l = []; for (const t of ['touchstart', 'pointerdown', 'click', 'keydown', 'input', 'focusin', 'focusout']) addEventListener(t, (e) => { const p = e.touches ? e.touches[0] : e; __l.push([t, String(e.target.className).slice(0, 30), Math.round(p.clientX), Math.round(p.clientY), e.key || e.data || ''].join(' ')); }, true); addEventListener('error', (e) => __l.push('FEHLER ' + e.message)); }); };
try {
  await lade(); await schritt('anfang', async () => {});
  await schritt('klick', () => klick('.zum-terminal'));
  await schritt('schreiben', () => text('echo Hallo'));
  await lade();
  await schritt('finger', async () => { const k = (await lage()).knopf; await tipp(k[0] + k[2] / 2, k[1] + k[3] / 2); });
  if (!(await lage()).offen.includes('terminal-offen')) await schritt('js-klick', () => js(() => document.querySelector('.zum-terminal').click()));
  await schritt('finger-feld', async () => { const k = (await lage()).feld; await tipp(k[0] + 40, k[1] + 8); });
  await schritt('schreiben2', () => text('echo Hallo'));
  await schritt('return', () => text('\uE007'));
  await schritt('leiste', () => klick('.t-tasten button[aria-label^="Pfeil nach oben"]'));
  await schritt('zu', () => klick('.pult-zu'));
} catch (e) { console.log('Abbruch', e.message); }
await ruf('DELETE', S).catch(() => {}); dienst.kill(); process.exit(0);

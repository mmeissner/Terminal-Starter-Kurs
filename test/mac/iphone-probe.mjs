// Untersucht das Tippen im iPhone-Simulator: node test/mac/iphone-probe.mjs <adresse> <ordner>
import { spawn } from 'node:child_process'; import { mkdirSync, writeFileSync } from 'node:fs';
const [url, ziel, art = 'getrennt'] = process.argv.slice(2); mkdirSync(ziel, { recursive: true });
const schlaf = (ms) => new Promise((r) => setTimeout(r, ms)), B = 'http://127.0.0.1:4705', ID = 'element-6066-11e4-a52e-4f735466cecf';
const dienst = spawn('/usr/bin/safaridriver', ['-p', '4705'], { stdio: 'inherit' });
const ruf = async (m, p, b) => { const j = await (await fetch(B + p, { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : m === 'POST' ? '{}' : undefined, signal: AbortSignal.timeout(p === '/session' ? 200000 : 25000) })).json(); if (j.value && j.value.error) throw new Error(j.value.error + ': ' + j.value.message); return j.value; };
for (const bis = Date.now() + 150000; Date.now() < bis;) { try { await ruf('GET', '/status'); break; } catch (e) { await schlaf(500); } }
let s; for (let i = 1; !s; i++) { try { s = await ruf('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'safari', platformName: 'iOS', 'safari:useSimulator': true, 'safari:deviceType': 'iPhone' } } }); } catch (e) { console.log(`Versuch ${i}: ${e.message}`); if (i === 4) { dienst.kill(); process.exit(1); } await schlaf(5000); } }
const S = '/session/' + s.sessionId;
console.log(JSON.stringify(s.capabilities));
const js = (f, ...w) => ruf('POST', S + '/execute/sync', { script: `return (${f}).apply(null, arguments)`, args: w });
const el = async (css) => (await ruf('POST', S + '/element', { using: 'css selector', value: css }))[ID];
const klick = async (css) => ruf('POST', `${S}/element/${await el(css)}/click`), text = async (x) => ruf('POST', `${S}/element/${await el('.t-feld')}/value`, { text: x });
const tipp = (x, y, ms = 60) => ruf('POST', S + '/actions', { actions: [{ type: 'pointer', id: 'f', parameters: { pointerType: 'touch' }, actions: [{ type: 'pointerMove', duration: 0, x, y }, { type: 'pointerDown', button: 0 }, { type: 'pause', duration: ms }, { type: 'pointerUp', button: 0 }] }] });
const bild = async (name) => { try { writeFileSync(`${ziel}/${name}.png`, Buffer.from(await ruf('GET', S + '/screenshot'), 'base64')); } catch (e) { console.log('Bild', e.message); } };
const t0 = Date.now(), sag = (...x) => console.log(((Date.now() - t0) / 1000).toFixed(1), ...x);
// Ereignisse mit Zeit, dazu Bildrate und längste Pause: So sieht man, ob die Seite oder der Rechner bremst
const horche = () => js(() => {
  window.__l = []; const a = performance.now();
  for (const t of ['touchstart', 'touchend', 'touchcancel', 'pointerdown', 'pointerup', 'pointercancel', 'mousedown', 'click', 'contextmenu', 'selectionchange', 'keydown', 'input', 'focusin']) document.addEventListener(t, (e) => { const x = e.target; window.__l.push(Math.round(performance.now() - a) + ' ' + t + ' ' + (x.className || x.id || x.nodeName) + (e.isTrusted ? '' : ' (unecht)')); }, { capture: true, passive: true });
  window.__f = { n: 0, max: 0, von: a }; let z = a; const f = (n) => { const j = performance.now(); window.__f.n++; window.__f.max = Math.max(window.__f.max, j - z); z = j; requestAnimationFrame(f); }; requestAnimationFrame(f);
});
const stand = () => js(() => { const f = window.__f, r = { bilder: +(f.n / (performance.now() - f.von) * 1000).toFixed(1), pause: Math.round(f.max), offen: document.body.className, titel: document.title, feld: (document.querySelector('.t-feld') || {}).value, l: window.__l }; window.__l = []; return r; });
const schritt = async (name, f) => { const a = Date.now(); let ok = '+'; try { await f(); } catch (e) { ok = '! ' + e.message; } const d = Date.now() - a; await schlaf(3000); try { sag(name, `${d} ms`, ok, JSON.stringify(await stand())); } catch (e) { sag(name, ok, e.message); } };
const lade = async (u) => { await ruf('POST', S + '/url', { url: u }); await schlaf(4000); await horche(); await schlaf(3000); };
const mitte = async (css) => js((c) => { const b = document.querySelector(c).getBoundingClientRect(); return [Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2)]; }, css);
// Der Treiber hebt den Finger erst bei der nächsten Berührung wieder ab. Darum folgt sofort eine zweite am leeren Rand.
const punkt = (x, y) => [{ type: 'pointerMove', duration: 0, x, y }, { type: 'pointerDown', button: 0 }, { type: 'pause', duration: 50 }, { type: 'pointerUp', button: 0 }];
const folge = (actions) => ruf('POST', S + '/actions', { actions: [{ type: 'pointer', id: 'f', parameters: { pointerType: 'touch' }, actions }] });
const doppelt = async (css) => {
  const [x, y] = await mitte(css);
  if (art === 'getrennt') { await folge(punkt(x, y)); await folge(punkt(2, 300)); }       // zwei Anfragen direkt nacheinander
  else if (art === 'klick') { await klick(css); await folge(punkt(2, 300)); }               // Klick des Treibers, dann der Rand
  else { await folge(punkt(x, y)); await ruf('DELETE', S + '/actions'); }                  // Finger ausdrücklich freigeben
};
const tasten = (t) => ruf('POST', S + '/actions', { actions: [{ type: 'key', id: 'k', actions: [...t].flatMap((value) => [{ type: 'keyDown', value }, { type: 'keyUp', value }]) }] });
const fertig = () => js(() => [...Kurs.P.fertig].join(' ') + ' | ' + Kurs.jetzt.term.k.ausgabe.map((x) => x.text).join('').slice(-200));
const wo = () => js(() => { const r = window.__w; window.__w = []; return r.join(' ') || 'nichts'; });
try {
  for (const rollen of [0, 700]) {
    await ruf('POST', S + '/url', { url: url.replace('index.html', 'kontrolle.html') }); await schlaf(2500);
    const k = await js((y) => {
      document.body.innerHTML = '<div style="height:3000px;position:relative"><button style="position:absolute;top:' + (y + 200) + 'px;left:80px;padding:30px">Druck mich</button></div>'; scrollTo(0, y);
      window.__w = []; for (const a of ['touchstart', 'click']) document.addEventListener(a, (e) => { const q = e.touches ? e.touches[0] : e; window.__w.push(a + ':' + e.target.nodeName + '@' + Math.round(q.clientX) + ',' + Math.round(q.clientY)); }, { capture: true, passive: true });
      return y;
    }, rollen); await schlaf(1500);
    const [x, y] = await mitte('button'), e = await el('button');
    sag('Kontrolle gerollt', rollen, 'Ziel', x, y, 'scrollY', await js(() => scrollY));
    const rand = (d = 0) => folge(punkt(2, 300 + d));
    await folge(punkt(x, y)); await rand(); await schlaf(900); sag('  Fenster:', await wo());
    await folge([{ type: 'pointerMove', duration: 0, x: 0, y: 0, origin: { [ID]: e } }, ...punkt(0, 0).slice(1)]).catch((f) => sag(f.message)); await rand(); await schlaf(900); sag('  Element:', await wo());
    await folge(punkt(x, y + rollen)).catch((f) => sag(f.message)); await rand(rollen); await schlaf(900); sag('  Seite:', await wo());
  }
} catch (e) { sag('Abbruch', e.message); }
await ruf('DELETE', S).catch(() => {}); dienst.kill(); process.exit(0);

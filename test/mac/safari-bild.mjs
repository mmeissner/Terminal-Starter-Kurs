// Prüft, ob Safari die Seite wirklich zeichnet: Vergleich mit einer ganz einfachen Seite, dazu ein Foto des Bildschirms.
import { spawn, execSync } from 'node:child_process'; import { mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('bilder', { recursive: true }); const schlaf = (ms) => new Promise((r) => setTimeout(r, ms));
writeFileSync('docs-einfach.html', '<!doctype html><meta charset=utf-8><body style="background:#fc0;font:60px sans-serif"><h1>Kontrolle</h1><p style="height:3000px">Text');
const d = spawn('/usr/bin/safaridriver', ['-p', '4701'], { stdio: 'inherit' });
const ruf = async (m, p, b) => { const r = await fetch('http://127.0.0.1:4701' + p, { method: m, headers: { 'content-type': 'application/json' }, body: m === 'GET' ? undefined : JSON.stringify(b || {}) }); return (await r.json()).value; };
for (let i = 0; i < 50; i++) { try { await ruf('GET', '/status'); break; } catch (e) { await schlaf(200); } }
const s = await ruf('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'safari' } } }), S = '/session/' + s.sessionId;
await ruf('POST', S + '/window/rect', { width: 1440, height: 860 });
const el = async (css) => Object.values(await ruf('POST', S + '/element', { using: 'css selector', value: css }))[0];
for (const [name, url] of [['einfach', 'http://127.0.0.1:8123/docs-einfach.html'], ['start', 'http://127.0.0.1:8123/docs/index.html'], ['lektion', 'http://127.0.0.1:8123/docs/index.html#lektion/ls']]) {
  await ruf('POST', S + '/url', { url: 'about:blank' }); await ruf('POST', S + '/url', { url }); await schlaf(1500);
  writeFileSync(`bilder/${name}-treiber.png`, Buffer.from(await ruf('GET', S + '/screenshot'), 'base64'));
  const e = await ruf('GET', `${S}/element/${await el('h1')}/screenshot`); if (typeof e === 'string') writeFileSync(`bilder/${name}-element.png`, Buffer.from(e, 'base64'));
  try { execSync(`screencapture -x bilder/${name}-bildschirm.png`, { timeout: 8000, stdio: 'inherit' }); } catch (x) { console.log('screencapture', x.message); }
}
await ruf('DELETE', S); d.kill(); process.exit(0);

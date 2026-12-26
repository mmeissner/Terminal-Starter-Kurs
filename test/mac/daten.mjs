// Erzeugt src/daten.js aus einer Mac-Aufnahme: node test/mac/daten.mjs <ordner der aufnahme>
import { readFileSync, writeFileSync } from 'node:fs';
const o = process.argv[2] + '/', lies = (n) => readFileSync(o + n, 'utf8');
const bef = JSON.parse(lies('befehle.json')), frueher = JSON.parse(readFileSync(new URL('../referenz/macos-27-englisch.json', import.meta.url), 'utf8')), aus = (c) => (bef.find((x) => x.cmd === c && x.out) || frueher.find((x) => x.cmd === c)).out;
const namen = (c) => aus(c).split(/[\t\n]+/).map((x) => x.trim()).filter(Boolean);
const HAND = 'ls cat cp mv rm mkdir rmdir pwd echo date touch which whoami tty clear man'.split(' ');
const buch = {};
for (const n of HAND) { try { const t = lies(`man-${n}.txt`).replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim(); if (t && !/^No manual entry/.test(t)) buch[n] = t + '\n'; } catch (e) { console.log('fehlt:', n); } }
const alle = lies('alle-befehle.txt').split('\n').filter((x) => x && !x.endsWith(':'));
const zsh = lies('zsh-eingebaut.txt').split('\n').filter(Boolean);
const app = (c) => namen(c).filter((x) => x.endsWith('.app')).map((x) => x.slice(0, -4));
const d = { INHALT_BIN: namen('ls /bin'), INHALT_PROGRAMME: app('ls /System/Applications'), INHALT_DIENST: app('ls /System/Applications/Utilities'), ECHTE_BEFEHLE: [...new Set(alle)].sort(), ZSH_EINGEBAUT: [...new Set(zsh)].sort(), HANDBUCH: buch, HILFE_OPEN: aus('open'), HILFE_SUDO: aus('sudo') };
let t = '/* Erzeugt von test/mac/daten.mjs. Nicht von Hand ändern.\n   Herkunft in QUELLEN.md, Lizenzhinweise der Handbuchseiten in LIZENZEN.md. */\n(function (K) {\n';
for (const [k, v] of Object.entries(d)) t += `K.${k} = ${JSON.stringify(v)};\n`;
writeFileSync(new URL('../../src/daten.js', import.meta.url), t + '})(globalThis.Kurs = globalThis.Kurs || {});\n');
console.log(Object.entries(d).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.length : typeof v === 'string' ? v.length : Object.keys(v).join(' ')}`).join('\n'), (t.length / 1024).toFixed(0) + ' KB');

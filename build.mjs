// Baut alles in eine einzige Datei: node build.mjs → docs/index.html
import { readFileSync as lies, writeFileSync, mkdirSync } from 'node:fs';
const ort = new URL('.', import.meta.url).pathname;
const s = (n) => lies(ort + 'src/' + n, 'utf8');
export const REIHENFOLGE = ['daten.js', 'vfs.js', 'shell.js', 'befehle.js', 'system.js', 'claude.js', 'konsole.js', 'lektionen.js', 'fortschritt.js', 'app.js'];
const js = [`(globalThis.Kurs = globalThis.Kurs || {}).START = ${JSON.stringify(JSON.parse(s('start.json')))};`, ...REIHENFOLGE.map(s)].join('\n').replace(/<\/script/gi, '<\\/script');
const lizenzen = lies(ort + 'LIZENZEN.md', 'utf8').replaceAll('-->', '--&gt;');
const html = s('index.html').replace('/*STIL*/', () => s('style.css')).replace('/*PROGRAMM*/', () => js).replace('</html>', () => `</html>\n<!--\n${lizenzen}-->`);
mkdirSync(ort + 'docs', { recursive: true });
writeFileSync(ort + 'docs/index.html', html);
writeFileSync(ort + 'docs/.nojekyll', '');
console.log(`docs/index.html: ${(html.length / 1024).toFixed(0)} KB`);

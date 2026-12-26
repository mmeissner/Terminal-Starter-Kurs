// Lädt den Kurs ohne Browser
const fs = require('fs'), p = require('path');
const src = p.join(__dirname, '..', 'src');
globalThis.Kurs = { START: JSON.parse(fs.readFileSync(p.join(src, 'start.json'), 'utf8')) };
for (const f of ['daten', 'vfs', 'shell', 'befehle', 'system', 'claude', 'konsole', 'lektionen', 'fortschritt']) require(p.join(src, f + '.js'));
module.exports = globalThis.Kurs;

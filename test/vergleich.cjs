/* Spielt eine Mac-Aufnahme im Emulator nach. Ergebnis je Befehl: gleich, kurs (bewusster Kurshinweis) oder anders. */
const K = require('./lade.cjs');
const DATUM = /( *\d{1,2} (Jan\.|Feb\.|März|Apr\.|Mai|Juni|Juli|Aug\.|Sep\.|Okt\.|Nov\.|Dez\.) +(\d\d:\d\d|\d{4})| *(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) +\d{1,2} +(\d\d:\d\d|\d{4}))/g;
const norm = (s) => s.replace(DATUM, ' <DATUM>').replace(/\r/g, '').replace(/[ \t]+$/gm, '').trimEnd();
exports.K = K;
exports.vergleiche = (aufnahme, passwort) => {
  const k = new K.Konsole({ zeitzone: 'UTC' }), aus = [];
  for (const f of aufnahme) {
    k.ausgabe = []; k.setze(f.cmd); k.absenden();
    if (k.sh.modus === 'passwort') { k.setze(passwort || K.PASSWORT); k.absenden(); }
    else if (f.vor_ctrl_c !== undefined || k.sh.modus !== 'bereit') k.taste('ctrl+c');
    if (k.man) k.taste('q');
    const teile = k.ausgabe.filter((x) => x.art !== 'prompt'), kurs = teile.some((x) => x.art === 'kurs');
    const ist = norm(teile.filter((x) => x.art !== 'kurs').map((x) => x.text).join('')), soll = norm(f.out === undefined ? '' : f.out);
    const prompt = !f.prompt || f.prompt === k.sh.prompt() || f.prompt.includes(' runner %'); // diesen Ordner gibt es nur auf dem Testrechner
    aus.push({ cmd: f.cmd, ist, soll, kurs, prompt: prompt ? null : [k.sh.prompt(), f.prompt], art: f.out === undefined ? 'sonder' : kurs ? 'kurs' : ist === soll && prompt ? 'gleich' : 'anders' });
  }
  return aus;
};
if (require.main === module) {
  const r = exports.vergleiche(JSON.parse(require('fs').readFileSync(process.argv[2], 'utf8')));
  const z = {}; r.forEach((x) => { z[x.art] = (z[x.art] || 0) + 1; }); console.log(z);
  for (const x of r) if (x.art === 'anders') console.log(`\n$ ${x.cmd}${x.prompt ? '   PROMPT ' + JSON.stringify(x.prompt) : ''}\n-- Mac\n${x.soll.slice(0, 500)}\n-- Kurs\n${x.ist.slice(0, 500)}`);
  console.log('\nKurshinweise statt Ausgabe:', r.filter((x) => x.art === 'kurs').map((x) => x.cmd).join(' | '));
}

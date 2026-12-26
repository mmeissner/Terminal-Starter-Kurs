// Jede Lektion muss sich mit ihren Musterlösungen lösen lassen, Aufgabe für Aufgabe.
import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const K = createRequire(import.meta.url)('./lade.cjs');
export function starte(id, fertig = []) {
  const l = K.LEKTIONEN.find((x) => x.id === id); let lauf; const log = [];
  const k = new K.Konsole({ melde: (e) => { log.push(e); lauf.ereignis(e); } });
  lauf = new K.Lauf(l, k, { fertig: new Set(fertig) }); lauf.aufbauen();
  return { l, k, lauf, log, text: () => k.ausgabe.map((x) => x.text).join('') };
}
for (const l of K.LEKTIONEN) {
  test(`Lektion ${l.id}: Musterlösungen`, () => {
    const s = starte(l.id);
    for (const a of K.aufgabenVon(l)) {
      if (a.art === 'wahl') { const r = a.wahl.findIndex((w) => w[2]); assert.equal(a.wahl.filter((w) => w[2]).length, 1, a.id); assert.ok(s.lauf.waehle(a.id, r).richtig); continue; }
      const vor = s.lauf.fertig.size;
      for (const x of a.loesung) { if (x === K.PASSWORT && s.k.sh.modus !== 'passwort') continue; assert.ok(!s.lauf.fertig.has(a.id) , `${a.id} schon vor dem letzten Schritt gelöst`); s.k.spiele(x); }
      assert.ok(s.lauf.fertig.has(a.id), `${a.id} nicht gelöst\n${s.text()}\n${JSON.stringify(s.log.slice(-4))}`);
      assert.equal(s.lauf.fertig.size, vor + 1, `${a.id}: mehr als eine Aufgabe erledigt`);
      assert.ok(!s.k.ausgabe.some((x) => x.art === 'kurs' && /gehört aber nicht/.test(x.text)), `${a.id}: Kurshinweis in Musterlösung`);
    }
  });
  test(`Lektion ${l.id}: nach dem Neuladen an jeder Stelle weitermachen`, () => {
    const alle = K.aufgabenVon(l);
    alle.forEach((a, i) => {
      if (a.art === 'wahl') return;
      const s = starte(l.id, alle.slice(0, i).map((x) => x.id));
      for (const x of a.loesung) s.k.spiele(x);
      assert.ok(s.lauf.fertig.has(a.id), `${a.id} nach Neuladen nicht lösbar\n${s.text()}`);
    });
  });
}

test('keine Zeichen, die das iPhone als buntes Emoji zeichnet', () => {
  const seite = readFileSync(new URL('../docs/index.html', import.meta.url), 'utf8');
  assert.deepEqual([...new Set(seite.match(/\p{Extended_Pictographic}/gu) || [])], []); // Im echten Claude stehen ⏺, ⏸ und ✔, hier gleich aussehende Zeichen ohne Emoji-Form
});

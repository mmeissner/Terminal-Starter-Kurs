// Andere richtige Wege, typische Fehler und wilde Eingaben
import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const K = createRequire(import.meta.url)('./lade.cjs');
function starte(id, bis) {
  const l = K.LEKTIONEN.find((x) => x.id === id), alle = K.aufgabenVon(l), i = alle.findIndex((a) => a.id === bis); let lauf;
  assert.ok(i >= 0, bis); const k = new K.Konsole({ melde: (e) => lauf.ereignis(e) });
  lauf = new K.Lauf(l, k, { fertig: new Set(alle.slice(0, i).map((a) => a.id)) }); lauf.aufbauen(); return { k, lauf };
}
const RICHTIG = [
  ['start', 'hallo', 'Echo Hallo'], ['start', 'hallo', 'echo "Hallo"'], ['start', 'hallo', 'echo hallo'], ['start', 'hallo', '  echo   Hallo  '], ['start', 'hallo', 'echo „Hallo“'],
  ['prompt', 'fehler', 'Hallo'], ['prompt', 'fehler', 'qwertz'], ['prompt', 'fehler', 'hallo wie geht es'],
  ['ls', 'ls', 'ls ~'], ['ls', 'ls', 'ls .'], ['ls', 'ls-docs', 'ls documents'], ['ls', 'ls-docs', 'ls Documents/'], ['ls', 'ls-docs', 'ls ~/Documents'], ['ls', 'ls-docs', 'ls /Users/alex/Documents'], ['ls', 'ls-docs', ['cd Documents', 'ls']],
  ['ls', 'ls-l', 'ls -la Documents'], ['ls', 'ls-a', 'ls -A Documents'], ['ls', 'ls-la', 'ls -l -a Documents'], ['ls', 'ls-la', 'ls -al Documents'],
  ['cd', 'hinein', 'cd documents'], ['cd', 'hinein', 'cd Documents/'], ['cd', 'hinein', 'cd ./Documents'], ['cd', 'hinein', 'cd ~/Documents'], ['cd', 'hoch', 'cd ../'], ['cd', 'heim', 'cd ~'], ['cd', 'falsch', 'cd Dokumente'], ['cd', 'tiefer', 'cd ~/Documents/Rezepte'],
  ['pfade', 'absolut', 'cd /Users/alex/Documents/Briefe/'], ['pfade', 'zweihoch', 'cd ../../'], ['pfade', 'leer', 'cd Pictures/Urlaub\\ 2026'], ['pfade', 'leer', "cd 'Pictures/Urlaub 2026'"], ['pfade', 'leer', ['cd Pictures', 'cd "Urlaub 2026"']], ['pfade', 'welle', 'ls Downloads'],
  ['programme', 'bin', ['cd /bin', 'ls']], ['programme', 'help', 'mkdir --help'],
  ['dateien', 'mkdir', 'mkdir ~/Projekt'], ['dateien', 'cp', 'cp ../Documents/Einkaufsliste.txt .'], ['dateien', 'cp', 'cp ~/Documents/Einkaufsliste.txt Einkaufsliste.txt'], ['dateien', 'mv', 'mv ./Einkaufsliste.txt ./liste.txt'], ['dateien', 'rmr', ['cd', 'rm -R Projekt']], ['dateien', 'open', 'open ~'],
  ['allesdatei', 'schreib', 'echo Hallo >gruss.txt'], ['allesdatei', 'schreib', 'echo "Hallo" >> gruss.txt'], ['allesdatei', 'schreibtty', 'echo Hallo > $(tty)'], ['allesdatei', 'volumes', ['cd /Volumes', 'ls']],
  ['rechte', 'verboten', 'touch /Library/x'], ['rechte', 'sudo', ['sudo whoami', 'falsch', 'kurs']],
  ['claude-start', 'start', ['claude', '\u2193', '']], ['claude-start', 'exit', ['claude', '/quit']],
  ['claude-rechte', 'ja', ['claude --permission-mode manual', 'Schreib eine Einkaufsliste', '1']],
  ['abschluss', 'e1', ['cd Downloads', 'ls']], ['abschluss', 'e3', ['cd Documents', 'mkdir Reise']], ['abschluss', 'e4', 'mv Downloads/Urlaubsplan.txt Documents/Reise/'], ['abschluss', 'e5', ['cd ~/Pictures/Urlaub\\ 2026', 'cp Strand.jpg ~/Documents/Reise']], ['abschluss', 'e6', ['cd ~/Documents/Reise', "echo 'Ich freue mich' > notiz.txt"]], ['abschluss', 'e6', 'echo Ich freue mich > ~/Documents/Reise/notiz.txt'],
];
for (const [l, a, b] of RICHTIG) test(`gilt: ${l}/${a}: ${[b].flat().join(' ; ')}`, () => {
  const { k, lauf } = starte(l, a); for (const x of [b].flat()) k.spiele(x);
  assert.ok(lauf.fertig.has(a), k.ausgabe.map((x) => x.text).join(''));
});
const FALSCH = [
  ['start', 'hallo', 'echo'], ['start', 'hallo', 'hallo'], ['prompt', 'fehler', 'date'], ['ls', 'ls-a', 'ls Documents'], ['ls', 'ls-l', 'ls Documents'], ['cd', 'hinein', 'cdDocuments'], ['cd', 'hinein', 'cd Dokumente'], ['cd', 'hinein', 'cd..'],
  ['pfade', 'absolut', 'cd Documents/Briefe'], ['pfade', 'leer', 'cd Pictures/Urlaub 2026'], ['dateien', 'mkdir', 'mkdir'], ['dateien', 'rmr', ['cd ..', 'rm Projekt']], ['allesdatei', 'schreib', 'echo Hallo'], ['rechte', 'sudo', 'whoami'], ['rechte', 'sudo', ['sudo whoami', 'x', 'y', 'z']], ['claude-start', 'start', ['claude', '']], ['abschluss', 'e4', 'cp ~/Downloads/Urlaubsplan.txt ~/Documents/Reise'],
];
for (const [l, a, b] of FALSCH) test(`gilt nicht: ${l}/${a}: ${[b].flat().join(' ; ')}`, () => {
  const { k, lauf } = starte(l, a); for (const x of [b].flat()) k.spiele(x); assert.ok(!lauf.fertig.has(a));
});

test('Meldungen, denen Anfänger begegnen', () => {
  const k = new K.Konsole({}); const t = (z) => { k.ausgabe = []; k.setze(z); k.absenden(); return k.ausgabe.filter((x) => x.art !== 'prompt').map((x) => x.text).join(''); };
  assert.equal(t('cd..'), 'zsh: command not found: cd..\n'); assert.equal(t('cd Dokumente'), 'cd: no such file or directory: Dokumente\n');
  assert.equal(t('ls –l'.replace('–', '-')), t('ls -l')); assert.equal(K.glatt('ls –l „a“ — ‚b‘ …'), 'ls -l "a" -- \'b\' ...');
  assert.match(t('grep x'), /gehört aber nicht zu diesem Kurs/); assert.match(t('ls | grep x'), /senkrechte Strich/); assert.match(t('ls -t'), /Option -t/);
  t('echo "offen'); assert.equal(k.sh.prompt(), 'dquote> '); k.taste('ctrl+c'); assert.equal(k.sh.prompt(), 'alex@MacBook-Pro ~ % ');
  assert.match(t('rm -r ~'), /Halt!/); assert.equal(t('pwd'), '/Users/alex\n'); assert.match(t('sudo rm -rf /') + (k.spiele('kurs'), k.ausgabe.map((x) => x.text).join('')), /Option|removed/);
});

test('Transfer-Code: hin und zurück, Tippfehler fallen auf', () => {
  const ids = K.aufgabenListe(); assert.equal(new Set(ids).size, ids.length);
  for (let n = 0; n < 300; n++) {
    const f = new Set(ids.filter(() => Math.random() < n / 300)); const c = K.code.erzeuge(f);
    assert.deepEqual([...K.code.lies(c)].sort(), [...f].sort()); assert.ok(K.code.lies(c.toLowerCase().replace(/-/g, ' ')));
    const z = [...c.replace(/-/g, '')], i = n % z.length; z[i] = z[i] === 'A' ? 'B' : 'A'; assert.equal(K.code.lies(z.join('')), null, c);
  }
  assert.equal(K.code.lies(''), null); assert.equal(K.code.lies('quatsch'), null);
});
test('Fortschritt: defekter Speicher und zwei Fenster', () => {
  const kaputt = { getItem() { throw new Error(); }, setItem() { throw new Error(); }, removeItem() {} }; const p = new K.Fortschritt(kaputt); assert.equal(p.sicher, false); p.erledige('cd', 'hinein'); assert.ok(p.fertig.has('cd/hinein'));
  const m = new Map(), s = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
  const a = new K.Fortschritt(s), b = new K.Fortschritt(s); a.erledige('cd', 'hinein'); b.erledige('cd', 'tiefer'); assert.equal(new K.Fortschritt(s).fertig.size, 2);
  const l = K.LEKTIONEN.find((x) => x.id === 'pfade'), eine = K.aufgabenVon(l)[0].id; a.erledige('pfade', eine); b.leere(l); const r = new K.Fortschritt(s); assert.equal(r.fertig.size, 2); assert.ok(!r.fertig.has('pfade/' + eine));
  for (const x of ['kein json', 'null', '[]', '{"fertig":5}']) { m.set('terminal-starter-kurs', x); const p = new K.Fortschritt(s); assert.equal(p.fertig.size, 0); assert.equal(p.sicher, true, x); p.erledige('cd', 'hinein'); assert.equal(new K.Fortschritt(s).fertig.size, 1); }
});

test('Wilde Eingaben bringen nichts zum Absturz', () => {
  let r = 42; const zufall = (n) => { r = (r * 1103515245 + 12345) & 0x7fffffff; return r % n; };
  const W = ['ls', 'cd', 'cp', 'mv', 'rm', 'mkdir', 'rmdir', 'touch', 'cat', 'echo', 'sudo', 'open', 'man', 'which', 'claude', 'exit', 'pwd', 'date', 'tty', '-l', '-a', '-r', '-R', '-p', '-i', '-c', '--', '-', '..', '.', '/', '~', '*', '?', 'D*', '>', '>>', ';', '&&', '|', '"', "'", '\\', '$', '$HOME', '$(tty)', '(', ')', 'Documents', 'Documents/Briefe', 'Pictures/Urlaub 2026', 'Desktop/Notiz.txt', '/dev/null', '/dev/disk0', '/Volumes/USB-Stick', '/System', '/Library/x', '/tmp/a', 'neu', 'neu/b', '/etc/hosts', 'kurs', 'y', '1', '/exit', 'Erstelle einen Ordner Fotos', 'Lösche neu', '-ö', '#', '!'];
  const T = ['ctrl+c', 'ctrl+d', 'tab', 'up', 'down', 'esc', 'shift+tab', 'enter', 'q', 'leer', 'ctrl+l', 'ctrl+u'];
  for (let i = 0; i < 250; i++) {
    const k = new K.Konsole({ breite: () => 20 + zufall(120) }), log = [];
    for (let j = 0; j < 60; j++) {
      if (zufall(4) === 0) { const t = T[zufall(T.length)]; log.push('<' + t + '>'); try { k.taste(t); } catch (e) { assert.fail(log.join('\n') + '\n' + e.stack); } continue; }
      const z = Array.from({ length: 1 + zufall(5) }, () => W[zufall(W.length)]).join(zufall(6) ? ' ' : ''); log.push(z);
      try { if (zufall(5) === 0) { k.setze(z); k.taste('tab'); } else { k.setze(z); k.absenden(); } k.sh.prompt(); if (k.sh.cwd.eltern === undefined) throw new Error('Ordner weg'); } catch (e) { assert.fail(log.join('\n') + '\n' + e.stack); }
      if (k.sh.beendet) break;
    }
  }
});

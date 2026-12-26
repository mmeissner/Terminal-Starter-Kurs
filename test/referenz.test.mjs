// Vergleicht das Übungs-Terminal mit der Aufnahme von einem echten Mac (macOS 27.0.1, je eine Aufnahme mit englischer und mit deutscher Spracheinstellung).
// Jede Abweichung braucht hier einen Grund. Neue Abweichungen lassen den Test scheitern.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { vergleiche } = createRequire(import.meta.url)('./vergleich.cjs');
const aufnahme = JSON.parse(readFileSync(new URL('./referenz/macos-27-englisch.json', import.meta.url), 'utf8'));
const GRUND = {
  'andere Übungsdateien oder Programme auf dem Testrechner': ['ls -a', 'ls -l', 'ls -la', 'ls -al', 'ls -lh', 'ls -lah', 'ls -A', 'ls', '/bin/ls', 'ls Documents', 'ls -l Documents', 'ls -ld Documents', 'ls Documents Downloads', 'ls /', 'ls -l /', 'ls /Users', 'ls -l /Users', 'ls ..', 'ls /Applications', 'ls /Volumes', 'ls -l /Volumes', 'ls -ld /Library /Applications /Users/Shared', 'ls -ld /etc/hosts', 'which claude', 'echo $PATH'],
  'andere Spracheinstellung': ['date'],
  'anderes Terminalfenster': ['tty', 'ls -l /dev/ttys000', 'echo Hallo > /dev/ttys000'],
  'die Aufnahme lief ohne Zeileneditor, darum fehlt dort das %': ['echo -n Hallo'],
};
const erlaubt = new Set(Object.values(GRUND).flat());
const r = vergleiche(aufnahme);

test('keine unerklärte Abweichung vom echten Mac', () => {
  const neu = r.filter((x) => x.art === 'anders' && !erlaubt.has(x.cmd));
  assert.deepEqual(neu.map((x) => ({ cmd: x.cmd, mac: x.soll, kurs: x.ist, prompt: x.prompt })), []);
});
test('die Aufnahme wird wirklich verglichen', () => {
  assert.ok(r.length > 240); assert.ok(r.filter((x) => x.art === 'gleich').length >= 180, 'zu wenige gleiche Ausgaben');
});
test('keine überflüssige Ausnahme in der Liste', () => {
  const anders = new Set(r.filter((x) => x.art === 'anders').map((x) => x.cmd));
  assert.deepEqual([...erlaubt].filter((c) => !anders.has(c)), []);
});

const DEUTSCH = {
  'andere Übungsdateien, Programme oder Benutzer auf dem Testrechner': ['echo $PATH', 'ls -a', 'ls -A', 'ls -l', 'ls -la', 'ls -lh', 'ls -lah', 'ls -la Documents', 'ls -l -a -h Desktop', 'ls /', 'ls -l /', 'ls ../', 'ls ../..', 'ls -la ..', 'ls /users', 'ls -a /Users', 'ls /Users/runner', 'cd /Users/runner',
    'ls -l /Volumes', 'ls -la /Volumes', 'ls -la /Applications/Utilities', 'ls -l /etc/hosts', 'ls -ld ~ / /Users /Applications /System /bin', 'which sudo claude'],
  'andere Uhrzeit': ['date', 'Date'],
  'anderes Terminalfenster': ['tty', 'tty extra', 'ls -l $(tty)', 'echo Hallo > /dev/ttys001'],
  'lief auf dem Testrechner in einem fremden Ordner': ['cp Documents/Einkaufsliste.txt /Library', 'cp Documents/Einkaufsliste.txt /etc/liste.txt', 'sudo ls'],
  'dort galt sudo noch vom Befehl davor': ['sudo touch root.txt'],
  'Rückfrage, hier mit Ctrl+C beendet': ['rm /etc/hosts', 'rm /bin/ls', 'sudo rm /bin/ls'],
  'bewusst nicht nachgebildet': ['echo =ls', 'ls -ö'],
};
test('keine unerklärte Abweichung von der deutschen Aufnahme', () => {
  const d = vergleiche(JSON.parse(readFileSync(new URL('./referenz/macos-27-deutsch.json', import.meta.url), 'utf8'))), ok = new Set(Object.values(DEUTSCH).flat());
  const anders = d.filter((x) => x.art === 'anders');
  assert.deepEqual(anders.filter((x) => !ok.has(x.cmd)).map((x) => ({ cmd: x.cmd, mac: x.soll, kurs: x.ist, prompt: x.prompt })), []);
  assert.deepEqual([...ok].filter((c) => !anders.some((x) => x.cmd === c)), [], 'überflüssige Ausnahme');
  assert.ok(d.filter((x) => x.art === 'gleich').length >= 288, 'zu wenige gleiche Ausgaben');
});

test('Standardordner sind wie auf dem Mac vor Löschen und Umbenennen geschützt', () => {
  const K = createRequire(import.meta.url)('./lade.cjs'), k = new K.Konsole({ zeitzone: 'UTC' });
  const sag = (c) => { k.ausgabe = []; k.setze(c); k.absenden(); return k.ausgabe.filter((x) => x.art === 'fehler' || x.art === 'aus').map((x) => x.text).join(''); };
  assert.match(sag('rmdir Documents'), /^rmdir: Documents: Permission denied/);
  assert.match(sag('mv Desktop Neu'), /^mv: rename Desktop to Neu: Permission denied/);
  assert.equal(sag('mkdir meins'), ''); assert.equal(sag('mv meins deins'), ''); assert.equal(sag('rmdir deins'), '');
});

test('Vorschläge mit Tab stehen wie in zsh in Spalten', () => {
  const K = createRequire(import.meta.url)('./lade.cjs'), k = new K.Konsole({ zeitzone: 'UTC' });
  k.setze('cd Do'); k.taste('tab'); assert.equal(k.ausgabe.at(-1).text, 'Documents/  Downloads/\n');
});

test('Datum und Größen wie auf einem deutschen Mac (aufgezeichnet auf macOS 27.0.1)', () => {
  const K = createRequire(import.meta.url)('./lade.cjs');
  const sag = (zeit, ...befehle) => { const k = new K.Konsole({ zeitzone: 'UTC', jetzt: () => zeit }); for (const c of befehle) { k.ausgabe = []; k.setze(c); k.absenden(); } return k.ausgabe.filter((x) => x.art !== 'prompt').map((x) => x.text).join('').trimEnd(); };
  assert.equal(sag(Date.UTC(2026, 11, 26, 15, 28, 6), 'date'), 'Sa. 26 Dez. 2026 15:28:06 UTC');
  ['Fr.  1', 'Sa.  2', 'So.  3', 'Mo.  4', 'Di.  5', 'Mi.  6', 'Do.  7'].forEach((t, i) => assert.equal(sag(Date.UTC(2024, 2, i + 1, 9, 7, 6), 'date'), `${t} März 2024 09:07:06 UTC`));
  ['7 Jan.  2024', '7 Feb.  2024', '7 März  2024', '7 Apr.  2024', '7 Mai   2024', '7 Juni  2024', '7 Juli  2024', '7 Aug.  2024', '7 Sep.  2024', '7 Okt.  2024', '7 Nov.  2024', '7 Dez.  2024'].forEach((t, m) => {
    let zeit = Date.UTC(2024, m, 7, 9, 7); const k = new K.Konsole({ zeitzone: 'UTC', jetzt: () => zeit });
    k.setze('touch alt'); k.absenden(); zeit = Date.UTC(2026, 11, 26); k.ausgabe = []; k.setze('ls -l alt'); k.absenden();
    assert.match(k.ausgabe.at(-1).text, new RegExp(`  0  ${t.replace(/\./g, '\\.')} alt\n$`));
  });
});

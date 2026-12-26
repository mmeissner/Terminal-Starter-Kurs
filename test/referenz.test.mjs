// Vergleicht das Übungs-Terminal mit der Aufnahme von einem echten Mac (macOS 27.0.1, englische Spracheinstellung).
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

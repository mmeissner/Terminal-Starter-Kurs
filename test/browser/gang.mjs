/* Geht den ganzen Kurs in einem echten Browser durch. Der Treiber t liefert:
   oeffne(url), js(funktion, ...werte), tippe(text), taste(name), klick(css), warte(ms), bild(name), handy */
const PFEIL = { '\x03': 'ctrl+c', '\x1b[Z': 'shift+tab', '\x1b': 'esc', '\u2193': 'down', '\r': 'enter' };

export async function gang(t, url, nur) {
  const probleme = []; const pruefe = (ok, was) => { if (!ok) probleme.push(was); return ok; };
  const bis = async (fn, was, ...w) => { for (let i = 0; i < 40; i++) { if (await t.js(fn, ...w)) return true; await t.warte(100); } probleme.push(was); return false; };
  const ruhig = async () => { await t.warte(400); for (let y = null, i = 0; i < 40; i++) { const n = await t.js(() => scrollY); if (n === y) return; y = n; await t.warte(120); } };
  // Tasten, die ein Kursschritt braucht, müssen am Handy ohne Wischen zu sehen sein
  const NAME = { 'ctrl+c': 'Control C', 'shift+tab': 'Umschalttaste und Tab', esc: 'Escape', down: 'Pfeil nach unten', up: 'Pfeil nach oben', tab: 'Tab' }, drueck = t.taste;
  if (t.handy) t = { ...t, taste: async (k) => {
    if (NAME[k]) { const r = await t.js((n) => { const b = document.querySelector(`.t-tasten button[aria-label^="${n}"]`), l = b && b.parentElement; if (!b) return 'fehlt'; l.scrollLeft = 0; return Math.round(b.getBoundingClientRect().right - l.getBoundingClientRect().right); }, NAME[k]); pruefe(r <= 0, `Taste ${NAME[k]} ist ohne Wischen nicht ganz zu sehen: ${r}`); }
    return drueck(k);
  } };
  await t.oeffne(url);
  await t.js(() => { try { localStorage.clear(); } catch (e) { /* egal */ } });
  await t.oeffne(url);
  pruefe(await t.js(() => document.querySelectorAll('.liste li').length === 15), 'Startseite zeigt nicht 15 Lektionen');
  pruefe(await t.js(() => !document.querySelector('.liste li a:not([href^="#lektion/"])')), 'Lektion ohne Link');
  pruefe(await t.js(() => document.getElementById('warnung').hidden), 'Speichern klappt nicht');
  const lektionen = await t.js(() => Kurs.LEKTIONEN.map((l) => ({ id: l.id, aufgaben: Kurs.aufgabenVon(l).map((a) => ({ id: a.id, art: a.art, loesung: a.loesung || null, richtig: a.wahl ? a.wahl.findIndex((w) => w[2]) : null })) })));

  // Die Eingabezeile muss zu dem passen, was gerade läuft: sichtbar in der Shell, mit zwei Linien nur in Claude, weg bei einer Rückfrage
  const zeileStimmt = async (wo) => { const r = await t.js(() => {
    const x = Kurs.jetzt.term, art = x.k.art, h = x.zeile.getBoundingClientRect().height, linie = parseFloat(getComputedStyle(x.zeile).borderTopWidth) > 0;
    if (x.k.sh.beendet) return ''; if (art === 'claude' && x.imDialog()) return h > 2 ? 'Eingabezeile neben einer Rückfrage' : '';
    return h < 14 ? `Eingabezeile ist nicht zu sehen (${art}, ${h}px)` : linie !== (art === 'claude') ? `Linien der Eingabezeile passen nicht (${art})` : '';
  }); pruefe(!r, `${wo}: ${r}`); };

  for (const l of lektionen) {
    if (nur && !nur.includes(l.id)) continue;
    await t.js((id) => { location.hash = '#lektion/' + id; }, l.id);
    if (!(await bis((id) => (Kurs.jetzt || {}).lektion?.id === id, l.id + ': öffnet nicht', l.id))) continue;
    const breit = await t.js(() => document.documentElement.scrollWidth - innerWidth);
    pruefe(breit <= 0, `${l.id}: Seite ist ${breit}px zu breit`);
    let offen = false;
    for (const a of l.aufgaben) {
      if (a.art === 'wahl') {
        if (t.handy && offen) { await t.klick('.pult-zu'); offen = false; }
        await ruhig(); // erst klicken, wenn die Seite nicht mehr zur erledigten Aufgabe rollt
        await t.klick(`#a-${a.id} .wahl button:nth-child(${a.richtig + 1})`);
        if (!t.handy && l.id === 'programme') { // nach einem Klick im Text einfach lostippen
          await t.tippe('x'); pruefe(await t.js(() => document.activeElement.className === 't-feld' && Kurs.jetzt.term.feld.value === 'x'), 'Lostippen landet nicht im Terminal');
          await t.taste('ctrl+c');
        } else if (!t.handy) offen = false;
      } else {
        if (!offen) { await t.klick(t.handy ? '.zum-terminal' : '.t-flaeche'); offen = true; }
        if (l.id === 'claude-start' && a.id === 'start') { // Return auf dem vorgewählten „No, exit“ führt zurück in eine brauchbare Shell
          await t.tippe('claude'); await t.taste('enter'); await t.warte(100); await zeileStimmt('Rückfrage zum Ordner'); await t.taste('enter'); await t.warte(100); await zeileStimmt('nach „No, exit“');
          pruefe(await t.js(() => Kurs.jetzt.term.k.art === 'bereit' || Kurs.jetzt.term.k.art === 'shell' || !Kurs.jetzt.term.k.sh.claude), '„No, exit“ beendet Claude nicht');
        }
        for (const s of a.loesung) {
          const zustand = await t.js(() => ({ art: Kurs.jetzt.term.k.art, dialog: Kurs.jetzt.term.imDialog() }));
          if (s === 'kurs' && zustand.art !== 'passwort') continue;
          if (PFEIL[s]) await t.taste(PFEIL[s]);
          else if (s === '\u2191') { await t.taste('up'); await t.taste('enter'); }
          else if (s[0] === '\t') { await t.tippe(s.slice(1)); await t.taste('tab'); if (s === '\tcd Do') await t.taste('ctrl+c'); else await t.js(() => { const k = Kurs.jetzt.term; k.k.setze(''); k.zeige(); }); }
          else if (zustand.art === 'man' || zustand.dialog) await t.tippe(s);
          else { await t.tippe(s); await t.taste('enter'); }
          await t.warte(30);
        }
        await zeileStimmt(`${l.id}/${a.id}`);
        if (l.id === 'claude-rechte' && a.id === 'manuell') await t.bild('claude-manuell');
      }
      const ok = await bis((l2, id) => Kurs.P.fertig.has(l2 + '/' + id), `${l.id}/${a.id}: nicht erkannt`, l.id, a.id);
      if (t.handy && offen) { const r = await t.js(() => { const s = document.querySelector('.streifen'), k = s.querySelector('.knopf'); return k ? Math.round(k.getBoundingClientRect().bottom - s.getBoundingClientRect().bottom) : 0; }); pruefe(r <= 0, `${l.id}/${a.id}: Knopf für den nächsten Schritt ist ${r}px abgeschnitten`); }
      if (!ok) { await t.bild(`fehler-${l.id}-${a.id}`); await t.js((id) => { const x = Kurs.jetzt; x.lauf.fertig.add(id); x.lauf.aufbauen(); x.term.zeige(); }, a.id); }
    }
    if (t.handy && offen) { await t.bild(l.id + '-terminal'); await t.klick('.pult-zu'); } else await t.bild(l.id);
  }
  if (nur) return probleme;

  // Neu laden: alles noch da
  const vorher = await t.js(() => Kurs.P.fertig.size);
  await t.oeffne(url); await t.warte(300);
  pruefe(await t.js(() => document.querySelectorAll('.liste li.fertig').length) === 15, 'Nach dem Neuladen fehlen Häkchen');
  // Übertragen: Code merken, löschen, über Link und über Code zurückholen
  const code = await t.js(() => Kurs.code.erzeuge(Kurs.P.fertig));
  await t.js(() => Kurs.P.loesche());
  await t.js((c) => { location.hash = '#fortschritt=' + c; }, code); await t.warte(500);
  pruefe(await t.js(() => Kurs.P.fertig.size) === vorher, 'Link überträgt den Fortschritt nicht');
  pruefe(await t.js(() => document.getElementById('d-uebertragen').open), 'Meldung nach dem Übertragen fehlt');
  await t.js(() => { Kurs.P.loesche(); document.getElementById('d-uebertragen').close(); });
  await t.klick('#b-uebertragen'); await t.js((c) => { document.getElementById('code-ein').value = c.toLowerCase().replace(/-/g, ' '); }, code);
  await t.klick('#d-uebertragen form .knopf'); await t.warte(300);
  pruefe(await t.js(() => Kurs.P.fertig.size) === vorher, 'Code überträgt den Fortschritt nicht');
  await t.bild('uebertragen');
  await t.klick('#d-uebertragen .dialog-kopf button');
  await t.klick('#b-spick'); await t.warte(200); pruefe(await t.js(() => document.getElementById('d-spick').open), 'Spickzettel öffnet nicht'); await t.bild('spickzettel');
  await t.klick('#d-spick .dialog-kopf button');
  await t.js(() => { Kurs.P.loesche(); location.hash = ''; });
  return probleme;
}

/* Fortschritt: im Browser speichern, als Code oder Link übertragen. */
(function (K) {
  'use strict';
  const NAME = 'terminal-starter-kurs';
  const ZEICHEN = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // ohne I, L, O, U: leicht abzuschreiben

  /* Feste Reihenfolge aller Aufgaben. Neue Aufgaben nur hinten anhängen, sonst passen alte Codes nicht mehr. */
  K.aufgabenListe = () => K.LEKTIONEN.flatMap((l) => K.aufgabenVon(l).map((a) => l.id + '/' + a.id));

  function pruefsumme(b) { let h = 7; for (const x of b) h = (h * 33 + x) % 1024; return h; }

  K.code = {
    erzeuge(fertig) {
      const l = K.aufgabenListe(), w = [];
      for (let i = 0; i < l.length; i += 5) { let v = 0; for (let j = 0; j < 5; j++) if (fertig.has(l[i + j])) v |= 1 << j; w.push(v); }
      const p = pruefsumme(w);
      const s = [...w, p >> 5, p & 31].map((v) => ZEICHEN[v]).join('');
      return s.match(/.{1,4}/g).join('-');
    },
    lies(text) {
      const s = text.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '');
      const w = [...s].map((c) => ZEICHEN.indexOf(c));
      const l = K.aufgabenListe(), n = Math.ceil(l.length / 5);
      if (w.includes(-1) || w.length !== n + 2) return null;
      const p = pruefsumme(w.slice(0, n));
      if (w[n] !== p >> 5 || w[n + 1] !== (p & 31)) return null;
      const f = new Set();
      l.forEach((id, i) => { if (w[Math.floor(i / 5)] & (1 << (i % 5))) f.add(id); });
      return f;
    },
  };

  class Fortschritt {
    constructor(speicher) {
      this.speicher = speicher; this.fertig = new Set(); this.zuletzt = null; this.sicher = false;
      try {
        const d = this.gespeichert(); this.fertig = new Set(d.fertig); this.zuletzt = d.zuletzt;
        speicher.setItem(NAME + '-probe', '1'); this.sicher = speicher.getItem(NAME + '-probe') === '1'; speicher.removeItem(NAME + '-probe');
      } catch (e) { this.sicher = false; }
    }
    /* Unlesbares zählt als leer und wird beim nächsten Speichern ersetzt */
    gespeichert() {
      const roh = this.speicher.getItem(NAME); let d = null;
      try { d = JSON.parse(roh); } catch (e) { /* beschädigt */ }
      return { fertig: d && Array.isArray(d.fertig) ? d.fertig : [], zuletzt: (d && d.zuletzt) || null };
    }
    sichern() { try { this.speicher.setItem(NAME, JSON.stringify({ fertig: [...this.fertig], zuletzt: this.zuletzt })); this.sicher = true; } catch (e) { this.sicher = false; } }
    /* Ein anderes Fenster kann inzwischen gespeichert haben: nie etwas verlieren */
    abgleichen() { try { for (const x of this.gespeichert().fertig) this.fertig.add(x); } catch (e) { /* nichts zu übernehmen */ } }
    erledige(l, a) { this.abgleichen(); this.fertig.add(l + '/' + a); this.sichern(); }
    von(l) { return new Set(K.aufgabenVon(l).filter((a) => this.fertig.has(l.id + '/' + a.id)).map((a) => a.id)); }
    ganz(l) { return this.von(l).size === K.aufgabenVon(l).length; }
    leere(l) { this.abgleichen(); for (const a of K.aufgabenVon(l)) this.fertig.delete(l.id + '/' + a.id); this.sichern(); }
    alles(l) { this.abgleichen(); for (const a of K.aufgabenVon(l)) this.fertig.add(l.id + '/' + a.id); this.sichern(); }
    uebernimm(set) { this.abgleichen(); let n = 0; for (const x of set) if (!this.fertig.has(x)) { this.fertig.add(x); n++; } this.sichern(); return n; }
    merke(id) { this.abgleichen(); this.zuletzt = id; this.sichern(); }
    loesche() { this.fertig = new Set(); this.zuletzt = null; this.sichern(); }
  }
  K.Fortschritt = Fortschritt;
})(globalThis.Kurs = globalThis.Kurs || {});

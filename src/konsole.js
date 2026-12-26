/* Bedienlogik des Terminals: Tasten, Verlauf, Handbuch, Claude. Ohne Oberfläche, darum gut testbar. */
(function (K) {
  'use strict';
  /* Handys und manche Browser machen aus geraden Zeichen "schöne". Im Terminal wären sie falsch. */
  K.glatt = (s) => s.replace(/[\u201c\u201d\u201e\u201f\u00ab\u00bb]/g, '"').replace(/[\u2018\u2019\u201a\u201b]/g, "'")
    .replace(/\u2014/g, '--').replace(/\u2013/g, '-').replace(/\u2026/g, '...').replace(/\u00a0/g, ' ');

  /* zsh ordnet Vorschläge in Spalten mit zwei Leerzeichen Abstand an */
  function vorschlaege(l, breite) {
    const w = Math.max(...l.map((x) => [...x].length)) + 2, n = Math.max(1, Math.floor((breite + 1) / w)), zeilen = Math.ceil(l.length / n); let t = '';
    for (let z = 0; z < zeilen; z++) { let s = ''; for (let i = z; i < l.length; i += zeilen) s += i + zeilen < l.length ? l[i].padEnd(w) : l[i]; t += s + '\n'; }
    return t;
  }

  class Konsole {
    /* o: { jetzt, zeitzone, breite(), hoehe(), melde(ereignis), neu() } */
    constructor(o) {
      this.o = Object.assign({ breite: () => 80, hoehe: () => 24, melde() {}, neu() {} }, o);
      this.zurueck();
    }
    zurueck() {
      const uhr = this.o.jetzt || (() => Date.now());
      this.fs = new K.Dateisystem(K.START, uhr);
      this.ausgabe = []; this.zeile = ''; this.cursor = 0; this.vi = -1; this.entwurf = ''; this.man = null; this.menue = null;
      this.sh = new K.Shell({
        fs: this.fs, jetzt: uhr, zeitzone: this.o.zeitzone, breite: () => this.o.breite(),
        aus: (t, art) => this.schreib(t, art || 'aus'),
        leeren: () => { this.ausgabe = []; },
        ereignis: (typ, d) => {
          if (typ === 'handbuch') this.man = { name: d.name, zeilen: d.text.replace(/\n+$/, '').split('\n'), pos: 0 };
          this.o.melde(Object.assign({ typ }, d));
        },
      });
    }
    schreib(t, art) {
      const l = this.ausgabe[this.ausgabe.length - 1];
      if (l && l.art === art && art !== 'kurs' && art !== 'prompt') l.text += t; else this.ausgabe.push({ art, text: t });
      if (this.ausgabe.length > 600) this.ausgabe.splice(0, 200);
    }
    /* Steht die Ausgabe am Zeilenanfang? Sonst zeigt zsh ein umgekehrtes % und beginnt neu. */
    zeilenanfang() {
      const l = this.ausgabe[this.ausgabe.length - 1];
      if (l && l.art === 'aus' && l.text && !l.text.endsWith('\n') && this.sh.modus === 'bereit') { this.schreib('%', 'marke'); this.schreib('\n', 'aus'); }
    }
    get art() { return this.man ? 'man' : this.sh.modus === 'claude' ? 'claude' : this.sh.modus; }
    get verdeckt() { return this.sh.modus === 'passwort'; }

    setze(text, cursor) { this.zeile = text; this.cursor = cursor === undefined ? text.length : cursor; }
    /* Aus dem Eingabefeld übernommen */
    getippt(text, cursor) { const g = K.glatt(text); this.setze(g, Math.min(g.length, cursor + (g.length - text.length))); this.menue = null; }

    absenden() {
      if (this.man) return this.taste('enter');
      const z = this.zeile; this.setze(''); this.vi = -1; this.menue = null;
      if (this.sh.modus === 'claude') {
        const c = this.sh.claude;
        if (c.dialog && !z) c.taste('enter'); else if (c.dialog && /^[1-9]$/.test(z.trim())) c.taste(z.trim()); else c.sende(z);
        this.zeilenanfang(); return this.o.neu();
      }
      const verdeckt = this.verdeckt;
      if (!verdeckt) this.schreib(this.sh.prompt() + z + '\n', this.sh.modus === 'eingabe' ? 'aus' : 'prompt');
      this.sh.eingabe(z);
      this.zeilenanfang();
      this.o.neu();
    }

    /* Tasten: up down left… tab shift+tab enter esc ctrl+c ctrl+d ctrl+l ctrl+a ctrl+e ctrl+u leer q. Ergebnis: true, wenn verarbeitet. */
    taste(k) {
      const r = this._taste(k);
      if (r) this.o.neu();
      return r;
    }
    _taste(k) {
      if (this.man) return this._man(k);
      const sh = this.sh;
      if (sh.modus === 'claude') {
        if (k === 'enter') { this.absenden(); return true; }
        const c = sh.claude;
        if (k === 'ctrl+c' && this.zeile && !c.dialog) { this.setze(''); return true; }
        if (c.dialog ? ['up', 'down', 'esc', 'shift+tab', 'ctrl+c', 'ctrl+d'].includes(k) || (/^[1-9]$/.test(k) && c.dialog.nummern) : ['shift+tab', 'ctrl+c', 'ctrl+d', 'esc'].includes(k)) {
          c.taste(k); this.zeilenanfang(); return true;
        }
        return k === 'tab' || k === 'up' || k === 'down';
      }
      if (k === 'enter') { this.absenden(); return true; }
      if (k === 'ctrl+c') {
        const war = sh.modus;
        this.schreib((war === 'bereit' || war === 'fortsetzung' ? sh.prompt() + this.zeile : (war === 'passwort' ? '' : this.zeile + '^C')) + '\n', war === 'bereit' || war === 'fortsetzung' ? 'prompt' : 'aus');
        this.setze(''); this.vi = -1; this.menue = null; sh.abbruch(); return true;
      }
      if (k === 'ctrl+d') {
        if (this.zeile) return true;
        if (sh.modus === 'eingabe') { sh.ende(); this.zeilenanfang(); return true; }
        if (sh.modus === 'bereit') { this.schreib(sh.prompt(), 'prompt'); sh.starte('exit', [], () => {}); }
        return true;
      }
      if (k === 'ctrl+l') { if (sh.modus === 'bereit') this.ausgabe = []; return true; }
      if (k === 'ctrl+a') { this.cursor = 0; return true; }
      if (k === 'ctrl+e') { this.cursor = this.zeile.length; return true; }
      if (k === 'ctrl+u') { this.setze(''); return true; }
      if (k === 'up' || k === 'down') {
        if (sh.modus !== 'bereit') return true;
        const v = sh.verlauf;
        if (k === 'up') {
          if (!v.length) return true;
          if (this.vi < 0) { this.entwurf = this.zeile; this.vi = v.length; }
          if (this.vi > 0) this.vi--;
          this.setze(v[this.vi]);
          this.o.melde({ typ: 'verlauf' });
        } else if (this.vi >= 0) {
          this.vi++;
          if (this.vi >= v.length) { this.vi = -1; this.setze(this.entwurf); } else this.setze(v[this.vi]);
        }
        this.menue = null;
        return true;
      }
      if (k === 'tab') { if (sh.modus === 'bereit') this._tab(); return true; }
      return k === 'shift+tab' || k === 'esc';
    }
    _tab() {
      const sh = this.sh;
      if (this.menue) { // nach der Liste springt jeder weitere Druck zum nächsten Vorschlag
        const m = this.menue; m.i = (m.i + 1) % m.werte.length;
        this.setze(m.werte[m.i].text, m.werte[m.i].cursor); return;
      }
      const r = sh.tab(this.zeile, this.cursor);
      if (r.tabulator) return;
      if (r.text !== undefined) { this.setze(r.text, r.cursor); }
      if (r.liste) {
        this.schreib(sh.prompt() + this.zeile + '\n', 'prompt');
        this.schreib(vorschlaege(r.liste, sh.breite()), 'aus');
        this.menue = { werte: r.werte, i: -1 };
      }
      this.o.melde({ typ: 'tab', ergaenzt: r.text !== undefined, liste: r.liste });
    }
    _man(k) {
      const m = this.man, h = Math.max(4, this.o.hoehe() - 1), max = Math.max(0, m.zeilen.length - h);
      if (k === 'q' || k === 'Q' || k === 'ctrl+c') { this.man = null; this.o.melde({ typ: 'handbuchZu', name: m.name }); return true; }
      if (k === ' ' || k === 'leer') m.pos = Math.min(max, m.pos + h);
      else if (k === 'down' || k === 'enter') m.pos = Math.min(max, m.pos + 1);
      else if (k === 'up') m.pos = Math.max(0, m.pos - 1);
      else if (k === 'b') m.pos = Math.max(0, m.pos - h);
      return true;
    }

    /* Für Tests und zum Wiederherstellen: spielt einen Lösungsschritt ab */
    spiele(s) {
      if (s === K.PASSWORT && this.sh.modus !== 'passwort') return; // sudo merkt sich das Passwort eine Weile
      if (s === '\x03') this.taste('ctrl+c');
      else if (s === '\x1b[Z') this.taste('shift+tab');
      else if (s === '\x1b') this.taste('esc');
      else if (s === '\u2193') this.taste('down');
      else if (s === '\r') this.taste('enter');
      else if (s === '\u2191') { this.taste('up'); this.taste('enter'); }
      else if (s[0] === '\t') { this.setze(s.slice(1)); this.taste('tab'); if (!this.menue) this.taste('ctrl+u'); else { this.taste('ctrl+c'); } }
      else if (this.man) this.taste(s);
      else { this.setze(s); this.absenden(); }
    }
  }
  K.Konsole = Konsole;

  /* ---------- Eine Lektion durchführen ---------- */
  class Lauf {
    constructor(lektion, konsole, o) {
      this.l = lektion; this.k = konsole; this.o = Object.assign({ erledigt() {} }, o);
      this.fertig = new Set(o && o.fertig); this.merk = {}; this.stumm = false;
      this.vorher = konsole.sh.pwd;
    }
    /* Ausgangslage: frischer Übungs-Mac, danach die Lösungen der schon erledigten Aufgaben */
    aufbauen() {
      this.stumm = true; this.k.zurueck(); this.merk = {};
      if (this.l.vor) this.l.vor(this.k.sh);
      for (const a of K.aufgabenVon(this.l)) if (a.art === 'aufgabe' && this.fertig.has(a.id)) for (const s of a.loesung) this.k.spiele(s);
      const k = this.k;
      if (k.man) k.taste('q');
      if (k.sh.modus !== 'bereit' && k.sh.modus !== 'claude') k.taste('ctrl+c');
      k.ausgabe = []; k.setze(''); k.menue = null; if (this.l.vor && !this.fertig.size) k.sh.verlauf = [];
      this.vorher = k.sh.pwd; this.merk = {}; this.stumm = false;
    }
    aktuelle() { return K.aufgabenVon(this.l).find((a) => !this.fertig.has(a.id)) || null; }
    ereignis(e) {
      if (this.stumm) return;
      const sh = this.k.sh;
      const a = K.aufgabenVon(this.l).find((x) => x.art === 'aufgabe' && !this.fertig.has(x.id));
      if (a) {
        const m = (this.merk[a.id] = this.merk[a.id] || {});
        let ok = false;
        try { ok = a.pruefe(e, sh, m, this.vorher); } catch (x) { ok = false; }
        if (ok) { this.fertig.add(a.id); this.o.erledigt(a); }
      }
      this.vorher = sh.pwd;
    }
    waehle(id, i) {
      const a = this.l.inhalt.find((x) => x.id === id), w = a.wahl[i];
      const richtig = !!w[2];
      if (richtig && !this.fertig.has(id)) { this.fertig.add(id); this.o.erledigt(a); }
      return { richtig, text: w[1] };
    }
  }
  K.Lauf = Lauf;
})(globalThis.Kurs = globalThis.Kurs || {});

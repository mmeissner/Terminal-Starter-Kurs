/* Die Shell: zerlegt Eingaben wie zsh, verwaltet Ordner, Verlauf und Tab-Taste. */
(function (K) {
  'use strict';

  /* ---------- Eingabe zerlegen ---------- */
  /* Ergebnis: {befehle:[{woerter:[{t, glob, roh}], umleitung, danach}]} oder {offen:'quote>'} oder {fehler} oder {kurs} */
  function zerlege(zeile, sh) {
    const befehle = [];
    let akt = { woerter: [], umleitung: null, danach: ';' };
    let wort = null, ziel = null;
    const z = [...zeile];
    let i = 0;
    const neu = () => (wort = wort || { t: '', glob: false, muster: '', roh: '', zitiert: false });
    const plus = (s, wild) => { neu(); wort.t += s; wort.muster += wild ? s : s.replace(/[*?\[\]\\]/g, '\\$&'); if (wild) wort.glob = true; };
    const wortEnde = () => {
      if (!wort) return;
      if (ziel) { akt.umleitung = { art: ziel, wort }; ziel = null; } else akt.woerter.push(wort);
      wort = null;
    };
    const variable = () => { // z[i] === '$'
      let j = i + 1;
      if (z[j] === '(') {
        const ende = z.indexOf(')', j);
        const innen = ende < 0 ? '' : z.slice(j + 1, ende).join('').trim();
        const wert = sh.ersetzung(innen);
        if (wert === null) return { kurs: 'syntax:$( )' };
        i = ende + 1; return { s: wert };
      }
      const klammer = z[j] === '{'; if (klammer) j++;
      let n = '';
      while (j < z.length && /[A-Za-z0-9_]/.test(z[j])) n += z[j++];
      if (klammer) { if (z[j] !== '}') return { kurs: 'syntax:${ }' }; j++; }
      if (!n) { if (klammer) return { kurs: 'syntax:${ }' }; if (/[?$!#@*-]/.test(z[i + 1] || '')) return { kurs: 'syntax:$' + z[i + 1] }; i++; return { s: '$' }; }
      i = j; return { s: sh.variable(n) };
    };
    while (i < z.length) {
      const c = z[i];
      if (c === ' ' || c === '\t' || c === '\u00a0') { wortEnde(); i++; continue; }
      if (c === '\n') { wortEnde(); if (akt.woerter.length || akt.umleitung) { befehle.push(akt); akt = { woerter: [], umleitung: null, danach: ';' }; } i++; continue; }
      if (c === '\\') {
        if (i + 1 >= z.length) return { offen: '>' };
        if (z[i + 1] === '\n') { i += 2; continue; }
        plus(z[i + 1]); wort.zitiert = true; i += 2; continue;
      }
      if (c === "'") {
        const e = z.indexOf("'", i + 1);
        if (e < 0) return { offen: 'quote>' };
        plus(z.slice(i + 1, e).join('')); wort.zitiert = true; i = e + 1; continue;
      }
      if (c === '"') {
        i++; neu(); wort.zitiert = true;
        let zu = false;
        while (i < z.length) {
          if (z[i] === '"') { zu = true; i++; break; }
          if (z[i] === '\\' && '"\\$`'.includes(z[i + 1])) { plus(z[i + 1]); i += 2; continue; }
          if (z[i] === '`') return { kurs: 'syntax:`' };
          if (z[i] === '$') { const v = variable(); if (v.kurs) return v; plus(v.s); continue; }
          plus(z[i++]);
        }
        if (!zu) return { offen: 'dquote>' };
        continue;
      }
      if (c === '$') { const v = variable(); if (v.kurs) return v; if (v.s !== '') plus(v.s); continue; }
      if (c === ';') {
        wortEnde();
        if (!akt.woerter.length && !akt.umleitung) return { fehler: 'zsh: parse error near `;' + (z[i + 1] === ';' ? ';' : '') + "'" };
        akt.danach = ';'; befehle.push(akt); akt = { woerter: [], umleitung: null, danach: ';' }; i++; continue;
      }
      if (c === '&' && z[i + 1] === '&') {
        wortEnde();
        if (!akt.woerter.length) return { fehler: "zsh: parse error near `&&'" };
        akt.danach = '&&'; befehle.push(akt); akt = { woerter: [], umleitung: null, danach: ';' }; i += 2; continue;
      }
      if (c === '|') return { kurs: 'syntax:|' };
      if (c === '&') return { kurs: 'syntax:&' };
      if (c === '<') return { kurs: 'syntax:<' };
      if (c === '`') return { kurs: 'syntax:`' };
      if (c === '(' || c === ')') return { kurs: 'syntax:( )' };
      if (c === '{' && z.indexOf('}', i) > 0) return { kurs: 'syntax:{ }' };
      if (c === '>') {
        if (wort && /^\d$/.test(wort.roh) && !wort.zitiert) return { kurs: 'syntax:' + wort.roh + '>' };
        wortEnde();
        if (akt.umleitung) return { kurs: 'syntax:> >' };
        if (z[i + 1] === '>') { ziel = '>>'; i += 2; } else { ziel = '>'; i++; }
        if (z[i] === '&' || z[i] === '|' || z[i] === '(') return { kurs: 'syntax:>' + z[i] };
        continue;
      }
      if (c === '~' && !wort) {
        let j = i + 1, n = '';
        while (j < z.length && !/[\s\/;&|<>]/.test(z[j])) n += z[j++];
        if (n === '' || n === K.USER) { plus(K.HOME); wort.roh = '~'; i = j; continue; }
        if (n === 'root') { plus('/var/root'); i = j; continue; }
        if (/^[A-Za-z][\w-]*$/.test(n)) return { fehler: 'zsh: no such user or named directory: ' + n };
        if (n === '+' || n === '-') return { kurs: 'syntax:~' + n };
      }
      if (c === '*' || c === '?') { plus(c, true); wort.roh += c; i++; continue; }
      if (c === '[' && z.indexOf(']', i) > 0) return { kurs: 'syntax:[ ]' };
      plus(c); wort.roh += c; i++;
    }
    wortEnde();
    if (ziel) return { fehler: "zsh: parse error near `\\n'" };
    if (akt.woerter.length || akt.umleitung) befehle.push(akt);
    return { befehle };
  }

  function musterRegex(m) {
    let r = '';
    for (let i = 0; i < m.length; i++) {
      if (m[i] === '\\') r += m[++i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      else if (m[i] === '*') r += '[^/]*';
      else if (m[i] === '?') r += '[^/]';
      else r += m[i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }
    return new RegExp('^' + r + '$', 'su');
  }

  class Shell {
    /* o: { fs, jetzt, breite(), aus(text, art), leeren(), ereignis(typ, daten), zeitzone } */
    constructor(o) {
      Object.assign(this, { breite: () => 80, aus() {}, leeren() {}, ereignis() {}, zeitzone: undefined }, o);
      this.jetzt = o.jetzt || (() => Date.now());
      this.verlauf = [];
      this.neustart();
    }
    neustart() {
      this.pwd = K.HOME; this.alt = K.HOME;
      this.cwd = this.fs.suche(K.HOME, this.fs.wurzel).k;
      this.root = false; this.sudoBis = 0; this.status = 0;
      this.modus = 'bereit'; this.puffer = ''; this.offen = ''; this.warte = null; this.beendet = false;
    }

    kurz(p) { return p === K.HOME ? '~' : p.startsWith(K.HOME + '/') ? '~' + p.slice(K.HOME.length) : p; }
    prompt() {
      if (this.modus === 'fortsetzung') return this.offen + ' ';
      if (this.modus !== 'bereit') return '';
      const k = this.kurz(this.pwd);
      const teile = k.split('/').filter(Boolean);
      const kurz = k === '/' ? '/' : k === '~' ? '~' : teile.length === 1 ? k : teile[teile.length - 1];
      return `${K.USER}@${K.RECHNER} ${kurz} % `;
    }
    variable(n) {
      const v = { HOME: K.HOME, USER: K.USER, LOGNAME: K.USER, SHELL: '/bin/zsh', PWD: this.pwd, OLDPWD: this.alt, PATH: K.PATH, LANG: 'de_DE.UTF-8', TERM: 'xterm-256color' };
      return n in v ? v[n] : '';
    }
    ersetzung(s) { return { tty: K.TTY, whoami: K.USER, pwd: this.pwd }[s] ?? null; }

    suche(p, o) {
      const r = this.fs.suche(p, this.cwd, Object.assign({ root: this.root }, o));
      if (r.bei && this.fs.istAuszug(r.bei)) this.luecke = p.split('/').filter(Boolean).pop();
      return r;
    }
    /* Der Mac hätte hier vielleicht etwas gefunden: ehrlich dazusagen */
    nachtrag() { if (this.luecke && this.fehlt) this.kurs(K.TEXT.luecke(this.luecke)); this.luecke = null; this.fehlt = false; }

    /* Eine Zeile wurde mit Return abgeschickt. */
    eingabe(zeile) {
      if (this.beendet) return;
      if (this.modus === 'passwort' || this.modus === 'eingabe') { const w = this.warte; this.modus = 'bereit'; this.warte = null; w(zeile); this.fertig(); return; }
      const voll = this.puffer ? this.puffer + '\n' + zeile : zeile;
      const e = zerlege(voll, this);
      if (e.offen) { this.puffer = voll; this.offen = e.offen; this.modus = 'fortsetzung'; return; }
      this.puffer = ''; this.modus = 'bereit';
      if (voll.trim()) { if (this.verlauf[this.verlauf.length - 1] !== voll) this.verlauf.push(voll); if (this.verlauf.length > 300) this.verlauf.shift(); }
      if (e.fehler) { this.aus(e.fehler + '\n'); this.status = 1; this.ereignis('befehl', { zeile: voll, name: '', args: [], status: 1 }); return; }
      if (e.kurs) { this.kurs(K.syntaxHinweis(e.kurs.slice(7))); this.status = 1; this.ereignis('befehl', { zeile: voll, name: '', args: [], status: 1, kurs: true }); return; }
      this.schlange = e.befehle; this.zeile = voll;
      this.weiter();
    }
    weiter() {
      while (this.schlange && this.schlange.length && this.modus === 'bereit' && !this.beendet) {
        const b = this.schlange.shift();
        this.fuehreAus(b);
        if (b.danach === '&&' && this.status !== 0) {
          while (this.schlange.length && this.schlange[0].danach === '&&') this.schlange.shift();
          this.schlange.shift();
        }
      }
    }
    fertig() { if (this.modus === 'bereit') this.weiter(); }

    /* Ctrl+C */
    abbruch() {
      const war = this.modus;
      this.modus = 'bereit'; this.puffer = ''; this.warte = null; this.schlange = [];
      this.root = false; this.status = 130;
      this.ereignis('abbruch', { modus: war });
      return war;
    }
    /* Ctrl+D */
    ende() {
      if (this.modus === 'eingabe') { this.modus = 'bereit'; this.warte = null; this.fertig(); return true; }
      return false;
    }

    kurs(text) { this.aus(text + '\n', 'kurs'); }

    entfalte(w) {
      if (!w.glob) return { liste: [w.t] };
      const abs = w.muster[0] === '/';
      const teile = w.muster.split('/').filter((t) => t !== '');
      let stand = [{ k: abs ? this.fs.wurzel : this.cwd, p: abs ? '/' : '' }];
      teile.forEach((t, i) => {
        const wild = /(^|[^\\])[*?]/.test(t);
        const naechste = [];
        for (const s of stand) {
          if (s.k.typ !== 'd') continue;
          if (!wild) {
            const n = t.replace(/\\(.)/g, '$1');
            const r = this.fs.suche(n, s.k, { root: this.root });
            if (r.k) naechste.push({ k: r.k, p: s.p + n + (i < teile.length - 1 ? '/' : '') });
          } else if (this.fs.darf(s.k, 'r', this.root)) {
            const re = musterRegex(t);
            const namen = [...s.k.kinder.values()].map((x) => x.name).filter((n) => (n[0] !== '.' || t[0] === '.') && re.test(n));
            for (const n of namen.sort(K.vergleicheNamen)) {
              const r = this.fs.suche(n, s.k, { root: this.root });
              if (r.k) naechste.push({ k: r.k, p: s.p + n + (i < teile.length - 1 ? '/' : '') });
            }
          }
        }
        stand = naechste;
      });
      if (!stand.length) return { fehler: 'zsh: no matches found: ' + w.t };
      return { liste: stand.map((s) => s.p) };
    }

    fuehreAus(b) {
      const args = [];
      for (const w of b.woerter) {
        const e = this.entfalte(w);
        if (e.fehler) { this.aus(e.fehler + '\n'); this.status = 1; this.melde('', [], b); return; }
        args.push(...e.liste);
      }
      let schreiber = null;
      if (b.umleitung) {
        const e = this.entfalte(b.umleitung.wort);
        const pfad = e.liste ? e.liste[0] : b.umleitung.wort.t;
        schreiber = this.oeffne(pfad, b.umleitung.art);
        if (!schreiber) { this.status = 1; this.melde(args[0] || '', args.slice(1), b); return; }
        if (!args.length) { this.status = 0; schreiber.zu(); this.melde('', [], b); return; }
      }
      const name = args.shift();
      this.umgeleitet = !!schreiber;
      const raus = schreiber ? (t) => schreiber.schreibe(t) : (t) => this.aus(t);
      this.luecke = null; this.fehlt = false;
      this.status = this.starte(name, args, raus, b.woerter[0]) | 0;
      this.nachtrag();
      if (schreiber) schreiber.zu();
      this.umgeleitet = false;
      this.melde(name, args, b, schreiber && schreiber.pfad);
    }
    melde(name, args, b, ziel) {
      this.ereignis('befehl', { zeile: this.zeile, name: name.toLowerCase(), args, status: this.status, umleitung: b.umleitung && b.umleitung.art, ziel, gewartet: this.modus !== 'bereit' });
    }

    oeffne(pfad, art) {
      const text = { ENOENT: 'no such file or directory', ENOTDIR: 'not a directory', EACCES: 'permission denied', EROFS: 'read-only file system', EISDIR: 'is a directory' };
      const raus = (f) => { this.aus(`zsh: ${text[f]}: ${pfad}\n`); return null; };
      const r = this.fs.suche(pfad, this.cwd, {});
      let k = r.k;
      if (k) {
        if (k.typ === 'd') return raus('EISDIR');
        if (k.nurLesen && k.typ === '-') return raus('EROFS');
        if (!this.fs.darf(k, 'w', false)) return raus('EACCES');
      } else {
        if (r.fehler !== 'ENOENT') return raus(r.fehler);
        const n = this.fs.neu('-', pfad, this.cwd, false);
        if (n.fehler) return raus(n.fehler);
        k = n.k;
      }
      if (k.typ === 'c' || k.typ === 'b') {
        return { pfad: this.fs.pfad(k), schreibe: (t) => { if (k.geraet === 'tty') this.aus(t); }, zu() {} };
      }
      let inhalt = art === '>>' ? (k.text || '') : '';
      return { pfad: this.fs.pfad(k), schreibe: (t) => { inhalt += t; }, zu: () => { k.text = inhalt; k.groesse = undefined; k.zeit = this.jetzt(); } };
    }

    /* Startet einen Befehl und liefert den Rückgabewert (0 = in Ordnung). */
    starte(name, args, raus, wort) {
      if (name === undefined || (name === '' && !(wort && wort.zitiert))) return 0;
      const fehler = (t) => { if (/no such file or directory/i.test(t)) this.fehlt = true; this.aus(t); };
      if (name.includes('/')) {
        const r = this.suche(name);
        if (r.fehler) { fehler(`zsh: ${{ ENOENT: 'no such file or directory', ENOTDIR: 'not a directory', EACCES: 'permission denied' }[r.fehler]}: ${name}\n`); return r.fehler === 'EACCES' ? 126 : 127; }
        const p = this.fs.pfad(r.k), kurz = p.split('/').pop();
        if ((K.PROGRAMME[kurz] === p || K.DOPPELT[kurz] === p) && K.befehle[kurz]) return K.befehle[kurz](this, args, raus, fehler);
        if (r.k.typ === '-' && this.fs.darf(r.k, 'x', this.root)) { this.kurs(K.unbekannt(kurz)); return 126; }
        fehler(`zsh: permission denied: ${name}\n`); return 126;
      }
      if (name === '..' || name === '.') {
        if (name === '..') { fehler('zsh: permission denied: ..\n'); return 126; }
        this.kurs(K.unbekannt('.')); return 1;
      }
      const klein = name.toLowerCase();
      const eingebaut = K.EINGEBAUT.includes(name);
      const treffer = eingebaut ? name : K.PROGRAMME[klein] || K.DOPPELT[klein] ? klein : null;
      if (treffer && K.befehle[treffer]) {
        if (klein === 'whoami' && name !== 'whoami') { this.kurs(K.TEXT.grossklein(name, 'whoami')); return 1; }
        return K.befehle[treffer](this, args, raus, fehler);
      }
      if (klein === 'cd' || klein === 'exit') { this.kurs(K.TEXT.grossklein(name, klein)); return 1; }
      if (K.istEchterBefehl(name)) { this.kurs(K.unbekannt(name)); return 1; }
      fehler(`zsh: command not found: ${name}\n`);
      return 127;
    }

    /* ---------- Tab-Taste ---------- */
    /* liefert {text, cursor} und/oder {liste:[...]} */
    tab(text, cursor) {
      const links = text.slice(0, cursor), rechts = text.slice(cursor);
      // letztes Wort finden, Anführungszeichen und \ beachten
      let start = 0, q = '', roh = '';
      for (let i = 0; i < links.length; i++) {
        const c = links[i];
        if (q) { if (c === q) q = ''; else roh += c; continue; }
        if (c === '\\') { roh += links[++i] || ''; continue; }
        if (c === '"' || c === "'") { q = c; continue; }
        if (/[\s;&|>]/.test(c)) { start = i + 1; roh = ''; continue; }
        roh += c;
      }
      const vorne = links.slice(0, start).trimEnd();
      const befehl = vorne === '' || /(;|&&|\|)$/.test(vorne) || vorne === 'sudo';
      const zitat = links[start] === '"' || links[start] === "'" ? links[start] : '';
      let such = roh, basis = '', ordner = this.cwd, namen = [];
      if (befehl && !roh.includes('/') && roh !== '' && roh[0] !== '~') {
        const alle = new Set([...Object.keys(K.PROGRAMME), ...K.EINGEBAUT, ...K.ECHTE_BEFEHLE]);
        namen = [...alle].filter((n) => n.startsWith(roh)).map((n) => ({ n, d: false }));
      } else {
        if (roh === '' && befehl) return { nichts: true, tabulator: true };
        const i = roh.lastIndexOf('/');
        basis = i < 0 ? '' : roh.slice(0, i + 1); such = roh.slice(i + 1);
        if (roh === '~') { return { text: text.slice(0, start) + '~/' + rechts, cursor: start + 2 }; }
        if (basis) {
          const p = basis[0] === '~' ? K.HOME + basis.slice(1) : basis;
          const r = this.fs.suche(p, this.cwd, {});
          if (!r.k || r.k.typ !== 'd' || !this.fs.darf(r.k, 'r')) return { nichts: true };
          ordner = r.k;
        }
        const nurOrdner = /(^|[;&|]\s*)(cd|rmdir)$/.test(vorne);
        namen = [...ordner.kinder.values()].filter((k) => k.name.startsWith(such) && (k.name[0] !== '.' || such[0] === '.'))
          .map((k) => { const z = k.typ === 'l' ? this.fs.suche(k.name, ordner, {}).k : k; return { n: k.name, d: !!z && z.typ === 'd', l: k.typ === 'l' }; });
        if (nurOrdner) namen = namen.filter((x) => x.d);
      }
      namen.sort((a, b) => K.vergleicheNamen(a.n, b.n));
      if (!namen.length) return { nichts: true };
      const maske = (s) => zitat ? s : s.replace(/[\s'"\\()&;|<>*?$`!#\[\]{}]/g, '\\$&');
      const setze = (s, ende) => { const w = zitat + maske(basis).replace(/^\\~/, '~') + maske(s) + ende; return { text: text.slice(0, start) + w + rechts, cursor: start + w.length }; };
      if (namen.length === 1) return setze(namen[0].n, namen[0].d ? '/' : zitat + ' ');
      let gem = namen[0].n;
      for (const x of namen) while (!x.n.startsWith(gem)) gem = gem.slice(0, -1);
      const liste = namen.map((x) => x.n + (x.d ? '/' : ''));
      if (gem.length > such.length) return Object.assign(setze(gem, ''), { mehrdeutig: true });
      return { liste, werte: namen.map((x) => setze(x.n, x.d ? '/' : '')) };
    }
  }

  K.zerlege = zerlege;
  K.Shell = Shell;
})(globalThis.Kurs = globalThis.Kurs || {});

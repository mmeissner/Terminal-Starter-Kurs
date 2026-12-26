/* Virtuelles Dateisystem. Verhält sich wie APFS auf dem Mac: Groß- und
   Kleinschreibung bleibt erhalten, spielt beim Suchen aber keine Rolle. */
(function (K) {
  'use strict';

  const USER = 'alex', HOME = '/Users/alex';
  const SYSZEIT = Date.UTC(2026, 8, 24, 7, 10);
  let nr = 0;

  function knoten(typ, o) {
    return Object.assign({
      typ, id: ++nr, name: '', eltern: null,
      besitzer: USER, gruppe: 'staff', rechte: typ === 'd' ? '755' : '644',
      zeit: SYSZEIT, plus: false, at: false,
      kinder: typ === 'd' ? new Map() : null,
      text: typ === '-' ? '' : undefined, groesse: undefined, ziel: undefined, geraet: undefined,
      nurLesen: false,
    }, o || {});
  }
  const schluessel = (n) => n.normalize('NFC').toLowerCase();

  class Dateisystem {
    constructor(start, jetzt) {
      this.uhr = jetzt || (() => Date.now());
      this.wurzel = knoten('d', { besitzer: 'root', gruppe: 'wheel', nurLesen: true });
      this.wurzel.eltern = this.wurzel;
      this.aufbauen(start);
    }

    /* ---------- Grundlagen ---------- */
    kind(ordner, name) { return ordner.kinder.get(schluessel(name)); }
    haenge(ordner, name, k) {
      k.name = name; k.eltern = ordner; ordner.kinder.set(schluessel(name), k); return k;
    }
    loese(k) { k.eltern.kinder.delete(schluessel(k.name)); k.eltern.zeit = this.uhr(); }

    pfad(k) {
      const t = [];
      while (k.eltern !== k) { t.unshift(k.name); k = k.eltern; }
      return '/' + t.join('/');
    }

    /* Darf der Benutzer das? was: r, w oder x */
    darf(k, was, root) {
      if (root) return true;
      const st = K.GRUPPEN.includes(k.gruppe);
      const z = +k.rechte.slice(-3)[k.besitzer === USER ? 0 : st ? 1 : 2];
      return !!(z & { r: 4, w: 2, x: 1 }[was]);
    }

    /* Sucht einen Pfad. Ergebnis: {k} oder {fehler}. folge=false: letzten Link nicht auflösen. */
    suche(pfad, cwd, o) {
      o = Object.assign({ folge: true, root: false, tiefe: 0 }, o);
      if (pfad === '') return { fehler: 'ENOENT' };
      if (o.tiefe > 20) return { fehler: 'ELOOP' };
      let k = pfad[0] === '/' ? this.wurzel : cwd;
      const teile = pfad.split('/').filter((t) => t !== '');
      const amEnde = pfad.endsWith('/');
      for (let i = 0; i < teile.length; i++) {
        if (k.typ !== 'd') return { fehler: 'ENOTDIR' };
        if (!this.darf(k, 'x', o.root)) return { fehler: 'EACCES' };
        const t = teile[i];
        if (t === '.') continue;
        if (t === '..') { k = k.eltern; continue; }
        const n = this.kind(k, t);
        if (!n) return { fehler: 'ENOENT', bei: k };
        const letzter = i === teile.length - 1;
        if (n.typ === 'l' && (!letzter || o.folge || amEnde)) {
          const r = this.suche(n.ziel, k, { root: o.root, tiefe: o.tiefe + 1 });
          if (r.fehler) return r;
          k = r.k;
        } else k = n;
      }
      if (amEnde && k.typ !== 'd') return { fehler: 'ENOTDIR' };
      return { k };
    }

    /* Ordner, die der Kurs nur in Auszügen nachbildet. Dort darf "fehlt" oder "leer" nicht unkommentiert stehen bleiben. */
    istAuszug(k) {
      const p = this.pfad(k);
      if (/^\/System\/Applications(\/Utilities(\/Terminal\.app(\/Contents(\/MacOS)?)?)?)?$/.test(p)) return false;
      return /^\/(sbin|dev|opt|cores|Library|private\/(etc|var|tmp)|usr\/[^/]+|System\/[^/]+)(\/|$)/.test(p) && !/^\/usr\/local\/bin/.test(p) || /\.app\/Contents/.test(p) || p.startsWith(K.HOME + '/Library');
    }

    /* Ordner und Name für etwas, das neu angelegt werden soll */
    ort(pfad, cwd, root) {
      const p = pfad.replace(/\/+$/, '');
      const i = p.lastIndexOf('/');
      const name = p.slice(i + 1);
      const r = i < 0 ? { k: cwd } : this.suche(p.slice(0, i) || '/', cwd, { root });
      if (r.fehler) return r;
      if (r.k.typ !== 'd') return { fehler: 'ENOTDIR' };
      return { ordner: r.k, name };
    }

    schreibschutz(ordner, root) {
      if (ordner.nurLesen) return 'EROFS';
      if (!this.darf(ordner, 'w', root) || !this.darf(ordner, 'x', root)) return 'EACCES';
      return null;
    }

    neu(typ, pfad, cwd, root, o) {
      const r = this.ort(pfad, cwd, root);
      if (r.fehler) return r;
      const f = this.schreibschutz(r.ordner, root);
      if (f) return { fehler: f };
      const k = knoten(typ, Object.assign({
        zeit: this.uhr(), besitzer: root ? 'root' : USER,
        gruppe: r.ordner.gruppe, nurLesen: false,
      }, o));
      this.haenge(r.ordner, r.name, k);
      r.ordner.zeit = this.uhr();
      return { k, neu: true };
    }

    /* Schreibtisch, Dokumente und andere Standardordner lassen sich auf dem Mac nicht löschen oder umbenennen (das + in ls -l) */
    geschuetzt(k) { return k.plus && this.pfad(k.eltern) === K.HOME; }

    /* Darf man k aus seinem Ordner entfernen? (Sticky-Bit wird beachtet) */
    entfernbar(k, root) {
      if (!root && this.geschuetzt(k)) return 'EACCES';
      const f = this.schreibschutz(k.eltern, root);
      if (f) return f;
      if (!root && k.eltern.rechte.length === 4 && k.besitzer !== USER && k.eltern.besitzer !== USER) return 'EACCES';
      return null;
    }

    kopiere(k, ordner, name, root) {
      const n = knoten(k.typ, {
        zeit: this.uhr(), besitzer: root ? 'root' : USER, gruppe: ordner.gruppe, rechte: k.rechte,
        text: k.text, groesse: k.groesse, ziel: k.ziel,
      });
      const kinder = k.kinder ? [...k.kinder.values()] : [];
      this.haenge(ordner, name, n); ordner.zeit = this.uhr();
      for (const c of kinder) this.kopiere(c, n, c.name, root);
      return n;
    }

    groesse(k) {
      if (k.typ === 'd') return k.fest || 32 * (k.kinder.size + 2);
      if (k.typ === 'l') return new TextEncoder().encode(k.ziel).length;
      if (k.groesse !== undefined) return k.groesse;
      return new TextEncoder().encode(k.text || '').length;
    }
    links(k) { return k.typ === 'd' ? (k.festLinks || k.kinder.size + 2) : 1; }
    bloecke(k) {
      if (k.typ !== '-') return 0;
      return k.bloecke !== undefined ? k.bloecke : Math.ceil(this.groesse(k) / 4096) * 8;
    }

    /* ---------- Startzustand ---------- */
    lege(pfad, typ, o) {
      const teile = pfad.split('/').filter(Boolean);
      let k = this.wurzel;
      for (let i = 0; i < teile.length; i++) {
        let n = this.kind(k, teile[i]);
        if (!n) {
          const letzter = i === teile.length - 1;
          n = knoten(letzter ? typ : 'd', Object.assign(
            { besitzer: k.besitzer, gruppe: k.gruppe, nurLesen: k.nurLesen, zeit: k.zeit }, letzter ? o : {}));
          this.haenge(k, teile[i], n);
        }
        k = n;
      }
      return k;
    }

    aufbauen(start) { K.baueSystem(this, start); }

    /* ---------- Speichern ---------- */
    abbild() {
      const f = (k) => {
        const o = {};
        for (const s of ['typ', 'name', 'besitzer', 'gruppe', 'rechte', 'zeit', 'plus', 'at', 'text', 'groesse', 'ziel', 'geraet', 'nurLesen', 'fest', 'festLinks', 'bloecke']) if (k[s] !== undefined && k[s] !== false) o[s] = k[s];
        if (k.kinder) o.kinder = [...k.kinder.values()].map(f);
        return o;
      };
      return f(this.wurzel);
    }
    laden(bild) {
      const f = (o, eltern) => {
        const { kinder, ...rest } = o;
        const k = knoten(o.typ, rest);
        k.eltern = eltern || k;
        if (k.typ === 'd') for (const c of kinder || []) { const n = f(c, k); k.kinder.set(schluessel(n.name), n); }
        return k;
      };
      this.wurzel = f(bild, null);
    }
  }

  /* Sortierung wie bei ls auf macOS 27: Groß- und Kleinschreibung wird erst bei Gleichstand beachtet. */
  const sortierer = new Intl.Collator('de', { sensitivity: 'variant', caseFirst: 'false', ignorePunctuation: false });
  K.vergleicheNamen = (a, b) => sortierer.compare(a, b);

  K.USER = USER; K.HOME = HOME; K.SYSZEIT = SYSZEIT;
  K.GRUPPEN = ['staff', 'everyone', 'admin'];
  K.knoten = knoten;
  K.Dateisystem = Dateisystem;
})(globalThis.Kurs = globalThis.Kurs || {});

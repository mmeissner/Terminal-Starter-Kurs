/* Die Befehle des Kurses. Ausgaben und Fehlermeldungen sind mit echten
   Aufnahmen von macOS 27 abgeglichen (siehe test/referenz). */
(function (K) {
  'use strict';

  const FEHLER = {
    ENOENT: 'No such file or directory', ENOTDIR: 'Not a directory', EACCES: 'Permission denied',
    EROFS: 'Read-only file system', EEXIST: 'File exists', EISDIR: 'Is a directory',
    ENOTEMPTY: 'Directory not empty', EINVAL: 'Invalid argument', ELOOP: 'Too many levels of symbolic links',
    EPERM: 'Operation not permitted',
  };
  K.FEHLER = FEHLER;
  const letzterTeil = (p) => { const t = p.replace(/\/+$/, '').split('/'); return t[t.length - 1] || '/'; };
  const fuege = (a, b) => (a.endsWith('/') ? a : a + '/') + b;

  /* Optionen lesen. erlaubt = im Kurs, echt = gibt es auf dem Mac, wird aber nicht nachgebaut. */
  function optionen(sh, name, args, erlaubt, echt, fehler) {
    const o = {}; let i = 0;
    for (; i < args.length; i++) {
      const a = args[i];
      if (a === '--') { i++; break; }
      if (a[0] !== '-' || a === '-') break;
      if (a.startsWith('--') && K.LANGOPTION[name]) { fehler(K.LANGOPTION[name](a)); return null; }
      for (const [j, c] of [...a.slice(1)].entries()) {
        if (c === '-' && K.LANGOPTION[name] && a.length > j + 2) { fehler(K.LANGOPTION[name]('--' + a.slice(j + 2))); return null; }
        if (erlaubt.includes(c)) o[c] = true;
        else if (echt.includes(c)) { sh.kurs(K.TEXT.option(name, c)); return null; }
        else { fehler(`${name}: ${K.FALSCHE_OPTION[name] || 'illegal option'} -- ${c}\n${K.BENUTZUNG[name]}`); return null; }
      }
    }
    o._ = args.slice(i);
    return o;
  }

  /* ---------- Datum ---------- */
  const TAGE = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'];
  const MONATE = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai ', 'Juni', 'Juli', 'Aug.', 'Sep.', 'Okt.', 'Nov.', 'Dez.']; // so auf macOS 27 aufgezeichnet, auch die Lücke nach Mai
  const zwei = (n) => String(n).padStart(2, '0');
  function teile(ms, utc) {
    const d = new Date(ms);
    return utc
      ? { t: d.getUTCDay(), d: d.getUTCDate(), m: d.getUTCMonth(), j: d.getUTCFullYear(), h: d.getUTCHours(), i: d.getUTCMinutes(), s: d.getUTCSeconds() }
      : { t: d.getDay(), d: d.getDate(), m: d.getMonth(), j: d.getFullYear(), h: d.getHours(), i: d.getMinutes(), s: d.getSeconds() };
  }
  function zone(sh, ms) {
    if (sh.zeitzone === 'UTC') return 'UTC';
    try {
      const n = new Intl.DateTimeFormat('de-DE', { timeZoneName: 'short' }).formatToParts(new Date(ms)).find((p) => p.type === 'timeZoneName').value;
      return n === 'MEZ' ? 'CET' : n === 'MESZ' ? 'CEST' : n;
    } catch (e) { return 'CET'; }
  }
  const HALBJAHR = Math.floor(365 / 2) * 86400000;
  function lsZeit(sh, ms) {
    const x = teile(ms, sh.zeitzone === 'UTC'), jetzt = sh.jetzt();
    const tag = String(x.d).padStart(2, ' ') + ' ' + MONATE[x.m];
    return ms + HALBJAHR > jetzt && ms <= jetzt + 1000 ? `${tag} ${zwei(x.h)}:${zwei(x.i)}` : `${tag}  ${x.j}`;
  }

  /* ---------- ls ---------- */
  const TYP = { d: 'd', l: 'l', c: 'c', b: 'b', '-': '-' };
  function modus(k) {
    const r = k.rechte.padStart(4, '0');
    let s = TYP[k.typ];
    for (const z of r.slice(1)) s += (z & 4 ? 'r' : '-') + (z & 2 ? 'w' : '-') + (z & 1 ? 'x' : '-');
    if (r[0] === '1') s = s.slice(0, 9) + (s[9] === 'x' ? 't' : 'T');
    return s + (k.at ? '@' : k.plus ? '+' : ' ');
  }
  K.modus = modus;
  function menschlich(n) {
    if (n < 1000) return n + 'B';
    const e = ['B', 'K', 'M', 'G', 'T']; let i = 0;
    while (n >= 999.5 && i < 4) { n /= 1024; i++; }
    return (n < 9.95 ? (Math.round(n * 10) / 10).toFixed(1).replace('.', K.KOMMA) : String(Math.round(n))) + e[i];
  }
  function spalten(sh, namen) {
    if (!namen.length) return '';
    if (sh.umgeleitet) return namen.join('\n') + '\n';
    const laenge = (s) => [...s.normalize('NFC')].length;
    const max = Math.max(...namen.map(laenge));
    const spalte = (max + 8) & ~7, breite = sh.breite();
    if (breite < 2 * spalte) return namen.join('\n') + '\n';
    const n = Math.floor(breite / spalte), zeilen = Math.ceil(namen.length / n);
    let aus = '';
    for (let z = 0; z < zeilen; z++) {
      let pos = 0, ziel = spalte;
      for (let i = z; i < namen.length; i += zeilen) {
        aus += namen[i]; pos += laenge(namen[i]);
        if (i + zeilen < namen.length) { let c; while ((c = (pos + 8) & ~7) <= ziel) { aus += '\t'; pos = c; } ziel += spalte; }
      }
      aus += '\n';
    }
    return aus;
  }
  function lang(sh, liste, o, mitSumme) {
    const fs = sh.fs;
    const z = liste.map(({ k, name }) => ({
      m: modus(k), l: String(fs.links(k)), u: k.besitzer, g: k.gruppe,
      s: k.geraet !== undefined ? k.nummer || '0x0' : o.h ? menschlich(fs.groesse(k)) : String(fs.groesse(k)),
      t: lsZeit(sh, k.zeit), n: name + (k.typ === 'l' ? ' -> ' + k.ziel : ''),
    }));
    const w = (f) => Math.max(0, ...z.map((x) => x[f].length));
    const [wl, wu, wg] = [w('l'), w('u'), w('g')];
    const ws = Math.max(o.h ? 5 : 0, w('s'));
    let t = '';
    if (mitSumme) t += 'total ' + summe(liste.reduce((a, x) => a + fs.bloecke(x.k), 0), o) + '\n';
    for (const x of z) t += `${x.m} ${x.l.padStart(wl)} ${x.u.padEnd(wu)}  ${x.g.padEnd(wg)}  ${x.s.padStart(ws)} ${x.t} ${x.n}\n`;
    return t;
  }
  const summe = (b, o) => (o.h && K.SUMME_H ? menschlich(b * 512) : String(b));

  K.spalten = (sh, namen) => spalten(sh, namen);
  const befehle = {};
  befehle.ls = (sh, args, raus, fehler) => {
    const o = optionen(sh, 'ls', args, 'laAhd1', '@BCFGHILOPRSTUWXbcefgikmnopqrstuvwxy%,', fehler);
    if (!o) return 1;
    const fs = sh.fs; let status = 0;
    const dateien = [], ordner = [];
    const ziele = o._.length ? o._ : ['.'];
    for (const z of [...ziele].sort(K.vergleicheNamen)) {
      let r = sh.suche(z, { folge: !(o.l && !z.endsWith('/')) || false });
      if (o.l && r.k && r.k.typ === 'l' && z.endsWith('/')) r = sh.suche(z);
      if (r.fehler) { fehler(`ls: ${z}: ${FEHLER[r.fehler]}\n`); status = 1; continue; }
      if (r.k.typ === 'd' && !o.d) ordner.push({ k: r.k, name: z }); else dateien.push({ k: r.k, name: z });
    }
    const zeige = (liste, summeZeigen) => (o.l ? lang(sh, liste, o, summeZeigen) : o['1'] ? liste.map((x) => x.name + '\n').join('') : spalten(sh, liste.map((x) => x.name)));
    let text = dateien.length ? zeige(dateien, false) : '', auszug = false;
    ordner.forEach((x, i) => {
      if (text || i) text += '\n';
      if (ziele.length > 1) text += x.name + ':\n';
      if (!fs.darf(x.k, 'r', sh.root)) { raus(text); text = ''; fehler(`ls: ${ziele.length > 1 || x.name !== '.' ? x.name : '.'}: Permission denied\n`); status = 1; return; }
      const alle = [...x.k.kinder.values()].filter((k) => o.a || o.A || k.name[0] !== '.').map((k) => ({ k, name: k.name }));
      alle.sort((a, b) => K.vergleicheNamen(a.name, b.name));
      if (fs.istAuszug(x.k) || (x.k === fs.wurzel && (o.a || o.A))) auszug = true;
      if (o.a) alle.unshift({ k: x.k, name: '.' }, { k: x.k.eltern, name: '..' });
      text += o.l ? lang(sh, alle, o, true) : zeige(alle, false);
    });
    raus(text);
    if (auszug) sh.kurs(K.TEXT.auszug);
    return status;
  };

  /* ---------- Orientierung ---------- */
  befehle.pwd = (sh, args, raus, fehler) => {
    for (const a of args) {
      if (a === '-L') continue;
      if (a === '-P') { raus(sh.fs.pfad(sh.cwd) + '\n'); return 0; }
      if (a[0] === '-' && a.length > 1) { fehler(`pwd: bad option: -${a[1]}\n`); return 1; }
      fehler('pwd: too many arguments\n'); return 1;
    }
    raus(sh.pwd + '\n'); return 0;
  };
  befehle.cd = (sh, args, raus, fehler) => {
    let a = [...args];
    if (a[0] === '--') a.shift();
    if (a.length > 2) { fehler('cd: too many arguments\n'); return 1; }
    let ziel = a.length ? a[0] : K.HOME, zeige = false;
    if (a.length === 2) {
      if (!sh.pwd.includes(a[0])) { fehler(`cd: string not in pwd: ${a[0]}\n`); return 1; }
      ziel = sh.pwd.replace(a[0], a[1]); zeige = true;
    }
    const typ = ziel;
    if (ziel === '-') { ziel = sh.alt; zeige = true; }
    if (ziel === '') return 0;
    // zsh rechnet den Pfad als Text aus: .. entfernt den letzten Teil
    const voll = ziel[0] === '/' ? ziel : fuege(sh.pwd, ziel);
    const t = [];
    for (const x of voll.split('/')) { if (x === '' || x === '.') continue; if (x === '..') t.pop(); else t.push(x); }
    const pfad = '/' + t.join('/');
    const r = sh.suche(ziel === typ && ziel[0] !== '/' ? voll : ziel);
    const f = r.fehler || (r.k.typ !== 'd' ? 'ENOTDIR' : !sh.fs.darf(r.k, 'x', sh.root) ? 'EACCES' : null);
    if (f) { fehler(`cd: ${{ ENOENT: 'no such file or directory', ENOTDIR: 'not a directory', EACCES: 'permission denied', ELOOP: 'too many levels of symbolic links' }[f]}: ${typ}\n`); return 1; }
    const neu = sh.suche(pfad);
    if (sh.root) return 0; // "sudo cd" wechselt nur in einem eigenen kleinen Programm den Ordner
    sh.alt = sh.pwd; sh.pwd = pfad; sh.cwd = neu.k || r.k;
    if (zeige) raus(sh.kurz(sh.pwd) + '\n');
    return 0;
  };
  befehle.whoami = (sh, args, raus, fehler) => {
    const o = optionen(sh, 'whoami', args, '', '', fehler); if (!o) return 1;
    if (o._.length) { fehler(K.BENUTZUNG.whoami); return 1; }
    raus((sh.root ? 'root' : K.USER) + '\n'); return 0;
  };
  befehle.date = (sh, args, raus, fehler) => {
    if (args[0] && args[0][0] === '+') { sh.kurs(K.TEXT.option('date', args[0])); return 1; }
    const o = optionen(sh, 'date', args, '', 'jnRuIfzrv', fehler); if (!o) return 1;
    if (o._.length) { sh.kurs(K.TEXT.argument('date', o._[0])); return 1; }
    const ms = sh.jetzt();
    raus(K.datum(teile(ms, sh.zeitzone === 'UTC'), zone(sh, ms)) + '\n'); return 0;
  };
  K.datum = (x, z) => `${TAGE[x.t]} ${String(x.d).padStart(2, ' ')} ${MONATE[x.m]} ${x.j} ${zwei(x.h)}:${zwei(x.i)}:${zwei(x.s)} ${z}`;
  befehle.tty = (sh, args, raus, fehler) => {
    const o = optionen(sh, 'tty', args, 's', '', fehler); if (!o) return 1;
    if (!o.s) raus(K.TTY + '\n'); return 0;
  };
  befehle.clear = (sh, args, raus, fehler) => {
    if (args.length) { sh.kurs(K.TEXT.argument('clear', args[0])); return 1; }
    sh.leeren(); return 0;
  };
  befehle.exit = (sh) => { sh.beendet = true; sh.aus('\n' + K.PROZESS_ENDE + '\n'); sh.ereignis('ende', {}); return 0; };

  befehle.echo = (sh, args, raus) => {
    const a = [...args]; let zeile = '\n', roh = false;
    while (a.length && /^-[neE]+$/.test(a[0])) { const x = a.shift(); if (x.includes('n')) zeile = ''; if (x.includes('E')) roh = true; }
    let t = a.join(' ');
    if (!roh) t = t.replace(/\\([abfnrtv\\])/g, (m, c) => ({ a: '', b: '\b', f: '\f', n: '\n', r: '\r', t: '\t', v: '\v', '\\': '\\' }[c]));
    raus(t + zeile); return 0;
  };

  befehle.which = (sh, args, raus, fehler) => {
    if (args[0] && args[0][0] === '-') {
      const c = args[0][1];
      if ('apmsSwx'.includes(c)) { sh.kurs(K.TEXT.option('which', c)); return 1; }
      fehler(`which: bad option: ${args[0].startsWith('--') && args[0][2] ? '-' + args[0][2] : '-' + c}\n`); return 1;
    }
    let s = 0;
    for (const n of args) {
      if (K.EINGEBAUT.includes(n) || K.ZSH_EINGEBAUT.includes(n)) raus(`${n}: shell built-in command\n`);
      else if (K.PROGRAMME[n]) raus(K.PROGRAMME[n] + '\n');
      else if (K.ECHTE_BEFEHLE.includes(n)) sh.kurs(K.unbekannt(n));
      else { raus(`${n} not found\n`); s = 1; }
    }
    return s;
  };

  befehle.man = (sh, args, raus, fehler) => {
    if (!args.length) { sh.kurs(K.TEXT.manOhne); return 1; }
    if (args[0][0] === '-') { sh.kurs(K.TEXT.option('man', args[0].replace(/^-+/, ''))); return 1; }
    const n = args[args.length - 1];
    const s = K.HANDBUCH[n];
    if (s) { sh.ereignis('handbuch', { name: n, text: s }); return 0; }
    if (K.PROGRAMME[n] || K.istEchterBefehl(n)) { sh.kurs(K.TEXT.keinHandbuch(n)); return 1; }
    fehler(`No manual entry for ${n}\n`); return 1;
  };

  /* ---------- Dateien ---------- */
  befehle.cat = (sh, args, raus, fehler) => {
    const o = optionen(sh, 'cat', args, '', 'belnstuv', fehler); if (!o) return 1;
    if (!o._.length) {
      sh.modus = 'eingabe';
      const lies = (z) => { raus(z + '\n'); sh.modus = 'eingabe'; sh.warte = lies; };
      sh.warte = lies; return 0;
    }
    let s = 0;
    for (const p of o._) {
      const r = sh.suche(p);
      if (r.fehler) { fehler(`cat: ${p}: ${FEHLER[r.fehler]}\n`); s = 1; continue; }
      const k = r.k;
      if (!sh.fs.darf(k, 'r', sh.root)) { fehler(`cat: ${p}: Permission denied\n`); s = 1; continue; }
      if (k.typ === 'd') { fehler(`cat: ${p}: Is a directory\n`); s = 1; continue; }
      if (k.typ === 'c' || k.typ === 'b') { if (k.geraet !== 'null') { sh.kurs(K.TEXT.geraetLesen(p, k)); s = 1; } continue; }
      if (k.groesse !== undefined && !k.text) { sh.kurs(K.TEXT.binaer(p)); s = 1; continue; }
      raus(k.text);
    }
    return s;
  };

  befehle.mkdir = (sh, args, raus, fehler) => {
    const o = optionen(sh, 'mkdir', args, 'p', 'mv', fehler); if (!o) return 1;
    if (!o._.length) { fehler(K.BENUTZUNG.mkdir); return 1; }
    let s = 0;
    const eins = (p, still) => {
      if (!p) { fehler(`mkdir: .: ${FEHLER.ENOENT}\n`); return false; }
      const da = sh.suche(p, { folge: true });
      if (da.k) { if (still && da.k.typ === 'd') return true; fehler(`mkdir: ${p}: ${FEHLER.EEXIST}\n`); return false; }
      const n = sh.fs.neu('d', p, sh.cwd, sh.root);
      if (n.fehler) {
        const zeig = n.fehler === 'ENOENT' && p.replace(/\/+$/, '').includes('/') ? p.replace(/\/+$/, '').replace(/\/[^/]*$/, '') : p;
        fehler(`mkdir: ${zeig}: ${FEHLER[n.fehler]}\n`); return false;
      }
      return true;
    };
    for (const p of o._) {
      if (o.p) {
        const t = p.split('/'); let stand = '';
        for (let i = 0; i < t.length; i++) {
          stand = i === 0 ? t[0] : stand + '/' + t[i];
          if (t[i] === '' || t[i] === '.' || t[i] === '..') continue;
          if (!eins(stand, true)) { s = 1; break; }
        }
      } else if (!eins(p, false)) s = 1;
    }
    return s;
  };

  befehle.touch = (sh, args, raus, fehler) => {
    const o = optionen(sh, 'touch', args, '', 'Aacdhmrt', fehler); if (!o) return 1;
    if (!o._.length) { fehler(K.BENUTZUNG.touch); return 1; }
    let s = 0;
    for (const p of o._) {
      const r = sh.suche(p);
      let f = null;
      if (r.k) {
        if (r.k.nurLesen) f = 'EROFS';
        else if (!sh.fs.darf(r.k, 'w', sh.root)) f = 'EACCES';
        else r.k.zeit = sh.jetzt();
      } else if (r.fehler === 'ENOENT' && !p.endsWith('/')) f = sh.fs.neu('-', p, sh.cwd, sh.root).fehler;
      else f = r.fehler;
      if (f) { fehler(`touch: ${p}: ${FEHLER[f]}\n`); s = 1; }
    }
    return s;
  };

  const istIn = (k, ordner) => { for (let x = ordner; ; x = x.eltern) { if (x === k) return true; if (x.eltern === x) return false; } };

  befehle.cp = (sh, args, raus, fehler) => {
    const o = optionen(sh, 'cp', args, 'Rr', 'HLPSXacfilnpsvx', fehler); if (!o) return 1;
    if (o._.length < 2) { fehler(K.BENUTZUNG.cp); return 1; }
    const quellen = o._.slice(0, -1), ziel = o._[o._.length - 1], fs = sh.fs, rek = o.R || o.r;
    const z = sh.suche(ziel);
    if (quellen.length > 1 && (!z.k || z.k.typ !== 'd')) { fehler(`cp: ${ziel}: ${FEHLER[z.k ? 'ENOTDIR' : K.CP_KEIN_ORDNER]}\n`); return 1; }
    let s = 0;
    const schlecht = (t) => { fehler(`cp: ${t}\n`); s = 1; };
    for (const q of quellen) {
      const r = sh.suche(q);
      if (r.fehler) { schlecht(`${q}: ${FEHLER[r.fehler]}`); continue; }
      const k = r.k;
      if (k.typ === 'd' && !rek) { schlecht(`${q} is a directory (not copied).`); continue; }
      if (k.typ === 'c' || k.typ === 'b') { sh.kurs(K.TEXT.geraetLesen(q, k)); s = 1; continue; }
      const inhalt = k.typ === 'd' && q.endsWith('/');
      let nach = ziel, da = sh.suche(ziel);
      if (da.k && da.k.typ === 'd' && !inhalt) { nach = fuege(ziel, letzterTeil(q) === '..' || letzterTeil(q) === '.' ? k.name : letzterTeil(q)); da = sh.suche(nach); }
      if (da.k === k) { schlecht(`${nach} and ${q} are identical (not copied).`); continue; }
      const kopiere = (von, vonPfad, ordner, name, pfad) => { // vorhandene Ordner werden ergänzt, Dateien ersetzt
        const alt = fs.kind(ordner, name);
        if (!fs.darf(von, 'r', sh.root)) { schlecht(`${vonPfad}: Permission denied`); return; }
        if (alt && alt.typ === 'd' && von.typ === 'd') { for (const c of [...von.kinder.values()]) kopiere(c, fuege(vonPfad, c.name), alt, c.name, fuege(pfad, c.name)); return; }
        if (alt && alt.typ === 'd') { schlecht(`${pfad}: ${FEHLER.EISDIR}`); return; }
        if (alt && von.typ === 'd') { schlecht(`${pfad}: ${FEHLER.ENOTDIR}`); return; }
        if (alt) {
          if (alt.geraet !== undefined) return;
          if (!fs.darf(alt, 'w', sh.root) || alt.nurLesen) { schlecht(`${pfad}: ${FEHLER[alt.nurLesen ? 'EROFS' : 'EACCES']}`); return; }
          alt.text = von.text; alt.groesse = von.groesse; alt.zeit = sh.jetzt(); return;
        }
        const f = fs.schreibschutz(ordner, sh.root);
        if (f) { schlecht(`${pfad}: ${FEHLER[f]}`); return; }
        fs.kopiere(von, ordner, name, sh.root);
      };
      const ort = inhalt && da.k ? { ordner: da.k.eltern, name: da.k.name } : fs.ort(nach, sh.cwd, sh.root);
      if (ort.fehler) { schlecht(`${nach}: ${FEHLER[ort.fehler]}`); continue; }
      if (k.typ === 'd' && istIn(k, ort.ordner)) { sh.kurs(K.TEXT.inSichSelbst(q)); s = 1; continue; }
      kopiere(k, q.replace(/\/$/, ''), ort.ordner, ort.name, nach);
    }
    return s;
  };

  befehle.mv = (sh, args, raus, fehler) => {
    const o = optionen(sh, 'mv', args, '', 'fhinv', fehler); if (!o) return 1;
    if (o._.length < 2) { fehler(K.BENUTZUNG.mv); return 1; }
    const quellen = o._.slice(0, -1), ziel = o._[o._.length - 1], fs = sh.fs;
    const z = sh.suche(ziel);
    if (quellen.length > 1 && (!z.k || z.k.typ !== 'd')) { fehler(`mv: ${ziel} is not a directory\n`); return 1; }
    let s = 0;
    const schlecht = (t) => { fehler(`mv: ${t}\n`); s = 1; };
    for (const q of quellen) {
      const r = sh.suche(q, { folge: false });
      let nach = ziel, da = z.k ? sh.suche(ziel) : z;
      if (r.k && da.k === r.k && da.k.typ === 'd' && ziel.replace(/\/+$/, '').toLowerCase() === q.replace(/\/+$/, '').toLowerCase() && ziel !== q) da = {};
      if (da.k && da.k.typ === 'd') { nach = fuege(ziel, letzterTeil(q)); da = sh.suche(nach, { folge: false }); }
      const um = (f) => schlecht(`rename ${q} to ${nach}: ${FEHLER[f]}`);
      if (r.fehler) { um(r.fehler); continue; }
      const k = r.k;
      const ort = fs.ort(nach, sh.cwd, sh.root);
      if (ort.fehler) { um(ort.fehler); continue; }
      if (k.typ === 'd' && istIn(k, ort.ordner)) { um('EINVAL'); continue; }
      if (da.k === k && k.eltern === ort.ordner && k.name === ort.name) continue; // der Mac sagt dazu nichts
      const f = fs.entfernbar(k, sh.root) || fs.schreibschutz(ort.ordner, sh.root);
      if (f) { um(f); continue; }
      if (da.k && da.k !== k) {
        if (da.k.typ === 'd' && k.typ !== 'd') { um('EISDIR'); continue; }
        if (da.k.typ !== 'd' && k.typ === 'd') { um('ENOTDIR'); continue; }
        if (da.k.typ === 'd' && da.k.kinder.size) { um('ENOTEMPTY'); continue; }
        fs.loese(da.k);
      }
      fs.loese(k); fs.haenge(ort.ordner, ort.name, k); ort.ordner.zeit = sh.jetzt();
    }
    return s;
  };

  befehle.rm = (sh, args, raus, fehler) => {
    const o = optionen(sh, 'rm', args, 'rRi', 'dfIPvWx', fehler); if (!o) return 1;
    if (!o._.length) { fehler(K.BENUTZUNG.rm); return 1; }
    const fs = sh.fs, rek = o.r || o.R; let s = 0;
    const liste = [...o._];
    if (liste.some((p) => letzterTeil(p) === '.' || letzterTeil(p) === '..')) { fehler('rm: "." and ".." may not be removed\n'); s = 1; }
    if (liste.includes('/')) { fehler('rm: "/" may not be removed\n'); return 1; }
    const rest = liste.filter((p) => letzterTeil(p) !== '.' && letzterTeil(p) !== '..');
    const frage = (text, ja, dann) => {
      fehler(text); sh.modus = 'eingabe';
      sh.warte = (z) => { if (/^[yY]/.test(z)) ja(); dann(); };
    };
    const loesche = (k, p) => {
      if (fs.pfad(k) === K.HOME || (k.typ === 'd' && istIn(k, fs.suche(K.HOME, fs.wurzel).k))) { sh.kurs(K.TEXT.homeSchutz); s = 1; return; }
      const f = fs.entfernbar(k, sh.root);
      if (f === 'EACCES' && k.typ === 'd' && fs.geschuetzt(k)) for (const x of [...k.kinder.values()]) fs.loese(x); // der Inhalt ist trotzdem weg
      if (f) { fehler(`rm: ${p}: ${FEHLER[f]}\n`); s = 1; return; }
      const wichtig = istIn(k, sh.cwd);
      fs.loese(k);
      if (wichtig) { sh.verwaist = true; }
    };
    const einer = () => {
      while (rest.length) {
        const p = rest.shift();
        const r = sh.suche(p, { folge: false });
        if (r.fehler) { fehler(`rm: ${p}: ${FEHLER[r.fehler]}\n`); s = 1; continue; }
        const k = r.k;
        if (k.typ === 'd' && !rek) { fehler(`rm: ${p}: is a directory\n`); s = 1; continue; }
        if (o.i) { if (k.typ === 'd') { sh.kurs(K.TEXT.rmI); s = 1; continue; } frage(`remove ${p}? `, () => loesche(k, p), einer); return; }
        if (k.typ !== 'l' && (!fs.darf(k, 'w', sh.root) || (k.nurLesen && k.typ === '-')) && !sh.umgeleitet) {
          frage(`override ${modus(k).slice(1, 10)} ${k.besitzer}/${k.gruppe}${k.nurLesen ? ' restricted,compressed' : ''} for ${p}? `, () => loesche(k, p), einer); return;
        }
        loesche(k, p);
      }
      sh.status = s;
    };
    einer();
    return s;
  };

  befehle.rmdir = (sh, args, raus, fehler) => {
    const o = optionen(sh, 'rmdir', args, '', 'pv', fehler); if (!o) return 1;
    if (!o._.length) { fehler(K.BENUTZUNG.rmdir); return 1; }
    let s = 0;
    for (const p of o._) {
      const r = sh.suche(p, { folge: false });
      const f = r.fehler || (r.k.typ !== 'd' ? 'ENOTDIR' : sh.fs.entfernbar(r.k, sh.root) || (r.k.kinder.size ? 'ENOTEMPTY' : null));
      if (f) { fehler(`rmdir: ${p}: ${FEHLER[f]}\n`); s = 1; } else sh.fs.loese(r.k);
    }
    return s;
  };

  befehle.open = (sh, args, raus, fehler) => {
    let app = null; const a = [...args];
    if (!a.length) { fehler(K.BENUTZUNG.open); return 1; }
    if (a[0] === '-a') { a.shift(); app = a.shift(); if (!app) { fehler("open: option requires an argument -- a\n" + K.BENUTZUNG.open); return 1; } }
    else if (a[0][0] === '-') {
      const c = a[0].replace(/^-+/, '');
      if (a[0].startsWith('--') || !'etfWRnghsbau'.includes(c[0])) { fehler(a[0].startsWith('--') ? K.LANGOPTION.open(a[0]) : `open: invalid option -- ${c[0]}\n${K.BENUTZUNG.open}`); return 1; }
      sh.kurs(K.TEXT.option('open', c)); return 1;
    }
    if (app) {
      const name = app.replace(/\.app$/i, '');
      const da = ['/Applications', '/System/Applications', '/System/Applications/Utilities'].some((p) => sh.suche(p + '/' + name + '.app').k);
      if (!da) { fehler(`Unable to find application named '${app}'\n`); return 1; }
      app = name;
    }
    if (!a.length) { sh.kurs(K.TEXT.oeffnet(null, app)); return 0; }
    for (const p of a) {
      if (/^https?:\/\//.test(p)) { sh.kurs(K.TEXT.oeffnet({ url: p }, app)); continue; }
      const r = sh.suche(p);
      if (r.fehler) {
        const voll = p[0] === '/' ? p : fuege(sh.pwd, p);
        fehler(`The file ${voll} does not exist.\n`); return 1;
      }
      sh.kurs(K.TEXT.oeffnet(r.k, app));
    }
    return 0;
  };

  /* ---------- sudo ---------- */
  befehle.sudo = (sh, args, raus, fehler) => {
    if (!args.length) { fehler(K.BENUTZUNG.sudo); return 1; }
    if (args[0] === '-k') { sh.sudoBis = 0; return 0; }
    if (args[0][0] === '-') { sh.kurs(K.TEXT.option('sudo', args[0].replace(/^-+/, ''))); return 1; }
    const los = () => {
      sh.sudoBis = sh.jetzt() + 5 * 60000;
      const [n, ...rest] = args;
      const kurz = n.split('/').pop();
      if (!n.includes('/') && !K.PROGRAMME[n] && !['cd', 'pwd', 'echo'].includes(n)) {
        if (K.ECHTE_BEFEHLE.includes(n)) { sh.kurs(K.unbekannt(n)); return 1; }
        fehler(`sudo: ${n}: command not found\n`); return 1;
      }
      if (kurz === 'claude') { sh.kurs(K.TEXT.sudoClaude); return 1; }
      sh.root = true;
      const s = sh.starte(n, rest, raus);
      if (sh.modus === 'bereit') sh.root = false;
      else { const w = sh.warte; const huelle = (z) => { sh.root = true; w(z); if (sh.modus === 'bereit') sh.root = false; else sh.warte = huelle; }; sh.warte = huelle; }
      return s;
    };
    if (sh.sudoBis > sh.jetzt()) return los();
    let versuche = 0;
    const frage = () => {
      fehler(K.SUDO_FRAGE); sh.modus = 'passwort';
      sh.warte = (z) => {
        sh.aus('\n');
        if (z === K.PASSWORT) { sh.status = los(); sh.nachtrag(); sh.ereignis('sudo', { args, status: sh.status }); return; }
        if (++versuche >= 3) { fehler(`sudo: 3 incorrect password attempts\n`); sh.status = 1; return; }
        fehler('Sorry, try again.\n'); frage();
      };
    };
    frage();
    return 0;
  };

  K.befehle = befehle;
  K.teile = teile;
})(globalThis.Kurs = globalThis.Kurs || {});

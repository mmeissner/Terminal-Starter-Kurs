/* Nachgebauter Mac: Ordner, Programme, feste Texte und Kurs-Hinweise. */
(function (K) {
  'use strict';

  K.RECHNER = 'MacBook-Pro';
  K.TTY = '/dev/ttys000';
  K.PATH = '/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin';
  K.PASSWORT = 'kurs';
  K.KOMMA = ',';
  K.SUDO_FRAGE = 'Password:';
  K.PROZESS_ENDE = '[Prozess beendet]';
  K.CP_KEIN_ORDNER = 'ENOTDIR';
  K.SUMME_H = false;

  /* Programme, die im Kurs funktionieren, mit ihrem echten Ort */
  const an = (ort, namen) => Object.fromEntries(namen.split(' ').map((n) => [n, `${ort}/${n}`]));
  K.PROGRAMME = {
    ...an('/bin', 'ls cat cp mv rm mkdir rmdir date'),
    ...an('/usr/bin', 'whoami touch tty clear man open sudo'),
    claude: K.HOME + '/.local/bin/claude',
  };
  K.EINGEBAUT = ['cd', 'pwd', 'echo', 'exit', 'which'];
  /* Diese gibt es zusätzlich als Programm. Darum klappt auf dem Mac auch „Echo“ oder „Pwd“: Bei Dateinamen zählt groß und klein nicht. */
  K.DOPPELT = { pwd: '/bin/pwd', echo: '/bin/echo', which: '/usr/bin/which' };

  K.istEchterBefehl = (n) => K.ECHTE_BEFEHLE.includes(n) || K.ZSH_EINGEBAUT.includes(n);

  /* Aufrufhilfen, wörtlich vom Mac */
  K.BENUTZUNG = {
    ls: 'usage: ls [-@ABCFGHILOPRSTUWXabcdefghiklmnopqrstuvwxy1%,] [--color=when] [-D format] [file ...]\n',
    whoami: 'usage: whoami\n',
    date: 'usage: date [-jnRu] [-I[date|hours|minutes|seconds|ns]] [-f input_fmt]\n            [ -z output_zone ] [-r filename|seconds] [-v[+|-]val[y|m|w|d|H|M|S]]\n            [[[[mm]dd]HH]MM[[cc]yy][.SS] | new_date] [+output_fmt]\n',
    tty: 'usage: tty [-s]\n',
    cat: 'usage: cat [-belnstuv] [file ...]\n',
    mkdir: 'usage: mkdir [-pv] [-m mode] directory_name ...\n',
    rmdir: 'usage: rmdir [-pv] directory ...\n',
    touch: 'usage: touch [-A [-][[hh]mm]SS] [-achm] [-r file] [-t [[CC]YY]MMDDhhmm[.SS]]\n       [-d YYYY-MM-DDThh:mm:SS[.frac][tz]] file ...\n',
    cp: 'usage: cp [-R [-H | -L | -P]] [-fi | -n] [-aclpSsvXx] source_file target_file\n       cp [-R [-H | -L | -P]] [-fi | -n] [-aclpSsvXx] source_file ... target_directory\n',
    mv: 'usage: mv [-f | -i | -n] [-hv] source target\n       mv [-f | -i | -n] [-v] source ... directory\n',
    rm: 'usage: rm [-f | -i] [-dIPRrvWx] file ...\n       unlink [--] file\n',
    get open() { return K.HILFE_OPEN || ''; },
    get sudo() { return K.HILFE_SUDO || ''; },
  };
  K.FALSCHE_OPTION = { ls: 'invalid option' };
  K.LANGOPTION = {
    ls: (a) => `ls: unrecognized option \`${a}'\n${K.BENUTZUNG.ls}`,
    open: (a) => `open: unrecognized option \`${a}'\n${K.BENUTZUNG.open}`,
  };

  /* ---------- Hinweise des Kurses (nie als echte Mac-Meldung ausgegeben) ---------- */
  K.unbekannt = (n) => `„${n}“ gibt es auf dem Mac wirklich, gehört aber nicht zu diesem Kurs. Deshalb passiert hier nichts.`;
  const ERKLAERUNG = {
    '|': 'Der senkrechte Strich | verbindet Befehle miteinander. Das ist ein Thema für später und funktioniert hier im Kurs nicht.',
    '&': 'Ein einzelnes & startet einen Befehl im Hintergrund. Das gehört nicht zu diesem Kurs. Meintest du ein Zeichen im Text? Dann setze den Text in Anführungszeichen.',
    '( )': 'Runde Klammern haben für die Shell eine besondere Bedeutung. Setze den Text in Anführungszeichen, wenn du Klammern schreiben möchtest.',
    '$( )': 'Diese Schreibweise setzt das Ergebnis eines anderen Befehls ein. Hier im Kurs klappt das nur mit $(tty), $(pwd) und $(whoami).',
  };
  K.syntaxHinweis = (s) => ERKLAERUNG[s] || `Die Schreibweise ${s} gibt es wirklich, sie gehört aber nicht zu diesem Kurs. Wenn du nur das Zeichen meinst, setze den Text in Anführungszeichen.`;

  const istBild = (n) => /\.(jpe?g|png|heic|gif)$/i.test(n);
  K.TEXT = {
    option: (b, o) => `Die Option ${o.length > 1 && o[0] !== '+' ? '--' + o : o[0] === '+' ? o : '-' + o} von „${b}“ gibt es auf dem Mac wirklich, gehört aber nicht zu diesem Kurs.`,
    argument: (b, a) => `„${b}“ kann auf dem Mac auch mit „${a}“ umgehen oder meldet dazu einen Fehler. Im Kurs brauchst du ${b} nur ohne Zusatz.`,
    grossklein: (a, b) => `Schreib den Befehl klein: ${b}. Auf dem Mac startet „${a}“ manchmal etwas anderes, als du erwartest.`,
    keinHandbuch: (n) => `Zu „${n}“ gibt es auf dem Mac eine Handbuchseite. Hier im Kurs ist sie nicht enthalten. Probier zum Beispiel: man ls`,
    geraetLesen: (p, k) => k.geraet === 'disk'
      ? `${p} ist ein ganzes Laufwerk. Daraus lesen wir hier nichts.`
      : `${p} ist ein Gerät. Auf dem Mac käme hier entweder nichts oder endlos Zeichensalat. Mit Ctrl+C würdest du das beenden.`,
    binaer: (p) => `„${p.split('/').pop()}“ enthält keinen Text${istBild(p) ? ', sondern ein Bild' : ''}. Auf dem Mac würde cat jetzt unlesbaren Zeichensalat zeigen. Zum Ansehen nimmst du: open`,
    inSichSelbst: (p) => `Du kopierst „${p}“ in sich selbst. Das lässt der Kurs aus, weil es auch auf dem Mac nur Durcheinander ergibt.`,
    homeSchutz: 'Halt! Damit würdest du deinen ganzen Benutzerordner löschen. Hier im Kurs passiert nichts. Auf deinem Mac wären deine Daten weg.',
    manOhne: 'Hinter man gehört der Name eines Befehls, zum Beispiel: man ls',
    auszug: 'Diesen Ordner zeigt der Kurs nur in Auszügen. Auf deinem Mac liegt hier mehr.',
    luecke: (n) => `Der Kurs bildet diesen Systemordner nur in Auszügen nach. Auf deinem Mac kann es „${n}“ hier trotzdem geben.`,
    rmI: 'Einen ganzen Ordner Stück für Stück mit Nachfrage zu löschen, ist hier im Kurs nicht nachgebaut. Nimm rm -r oder rm -i für eine einzelne Datei.',
    sudoClaude: 'Claude startest du nie mit sudo. Es soll nur das dürfen, was du auch darfst.',
    oeffnet: (k, app) => {
      const mit = app ? ` mit „${app}“` : '';
      if (!k) return `Auf deinem Mac öffnet sich jetzt die App „${app}“.`;
      if (k.url) return `Auf deinem Mac öffnet sich jetzt der Browser mit ${k.url}`;
      if (k.typ === 'd' && /\.app$/.test(k.name)) return `Auf deinem Mac startet jetzt die App „${k.name.replace(/\.app$/, '')}“.`;
      if (k.typ === 'd') return `Auf deinem Mac öffnet sich jetzt ein Finder-Fenster mit dem Ordner „${k.name || 'Macintosh HD'}“.`;
      if (k.typ === '-') return `Auf deinem Mac öffnet sich jetzt „${k.name}“${mit || ' mit der passenden App, genau wie bei einem Doppelklick'}.`;
      return `„${k.name}“ ist ein Gerät. Das lässt sich nicht mit einer App öffnen.`;
    },
  };

  /* ---------- Dateisystem beim Start ---------- */
  K.baueSystem = (fs, start) => {
    const jetzt = fs.uhr(), tag = 86400000;
    const sys = (p, typ, o) => fs.lege(p, typ, Object.assign({ besitzer: 'root', gruppe: 'wheel', nurLesen: true, zeit: K.SYSZEIT, rechte: '755' }, o));
    const dat = (p, typ, o) => sys(p, typ, Object.assign({ nurLesen: false }, o));

    // oberste Ebene
    dat('/Applications', 'd', { gruppe: 'admin', rechte: '775', zeit: jetzt - 12 * tag });
    sys('/bin', 'd', { at: true }); dat('/cores', 'd', { gruppe: 'admin', rechte: '1775' });
    dat('/dev', 'd', { rechte: '555', zeit: jetzt - tag, fest: 4548, festLinks: 3 });
    sys('/etc', 'l', { at: true, ziel: 'private/etc' });
    sys('/home', 'l', { ziel: '/System/Volumes/Data/home', zeit: jetzt - tag });
    dat('/Library', 'd', { zeit: jetzt - 12 * tag, fest: 2112, festLinks: 66 });
    dat('/opt', 'd'); dat('/private', 'd', { fest: 192, festLinks: 6 });
    sys('/sbin', 'd', { at: true, fest: 2368, festLinks: 74 });
    sys('/System', 'd', { at: true, fest: 384, festLinks: 12 });
    sys('/tmp', 'l', { at: true, ziel: 'private/tmp' });
    dat('/Users', 'd', { gruppe: 'admin', zeit: jetzt - 90 * tag });
    sys('/usr', 'd', { at: true, fest: 352, festLinks: 11 });
    sys('/var', 'l', { at: true, ziel: 'private/var' });
    dat('/Volumes', 'd', { rechte: '755', zeit: jetzt - tag });

    // Programme
    for (const n of K.INHALT_BIN || []) sys('/bin/' + n, '-', { groesse: 252512 });
    for (const [n, p] of Object.entries({ ...K.PROGRAMME, ...K.DOPPELT })) if (n !== 'claude' && !fs.suche(p, fs.wurzel).k) sys(p, '-', { groesse: 135000 });
    const gross = (p, o) => Object.entries(o).forEach(([n, l]) => sys(p + n, 'd', { festLinks: l, fest: l * 32, at: n === 'Developer' })); // Größen vom echten Mac
    gross('/usr/', { bin: 934, lib: 36, libexec: 437, local: 7, sbin: 229, share: 44, standalone: 5 });
    Object.assign(fs.suche('/usr/bin', fs.wurzel).k, { festLinks: 934, fest: 29888 });
    for (const n of ['X11', 'X11R6']) sys('/usr/' + n, 'l', { ziel: '../private/var/select/X11' });
    dat('/usr/local/bin', 'd');
    gross('/System/', { Applications: 51, Cryptexes: 6, Developer: 2, DriverKit: 5, iOSSupport: 5, KernelKit: 3, Library: 166, Volumes: 14, x86Support: 3 });
    for (const n of K.INHALT_PROGRAMME) sys(`/System/Applications/${n}.app/Contents`, 'd', {});
    for (const n of K.INHALT_DIENST) sys(`/System/Applications/Utilities/${n}.app/Contents`, 'd', {});
    const term = '/System/Applications/Utilities/Terminal.app/Contents';
    sys(term + '/_CodeSignature', 'd', { fest: 96, festLinks: 3 });
    sys(term + '/Info.plist', '-', { groesse: 7673, bloecke: 0, rechte: '644' });
    sys(term + '/MacOS', 'd'); sys(term + '/MacOS/Terminal', '-', { groesse: 1893000 });
    sys(term + '/PkgInfo', '-', { text: 'APPL????', rechte: '644' });
    sys(term + '/Resources', 'd', { fest: 2944, festLinks: 92 });
    sys(term + '/version.plist', '-', { groesse: 458, rechte: '644' });
    dat('/Applications/Google Chrome.app/Contents', 'd', { gruppe: 'admin' });
    sys('/System/Cryptexes/App/System/Applications/Safari.app/Contents', 'd');
    dat('/Applications/Safari.app', 'l', { at: true, ziel: '../System/Cryptexes/App/System/Applications/Safari.app' });
    dat('/Applications/Utilities', 'd'); dat('/Applications/Utilities/.localized', '-', { rechte: '644' });

    // Verwaltung
    for (const n of ['etc', 'tmp', 'var']) dat('/private/' + n, 'd', n === 'tmp' ? { rechte: '1777', zeit: jetzt, fest: 128, festLinks: 4 } : n === 'etc' ? { fest: 2496, festLinks: 78 } : { fest: 1056, festLinks: 33 });
    dat('/private/tftpboot', 'd');
    dat('/private/etc/hosts', '-', { rechte: '644', text: '##\n# Host Database\n#\n# localhost is used to configure the loopback interface\n# when the system is booting.  Do not change this entry.\n##\n127.0.0.1\tlocalhost\n255.255.255.255\tbroadcasthost\n::1             localhost\n' });
    dat('/private/etc/sudoers', '-', { rechte: '440', groesse: 1719, text: '#\n# Sample /etc/sudoers file.\n#\n# This file MUST be edited with the \'visudo\' command as root.\n#\n' });
    dat('/private/etc/shells', '-', { rechte: '644', text: '/bin/bash\n/bin/csh\n/bin/dash\n/bin/ksh\n/bin/sh\n/bin/tcsh\n/bin/zsh\n' });
    dat('/private/var/root', 'd', { rechte: '750' }); dat('/private/var/root/Library', 'd', { rechte: '700' });

    // Geräte
    const ger = (n, typ, geraet, nummer, o) => dat('/dev/' + n, typ, Object.assign({ geraet, nummer, rechte: '666', zeit: jetzt - tag }, o));
    ger('null', 'c', 'null', '0x3000002'); ger('zero', 'c', 'zero', '0x3000003'); ger('random', 'c', 'random', '0x11000000');
    ger('urandom', 'c', 'random', '0x11000001'); ger('tty', 'c', 'tty', '0x2000000');
    ger('ttys000', 'c', 'tty', '0x10000000', { besitzer: K.USER, gruppe: 'tty', rechte: '620', zeit: jetzt });
    ger('console', 'c', 'console', '0x0', { besitzer: K.USER, gruppe: 'staff', rechte: '600' });
    ger('disk0', 'b', 'disk', '0x1000000', { gruppe: 'operator', rechte: '640' });
    ['disk0s1', 'disk0s2', 'disk0s3'].forEach((n, i) => ger(n, 'b', 'disk', '0x100000' + (i + 1), { gruppe: 'operator', rechte: '640' }));

    // Laufwerke
    dat('/Volumes/Macintosh HD', 'l', { ziel: '/', zeit: jetzt - tag });
    const stick = { besitzer: K.USER, gruppe: 'staff', rechte: '700', zeit: jetzt - 3600000 };
    dat('/Volumes/USB-Stick', 'd', Object.assign({ fest: 4096, festLinks: 1 }, stick));
    dat('/Volumes/USB-Stick/Info.txt', '-', Object.assign({}, stick, { text: 'Hallo vom Stick\n' }));

    // Benutzer
    const h = { besitzer: K.USER, gruppe: 'staff', zeit: jetzt - 60 * tag, nurLesen: false };
    dat('/Users/Shared', 'd', { rechte: '1777', fest: 128, festLinks: 4, zeit: jetzt - 90 * tag });
    dat('/Users/.localized', '-', { rechte: '644' });
    const heim = dat(K.HOME, 'd', Object.assign({}, h, { rechte: '750', plus: true }));
    const std = (n, o) => fs.lege(`${K.HOME}/${n}`, 'd', Object.assign({}, h, { rechte: '700', plus: true }, o));
    for (const n of ['Desktop', 'Documents', 'Downloads', 'Library', 'Movies', 'Music', 'Pictures']) std(n, n === 'Library' ? { fest: 480, festLinks: 15 } : n === 'Movies' ? { plus: false } : {});
    std('Public', { rechte: '755' }); std('Public/Drop Box', { rechte: '733' }); fs.lege(`${K.HOME}/Public/Drop Box/.localized`, '-', Object.assign({}, h, { rechte: '644' }));
    for (const n of ['Desktop', 'Documents', 'Downloads', 'Movies', 'Music', 'Pictures', 'Public']) fs.lege(`${K.HOME}/${n}/.localized`, '-', Object.assign({}, h, { rechte: '644' }));
    std('.local', { rechte: '755', plus: false }); std('.local/bin', { rechte: '755', plus: false });
    fs.lege(`${K.HOME}/.local/bin/claude`, '-', Object.assign({}, h, { rechte: '755', groesse: 221000000 }));
    start.home.forEach((e, i) => {
      const teile = e.p.split('/'); let p = K.HOME;
      const zeit = jetzt - (20 - i) * tag - i * 3700000;
      for (const t of teile.slice(0, -1)) { p += '/' + t; fs.lege(p, 'd', Object.assign({}, h, { rechte: '755', zeit })); }
      fs.lege(`${p}/${teile[teile.length - 1]}`, '-', Object.assign({}, h, { zeit, rechte: e.m || '644', text: e.t, groesse: e.s }));
    });
    return heim;
  };
})(globalThis.Kurs = globalThis.Kurs || {});

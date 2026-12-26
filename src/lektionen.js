/* Alle Lektionen. Jede Aufgabe prüft das Ergebnis, nicht den genauen Wortlaut der Eingabe. */
(function (K) {
  'use strict';
  const H = K.HOME;
  const ok = (e, name) => e.typ === 'befehl' && e.name === name && e.status === 0;
  const hat = (e, c) => e.args.some((a) => /^-[A-Za-z1]+$/.test(a) && a.includes(c));
  const ohne = (e) => e.args.filter((a) => a[0] !== '-');
  const da = (sh, p, typ) => { const r = sh.fs.suche(p, sh.fs.wurzel); return !!r.k && (!typ || r.k.typ === typ); };
  const gleich = (a, b) => a.toLowerCase() === b.toLowerCase();
  const ziel = (sh, e) => { // Ordner, den ls gezeigt hat
    const a = ohne(e)[0]; const r = sh.suche(a || '.'); return r.k ? sh.fs.pfad(r.k) : null;
  };
  const cl = (e, was) => e.typ === 'claude' && e.was === was;

  const T = (t) => ({ art: 'text', html: t });
  const MAC = (t) => ({ art: 'mac', html: t });
  const A = (id, text, o) => Object.assign({ art: 'aufgabe', id, text }, o);
  const W = (id, text, o) => Object.assign({ art: 'wahl', id, text }, o);

  K.LEKTIONEN = [
    /* ------------------------------------------------------------------ 1 */
    {
      id: 'start', titel: 'Was ist das Terminal?', kurz: 'Das Programm finden und den ersten Befehl geben',
      neu: [['echo Hallo', 'gibt den Text aus, den du dahinter schreibst']],
      inhalt: [
        T(`<p>Bisher bedienst du deinen Mac mit der Maus: Du klickst auf Ordner, ziehst Dateien und drückst auf Knöpfe. Das Terminal ist ein zweiter Weg zum selben Mac. Statt zu klicken, schreibst du dort in einer Zeile, was passieren soll.</p>
<p>So eine geschriebene Anweisung heißt <dfn>Befehl</dfn>. Du tippst ihn ein und schickst ihn mit der <kbd>Return</kbd>-Taste ab. Der Mac führt ihn aus und wartet dann auf den nächsten.</p>
<p>In diesem Kurs übst du in einem nachgebauten Terminal. Darin kannst du nichts kaputt machen: Es kennt nur die Übungsdateien des Kurses und kommt an deinen echten Mac nicht heran.</p>`),
        A('hallo', 'Tippe <code>echo Hallo</code> ins Terminal und drücke <kbd>Return</kbd>.', {
          tipps: ['Klicke zuerst in das Terminalfenster. Dann schreibst du <code>echo</code>, ein Leerzeichen und <code>Hallo</code>.'],
          loesung: ['echo Hallo'], pruefe: (e) => ok(e, 'echo') && e.args.length > 0,
          fertig: 'Dein erster Befehl! „echo“ heißt Echo: Der Mac wiederholt, was du dahinter schreibst.',
        }),
        T(`<p>Zwischen <code>echo</code> und deinem Text steht ein Leerzeichen. Daran erkennt der Mac, wo der Befehl aufhört und dein Text anfängt.</p>`),
        A('eigen', 'Lass den Mac jetzt etwas Eigenes sagen, zum Beispiel deinen Namen.', {
          tipps: ['Schreib wieder <code>echo</code>, ein Leerzeichen und dann deinen Text.'],
          loesung: ['echo Guten Morgen'], pruefe: (e) => ok(e, 'echo') && e.args.length > 0 && !/^hallo$/i.test(e.args.join(' ')),
        }),
        T(`<h3>So öffnest du das echte Terminal</h3>
<p>Das Terminal ist eine ganz normale App. Sie liegt nur etwas versteckt.</p>
<ol><li>Öffne den Finder.</li><li>Klicke links auf „Programme“.</li><li>Öffne dort den Ordner „Dienstprogramme“.</li><li>Doppelklicke auf „Terminal“.</li></ol>
<p>Schneller geht es mit der Suche des Mac, sie heißt <dfn>Spotlight</dfn>: Halte die Taste <kbd>⌘</kbd> (Command, neben der Leertaste) gedrückt und tippe auf die <kbd>Leertaste</kbd>. Schreib „Terminal“ und drücke <kbd>Return</kbd>.</p>`),
        MAC(`<p>Öffne das echte Terminal und gib auch dort <code>echo Hallo</code> ein. Zum Beenden klickst du oben in der Menüleiste auf „Terminal“ und dann auf „Terminal beenden“.</p>`),
      ],
    },
    /* ------------------------------------------------------------------ 2 */
    {
      id: 'prompt', titel: 'Was steht da?', kurz: 'Die Zeile vor deinem Cursor lesen und Fehler verstehen',
      neu: [['whoami', 'zeigt, wer angemeldet ist'], ['date', 'zeigt Datum und Uhrzeit']],
      inhalt: [
        T(`<p>Bevor du etwas tippst, steht im Terminal schon etwas da:</p>
<p class="prompt-bild"><span data-teil="Benutzer">alex</span>@<span data-teil="Computer">MacBook-Pro</span> <span data-teil="Ordner">~</span> <span data-teil="Du bist dran">%</span></p>
<p>Diese Zeile heißt <dfn>Eingabeaufforderung</dfn>, auf Englisch „Prompt“. Sie sagt dir vier Dinge:</p>
<ul><li><b>alex</b>: So heißt der angemeldete Benutzer. Bei dir steht dort dein eigener Name.</li><li><b>MacBook-Pro</b>: So heißt der Computer.</li><li><b>~</b>: In diesem Ordner bist du gerade. Was die Welle bedeutet, lernst du in der nächsten Lektion.</li><li><b>%</b>: Der Mac ist bereit. Alles, was du jetzt tippst, landet hinter diesem Zeichen.</li></ul>
<p>Das Prozentzeichen gehört zum Prompt. Du tippst es nie mit ab.</p>`),
        A('wer', 'Frag den Mac, wer angemeldet ist. Der Befehl heißt <code>whoami</code>, zusammengeschrieben. Das ist Englisch für „Wer bin ich?“.', {
          tipps: ['Tippe <code>whoami</code> ohne Leerzeichen und drücke <kbd>Return</kbd>.'], loesung: ['whoami'], pruefe: (e) => ok(e, 'whoami'),
          fertig: 'Die Antwort steht in einer eigenen Zeile. Danach erscheint der Prompt wieder, und du bist wieder dran.',
        }),
        A('datum', 'Frag nach Datum und Uhrzeit: <code>date</code>', { tipps: ['Tippe <code>date</code> und drücke <kbd>Return</kbd>.'], loesung: ['date'], pruefe: (e) => ok(e, 'date') }),
        T(`<h3>Wenn etwas nicht klappt</h3><p>Vertippen ist normal und nicht schlimm. Der Mac sagt dir dann, was er nicht verstanden hat. Das schauen wir uns absichtlich an.</p>`),
        A('fehler', 'Gib ein Wort ein, das kein Befehl ist, zum Beispiel <code>hallo</code>.', {
          tipps: ['Tippe einfach <code>hallo</code> ohne <code>echo</code> davor.'], loesung: ['hallo'], pruefe: (e) => e.typ === 'befehl' && e.status === 127,
          fertig: '„command not found“ heißt „Befehl nicht gefunden“. Am Ende der Zeile steht das Wort, das der Mac nicht kennt.',
        }),
        T(`<p>Eine Fehlermeldung ist also kein Vorwurf, sondern ein Hinweis. Lies sie von hinten: Dort steht meistens, worum es geht. Und noch etwas: Manche Befehle antworten gar nicht, wenn alles geklappt hat. Keine Antwort ist im Terminal eine gute Nachricht.</p>
<p>Am Anfang der Fehlermeldung steht <code>zsh</code>. So heißt das Programm, das deine Befehle im Terminal entgegennimmt. Solche Programme nennt man <dfn>Shell</dfn>.</p>`),
        MAC(`<p>Schau dir im echten Terminal den Prompt an. Findest du deinen Benutzernamen und den Namen deines Mac?</p>`),
      ],
    },
    /* ------------------------------------------------------------------ 3 */
    {
      id: 'ort', titel: 'Wo bin ich?', kurz: 'Deinen Standort im Ordnerbaum erkennen',
      neu: [['pwd', 'zeigt den Ordner, in dem du gerade bist'], ['~', 'Abkürzung für deinen Benutzerordner']],
      inhalt: [
        T(`<p>Im Finder bist du immer in einem bestimmten Ordner: dem, dessen Inhalt du gerade siehst. Im Terminal ist das genauso, nur siehst du kein Fenster. Darum solltest du fragen können, wo du bist.</p>
<p>In diesem Kurs hilft dir das Finder-Fenster beim Terminal: Es zeigt immer den Ordner, in dem du im Terminal gerade bist.</p>`),
        A('pwd', 'Frag nach deinem Standort: <code>pwd</code>', {
          tipps: ['Die drei Buchstaben stehen für „print working directory“, also „zeige den Arbeitsordner“.'], loesung: ['pwd'], pruefe: (e) => ok(e, 'pwd'),
          fertig: 'Die Antwort <code>/Users/alex</code> ist ein <dfn>Pfad</dfn>: der Weg zu einem Ordner.',
        }),
        T(`<h3>So liest du einen Pfad</h3>
<p>Alle Ordner auf dem Mac hängen zusammen wie die Äste eines Baums. Ganz unten ist der Stamm, er heißt einfach <code>/</code>. Jeder weitere Schrägstrich bedeutet: einen Ordner tiefer.</p>
<pre class="baum">/                    der Anfang von allem
└── Users            alle Benutzer dieses Mac
    └── alex         der Ordner von Alex
        ├── Desktop
        ├── Documents
        └── Downloads</pre>
<p><code>/Users/alex</code> heißt also: Geh vom Anfang in den Ordner „Users“ und dort in den Ordner „alex“. Ein Ordner heißt auf Englisch auch „directory“, auf Deutsch <dfn>Verzeichnis</dfn>. Gemeint ist immer dasselbe.</p>
<h3>Dein Zuhause: ~</h3>
<p>Der Ordner mit deinem Namen ist dein <dfn>Benutzerordner</dfn>. Dort liegen deine Dokumente, Bilder und Downloads. Weil man ihn so oft braucht, hat er eine Abkürzung: die Welle <code>~</code>, genannt „Tilde“. Darum steht im Prompt <code>~</code> statt <code>/Users/alex</code>.</p>`),
        A('tilde', 'Lass dir zeigen, wofür die Welle steht: <code>echo ~</code>', {
          tipps: ['Auf einer deutschen Mac-Tastatur: Halte <kbd>⌥</kbd> (Option) gedrückt und tippe <kbd>N</kbd>. Lass los und drücke die <kbd>Leertaste</kbd>. Unter dem Terminal gibt es dafür auch eine Taste.'],
          loesung: ['echo ~'], pruefe: (e) => ok(e, 'echo') && e.args[0] === H,
          fertig: 'Der Mac ersetzt <code>~</code> durch den vollen Weg zu deinem Benutzerordner.',
        }),
        T(`<h3>Warum heißt der Ordner „Documents“?</h3>
<p>Im Finder liest du „Dokumente“, im Terminal <code>Documents</code>. Beides ist derselbe Ordner. In Wirklichkeit heißt er <code>Documents</code>, und der Finder übersetzt den Namen für dich. Das Terminal zeigt immer den echten Namen.</p>
<table><tr><th>Im Finder</th><th>Im Terminal</th></tr><tr><td>Schreibtisch</td><td><code>Desktop</code></td></tr><tr><td>Dokumente</td><td><code>Documents</code></td></tr><tr><td>Bilder</td><td><code>Pictures</code></td></tr><tr><td>Musik</td><td><code>Music</code></td></tr><tr><td>Filme</td><td><code>Movies</code></td></tr><tr><td>Programme</td><td><code>Applications</code></td></tr><tr><td>Benutzer:innen</td><td><code>Users</code></td></tr></table>
<p>Ordner, die du selbst anlegst, heißen überall gleich.</p>`),
        W('namen', 'Du suchst im Terminal den Ordner, der im Finder „Bilder“ heißt. Wie heißt er dort?', {
          wahl: [['Bilder', 'Das ist nur die Übersetzung im Finder. Das Terminal kennt den echten Namen.'], ['Pictures', 'Genau. Das Terminal zeigt den echten, englischen Namen.', true], ['Fotos', 'So heißt eine App, nicht der Ordner.']],
        }),
        MAC(`<p>Gib im echten Terminal <code>pwd</code> ein. Hinter <code>/Users/</code> steht dort dein eigener Benutzername.</p>`),
      ],
    },
    /* ------------------------------------------------------------------ 4 */
    {
      id: 'ls', titel: 'Was liegt hier?', kurz: 'Ordnerinhalte auflisten, auch versteckte Dateien',
      neu: [['ls', 'zeigt, was in einem Ordner liegt'], ['ls -l', 'zeigt eine Liste mit Größe und Datum'], ['ls -a', 'zeigt auch versteckte Dateien']],
      inhalt: [
        T(`<p>Im Finder siehst du sofort, was in einem Ordner liegt. Im Terminal fragst du danach. Der Befehl heißt <code>ls</code>, kurz für das englische Wort „list“, also „auflisten“. Es ist ein kleines L, keine Eins.</p>`),
        A('ls', 'Zeig dir an, was in deinem Benutzerordner liegt: <code>ls</code>', {
          tipps: ['Kleines L, kleines S, dann <kbd>Return</kbd>.'], loesung: ['ls'], pruefe: (e, sh) => ok(e, 'ls') && ziel(sh, e) === H,
          fertig: 'Vergleiche die Namen mit dem Finder-Fenster: Es sind dieselben Ordner.',
        }),
        A('ls-docs', 'Schau in den Ordner <code>Documents</code>, ohne hineinzugehen: <code>ls Documents</code>', {
          tipps: ['Zwischen <code>ls</code> und <code>Documents</code> gehört ein Leerzeichen.'], loesung: ['ls Documents'], pruefe: (e, sh) => ok(e, 'ls') && ziel(sh, e) === H + '/Documents',
        }),
        T(`<h3>Mehr Einzelheiten</h3><p>Mit einem Zusatz sagst du dem Befehl, <em>wie</em> er arbeiten soll. So ein Zusatz heißt <dfn>Option</dfn> und beginnt mit einem Minuszeichen. <code>-l</code> steht für „long“, also die lange Liste. Vor dem Minus steht ein Leerzeichen, danach keins.</p><p class="nur-schmal">Auf dem Handy passen die langen Zeilen nicht nebeneinander und brechen um. Dreh das Handy quer, dann sind sie leichter zu lesen.</p>`),
        A('ls-l', 'Zeig den Ordner <code>Documents</code> als lange Liste: <code>ls -l Documents</code>', {
          tipps: ['Die Reihenfolge ist: Befehl, Option, Ordner. Dazwischen steht jeweils ein Leerzeichen.'], loesung: ['ls -l Documents'], pruefe: (e, sh) => ok(e, 'ls') && hat(e, 'l') && ziel(sh, e) === H + '/Documents',
          fertig: 'Lies jede Zeile von rechts: Name, davor Datum und Uhrzeit, davor die Größe in Byte. Beginnt die Zeile mit <code>d</code>, ist es ein Ordner. Den Rest lernst du später.',
        }),
        T(`<h3>Versteckte Dateien</h3>
<p>Auf deinem Mac liegen mehr Dateien, als du siehst. Programme merken sich darin zum Beispiel Einstellungen. Damit sie dich nicht stören, sind sie versteckt.</p>
<p>Der Trick ist simpel: Beginnt ein Name mit einem Punkt, wird er nicht angezeigt, weder im Finder noch mit <code>ls</code>. Die Option <code>-a</code> steht für „all“, also „alle“, und zeigt sie trotzdem.</p>`),
        A('ls-a', 'Im Ordner <code>Documents</code> ist etwas versteckt. Finde es mit <code>ls -a Documents</code>.', {
          tipps: ['Nimm <code>-a</code> statt <code>-l</code>.'], loesung: ['ls -a Documents'], pruefe: (e, sh) => ok(e, 'ls') && (hat(e, 'a') || hat(e, 'A')) && ziel(sh, e) === H + '/Documents',
          fertig: 'Gefunden: <code>.geheim.txt</code>. Die Datei <code>.localized</code> sorgt dafür, dass der Finder „Dokumente“ statt „Documents“ anzeigt. Was <code>.</code> und <code>..</code> bedeuten, kommt in Lektion 6.',
        }),
        A('ls-la', 'Optionen lassen sich verbinden. Zeig die lange Liste <em>mit</em> versteckten Dateien: <code>ls -la Documents</code>', {
          tipps: ['<code>-la</code> ist dasselbe wie <code>-l -a</code>.'], loesung: ['ls -la Documents'], pruefe: (e, sh) => ok(e, 'ls') && hat(e, 'l') && (hat(e, 'a') || hat(e, 'A')) && ziel(sh, e) === H + '/Documents',
        }),
        MAC(`<p>Auch der Finder kann versteckte Dateien zeigen. Öffne einen Ordner und drücke gleichzeitig <kbd>⌘</kbd> <kbd>⇧</kbd> <kbd>.</kbd> (Command, Umschalttaste und Punkt). Die versteckten Dateien erscheinen blass. Mit denselben Tasten verschwinden sie wieder.</p><p>Lösche nichts, was dort neu auftaucht. Es gehört zu deinen Programmen.</p>`),
      ],
    },
    /* ------------------------------------------------------------------ 5 */
    {
      id: 'cd', titel: 'Hinein und hinaus', kurz: 'Von Ordner zu Ordner gehen',
      neu: [['cd Ordner', 'geht in einen Ordner hinein'], ['cd ..', 'geht einen Ordner nach oben'], ['cd', 'geht nach Hause in deinen Benutzerordner'], ['cd -', 'geht dorthin zurück, wo du vorher warst']],
      inhalt: [
        T(`<p>Im Finder doppelklickst du auf einen Ordner, um ihn zu öffnen. Im Terminal schreibst du <code>cd</code> und den Namen. Das steht für „change directory“, also „Ordner wechseln“.</p>`),
        A('hinein', 'Geh in den Ordner <code>Documents</code>: <code>cd Documents</code>', {
          tipps: ['Zwischen <code>cd</code> und <code>Documents</code> gehört ein Leerzeichen.'], loesung: ['cd Documents'], pruefe: (e, sh) => ok(e, 'cd') && gleich(sh.pwd, H + '/Documents'),
          fertig: 'Es kommt keine Antwort, und das ist gut so. Zwei Dinge haben sich geändert: Im Prompt steht jetzt <code>Documents</code>, und das Finder-Fenster ist mitgegangen.',
        }),
        A('tiefer', 'Hier liegt ein Ordner <code>Rezepte</code>. Geh auch dort hinein.', {
          tipps: ['Wie eben: <code>cd</code>, Leerzeichen, Name des Ordners.', '<code>cd Rezepte</code>'], loesung: ['cd Rezepte'], pruefe: (e, sh) => ok(e, 'cd') && gleich(sh.pwd, H + '/Documents/Rezepte'),
        }),
        T(`<h3>Wieder nach oben</h3><p>Zum Hinausgehen gibt es einen festen Namen: Zwei Punkte <code>..</code> bedeuten immer „der Ordner darüber“. Damit kommst du Schritt für Schritt zurück.</p>`),
        A('hoch', 'Geh einen Ordner nach oben: <code>cd ..</code>', {
          tipps: ['Zwischen <code>cd</code> und den zwei Punkten steht ein Leerzeichen.'], loesung: ['cd ..'], pruefe: (e, sh, m, vorher) => ok(e, 'cd') && e.args[0] && e.args[0].startsWith('..') && sh.pwd.length < vorher.length,
        }),
        A('heim', 'Geh direkt nach Hause, egal wo du bist: <code>cd</code> ganz allein', {
          tipps: ['Nur die zwei Buchstaben und <kbd>Return</kbd>.'], loesung: ['cd'], pruefe: (e, sh) => ok(e, 'cd') && sh.pwd === H && (!e.args.length || e.args[0] === H),
          fertig: 'Merk dir das als Rettungsleine: Wenn du dich verlaufen hast, bringt dich <code>cd</code> immer zurück nach Hause.',
        }),
        A('zurueck', 'Mit <code>cd -</code> springst du dorthin zurück, wo du gerade warst. Probier es aus.', {
          tipps: ['<code>cd</code>, Leerzeichen, Minuszeichen.'], loesung: ['cd -'], pruefe: (e, sh) => ok(e, 'cd') && e.args[0] === '-',
          fertig: 'Der Mac nennt dir dabei gleich den Ordner, in dem du gelandet bist.',
        }),
        T(`<h3>Wenn der Ordner nicht da ist</h3><p>Du kannst nur in einen Ordner gehen, der auch hier liegt. Sonst meldet der Mac <code>no such file or directory</code>, also „diese Datei oder diesen Ordner gibt es nicht“. Dann hilft <code>ls</code>: Schau nach, was wirklich da ist und wie es geschrieben wird.</p>`),
        A('falsch', 'Versuch absichtlich, in einen Ordner zu gehen, den es nicht gibt.', {
          tipps: ['Zum Beispiel <code>cd Quatsch</code>'], loesung: ['cd Quatsch'], pruefe: (e) => e.typ === 'befehl' && e.name === 'cd' && e.status !== 0,
          fertig: 'Nichts passiert, du bist noch dort, wo du warst.',
        }),
      ],
    },
    /* ------------------------------------------------------------------ 6 */
    {
      id: 'pfade', titel: 'Absolute und relative Pfade', kurz: 'Zwei Arten, einen Weg zu beschreiben',
      neu: [['/Users/alex/Documents', 'absoluter Pfad: gilt von überall'], ['../Downloads', 'relativer Pfad: gilt von hier aus'], ['"Urlaub 2026"', 'Namen mit Leerzeichen in Anführungszeichen']],
      inhalt: [
        T(`<p>Stell dir vor, jemand fragt dich nach dem Weg. Du kannst auf zwei Arten antworten:</p>
<ul><li>„Berlin, Gartenstraße 5.“ Diese Adresse stimmt immer, egal wo der andere steht.</li><li>„Die nächste links.“ Das stimmt nur von dort, wo er gerade steht.</li></ul>
<p>Im Terminal ist es genauso. Ein <dfn>absoluter Pfad</dfn> beginnt mit <code>/</code> und beschreibt den ganzen Weg vom Anfang an. Ein <dfn>relativer Pfad</dfn> beginnt ohne Schrägstrich und zählt von dem Ordner aus, in dem du gerade bist.</p>`),
        A('absolut', 'Geh mit einem absoluten Pfad in den Ordner mit den Briefen: <code>cd /Users/alex/Documents/Briefe</code>', {
          tipps: ['Achte auf den Schrägstrich ganz am Anfang. Auf der deutschen Tastatur liegt er auf <kbd>⇧</kbd> <kbd>7</kbd>.'], loesung: ['cd /Users/alex/Documents/Briefe'],
          pruefe: (e, sh) => ok(e, 'cd') && gleich(sh.pwd, H + '/Documents/Briefe') && (e.args[0] || '')[0] === '/',
          fertig: 'Dieser Befehl hätte aus jedem Ordner funktioniert.',
        }),
        T(`<p>Der Ordner „Rezepte“ liegt neben „Briefe“. Von hier aus ist der Weg kurz: einmal hoch, dann in „Rezepte“ hinein. Beides passt in einen Pfad: <code>../Rezepte</code></p>`),
        A('relativ', 'Geh mit einem relativen Pfad hinüber: <code>cd ../Rezepte</code>', {
          tipps: ['Zwei Punkte, Schrägstrich, Name. Ohne Leerzeichen dazwischen.'], loesung: ['cd ../Rezepte'], pruefe: (e, sh) => ok(e, 'cd') && gleich(sh.pwd, H + '/Documents/Rezepte') && (e.args[0] || '').startsWith('..'),
        }),
        A('zweihoch', 'Geh mit einem einzigen Befehl zwei Ordner nach oben.', {
          tipps: ['Ein Schritt nach oben ist <code>..</code>. Zwei Schritte verbindest du mit einem Schrägstrich.', '<code>cd ../..</code>'], loesung: ['cd ../..'],
          pruefe: (e, sh) => ok(e, 'cd') && /^\.\.\/\.\.\/?$/.test(e.args[0] || ''), fertig: 'Du bist wieder in deinem Benutzerordner.',
        }),
        T(`<h3>Drei Abkürzungen</h3>
<table><tr><td><code>.</code></td><td>der Ordner, in dem du bist</td></tr><tr><td><code>..</code></td><td>der Ordner darüber</td></tr><tr><td><code>~</code></td><td>dein Benutzerordner</td></tr></table>
<p>Ein Pfad mit <code>~</code> am Anfang gilt von überall, denn der Mac macht daraus einen absoluten Pfad.</p>`),
        A('welle', 'Schau mit der Welle in deine Downloads: <code>ls ~/Downloads</code>', { tipps: ['Die Welle tippst du mit <kbd>⌥</kbd> <kbd>N</kbd> und danach der <kbd>Leertaste</kbd>. Oder nimm die Taste unter dem Terminal.'], loesung: ['ls ~/Downloads'], pruefe: (e, sh) => ok(e, 'ls') && ziel(sh, e) === H + '/Downloads' }),
        T(`<h3>Namen mit Leerzeichen</h3>
<p>Ein Leerzeichen trennt im Terminal immer zwei Dinge voneinander. Heißt ein Ordner „Urlaub 2026“, hält der Mac das für zwei Namen. Mit Anführungszeichen machst du klar, dass alles zusammengehört.</p>`),
        A('leer', 'Im Ordner <code>Pictures</code> liegt „Urlaub 2026“. Geh hinein: <code>cd "Pictures/Urlaub 2026"</code>', {
          tipps: ['Die Anführungszeichen stehen ganz am Anfang und ganz am Ende des Pfads.', 'Falls du nicht mehr zu Hause bist, gib vorher <code>cd</code> ein.'], loesung: ['cd', 'cd "Pictures/Urlaub 2026"'],
          pruefe: (e, sh) => ok(e, 'cd') && gleich(sh.pwd, H + '/Pictures/Urlaub 2026'), fertig: 'Statt Anführungszeichen siehst du manchmal auch <code>Urlaub\\ 2026</code>. Der umgekehrte Schrägstrich vor dem Leerzeichen bewirkt dasselbe.',
        }),
        W('art', 'Welcher dieser Pfade ist absolut?', {
          wahl: [['Documents/Briefe', 'Der beginnt ohne Schrägstrich, gilt also nur von hier aus: relativ.'], ['../Downloads', 'Die zwei Punkte zählen von deinem jetzigen Ordner aus: relativ.'], ['/Applications', 'Richtig. Er beginnt mit einem Schrägstrich, also ganz am Anfang.', true]],
        }),
        MAC(`<p>Lange Pfade musst du nicht tippen: Schreib <code>cd</code> und ein Leerzeichen. Zieh dann einen Ordner aus dem Finder in das Terminalfenster und drücke <kbd>Return</kbd>. Der Pfad wird für dich eingesetzt.</p>`),
      ],
    },
    /* ------------------------------------------------------------------ 7 */
    {
      id: 'tippen', titel: 'Leichter tippen', kurz: 'Tab, Pfeiltasten und Ctrl+C nehmen dir Arbeit ab',
      neu: [['Tab', 'ergänzt angefangene Namen'], ['Pfeil nach oben', 'holt frühere Befehle zurück'], ['Ctrl+C', 'bricht ab, was gerade läuft'], ['clear', 'räumt das Fenster auf']],
      inhalt: [
        T(`<p>Niemand tippt im Terminal alles aus. Drei Tasten nehmen dir das meiste ab.</p><h3>Die Tab-Taste</h3><p><kbd>⇥</kbd> liegt links neben dem Q und heißt „Tab“. Du tippst den Anfang eines Namens, drückst Tab, und der Mac schreibt den Rest. Auf dem Handy findest du die Taste unter dem Terminal.</p>`),
        A('tab', 'Tippe <code>cd Doc</code> und drücke dann <kbd>⇥</kbd>. Schicke den fertigen Befehl mit <kbd>Return</kbd> ab.', {
          tipps: ['Drücke nach <code>Doc</code> nicht Return, sondern Tab. Aus <code>Doc</code> wird <code>Documents/</code>.'], loesung: ['\tcd Doc', 'cd Documents/'], pruefe: (e, sh, m) => { if (e.typ === 'tab' && e.ergaenzt) m.tab = true; return !!m.tab && ok(e, 'cd') && gleich(sh.pwd, H + '/Documents'); },
          fertig: 'Tab schützt dich auch vor Tippfehlern: Was der Mac ergänzt, gibt es wirklich.',
        }),
        T(`<p>Passen mehrere Namen, zeigt der Mac sie dir. Tippe dann einen Buchstaben mehr und drücke noch einmal Tab. Leerzeichen in Namen schreibt Tab gleich richtig für dich.</p>`),
        A('mehrere', 'Geh mit <code>cd</code> nach Hause. Tippe dann <code>cd Do</code> und drücke <kbd>⇥</kbd>.', {
          tipps: ['Zuerst <code>cd</code> und Return, dann <code>cd Do</code> und Tab.'], loesung: ['cd', '\tcd Do'], pruefe: (e) => e.typ === 'tab' && !!e.liste && e.liste.length > 1,
          fertig: 'Zwei Ordner beginnen mit „Do“: <code>Documents</code> und <code>Downloads</code>. Lösche die angefangene Zeile mit <kbd>Ctrl</kbd> <kbd>C</kbd> oder tippe weiter.',
        }),
        T(`<h3>Die Pfeiltasten</h3><p>Mit <kbd>↑</kbd> holst du den letzten Befehl zurück, mit weiteren Schritten auch ältere. Mit <kbd>↓</kbd> geht es wieder nach vorn. Einen zurückgeholten Befehl kannst du ändern oder gleich noch einmal abschicken.</p>`),
        A('pfeil', 'Hole mit <kbd>↑</kbd> einen früheren Befehl zurück und schicke ihn mit <kbd>Return</kbd> ab.', {
          tipps: ['Drücke <kbd>↑</kbd> einmal oder mehrmals, dann <kbd>Return</kbd>.'], loesung: ['\u2191'], pruefe: (e, sh, m) => { if (e.typ === 'verlauf') m.v = true; return !!m.v && e.typ === 'befehl'; },
        }),
        T(`<h3>Abbrechen mit Ctrl+C</h3><p>Manchmal wartet ein Befehl, und du weißt nicht worauf. Dann hilft <kbd>Ctrl</kbd> <kbd>C</kbd>. Halte dafür die Taste „control“ gedrückt und tippe C. Das ist etwas anderes als <kbd>⌘</kbd> <kbd>C</kbd>, womit du kopierst.</p><p>Der Befehl <code>cat</code> zeigt normalerweise eine Datei. Vergisst du, welche, wartet er und wiederholt nur, was du tippst.</p>`),
        A('ctrlc', 'Gib <code>cat</code> ohne etwas dahinter ein. Befreie dich dann mit <kbd>Ctrl</kbd> <kbd>C</kbd>.', {
          tipps: ['Nach <code>cat</code> und Return erscheint kein Prompt. Jetzt <kbd>Ctrl</kbd> <kbd>C</kbd> drücken. Auf dem Handy nimmst du die Taste unter dem Terminal.'], loesung: ['cat', '\x03'], pruefe: (e) => e.typ === 'abbruch' && e.modus === 'eingabe',
          fertig: 'Der Prompt ist wieder da. Mit Ctrl+C kommst du fast überall wieder heraus.',
        }),
        A('clear', 'Räum das Fenster auf: <code>clear</code>', { tipps: ['Tippe <code>clear</code> und drücke <kbd>Return</kbd>.'], loesung: ['clear'], pruefe: (e) => ok(e, 'clear'), fertig: 'Nur die Anzeige ist leer. Deine Dateien sind alle noch da.' }),
        T(`<h3>Schwierige Zeichen auf der deutschen Mac-Tastatur</h3>
<table><tr><td><code>~</code></td><td><kbd>⌥</kbd> <kbd>N</kbd>, dann <kbd>Leertaste</kbd></td></tr><tr><td><code>/</code></td><td><kbd>⇧</kbd> <kbd>7</kbd></td></tr><tr><td><code>\\</code></td><td><kbd>⇧</kbd> <kbd>⌥</kbd> <kbd>7</kbd></td></tr><tr><td><code>|</code></td><td><kbd>⌥</kbd> <kbd>7</kbd></td></tr></table>
<p><kbd>⌥</kbd> heißt „Option“, <kbd>⇧</kbd> ist die Umschalttaste für große Buchstaben. Den senkrechten Strich brauchst du in diesem Kurs nicht, du wirst ihm aber in Anleitungen begegnen.</p>`),
      ],
    },
    /* ------------------------------------------------------------------ 8 */
    {
      id: 'programme', titel: 'Befehle sind kleine Programme', kurz: 'Wie ein Befehl aufgebaut ist und wo er herkommt',
      neu: [['which ls', 'zeigt, wo ein Programm liegt'], ['man ls', 'öffnet das Handbuch zu einem Befehl'], ['--help', 'zeigt bei vielen Programmen eine Kurzhilfe']],
      inhalt: [
        T(`<p>Was ist ein Befehl eigentlich? Meistens ein kleines Programm, das irgendwo auf deinem Mac als Datei liegt, so wie Safari auch. Es hat nur kein Fenster. Wenn du <code>ls</code> eingibst, sucht die Shell das Programm „ls“ und startet es. Es schreibt sein Ergebnis ins Terminal und beendet sich wieder.</p>`),
        A('which', 'Frag, wo das Programm <code>ls</code> liegt: <code>which ls</code>', {
          tipps: ['„which“ ist Englisch für „welches“.'], loesung: ['which ls'], pruefe: (e) => ok(e, 'which') && e.args.includes('ls'), fertig: 'Das Programm liegt im Ordner <code>/bin</code> und heißt <code>ls</code>.',
        }),
        A('bin', 'Schau dir an, welche Programme dort noch liegen: <code>ls /bin</code>', {
          tipps: ['<code>ls</code>, Leerzeichen, <code>/bin</code>'], loesung: ['ls /bin'], pruefe: (e, sh) => ok(e, 'ls') && ziel(sh, e) === '/bin', fertig: 'Einige kennst du schon: <code>ls</code>, <code>date</code>, <code>cat</code>. Jede dieser Dateien ist ein Befehl.',
        }),
        T(`<h3>Die drei Teile eines Befehls</h3>
<p class="satz"><span data-teil="Programm">ls</span> <span data-teil="Option">-l</span> <span data-teil="Argument">Documents</span></p>
<ul><li>Das <b>Programm</b>: Was soll arbeiten?</li><li>Die <b>Option</b>: Wie soll es arbeiten? Optionen beginnen mit <code>-</code> oder <code>--</code>.</li><li>Das <dfn>Argument</dfn>: Womit soll es arbeiten? Oft ist das eine Datei oder ein Ordner.</li></ul>
<p>Das Programm bekommt diese Teile beim Start mit, liest sie und richtet sich danach. Optionen und Argumente zusammen heißen auch <dfn>Parameter</dfn>.</p>`),
        W('teile', 'Was ist in <code>ls -a Downloads</code> das Argument?', {
          wahl: [['ls', 'Das ist das Programm.'], ['-a', 'Das ist eine Option. Du erkennst sie am Minuszeichen.'], ['Downloads', 'Ja. Damit soll das Programm arbeiten.', true]],
        }),
        T(`<h3>Die Ausnahme: cd</h3><p>Ein paar Befehle sind keine eigenen Programme, sondern in die Shell eingebaut. <code>cd</code> gehört dazu, und das hat einen guten Grund: Ein eigenes Programm könnte nur für sich selbst den Ordner wechseln, nicht für dein Terminal.</p>`),
        A('which-cd', 'Überprüfe es: <code>which cd</code>', { tipps: ['Wie eben, nur mit <code>cd</code> statt <code>ls</code>.'], loesung: ['which cd'], pruefe: (e) => ok(e, 'which') && e.args.includes('cd'), fertig: '„shell built-in command“ heißt „in die Shell eingebauter Befehl“.' }),
        T(`<h3>Selbst nachschlagen</h3><p>Du musst dir keine Optionen merken. Zu fast jedem Befehl gibt es ein Handbuch auf Englisch. Du öffnest es mit <code>man</code>, kurz für „manual“. Darin blätterst du mit der <kbd>Leertaste</kbd> weiter, mit <kbd>↑</kbd> und <kbd>↓</kbd> Zeile für Zeile. Mit <kbd>Q</kbd> gehst du wieder hinaus.</p>`),
        A('man', 'Öffne das Handbuch zu <code>ls</code>: <code>man ls</code>. Schließe es mit <kbd>Q</kbd> wieder.', {
          tipps: ['Nach <code>man ls</code> siehst du das Handbuch. Drücke die Taste Q, um es zu verlassen.'], loesung: ['man ls', 'q'], pruefe: (e) => e.typ === 'handbuchZu' && e.name === 'ls', fertig: 'Wer beim ersten Mal nicht weiß, wie man hier herauskommt, ist in guter Gesellschaft. Q steht für „quit“, also „beenden“.',
        }),
        T(`<p>Viele Programme verstehen auch <code>--help</code> und zeigen dann eine kurze Hilfe. Die Befehle, die Apple mitliefert, kennen diese Option oft nicht. Sie melden dann einen Fehler und zeigen darunter, wie man sie benutzt. Diese Zeile beginnt mit <code>usage</code>, also „Benutzung“, und hilft auch.</p>`),
        A('help', 'Probier es aus: <code>mkdir --help</code>', { tipps: ['Zwei Minuszeichen vor <code>help</code>, ohne Leerzeichen dazwischen.'], loesung: ['mkdir --help'], pruefe: (e) => e.typ === 'befehl' && e.args.includes('--help'), fertig: 'Unter der Fehlermeldung steht der Aufbau: Was in eckigen Klammern steht, darfst du weglassen. Was dieser Befehl macht, lernst du jetzt gleich.' }),
      ],
    },
    /* ------------------------------------------------------------------ 9 */
    {
      id: 'dateien', titel: 'Dateien und Ordner', kurz: 'Anlegen, ansehen, kopieren, umbenennen, löschen',
      neu: [['mkdir Name', 'legt einen Ordner an'], ['touch Datei', 'legt eine leere Datei an'], ['cat Datei', 'zeigt den Text einer Datei'], ['cp Quelle Ziel', 'kopiert eine Datei, mit -R auch einen Ordner'], ['mv Quelle Ziel', 'verschiebt oder benennt um'], ['rm Datei', 'löscht eine Datei sofort, mit -r auch einen Ordner'], ['open Datei', 'öffnet wie ein Doppelklick']],
      inhalt: [
        T(`<p>Jetzt arbeitest du mit Dateien. Alles hier kennst du aus dem Finder, nur gibst du es als Befehl ein. Schau dabei auf das Finder-Fenster: Es ändert sich mit.</p>`),
        A('mkdir', 'Lege einen Ordner namens <code>Projekt</code> an: <code>mkdir Projekt</code>', { tipps: ['„mkdir“ steht für „make directory“, also „Ordner machen“. Falls du nicht zu Hause bist, gib vorher <code>cd</code> ein.'], loesung: ['mkdir Projekt'], pruefe: (e, sh) => ok(e, 'mkdir') && sh.suche('Projekt').k !== undefined, fertig: 'Der Ordner ist da. Im Finder wäre das „Neuer Ordner“.' }),
        A('hinein9', 'Geh in den neuen Ordner hinein.', { tipps: ['<code>cd Projekt</code>'], loesung: ['cd Projekt'], pruefe: (e, sh) => ok(e, 'cd') && /\/Projekt$/i.test(sh.pwd) }),
        A('touch', 'Lege eine leere Datei an: <code>touch notiz.txt</code>', { tipps: ['Der Teil nach dem Punkt, <code>txt</code>, sagt, dass es eine Textdatei ist.'], loesung: ['touch notiz.txt'], pruefe: (e, sh) => ok(e, 'touch') && !!sh.suche('notiz.txt').k }),
        T(`<h3>Dateien lesen</h3><p>Mit <code>cat</code> zeigst du den Inhalt einer Textdatei direkt im Terminal.</p>`),
        A('cat', 'Lies die Einkaufsliste: <code>cat ~/Documents/Einkaufsliste.txt</code>', { tipps: ['Tippe <code>cat ~/Doc</code>, drücke Tab, tippe <code>Ein</code> und drücke wieder Tab.'], loesung: ['cat ~/Documents/Einkaufsliste.txt'], pruefe: (e) => ok(e, 'cat') && e.args.some((a) => /Einkaufsliste\.txt$/i.test(a)) }),
        T(`<h3>Kopieren und umbenennen</h3><p>Beide Befehle brauchen zwei Argumente: erst die Quelle, dann das Ziel. <code>cp</code> steht für „copy“, <code>mv</code> für „move“, also „bewegen“.</p>`),
        A('cp', 'Kopiere die Einkaufsliste hierher: <code>cp ~/Documents/Einkaufsliste.txt .</code>', { tipps: ['Der Punkt am Ende ist wichtig. Er bedeutet „in den Ordner, in dem ich gerade bin“.'], loesung: ['cp ~/Documents/Einkaufsliste.txt .'], pruefe: (e, sh) => ok(e, 'cp') && !!sh.suche('Einkaufsliste.txt').k && /\/Projekt$/i.test(sh.pwd) }),
        A('mv', 'Benenne die Kopie um: <code>mv Einkaufsliste.txt liste.txt</code>', { tipps: ['Umbenennen heißt für das Terminal: am selben Ort unter neuem Namen ablegen.'], loesung: ['mv Einkaufsliste.txt liste.txt'], pruefe: (e, sh) => ok(e, 'mv') && !!sh.suche('liste.txt').k && !sh.suche('Einkaufsliste.txt').k, fertig: 'Ist das Ziel ein Ordner, wird die Datei dorthin verschoben. Sonst bekommt sie den neuen Namen. Gibt es das Ziel schon, wird es ohne Nachfrage ersetzt.' }),
        T(`<div class="achtung"><h3>Löschen ohne Papierkorb</h3><p><code>rm</code> steht für „remove“, also „entfernen“. Anders als im Finder landet nichts im Papierkorb. Die Datei ist sofort weg, ohne Nachfrage. Schau darum vor jedem <code>rm</code> genau hin, was dahinter steht. Mit <code>rm -i</code> fragt der Mac vorher nach: <code>y</code> heißt ja, <code>n</code> heißt nein.</p></div>`),
        A('rm', 'Lösche die leere Datei: <code>rm notiz.txt</code>', { tipps: ['Prüfe mit <code>ls</code>, ob sie noch da ist.'], loesung: ['rm notiz.txt'], pruefe: (e, sh) => e.typ === 'befehl' && !sh.suche('notiz.txt').k && /\/Projekt$/i.test(sh.pwd) }),
        A('rmr', 'Geh mit <code>cd ..</code> nach oben und lösche den ganzen Ordner: <code>rm -r Projekt</code>', { tipps: ['Ordner löscht <code>rm</code> nur mit der Option <code>-r</code>. Ohne sie meldet der Mac „is a directory“, also „ist ein Ordner“.'], loesung: ['cd ..', 'rm -r Projekt'], pruefe: (e, sh) => ok(e, 'rm') && !da(sh, H + '/Projekt') }),
        T(`<h3>Wie ein Doppelklick</h3><p>Mit <code>open</code> öffnest du etwas so, als hättest du es im Finder doppelt angeklickt. Besonders praktisch ist <code>open .</code>: Damit öffnet sich der Ordner, in dem du gerade bist, als Finder-Fenster.</p>`),
        A('open', 'Probier es aus: <code>open .</code>', { tipps: ['<code>open</code>, Leerzeichen, Punkt.'], loesung: ['open .'], pruefe: (e) => ok(e, 'open') }),
        MAC(`<p>Lege im echten Terminal mit <code>mkdir Uebung</code> einen Ordner an und öffne ihn mit <code>open Uebung</code>. So siehst du, dass Finder und Terminal denselben Ordner meinen. Löschen kannst du ihn danach im Finder.</p>`),
      ],
    },
    /* ------------------------------------------------------------------ 10 */
    {
      id: 'allesdatei', titel: '(Fast) alles ist eine Datei', kurz: 'Warum auch Laufwerke und Geräte im Ordnerbaum stehen',
      neu: [['> datei', 'schreibt die Ausgabe in eine Datei und ersetzt ihren Inhalt'], ['tty', 'zeigt, welches Gerät dein Terminalfenster ist'], ['/dev', 'Ordner mit den Geräten'], ['/Volumes', 'Ordner mit den Laufwerken']],
      inhalt: [
        T(`<p>Diese Lektion ist etwas zum Staunen. Sie erklärt eine Idee, die auf den ersten Blick seltsam wirkt, und du brauchst sie nicht sofort.</p>
<p>Dein Mac gehört zu einer Familie von Systemen, die <dfn>Unix</dfn> heißt. Dort gibt es nur <em>einen</em> großen Ordnerbaum, und in ihm steht fast alles: nicht nur Dokumente und Programme, sondern auch Laufwerke und Geräte. Jedes Ding hat einen Namen und einen Pfad.</p>
<h3>Ein USB-Stick ist ein Ordner</h3><p>Steckst du einen USB-Stick an, erscheint er im Finder links in der Seitenleiste. Im Ordnerbaum taucht er unter <code>/Volumes</code> auf.</p>`),
        A('volumes', 'Schau nach, welche Laufwerke da sind: <code>ls /Volumes</code>', { tipps: ['Achte auf das große V.'], loesung: ['ls /Volumes'], pruefe: (e, sh) => ok(e, 'ls') && ziel(sh, e) === '/Volumes', fertig: '„Macintosh HD“ ist dein eingebautes Laufwerk. Der USB-Stick liegt daneben wie ein gewöhnlicher Ordner.' }),
        T(`<h3>Eine App ist auch ein Ordner</h3><p>Im Finder sieht eine App aus wie eine einzige Datei. Das Terminal zeigt, dass es ein Ordner ist, dessen Name auf <code>.app</code> endet.</p>`),
        A('app', 'Schau in die App „Terminal“ hinein: <code>ls /System/Applications/Utilities/Terminal.app/Contents</code>', { tipps: ['Tab hilft: Tippe <code>ls /Sys</code>, Tab, <code>App</code>, Tab, <code>Ut</code>, Tab, <code>Ter</code>, Tab.'], loesung: ['ls /System/Applications/Utilities/Terminal.app/Contents'], pruefe: (e, sh) => ok(e, 'ls') && /\/Terminal\.app(\/|$)/.test(ziel(sh, e) || ''), fertig: 'Im Finder geht das übrigens auch: Klicke mit der rechten Maustaste auf eine App und wähle „Paketinhalt zeigen“.' }),
        T(`<h3>Geräte im Ordner /dev</h3>
<p>„dev“ steht für „devices“, also Geräte. Was dort liegt, sind keine Dateien auf der Festplatte. Es sind Türen zu Geräten, die so tun, als wären sie Dateien. Woran erkennst du sie? Am ersten Buchstaben in <code>ls -l</code>:</p>
<table><tr><td><code>-</code></td><td>eine gewöhnliche Datei</td></tr><tr><td><code>d</code></td><td>ein Ordner („directory“)</td></tr><tr><td><code>l</code></td><td>ein Verweis auf etwas anderes („link“)</td></tr><tr><td><code>c</code></td><td>ein Gerät, das Zeichen für Zeichen arbeitet, etwa dein Terminalfenster</td></tr><tr><td><code>b</code></td><td>ein Gerät, das in Blöcken arbeitet, etwa ein Laufwerk</td></tr></table>`),
        A('disk', 'Schau dir dein eingebautes Laufwerk als „Datei“ an: <code>ls -l /dev/disk0</code>', { tipps: ['Am Ende steht eine Null, kein O.'], loesung: ['ls -l /dev/disk0'], pruefe: (e, sh) => ok(e, 'ls') && hat(e, 'l') && e.args.some((a) => a.startsWith('/dev')), fertig: 'Die Zeile beginnt mit <code>b</code>: ein Laufwerk. Wo sonst die Größe steht, steht hier eine Gerätenummer.' }),
        T(`<h3>In Dateien schreiben</h3><p>Bisher erschien jede Ausgabe im Fenster. Mit <code>&gt;</code> schickst du sie stattdessen woandershin, zum Beispiel in eine Datei. Lies das Zeichen als Pfeil. Aber Vorsicht: Gibt es die Datei schon, wird ihr Inhalt ohne Nachfrage ersetzt.</p>`),
        A('schreib', 'Schreib „Hallo“ in eine Datei: <code>echo Hallo &gt; gruss.txt</code>', { tipps: ['Das Zeichen <code>&gt;</code> liegt links unten neben dem Y, zusammen mit der Umschalttaste.'], loesung: ['echo Hallo > gruss.txt'], pruefe: (e, sh) => e.typ === 'befehl' && e.status === 0 && e.umleitung && !!e.ziel && !e.ziel.startsWith('/dev'), fertig: 'Im Fenster erscheint nichts, denn der Text ist in der Datei gelandet. Mit <code>cat gruss.txt</code> kannst du nachsehen.' }),
        T(`<p>Jetzt kommt der Trick. Auch dein Terminalfenster ist ein Gerät mit einem Namen.</p>`),
        A('tty', 'Frag, wie dein Fenster heißt: <code>tty</code>', { tipps: ['Drei Buchstaben: T, T, Y.'], loesung: ['tty'], pruefe: (e) => ok(e, 'tty') }),
        A('schreibtty', 'Schreib „Hallo“ jetzt in dieses Gerät: <code>echo Hallo &gt; /dev/ttys000</code>', { tipps: ['Es ist derselbe Befehl wie eben, nur steht hinter <code>&gt;</code> der Name deines Fensters.'], loesung: ['echo Hallo > /dev/ttys000'], pruefe: (e) => e.typ === 'befehl' && e.status === 0 && e.umleitung && /^\/dev\/tty/.test(e.ziel || ''), fertig: 'Der Text steht in deinem Fenster! Das Programm <code>echo</code> hat beide Male dasselbe getan: in eine „Datei“ geschrieben. Nur war das Ziel einmal eine echte Datei und einmal ein Gerät.' }),
        T(`<p>Genau darum ist die Idee so nützlich: Ein Programm muss nicht wissen, ob es mit einer Datei, einem Laufwerk oder einem Fenster spricht. Es liest und schreibt immer auf dieselbe Weise.</p>
<p>Ein besonders kurioses Gerät ist <code>/dev/null</code>. Es verschluckt alles, was du hineinschickst. Man nimmt es, wenn man eine Ausgabe nicht sehen möchte.</p>`),
        A('null', 'Schick einen Text ins Nichts: <code>echo Geheimnis &gt; /dev/null</code>', { tipps: ['Das Wort heißt „null“, mit zwei L.'], loesung: ['echo Geheimnis > /dev/null'], pruefe: (e) => e.typ === 'befehl' && e.status === 0 && e.umleitung && e.ziel === '/dev/null' }),
        T(`<h3>Warum „fast“ alles?</h3><p>„Alles ist eine Datei“ ist eine Faustregel, kein Gesetz. Auf dem Mac stehen zum Beispiel Netzwerkverbindungen und laufende Programme nicht als Dateien im Ordnerbaum.</p>
<div class="achtung"><h3>Nur gucken, nicht schreiben</h3><p>Schau dir Geräte ruhig an, aber schreib niemals mit <code>&gt;</code> in etwas, das <code>/dev/disk</code> heißt. Das ist dein ganzes Laufwerk. Der Mac schützt dich zwar davor, doch verlass dich nicht darauf.</p></div>`),
        MAC(`<p>Öffne zwei echte Terminalfenster. Gib in einem <code>tty</code> ein und schreib vom anderen aus mit <code>echo Hallo &gt;</code> und diesem Namen dort hinein. Dein Text erscheint im anderen Fenster.</p>`),
      ],
    },
    /* ------------------------------------------------------------------ 11 */
    {
      id: 'rechte', titel: 'Rechte', kurz: 'Wer was darf und wann du sudo brauchst',
      neu: [['Permission denied', 'Meldung: Das darfst du nicht'], ['sudo Befehl', 'führt einen Befehl mit Verwalterrechten aus']],
      inhalt: [
        T(`<p>Dein Mac passt auf, dass nicht jeder alles darf. Sonst könnte ein Tippfehler oder ein fremdes Programm wichtige Teile des Systems zerstören. Jede Datei und jeder Ordner hat darum einen Besitzer und eine Liste von Rechten.</p>
<p>In der langen Liste von <code>ls -l</code> stehen sie ganz vorn:</p>
<p class="prompt-bild"><span data-teil="Typ">-</span><span data-teil="Besitzer">rw-</span><span data-teil="Gruppe">r--</span><span data-teil="alle anderen">r--</span></p>
<ul><li><code>r</code> heißt „read“: Lesen ist erlaubt.</li><li><code>w</code> heißt „write“: Ändern ist erlaubt.</li><li><code>x</code> heißt „execute“: Ausführen ist erlaubt. Bei Ordnern bedeutet es, dass man hineingehen darf.</li><li><code>-</code> heißt: nicht erlaubt.</li></ul>`),
        A('lesen', 'Schau dir die Rechte deiner Dokumente an: <code>ls -l Documents</code>', { tipps: ['Falls du nicht zu Hause bist, gib vorher <code>cd</code> ein.'], loesung: ['ls -l Documents'], pruefe: (e) => ok(e, 'ls') && hat(e, 'l'), fertig: 'Hinter den Rechten steht der Besitzer, hier <code>alex</code>, und danach die Gruppe, hier <code>staff</code>. Zur Gruppe <code>staff</code> gehören auf dem Mac die normalen Benutzer.' }),
        W('rwx', 'Eine Datei zeigt <code>-rw-r--r--</code>. Was dürfen die anderen Benutzer?', { wahl: [['Lesen und ändern', 'Das darf nur der Besitzer: Bei ihm steht <code>rw-</code>.'], ['Nur lesen', 'Richtig. Ganz rechts steht <code>r--</code>.', true], ['Gar nichts', 'Dann stünde ganz rechts <code>---</code>.']] }),
        T(`<h3>„Permission denied“</h3><p>Das heißt „Erlaubnis verweigert“. Du begegnest der Meldung vor allem bei Dateien, die dem System gehören.</p>`),
        A('verboten', 'Versuch, im Ordner <code>/Library</code> etwas anzulegen: <code>mkdir /Library/Test</code>', { tipps: ['Es soll nicht klappen. Genau das wollen wir sehen.'], loesung: ['mkdir /Library/Test'], pruefe: (e) => e.typ === 'befehl' && e.status !== 0 && e.args.some((a) => a.startsWith('/Library')), fertig: 'Der Ordner <code>/Library</code> gehört nicht dir, sondern <code>root</code>. So heißt der oberste Verwalter jedes Mac.' }),
        T(`<h3>Einmal Verwalter sein: sudo</h3>
<p>Auf dem Mac gibt es Benutzer mit und ohne Verwalterrechte. Wer Verwalter ist, siehst du unter Systemeinstellungen &gt; „Benutzer:innen &amp; Gruppen“. Als Verwalter kannst du einen einzelnen Befehl mit den Rechten von <code>root</code> ausführen: Du schreibst <code>sudo</code> davor.</p>
<p>Der Mac fragt dann nach deinem Anmeldepasswort. <b>Beim Tippen siehst du nichts</b>, keine Punkte und keine Sternchen. Das ist Absicht. Tippe einfach weiter und drücke <kbd>Return</kbd>. Danach fragt er ein paar Minuten lang nicht noch einmal.</p>
<p>In diesem Kurs lautet das Passwort <code>kurs</code>. Gib hier nie dein echtes Passwort ein.</p>`),
        A('sudo', 'Frag mit Verwalterrechten, wer du bist: <code>sudo whoami</code>', { tipps: ['Gib danach das Passwort <code>kurs</code> ein. Du siehst dabei nichts, das ist richtig so.'], loesung: ['sudo whoami', 'kurs'], pruefe: (e) => (e.typ === 'sudo' || (ok(e, 'sudo') && !e.gewartet)) && e.args[0] === 'whoami' && e.status === 0, fertig: 'Für diesen einen Befehl warst du <code>root</code>. Gib noch einmal <code>whoami</code> ohne <code>sudo</code> ein, und du bist wieder du selbst.' }),
        T(`<div class="achtung"><h3>Wann du sudo nimmst</h3><p>Nur, wenn du genau weißt, was der Befehl tut und warum er diese Rechte braucht. „Permission denied“ ist kein Grund, blind <code>sudo</code> davorzusetzen. Frag dich zuerst: Bin ich im richtigen Ordner? Gehört mir die Datei? Kopiere niemals einen Befehl mit <code>sudo</code> aus dem Internet, den du nicht verstehst.</p></div>
<h3>Was nicht einmal root darf</h3><p>Den wichtigsten Teil des Systems schützt der Mac vor jedem, auch vor <code>root</code>.</p>`),
        A('system', 'Versuch es mit vollen Rechten: <code>sudo mkdir /System/Test</code>', { tipps: ['Falls nach dem Passwort gefragt wird: <code>kurs</code>'], loesung: ['sudo mkdir /System/Test', 'kurs'], pruefe: (e) => (e.typ === 'sudo' || e.typ === 'befehl') && e.status !== 0 && !e.gewartet && e.args.some((a) => a.startsWith('/System')), fertig: '„Read-only file system“ heißt „Dateisystem nur zum Lesen“. Hier kommt niemand hinein, auch nicht aus Versehen.' }),
        T(`<h3>Wenn der Mac selbst nachfragt</h3>
<p>Es gibt noch einen zweiten Schutz, und der gilt für Apps. Greift das Terminal zum ersten Mal auf deine Dokumente zu, erscheint ein Fenster:</p>
<div class="dialog"><b>„Terminal“ möchte Zugriff auf Dateien in deinem Ordner „Dokumente“.</b><span class="knoepfe"><i>Nicht erlauben</i><i>Erlauben</i></span></div>
<p>Hast du gerade selbst einen Befehl für diesen Ordner eingegeben, kannst du das erlauben. Kommt die Frage aus heiterem Himmel, lehnst du ab. Ändern kannst du deine Wahl später in den Systemeinstellungen unter „Datenschutz &amp; Sicherheit“.</p>`),
      ],
    },
    /* ------------------------------------------------------------------ 12 */
    {
      id: 'gatekeeper', titel: 'Gatekeeper', kurz: 'Was der Türsteher des Mac prüft und was du dann tust',
      neu: [['Gatekeeper', 'prüft Apps, bevor sie zum ersten Mal starten'], ['Dennoch öffnen', 'Ausnahme in den Systemeinstellungen, nur wenn du der Quelle sicher vertraust']],
      inhalt: [
        T(`<p>Lädst du eine App aus dem Internet und öffnest sie zum ersten Mal, prüft der Mac sie. Diese Kontrolle heißt <dfn>Gatekeeper</dfn>, auf Deutsch „Torwächter“. Er stellt drei Fragen:</p>
<ol><li>Von wem ist die App? Entwickler können ihre Apps unterschreiben. Diese <dfn>Signatur</dfn> zeigt, wer sie gemacht hat.</li><li>Ist sie noch so, wie der Entwickler sie gemacht hat? Wurde etwas verändert, stimmt die Signatur nicht mehr.</li><li>Hat Apple sie geprüft? Entwickler schicken ihre App dafür an Apple. Findet Apple keine Schadsoftware, bekommt sie eine <dfn>Beglaubigung</dfn>.</li></ol>
<p>In dieser Lektion brauchst du das Terminal nicht. Du entscheidest in fünf Fällen, was zu tun ist.</p>
<h3>Fall 1: aus dem App Store</h3><p>Apple prüft jede App, bevor sie in den App Store kommt. Diese Apps öffnen sich ohne Warnung.</p>
<h3>Fall 2: aus dem Internet, von Apple geprüft</h3>
<div class="dialog"><b>„Malstudio“ ist eine aus dem Internet geladene App. Möchtest du sie wirklich öffnen?</b><p>Apple hat sie auf Malware überprüft und keine gefunden.</p><span class="knoepfe"><i>Abbrechen</i><i>Öffnen</i></span></div>
<p>„Malware“ ist ein anderes Wort für Schadsoftware. Hier ist die Prüfung bestanden. Der Mac möchte nur wissen, ob du die App wirklich starten wolltest.</p>`),
        W('fall2', 'Du hast „Malstudio“ gerade selbst von der Seite des Herstellers geladen. Was tust du?', { wahl: [['Öffnen', 'Richtig. Du kennst die Quelle, und Apple hat nichts gefunden.', true], ['In den Papierkorb legen', 'Das ist nicht nötig. Nur wenn du die App gar nicht selbst geladen hast, solltest du abbrechen.']] }),
        T(`<h3>Fall 3: Apple kennt die App nicht</h3>
<div class="dialog"><b>„Notizhelfer“ nicht geöffnet</b><p>Apple konnte nicht überprüfen, ob „Notizhelfer“ frei von Schadsoftware ist, die deinen Mac beschädigen oder deine Privatsphäre verletzen kann.</p><span class="knoepfe"><i>In den Papierkorb legen</i><i>Fertig</i></span></div>
<p>Das heißt nicht, dass die App gefährlich ist. Es heißt: Niemand hat sie geprüft. Einen Knopf zum Öffnen gibt es hier mit Absicht nicht. Jetzt kommt es darauf an, wie sicher du dir bei der Quelle bist.</p>`),
        W('fall3a', 'Die App kam als Anhang einer Mail, die du nicht erwartet hast. Was tust du?', { wahl: [['In den Papierkorb legen', 'Richtig. Unbekannte Quelle und keine Prüfung: weg damit.', true], ['In den Systemeinstellungen erlauben', 'Bitte nicht. Genau so kommt Schadsoftware auf einen Mac.']] }),
        W('fall3b', 'Eine Freundin hat die App selbst geschrieben. Du hast sie angerufen, und sie bestätigt, dass die Datei von ihr ist. Was kannst du tun?', { wahl: [['Auf „Fertig“ klicken und die App bewusst erlauben', 'Ja, das ist vertretbar. Du hast die Quelle auf einem anderen Weg geprüft. Wie das geht, steht gleich darunter.', true], ['Gatekeeper ganz abschalten', 'Nein. Dann wäre dein Mac bei jeder App ungeschützt. Eine einzelne Ausnahme reicht.']] }),
        T(`<h3>So erlaubst du eine einzelne App</h3>
<ol><li>Versuch, die App zu öffnen, und klicke im Hinweis auf „Fertig“.</li><li>Klicke oben links auf das Apple-Zeichen und dann auf „Systemeinstellungen“.</li><li>Wähle links „Datenschutz &amp; Sicherheit“ und scrolle nach unten zu „Sicherheit“.</li><li>Dort steht ein Hinweis mit dem Namen der App. Klicke auf „Dennoch öffnen“. Siehst du zuerst nur „Öffnen“, klicke darauf.</li><li>Der Mac warnt dich noch einmal. Bestätige das Öffnen und gib dein Anmeldepasswort ein.</li></ol>
<p>Der Knopf ist nur etwa eine Stunde lang da, nachdem du versucht hast, die App zu öffnen. Danach öffnest du sie einfach noch einmal, und er erscheint wieder. Hast du die App erlaubt, startet sie künftig ganz normal mit einem Doppelklick.</p>`),
        W('wo', 'Wo findest du „Dennoch öffnen“?', { wahl: [['Im Warnfenster selbst', 'Dort gibt es nur „In den Papierkorb legen“ und „Fertig“.'], ['In den Systemeinstellungen unter „Datenschutz & Sicherheit“', 'Genau, ganz unten im Abschnitt „Sicherheit“.', true], ['Im App Store', 'Der App Store hat damit nichts zu tun.']] }),
        T(`<h3>Fall 4: Die App ist beschädigt</h3>
<div class="dialog"><b>„Videoschnitt“ ist beschädigt und kann nicht geöffnet werden.</b><p>Es empfiehlt sich, das Objekt in den Papierkorb zu bewegen.</p></div>
<p>Die App ist nicht mehr so, wie der Entwickler sie gemacht hat. Vielleicht ist beim Laden etwas schiefgegangen, vielleicht hat jemand sie verändert. Von außen kannst du das nicht unterscheiden.</p>`),
        W('fall4', 'Was tust du mit der beschädigten App?', { wahl: [['Eine Anleitung suchen, wie man sie trotzdem öffnet', 'Nein. Solche Anleitungen schalten genau den Schutz aus, den du hier brauchst.'], ['In den Papierkorb legen und direkt beim Hersteller neu laden', 'Richtig. Kommt die Meldung wieder, frag den Hersteller.', true]] }),
        T(`<h3>Fall 5: Schadsoftware erkannt</h3>
<div class="dialog"><b>Malware blockiert</b><p>„Gratis-Filme“ wurde nicht geöffnet, da Malware darin enthalten ist. Durch diese Aktion hat dein Mac keinen Schaden genommen.</p></div>
<p>Hier gibt es nichts abzuwägen. Der Mac hat die App erkannt und aufgehalten. Legt er sie nicht selbst in den Papierkorb, tust du es.</p>`),
        W('fall5', 'Auf der Webseite steht: „Keine Sorge, das ist ein Fehlalarm. Geben Sie diesen Befehl ins Terminal ein.“ Was tust du?', { wahl: [['Den Befehl eingeben, die Seite erklärt es ja', 'Nein! Das ist ein bekannter Trick von Betrügern. So sollst du den Schutz selbst abschalten.'], ['Die Seite schließen und die Datei löschen', 'Richtig. Kein seriöser Anbieter verlangt so etwas.', true]] }),
        T(`<p>Dieser Trick ist so verbreitet, dass das Terminal inzwischen auch eingesetzten Text prüft. Hält es ihn für gefährlich, meldet es „Einsetzen blockiert“. Nimm diese Warnung ernst.</p>
<p>Die Regel für alle Fälle: <b>Nicht der Mac entscheidet, ob du einer Quelle vertraust, sondern du.</b> Wenn du unsicher bist, öffne die App nicht.</p>`),
      ],
    },
    /* ------------------------------------------------------------------ 13 */
    {
      id: 'claude-start', titel: 'Claude starten', kurz: 'Claude im richtigen Ordner öffnen, fragen und beenden', sim: true,
      neu: [['claude', 'startet Claude in diesem Ordner'], ['claude "Frage"', 'startet Claude gleich mit einer Frage'], ['claude -p "Frage"', 'antwortet einmal und beendet sich'], ['claude -c', 'setzt die letzte Unterhaltung fort'], ['claude -r', 'zeigt frühere Unterhaltungen zur Auswahl'], ['claude --model sonnet', 'wählt ein anderes Modell'], ['/exit', 'beendet Claude']],
      inhalt: [
        T(`<p>Claude gibt es auch als Programm für das Terminal. Dort kann es nicht nur antworten, sondern in deinen Ordnern arbeiten: Dateien lesen, schreiben und Befehle ausführen. Alles, was du bisher gelernt hast, hilft dir, dabei den Überblick zu behalten.</p>
<p class="hinweis">In diesem Kurs ist Claude nachgestellt. Die Fenster sehen aus wie auf deinem Mac, aber die Antworten sind feste Beispiele. Darum versteht es hier nur wenige Sätze.</p>
<h3>Der richtige Ordner zuerst</h3><p>Claude arbeitet in dem Ordner, in dem du es startest. Starte es darum nicht einfach zu Hause, wo alles liegt, sondern in einem Ordner nur für dein Vorhaben.</p>`),
        A('ordner', 'Lege einen Ordner <code>Urlaub</code> an und geh hinein.', { tipps: ['Zwei Befehle: erst <code>mkdir Urlaub</code>, dann <code>cd Urlaub</code>.'], loesung: ['mkdir Urlaub', 'cd Urlaub'], pruefe: (e, sh) => ok(e, 'cd') && /\/Urlaub$/i.test(sh.pwd) }),
        A('start', 'Starte Claude: <code>claude</code>. Es fragt, ob du diesem Ordner vertraust. Wähle mit <kbd>↓</kbd> „Yes, I trust this folder“ und drücke <kbd>Return</kbd>.', { tipps: ['Ausgewählt ist zuerst „No, exit“, also „Nein, beenden“. Drücke einmal die Pfeiltaste nach unten.', 'Auf dem Handy kannst du die Antwort auch antippen.'], loesung: ['claude', '\u2193', '\r'], pruefe: (e) => cl(e, 'vertraut'), fertig: 'Vertraue nur Ordnern, deren Inhalt du kennst. In einem fremden Ordner könnten Dateien liegen, die etwas ausführen.' }),
        T(`<p>Jetzt bist du <em>in</em> Claude. Das erkennst du daran, dass der gewohnte Prompt mit <code>%</code> fehlt. Oben stehen Version, Modell und Ordner. Unten tippst du deine Frage in normaler Sprache. Befehle wie <code>ls</code> brauchst du hier nicht.</p>`),
        A('frage', 'Bitte Claude um etwas: <code>Schreib eine Packliste für den Urlaub</code>', { tipps: ['Tippe den Satz einfach ein und drücke <kbd>Return</kbd>.'], loesung: ['Schreib eine Packliste für den Urlaub'], pruefe: (e) => cl(e, 'getan') && e.aktion === 'Write', fertig: 'Claude hat eine Datei angelegt. Die Zeile mit <code>Write</code> zeigt dir, welche. Du siehst sie auch im Finder-Fenster.' }),
        T(`<h3>Kurzbefehle in Claude</h3><p>Zeilen, die mit <code>/</code> beginnen, sind Anweisungen an Claude selbst: <code>/help</code> zeigt Hilfe, <code>/clear</code> beginnt eine neue Unterhaltung, <code>/exit</code> beendet Claude. Mit <kbd>esc</kbd> unterbrichst du Claude, während es arbeitet. Zweimal <kbd>Ctrl</kbd> <kbd>C</kbd> beendet es ebenfalls.</p>`),
        A('exit', 'Beende Claude mit <code>/exit</code>.', { tipps: ['Der Schrägstrich gehört dazu. Du musst dich in Claude befinden, nicht im normalen Terminal.'], loesung: ['/exit'], pruefe: (e) => cl(e, 'beendet') && e.gespraech, fertig: 'Der gewohnte Prompt ist zurück. Claude nennt dir dabei noch, wie du diese Unterhaltung wieder öffnest.' }),
        T(`<h3>Weitermachen, wo du warst</h3><p><code>-c</code> steht für „continue“, also „fortsetzen“. Claude nimmt die letzte Unterhaltung aus <em>diesem</em> Ordner. Mit <code>claude -r</code> („resume“) bekommst du stattdessen eine Liste und wählst selbst.</p>`),
        A('weiter', 'Setze die Unterhaltung fort: <code>claude -c</code>. Beende Claude danach wieder.', { tipps: ['Du musst im Ordner <code>Urlaub</code> sein. Zum Beenden: <code>/exit</code>'], loesung: ['claude -c', '/exit'], pruefe: (e, sh, m) => { if (cl(e, 'fortgesetzt')) m.f = true; return !!m.f && cl(e, 'beendet'); } }),
        T(`<h3>Eine Frage, eine Antwort</h3><p>Mit <code>-p</code> („print“, also „ausgeben“) startet Claude gar nicht erst richtig. Es beantwortet eine Frage und ist fertig. Die Frage steht in Anführungszeichen, damit sie als <em>ein</em> Argument ankommt.</p>`),
        A('p', 'Frag: <code>claude -p "Welche Dateien liegen hier?"</code>', { tipps: ['Vergiss die Anführungszeichen am Anfang und am Ende nicht.'], loesung: ['claude -p "Welche Dateien liegen hier?"'], pruefe: (e) => cl(e, 'gedruckt'), fertig: 'Lässt du <code>-p</code> weg, startet Claude ganz normal und beantwortet deine Frage als Erstes.' }),
        T(`<h3>Das Modell wählen</h3><p>Es gibt mehrere Claude-Modelle. Mit <code>--model</code> wählst du eins für diese Unterhaltung, zum Beispiel <code>opus</code>, <code>sonnet</code> oder <code>fable</code>. In Claude selbst geht das mit <code>/model</code>. Ohne Angabe nimmt Claude dein voreingestelltes Modell, und das ist meistens richtig.</p>`),
        A('modell', 'Starte Claude mit einem anderen Modell: <code>claude --model sonnet</code>. Schau oben auf den Namen und beende Claude wieder.', { tipps: ['Zwei Minuszeichen vor <code>model</code>. Beenden mit <code>/exit</code>.'], loesung: ['claude --model sonnet', '/exit'], pruefe: (e, sh, m) => { if (cl(e, 'gestartet') && e.mitModell) m.m = true; return !!m.m && cl(e, 'beendet'); } }),
        A('hilfe', 'Alle Parameter kannst du selbst nachschlagen: <code>claude --help</code>', { tipps: ['Zwei Minuszeichen vor <code>help</code>.'], loesung: ['claude --help'], pruefe: (e) => cl(e, 'hilfeSeite'), fertig: 'Diese Liste brauchst du nicht auswendig. Wichtig ist nur, dass du weißt, wo sie steht.' }),
        MAC(`<p>Gib im echten Terminal <code>claude --version</code> ein. Erscheint eine Nummer, ist alles bereit. Kommt „command not found“, hast du vermutlich nur die Claude-App und nicht das Programm für das Terminal.</p>`),
      ],
    },
    /* ------------------------------------------------------------------ 14 */
    {
      id: 'claude-rechte', titel: 'Was Claude darf', kurz: 'Die vier Modi verstehen und Nachfragen beantworten', sim: true,
      neu: [['auto mode', 'Standard: Claude arbeitet selbstständig, was riskant wirkt, wird blockiert'], ['manual mode', 'Claude fragt, bevor es etwas ändert'], ['accept edits', 'Claude darf Dateien im Ordner ändern und löschen, fragt aber bei den meisten anderen Befehlen'], ['plan mode', 'Claude macht zuerst einen Plan'], ['Umschalttaste + Tab', 'wechselt den Modus']],
      vor: (sh) => { sh.fs.neu('d', H + '/Urlaub', sh.fs.wurzel); sh.vertraut = new Set([H + '/Urlaub']); sh.eingabe('cd Urlaub'); },
      inhalt: [
        T(`<p>Claude kann auf deinem Mac dasselbe tun wie du im Terminal. Wie selbstständig es das tut, bestimmst du über den <dfn>Modus</dfn>. Er steht in der untersten Zeile von Claude. Schau dort immer kurz hin, bevor du etwas in Auftrag gibst.</p>
<h3>Der Standard: auto mode</h3>
<p>Claude startet im Modus „auto“. Es arbeitet, ohne dich ständig zu fragen. Dateien in deinem Ordner liest und ändert es einfach. Andere Aktionen, zum Beispiel viele Befehle, prüft vorher ein zweites Modell im Hintergrund. Was es für zu riskant hält, wird blockiert. Diese Prüfung ist nicht unfehlbar. Lies darum mit, was Claude tut.</p>`),
        A('auto', 'Du bist im Ordner <code>Urlaub</code>. Starte <code>claude</code> und gib ein: <code>Erstelle einen Ordner Fotos</code>', { tipps: ['Lies nach dem Start die unterste Zeile: Dort steht <code>auto mode on</code>.'], loesung: ['claude', 'Erstelle einen Ordner Fotos'], pruefe: (e, sh) => cl(e, 'getan') && e.aktion === 'Bash', fertig: 'Claude hat den Befehl <code>mkdir Fotos</code> selbst ausgeführt, ohne dich zu fragen.' }),
        T(`<h3>Den Modus wechseln</h3><p>Halte die Umschalttaste <kbd>⇧</kbd> gedrückt und tippe <kbd>⇥</kbd>. Jeder Druck schaltet einen Modus weiter:</p>
<table class="modi"><tr><th>Anzeige</th><th>Was Claude ohne Rückfrage darf</th></tr><tr><td>auto mode</td><td>Fast alles. Was es für riskant hält, wird blockiert.</td></tr><tr><td>manual mode</td><td>Lesen und Befehle, die nichts verändern. Vor Änderungen fragt es dich.</td></tr><tr><td>accept edits</td><td>Dateien in deinem Ordner anlegen, ändern, verschieben und löschen. Bei den meisten anderen Befehlen fragt es.</td></tr><tr><td>plan mode</td><td>Lesen und planen. Mit dem Ändern von Dateien wartet es normalerweise auf dein Ja.</td></tr></table>`),
        A('manuell', 'Wechsle mit <kbd>⇧</kbd> <kbd>⇥</kbd>, bis unten <code>manual mode on</code> steht.', { tipps: ['Von „auto“ aus reicht ein Druck. Auf dem Handy gibt es dafür eine eigene Taste.'], loesung: ['\x1b[Z'], pruefe: (e, sh) => e.typ === 'claude' && e.modus === 'default' && ['modus', 'gestartet'].includes(e.was) }),
        T(`<h3>Wenn Claude fragt</h3><p>Im manuellen Modus zeigt dir Claude vorher genau, was es tun will. Lies drei Dinge: <b>was</b> es tun möchte, <b>womit</b> und ob das zu deinem Auftrag passt.</p>`),
        A('ja', 'Gib ein: <code>Schreib eine Einkaufsliste</code>. Lies die Frage und erlaube es mit „Yes“.', { tipps: ['„Yes“ ist schon ausgewählt. Drücke <kbd>Return</kbd> oder die Taste <kbd>1</kbd>.'], loesung: ['Schreib eine Einkaufsliste', '1'], pruefe: (e) => cl(e, 'erlaubt') && e.aktion === 'Write', fertig: '„Yes“ gilt nur für dieses eine Mal. Die zweite Antwort würde außerdem den Modus wechseln, dann fragt Claude bei Dateien nicht mehr.' }),
        A('nein', 'Gib ein: <code>Lösche Einkauf.txt</code>. Lehne diesmal mit <kbd>esc</kbd> oder „No“ ab.', { tipps: ['Fragt Claude nicht, bist du in einem anderen Modus. Wechsle mit <kbd>⇧</kbd> <kbd>⇥</kbd> zurück zu <code>manual mode</code>.'], loesung: ['Lösche Einkauf.txt', '\x1b'], pruefe: (e) => cl(e, 'abgelehnt'), fertig: 'Die Datei ist noch da. Ein Nein macht nichts kaputt. Du kannst Claude danach einfach sagen, was es stattdessen tun soll.' }),
        W('entscheide', 'Du hast um eine Packliste gebeten. Claude will plötzlich einen Befehl mit <code>sudo</code> ausführen. Was tust du?', { wahl: [['Erlauben, es wird schon stimmen', 'Lieber nicht. Eine Packliste braucht keine Verwalterrechte.'], ['Ablehnen und nachfragen, wozu das nötig ist', 'Richtig. Passt die Aktion nicht zum Auftrag, sagst du Nein.', true]] }),
        T(`<h3>Erst planen lassen</h3><p>Bei größeren Vorhaben ist „plan mode“ praktisch. Claude schaut sich um und legt dir einen Plan vor. Du kannst ihn annehmen oder sagen, was anders werden soll.</p>`),
        A('plan', 'Wechsle zu <code>plan mode on</code> und gib ein: <code>Erstelle einen Ordner Tickets</code>. Nimm den Plan an.', { tipps: ['Drücke <kbd>⇧</kbd> <kbd>⇥</kbd>, bis unten <code>plan mode on</code> steht.', 'Mit „Yes, and use auto mode“ arbeitet Claude danach selbstständig. Mit „Yes, manually approve edits“ fragt es bei jeder Änderung.'], loesung: ['\x1b[Z', '\x1b[Z', 'Erstelle einen Ordner Tickets', '\r'], pruefe: (e) => cl(e, 'planErlaubt') }),
        T(`<h3>Drei Gewohnheiten, die dich schützen</h3><ul><li>Starte Claude in einem Ordner, der nur zu deinem Vorhaben gehört.</li><li>Behalte die unterste Zeile im Blick, damit du den Modus kennst.</li><li>Bewahre von wichtigen Dateien eine Kopie an einem anderen Ort auf.</li></ul>`),
        MAC(`<p>Steht bei dir nach dem Start unten etwas anderes als <code>auto mode on</code>, wechselst du mit <kbd>⇧</kbd> <kbd>⇥</kbd>. Erscheint „auto“ dabei gar nicht, ist deine Version vermutlich älter als 2.1.283. Welche du hast, zeigt <code>claude --version</code>.</p><p>Bei Nachfragen siehst du manchmal andere oder mehr Antworten als hier. Lies sie immer ganz. Weitere Informationen stehen auf Englisch unter code.claude.com/docs.</p>`),
      ],
    },
    /* ------------------------------------------------------------------ 15 */
    {
      id: 'abschluss', titel: 'Abschluss', kurz: 'Eine größere Aufgabe ganz ohne Vorsagen',
      neu: [],
      inhalt: [
        T(`<p>Jetzt setzt du alles zusammen. Die Aufgaben sagen dir nur noch, <em>was</em> passieren soll. Wie, entscheidest du. Der Spickzettel und die Tipps sind erlaubt.</p><p>Du räumst auf: Die Urlaubssachen von Alex liegen verstreut und sollen in einen eigenen Ordner.</p>`),
        A('e1', 'Finde heraus, was im Ordner <code>Downloads</code> liegt.', { tipps: ['<code>ls Downloads</code>'], loesung: ['ls Downloads'], pruefe: (e, sh) => ok(e, 'ls') && ziel(sh, e) === H + '/Downloads' }),
        A('e2', 'Lies den Urlaubsplan, der dort liegt.', { tipps: ['Texte zeigst du mit <code>cat</code>.', '<code>cat Downloads/Urlaubsplan.txt</code>'], loesung: ['cat Downloads/Urlaubsplan.txt'], pruefe: (e) => ok(e, 'cat') && e.args.some((a) => /Urlaubsplan\.txt$/i.test(a)) }),
        A('e3', 'Lege im Ordner <code>Documents</code> einen Ordner <code>Reise</code> an.', { tipps: ['Du kannst hingehen oder den Pfad angeben.', '<code>mkdir ~/Documents/Reise</code>'], loesung: ['mkdir ~/Documents/Reise'], pruefe: (e, sh) => ok(e, 'mkdir') && da(sh, H + '/Documents/Reise', 'd') }),
        A('e4', 'Verschiebe den Urlaubsplan dorthin.', { tipps: ['Verschieben heißt <code>mv</code>, erst Quelle, dann Ziel.', '<code>mv ~/Downloads/Urlaubsplan.txt ~/Documents/Reise</code>'], loesung: ['mv ~/Downloads/Urlaubsplan.txt ~/Documents/Reise'], pruefe: (e, sh) => ok(e, 'mv') && da(sh, H + '/Documents/Reise/Urlaubsplan.txt', '-') && !da(sh, H + '/Downloads/Urlaubsplan.txt') }),
        A('e5', 'Kopiere das Bild <code>Strand.jpg</code> aus <code>Pictures/Urlaub 2026</code> ebenfalls dorthin.', { tipps: ['Der Ordnername enthält ein Leerzeichen, also Anführungszeichen setzen. Steht die Welle in Anführungszeichen, wirkt sie nicht. Geh darum am besten zuerst mit <code>cd</code> nach Hause.', '<code>cp "Pictures/Urlaub 2026/Strand.jpg" Documents/Reise</code>'], loesung: ['cd', 'cp "Pictures/Urlaub 2026/Strand.jpg" Documents/Reise'], pruefe: (e, sh) => ok(e, 'cp') && da(sh, H + '/Documents/Reise/Strand.jpg', '-') }),
        A('e6', 'Geh in den Ordner <code>Reise</code> und schreib den Satz „Ich freue mich“ in eine Datei <code>notiz.txt</code>.', { tipps: ['Text ausgeben: <code>echo</code>. In eine Datei schicken: <code>&gt;</code>', '<code>cd ~/Documents/Reise</code> und dann <code>echo "Ich freue mich" &gt; notiz.txt</code>'], loesung: ['cd ~/Documents/Reise', 'echo "Ich freue mich" > notiz.txt'], pruefe: (e, sh) => { const r = sh.fs.suche(H + '/Documents/Reise/notiz.txt', sh.fs.wurzel); return e.typ === 'befehl' && e.status === 0 && !!r.k && /freue/i.test(r.k.text || ''); } }),
        A('e7', 'Kontrolliere alles mit einer langen Liste, in der auch versteckte Dateien stehen.', { tipps: ['Zwei Optionen von <code>ls</code>, zusammengeschrieben.', '<code>ls -la</code>'], loesung: ['ls -la'], pruefe: (e, sh) => ok(e, 'ls') && hat(e, 'l') && (hat(e, 'a') || hat(e, 'A')) && ziel(sh, e) === H + '/Documents/Reise', fertig: 'Alles liegt an seinem Platz, und du hast es ganz ohne Maus erledigt.' }),
        T(`<h3>Und jetzt?</h3><p>Benutze das Terminal für Kleinigkeiten, die du sonst klicken würdest: einen Ordner anlegen, etwas umbenennen, nachsehen, was in den Downloads liegt. So bleibt es im Gedächtnis. Der Spickzettel ist immer für dich da, und jede Lektion kannst du wiederholen.</p>`),
      ],
    },
  ];

  K.aufgabenVon = (l) => l.inhalt.filter((b) => b.art === 'aufgabe' || b.art === 'wahl');
})(globalThis.Kurs = globalThis.Kurs || {});

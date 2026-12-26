/* Nachgestelltes Claude Code. Die Oberfläche folgt Version 2.1.358,
   die Antworten sind feste Beispiele und als solche gekennzeichnet. */
(function (K) {
  'use strict';
  K.CLAUDE_VERSION = '2.1.358';
  const MODI = {
    auto: { zeile: '⏵⏵ auto mode on (shift+tab to cycle)', art: 'auto' },
    default: { zeile: '⏸ manual mode on · ? for shortcuts', art: 'manuell' },
    acceptEdits: { zeile: '⏵⏵ accept edits on (shift+tab to cycle)', art: 'edits' },
    plan: { zeile: '⏸ plan mode on (shift+tab to cycle)', art: 'plan' },
  };
  const REIHE = ['auto', 'default', 'acceptEdits', 'plan'];
  const MODELLE = { opus: 'Opus 5.6', fable: 'Fable 5.2', sonnet: 'Sonnet 5.6', haiku: 'Haiku 5.5' };
  K.CLAUDE_MODI = MODI; K.CLAUDE_MODELLE = MODELLE;

  const sitzungsId = () => 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));

  class ClaudeSim {
    constructor(sh, o) {
      this.sh = sh; this.modell = o.modell || 'opus'; this.modus = o.modus || 'auto';
      this.ordner = sh.pwd; this.zeilen = []; this.dialog = null; this.hinweis = ''; this.aus = false;
      this.id = sitzungsId(); this.titel = ''; this.ersterPrompt = o.prompt;
      sh.sitzungen = sh.sitzungen || []; sh.vertraut = sh.vertraut || new Set();
      const eigene = sh.sitzungen.filter((s) => s.ordner === this.ordner).reverse();
      const start = () => {
        if (o.weiter && eigene[0]) this.lade(eigene[0]);
        else if (o.auswahl) { this.waehleSitzung(eigene); return; }
        if (this.ersterPrompt) { const p = this.ersterPrompt; this.ersterPrompt = null; this.sende(p); }
      };
      if (sh.vertraut.has(this.ordner)) start();
      else {
        this.dialog = {
          art: 'vertrauen', titel: 'Trust this folder?',
          text: [this.ordner, 'Files here can run code without asking.'],
          wahl: ['No, exit', 'Yes, I trust this folder'], i: 0, fuss: 'enter to confirm · esc to cancel',
          nimm: (i) => { this.dialog = null; if (i !== 1) return this.ende(false); sh.vertraut.add(this.ordner); this.melde('vertraut'); start(); },
          esc: () => this.ende(false),
        };
      }
    }
    melde(was, mehr) { this.sh.ereignis('claude', Object.assign({ was, modus: this.modus, modell: this.modell, ordner: this.ordner }, mehr)); }
    lade(s) { this.id = s.id; this.titel = s.titel; this.zeilen = s.zeilen.slice(); this.melde('fortgesetzt'); }
    waehleSitzung(liste) {
      this.dialog = {
        art: 'sitzungen', titel: 'Resume session', text: liste.length ? [] : ['Noch keine Unterhaltung in diesem Ordner.'],
        wahl: liste.map((s) => s.titel), i: 0, fuss: 'enter to resume · esc to close',
        nimm: (i) => { this.dialog = null; if (!liste[i]) return this.ende(false); this.lade(liste[i]); },
        esc: () => this.ende(false),
      };
    }
    sag(t) { this.zeilen.push({ art: 'claude', text: t }); }
    werkzeug(kopf, rest, art) { this.zeilen.push({ art: art || 'werkzeug', text: kopf, rest }); }

    /* ---------- Tasten ---------- */
    taste(k) {
      if (this.aus) return;
      const h = this.hinweis; this.hinweis = '';
      if (k === 'ctrl+c' || k === 'ctrl+d') {
        if (this.dialog && this.dialog.art === 'vertrauen') return this.ende(false);
        if (this.dialog) return this.taste('esc');
        const t = k;
        if (h.includes(t)) return this.ende(true);
        this.hinweis = `${t} again to exit`; return;
      }
      const d = this.dialog;
      if (d) {
        const n = Math.max(1, d.wahl.length);
        if (k === 'up') d.i = (d.i + n - 1) % n;
        else if (k === 'down') d.i = (d.i + 1) % n;
        else if (k === 'enter') d.nimm(d.i);
        else if (k === 'esc') d.esc();
        else if (/^[1-9]$/.test(k) && d.nummern && d.wahl[k - 1]) d.nimm(k - 1);
        else if (k === 'shift+tab' && d.shiftTab !== undefined) d.nimm(d.shiftTab);
        return;
      }
      if (k === 'shift+tab') { this.modus = REIHE[(REIHE.indexOf(this.modus) + 1) % REIHE.length]; this.melde('modus'); }
    }

    /* ---------- Eingabe ---------- */
    sende(text) {
      text = text.trim();
      if (!text || this.aus || this.dialog) return;
      this.hinweis = '';
      if (text[0] === '/') return this.schraeg(text);
      if (/^(exit|quit)$/.test(text)) return this.ende(true);
      this.zeilen.push({ art: 'ich', text });
      if (!this.titel) this.titel = text;
      this.melde('prompt', { text });
      this.antworte(text);
    }
    schraeg(t) {
      const b = t.split(/\s+/)[0];
      if (b === '/exit' || b === '/quit') return this.ende(true);
      if (b === '/clear') { this.sichern(); this.id = sitzungsId(); this.titel = ''; this.zeilen = []; this.melde('clear'); return; }
      if (b === '/help') {
        this.zeilen.push({ art: 'ich', text: t });
        this.zeilen.push({ art: 'info', text: 'Shortcuts\n/ for commands\nshift+tab to cycle modes\n/exit to leave' }); this.melde('hilfe'); return;
      }
      if (b === '/model') {
        const n = Object.keys(MODELLE);
        this.dialog = {
          art: 'modell', titel: 'Select model', text: [], nummern: true,
          wahl: n.map((x) => MODELLE[x] + (x === this.modell ? ' ✔' : '')), i: n.indexOf(this.modell), fuss: 'enter to save · esc to cancel',
          nimm: (i) => { this.dialog = null; this.modell = n[i]; this.melde('modell'); }, esc: () => { this.dialog = null; },
        }; return;
      }
      this.zeilen.push({ art: 'kurs', text: `„${b}“ ist in diesem Kurs nicht nachgebaut. Hier gehen: /help, /model, /clear und /exit.` });
    }

    /* ---------- Feste Beispielantworten ---------- */
    antworte(t) {
      const k = t.toLowerCase(), fs = this.sh.fs;
      const ordner = fs.suche(this.ordner, fs.wurzel).k;
      const da = [...ordner.kinder.values()].filter((x) => x.name[0] !== '.').map((x) => x.name).sort(K.vergleicheNamen);
      if (this.modus === 'plan') return this.plane(t);
      if (/lösch|entfern/.test(k)) {
        const n = da.find((x) => k.includes(x.toLowerCase()));
        if (!n) return this.sag('Welche Datei soll ich löschen? Nenne mir bitte den genauen Namen.');
        const ist = fs.kind(ordner, n);
        return this.bash(`rm ${ist.typ === 'd' ? '-r ' : ''}${/\s/.test(n) ? `"${n}"` : n}`, `${n} löschen`, () => { fs.loese(ist); this.sag(`Ich habe „${n}“ gelöscht.`); });
      }
      if (/ordner|verzeichnis/.test(k) && /(erstell|leg|mach|neu|anleg)/.test(k)) {
        const m = t.match(/[„"“']([^„"“”']+)[“”"']/) || t.match(/ordner\s+(?:namens\s+|mit dem namen\s+)?([A-ZÄÖÜ0-9][\wäöüßÄÖÜ-]*)/i);
        const n = (m ? m[1] : 'Fotos').replace(/\//g, '-');
        if (fs.kind(ordner, n)) return this.sag(`Den Ordner „${n}“ gibt es hier schon.`);
        return this.bash(`mkdir ${/\s/.test(n) ? `"${n}"` : n}`, `Ordner ${n} anlegen`, () => { fs.neu('d', n, ordner, false); this.sag(`Der Ordner „${n}“ ist angelegt.`); });
      }
      if (/(erstell|schreib|leg|mach|speicher)/.test(k)) {
        const m = t.match(/([\wäöüßÄÖÜ-]+\.(?:txt|md))/);
        const einkauf = /einkauf/.test(k);
        const n = m ? m[1] : einkauf ? 'Einkauf.txt' : /packliste|urlaub/.test(k) ? 'Packliste.txt' : 'Notiz.txt';
        const inhalt = einkauf ? 'Milch\nBrot\nÄpfel\n' : /packliste|urlaub/.test(k) ? 'Sonnencreme\nBadehose\nReisepass\n' : 'Das ist eine Beispielnotiz.\n';
        return this.schreibe(n, inhalt, ordner);
      }
      if (/(was|welche|zeig|liste|gibt es).*(datei|ordner|hier|liegt)/.test(k)) {
        this.werkzeug('Listed 1 directory', null);
        return this.sag(da.length ? 'In diesem Ordner liegen:\n' + da.map((x) => '- ' + x).join('\n') : 'Dieser Ordner ist leer.');
      }
      if (/^(hallo|hi|hey|guten)/.test(k)) return this.sag('Hallo! Wobei kann ich dir helfen?');
      this.sag('Hier im Kurs habe ich nur ein paar feste Antworten. Probier zum Beispiel:\n- Welche Dateien liegen hier?\n- Schreib eine Einkaufsliste\n- Erstelle einen Ordner Fotos');
    }

    frage(o) {
      this.melde('gefragt', { aktion: o.aktion });
      this.dialog = Object.assign({
        nummern: true, i: 0, fuss: 'esc to cancel',
        esc: () => o.nein(),
      }, o);
    }
    schreibe(n, inhalt, ordner) {
      const fs = this.sh.fs, zeilen = inhalt.trimEnd().split('\n');
      const alt = fs.kind(ordner, n);
      const los = () => {
        if (alt) { alt.text = inhalt; alt.zeit = this.sh.jetzt(); } else fs.neu('-', n, ordner, false, { text: inhalt });
        this.werkzeug(`Write(${n})`, `Wrote ${zeilen.length} lines to ${n}`);
        this.sag(`Fertig. Die Liste steht in „${n}“.`.replace('Die Liste', /liste|einkauf/i.test(n) ? 'Die Liste' : 'Der Text'));
        this.melde('getan', { aktion: 'Write', datei: n });
      };
      if (this.modus === 'auto' || this.modus === 'acceptEdits') return los();
      const nein = () => { this.dialog = null; this.werkzeug(`Write(${n})`, `Rejected write to ${n}`); this.melde('abgelehnt', { aktion: 'Write' }); };
      this.frage({
        art: 'schreiben', aktion: 'Write', titel: alt ? 'Overwrite file' : 'Create file', text: [n], inhalt: zeilen,
        frage: alt ? `Do you want to overwrite ${n}?` : `Do you want to create ${n}?`,
        wahl: ['Yes', 'Yes, and switch to accept edits (auto-approve file edits and common file commands) for this session (shift+tab)', 'No'], shiftTab: 1,
        nimm: (i) => { this.dialog = null; if (i === 2) return nein(); this.melde('erlaubt', { aktion: 'Write' }); if (i === 1) { this.modus = 'acceptEdits'; this.melde('modus'); } los(); },
        nein,
      });
    }
    bash(befehl, was, tu) {
      const los = () => { this.werkzeug('Ran 1 shell command', '$ ' + befehl); tu(); this.melde('getan', { aktion: 'Bash', befehl }); };
      if (this.modus === 'auto' || this.modus === 'acceptEdits') return los();
      const nein = () => { this.dialog = null; this.werkzeug('Did not run 1 call', '$ ' + befehl); this.melde('abgelehnt', { aktion: 'Bash' }); };
      this.frage({
        art: 'bash', aktion: 'Bash', titel: 'Bash command', text: [was], inhalt: [befehl], frage: 'Do you want to proceed?',
        wahl: ['Yes', 'Yes, and switch to auto mode · auto mode handles these prompts for you', 'No'],
        nimm: (i) => { this.dialog = null; if (i === 2) return nein(); this.melde('erlaubt', { aktion: 'Bash' }); if (i === 1) { this.modus = 'auto'; this.melde('modus'); } los(); },
        nein,
      });
    }
    plane(t) {
      const k = t.toLowerCase();
      if (/(was|welche|zeig).*(datei|ordner|hier|liegt)/.test(k)) { const m = this.modus; this.modus = 'auto'; this.antworte(t); this.modus = m; return; }
      this.melde('plan');
      this.dialog = {
        art: 'plan', nummern: true, i: 0, titel: K.PLAN_TITEL, text: [], inhalt: ['1. Ordner prüfen', '2. ' + t, '3. Ergebnis kontrollieren'], frage: K.PLAN_FRAGE,
        wahl: ['Yes, and use auto mode', 'Yes, manually approve edits', 'Tell Claude what to change'], fuss: 'esc to cancel',
        nimm: (i) => {
          this.dialog = null;
          if (i === 2) { this.sag('Gut, ich plane weiter. Was soll ich ändern?'); return; }
          this.modus = i === 0 ? 'auto' : 'default'; this.melde('modus'); this.melde('planErlaubt');
          this.antworte(t);
        },
        esc: () => { this.dialog = null; this.sag('Gut, ich plane weiter. Was soll ich ändern?'); },
      };
    }

    sichern() {
      if (!this.titel) return;
      const l = this.sh.sitzungen.filter((s) => s.id !== this.id);
      l.push({ id: this.id, titel: this.titel, zeilen: this.zeilen.slice(), ordner: this.ordner }); this.sh.sitzungen = l;
    }
    ende(gespraech) {
      this.aus = true; this.sichern();
      this.sh.modus = 'bereit'; this.sh.claude = null;
      if (gespraech && this.titel) this.sh.aus(`Resume this session with:\nclaude --resume ${this.id}\n`);
      this.melde('beendet', { gespraech: !!this.titel });
      this.sh.fertig();
    }
  }
  K.ClaudeSim = ClaudeSim;
  K.PLAN_TITEL = 'Ready to code?';
  K.PLAN_FRAGE = 'Would you like to proceed?';

  K.CLAUDE_HILFE = `Usage: claude [options] [command] [prompt]

Claude Code - starts an interactive session by default, use -p/--print for
non-interactive output

Arguments:
  prompt                                Your prompt

Options:
  -c, --continue                        Continue the most recent conversation in
                                        the current directory
  -h, --help                            Display help for command
  --model <model>                       Model for the current session. Use an
                                        alias for the latest model (e.g.
                                        'fable', 'opus', or 'sonnet') or a
                                        model's full name.
  --permission-mode <mode>              Permission mode to use for the session
                                        (choices: "acceptEdits", "auto",
                                        "bypassPermissions", "manual",
                                        "dontAsk", "plan")
  -p, --print                           Print response and exit (useful for
                                        pipes).
  -r, --resume [value]                  Resume a conversation by session ID or
                                        name, or pick from a list (optionally
                                        with a search term)
  -v, --version                         Output the version number
`;

  K.befehle.claude = (sh, args, raus, fehler) => {
    const o = {}; let drucke = false; const rest = [];
    const modi = { acceptEdits: 'acceptEdits', auto: 'auto', manual: 'default', default: 'default', plan: 'plan' };
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '-h' || a === '--help') { raus(K.CLAUDE_HILFE); sh.kurs('Das ist ein Auszug. Auf deinem Mac ist die Liste viel länger.'); sh.ereignis('claude', { was: 'hilfeSeite' }); return 0; }
      if (a === '-v' || a === '--version') { raus(K.CLAUDE_VERSION + ' (Claude Code)\n'); return 0; }
      if (a === '-p' || a === '--print') drucke = true;
      else if (a === '-c' || a === '--continue') o.weiter = true;
      else if (a === '-r' || a === '--resume') { if (args[i + 1] && args[i + 1][0] !== '-') o.sitzung = args[++i]; else o.auswahl = true; }
      else if (a === '--model' || a.startsWith('--model=')) {
        const m = a.includes('=') ? a.slice(8) : args[++i];
        if (!m) { fehler("error: option '--model <model>' argument missing\n"); return 1; }
        if (!MODELLE[m]) { sh.kurs(`Im Kurs kannst du diese Modelle wählen: ${Object.keys(MODELLE).join(', ')}.`); return 1; }
        o.modell = m;
      } else if (a === '--permission-mode' || a.startsWith('--permission-mode=')) {
        const m = a.includes('=') ? a.slice(18) : args[++i];
        if (!m) { fehler("error: option '--permission-mode <mode>' argument missing\n"); return 1; }
        if (!modi[m]) { sh.kurs('Im Kurs kannst du diese Modi wählen: auto, manual, acceptEdits, plan.'); return 1; }
        o.modus = modi[m];
      } else if (a[0] === '-' && a.length > 1) {
        const nah = { '--modell': '--model', '--modle': '--model', '--versoin': '--version', '--contiune': '--continue', '--hepl': '--help' }[a];
        if (nah) fehler(`error: unknown option '${a}'\n(Did you mean ${nah}?)\n`);
        else sh.kurs(`Die Option ${a} gehört nicht zu diesem Kurs. Was es alles gibt, zeigt dir: claude --help`);
        return 1;
      } else rest.push(a);
    }
    if (rest.length > 1) { sh.kurs('Setze deine Frage in Anführungszeichen, damit sie als ein Stück ankommt: claude "Deine Frage"'); return 1; }
    if (rest.length) o.prompt = rest[0];
    if (sh.umgeleitet && !drucke) { sh.kurs('Mit > klappt das nur zusammen mit -p.'); return 1; }
    if (drucke) {
      if (!o.prompt) { sh.kurs('Hinter -p gehört eine Frage: claude -p "Deine Frage"'); return 1; }
      const s = { zeilen: [], sag(t) { raus(t + '\n'); }, werkzeug() {}, sh, ordner: sh.pwd, modus: 'default', schreibe() { this.sag('Dafür bräuchte ich deine Erlaubnis. Mit -p kann ich nicht nachfragen. Starte mich ohne -p.'); }, bash() { this.schreibe(); } };
      ClaudeSim.prototype.antworte.call(s, o.prompt);
      sh.kurs('Beispielantwort des Kurses. Auf deinem Mac antwortet hier das echte Claude.');
      sh.ereignis('claude', { was: 'gedruckt', text: o.prompt, modell: o.modell });
      return 0;
    }
    if (o.sitzung) { o.auswahl = true; }
    if (o.weiter && !(sh.sitzungen || []).some((s) => s.ordner === sh.pwd)) { sh.kurs('In diesem Ordner gibt es noch keine Unterhaltung, die du fortsetzen könntest. Starte zuerst mit: claude'); return 1; }
    sh.modus = 'claude';
    sh.claude = new ClaudeSim(sh, o);
    sh.ereignis('claude', { was: 'gestartet', modus: sh.claude && sh.claude.modus, modell: o.modell || 'opus', mitModell: !!o.modell, weiter: !!o.weiter, auswahl: !!o.auswahl, prompt: o.prompt, ordner: sh.pwd });
    return 0;
  };
})(globalThis.Kurs = globalThis.Kurs || {});

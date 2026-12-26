/* Oberfläche: Startseite, Lektion, Finder- und Terminalfenster, Übertragen, Spickzettel. */
(function (K) {
  'use strict';
  if (typeof document === 'undefined') return;
  K.ADRESSE = 'https://mmeissner.github.io/Terminal-Starter-Kurs/';
  const $ = (id) => document.getElementById(id);
  /* Tasten, kurze Befehle und das Satzzeichen dahinter nicht über zwei Zeilen verteilen */
  const zusammen = (h) => h.replace(/((?:<kbd>[^<]*<\/kbd>\s?)*<kbd>[^<]*<\/kbd>|<code>[^<]{1,24}<\/code>)([.,:;)]*)/g, '<span class="ganz">$1$2</span>');
  const el = (tag, attr, ...kinder) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attr || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'html') e.innerHTML = zusammen(v); else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kinder.flat()) if (c !== null && c !== undefined && c !== false) e.append(c);
    return e;
  };
  const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const schmal = () => matchMedia('(max-width: 899px)').matches;

  const SVG = {
    ordner: '<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M3 7a4 4 0 0 1 4-4h11l5 5h18a4 4 0 0 1 4 4v4H3z" fill="#3FA0D8"/><rect x="3" y="11" width="42" height="26" rx="4" fill="#6CC3F0"/></svg>',
    datei: '<svg viewBox="0 0 48 40" aria-hidden="true"><path d="M13 2h15l8 8v26a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" fill="#fff" stroke="#9FB2B7"/><path d="M28 2v8h8" fill="#E3EAEC" stroke="#9FB2B7"/><path d="M16 17h15M16 22h15M16 27h10" stroke="#B7C5C9" stroke-width="1.6"/></svg>',
    bild: '<svg viewBox="0 0 48 40" aria-hidden="true"><rect x="5" y="5" width="38" height="30" rx="2" fill="#fff" stroke="#9FB2B7"/><rect x="8" y="8" width="32" height="24" fill="#BFE6F2"/><circle cx="32" cy="14" r="3" fill="#FFB067"/><path d="M8 32v-5l9-9 8 8 5-5 10 9v2z" fill="#5E9F1B"/></svg>',
    app: '<svg viewBox="0 0 48 40" aria-hidden="true"><rect x="7" y="3" width="34" height="34" rx="8" fill="#007C92"/><path d="M17 27l7-14 7 14M20 22h8" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    laufwerk: '<svg viewBox="0 0 48 40" aria-hidden="true"><rect x="5" y="9" width="38" height="22" rx="4" fill="#C9D5D8" stroke="#8FA3A8"/><path d="M5 24h38" stroke="#8FA3A8"/><circle cx="37" cy="27.500" r="1.600" fill="#5E9F1B"/></svg>',
    geraet: '<svg viewBox="0 0 48 40" aria-hidden="true"><rect x="8" y="8" width="32" height="24" rx="3" fill="#5B6F75"/><path d="M14 15l5 5-5 5M22 25h8" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    haken: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4.500 10.500l3.500 3.500 7.500-8" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  };

  /* ---------- Finder ---------- */
  const H = K.HOME;
  const DEUTSCH = Object.assign({
    '/': 'Macintosh HD', '/Applications': 'Programme', '/Users': 'Benutzer:innen', '/Users/Shared': 'Geteilt', '/Applications/Utilities': 'Dienstprogramme',
    '/System/Applications': 'Programme', '/System/Applications/Utilities': 'Dienstprogramme',
    [H + '/Desktop']: 'Schreibtisch', [H + '/Documents']: 'Dokumente', [H + '/Pictures']: 'Bilder', [H + '/Music']: 'Musik', [H + '/Movies']: 'Filme', [H + '/Public']: 'Öffentlich', [H + '/Public/Drop Box']: 'Briefkasten',
  }, K.FINDERNAMEN);
  const UNSICHTBAR = new Set(['bin', 'cores', 'dev', 'etc', 'home', 'opt', 'private', 'sbin', 'tmp', 'usr', 'var', 'volumes']);
  K.findername = (fs, k) => { const p = fs.pfad(k); return DEUTSCH[p] || k.name.replace(/\.app$/, ''); };
  K.finderinhalt = (fs, k) => {
    if (k.typ !== 'd' || !fs.darf(k, 'r')) return null;
    const wurzel = k === fs.wurzel;
    return [...k.kinder.values()].filter((x) => x.name[0] !== '.' && !(wurzel && UNSICHTBAR.has(x.name.toLowerCase())) && !(fs.pfad(x) === H + '/Library'))
      .map((x) => ({ k: x, name: K.findername(fs, x) })).sort((a, b) => a.name.localeCompare(b.name, 'de', { numeric: true }));
  };
  const symbol = (k) => /\.app$/.test(k.name) ? 'app' : k.typ === 'd' ? 'ordner' : k.typ === 'l' ? 'laufwerk' : k.typ === 'c' || k.typ === 'b' ? 'geraet' : /\.(jpe?g|png)$/i.test(k.name) ? 'bild' : 'datei';

  class Finder {
    constructor() {
      this.titel = el('span', { class: 'fenster-titel' });
      this.liste = el('ul', { class: 'finder-liste' });
      this.pfad = el('p', { class: 'finder-pfad' });
      this.auf = el('button', { type: 'button', class: 'finder-auf', 'aria-expanded': 'false', onclick: () => this.klappe() }, 'Ordner zeigen');
      this.e = el('section', { class: 'fenster finder', 'aria-label': 'Finder-Fenster: zeigt den Ordner, in dem das Terminal gerade ist' },
        el('div', { class: 'fenster-kopf' }, el('span', { class: 'ampel', 'aria-hidden': 'true' }, el('i'), el('i'), el('i')), this.titel, el('span', { class: 'fenster-art' }, 'Finder')),
        el('div', { class: 'finder-flaeche', tabindex: '0', role: 'group', 'aria-label': 'Ordnerinhalt' }, this.liste), el('div', { class: 'finder-fuss' }, this.pfad, this.auf));
      this.bekannt = null; this.ort = null;
      this.liste.addEventListener('click', (e) => { // Klicken führt hier nirgendwohin: sagen, wie es im Terminal geht
        const li = e.target.closest('li'); if (!li || !li.dataset.echt) return;
        this.pfad.classList.add('rat'); this.pfad.textContent = li.dataset.ordner ? `Dieses Fenster zeigt nur mit. Im Terminal kommst du mit cd ${li.dataset.echt} hinein.` : `Dieses Fenster zeigt nur mit. Im Terminal heißt diese Datei ${li.dataset.echt}`;
        clearTimeout(this.uhr); this.uhr = setTimeout(() => this.wo(), 4500);
      });
    }
    wo() {
      const p = [], fs = this.fs; for (let x = this.ort; ; x = x.eltern) { p.unshift(K.findername(fs, x)); if (x.eltern === x) break; }
      this.pfad.classList.remove('rat'); clearTimeout(this.uhr);
      this.pfad.replaceChildren(...p.flatMap((n, i) => [i ? el('span', { class: 'pfeil', 'aria-hidden': 'true' }, ' › ') : null, el('span', {}, n)]).filter(Boolean));
    }
    klappe(zu) { const offen = zu === undefined ? !this.e.classList.contains('offen') : !zu; this.e.classList.toggle('offen', offen); this.auf.textContent = offen ? 'Ordner einklappen' : 'Ordner zeigen'; this.auf.setAttribute('aria-expanded', String(offen)); }
    zeige(sh) {
      const fs = sh.fs, k = sh.cwd, inhalt = K.finderinhalt(fs, k);
      this.titel.textContent = K.findername(fs, k);
      const ids = new Set((inhalt || []).map((x) => x.k.id));
      const gleicherOrt = this.ort === k;
      this.liste.replaceChildren(...(inhalt || []).map(({ k: x, name }) => el('li', { 'data-echt': /[\s]/.test(x.name) ? `"${x.name}"` : x.name, 'data-ordner': x.typ === 'd' && 'ja', class: gleicherOrt && this.bekannt && !this.bekannt.has(x.id) ? 'neu' : null }, el('span', { class: 'symbol', html: SVG[symbol(x)] }), el('span', { class: 'name' }, name))));
      if (!inhalt || !inhalt.length) this.liste.replaceChildren(el('li', { class: 'leer' }, inhalt ? 'Dieser Ordner ist leer.' : 'Diesen Ordner darfst du nicht ansehen.'));
      if (!gleicherOrt) { this.liste.parentElement.scrollTop = 0; if (this.ort && !ruhig()) this.liste.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 260 }); }
      this.ort = k; this.fs = fs; this.bekannt = ids; this.wo();
    }
  }

  /* ---------- Terminal ---------- */
  const TASTEN = {
    shell: [['⇥', 'tab', 'Tab'], ['↑', 'up', 'Pfeil nach oben'], ['↓', 'down', 'Pfeil nach unten'], ['Ctrl C', 'ctrl+c', 'Control C, abbrechen'], ['~', '+~', 'Tilde'], ['/', '+/', 'Schrägstrich'], ['-', '+-', 'Minus'], ['.', '+.', 'Punkt'], ['"', '+"', 'Anführungszeichen'], ['>', '+>', 'Größer-als-Zeichen']],
    man: [['Leertaste', 'leer', 'Leertaste, weiterblättern'], ['↑', 'up', 'Zeile nach oben'], ['↓', 'down', 'Zeile nach unten'], ['Q', 'q', 'Q, Handbuch schließen']],
    claude: [['↑', 'up', 'Pfeil nach oben'], ['↓', 'down', 'Pfeil nach unten'], ['Return', 'enter', 'Return'], ['esc', 'esc', 'Escape'], ['⇧ ⇥', 'shift+tab', 'Umschalttaste und Tab, Modus wechseln'], ['Ctrl C', 'ctrl+c', 'Control C'], ['/', '+/', 'Schrägstrich']],
  };

  class Terminal {
    constructor(o) {
      this.o = Object.assign({ melde() {}, still: false }, o);
      this.titel = el('span', { class: 'fenster-titel' });
      this.log = el('div', { class: 't-log', role: 'group', 'aria-label': 'Ausgabe des Terminals' });
      this.ansage = el('div', { class: 'nur-vorlesen', role: 'status' }); // Vorleseprogramme bekommen nur die neue Ausgabe
      this.unten = el('div', { class: 't-unten' });
      this.prompt = el('span', { class: 't-prompt', 'aria-hidden': 'true' });
      this.feld = el('textarea', { class: 't-feld', rows: '1', autocapitalize: 'none', autocorrect: 'off', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'send', 'aria-label': 'Befehl eingeben', inputmode: 'text', 'data-gramm': 'false', 'data-1p-ignore': true, 'data-lpignore': 'true' });
      this.zeile = el('div', { class: 't-zeile' }, this.prompt, this.feld);
      this.nach = el('div', { class: 't-nach' });
      this.flaeche = el('div', { class: 't-flaeche' }, this.log, this.unten, this.zeile, this.nach);
      this.leiste = el('div', { class: 't-tasten', role: 'toolbar', 'aria-label': 'Zusatztasten' });
      this.e = el('section', { class: 'fenster terminal', 'aria-label': 'Übungs-Terminal' },
        el('div', { class: 'fenster-kopf' }, el('span', { class: 'ampel', 'aria-hidden': 'true' }, el('i'), el('i'), el('i')), this.titel, el('span', { class: 'fenster-art' }, 'Terminal')),
        this.flaeche, o.still ? null : this.ansage, o.still ? null : this.leiste);
      this.mass = el('span', { class: 't-mass', 'aria-hidden': 'true' }, '0'.repeat(50)); this.flaeche.append(this.mass);
      this.k = new K.Konsole({ breite: () => this.masse().b, hoehe: () => this.masse().h, melde: (e) => this.o.melde(e), neu: () => this.zeige() });
      if (o.still) { this.feld.disabled = true; this.feld.tabIndex = -1; }
      this.binde();
    }
    masse() {
      const r = this.mass.getBoundingClientRect(), s = getComputedStyle(this.flaeche);
      const b = Math.floor((this.flaeche.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight)) / (r.width / 50 || 8));
      return { b: Math.max(20, Math.min(200, b || 80)), h: Math.max(6, Math.floor((this.flaeche.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom)) / (r.height || 18)) || 24) };
    }
    fokus() { this.feld.focus({ preventScroll: true }); }
    binde() {
      const f = this.feld, k = this.k;
      f.addEventListener('keydown', (e) => {
        if (e.isComposing || e.keyCode === 229) return;
        let t = null; const g = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        if (e.ctrlKey && !e.metaKey && !e.altKey && 'cdlaeu'.includes(g) && g.length === 1) {
          if (g === 'c' && f.selectionStart !== f.selectionEnd && !/Mac|iP/.test(navigator.platform)) return; // anderswo kopiert Strg+C
          t = 'ctrl+' + g;
        } else if (e.metaKey || e.ctrlKey) return;
        else if (e.key === 'Enter') t = 'enter';
        else if (e.key === 'Tab') t = e.shiftKey ? 'shift+tab' : 'tab';
        else if (e.key === 'ArrowUp') t = 'up'; else if (e.key === 'ArrowDown') t = 'down'; else if (e.key === 'Escape') t = 'esc';
        else if (k.man) t = e.key === ' ' ? 'leer' : g; else if (this.imDialog() && /^[1-9]$/.test(g)) t = g;
        if (!t) return;
        // Tab soll niemanden im Terminal einsperren: in Claude und bei leerer Eingabe mit Umschalt weiter normal
        if (t === 'shift+tab' && k.art !== 'claude') return;
        if (t === 'esc' && k.art !== 'claude') return;
        e.preventDefault(); this.uebernimm(); k.taste(t);
      });
      f.addEventListener('input', (e) => {
        const v = f.value;
        if (k.man || this.imDialog()) { f.value = ''; for (const c of v) { if (c === '\n') k.taste('enter'); else k.taste(c === ' ' ? 'leer' : c.toLowerCase()); } this.zeige(); return; }
        if (v.includes('\n') && (/^insert(LineBreak|Paragraph)$/.test(e.inputType) || v.replace('\n', '') === k.zeile)) { // Return auf manchen Handy-Tastaturen
          const z = v.slice(0, Math.max(0, f.selectionStart - 1)) + v.slice(f.selectionStart); k.getippt(z, z.length); k.absenden(); return;
        }
        if (v.endsWith('\n')) { k.getippt(v.replace(/\n+$/, ''), v.length); this.zeige(); return; } // Eingesetztes wartet wie im echten Terminal auf Return
        k.getippt(v, f.selectionStart);
        if (k.zeile !== v) { f.value = k.zeile; f.setSelectionRange(k.cursor, k.cursor); }
        this.hoehe();
      });
      this.flaeche.addEventListener('click', (e) => {
        if (e.target.closest('button') || String(getSelection())) return;
        this.fokus();
      });
    }
    imDialog() { const c = this.k.sh.claude; return this.k.art === 'claude' && c && !!c.dialog; }
    uebernimm() { if (!this.k.man && !this.imDialog()) this.k.setze(K.glatt(this.feld.value), this.feld.selectionStart); }
    druck(t) {
      if (t[0] === '+' && t.length === 2) {
        if (this.imDialog() || this.k.man) return;
        this.uebernimm(); const k = this.k, c = k.cursor; k.getippt(k.zeile.slice(0, c) + t[1] + k.zeile.slice(this.feld.selectionEnd), c + 1); this.zeige();
      } else { this.uebernimm(); this.k.taste(t); }
    }
    tasten(art) {
      if (this.artTasten === art) return; this.artTasten = art;
      this.leiste.replaceChildren(...TASTEN[art].map(([t, was, name]) => el('button', { type: 'button', 'aria-label': name, title: name, onpointerdown: (e) => e.preventDefault(), onmousedown: (e) => e.preventDefault(), onclick: () => { this.druck(was); this.fokus(); } }, t)));
    }
    hoehe() { this.feld.style.height = 'auto'; this.feld.style.height = this.feld.scrollHeight + 'px'; }
    zeige() {
      const k = this.k, art = k.art, f = this.feld;
      this.e.dataset.art = art;
      const m = this.masse();
      this.titel.textContent = art === 'claude' ? `${K.USER} — claude — ${m.b}×${m.h}` : art === 'man' ? `${K.USER} — less ◂ man ${k.man.name} — ${m.b}×${m.h}` : `${K.USER} — -zsh — ${m.b}×${m.h}`;
      this.tasten(art === 'man' ? 'man' : art === 'claude' ? 'claude' : 'shell');
      this.nach.replaceChildren();
      if (art === 'man') {
        const z = k.man.zeilen.slice(k.man.pos, k.man.pos + m.h - 1);
        this.log.replaceChildren(el('pre', { class: 't-man' }, z.join('\n'))); this.unten.replaceChildren();
        this.prompt.textContent = k.man.pos + m.h - 1 >= k.man.zeilen.length ? '(END)' : ':'; f.value = '';
        this.prompt.classList.toggle('invers', this.prompt.textContent === '(END)');
        this.einzug(); this.flaeche.scrollTop = 0; return;
      }
      this.prompt.classList.remove('invers');
      this.log.replaceChildren(...this.zeichne(k.ausgabe));
      this.unten.replaceChildren();
      if (art === 'claude') this.claude(); else { this.unten.className = 't-unten'; this.zeile.classList.remove('c-eingabe', 'c-aus'); this.prompt.textContent = k.sh.prompt(); this.haengendes(); }
      f.setAttribute('aria-label', art === 'passwort' ? 'Passwort eingeben. Beim Tippen siehst du nichts.' : art === 'claude' ? 'Nachricht an Claude' : 'Befehl eingeben');
      this.zeile.hidden = !!k.sh.beendet;
      if (k.sh.beendet) this.nach.replaceChildren(el('button', { type: 'button', class: 't-knopf', onclick: () => { this.o.neustart(); this.fokus(); } }, 'Neues Terminal öffnen'));
      if (f.value !== k.zeile) f.value = k.zeile;
      if (document.activeElement === f) f.setSelectionRange(k.cursor, k.cursor);
      this.einzug();
      this.sage(); this.flaeche.scrollTop = this.flaeche.scrollHeight;
    }
    sage() {
      const c = this.k.sh.claude, a = this.k.ausgabe; let t = '';
      if (c) { const z = c.zeilen[c.zeilen.length - 1]; t = c.dialog ? [c.dialog.titel, c.dialog.frage, 'Ausgewählt: ' + (c.dialog.wahl[c.dialog.i] || '')].filter(Boolean).join('. ') : (z && z.art !== 'ich' ? z.text : '') + ' ' + K.CLAUDE_MODI[c.modus].zeile; }
      else { let i = a.length; while (i > 0 && a[i - 1].art !== 'prompt') i--; t = a.slice(i).map((x) => x.text).join(''); }
      t = t.trim().slice(0, 1200); if (this.ansage.textContent !== t) this.ansage.textContent = t;
    }
    /* Endet die Ausgabe ohne Zeilenumbruch ("Password:"), gehört das Ende in die Eingabezeile. */
    haengendes() {
      const l = this.k.ausgabe[this.k.ausgabe.length - 1];
      if (!l || l.art !== 'aus' || l.text.endsWith('\n') || this.k.art === 'bereit') return;
      const i = l.text.lastIndexOf('\n') + 1; this.prompt.textContent = l.text.slice(i);
      const letztes = this.log.lastElementChild; if (i === 0) letztes.remove(); else letztes.textContent = l.text.slice(0, i - 1);
    }
    einzug() { this.feld.style.textIndent = [...this.prompt.textContent].length + 'ch'; this.hoehe(); }
    zeichne(liste) {
      const aus = [];
      for (const { art, text } of liste) {
        if (art === 'kurs') aus.push(el('p', { class: 't-kurs' }, el('b', {}, 'Hinweis vom Kurs: '), text.trimEnd()));
        else if (art === 'marke') aus.push(el('span', { class: 't-marke' }, text));
        else aus.push(el('span', { class: 'a-' + art }, text));
      }
      // Blockelemente schlucken den Umbruch davor
      aus.forEach((e, i) => { if (aus[i + 1] && aus[i + 1].tagName === 'P' && e.tagName === 'SPAN') e.textContent = e.textContent.replace(/\n$/, ''); });
      const l = aus[aus.length - 1]; if (l && l.tagName === 'SPAN') l.textContent = l.textContent.replace(/\n$/, '');
      const g = []; for (const e of aus) { if (e.tagName === 'P') g.push(e); else { let v = g[g.length - 1]; if (!v || v.tagName === 'P') g.push(v = el('div', { class: 't-block' })); v.append(e); } }
      return g.filter((e) => e.textContent !== '' || e.childElementCount > 1);
    }
    claude() {
      const c = this.k.sh.claude, d = c.dialog;
      const kopf = el('div', { class: 'c-kopf' }, el('span', { class: 'c-logo', 'aria-hidden': 'true' }, ' ▐▛███▜▌\n▝▜█████▛▘\n  ▘▘ ▝▝'), el('span', {}, el('b', {}, 'Claude Code'), ` v${K.CLAUDE_VERSION}`, el('br'), K.CLAUDE_MODELLE[c.modell], el('br'), this.k.sh.kurz(c.ordner)));
      const zeilen = c.zeilen.map((z) => z.art === 'ich' ? el('p', { class: 'c-ich' }, '❯ ' + z.text)
        : z.art === 'kurs' ? el('p', { class: 't-kurs' }, el('b', {}, 'Hinweis vom Kurs: '), z.text)
          : z.art === 'werkzeug' ? el('p', { class: 'c-werkzeug' }, '● ', el('b', {}, z.text), z.rest ? el('span', {}, '\n  ⎿  ' + z.rest) : null)
            : el('p', { class: 'c-text' }, (z.art === 'claude' ? '● ' : '') + z.text));
      const teile = [d && d.art === 'vertrauen' ? null : kopf, d && d.art === 'vertrauen' ? null : el('p', { class: 'c-probe' }, 'Nachgestellt für den Kurs, mit festen Antworten'), ...zeilen];
      if (d) {
        teile.push(el('div', { class: 'c-dialog', role: 'group', 'aria-label': d.titel }, el('b', { class: 'c-titel' }, d.titel), ...(d.text || []).map((t) => el('p', {}, t)),
          d.inhalt ? el('pre', {}, d.art === 'schreiben' ? d.inhalt.map((x, i) => `${i + 1} ${x}`).join('\n') : (d.art === 'plan' ? "Here is Claude's plan:\n\n" : '') + d.inhalt.join('\n')) : null,
          d.frage ? el('p', {}, d.frage) : null,
          el('div', { class: 'c-wahl' }, d.wahl.map((w, i) => el('button', { type: 'button', class: i === d.i ? 'an' : null, 'aria-current': i === d.i ? 'true' : null, onpointerdown: (e) => e.preventDefault(), onclick: () => { d.nimm(i); this.k.zeilenanfang(); this.zeige(); this.fokus(); } }, `${i === d.i ? '❯' : ' '} ${d.nummern ? i + 1 + '. ' : ''}${w}`))),
          el('p', { class: 'c-leise' }, d.fuss)));
      }
      this.unten.className = 't-unten claude'; this.unten.replaceChildren(...teile.filter(Boolean));
      this.zeile.classList.toggle('c-eingabe', !d); this.zeile.classList.toggle('c-aus', !!d);
      this.prompt.textContent = d ? '' : '❯ ';
      if (!d) this.nach.replaceChildren(el('p', { class: 'c-modus', 'data-modus': c.modus }, c.hinweis || K.CLAUDE_MODI[c.modus].zeile));
    }
  }

  /* ---------- Fortschritt ---------- */
  let speicher; try { speicher = window.localStorage; } catch (e) { speicher = null; }
  const P = new K.Fortschritt(speicher || { getItem() { throw 0; }, setItem() { throw 0; }, removeItem() {} });
  const nr = (l) => K.LEKTIONEN.indexOf(l) + 1;
  let ansicht = null;

  function warnung() {
    const w = $('warnung'); w.hidden = P.sicher;
    if (!P.sicher) w.textContent = 'Dieser Browser speichert deinen Fortschritt nicht. Vielleicht surfst du in einem privaten Fenster. Schreib dir vor dem Schließen den Code unter „Fortschritt übertragen“ auf.';
  }

  /* ---------- Startseite ---------- */
  function startseite() {
    const naechste = K.LEKTIONEN.find((l) => l.id === P.zuletzt && !P.ganz(l)) || K.LEKTIONEN.find((l) => !P.ganz(l)) || K.LEKTIONEN[0];
    const begonnen = P.fertig.size > 0, alle = K.LEKTIONEN.every((l) => P.ganz(l));
    const finder = new Finder(), term = new Terminal({ still: true, melde() {} });
    const hero = el('section', { class: 'hero' },
      el('div', { class: 'hero-text' },
        el('h1', {}, 'Lerne das Terminal deines Mac kennen'),
        el('p', {}, 'In 15 kurzen Lektionen tippst du Befehle in ein Übungs-Terminal. Das Finder-Fenster daneben zeigt dir sofort, was sie bewirken. Vorwissen brauchst du keins, und kaputt machen kannst du nichts.'),
        el('a', { class: 'knopf', href: '#lektion/' + naechste.id }, alle ? 'Lektion 1 wiederholen' : begonnen ? `Weiter mit Lektion ${nr(naechste)}` : 'Mit Lektion 1 beginnen')),
      el('div', { class: 'hero-demo', inert: true, 'aria-hidden': 'true' }, finder.e, term.e));
    const fertig = K.LEKTIONEN.filter((l) => P.ganz(l)).length;
    const liste = el('section', { class: 'liste' }, el('h2', {}, 'Alle Lektionen'),
      el('p', { class: 'liste-stand' }, fertig ? `${fertig} von ${K.LEKTIONEN.length} erledigt. ` : '', 'Du kannst jederzeit jede Lektion öffnen. Der Reihe nach ist es am einfachsten.'),
      el('ol', {}, K.LEKTIONEN.map((l) => { const n = P.von(l).size, g = K.aufgabenVon(l).length; return el('li', { class: n === g ? 'fertig' : null }, el('a', { href: '#lektion/' + l.id }, el('span', { class: 'marke', html: n === g ? SVG.haken : String(nr(l)) }), el('span', { class: 'liste-text' }, el('b', {}, l.titel), el('span', {}, l.kurz)), el('span', { class: 'liste-zahl' }, n === g ? 'erledigt' : n ? `${n} von ${g}` : ''))); })));
    $('inhalt').replaceChildren(el('div', { class: 'start' }, hero, liste));
    $('leiste-titel').textContent = ''; document.title = 'Terminal-Starter-Kurs'; document.body.className = 'auf-start';
    // Vorführung: ein einziges Mal, danach steht sie still
    const schritte = ['ls', 'cd Documents', 'cd Rezepte', 'cat Apfelkuchen.txt', 'cd ..', 'mkdir Fotos'];
    let i = 0, aktiv = true; const alles = () => { finder.zeige(term.k.sh); term.zeige(); }; alles();
    const warte = (ms) => new Promise((r) => setTimeout(r, ms));
    (async () => {
      if (ruhig()) { for (const s of schritte.slice(0, 3)) { term.k.setze(s); term.k.absenden(); } alles(); return; }
      await warte(900);
      while (aktiv && i < schritte.length) {
        for (const c of schritte[i]) { if (!aktiv) return; term.k.setze(term.k.zeile + c); term.zeige(); await warte(70); }
        await warte(350); if (!aktiv) return; term.k.absenden(); alles(); i++; await warte(1300);
      }
    })();
    return { zu() { aktiv = false; } };
  }

  /* ---------- Lektion ---------- */
  const schoen = (s) => ({ '\x03': 'Ctrl C', '\x1b[Z': '⇧ ⇥', '\x1b': 'esc', '\u2193': '↓', '\u2191': '↑, dann Return', '\r': 'Return', q: 'Q', [K.PASSWORT]: 'das Passwort ' + K.PASSWORT }[s] || (s[0] === '\t' ? s.slice(1) + ', dann ⇥' : s));

  function lektion(l) {
    P.merke(l.id);
    const finder = new Finder();
    const streifen = el('div', { class: 'streifen', role: 'status', 'aria-live': 'polite' });
    let lauf, gerade = null; const karten = {};
    const term = new Terminal({ melde: (e) => { lauf.ereignis(e); }, neustart: () => { lauf.aufbauen(); gerade = null; auffrischen(); } });
    const altesNeu = term.k.o.neu; term.k.o.neu = () => { altesNeu(); finder.zeige(term.k.sh); streife(); };
    lauf = new K.Lauf(l, term.k, { fertig: P.von(l), erledigt: (a) => { P.erledige(l.id, a.id); gerade = a; warnung(); karte(a); fuss(); if (a.art === 'aufgabe' && !schmal()) setTimeout(() => zeigeStelle(a), 350); } });
    const hatTerminal = l.id !== 'gatekeeper';

    function karte(a) {
      const n = karten[a.id], fertig = lauf.fertig.has(a.id), jetzt = lauf.aktuelle() === a;
      n.e.classList.toggle('fertig', fertig); n.e.classList.toggle('jetzt', jetzt);
      n.marke.innerHTML = fertig ? SVG.haken : ''; n.marke.setAttribute('aria-label', fertig ? 'Erledigt' : 'Offen');
      n.lob.hidden = !fertig || !a.fertig; if (n.hilfe) n.hilfe.hidden = fertig;
    }
    function baueKarte(a, i, g) {
      const marke = el('span', { class: 'karte-marke', role: 'img' }), lob = el('p', { class: 'karte-lob', html: a.fertig || '' });
      const n = karten[a.id] = { marke, lob };
      const innen = [el('p', { class: 'karte-titel' }, `${a.art === 'wahl' ? 'Frage' : 'Aufgabe'} ${i + 1} von ${g}`), el('p', { class: 'karte-text', html: a.text })];
      if (a.art === 'wahl') {
        const antwort = el('p', { class: 'karte-antwort', role: 'status' });
        innen.push(el('div', { class: 'wahl' }, a.wahl.map((w, j) => el('button', { type: 'button', onclick: (e) => {
          const r = lauf.waehle(a.id, j);
          for (const b of e.currentTarget.parentElement.children) b.classList.remove('richtig', 'falsch');
          e.currentTarget.classList.add(r.richtig ? 'richtig' : 'falsch');
          antwort.innerHTML = r.text; antwort.className = 'karte-antwort ' + (r.richtig ? 'richtig' : 'falsch');
          Object.keys(karten).forEach((id) => karte(l.inhalt.find((x) => x.id === id))); gerade = null; streife();
        } }, w[0]))), antwort);
      } else {
        let s = 0; const tipps = el('div', { class: 'tipps', role: 'status' });
        const b = el('button', { type: 'button', class: 'leise', onclick: () => {
          if (s < a.tipps.length) tipps.append(el('p', { html: a.tipps[s] }));
          else tipps.append(el('p', {}, 'Lösung: ', ...a.loesung.flatMap((x, j) => [j ? ' und danach ' : null, el('code', {}, schoen(x))]).filter(Boolean)));
          s++; b.textContent = s < a.tipps.length ? 'Noch ein Tipp' : 'Lösung zeigen'; if (s > a.tipps.length) b.hidden = true;
        } }, 'Tipp zeigen');
        n.hilfe = el('div', { class: 'hilfe' }, tipps, b); innen.push(n.hilfe);
      }
      innen.push(lob);
      return (n.e = el('div', { class: 'karte', id: 'a-' + a.id }, marke, el('div', { class: 'karte-innen' }, innen)));
    }
    function zeigeStelle(a) {
      const n = a && karten[a.id] ? karten[a.id].e : null; if (!n) return;
      const y = n.getBoundingClientRect().top;
      window.scrollBy({ top: y - 90, behavior: ruhig() ? 'auto' : 'smooth' });
    }
    function streife() {
      if (!hatTerminal) return;
      const a = lauf.aktuelle(), teile = [], i = a ? l.inhalt.indexOf(a) : -1;
      const direkt = gerade && a && l.inhalt[i - 1] === gerade;
      const lob = gerade && el('p', { class: 'streifen-lob' }, el('span', { html: SVG.haken }), el('span', {}, 'Geschafft!'));
      if (lob) teile.push(lob);
      const weiter = (text, ziel) => el('button', { type: 'button', class: 'knopf klein nur-schmal', onclick: () => { terminalZu(); zeigeStelle(ziel); } }, text);
      if (!a) teile.push(weiter('Zum Ende der Lektion', K.aufgabenVon(l).at(-1)), el('p', {}, 'Alle Aufgaben dieser Lektion sind erledigt.'));
      else if (gerade && !direkt) teile.push(weiter('Weiter lesen', gerade), schmal() ? null : el('p', {}, 'Weiter geht es links im Text.'));
      else if (a.art === 'wahl') teile.push(weiter('Zur Frage', a), el('p', {}, 'Als Nächstes kommt eine Frage im Text.'));
      else teile.push(el('p', { html: a.text }));
      if (gerade && gerade.fertig) teile.push(el('p', { class: 'streifen-mehr', html: gerade.fertig })); // was als Nächstes kommt, steht oben, damit es auf dem Handy sichtbar bleibt
      streifen.replaceChildren(...teile.filter(Boolean)); streifen.scrollTop = 0;
    }
    const fussE = el('div', { class: 'lektion-fuss' });
    function fuss() {
      const n = K.LEKTIONEN[nr(l)], fertig = lauf.fertig.size === K.aufgabenVon(l).length;
      fussE.replaceChildren(...[
        el('p', {}, fertig ? 'Diese Lektion hast du erledigt.' : 'Du kannst auch weitergehen, ohne alle Aufgaben zu lösen.'),
        el('div', { class: 'reihe' }, n ? el('a', { class: 'knopf' + (fertig ? '' : ' zweit'), href: '#lektion/' + n.id }, `Nächste Lektion: ${n.titel}`) : el('a', { class: 'knopf', href: '#' }, 'Zurück zur Übersicht'),
          fertig ? el('button', { type: 'button', class: 'leise', onclick: () => { P.leere(l); wechsle(); } }, 'Lektion von vorn beginnen') : el('button', { type: 'button', class: 'leise', onclick: () => { P.alles(l); wechsle(); } }, 'Als erledigt markieren'))].filter(Boolean));
    }
    function auffrischen() { for (const a of K.aufgabenVon(l)) karte(a); fuss(); finder.zeige(term.k.sh); term.zeige(); streife(); }

    const aufgaben = K.aufgabenVon(l);
    const text = el('article', { class: 'lektion-text' }, el('h1', {}, el('span', { class: 'lektion-nr' }, `Lektion ${nr(l)}`), l.titel),
      l.inhalt.map((b) => b.art === 'text' ? el('div', { class: 'text', html: b.html }) : b.art === 'mac' ? el('aside', { class: 'mac' }, el('h3', {}, 'Probier es am Mac'), el('div', { html: b.html })) : baueKarte(b, aufgaben.indexOf(b), aufgaben.length)),
      l.neu.length ? el('section', { class: 'neu-gelernt' }, el('h2', {}, 'Das nimmst du mit'), spickTabelle(l)) : null, fussE);

    const zuBtn = el('button', { type: 'button', class: 'pult-zu nur-schmal', onclick: () => { terminalZu(); zeigeStelle(gerade || lauf.aktuelle()); } }, 'Zum Text');
    const reset = el('button', { type: 'button', class: 'leise', title: 'Stellt die Übungsdateien wieder her. Dein Fortschritt bleibt.', onclick: () => { gerade = null; lauf.aufbauen(); auffrischen(); term.fokus(); } }, 'Terminal zurücksetzen');
    const pult = el('div', { class: 'pult', id: 'pult' }, el('div', { class: 'pult-kopf' }, streifen, zuBtn), finder.e, term.e, el('div', { class: 'pult-fuss' }, reset));
    const auf = el('button', { type: 'button', class: 'knopf zum-terminal nur-schmal', onclick: () => { document.body.classList.add('terminal-offen'); gerade = null; passe(); term.fokus(); auffrischen(); } }, 'Zum Terminal');
    function terminalZu() { document.body.classList.remove('terminal-offen'); term.feld.blur(); passe(); }

    /* Handy: Das Terminal füllt genau den Platz über der Bildschirmtastatur. */
    const vv = window.visualViewport;
    function passe() {
      if (document.body.classList.contains('terminal-offen') && schmal() && vv) { pult.style.height = vv.height + 'px'; pult.style.top = vv.offsetTop + 'px'; document.body.classList.toggle('tastatur', vv.height < screen.height * 0.72); term.flaeche.scrollTop = term.flaeche.scrollHeight; } else { pult.style.height = ''; pult.style.top = ''; }
    }
    const groesse = () => { passe(); term.zeige(); };
    if (vv) { vv.addEventListener('resize', groesse); vv.addEventListener('scroll', passe); }
    window.addEventListener('resize', groesse);
    /* Am Mac: Wer einfach lostippt, landet im Terminal, auch nach einem Klick in den Text. */
    const lostippen = (e) => {
      if (!hatTerminal || schmal() || e.key.length !== 1 || e.key === ' ' || e.metaKey || e.ctrlKey || e.altKey && !e.key.trim() || document.querySelector('dialog[open]') || /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
      term.fokus();
    };
    document.addEventListener('keydown', lostippen);

    $('inhalt').replaceChildren(el('div', { class: 'lektion' + (hatTerminal ? '' : ' ohne') }, text, hatTerminal ? pult : null, hatTerminal ? auf : null));
    $('leiste-titel').textContent = `${nr(l)}. ${l.titel}`; document.title = `${l.titel} | Terminal-Starter-Kurs`; document.body.className = 'auf-lektion';
    lauf.aufbauen(); auffrischen();
    if (lauf.fertig.size && lauf.aktuelle()) setTimeout(() => zeigeStelle(lauf.aktuelle()), 60);
    K.jetzt = { lauf, term, lektion: l }; // Einstieg für die Browser-Tests
    return { zu() { if (vv) { vv.removeEventListener('resize', groesse); vv.removeEventListener('scroll', passe); } window.removeEventListener('resize', groesse); document.removeEventListener('keydown', lostippen); } };
  }

  /* ---------- Spickzettel ---------- */
  const spickTabelle = (l) => el('dl', { class: 'spick' }, l.neu.map(([b, t]) => el('div', {}, el('dt', {}, el('code', {}, b)), el('dd', {}, t))));
  const dialogKopf = (id, titel) => el('div', { class: 'dialog-kopf' }, el('h2', { id }, titel), el('button', { type: 'button', class: 'leise', onclick: (e) => e.currentTarget.closest('dialog').close() }, 'Schließen'));
  function spickzettel() {
    const d = $('d-spick');
    d.replaceChildren(dialogKopf('d-spick-t', 'Spickzettel'), ...K.LEKTIONEN.filter((l) => l.neu.length).map((l) => el('section', {}, el('h3', {}, el('a', { href: '#lektion/' + l.id, onclick: () => d.close() }, l.titel)), spickTabelle(l))));
    d.showModal(); d.scrollTop = 0;
  }

  /* ---------- Übertragen ---------- */
  async function kopiere(t, b, feld) {
    const alt = b.textContent;
    try { await navigator.clipboard.writeText(t); b.textContent = 'Kopiert'; } catch (e) { feld.focus(); feld.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) { ok = false; } b.textContent = ok ? 'Kopiert' : 'Bitte von Hand kopieren'; }
    setTimeout(() => { b.textContent = alt; }, 2000);
  }
  function uebertragen(meldung) {
    const d = $('d-uebertragen'), code = K.code.erzeuge(P.fertig), link = K.ADRESSE + '#fortschritt=' + code;
    const zeile = (id, name, wert) => { const f = el('input', { id, readonly: true, value: wert, onfocus: (e) => e.currentTarget.select() }); return el('div', { class: 'feld' }, el('label', { for: id }, name), el('div', { class: 'reihe' }, f, el('button', { type: 'button', class: 'knopf klein', onclick: (e) => kopiere(wert, e.currentTarget, f) }, 'Kopieren'))); };
    const ein = el('input', { id: 'code-ein', autocapitalize: 'characters', autocorrect: 'off', autocomplete: 'off', spellcheck: 'false' });
    const antwort = el('p', { role: 'status', class: 'antwort' }, meldung || '');
    d.replaceChildren(dialogKopf('d-uebertragen-t', 'Fortschritt übertragen'),
      el('p', {}, 'Dein Fortschritt liegt nur in diesem Browser. Mit dem Link oder dem Code nimmst du ihn auf ein anderes Gerät mit. Das ist auch deine Sicherungskopie: Safari löscht den gespeicherten Stand, wenn du den Kurs sieben Tage lang nicht benutzt.'),
      zeile('link-aus', 'Link für das andere Gerät', link), zeile('code-aus', 'Oder der Code zum Abtippen', code),
      el('form', { class: 'feld', onsubmit: (e) => { e.preventDefault(); const s = K.code.lies(ein.value.includes('=') ? ein.value.split('=').pop() : ein.value); if (!s) { antwort.textContent = 'Dieser Code stimmt nicht. Vergleiche ihn bitte Zeichen für Zeichen.'; return; } const n = P.uebernimm(s); warnung(); wechsle(); uebertragen(dankeText(n)); } },
        el('label', { for: 'code-ein' }, 'Code von einem anderen Gerät eingeben'), el('div', { class: 'reihe' }, ein, el('button', { class: 'knopf klein' }, 'Übernehmen')), antwort),
      el('details', {}, el('summary', {}, 'Fortschritt löschen'), el('p', {}, 'Alle Häkchen in diesem Browser verschwinden. Das lässt sich nur mit einem vorher notierten Code rückgängig machen.'), el('button', { type: 'button', class: 'knopf klein gefahr', onclick: () => { P.loesche(); d.close(); location.hash = ''; wechsle(); } }, 'Alles löschen')));
    if (!d.open) d.showModal(); d.scrollTop = 0;
  }
  const dankeText = (n) => n === 0 ? 'Hier war schon alles davon erledigt. Es hat sich nichts geändert.' : n === 1 ? 'Übernommen: eine Aufgabe ist dazugekommen.' : `Übernommen: ${n} Aufgaben sind dazugekommen.`;

  /* ---------- Seitenwechsel ---------- */
  function wechsle() {
    if (ansicht) ansicht.zu();
    document.body.className = '';
    let h = location.hash.slice(1); try { h = decodeURIComponent(h); } catch (e) { /* beschädigter Link: so nehmen, wie er ist */ }
    let danach = null;
    if (h.startsWith('fortschritt=')) {
      const s = K.code.lies(h.slice(12)); history.replaceState(null, '', location.pathname + location.search + '#');
      const t = s ? dankeText(P.uebernimm(s)) : 'Der Link ist unvollständig. Kopiere ihn bitte noch einmal ganz.'; danach = () => uebertragen(t);
    }
    const l = K.LEKTIONEN.find((x) => 'lektion/' + x.id === h);
    ansicht = l ? lektion(l) : startseite();
    warnung(); if (danach) danach();
  }
  window.addEventListener('hashchange', () => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); wechsle(); window.scrollTo(0, 0); $('inhalt').focus({ preventScroll: true }); });
  document.querySelector('[data-sprung]').addEventListener('click', (e) => { e.preventDefault(); $('inhalt').focus(); });
  $('b-spick').addEventListener('click', spickzettel); $('b-uebertragen').addEventListener('click', () => uebertragen());
  for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', (e) => { // nur neben dem Fenster schließen, nicht auf seinem leeren Rand
    const r = d.getBoundingClientRect(); if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) d.close();
  });
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  K.P = P; wechsle();
})(globalThis.Kurs = globalThis.Kurs || {});

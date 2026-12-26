# Terminal-Starter-Kurs

Ein deutscher Kurs für das Terminal des Mac, für Menschen ohne jede Vorerfahrung. 15 kurze Lektionen mit einem Übungs-Terminal im Browser, in dem die gelernten Befehle wirklich funktionieren.

**Kurs öffnen:** https://mmeissner.github.io/Terminal-Starter-Kurs/

## Benutzen

- **Im Browser:** Link öffnen, fertig. Der Kurs läuft auf dem Mac und auf dem Handy.
- **Als Datei:** [`docs/index.html`](docs/index.html) herunterladen und doppelklicken. Der ganze Kurs steckt in dieser einen Datei und braucht kein Internet.
- **Fortschritt:** Er wird nur im benutzten Browser gespeichert, ohne Konto und ohne Server. Mit „Fortschritt übertragen“ nimmt man ihn per Link oder Code auf ein anderes Gerät mit.
- **Achtung bei Safari:** Safari löscht den gespeicherten Stand, wenn die Seite sieben Tage lang nicht benutzt wird. Der Code dient dann als Sicherungskopie.

## Was das Übungs-Terminal kann

Nachgebaut ist nur, was im Kurs vorkommt. Vorbild ist macOS 27: Ausgaben und Fehlermeldungen werden mit Aufnahmen von einem echten Mac verglichen. Was es auf dem Mac gibt, der Kurs aber nicht behandelt, führt zu einem gekennzeichneten „Hinweis vom Kurs“ und nie zu einer erfundenen Fehlermeldung. Claude ist in den Lektionen 13 und 14 nachgestellt und antwortet mit festen Beispielen.

Woher die Inhalte stammen, steht in [QUELLEN.md](QUELLEN.md), Lizenzhinweise in [LIZENZEN.md](LIZENZEN.md).

## Ändern

| Datei | Inhalt |
|---|---|
| `src/lektionen.js` | alle Texte, Aufgaben, Tipps und Lösungen |
| `src/shell.js`, `src/befehle.js`, `src/vfs.js` | Übungs-Terminal: Eingabe, Befehle, Dateien |
| `src/claude.js` | nachgestelltes Claude |
| `src/app.js`, `src/style.css`, `src/index.html` | Oberfläche |
| `src/fortschritt.js` | Speichern und Übertragen |
| `src/daten.js` | aus der Mac-Aufnahme erzeugt, nicht von Hand ändern |

```
node build.mjs                    # baut docs/index.html neu
node --test 'test/*.test.mjs'     # Übungs-Terminal und Lektionen prüfen
node test/browser/chromium.mjs    # ganzen Kurs im Browser durchgehen (braucht Playwright)
```

Neue Aufgaben gehören ans Ende der letzten Lektion oder in eine neue Lektion am Schluss. Sonst passen alte Übertragungscodes nicht mehr.

GitHub prüft jede Änderung zusätzlich in Safari und Chrome auf Macs mit macOS 26 und 27 und in Safari auf zwei iPhones im Simulator.

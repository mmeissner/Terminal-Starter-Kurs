# Quellen

Stand: Dezember 2026. Maßstab sind macOS 27 (Golden Gate) und Claude Code 2.1.358.

## Terminal, Befehle und Fehlermeldungen (Lektionen 1 bis 11 und 15)

- **Aufnahmen von einem echten Mac:** macOS 27.0.1 mit M1-Chip auf einem Testrechner von GitHub, eine Aufnahme mit englischer (249 Befehle) und eine mit deutscher Spracheinstellung (389 Befehle), mit Ausgaben und Fehlermeldungen. Skripte: `test/mac/`, Ergebnis: `test/referenz/`. Der Test `test/referenz.test.mjs` vergleicht sie mit dem Übungs-Terminal.
- **Handbuchseiten:** aus den von Apple veröffentlichten Quelltexten erzeugt und alle mit der Aufnahme von macOS 27.0.1 verglichen: 13 von 16 stimmen im Wortlaut überein. Die übrigen drei (`cat`, `pwd`, `clear`) wurden nach der Aufnahme berichtigt.
- Deutsche Datums- und Zahlenformate: eigene Aufnahme mit deutscher Spracheinstellung auf macOS 27.0.1 (26A434).
- Quelltexte von Apple zu `ls`, `cp`, `mv`, `rm`, `mkdir`: https://github.com/apple-oss-distributions/file_cmds
- Terminal öffnen und beenden: https://support.apple.com/de-de/guide/terminal/apd5265185d-f365-44cb-8b09-71a064a42125/mac
- Deutsche Ordnernamen im Finder, Dialogtexte zu Datenschutz und zum Einsetzen von Text: aus den Sprachdateien von macOS 27.0.1 ausgelesen

## Gatekeeper (Lektion 12)

- Sicher Apps auf dem Mac öffnen: https://support.apple.com/de-de/102445
- Weg über „Dennoch öffnen“, verfügbar für etwa eine Stunde: https://support.apple.com/de-de/guide/mac-help/mh40616/mac und https://support.apple.com/de-de/guide/mac-help/mh40617/mac
- Wortlaut der Fenster: aus den Sprachdateien von macOS 27.0.1. Die App-Namen sind erfunden.
- Was bei einer beschädigten App zu tun ist, sagt Apple auf den Hilfeseiten nicht. Der Rat, sie zu löschen, steht im Hinweisfenster selbst. Der Rat, sie beim Hersteller neu zu laden, stammt vom Kurs.

## Claude (Lektionen 13 und 14)

- Modi und Rechte: https://code.claude.com/docs/en/permission-modes
- Parameter: https://code.claude.com/docs/en/cli-reference
- Tasten und Kurzbefehle: https://code.claude.com/docs/en/interactive-mode
- Fenster und Texte: aus Claude Code 2.1.358 aufgezeichnet, die Antworten sind Beispiele des Kurses

## Speichern im Browser

- Safari löscht gespeicherte Daten nach sieben Tagen ohne Nutzung: https://webkit.org/tracking-prevention/

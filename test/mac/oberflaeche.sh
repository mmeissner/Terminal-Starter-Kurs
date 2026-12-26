#!/bin/bash
# Sammelt deutsche Originaltexte der macOS-Oberflaeche (nur zum Abgleich im Kurs).
Z=$1; mkdir -p "$Z"
sw_vers > "$Z/version.txt"; uname -m >> "$Z/version.txt"; safaridriver --version >> "$Z/version.txt" 2>&1
zsh --version >> "$Z/version.txt"
de() { # Datei -> deutsche Texte
  python3 - "$1" <<'P'
import json,plistlib,sys
p=sys.argv[1]
try: d=plistlib.load(open(p,'rb'))
except Exception as e: sys.exit()
d=d.get('de',d) if p.endswith('.loctable') else d
for k,v in d.items():
    if isinstance(v,str): print(k.replace('\n','\\n'),'=>',v.replace('\n','\\n'))
P
}
S=/System/Library/CoreServices
{ for f in $(find $S/SystemFolderLocalizations -name '*.loctable' -o -path '*de.lproj*' -name '*.strings' 2>/dev/null | grep -i folderloc); do echo "# $f"; de "$f"; done; } > "$Z/ordnernamen.txt" 2>&1
{ find $S/CoreServicesUIAgent.app -name '*.loctable' -o -path '*CoreServicesUIAgent*' -path '*de.lproj*' -name '*.strings' | while read -r f; do echo "# $f"; de "$f"; done; } > "$Z/gatekeeper.txt" 2>&1
{ find /System/Library/PrivateFrameworks/TCC.framework -name '*.loctable' | while read -r f; do echo "# $f"; de "$f"; done; } > "$Z/tcc.txt" 2>&1
{ find /System/Library/ExtensionKit/Extensions -maxdepth 1 -iname '*security*' ; find /System/Library/ExtensionKit/Extensions -ipath '*security*' -name '*.loctable' | while read -r f; do echo "# $f"; de "$f"; done; } > "$Z/einstellungen.txt" 2>&1
{ find /System/Applications/Utilities/Terminal.app -name '*.loctable' | while read -r f; do echo "# $f"; de "$f"; done; } > "$Z/terminal-app.txt" 2>&1
{ find $S/Finder.app -name '*.loctable' | while read -r f; do echo "# $f"; de "$f" | grep -i -E 'Pfad|Dienstprogramme|Gehe zu|Dokumente|Papierkorb entleeren|ausgeblendet'; done; } > "$Z/finder.txt" 2>&1
wc -l "$Z"/*

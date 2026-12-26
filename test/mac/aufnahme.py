"""Nimmt echte Terminal-Ausgaben auf einem Mac auf (Referenz fuer den Emulator).

Laeuft nur in GitHub Actions auf macOS. Legt dort einen Benutzer "alex" an,
startet dessen normale zsh in einem Pseudo-Terminal und schreibt zu jedem Befehl
die Ausgabe nach JSON.
"""
import fcntl, json, os, pty, re, select, struct, subprocess, sys, termios, time

ZIEL = sys.argv[1]
os.makedirs(ZIEL, exist_ok=True)
PW = "Kurs-2027-xyz"


def sh(cmd):
    r = subprocess.run(cmd, shell=True, capture_output=True, text=True, errors="replace")
    return (r.stdout + r.stderr).strip()


print(sh(f"sudo sysadminctl -addUser alex -fullName Alex -password {PW} -admin"))
print(sh("sudo createhomedir -c -u alex"))
print(sh("sudo scutil --set HostName MacBook-Pro; hostname"))
# Passwortabfrage bei sudo wie auf einem normalen Mac (nur fuer den Testbenutzer)
print(sh("echo 'alex ALL=(ALL) PASSWD: ALL' | sudo tee /etc/sudoers.d/zz-kurs && sudo chmod 440 /etc/sudoers.d/zz-kurs"))
# Uebungsdateien des Kurses anlegen
hier = os.path.dirname(os.path.abspath(__file__))
for e in json.load(open(f"{hier}/../../src/start.json", encoding="utf-8"))["home"]:
    ziel = "/Users/alex/" + e["p"]
    open("/tmp/kursdatei", "wb").write(e["t"].encode() if "t" in e else os.urandom(e["s"]))
    print(sh(f"sudo mkdir -p '{os.path.dirname(ziel)}' && sudo cp /tmp/kursdatei '{ziel}' && sudo chmod {e.get('m', '644')} '{ziel}'"))
print(sh("sudo chown -R alex:staff /Users/alex/Desktop /Users/alex/Documents /Users/alex/Downloads /Users/alex/Pictures"))
print(sh("hdiutil create -size 20m -fs ExFAT -volname USB-Stick /tmp/usb.dmg && hdiutil attach /tmp/usb.dmg && echo 'Hallo vom Stick' > /Volumes/USB-Stick/Info.txt"))

PROMPT = re.compile(r"alex@MacBook-Pro [^\n%]* % $")
ANSI = re.compile(r"\x1b\[[0-9;?]*[A-Za-z]|\x1b[=>]|\x1b\][^\x07]*\x07")


class Sitzung:
    def __init__(self, zle):
        self.pid, self.fd = pty.fork()
        if self.pid == 0:
            os.execvp("sudo", ["sudo", "-u", "alex", "-i", "env", "-u", "LC_ALL", "-u", "LC_CTYPE", "LANG=de_DE.UTF-8", "TERM=xterm-256color", "PATH=/usr/bin:/bin:/usr/sbin:/sbin", "/bin/zsh", "-l"])
        fcntl.ioctl(self.fd, termios.TIOCSWINSZ, struct.pack("HHHH", 24, 80, 0, 0))
        self.start = self.lies()
        if not zle:
            self.tippe("unsetopt zle prompt_sp prompt_cr\n")

    def lies(self, timeout=20, prompt=True, ruhe=None):
        buf, ende, letzte = b"", time.time() + timeout, time.time()
        while time.time() < ende:
            r, _, _ = select.select([self.fd], [], [], 0.2)
            if r:
                try:
                    d = os.read(self.fd, 65536)
                except OSError:
                    break
                buf += d
                letzte = time.time()
            text = ANSI.sub("", buf.decode("utf-8", "replace")).replace("\r\n", "\n")
            if prompt and not r and PROMPT.search(text):
                break
            if ruhe and time.time() - letzte > ruhe:
                break
        return buf.decode("utf-8", "replace")

    def tippe(self, s, **k):
        os.write(self.fd, s.encode())
        return self.lies(**k)

    def befehl(self, cmd):
        anfang = time.time()
        roh = self.tippe(cmd + "\n", timeout=8)
        t = ANSI.sub("", roh).replace("\r\n", "\n")
        m = PROMPT.search(t)
        self.hing = not m
        if not m:  # haengt: abbrechen, damit die naechsten Befehle sauber laufen
            self.tippe("\x03", timeout=8)
        if time.time() - anfang > 3:
            print(f"langsam ({time.time() - anfang:.0f}s): {cmd}", flush=True)
        self.prompt = m.group(0) if m else None
        t = PROMPT.sub("", t)
        if t.startswith(cmd + "\n"):
            t = t[len(cmd) + 1:]
        return t


faelle = []
for datei in ("faelle.txt", "faelle2.txt"):
    faelle += open(os.path.join(os.path.dirname(os.path.abspath(__file__)), datei), encoding="utf-8").read().splitlines()
s = Sitzung(zle=False)
aus = []
for z in faelle:
    if not z.strip() or z.startswith("##"):
        continue
    if z.startswith("PW "):  # Befehl mit Passwortabfrage
        cmd = z[3:].replace("FALSCH ", "")
        a = s.tippe(cmd + "\n", timeout=8, ruhe=2)
        b = ""
        if "assword" in a:
            if "FALSCH " in z:
                b = s.tippe("falsch\n", timeout=8, ruhe=4)
            b += s.tippe(PW + "\n")
        aus.append({"cmd": cmd, "vor_passwort": a, "nach_passwort": b})
    elif z.startswith("CTRLC "):
        cmd = z[6:]
        a = s.tippe(cmd + "\n", timeout=2, prompt=False)
        b = s.tippe("\x03")
        aus.append({"cmd": cmd, "vor_ctrl_c": a, "nach_ctrl_c": b})
    else:
        aus.append({"cmd": z, "out": s.befehl(z), "prompt": s.prompt, **({"hing": True} if s.hing else {})})
    json.dump(aus, open(f"{ZIEL}/befehle.json", "w"), ensure_ascii=False, indent=1)
print("Befehle fertig", flush=True)

# Tab-Vervollstaendigung und Prompt mit eingeschaltetem Zeileneditor, roh
t = Sitzung(zle=True)
tabs = {"anmeldung": t.start}
for name, tasten in {
    "cd Doc<Tab>": "cd Doc\t", "cd Do<Tab>": "cd Do\t", "cd Do<Tab><Tab>": "cd Do\t\t",
    "ls Lib<Tab>": "ls Lib\t", "cd xyz<Tab>": "cd xyz\t", "cd /App<Tab>": "cd /App\t",
    "who<Tab>": "who\t", "whoa<Tab>": "whoa\t", "cat Mein<Tab>": "cat Mein\t", "Text<Ctrl-C>": "ls Docu",
}.items():
    tabs[name] = t.tippe(tasten, timeout=4, ruhe=1.5, prompt=False)
    tabs[name + " danach ^C"] = t.tippe("\x03", timeout=4, ruhe=1)
json.dump(tabs, open(f"{ZIEL}/tasten.json", "w"), ensure_ascii=False, indent=1)

# Handbuchseite im Blaetterprogramm, Fortsetzungszeile und Abmeldung, roh
u = Sitzung(zle=True)
roh = {}
for name, tasten in {
    "man whoami": "man whoami\n", "man Leertaste": " ", "man q": "q",
    "man ls": "man ls\n", "man ls Leertaste": " ", "man ls q": "q",
    "offenes Anfuehrungszeichen": "echo 'offen\n", "weiter": "zu'\n",
    "doppelt offen": "echo \"offen\n", "abbruch": "\x03",
    "Pfeil hoch": "\x1b[A", "Pfeil hoch 2": "\x1b[A", "Pfeil runter": "\x1b[B", "abbruch 2": "\x03",
    "clear": "clear\n", "Ctrl-L": "\x0c", "exit": "exit\n",
}.items():
    roh[name] = u.tippe(tasten, timeout=4, ruhe=1, prompt=False)
json.dump(roh, open(f"{ZIEL}/roh.json", "w"), ensure_ascii=False, indent=1)
for m in "ls cat cp mv rm mkdir rmdir pwd echo date touch which whoami tty clear man open sudo cd".split():
    open(f"{ZIEL}/man-{m}.txt", "w").write(sh(f"MANWIDTH=80 man {m} | col -bx"))
open(f"{ZIEL}/alle-befehle.txt", "w").write(sh("ls /bin /usr/bin /sbin /usr/sbin"))
open(f"{ZIEL}/zsh-eingebaut.txt", "w").write(sh("zsh -fc 'print -l ${(k)builtins} ${(k)reswords}'"))
open(f"{ZIEL}/zshrc_Apple_Terminal.txt", "w").write(sh("cat /etc/zshrc_Apple_Terminal"))

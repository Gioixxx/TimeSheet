#!/bin/bash
# Backup notturno del TimeSheet vero, da eseguire sul Pi (crontab dell'utente):
#   30 2 * * * $HOME/stacks/timesheet-backup/backup.sh >> $HOME/timesheet-backups/auto/backup.log 2>&1
#
# Legge il database in sola lettura e non ferma l'app. Il file compare con il nome definitivo solo
# dopo i controlli, quindi un .tar.gz presente nella cartella è sempre un backup valido.
set -euo pipefail
umask 077

DEST="$HOME/timesheet-backups/auto"
KEEP=30

mkdir -p "$DEST"
work=$(mktemp -d "$DEST/.tmp.XXXXXX")
trap 'rm -rf "$work"' EXIT
trap 'echo "$(date "+%F %T") ERRORE: backup non riuscito"' ERR

volume=$(docker inspect -f '{{range .Mounts}}{{if eq .Destination "/data"}}{{.Source}}{{end}}{{end}}' timesheet)
[ -n "$volume" ]

# API di backup di SQLite: copia coerente anche durante una scrittura.
# sudo serve solo a leggere il volume Docker; i file prodotti tornano dell'utente.
sudo -n python3 - "$volume/timesheet.db" "$work/timesheet.db" <<'PY'
import sqlite3, sys
src = sqlite3.connect(f"file:{sys.argv[1]}?mode=ro", uri=True, timeout=30)
dst = sqlite3.connect(sys.argv[2])
src.backup(dst)
dst.close()
src.close()
PY
# Chiave delle sessioni: senza, dopo un ripristino bisogna rifare il login.
sudo -n cat "$volume/.auth-secret" > "$work/.auth-secret"
sudo -n chown "$(id -u):$(id -g)" "$work/timesheet.db"

entries=$(python3 - "$work/timesheet.db" <<'PY'
import sqlite3, sys
db = sqlite3.connect(f"file:{sys.argv[1]}?mode=ro", uri=True)
result = db.execute("pragma integrity_check").fetchone()[0]
if result != "ok":
    sys.exit(f"integrity_check: {result}")
count = db.execute('select count(*) from "TimeEntry"').fetchone()[0]
if count == 0:
    sys.exit("nessuna voce: database vuoto o sbagliato")
print(count)
PY
)

name="timesheet-$(date +%Y%m%d-%H%M%S).tar.gz"
tar -czf "$work/$name" -C "$work" timesheet.db .auth-secret
gzip -t "$work/$name"
mv "$work/$name" "$DEST/$name"

# Solo i file creati da questo script: i backup manuali nella cartella superiore non si toccano.
find "$DEST" -maxdepth 1 -type f -name 'timesheet-????????-??????.tar.gz' | sort -r | tail -n +$((KEEP + 1)) | xargs -r rm --

echo "$(date '+%F %T') ok $name ($entries voci)"

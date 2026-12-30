#!/bin/sh
# Avvio della demo: database nuovo, dati finti, poi l'app fino alle 04:00.
set -e

cd /app

# /data è in RAM e un riavvio lo svuota; la rimozione esplicita vale se un giorno non lo fosse.
rm -f /data/timesheet.db /data/timesheet.db-journal

prisma migrate deploy
node demo/seed.cjs

# Alle 04:00 `timeout` ferma l'app e `restart: unless-stopped` fa ripartire questo script.
now=$(date +%s)
reset_at=$(date -d 'today 04:00' +%s)
if [ "$reset_at" -le "$((now + 60))" ]; then
  reset_at=$(date -d 'tomorrow 04:00' +%s)
fi

exec timeout --kill-after=15 "$((reset_at - now))" node server.js

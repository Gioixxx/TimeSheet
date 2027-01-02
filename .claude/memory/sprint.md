# Sprint Corrente

Stato del lavoro in corso. Aggiornato con `/sprint`.
Ultimo aggiornamento: 2026-12-30

---

## Sprint attivo

**Nome/Numero:** Hardening deploy CasaOS
**Inizio:** 2026-07-16
**Fine prevista:** [data]
**Obiettivo:** Consolidare l'infrastruttura di deploy sul Pi/CasaOS dopo il rilascio del login (v1.1.0): auto-update affidabile e sync della configurazione senza intervento manuale.

### In corso

- [ ] Prova reale delle notifiche reminder su un telefono Android: la correzione del 2026-12-30 è stata provata solo simulando il blocco di Chrome
- [ ] La pagina a volte non si aggiorna dopo un salvataggio (dato salvato, basta ricaricare) — causa non trovata, vedi [[tech-debt]]. Rimandato dall'utente il 2026-12-30
- [ ] Prova in parallelo di `timesheet.gioix.dev` (dal 2026-12-30, circa una settimana): salvataggio voci, microfono, notifiche, installazione come app. Se va tutto bene, chiudere la porta 3000 sul router; Caddy si può togliere dopo
- [ ] Controllare il primo backup notturno (`~/timesheet-backups/auto/backup.log`) e il primo reset della demo alle 04:00
- [ ] T-0003 Rilascio 1.5.0 (aperto 2026-11-11). Fatto: commit 1de1cd3 `chore(release): 1.5.0`, merge --no-ff b0ccb57 su main; backup pre-rilascio sul Pi in `~/timesheet-backups/20261111-112537-pre-1.5.0/`; digest di rollback `ghcr.io/gioixxx/timesheet@sha256:0f5e36a340c35557ff58c40d98d0290eea38f59b763280d6c1ea7a887d008d42` (immagine del 25/09). Prossimi passi: (1) l'utente crea il tag annotato `v1.5.0` e fa il push (il Dot Git non lo fa); (2) rieseguire tsc e build, non ancora fatti dal Tester; (3) build GHCR verde; (4) deploy sul Pi con `docker compose up -d` (non un restart), a mano dall'utente; (5) verifica: `docker inspect timesheet --format '{{.Created}}'`, healthcheck, `docker compose ps`. Deploy: al 2026-12-30 risultava sul Pi l'immagine `sha-b0ccb57` dall'11/11, quindi fatto.
- [ ] Watchtower non è mai stato attivo sul Pi — i deploy vanno spinti a mano con `force_update` finché non si configura
- [ ] `deploy_app` "Permission denied" su `/DATA/AppData/timesheet` — **causa trovata il 2026-09-15** (dir `root:root`, utente SSH `gioixxx` uid 1000, SFTP senza sudo). Fix noto e a un comando: `sudo chown -R gioixxx:gioixxx /DATA/AppData/timesheet`. Non applicato, vedi [[tech-debt]]
- [ ] Verificare se iAPi funziona per il parsing NL nel form (`TimeEntryForm`, sostituito a Gemini) — in attesa che l'utente testi manualmente e riporti l'esito
- [ ] Rami da chiudere: feat/riepilogo-mensile (locale e origin) e chore/t0001-consoleclaude (locale), vedi tech-debt.

### Completati

- [x] **Verifica e correzione della grafica (2026-12-30)** — 12 punti (reminder, filtri, temi chiari, telefono, errori di rete, accessibilità), link di ritorno del login che poteva uscire dal sito, finestre che si chiudevano selezionando il testo. Tutto su `main` e sul Pi (demo e istanza vera, `sha-ece29b9`), 375 voci identiche prima e dopo. Rami locali già uniti: `fix/verifica-ui`, `fix/redirect-login`, `fix/chiusura-finestre`
- [x] **Pubblicazione su `gioix.dev` (2026-12-30)** — tunnel, demo su `timesheet-demo.gioix.dev`, istanza vera su `timesheet.gioix.dev` dietro Access, backup notturno sul Pi con ripristino provato (375 voci). Vedi [[decisions]]
- [x] **T-0002 Vista riepilogo mensile (2026-11-11)**: `/calendario/riepilogo`, Vitest in `npm test` (112 verdi), mergiato su main (b0ccb57). Aperto a mano: scroll all'hash e highlight dopo navigazione client; modifica e riapertura del riepilogo; AUTH_ENABLED=true; tastiera; zoom 200%; tema dark-sunset; parità su dati reali; Electron e Docker. Decisioni in [[decisions]].
- [x] **Pulizia `CLAUDE.md` (solo ConsoleClaude) e versionamento dell'installazione ConsoleClaude (2026-11-11)** — T-0001; regole in [[decisions]], debito in [[tech-debt]]
- [x] **Ore oltre le 8h (v1.4.0, 2026-09-25)** — al salvataggio di una voce di lavoro che supera
      le 8h ordinarie si sceglie tra straordinario (voce divisa) e spostamento sui giorni
      lavorativi successivi, a cascata. Form manuale, "Compila e salva", post-it e modifica.
      Verificato su una copia del DB con tutti e quattro i percorsi; regole in [[decisions]].
      Non provato dal vivo il percorso "Compila e salva": richiede iAPi raggiungibile
- [x] **HTTPS con Caddy sul Pi (2026-09-24)** — `https://myservergio.duckdns.org:3000`, certificato
      Let's Encrypt via DNS-01 DuckDNS, cookie di sessione di nuovo `Secure`; vedi [[decisions]]
- [x] **Rilascio v1.3.1 (2026-09-24)** — export Excel a doppia entrata con assenze separate,
      ricerca che apre il giorno della voce, ferie scalate dalle ore attese del calendario
- [x] **Rilascio v1.3.0 sul Pi (2026-09-15)** — merge del branch `claude/project-analysis-bug-check-br8h08`
      su `main`, tag `v1.3.0`, build ARM64 verde, `force_update`. Verificato: container ricreato
      (nuovo `ENTRYPOINT`), `No pending migrations to apply`, healthcheck `healthy`, processo non
      più root (uid 1000), `/data` passato a `node:node`, `TZ` = CEST, `/` → 307 → `/login`
- [x] Migliorato l'export: aggiunto formato Excel (.xlsx) formattato accanto al CSV, filtri UI rispettati, riga totale generale (v1.2.0)
- [x] Login per l'istanza web esposta su CasaOS (v1.1.0) — vedi [[decisions]]
- [x] Verificato in produzione: setup account, login, redirect corretti
- [x] Diagnosticato e risolto: email mai recuperata su Docker/CasaOS (nessun trigger per `/api/email-poll` nel container) — aggiunto `src/instrumentation.ts`, deployato, verificato funzionante
- [x] Sostituito Gemini con iAPi e arricchiti i task da email
- [x] Schedulato il polling IMAP in-process nel server standalone
- [x] Aggiornata la memoria del progetto (fix polling email Docker)
- [x] Implementata la funzionalità di reminder con notifiche e miglioramenti UI
- [x] Aggiunta la funzionalità di export CSV con ordinamento e calcoli riassuntivi
- [x] Aggiunte icone e label per il tipo di attività STRAORDINARIO nei componenti SearchBar e TimeEntryList
- [x] Aggiunta la funzionalità di notifica audio alle alert Reminder
- [x] Aggiunto il tipo di attività STRAORDINARIO e relative calcolazioni
- [x] Aggiornata la schema Prisma e aggiunta migration Reminder
- [x] Aggiornata la schema Prisma con binary targets per la generazione del client
- [x] Rende configurabile il flag Secure del cookie di sessione
- [x] Impedisce al service worker di cachare pagine di login
- [x] Aggiornata la memoria del progetto (fix login Calendario/Oggi)
- [x] Aggiunta la funzionalità di login per l'istanza esposta su internet
- [x] Risolti i 20 bug dell'audit statico
- [x] Spostati gli hook claude-libs fuori da settings.json versionato
- [x] Non versionato .claude/settings.local.json
- [x] Audit statico dei bug del progetto
- [x] Riepilogo export diviso anche per tipo attività (#3)
- [x] Aggiunto export Excel (.xlsx) con filtri UI e totale generale
- [x] Debrief sessione — backlog TLS e aggiornamento data memoria
- [x] Aggiornata memoria progetto (fix login Calendario/Oggi)
- [x] Aggiornata memoria progetto (fix polling email Docker)
- [x] Schedulato il polling IMAP in-process nel server standalone
- [x] Aggiornata sprint e ignorati i backup automatici (*.bak)
- [x] Release 1.1.0
- [x] Aggiunto login per l'istanza esposta su internet
- [x] Aggiornata sprint corrente
- [x] Registrazione progetto e aggiornamento a 1.27.0
- [x] Allineato il pannello attività al form di inserimento manuale

### Bloccati / In attesa

_Nessun blocco al momento._

---

## Storico sprint

### Sprint di Avvio / "Registrazione Tempo Base" (2026-04-19 → 2026-07-16)
- **Obiettivo:** consegnare le funzionalità di base per la registrazione delle schede attività (US-001, US-002)
- **Esito:** completato — applicazione stabile e funzionante

### Stabilizzazione / Migliorie post-avvio (2026-07-16)
- **Obiettivo:** migliorie e verifiche successive alla stabilizzazione iniziale
- **Esito:** completato — ha prodotto la feature di login (v1.1.0) per l'esposizione su internet dell'istanza CasaOS

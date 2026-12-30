# Decisioni Architetturali

Registro delle scelte tecniche rilevanti prese durante lo sviluppo.
Ogni decisione include motivazione e alternative valutate.

---

<!-- TEMPLATE PER NUOVA DECISIONE:

### [Titolo breve]
**Data:** YYYY-MM-DD
**Decisione:** [cosa si è scelto di fare]
**Perché:** [motivazione — vincoli tecnici, requisiti, trade-off]
**Alternative scartate:** [cosa si è valutato e perché no]
**Impatto:** [moduli o aree del codice coinvolti]

-->

### Pubblicazione su `gioix.dev` con Cloudflare Tunnel; demo separata dall'istanza vera

**Data:** 2026-12-30
**Decisione:** Un solo tunnel (`deploy/cloudflared/`) è l'ingresso di tutti i progetti sul Pi, un sottodominio per progetto. `timesheet.gioix.dev` porta all'istanza vera ed è protetto da Cloudflare Access (solo l'utente, codice via email, sessione di un mese); anche `cloudflared` rifiuta le richieste senza autorizzazione di Access. `timesheet-demo.gioix.dev` porta alla demo (`deploy/demo/`): stessa immagine a tag fisso, dati finti, database in RAM, utente già creato prima di aprire la porta, reset ogni notte alle 04:00 con il riavvio del container.
**Perché:** L'utente vuole mostrare i progetti senza aprire una porta del router per ciascuno, e senza rischi per i dati che usa ogni giorno. La demo è separata perché l'istanza vera contiene clienti reali.
**Alternative scartate:** Caddy condiviso con sottodomini DuckDNS (richiede comunque una porta aperta e lascia visibile l'IP di casa); Tailscale per l'istanza vera (va installato su ogni dispositivo); percorsi al posto dei sottodomini (con Next.js servono `basePath` e una build dedicata).
**Impatto:** `deploy/`. Ogni progetto ha una rete Docker propria a cui si collega `cloudflared`: i progetti non si vedono tra loro. La rete della demo è `internal` con `gateway_mode_ipv4: isolated` (Docker 28 o successivo), quindi non raggiunge internet, la LAN né i servizi del Pi. `mem_limit` sul Pi è ignorato: il controller di memoria dei cgroup non è attivo nel kernel. Il traffico è in chiaro per Cloudflare. Manifest e service worker passano da Access: l'installazione come app dal nuovo indirizzo è da provare.

### Autenticazione single-user con sessione stateless (jose) + proxy.ts, solo per il deploy web

**Data:** 2026-07-16
**Decisione:** Aggiunta una maschera di login perché l'istanza Docker su CasaOS è esposta su internet. Approccio: modello `User` in Prisma (username + password hash con `crypto.scrypt`, nessuna nuova dipendenza), sessione stateless firmata con JWT (`jose`, libreria raccomandata dalla guida ufficiale Next.js per questa versione — vedi `node_modules/next/dist/docs/01-app/02-guides/authentication.md`) in un cookie httpOnly, verificata in `src/proxy.ts` (rinominato da `middleware.ts` in Next 16 — vedi `proxy.md`). Al primo avvio, se non esiste ancora nessun `User`, `/setup` permette di creare l'unico account; una volta creato si blocca e redirige a `/login`. Tutto è gated dietro il flag `AUTH_ENABLED` (env var), non da una libreria di auth (next-auth/authjs) per restare aderenti alla filosofia "zero cloud, dipendenze minime" del progetto.
**Perché:** L'app gira sia come eseguibile Electron desktop locale (mai esposto, stesso codice) sia come container Docker sul Pi/CasaOS dell'utente (esposto pubblicamente). Serve login solo nel secondo caso — da qui il flag `AUTH_ENABLED`, non impostato per Electron/dev locale, impostato a `"true"` in `docker-compose.yml` per il deploy web. La sessione dura fino a logout esplicito (richiesta utente): cookie con `maxAge` di 400 giorni, il massimo consentito dai browser (Chrome) per Max-Age/Expires — non esiste un modo per impostare "mai" in modo affidabile lato browser.
**Alternative scartate:** next-auth/Auth.js — scartato per mantenere zero dipendenze pesanti e perché il progetto non ha bisogno di OAuth/provider esterni per un singolo utente. HMAC fatto a mano invece di `jose` — scartato perché la guida ufficiale Next.js raccomanda esplicitamente una libreria matura per la firma delle sessioni (rischio di bug sottili in un'implementazione custom).
**Impatto:** `prisma/schema.prisma` (nuovo model `User`), `src/lib/session.ts`, `src/lib/password.ts`, `src/lib/dal.ts`, `src/lib/auth-actions.ts`, `src/proxy.ts`, `src/app/login/`, `src/app/setup/`, `src/components/Navbar.tsx` (pulsante logout), i 5 Route Handler sotto `src/app/api/*` (guardia `requireApiAuth()` come difesa aggiuntiva, il proxy resta la protezione primaria). Secret di firma (`AUTH_SECRET`) auto-generato e persistito su `/data/.auth-secret` nel volume Docker se non impostato esplicitamente — zero configurazione manuale richiesta. Vedi [[backlog]] per le migliorie rimandate (cambio password, auth check nelle singole Server Action).

### HTTPS con Caddy sulla porta 3000, certificato via DNS-01 DuckDNS

**Data:** 2026-09-24
**Decisione:** Caddy (`deploy/caddy/`, immagine costruita sul Pi con il modulo `caddy-dns/duckdns`) prende la **porta host 3000** con TLS e fa reverse proxy verso `timesheet:3000`, che non è più pubblicato sull'host. URL: `https://myservergio.duckdns.org:3000`. Certificato Let's Encrypt con challenge **DNS-01** (token `DUCKDNS_TOKEN` nel `.env` del Pi, mai nel repo); `http://` sulla stessa porta riceve un 308 verso `https://` (listener wrapper `http_redirect`). `COOKIE_SECURE: "false"` rimosso: in produzione il cookie torna `Secure`.
**Perché:** Il riconoscimento vocale del form (`webkitSpeechRecognition`) richiede un secure context: su HTTP il browser nega il microfono. Chiude anche il debito "login in chiaro su internet". Porta 3000 riusata perché il router la inoltra già al Pi: **nessuna modifica al router**. DNS-01 perché la porta 80 del Pi è di `casaos-gateway` e così il rinnovo non dipende da nessun port-forward. In LAN non serve un record DNS locale: i client usano il router come DNS e l'**hairpin NAT funziona** (verificato).
**Alternative scartate:** challenge TLS-ALPN sulla 443 — richiedeva un nuovo port-forward sul router; immagine Caddy di terzi con il modulo DuckDNS — scartata perché il container tiene il token e termina il TLS; record DNS locale su Pi-hole — inutile, Pi-hole non è il DNS dei client.
**Impatto:** `docker-compose.yml` (servizio `caddy`, volumi `caddy-data`/`caddy-config` per non richiedere il certificato a ogni ricreazione), `deploy/caddy/Dockerfile`, `deploy/caddy/Caddyfile`, `.env.example`. Sul Pi il compose **non** è una copia di quello del repo (ha il default `IAPI_BASE_URL=http://192.168.1.50:8000` che il `.env` del Pi non definisce): va modificato, non sostituito. Supera la decisione sul cookie non-Secure qui sotto.

### Cookie di sessione non-Secure su `myservergio.duckdns.org` (istanza HTTP, senza TLS davanti) — **superata il 2026-09-24**

**Data:** 2026-07-17
**Decisione:** Aggiunto `COOKIE_SECURE` (env var, default = comportamento precedente basato su `NODE_ENV`) in `src/lib/session.ts` per rendere configurabile il flag `Secure` del cookie `ts_session`, e impostato `COOKIE_SECURE: "false"` in `docker-compose.yml` per questa istanza.
**Perché:** Bug riportato dall'utente: click su "Calendario"/"Oggi" reindirizzava sempre al login pur essendo autenticati. Causa: `NODE_ENV=production` (sempre vero nell'immagine Docker) marcava il cookie `Secure`, ma l'istanza è raggiunta su `http://myservergio.duckdns.org:3000` **senza TLS** — il browser scarta silenziosamente un cookie `Secure` ricevuto su HTTP semplice, quindi la sessione non veniva mai persistita. Il sintomo sembrava specifico a Calendario/Oggi solo perché sono i link cliccati più di frequente (ogni click forza una navigazione fresca); in realtà **ogni** route protetta falliva alla prima richiesta di rete non servita dalla cache client-side del router Next.js — verificato con `fetch(url, {credentials:'include', cache:'no-store'})` diretto dalla console del browser, che bypassa sia il router cache sia qualunque prefetch.
**Nota metodologica:** non fidarsi della percezione dell'utente su "quali route sono affette" quando è in gioco la cache del router Next.js — un `<Link>` già visitato/prefetchato può mascherare un fallimento di autenticazione mostrando contenuto stale in memoria. Verificare sempre con una richiesta di rete forzata (`cache:'no-store'`) prima di restringere la diagnosi.
**Alternative scartate:** reverse proxy con TLS (Caddy + Let's Encrypt via DuckDNS) — è il fix corretto dal punto di vista della sicurezza (oggi login e sessione viaggiano in chiaro su internet), ma rimandato su richiesta esplicita dell'utente per sbloccare subito la funzionalità; da rivalutare, vedi [[backlog]].
**Impatto:** `src/lib/session.ts` (funzione `isCookieSecure()`), `docker-compose.yml`. Correzione difensiva collaterale nello stesso giro di debug: `public/sw.js` non mette più in cache risposte redirected/non-ok e non precarica più `/calendario` all'install (evita di "avvelenare" la cache PWA con la pagina di login se il service worker si installa da non autenticato) — non era la causa di questo bug ma un rischio reale comunque presente.

### Polling email in-process via `instrumentation.ts` per il deploy Docker

**Data:** 2026-07-16
**Decisione:** `src/instrumentation.ts` avvia un `setInterval` in-process (5 min, stesso ritmo di `electron/main.cjs`) che chiama `pollEmails()`, disattivo se `ELECTRON_RUN_AS_NODE` è settato.
**Perché:** Il container Docker non aveva mai avuto un trigger per `/api/email-poll` — il polling esisteva solo come side-effect del processo Electron. Sull'istanza esposta su internet nessuna email veniva mai recuperata da quando la feature email-to-task è stata introdotta (bug preesistente, scoperto solo testando il flusso end-to-end).
**Alternative scartate:** sidecar/cron in `docker-compose.yml` — scartato per restare aderenti alla filosofia "zero dipendenze aggiuntive"; l'hook `instrumentation.ts` (stabile da Next.js v15) copre il caso senza servizi in più.
**Impatto:** `src/instrumentation.ts` (nuovo). Nessuna modifica a `docker-compose.yml`/`.env`, quindi deploy fatto con `force_update` invece di `deploy_app` — vedi [[tech-debt]].

### Secondo server MCP `pi-deploy-remote` per deploy fuori dalla LAN del Pi

**Data:** 2026-07-30
**Decisione:** Aggiunto in `~/.claude.json` (config MCP globale, non nel repo) un secondo server `pi-deploy-remote` — stesso script (`C:/Dev/claude-libs/mcp/pi-deploy/server.py`), stesso user e stessa chiave SSH di `pi-deploy` — ma con `PI_DEPLOY_HOST=93.67.78.223` e `PI_DEPLOY_PORT=8888` invece di `192.168.1.50:22`. Il server `pi-deploy` di default resta invariato sull'IP LAN.
**Perché:** Serve poter fare deploy/restart sul Pi anche quando non si è sulla stessa rete wifi (es. fuori casa) — l'host raggiunge il Pi solo tramite IP pubblico + port-forward del router (esterno `8888` → SSH `22` interno). Tenere due server MCP separati invece di riscrivere l'host in `pi-deploy` evita di dover ricordare di "rimettere a posto" l'IP LAN al rientro in rete — che sarebbe uno scenario a rischio di deploy falliti per host irraggiungibile.
**Alternative scartate:** sovrascrivere `PI_DEPLOY_HOST`/`PI_DEPLOY_PORT` in `pi-deploy` volta per volta — scartato su richiesta esplicita dell'utente: il default deve restare sempre l'IP LAN, l'IP esterno è solo per casi eccezionali come questo.
**Impatto:** solo config MCP globale (`~/.claude.json`, fuori dal repo). Richiede riavvio della sessione Claude Code dopo la modifica perché il nuovo server venga spawnato (le env var si leggono solo all'avvio del processo stdio). `server.py` non modificato — legge già `PI_DEPLOY_HOST`/`PORT`/`USER`/`SSH_KEY` da env, nessun cambiamento di codice necessario.
### Ore oltre le 8h: la scelta si chiede al salvataggio, e lo straordinario non conta nelle ordinarie

**Data:** 2026-09-25
**Decisione:** Quando una voce di **lavoro** (SUPPORTO, MANUTENZIONE) porta le ore **ordinarie** del giorno oltre `MINUTES_PER_WORKDAY` (480), il salvataggio si ferma e l'utente sceglie: **straordinario** (la voce si divide: la parte entro le 8h resta del tipo scelto, l'eccedenza diventa una voce `STRAORDINARIO` nello stesso giorno) oppure **spostamento** (l'eccedenza va sui giorni lavorativi successivi, riempiendo ciascuno fino a 8h e proseguendo a cascata se il primo non basta, come richiesto esplicitamente dall'utente; saltati weekend, festivi e giorni pieni). Ore ordinarie = tutte le voci **tranne `STRAORDINARIO`**: ferie e permessi coprono la giornata, lo straordinario per definizione ne sta fuori. In **modifica** si chiede solo se la modifica **aumenta** l'eccedenza del giorno.
**Perché:** Contare lo straordinario tra le ordinarie farebbe scattare la domanda su ogni voce successiva dello stesso giorno, anche dopo che l'utente ha già scelto. La regola "solo se aumenta" evita che correggere il titolo di una voce in un giorno già oltre le 8h (es. per ferie inserite dopo) riapra la domanda. La decisione è **del server**: `createTimeEntry`/`updateTimeEntry`/`logTaskAsEntry` restituiscono `{ ok: false, overflow }` senza scrivere nulla (nemmeno cliente/progetto/tag), il client mostra `OverflowPrompt` e richiama la stessa action con la scelta. Il pannello è visibile solo finché data/durata/tipo del form coincidono con quelli per cui è stato calcolato, e la scelta risottomette i valori correnti: il server ricalcola sempre, quindi niente dati stantii.
**Alternative scartate:** calcolare l'eccedenza nel client — richiederebbe di caricare le ore dei giorni successivi nella pagina e lascerebbe la regola aggirabile; dialog modale — i punti di inserimento sono già dentro `<dialog>` (modifica, post-it), da qui il pannello in linea; "registra comunque" come terza opzione — non richiesto, e l'app calcolava già l'eccedenza come straordinario a posteriori.
**Nota:** i totali di straordinari di calendario, pagina Oggi ed export restano `totale giorno − 480` su **tutte** le voci. Con la divisione "straordinario" il totale del giorno non cambia, quindi i numeri coincidono; ma una voce `STRAORDINARIO` inserita a mano in un giorno sotto le 8h viene ancora sommata alle ore del giorno lì — incoerenza preesistente, non toccata.
**Impatto:** `src/lib/day-overflow.ts` e `src/lib/holidays.ts` (puri; i festivi erano in `calendario/page.tsx`), `src/app/actions.ts`, `src/components/OverflowPrompt.tsx`, `TimeEntryForm.tsx`, `EditButton.tsx` (ora riparte dalla voce salvata a ogni apertura: dopo una divisione riproponeva la durata digitata), `TaskCard.tsx` (data resa controllata). Il polling email crea `Task`, non voci: escluso.

### Istruzioni di progetto solo dalla regione consoleclaude; modules di claude-libs rimossi

**Data:** 2026-11-11
**Decisione:** Le istruzioni del progetto arrivano solo dalla regione `consoleclaude` di `CLAUDE.md`. La regione `claude-libs:modules` (generata da `reconcile.ps1` di claude-libs da `workspace.json` → `modules`) è stata rimossa e `modules` in `workspace.json` è ora `[]`. Stack e moduli si cambiano dalla console, non da `workspace.json`.
**Perché:** i moduli nextjs, nextjs-patterns, style-system, iterative-dev, testing e `.claude/memory/MEMORY.md` erano importati due volte (costo a ogni turno di ogni Dot). Inoltre `@.claude/libs/CLAUDE.md` portava in contesto la memoria del repo claude-libs, estranea a TimeSheet. La regione consoleclaude non si può ridurre perché la console la sostituisce.
**Alternative scartate:** lasciare entrambe le regioni — doppioni e memoria estranea in ogni turno. Ridurre la regione consoleclaude — non possibile, la console la rigenera.
**Impatto:** `CLAUDE.md` (solo `@AGENTS.md` e la regione consoleclaude), `workspace.json` (`modules: []`). Task T-0001.

### Vista riepilogo mensile come pagina separata, senza tab in Navbar
**Data:** 2026-11-11
**Decisione:** La vista per giorno del mese è la pagina `/calendario/riepilogo?month=YYYY-MM`. Si raggiunge solo dall'interruttore Griglia/Riepilogo dentro `/calendario`; nessuna tab in Navbar (scelta dell'utente). La modifica delle voci resta nel dettaglio giorno (`/calendario/[date]`), con link `?highlight=<id>&from=riepilogo`.
**Perché:** Route dentro `/calendario` così `revalidatePath('/calendario', 'layout')` delle server action copre già la pagina (7 punti in `actions.ts`); server component senza JS client; URL condivisibile. Modifica inline no in v1: evita decine di form idratati e la duplicazione di OverflowPrompt.
**Alternative scartate:** `?view=riepilogo` dentro `calendario/page.tsx` (file già lungo, due layout nello stesso componente); route `/riepilogo` (servirebbe `revalidatePath` in 7 punti); tab in Navbar (scelta utente).
**Impatto:** `src/app/calendario/riepilogo/`, `src/components/CalendarViewSwitch.tsx`, `src/components/MonthNav.tsx`, `src/components/MonthSummaryDay.tsx`, `src/app/calendario/[date]/page.tsx`.

### Regole dei totali mensili replicate in src/lib/month-summary.ts
**Data:** 2026-11-11
**Decisione:** Le regole di `calendario/page.tsx` (righe 125-168) sono replicate in funzioni pure in `src/lib/month-summary.ts`: ore lavorate = tutte le voci tranne FERIE (PERMESSO incluso); ferie solo su giorni lavorativi, max 480 min/giorno, riducono le attese; straordinario = somma di max(0, totale giorno − 480) con le ferie nel totale; giorni lavorativi esclusi sabato, domenica e festivi. Il calendario non è stato migrato.
**Perché:** Funzioni pure testabili con Vitest; la parità dei numeri col calendario è il punto in cui le regole si rompono in silenzio. Migrare il calendario è un task a parte, quando la parità è coperta.
**Alternative scartate:** migrare subito il calendario (cambia una schermata esistente nello stesso task); nessun test automatico (regola delle 8h e ferie troppo delicata).
**Impatto:** Qualunque modifica a una regola va fatta in entrambi i punti finché il calendario non migra.

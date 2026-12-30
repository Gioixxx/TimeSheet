// Riempie il database della demo con clienti e attività inventati.
// Le date sono relative a oggi, così calendario e riepilogo mensile non invecchiano.
const { randomBytes, scryptSync } = require('crypto')
const { PrismaClient } = require('@prisma/client')

const MONTHS_BACK = 2

const PROJECTS = [
  { client: 'Officine Aurora', project: 'Gestionale magazzino' },
  { client: 'Studio Belvedere', project: 'Sito vetrina' },
  { client: 'Panificio Tre Spighe', project: 'Ordini online' },
  { client: 'Libreria Controvento', project: 'Catalogo digitale' },
]

const ACTIVITIES = [
  { title: 'Correzione filtri di ricerca', type: 'MANUTENZIONE', tags: ['bugfix'] },
  { title: 'Assistenza agli utenti', type: 'SUPPORTO', tags: ['telefono'] },
  { title: 'Aggiornamento dipendenze', type: 'MANUTENZIONE', tags: ['sicurezza'] },
  { title: 'Riunione di avanzamento', type: 'SUPPORTO', tags: ['riunione'] },
  { title: 'Nuova esportazione in Excel', type: 'MANUTENZIONE', tags: ['sviluppo'] },
  { title: 'Formazione sul nuovo modulo', type: 'SUPPORTO', tags: ['formazione'] },
  { title: 'Verifica dei backup', type: 'MANUTENZIONE', tags: ['sicurezza'] },
]

// Ogni giornata somma a 480 minuti.
const DAY_SPLITS = [
  [240, 240],
  [120, 180, 180],
  [300, 180],
  [90, 150, 240],
]

// Festività a data fissa: il lunedì dell'Angelo è ignorato, per dati finti non conta.
const FIXED_HOLIDAYS = new Set([
  '01-01', '01-06', '04-25', '05-01', '06-02', '08-15', '11-01', '12-08', '12-25', '12-26',
])

function isWorkingDay(date) {
  const dow = date.getUTCDay()
  return dow !== 0 && dow !== 6 && !FIXED_HOLIDAYS.has(date.toISOString().slice(5, 10))
}

/** Giorni lavorativi da inizio periodo a oggi, a mezzanotte UTC come li salva l'app. */
function workingDays(now) {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const days = []
  for (
    let d = new Date(Date.UTC(now.getFullYear(), now.getMonth() - MONTHS_BACK, 1));
    d.getTime() <= today;
    d = new Date(d.getTime() + 86_400_000)
  ) {
    if (isWorkingDay(d)) days.push(d)
  }
  return { days, today }
}

// Stesso formato di src/lib/password.ts
function hashPassword(password) {
  const salt = randomBytes(16).toString('hex')
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`
}

function buildEntries(now, projects) {
  const { days, today } = workingDays(now)
  const entries = []
  let n = 0

  const addWork = (date, duration, overrides = {}) => {
    const activity = ACTIVITIES[n % ACTIVITIES.length]
    const project = projects[(n * 3 + Math.floor(n / 5)) % projects.length]
    n += 1
    entries.push({
      title: activity.title,
      activityType: activity.type,
      duration,
      date,
      clientId: project.clientId,
      projectId: project.id,
      tags: {
        connectOrCreate: activity.tags.map((name) => ({ where: { name }, create: { name } })),
      },
      ...overrides,
    })
  }

  days.forEach((date, i) => {
    if (date.getTime() === today) {
      // Giornata in corso: a metà, così resta qualcosa da registrare.
      addWork(date, 120)
      addWork(date, 90)
      return
    }
    if (i % 17 === 8) {
      entries.push({ title: 'Ferie', activityType: 'FERIE', duration: 480, date })
      return
    }
    if (i % 13 === 5) {
      addWork(date, 360)
      entries.push({ title: 'Visita medica', activityType: 'PERMESSO', duration: 120, date })
      return
    }
    DAY_SPLITS[i % DAY_SPLITS.length].forEach((minutes) => addWork(date, minutes))
    if (i % 11 === 3) {
      addWork(date, 90, { title: 'Rilascio serale', activityType: 'STRAORDINARIO' })
    }
  })

  return entries
}

/** Data locale fra `days` giorni alle `hour`:00. */
function at(now, days, hour) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, hour)
}

async function main() {
  const username = (process.env.DEMO_USERNAME || 'demo').trim()
  const password = process.env.DEMO_PASSWORD || ''

  if (process.env.TIMESHEET_DEMO !== 'true') {
    throw new Error('TIMESHEET_DEMO non è "true": questo script va usato solo sulla demo')
  }
  if (password.length < 8) throw new Error('DEMO_PASSWORD deve avere almeno 8 caratteri')

  const prisma = new PrismaClient()
  try {
    const existing =
      (await prisma.user.count()) + (await prisma.client.count()) + (await prisma.timeEntry.count())
    if (existing > 0) throw new Error('Il database non è vuoto: non scrivo dati finti sopra altri dati')

    const now = new Date()

    await prisma.$transaction(
      async (tx) => {
        const projects = []
        for (const { client, project } of PROJECTS) {
          projects.push(
            await tx.project.create({
              data: { name: project, client: { create: { name: client } } },
            })
          )
        }

        for (const { clientId, projectId, ...data } of buildEntries(now, projects)) {
          await tx.timeEntry.create({
            data: {
              ...data,
              ...(clientId && { client: { connect: { id: clientId } } }),
              ...(projectId && { project: { connect: { id: projectId } } }),
            },
          })
        }

        await tx.task.createMany({
          data: [
            {
              title: 'Preparare il preventivo per la fase 2',
              clientName: 'Officine Aurora',
              projectName: 'Gestionale magazzino',
              estimatedMinutes: 90,
            },
            {
              title: 'Rivedere i testi della pagina contatti',
              notes: 'Attendere le foto dal cliente',
              clientName: 'Studio Belvedere',
              projectName: 'Sito vetrina',
              estimatedMinutes: 45,
            },
            { title: 'Riordinare la documentazione interna' },
          ],
        })

        await tx.reminder.createMany({
          data: [
            { title: 'Compilare il timesheet', scheduledAt: at(now, 1, 17), recurrence: 'DAILY' },
            { title: 'Chiamata con Studio Belvedere', scheduledAt: at(now, 2, 10) },
            { title: 'Inviare il riepilogo ore', scheduledAt: at(now, 7, 9), recurrence: 'MONTHLY' },
          ],
        })

        await tx.user.create({ data: { username, passwordHash: hashPassword(password) } })
      },
      { timeout: 60_000 }
    )

    console.log(`Demo pronta: ${await prisma.timeEntry.count()} voci, utente "${username}"`)
  } finally {
    await prisma.$disconnect()
  }
}

main().catch((error) => {
  console.error(`Seed della demo fallito: ${error.message}`)
  process.exit(1)
})

import { describe, expect, it } from 'vitest'
import {
  completeOccurrence,
  currentOccurrence,
  nextOccurrence,
  type ReminderRecurrenceData,
} from './reminder-recurrence'

const at = (day: number, hour = 9, minute = 0) => new Date(2026, 11, day, hour, minute)

const NOW = at(30, 9, 1)
const DAILY: ReminderRecurrenceData = {
  scheduledAt: at(28),
  recurrence: 'DAILY',
  recurrenceEnd: null,
  notifiedAt: at(29),
}

describe('completeOccurrence', () => {
  it('dovrebbe lasciare l’avviso di domani se oggi è già stato notificato', () => {
    const notified = { ...DAILY, notifiedAt: at(30) }
    const done = { ...notified, ...completeOccurrence(notified, NOW) }
    expect(nextOccurrence(done)).toEqual(at(31))
  })

  it('dovrebbe lasciare l’avviso di domani se oggi non è stato ancora notificato', () => {
    const done = { ...DAILY, ...completeOccurrence(DAILY, NOW) }
    expect(nextOccurrence(done)).toEqual(at(31))
  })

  it('dovrebbe completare in anticipo solo l’occorrenza futura mostrata', () => {
    const future = { ...DAILY, scheduledAt: at(31), notifiedAt: null }
    const done = { ...future, ...completeOccurrence(future, NOW) }
    expect(nextOccurrence(done)).toEqual(new Date(2027, 0, 1, 9))
  })

  it('dovrebbe chiudere la serie se era l’ultima occorrenza', () => {
    const last = { ...DAILY, recurrenceEnd: at(30, 12) }
    expect(completeOccurrence(last, NOW).isCompleted).toBe(true)
  })

  it('dovrebbe tenere aperta la serie se restano occorrenze', () => {
    expect(completeOccurrence(DAILY, NOW).isCompleted).toBe(false)
  })

  it('dovrebbe chiudere un reminder non ricorrente', () => {
    const single = { ...DAILY, recurrence: null, notifiedAt: null }
    expect(completeOccurrence(single, NOW).isCompleted).toBe(true)
  })
})

describe('currentOccurrence', () => {
  it('dovrebbe mostrare ancora oggi se è solo notificato', () => {
    expect(currentOccurrence({ ...DAILY, notifiedAt: at(30) }, NOW)).toEqual(at(30))
  })

  it('dovrebbe passare a domani se oggi è fatto', () => {
    const done = { ...DAILY, ...completeOccurrence(DAILY, NOW) }
    expect(currentOccurrence(done, NOW)).toEqual(at(31))
  })

  it('dovrebbe mostrare la prima futura se la serie non è iniziata', () => {
    const future = { ...DAILY, scheduledAt: at(31), notifiedAt: null }
    expect(currentOccurrence(future, NOW)).toEqual(at(31))
  })

  it('dovrebbe restare sull’ultima dovuta se la serie è scaduta senza essere fatta', () => {
    const ended = { ...DAILY, notifiedAt: at(28), recurrenceEnd: at(29, 12) }
    expect(currentOccurrence(ended, NOW)).toEqual(at(29))
  })
})

'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

const POLL_INTERVAL = 60_000 // 1 minuto

/** Pagine senza sessione: niente richiesta di permesso né controllo dei reminder. */
const AUTH_PATHS = ['/login', '/setup']

type ReminderPayload = {
  id: string
  title: string
  notes: string | null
}

function playNotificationSound() {
  try {
    const ctx = new AudioContext()

    function tone(freq: number, start: number, duration: number) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, start)
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(0.25, start + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration)
      osc.start(start)
      osc.stop(start + duration)
    }

    const t = ctx.currentTime
    tone(880, t, 0.35)        // La5 — primo ding
    tone(660, t + 0.18, 0.45) // Mi5 — secondo ding

    setTimeout(() => ctx.close(), 1200)
  } catch {
    // Web Audio API non disponibile
  }
}

/**
 * Mostra la notifica dal service worker, se è attivo: Chrome su Android vieta `new Notification()`
 * (lancia TypeError). Il costruttore resta per i browser senza service worker.
 */
async function showNotification(reminder: ReminderPayload) {
  const options: NotificationOptions = {
    body: reminder.notes ?? undefined,
    icon: '/icon.svg',
    tag: `reminder-${reminder.id}`,
  }
  const registration = await navigator.serviceWorker?.getRegistration()
  if (registration?.active) {
    await registration.showNotification(reminder.title, options)
  } else {
    new Notification(reminder.title, options)
  }
}

export default function NotificationManager() {
  const isAuthPage = AUTH_PATHS.includes(usePathname())

  useEffect(() => {
    if (isAuthPage) return

    // In Electron le notifiche OS sono gestite dal main process — evito duplicati
    if (typeof navigator !== 'undefined' && navigator.userAgent.includes('Electron')) return

    if (!('Notification' in window)) return

    // `requestPermission()` resta in sospeso finché l'utente non risponde al prompt: se il
    // componente si smonta prima (navigazione, doppio mount di StrictMode), senza questo flag
    // la cleanup girerebbe a vuoto e l'interval creato dopo non verrebbe mai fermato.
    let cancelled = false
    let intervalId: ReturnType<typeof setInterval> | undefined

    const requestAndPoll = async () => {
      if (Notification.permission === 'default') {
        await Notification.requestPermission()
      }

      if (cancelled) return
      if (Notification.permission !== 'granted') return

      const poll = async () => {
        try {
          const res = await fetch('/api/reminders/upcoming')
          if (!res.ok) return
          const reminders: ReminderPayload[] = await res.json()

          for (const [index, reminder] of reminders.entries()) {
            await showNotification(reminder)
            // Il suono segue la prima notifica riuscita: da solo non dice nulla all'utente
            if (index === 0) playNotificationSound()
            // Marca come notificato (fire-and-forget)
            fetch(`/api/reminders/${reminder.id}/notified`, { method: 'POST' }).catch(() => {})
          }
        } catch {
          // Rete assente o notifica rifiutata: si riprova al prossimo giro
        }
      }

      poll()
      intervalId = setInterval(poll, POLL_INTERVAL)
    }

    requestAndPoll()

    return () => {
      cancelled = true
      if (intervalId !== undefined) clearInterval(intervalId)
    }
  }, [isAuthPage])

  return null
}

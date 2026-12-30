'use client'

import { useEffect } from 'react'
import AuthCard from '@/components/AuthCard'
import styles from '@/components/AuthCard.module.css'
import './globals.css'

/** Copre gli errori del layout radice, che `error.tsx` non intercetta: sostituisce tutto il documento. */
export default function GlobalError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string }
  unstable_retry: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <html lang="it">
      <body>
        <title>Errore · Timesheet</title>
        <AuthCard title="Qualcosa è andato storto" subtitle="L’app non si è caricata. I dati salvati sono al sicuro.">
          <div className={styles.form}>
            <button type="button" className={styles.submit} onClick={() => unstable_retry()}>
              Riprova
            </button>
          </div>
        </AuthCard>
      </body>
    </html>
  )
}

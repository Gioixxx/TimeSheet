'use client'

import { useEffect } from 'react'
import AuthCard from '@/components/AuthCard'
import styles from '@/components/AuthCard.module.css'

export default function ErrorPage({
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
    <AuthCard title="Qualcosa è andato storto" subtitle="La pagina non si è caricata. I dati salvati sono al sicuro.">
      <div className={styles.form}>
        <button type="button" className={styles.submit} onClick={() => unstable_retry()}>
          Riprova
        </button>
      </div>
    </AuthCard>
  )
}

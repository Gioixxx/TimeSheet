import type { Metadata } from 'next'
import Link from 'next/link'
import AuthCard from '@/components/AuthCard'
import styles from '@/components/AuthCard.module.css'

export const metadata: Metadata = { title: 'Pagina non trovata · Timesheet' }

export default function NotFound() {
  return (
    <AuthCard title="Pagina non trovata" subtitle="L’indirizzo non esiste o la data non è valida.">
      <div className={styles.form}>
        <Link href="/" className={styles.submit}>
          Torna alla lista
        </Link>
      </div>
    </AuthCard>
  )
}

'use client'
import React from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { List, CalendarDays, Sun } from 'lucide-react'
import SearchBar from './SearchBar'
import { ThemeSelector } from './ThemeSelector'
import LogoutButton from './LogoutButton'
import styles from './Navbar.module.css'

const MONTH_NAMES = [
  'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
  'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre',
]
const DAY_NAMES = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato']

export default function Navbar({
  centerSlot,
  showLogout = false,
}: {
  centerSlot?: React.ReactNode
  showLogout?: boolean
}) {
  const pathname = usePathname()
  // Riepilogo e giorno stanno sotto il calendario: la voce è evidenziata ma resta un link
  const isInCalendar = pathname.startsWith('/calendario/')
  const now = new Date()
  const dateLabel = `${DAY_NAMES[now.getDay()]} ${now.getDate()} ${MONTH_NAMES[now.getMonth()]} ${now.getFullYear()}`

  return (
    <header className={styles.header}>
      <div className={styles.brand}>
        <h1 className={styles.title}>
          Time<span className={styles.titleAccent}>sheet</span>
        </h1>
        <p className={styles.subtitle}>{dateLabel}</p>
      </div>
      <div className={styles.center}>{centerSlot ?? <SearchBar />}</div>
      <nav className={styles.nav}>
        {pathname === '/' ? (
          <span className={styles.navLinkActive} aria-current="page"><List size={14} aria-hidden /><span className={styles.navLabel}>Lista</span></span>
        ) : (
          <Link href="/" className={styles.navLink}><List size={14} aria-hidden /><span className={styles.navLabel}>Lista</span></Link>
        )}
        {pathname === '/calendario' ? (
          <span className={styles.navLinkActive} aria-current="page"><CalendarDays size={14} aria-hidden /><span className={styles.navLabel}>Calendario</span></span>
        ) : (
          <Link href="/calendario" className={isInCalendar ? styles.navLinkActive : styles.navLink} aria-current={isInCalendar ? 'true' : undefined}><CalendarDays size={14} aria-hidden /><span className={styles.navLabel}>Calendario</span></Link>
        )}
        {pathname === '/oggi' ? (
          <span className={styles.navLinkActive} aria-current="page"><Sun size={14} aria-hidden /><span className={styles.navLabel}>Oggi</span></span>
        ) : (
          <Link href="/oggi" className={styles.navLink}><Sun size={14} aria-hidden /><span className={styles.navLabel}>Oggi</span></Link>
        )}
        <ThemeSelector />
        {showLogout && <LogoutButton />}
      </nav>
    </header>
  )
}

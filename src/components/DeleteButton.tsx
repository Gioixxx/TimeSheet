'use client'

import { useTransition } from 'react'
import { Trash2 } from 'lucide-react'
import { deleteTimeEntry } from '@/app/actions'
import { actionErrorMessage } from '@/lib/action-error'
import styles from './TimeEntryList.module.css'

export default function DeleteButton({ id }: { id: string }) {
  const [isPending, startTransition] = useTransition()

  const handleDelete = () => {
    if (!confirm('Eliminare questa voce?')) return
    startTransition(async () => {
      try {
        await deleteTimeEntry(id)
      } catch (error) {
        alert(actionErrorMessage(error))
      }
    })
  }

  return (
    <button
      className={styles.deleteButton}
      disabled={isPending}
      title="Elimina"
      aria-label="Elimina voce"
      onClick={handleDelete}
    >
      <Trash2 size={15} />
    </button>
  )
}

'use client'

import { useId, useRef, useState, useTransition, type TransitionStartFunction } from 'react'
import { Check, CheckCheck, Trash2, Pencil, X, Save } from 'lucide-react'
import {
  completeReminder,
  completeReminderSeries,
  deleteReminder,
  updateReminder,
} from '@/app/actions'
import { actionErrorMessage } from '@/lib/action-error'
import { useBackdropClose } from '@/hooks/useBackdropClose'
import { toDatetimeLocal } from './ReminderForm'
import styles from './ReminderBoard.module.css'

type ReminderData = {
  id: string
  title: string
  notes: string | null
  scheduledAt: Date
  recurrence: string | null
  recurrenceEnd: Date | null
}

type RecurrenceValue = '' | 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'

export default function ReminderActions({ reminder }: { reminder: ReminderData }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const backdropClose = useBackdropClose()
  const fieldId = useId()
  const [isCompleting, startComplete] = useTransition()
  const [isClosingSeries, startCloseSeries] = useTransition()
  const [isDeleting, startDelete] = useTransition()
  const [isSaving, startSave] = useTransition()

  const isRecurring = reminder.recurrence !== null && reminder.recurrence !== ''

  // Stato form di modifica
  const [title, setTitle] = useState(reminder.title)
  const [notes, setNotes] = useState(reminder.notes ?? '')
  const [scheduledAt, setScheduledAt] = useState(toDatetimeLocal(reminder.scheduledAt))
  const [recurrence, setRecurrence] = useState<RecurrenceValue>(
    (reminder.recurrence as RecurrenceValue) ?? ''
  )
  const [recurrenceEnd, setRecurrenceEnd] = useState(
    reminder.recurrenceEnd ? toDatetimeLocal(reminder.recurrenceEnd) : ''
  )

  const [saveError, setSaveError] = useState<string | null>(null)

  const openDialog = () => {
    // Risincronizza i campi con i dati attuali
    setTitle(reminder.title)
    setNotes(reminder.notes ?? '')
    setScheduledAt(toDatetimeLocal(reminder.scheduledAt))
    setRecurrence((reminder.recurrence as RecurrenceValue) ?? '')
    setRecurrenceEnd(reminder.recurrenceEnd ? toDatetimeLocal(reminder.recurrenceEnd) : '')
    setSaveError(null)
    dialogRef.current?.showModal()
  }

  const handleSave = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSaveError(null)
    startSave(async () => {
      try {
        await updateReminder(reminder.id, {
          title: title.trim(),
          notes: notes.trim() || undefined,
          scheduledAt: new Date(scheduledAt).toISOString(),
          recurrence: recurrence || null,
          recurrenceEnd: recurrenceEnd ? new Date(recurrenceEnd).toISOString() : null,
        })
        dialogRef.current?.close()
      } catch (error) {
        setSaveError(actionErrorMessage(error))
      }
    })
  }

  /** Azioni dei pulsanti in lista: senza un form dove scrivere l'errore, si avvisa con `alert`. */
  const run = (start: TransitionStartFunction, action: (id: string) => Promise<void>) => {
    start(async () => {
      try {
        await action(reminder.id)
      } catch (error) {
        alert(actionErrorMessage(error))
      }
    })
  }

  const handleDelete = () => {
    if (!confirm('Eliminare questo reminder?')) return
    run(startDelete, deleteReminder)
  }

  const busy = isCompleting || isClosingSeries || isDeleting || isSaving

  return (
    <>
      <div className={styles.reminderActions}>
        <button
          className={styles.reminderCompleteBtn}
          onClick={() => run(startComplete, completeReminder)}
          disabled={busy}
          title={isRecurring ? 'Segna come fatta questa occorrenza' : 'Segna come completato'}
        >
          <Check size={11} />
          Fatto
        </button>
        {isRecurring && (
          <button
            className={styles.reminderCompleteBtn}
            onClick={() => run(startCloseSeries, completeReminderSeries)}
            disabled={busy}
            title="Termina l'intera serie ricorrente"
            aria-label="Termina serie"
          >
            <CheckCheck size={11} />
            Serie
          </button>
        )}
        <button
          className={styles.reminderEditBtn}
          onClick={openDialog}
          disabled={busy}
          title="Modifica reminder"
          aria-label="Modifica"
        >
          <Pencil size={12} />
        </button>
        <button
          className={styles.reminderDeleteBtn}
          onClick={handleDelete}
          disabled={busy}
          title="Elimina reminder"
          aria-label="Elimina"
        >
          <Trash2 size={12} />
        </button>
      </div>

      <dialog
        ref={dialogRef}
        className={styles.editDialog}
        {...backdropClose}
      >
        <div className={styles.editHeader}>
          <h3 className={styles.editTitle}>Modifica reminder</h3>
          <button
            type="button"
            className={styles.editCloseBtn}
            onClick={() => dialogRef.current?.close()}
            aria-label="Chiudi"
          >
            <X size={15} />
          </button>
        </div>

        <form onSubmit={handleSave} className={styles.editForm}>
          <div className={styles.editField}>
            <label className={styles.editLabel} htmlFor={`${fieldId}-title`}>Titolo *</label>
            <input
              id={`${fieldId}-title`}
              className={styles.editInput}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={200}
              autoFocus
            />
          </div>

          <div className={styles.editField}>
            <label className={styles.editLabel} htmlFor={`${fieldId}-notes`}>Note</label>
            <input
              id={`${fieldId}-notes`}
              className={styles.editInput}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={500}
              placeholder="Note aggiuntive (opzionale)"
            />
          </div>

          <div className={styles.editField}>
            <label className={styles.editLabel} htmlFor={`${fieldId}-when`}>Data e ora *</label>
            <input
              id={`${fieldId}-when`}
              type="datetime-local"
              className={styles.editInput}
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              required
            />
          </div>

          <div className={styles.editField}>
            <label className={styles.editLabel} htmlFor={`${fieldId}-recurrence`}>Ripetizione</label>
            <select
              id={`${fieldId}-recurrence`}
              className={styles.editSelect}
              value={recurrence}
              onChange={(e) => {
                setRecurrence(e.target.value as RecurrenceValue)
                if (!e.target.value) setRecurrenceEnd('')
              }}
            >
              <option value="">Non ripetere</option>
              <option value="DAILY">Ogni giorno</option>
              <option value="WEEKLY">Ogni settimana</option>
              <option value="MONTHLY">Ogni mese</option>
              <option value="YEARLY">Ogni anno</option>
            </select>
          </div>

          {recurrence && (
            <div className={styles.editField}>
              <label className={styles.editLabel} htmlFor={`${fieldId}-end`}>Fine ripetizione (opzionale)</label>
              <input
                id={`${fieldId}-end`}
                type="datetime-local"
                className={styles.editInput}
                value={recurrenceEnd}
                onChange={(e) => setRecurrenceEnd(e.target.value)}
              />
            </div>
          )}

          {saveError && <p className={styles.formError} role="alert">{saveError}</p>}

          <div className={styles.editActions}>
            <button
              type="button"
              className={styles.editCancelBtn}
              onClick={() => dialogRef.current?.close()}
              disabled={isSaving}
            >
              Annulla
            </button>
            <button type="submit" className={styles.editSaveBtn} disabled={isSaving}>
              <Save size={13} />
              {isSaving ? 'Salvataggio…' : 'Salva'}
            </button>
          </div>
        </form>
      </dialog>
    </>
  )
}

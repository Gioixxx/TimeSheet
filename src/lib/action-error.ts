import { unstable_rethrow } from 'next/navigation'

const ACTION_ERROR_MESSAGE =
  'Operazione non riuscita: controlla la connessione e riprova. Se succede ancora, la sessione potrebbe essere scaduta: ricarica la pagina.'

/**
 * Messaggio per una server action fallita (rete assente, server irraggiungibile). Senza un
 * `catch` l'errore arriva all'error boundary, che sostituisce la pagina e fa perdere ciò che
 * l'utente ha scritto. I redirect di Next passano dallo stesso canale e vengono rilanciati:
 * con la sessione scaduta si deve comunque arrivare al login.
 */
export function actionErrorMessage(error: unknown): string {
  unstable_rethrow(error)
  console.error(error)
  return ACTION_ERROR_MESSAGE
}

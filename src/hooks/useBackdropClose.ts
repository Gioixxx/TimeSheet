import { useRef, type MouseEvent } from 'react'

/**
 * Chiude un `<dialog>` modale al clic sullo sfondo. Da applicare al dialog: `{...useBackdropClose()}`.
 *
 * Il solo `click` non basta: se si seleziona il testo di un campo e si rilascia il mouse fuori dal
 * riquadro, il browser lo assegna all'antenato comune, cioè al dialog, e la finestra si chiudeva
 * perdendo le modifiche. Conta quindi anche dove il mouse è stato premuto.
 */
export function useBackdropClose() {
  const pressedOnBackdrop = useRef(false)

  return {
    onMouseDown: (e: MouseEvent<HTMLDialogElement>) => {
      pressedOnBackdrop.current = e.target === e.currentTarget
    },
    onClick: (e: MouseEvent<HTMLDialogElement>) => {
      if (pressedOnBackdrop.current && e.target === e.currentTarget) e.currentTarget.close()
    },
  }
}

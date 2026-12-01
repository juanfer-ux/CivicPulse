import { useSyncExternalStore } from 'react'

const query = () => window.matchMedia?.('(min-width: 90rem)') // the `desk:` breakpoint (index.css)

/** Whether the window is at the desktop size, for the one thing CSS cannot do: draw a part in one of two places, once. Desktop where it cannot be asked (tests). */
export const useDesk = () =>
  useSyncExternalStore(
    (changed) => {
      const q = query()
      q?.addEventListener?.('change', changed)
      return () => q?.removeEventListener?.('change', changed)
    },
    () => query()?.matches ?? true,
  )

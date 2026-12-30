import { useCallback, useRef, useState } from 'react'
import { fetchUserList } from '../lib/mal'

const EMPTY = { items: null, loading: false, error: '' }

// Estados de MyAnimeList que muestra la vista "Mi lista"
const STATUSES = ['watching', 'completed', 'on_hold', 'dropped', 'plan_to_watch']

// Listas del usuario por estado. Cada una se descarga solo cuando se abre (load)
// y queda en memoria mientras la app siga abierta.
export function useMyList(user) {
  const [store, setStore] = useState({})
  const started = useRef(new Set())

  const load = useCallback(
    async (status) => {
      if (!user) return
      const key = `${user}:${status}`
      if (started.current.has(key)) return
      started.current.add(key)

      setStore((s) => ({
        ...s,
        [key]: { items: s[key]?.items ?? null, loading: true, error: '' },
      }))
      try {
        const items = await fetchUserList(user, status)
        setStore((s) => ({ ...s, [key]: { items, loading: false, error: '' } }))
      } catch (err) {
        started.current.delete(key) // permite reintentar
        setStore((s) => ({
          ...s,
          [key]: {
            items: s[key]?.items ?? null,
            loading: false,
            error: err.message || 'Ocurrió un error inesperado.',
          },
        }))
      }
    },
    [user],
  )

  // Vuelve a descargar una lista (por ejemplo, después de cambiar algo en MAL)
  const reload = useCallback(
    (status) => {
      started.current.delete(`${user}:${status}`)
      return load(status)
    },
    [user, load],
  )

  // { watching, completed, on_hold, dropped, plan_to_watch, load, reload }
  const lists = Object.fromEntries(STATUSES.map((s) => [s, store[`${user}:${s}`] ?? EMPTY]))
  return { ...lists, load, reload }
}

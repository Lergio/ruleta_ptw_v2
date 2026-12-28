import { useCallback, useRef, useState } from 'react'
import { fetchUserList } from '../lib/mal.js'

const EMPTY = { items: null, loading: false, error: '' }

// Listas "watching" y "completed" del usuario. Se descargan solo cuando se abren
// (load) y quedan en memoria mientras la app siga abierta.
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

  // Vuelve a descargar una lista (por ejemplo, después de completar algo en MAL)
  const reload = useCallback(
    (status) => {
      started.current.delete(`${user}:${status}`)
      return load(status)
    },
    [user, load],
  )

  return {
    watching: store[`${user}:watching`] ?? EMPTY,
    completed: store[`${user}:completed`] ?? EMPTY,
    load,
    reload,
  }
}

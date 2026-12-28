import { useEffect, useState } from 'react'
import { getStreamingLinksBatch } from '../lib/anilist'

// Links de streaming de varios animes (los de la página visible) en un solo pedido.
// Devuelve { byId: Map(idMal -> { links, siteUrl }), loading, error }
export function useStreamingBatch(ids) {
  const key = ids.join(',')
  const [state, setState] = useState({ byId: new Map(), loading: false, error: false })

  useEffect(() => {
    if (!key) {
      setState({ byId: new Map(), loading: false, error: false })
      return
    }
    const controller = new AbortController()
    setState((s) => ({ ...s, loading: true, error: false }))

    getStreamingLinksBatch(key.split(',').map(Number), { signal: controller.signal })
      .then((byId) => setState({ byId, loading: false, error: false }))
      .catch((err) => {
        if (err.name === 'AbortError') return
        console.warn('[AniList] no se pudieron traer los links de la página', err)
        setState({ byId: new Map(), loading: false, error: true })
      })

    return () => controller.abort()
  }, [key])

  return state
}

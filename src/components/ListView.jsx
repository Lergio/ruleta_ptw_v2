import { useEffect, useMemo, useRef, useState } from 'react'
import { useStreamingBatch } from '../hooks/useStreamingBatch'
import ListCard from './ListCard'
import Pagination from './Pagination'

const PAGE_SIZE = 24

// key = estado de MyAnimeList
const TABS = [
  { key: 'watching', label: 'Viendo', empty: 'No tenés animes en curso.' },
  { key: 'completed', label: 'Completados', empty: 'Todavía no completaste ningún anime.' },
  { key: 'on_hold', label: 'En espera', empty: 'No tenés animes en espera.' },
  { key: 'dropped', label: 'Abandonados', empty: 'No abandonaste ningún anime.' },
  { key: 'plan_to_watch', label: 'Plan to watch', empty: 'No tenés animes en plan to watch.' },
]

const byTitle = (a, b) => a.t.localeCompare(b.t)

// "Recientes": fecha de fin si la hay (completados), si no la última actualización en MAL
const recentKey = (a) => a.finishedOn || a.updatedAt || ''

const SORTS = {
  recent: { label: 'Más recientes', fn: (a, b) => recentKey(b).localeCompare(recentKey(a)) },
  score: { label: 'Mejor puntuados', fn: (a, b) => b.score - a.score || byTitle(a, b) },
  title: { label: 'Título (A–Z)', fn: byTitle },
  year: { label: 'Año de estreno', fn: (a, b) => (b.yr ?? 0) - (a.yr ?? 0) || byTitle(a, b) },
}

// Búsqueda sin tildes ni mayúsculas
const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

const chip =
  'rounded-full border-2 px-3 py-1 text-[.92rem] disabled:cursor-not-allowed disabled:opacity-60'

// Vista alternativa a la ruleta: tus animes en curso y completados, con paginación
export default function ListView({ user, myList }) {
  const [tab, setTab] = useState('watching')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('recent')
  const [page, setPage] = useState(1)
  const topRef = useRef(null)

  const { load, reload } = myList
  const list = myList[tab]
  const tabInfo = TABS.find((t) => t.key === tab)

  // La lista se descarga recién al abrir la pestaña
  useEffect(() => {
    if (user) load(tab)
  }, [user, tab, load])

  const items = list.items ?? []
  const filtered = useMemo(() => {
    const q = norm(query.trim())
    const base = q ? items.filter((a) => norm(a.t).includes(q)) : items
    return [...base].sort(SORTS[sort].fn)
  }, [items, query, sort])

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const slice = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  // Links de streaming: un solo pedido a AniList por página visible
  const streaming = useStreamingBatch(slice.map((a) => a.id))

  const goToPage = (p) => {
    setPage(p)
    topRef.current?.scrollIntoView({ block: 'start' })
  }

  if (!user) {
    return <p className="mt-7 text-muted">Cargá tu usuario de MyAnimeList para ver tu lista.</p>
  }

  return (
    <section ref={topRef} className="mt-7 flex scroll-mt-4 flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2">
        {TABS.map((t) => {
          const loaded = myList[t.key].items
          return (
            <button
              key={t.key}
              type="button"
              aria-pressed={tab === t.key}
              onClick={() => {
                setTab(t.key)
                setPage(1)
              }}
              className={`${chip} ${
                tab === t.key ? 'border-accent bg-surface font-bold text-ink' : 'border-line text-muted'
              }`}
            >
              {t.label}
              {loaded && <span className="ml-1 font-normal opacity-70">{loaded.length}</span>}
            </button>
          )
        })}

        <button
          type="button"
          disabled={list.loading}
          onClick={() => reload(tab)}
          className={`${chip} ml-auto border-line text-muted`}
        >
          {list.loading ? 'Actualizando…' : 'Actualizar'}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setPage(1)
          }}
          placeholder="Buscar por título…"
          aria-label="Buscar por título"
          className="min-w-0 flex-1 rounded-xl border-2 border-line bg-surface px-3 py-2"
        />
        <label className="flex items-center gap-2 text-[.93rem] text-muted">
          Ordenar
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value)
              setPage(1)
            }}
            className="rounded-xl border-2 border-line bg-surface px-2 py-2 text-ink"
          >
            {Object.entries(SORTS).map(([key, s]) => (
              <option key={key} value={key}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {list.loading && !list.items && <p className="text-muted">Cargando tu lista…</p>}

      {list.error && (
        <p role="alert" className="rounded-r-lg border-l-4 border-accent bg-surface px-3 py-2.5">
          {list.error}{' '}
          <button type="button" onClick={() => reload(tab)} className="underline">
            Reintentar
          </button>
        </p>
      )}

      {list.items && filtered.length === 0 && (
        <p className="text-muted">{query ? 'Ningún anime coincide con la búsqueda.' : tabInfo.empty}</p>
      )}

      {filtered.length > 0 && (
        <>
          <p className="text-[.93rem] text-muted">
            {filtered.length === items.length
              ? `${items.length} animes`
              : `${filtered.length} de ${items.length} animes`}
            {pages > 1 && ` · Página ${current} de ${pages}`}
          </p>

          <div className="grid gap-4 md:grid-cols-2">
            {slice.map((a) => (
              <ListCard
                key={a.id}
                anime={a}
                kind={tab}
                streaming={streaming.byId.get(a.id)}
                streamingLoading={streaming.loading}
              />
            ))}
          </div>

          <Pagination page={current} pages={pages} onPage={goToPage} />
        </>
      )}
    </section>
  )
}

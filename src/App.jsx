import { useState } from 'react'
import { useWatchlist } from './hooks/useWatchlist'
import { useRoulette } from './hooks/useRoulette'
import { useMyList } from './hooks/useMyList'
import { useTheme } from './hooks/useTheme'
import UserForm from './components/UserForm'
import Wheel from './components/Wheel'
import ResultCard from './components/ResultCard'
import Actions from './components/Actions'
import Filters from './components/Filters'
import History from './components/History'
import ListView from './components/ListView'
import ThemeToggle from './components/ThemeToggle'

const VIEWS = [
  { key: 'ruleta', label: 'Ruleta' },
  { key: 'lista', label: 'Mi lista' },
]

export default function App() {
  const { initialUser, user, animes, loading, error, load } = useWatchlist()
  const r = useRoulette(animes)
  const myList = useMyList(user)
  const { theme, toggle: toggleTheme } = useTheme()
  const [view, setView] = useState('ruleta')
  const busy = r.spinning || r.checking

  const message = animes.length
    ? `${animes.length} animes cargados de ${user} (plan to watch + en espera).`
    : ''

  let placeholder = 'Todavía no cargaste ninguna lista.'
  if (loading) placeholder = 'Cargando tu lista…'
  else if (r.total > 0) {
    placeholder =
      r.pool.length === 0
        ? 'No quedan animes con estos filtros. Activá otro tipo.'
        : 'Todavía no giraste. Tocá Girar y la ruleta elige por vos.'
  } else if (user) {
    placeholder = 'Este usuario no tiene animes en plan to watch ni en espera.'
  }

  return (
    <div className="mx-auto max-w-7xl px-5 pb-12 pt-7">
      <header className="mb-5 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="mb-1.5 font-display text-[clamp(1.9rem,4.5vw,3rem)] leading-[1.1] tracking-tight">
            ¿Qué anime empiezo?
          </h1>
          {view === 'ruleta' ? (
            <>
              <p className="text-muted">
                {r.total
                  ? `${r.pool.length} de ${r.total} animes en la ruleta`
                  : 'Cargá tu lista de MyAnimeList para armar la ruleta.'}
              </p>
              {r.upcomingCount > 0 && (
                <p className="text-sm text-muted">
                  {r.upcomingCount}{' '}
                  {r.upcomingCount === 1 ? 'todavía no se emitió' : 'todavía no se emitieron'} y
                  no participan del sorteo.
                </p>
              )}
              {r.blockedCount > 0 && (
                <p className="text-sm text-muted">
                  {r.blockedCount}{' '}
                  {r.blockedCount === 1 ? 'secuela quedó fuera' : 'secuelas quedaron fuera'} del
                  sorteo porque su precuela sigue pendiente.
                </p>
              )}
            </>
          ) : (
            <p className="text-muted">Tu lista de MyAnimeList: viendo, completados, en espera, abandonados y plan to watch.</p>
          )}
        </div>

        {/* Se bloquea mientras gira: la ruleta se vuelve a dibujar con los colores nuevos */}
        <ThemeToggle theme={theme} onToggle={toggleTheme} disabled={busy} />
      </header>

      <UserForm
        initialUser={initialUser}
        loading={loading}
        error={error}
        message={message}
        onLoad={load}
      />

      <div role="group" aria-label="Vista" className="mt-5 flex gap-2">
        {VIEWS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            aria-pressed={view === key}
            disabled={busy}
            onClick={() => setView(key)}
            className={`rounded-full border-2 px-4 py-1.5 disabled:cursor-not-allowed disabled:opacity-60 ${
              view === key ? 'border-accent bg-surface font-bold text-ink' : 'border-line text-muted'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {view === 'ruleta' ? (
        <main className="mt-7 grid gap-9 md:grid-cols-2 md:items-start lg:grid-cols-[minmax(0,480px)_minmax(0,1fr)] lg:gap-12">
          {/* key={theme}: al cambiar de tema el canvas se redibuja con los colores nuevos */}
          <Wheel
            key={theme}
            segs={r.segs}
            rotation={r.rotation}
            plan={r.plan}
            onFinish={r.finishSpin}
          />

          <section className="flex min-w-0 flex-col gap-5">
            <ResultCard current={r.current} spinning={r.spinning} placeholder={placeholder} />

            <Actions
              current={r.current}
              spinning={r.spinning}
              canSpin={r.canSpin}
              onSpin={r.spin}
              onRedo={r.redo}
            />

            {r.total > 0 && (
              <Filters
                mode={r.mode}
                modeCounts={r.modeCounts}
                onMode={r.changeMode}
                types={r.types}
                disabledTypes={r.disabledTypes}
                typeCounts={r.typeCounts}
                onToggleType={r.toggleType}
                respectOrder={r.respectOrder}
                onToggleOrder={r.toggleRespectOrder}
                checking={r.checking}
                disabled={busy}
              />
            )}

            <History history={r.history} onClear={r.clearHistory} />
          </section>
        </main>
      ) : (
        <ListView key={user} user={user} myList={myList} />
      )}
    </div>
  )
}

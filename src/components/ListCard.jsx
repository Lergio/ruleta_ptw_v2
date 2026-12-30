import { useState } from 'react'
import StreamingLinks from './StreamingLinks'

const malUrl = (id) => `https://myanimelist.net/anime/${encodeURIComponent(id)}`

// "2024-03-15" -> "15 mar 2024". MAL a veces guarda fechas parciales ("2024-03" o "2024").
function formatDate(value) {
  if (!value) return null
  const m = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/.exec(value)
  if (!m) return null
  const [, y, mo, d] = m
  if (!mo) return y
  const date = new Date(Number(y), Number(mo) - 1, Number(d || 1))
  return date.toLocaleDateString(
    'es-AR',
    d ? { day: 'numeric', month: 'short', year: 'numeric' } : { month: 'short', year: 'numeric' },
  )
}

// Portada con proporción de póster; si no carga, desaparece sin dejar un ícono roto
function Cover({ src }) {
  const [failed, setFailed] = useState(false)
  if (failed) return null
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
      className="aspect-[2/3] w-[84px] flex-none self-start rounded-xl border-2 border-line bg-page object-cover sm:w-[96px]"
    />
  )
}

// kind: 'watching' | 'completed'
export default function ListCard({ anime: a, kind, streaming, streamingLoading }) {
  // Progreso en los que ya empezaste; en plan to watch no tiene sentido (ni "Sin puntuar")
  const pending = kind === 'plan_to_watch'
  const showProgress = kind === 'watching' || kind === 'on_hold' || kind === 'dropped'

  const bits = [
    a.yr ? String(a.yr) : null,
    a.score > 0 ? `★ ${a.score}/10` : pending ? null : 'Sin puntuar',
    showProgress
      ? a.e > 0
        ? `Viste ${a.w} de ${a.e}`
        : `Viste ${a.w} ${a.w === 1 ? 'episodio' : 'episodios'}`
      : null,
  ].filter(Boolean)

  return (
    <article className="flex gap-4 rounded-2xl border-2 border-line bg-surface p-4">
      {a.img && <Cover src={a.img} />}

      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <h3 className="break-words font-display text-[1.15rem] leading-tight">
          <a
            href={malUrl(a.id)}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline"
          >
            {a.t}
          </a>
        </h3>

        {a.genres.length > 0 && (
          <p className="-mt-1 text-[.9rem] text-muted">{a.genres.join(', ')}</p>
        )}

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[.93rem]">
          <span className="rounded-full bg-accent px-2.5 py-0.5 text-[.85rem] font-bold text-on-accent">
            {a.y}
          </span>
          {bits.map((bit, i) => (
            <span key={bit} className="text-muted">
              {i > 0 && (
                <span aria-hidden="true" className="mr-2.5 opacity-60">
                  ·
                </span>
              )}
              {bit}
            </span>
          ))}
        </div>

        {(!pending || a.startedOn || a.finishedOn) && (
          <p className="text-[.9rem] text-muted">
            Empezado: {formatDate(a.startedOn) ?? '—'}
            {(kind === 'completed' || a.finishedOn) && (
              <>
                {' '}
                · {kind === 'completed' || kind === 'watching' ? 'Terminado' : 'Fin'}:{' '}
                {formatDate(a.finishedOn) ?? '—'}
              </>
            )}
          </p>
        )}

        <div className="mt-auto pt-1">
          <StreamingLinks
            compact
            links={streaming?.links}
            loading={streamingLoading && !streaming}
            fallbackUrl={streaming?.siteUrl}
          />
        </div>
      </div>
    </article>
  )
}

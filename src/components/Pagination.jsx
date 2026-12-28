// Páginas a mostrar: primera, última, la actual y sus vecinas; null = "…"
function pageItems(current, total) {
  const wanted = new Set([1, 2, total - 1, total, current - 1, current, current + 1])
  const sorted = [...wanted].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b)
  const out = []
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push(null)
    out.push(p)
  })
  return out
}

const base =
  'rounded-full border-2 px-3 py-1 text-[.92rem] disabled:cursor-not-allowed disabled:opacity-50'

export default function Pagination({ page, pages, onPage }) {
  if (pages <= 1) return null

  return (
    <nav aria-label="Paginación" className="flex flex-wrap items-center justify-center gap-2">
      <button
        type="button"
        className={`${base} border-line text-muted`}
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
      >
        ← Anterior
      </button>

      {pageItems(page, pages).map((p, i) =>
        p === null ? (
          <span key={`gap-${i}`} aria-hidden="true" className="px-1 text-muted">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            aria-current={p === page ? 'page' : undefined}
            aria-label={`Página ${p}`}
            className={`${base} ${
              p === page ? 'border-accent bg-surface font-bold text-ink' : 'border-line text-muted'
            }`}
            onClick={() => onPage(p)}
          >
            {p}
          </button>
        ),
      )}

      <button
        type="button"
        className={`${base} border-line text-muted`}
        disabled={page >= pages}
        onClick={() => onPage(page + 1)}
      >
        Siguiente →
      </button>
    </nav>
  )
}

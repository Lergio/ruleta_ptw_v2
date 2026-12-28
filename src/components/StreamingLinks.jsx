import { useState } from 'react'

// AniList a veces devuelve http://; se sube a https para que el móvil abra la app
// de la plataforma (universal links / app links) sin redirecciones intermedias.
const secure = (url) => url.replace(/^http:\/\//i, 'https://')

function PlayGlyph({ size }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" fill="currentColor">
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
    </svg>
  )
}

function SiteIcon({ src, size }) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) return <PlayGlyph size={size} />
  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  )
}

// compact: versión chica para las tarjetas de la lista
export default function StreamingLinks({ links = [], loading = false, fallbackUrl, compact = false }) {
  const textSize = compact ? 'text-[.85rem]' : 'text-sm'

  if (loading) {
    return <p className={`${textSize} text-muted`}>Buscando dónde verlo…</p>
  }

  if (!links.length) {
    return (
      <p className={`${textSize} text-muted`}>
        No encontramos dónde verlo.{' '}
        {fallbackUrl && (
          <a href={fallbackUrl} target="_blank" rel="noopener noreferrer" className="underline">
            Ver ficha en AniList
          </a>
        )}
      </p>
    )
  }

  const iconSize = compact ? 16 : 20
  const btn = compact ? 'gap-1.5 px-2.5 py-1.5 text-[.8rem]' : 'gap-2 px-3.5 py-2.5 text-sm'

  return (
    <ul className={`flex flex-wrap ${compact ? 'gap-1.5' : 'gap-2'}`}>
      {links.map((link) => (
        <li key={link.url}>
          <a
            href={secure(link.url)}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center rounded-lg font-medium text-white transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 ${btn}`}
            style={{ backgroundColor: link.color || '#475569' }}
          >
            <SiteIcon src={link.icon} size={iconSize} />
            Ver en {link.site}
            {link.language ? ` (${link.language})` : ''}
          </a>
        </li>
      ))}
    </ul>
  )
}

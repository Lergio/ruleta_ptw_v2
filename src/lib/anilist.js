// Cliente mínimo de AniList (GraphQL). JS puro, sin dependencias de React.
// Se consulta por idMal (el ID de MyAnimeList), así que no hay que buscar por título.
// AniList se usa SOLO para los links de streaming.

const ENDPOINT = 'https://graphql.anilist.co'
const MAX_PER_PAGE = 50 // máximo de perPage en AniList

const LINK_FIELDS = `
  externalLinks { site url type language icon color isDisabled }
`

const QUERY_ONE = `
query ($idMal: Int) {
  Media(idMal: $idMal, type: ANIME) {
    id
    siteUrl
    ${LINK_FIELDS}
    streamingEpisodes { title url site }
  }
}`

// Varios animes en un solo pedido (para una página de la lista)
const QUERY_MANY = `
query ($ids: [Int], $perPage: Int) {
  Page(page: 1, perPage: $perPage) {
    media(idMal_in: $ids, type: ANIME) {
      idMal
      id
      siteUrl
      ${LINK_FIELDS}
    }
  }
}`

const CACHE_PREFIX = 'anilist:streaming:'

function readCache(malId) {
  try {
    const raw = sessionStorage.getItem(CACHE_PREFIX + malId)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeCache(malId, value) {
  try {
    sessionStorage.setItem(CACHE_PREFIX + malId, JSON.stringify(value))
  } catch {
    // sessionStorage no disponible o lleno: se ignora
  }
}

const empty = () => ({ anilistId: null, siteUrl: null, links: [], episodes: [] })

// Los links los carga la comunidad: solo se aceptan URLs https (http se sube a https)
function safeHttps(url) {
  try {
    const u = new URL(url)
    if (u.protocol === 'http:') u.protocol = 'https:'
    return u.protocol === 'https:' ? u.href : null
  } catch {
    return null
  }
}

function toResult(media) {
  return {
    anilistId: media.id,
    siteUrl: safeHttps(media.siteUrl),
    links: (media.externalLinks ?? [])
      .filter((l) => l.type === 'STREAMING' && !l.isDisabled)
      .map((l) => ({
        site: l.site,
        language: l.language,
        url: safeHttps(l.url),
        icon: safeHttps(l.icon),
        color: /^#[0-9a-f]{3,8}$/i.test(l.color ?? '') ? l.color : null,
      }))
      .filter((l) => l.url),
    episodes: (media.streamingEpisodes ?? [])
      .map(({ title, url, site }) => ({ title, site, url: safeHttps(url) }))
      .filter((e) => e.url),
  }
}

async function post(query, variables, signal) {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables }),
    signal,
  })
  return res
}

/**
 * Links de streaming de un anime a partir de su ID de MyAnimeList.
 * Resultado: { anilistId, siteUrl, links: [{ site, url, language, icon, color }], episodes }
 */
export async function getStreamingLinks(malId, { signal } = {}) {
  const id = Number(malId)
  if (!Number.isInteger(id) || id <= 0) throw new Error(`ID de MAL inválido: ${malId}`)

  const cached = readCache(id)
  if (cached) return cached

  const res = await post(QUERY_ONE, { idMal: id }, signal)

  // AniList responde 404 cuando no existe un Media con ese idMal
  if (res.status === 404) {
    const result = empty()
    writeCache(id, result)
    return result
  }
  if (!res.ok) throw new Error(`AniList respondió ${res.status}`)

  const json = await res.json()
  if (json.errors?.length) throw new Error(json.errors.map((e) => e.message).join('; '))

  const result = json.data?.Media ? toResult(json.data.Media) : empty()
  writeCache(id, result)
  return result
}

/**
 * Lo mismo para varios animes a la vez: 1 pedido por cada 50 (sin contar los que ya
 * están en caché). Devuelve un Map idMal -> resultado.
 */
export async function getStreamingLinksBatch(malIds, { signal } = {}) {
  const ids = [...new Set(malIds.map(Number).filter((n) => Number.isInteger(n) && n > 0))]
  const out = new Map()
  const missing = []

  ids.forEach((id) => {
    const cached = readCache(id)
    if (cached) out.set(id, cached)
    else missing.push(id)
  })

  for (let i = 0; i < missing.length; i += MAX_PER_PAGE) {
    const chunk = missing.slice(i, i + MAX_PER_PAGE)
    const res = await post(QUERY_MANY, { ids: chunk, perPage: chunk.length }, signal)
    if (!res.ok) throw new Error(`AniList respondió ${res.status}`)

    const json = await res.json()
    if (json.errors?.length) throw new Error(json.errors.map((e) => e.message).join('; '))

    const found = new Map((json.data?.Page?.media ?? []).map((m) => [m.idMal, m]))
    chunk.forEach((id) => {
      const m = found.get(id)
      const result = m ? toResult(m) : empty()
      writeCache(id, result)
      out.set(id, result)
    })
  }
  return out
}

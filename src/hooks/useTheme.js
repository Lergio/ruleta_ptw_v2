import { useCallback, useEffect, useState } from 'react'

const KEY = 'ruleta-tema'

// Oscuro por defecto; solo se usa el claro si lo elegiste vos
function readTheme() {
  try {
    if (localStorage.getItem(KEY) === 'light') return 'light'
  } catch {
    // sin acceso al almacenamiento: se queda el oscuro
  }
  return 'dark'
}

// Tema de la app ('dark' | 'light'). Lo aplica en <html data-theme="…"> y lo recuerda.
export function useTheme() {
  const [theme, setTheme] = useState(readTheme)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  const toggle = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark'
    try {
      localStorage.setItem(KEY, next)
    } catch {
      // se aplica igual, pero no se recuerda
    }
    setTheme(next)
  }, [theme])

  return { theme, toggle }
}

import { useEffect, useState } from 'react'

export function useCompactLayout(minDesktopWidth = 1000) {
  const [compact, setCompact] = useState(
    () => window.innerWidth <= minDesktopWidth || window.innerHeight <= 600,
  )
  useEffect(() => {
    const update = () =>
      setCompact(window.innerWidth <= minDesktopWidth || window.innerHeight <= 600)
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [minDesktopWidth])
  return compact
}

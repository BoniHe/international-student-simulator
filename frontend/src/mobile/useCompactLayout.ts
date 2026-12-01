import { useEffect, useState } from 'react'

export function useCompactLayout() {
  const [compact, setCompact] = useState(
    () => window.innerWidth <= 1000 || window.innerHeight <= 600,
  )
  useEffect(() => {
    const update = () => setCompact(window.innerWidth <= 1000 || window.innerHeight <= 600)
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])
  return compact
}

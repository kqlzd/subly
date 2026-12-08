import { useEffect, useState } from 'react'

/** Vaxta bağlı statusların ekranda yenilənməsi üçün */
export function useNow(interval = 15_000) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), interval)
    return () => clearInterval(timer)
  }, [interval])
  return now
}

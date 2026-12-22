import { useState, useEffect, useCallback } from 'react'

export function useCountdown(seconds = 60) {
  const [remaining, setRemaining] = useState(0)

  const start = useCallback(
    function () {
      setRemaining(seconds)
    },
    [seconds]
  )

  useEffect(
    function () {
      if (remaining <= 0) return

      const timer = setTimeout(function () {
        setRemaining(remaining - 1)
      }, 1000)

      return function () {
        clearTimeout(timer)
      }
    },
    [remaining]
  )

  return { remaining: remaining, isWaiting: remaining > 0, start: start }
}

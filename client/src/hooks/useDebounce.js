import { useState, useEffect } from 'react'

export function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value)

  useEffect(
    function () {
      const timer = setTimeout(function () {
        setDebounced(value)
      }, delay)

      return function () {
        clearTimeout(timer)
      }
    },
    [value, delay]
  )

  return debounced
}

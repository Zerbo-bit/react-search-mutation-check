import {useEffect, useState} from 'react'

export function useSearch(query, lookup) {
  const key = query.trim()
  const [rows, setRows] = useState([])
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setRows([])
    setError(null)

    if (!key) {
      setLoading(false)
      return
    }

    setLoading(true)
    let active = true

    const timer = setTimeout(() => {
      lookup(key)
        .then(data => {
          if (active) setRows(data)
        })
        .catch(e => {
          if (active) setError(e.message)
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }, 250)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [key, lookup])

  return {rows, error, loading}
}

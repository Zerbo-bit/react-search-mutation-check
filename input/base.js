import {useEffect, useState} from 'react'

export function useSearch(query, lookup) {
  const key = query.trim()
  const [term, setTerm] = useState('')
  const [rows, setRows] = useState([])
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setTerm(key), 250)
    return () => clearTimeout(timer)
  }, [key])

  useEffect(() => {
    setRows([])
    setError(null)
    if (!term) {
      setLoading(false)
      return
    }
    setLoading(true)
    lookup(term)
      .then(setRows)
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [term, lookup])

  return {rows, error, loading}
}

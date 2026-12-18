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
    let active = true
    lookup(term)
      .then(data => { if (active) setRows(data) })
      .catch(e => { if (active) setError(e.message) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [term, lookup])

  return {rows, error, loading}
}

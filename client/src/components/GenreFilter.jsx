import { useEffect, useState } from 'react'
import api from '../api.js'

function GenreFilter({ value, onChange }) {
  const [genres, setGenres] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    api
      .get('/genres', { signal: controller.signal })
      .then((response) => {
        if (!controller.signal.aborted) setGenres(response.data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('Genre filters are temporarily unavailable.')
      })

    return () => controller.abort()
  }, [])

  return (
    <div className="min-w-0 sm:w-56">
      <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500" htmlFor="genre-filter">
        Browse by genre
      </label>
      <div className="relative">
        <select
          id="genre-filter"
          className="h-12 w-full appearance-none rounded-xl border border-stone-200 bg-white py-2 pl-4 pr-10 text-sm font-medium text-stone-700 shadow-sm shadow-stone-900/[0.02] outline-none transition focus:border-emerald-700 focus:ring-4 focus:ring-emerald-900/5"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">All genres</option>
          {genres.map((genre) => (
            <option key={genre.id} value={String(genre.id)}>{genre.name}</option>
          ))}
        </select>
        <svg className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-stone-400" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <path d="m5.5 7.5 4.5 4.5 4.5-4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      {error && <p className="mt-1.5 text-xs text-amber-800" role="status">{error}</p>}
    </div>
  )
}

export default GenreFilter

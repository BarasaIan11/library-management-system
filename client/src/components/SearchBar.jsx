import { useEffect, useState } from 'react'

function SearchBar({ onSearch }) {
  const [query, setQuery] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => onSearch(query.trim()), 400)
    return () => clearTimeout(timer)
  }, [query, onSearch])

  return (
    <label className="flex h-12 w-full items-center gap-3 rounded-xl border border-stone-200 bg-white px-4 shadow-sm shadow-stone-900/[0.02] transition focus-within:border-emerald-700 focus-within:ring-4 focus-within:ring-emerald-900/5">
      <svg className="size-[18px] shrink-0 text-stone-400" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.7" />
        <path d="m16 16 4.2 4.2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
      <input
        className="min-w-0 flex-1 bg-transparent text-sm text-stone-800 outline-none placeholder:text-stone-400"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search by title or author..."
        aria-label="Search by title or author"
      />
      {query && (
        <button
          className="grid size-7 shrink-0 place-items-center rounded-full text-lg leading-none text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
          type="button"
          onClick={() => setQuery('')}
          aria-label="Clear search"
        >
          ×
        </button>
      )}
    </label>
  )
}

export default SearchBar

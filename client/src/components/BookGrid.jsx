import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import api from '../api.js'
import BookCard from './BookCard.jsx'
import BookCardSkeleton from './BookCardSkeleton.jsx'

const EMPTY_META = { total: 0, page: 1, limit: 12, totalPages: 0 }

function errorMessage(error) {
  const responseMessage = error.response?.data?.message
  if (Array.isArray(responseMessage)) return responseMessage.join(', ')
  if (typeof responseMessage === 'string') return responseMessage
  return 'We could not load the catalog. Check your connection and try again.'
}

function BookGrid({ genreId, search, sortBy = 'id', order = 'asc' }) {
  const [books, setBooks] = useState([])
  const [meta, setMeta] = useState(EMPTY_META)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryCount, setRetryCount] = useState(0)
  const previousFilters = useRef(JSON.stringify([genreId, search.trim(), sortBy, order]))

  useEffect(() => {
    const filterKey = JSON.stringify([genreId, search.trim(), sortBy, order])
    const filtersChanged = previousFilters.current !== filterKey
    previousFilters.current = filterKey
    if (filtersChanged && page !== 1) {
      setPage(1)
      return
    }

    const controller = new AbortController()
    const params = { page, limit: 12, sortBy, order }
    if (genreId) params.genreId = genreId
    if (search.trim()) params.search = search.trim()

    setLoading(true)
    setError('')
    api
      .get('/books', { params, signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return
        setBooks(response.data.data)
        setMeta(response.data.meta)
      })
      .catch((requestError) => {
        if (controller.signal.aborted || axios.isCancel(requestError)) return
        setError(errorMessage(requestError))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [genreId, search, page, retryCount, sortBy, order])

  const hasActiveFilters = Boolean(genreId || search.trim())

  if (loading) {
    return (
      <section aria-label="Loading books" aria-live="polite">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, index) => <BookCardSkeleton key={`book-skeleton-${index}`} />)}
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section className="rounded-2xl border border-rose-200 bg-rose-50 px-6 py-10 text-center" role="alert">
        <p className="font-semibold text-rose-900">We hit a snag</p>
        <p className="mt-2 text-sm text-rose-800">{error}</p>
        <button
          className="mt-5 rounded-full bg-rose-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-900"
          type="button"
          onClick={() => setRetryCount((count) => count + 1)}
        >
          Retry
        </button>
      </section>
    )
  }

  if (books.length === 0) {
    return (
      <section className="rounded-2xl border border-dashed border-stone-300 bg-white/70 px-6 py-16 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-stone-100 text-xl text-stone-500" aria-hidden="true">⌕</span>
        <h2 className="mt-4 font-serif text-xl font-semibold text-stone-900">No books found</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-stone-500">
          {hasActiveFilters
            ? 'Try another search, or clear your filters to browse the full collection.'
            : 'There are no books in the catalog yet.'}
        </p>
      </section>
    )
  }

  return (
    <section aria-live="polite">
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-stone-500">
          <span className="font-semibold text-stone-800">{meta.total}</span> {meta.total === 1 ? 'book' : 'books'} in the collection
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {books.map((book) => <BookCard key={book.id} book={book} />)}
      </div>
      {meta.totalPages > 1 && (
        <nav className="mt-10 flex items-center justify-center gap-4" aria-label="Catalog pages">
          <button
            className="rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-700 transition hover:border-emerald-800 hover:text-emerald-900 disabled:cursor-not-allowed disabled:opacity-40"
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((currentPage) => Math.max(1, currentPage - 1))}
          >
            Previous
          </button>
          <span className="min-w-24 text-center text-sm text-stone-500">Page {page} of {meta.totalPages}</span>
          <button
            className="rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-700 transition hover:border-emerald-800 hover:text-emerald-900 disabled:cursor-not-allowed disabled:opacity-40"
            type="button"
            disabled={page >= meta.totalPages}
            onClick={() => setPage((currentPage) => Math.min(meta.totalPages, currentPage + 1))}
          >
            Next
          </button>
        </nav>
      )}
    </section>
  )
}

export default BookGrid

import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import axios from 'axios'
import api from '../api.js'
import BookCover from '../components/BookCover.jsx'
import AddToListButton from '../components/AddToListButton.jsx'
import WaitlistButton from '../components/WaitlistButton.jsx'

function BookDetail() {
  const { id } = useParams()
  const [retryCount, setRetryCount] = useState(0)
  const [resource, setResource] = useState({ id: null, retryCount: 0, status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()

    api
      .get(`/books/${id}`, { signal: controller.signal })
      .then((response) => {
        if (!controller.signal.aborted) {
          setResource({ id, retryCount, status: 'success', book: response.data })
        }
      })
      .catch((requestError) => {
        if (controller.signal.aborted || axios.isCancel(requestError)) return
        if (requestError.response?.status === 404) {
          setResource({ id, retryCount, status: 'notFound' })
        } else {
          const message = requestError.response?.data?.message
          setResource({
            id,
            retryCount,
            status: 'error',
            error: typeof message === 'string' ? message : 'We could not load this book. Please try again.',
          })
        }
      })

    return () => controller.abort()
  }, [id, retryCount])

  const isCurrentRequest = resource.id === id && resource.retryCount === retryCount
  const loading = !isCurrentRequest || resource.status === 'loading'
  const notFound = isCurrentRequest && resource.status === 'notFound'
  const error = isCurrentRequest && resource.status === 'error' ? resource.error : ''
  const book = isCurrentRequest && resource.status === 'success' ? resource.book : null

  const backLink = (
    <Link className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-900 transition hover:text-emerald-700" to="/">
      <svg className="size-4" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M15.5 10h-11m4.5 4.5L4.5 10 9 5.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      Back to catalog
    </Link>
  )

  if (loading) {
    return <main className="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8"><p className="py-12 text-sm text-stone-500" role="status">Loading book...</p></main>
  }

  if (notFound) {
    return (
      <main className="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8">
        {backLink}
        <section className="py-24 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-800">Not on this shelf</p>
          <h1 className="mt-4 font-serif text-3xl font-medium text-stone-900">Book not found</h1>
          <p className="mt-3 text-sm text-stone-500">This title may have moved or no longer be in the catalog.</p>
        </section>
      </main>
    )
  }

  if (error) {
    return (
      <main className="mx-auto w-full max-w-7xl px-5 py-10 sm:px-8">
        {backLink}
        <section className="mt-10 rounded-2xl border border-rose-200 bg-rose-50 px-6 py-10 text-center" role="alert">
          <h1 className="font-serif text-2xl font-semibold text-rose-950">We could not load this book</h1>
          <p className="mt-2 text-sm text-rose-800">{error}</p>
          <button className="mt-5 rounded-full bg-rose-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-800" type="button" onClick={() => setRetryCount((count) => count + 1)}>
            Retry
          </button>
        </section>
      </main>
    )
  }

  if (!book) return null

  const available = book.availableCopies > 0

  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-10 pb-16 sm:px-8 sm:py-12">
      {backLink}
      <article className="mt-7 grid gap-8 rounded-[2rem] border border-stone-200/80 bg-white p-5 shadow-sm shadow-stone-900/[0.025] sm:p-8 md:grid-cols-[minmax(220px,330px)_minmax(0,1fr)] md:gap-12 md:p-10">
        <div className="mx-auto w-full max-w-xs self-start md:max-w-none">
          <div className="aspect-[3/4] overflow-hidden rounded-2xl bg-stone-100 shadow-lg shadow-stone-900/10">
            <BookCover coverUrl={book.coverUrl} title={book.title} />
          </div>
        </div>
        <div className="flex min-w-0 flex-col py-1 md:py-3">
          <span className="w-fit rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-900 ring-1 ring-emerald-900/10">
            {book.genre.name}
          </span>
          <h1 className="mt-5 font-serif text-3xl font-medium leading-tight tracking-tight text-stone-950 sm:text-4xl lg:text-5xl">{book.title}</h1>
          <p className="mt-3 text-lg text-stone-600">by <span className="font-medium text-stone-800">{book.author}</span></p>

          <div className="mt-8 border-y border-stone-200 py-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-stone-400">ISBN</p>
            <p className="mt-1.5 font-mono text-sm tracking-wide text-stone-700">{book.isbn}</p>
          </div>

          <section className="py-6">
            <h2 className="font-serif text-lg font-semibold text-stone-900">About this book</h2>
            <p className="mt-2.5 text-sm leading-7 text-stone-600">{book.description || 'No description available.'}</p>
          </section>

          <div className={`mt-auto flex items-center gap-3 rounded-xl px-4 py-3.5 ${available ? 'bg-emerald-50' : 'bg-stone-100'}`}>
            <span className={`grid size-9 place-items-center rounded-full ${available ? 'bg-white text-emerald-800' : 'bg-white text-stone-500'}`} aria-hidden="true">
              {available ? (
                <svg className="size-4" viewBox="0 0 20 20" fill="none"><path d="m4 10.5 4 4 8-9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
              ) : (
                <svg className="size-4" viewBox="0 0 20 20" fill="none"><path d="M5 10h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
              )}
            </span>
            <div>
              <p className={`text-sm font-semibold ${available ? 'text-emerald-950' : 'text-stone-700'}`}>
                {book.availableCopies} of {book.totalCopies} copies available
              </p>
              <p className={`mt-0.5 text-xs ${available ? 'text-emerald-800/70' : 'text-stone-500'}`}>
                {available ? 'Ready to find a new home' : 'Currently checked out'}
              </p>
            </div>
          </div>
          <div className="mt-4">
            <AddToListButton book={book} />
            <WaitlistButton book={book} />
          </div>
        </div>
      </article>
    </main>
  )
}

export default BookDetail

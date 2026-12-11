import { useCallback, useEffect, useState } from 'react'
import api from '../api.js'
import { useReadingList } from '../context/ReadingListContext.jsx'
import getErrorMessage from '../utils/getErrorMessage.js'

const buttonClass = 'rounded-full bg-emerald-950 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-50'

function BorrowRequestsPage() {
  const { readingList, removeBook } = useReadingList()
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadRequests = useCallback(async () => {
    try {
      const response = await api.get('/borrow-requests/mine')
      setRequests(response.data)
      setError('')
    } catch (loadError) {
      setError(getErrorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadRequests() }, [loadRequests])

  async function submitRequest() {
    setSubmitting(true)
    setError('')
    setNotice('')
    try {
      const bookIds = readingList.map((book) => book.id)
      await api.post('/borrow-requests', { bookIds })
      bookIds.forEach(removeBook)
      setNotice(`Borrow request${bookIds.length === 1 ? '' : 's'} submitted.`)
      await loadRequests()
    } catch (submitError) {
      setError(getErrorMessage(submitError))
    } finally {
      setSubmitting(false)
    }
  }

  async function cancelRequest(id) {
    setError('')
    try {
      await api.patch(`/borrow-requests/${id}/cancel`)
      await loadRequests()
    } catch (cancelError) {
      setError(getErrorMessage(cancelError))
    }
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-12 sm:px-8">
      <h1 className="font-serif text-3xl font-medium tracking-tight text-stone-900">My Borrow Requests</h1>
      <p className="mt-3 text-sm leading-6 text-stone-600">Submit books from your reading list and follow each request here.</p>
      {error && <p className="mt-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-800" role="alert">{error}</p>}
      {notice && <p className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900" role="status">{notice}</p>}

      <section className="mt-8 rounded-2xl border border-stone-200 bg-white p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div><h2 className="font-serif text-xl font-medium text-stone-900">Reading list</h2><p className="mt-1 text-sm text-stone-500">{readingList.length} {readingList.length === 1 ? 'book' : 'books'} selected</p></div>
          <button className={buttonClass} type="button" disabled={!readingList.length || submitting} onClick={submitRequest}>{submitting ? 'Submitting…' : 'Request selected books'}</button>
        </div>
        {readingList.length > 0 ? <ul className="mt-5 divide-y divide-stone-100">{readingList.map((book) => <li className="py-3 text-sm" key={book.id}><span className="font-semibold text-stone-800">{book.title}</span><span className="text-stone-500"> · {book.author}</span></li>)}</ul> : <p className="mt-5 text-sm text-stone-500">Your reading list is empty.</p>}
      </section>

      <section className="mt-10">
        <h2 className="font-serif text-2xl font-medium text-stone-900">Request history</h2>
        {loading ? <p className="mt-5 text-sm text-stone-500">Loading requests…</p> : requests.length === 0 ? <p className="mt-5 text-sm text-stone-500">No borrow requests yet.</p> : (
          <div className="mt-5 grid gap-4">{requests.map((request) => <article className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-5" key={request.id}>
            <div><h3 className="font-semibold text-stone-900">{request.bookTitle}</h3><p className="mt-1 text-sm text-stone-500">{request.bookAuthor} · Requested {new Date(request.requestDate).toLocaleDateString()}</p><p className="mt-2 text-sm"><span className="font-medium">{request.status}</span>{request.dueDate && ` · Due ${new Date(request.dueDate).toLocaleDateString()}`}{request.fineAmount > 0 && ` · Fine ${request.fineAmount}`}</p></div>
            {request.status === 'REQUESTED' && <button className="rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50" type="button" onClick={() => cancelRequest(request.id)}>Cancel</button>}
          </article>)}</div>
        )}
      </section>
    </main>
  )
}

export default BorrowRequestsPage

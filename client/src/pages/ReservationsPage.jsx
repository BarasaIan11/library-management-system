import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api.js'
import getErrorMessage from '../utils/getErrorMessage.js'

const badgeClass = 'inline-flex rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-700'

function ReservationsPage() {
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadReservations = useCallback(async () => {
    try {
      const response = await api.get('/reservations/mine')
      setReservations(response.data)
      setError('')
    } catch (loadError) {
      setError(getErrorMessage(loadError))
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => { loadReservations() }, [loadReservations])

  async function cancelReservation(id) {
    try {
      await api.patch(`/reservations/${id}/cancel`)
      await loadReservations()
    } catch (cancelError) {
      setError(getErrorMessage(cancelError))
    }
  }

  function statusText(reservation) {
    switch (reservation.status) {
      case 'WAITING': return `Position #${reservation.position}`
      case 'READY': return 'Ready, request to borrow'
      case 'FULFILLED': return 'Fulfilled'
      case 'CANCELLED': return 'Cancelled'
      default: return reservation.status
    }
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-800">Your place in line</p>
      <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight text-stone-900">My reservations</h1>
      <p className="mt-3 text-sm text-stone-600">Reservations are served in the order patrons joined the waitlist.</p>
      {error && <p className="mt-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-800" role="alert">{error}</p>}
      {loading ? <p className="mt-8 text-sm text-stone-500" role="status">Loading reservations…</p> : reservations.length === 0 ? (
        <section className="mt-8 rounded-2xl border border-dashed border-stone-300 bg-white p-10 text-center"><h2 className="font-serif text-xl text-stone-800">No reservations yet</h2><p className="mt-2 text-sm text-stone-500">Join the waitlist from an unavailable book’s detail page.</p><Link className="mt-4 inline-flex text-sm font-semibold text-emerald-900 underline underline-offset-4" to="/">Browse the catalog</Link></section>
      ) : (
        <div className="mt-8 grid gap-4">{reservations.map((reservation) => <article key={reservation.id} className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="min-w-0"><Link className="font-serif text-xl font-medium text-stone-900 hover:text-emerald-900" to={`/books/${reservation.book.id}`}>{reservation.book.title}</Link><p className="mt-1 text-sm text-stone-500">{reservation.book.author}</p><p className="mt-3"><span className={badgeClass}>{statusText(reservation)}</span></p>
            {reservation.status === 'READY' && <p className="mt-3 max-w-xl text-sm leading-6 text-stone-600">A copy is being held for you. Add this book to your reading list, then submit a borrow request from the <Link className="font-semibold text-emerald-900 underline underline-offset-4" to="/borrow-requests">Borrow Requests</Link> page.</p>}
            {reservation.readyAt && <p className="mt-2 text-xs text-stone-500">Ready since {new Date(reservation.readyAt).toLocaleString()}</p>}
          </div>
          {['WAITING', 'READY'].includes(reservation.status) && <button className="rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 transition hover:bg-stone-50" type="button" onClick={() => cancelReservation(reservation.id)}>Cancel reservation</button>}
        </article>)}</div>
      )}
    </main>
  )
}

export default ReservationsPage

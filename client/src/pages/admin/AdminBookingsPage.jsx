import { useCallback, useEffect, useState } from 'react'
import api from '../../api.js'
import getErrorMessage from '../../utils/getErrorMessage.js'

const inputClass = 'h-10 rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-800'

function AdminBookingsPage() {
  const [spaces, setSpaces] = useState([])
  const [date, setDate] = useState('')
  const [spaceId, setSpaceId] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [result, setResult] = useState({ data: [], meta: { total: 0, totalPages: 0 } })
  const [error, setError] = useState('')

  useEffect(() => { api.get('/spaces').then((response) => setSpaces(response.data)).catch((loadError) => setError(getErrorMessage(loadError))) }, [])
  const load = useCallback(async () => {
    try {
      const response = await api.get('/bookings', { params: { date: date || undefined, spaceId: spaceId || undefined, status: status || undefined, page, limit: 10 } })
      setResult(response.data)
      setError('')
    } catch (loadError) { setError(getErrorMessage(loadError)) }
  }, [date, spaceId, status, page])
  useEffect(() => { load() }, [load])

  async function cancel(id) {
    try { await api.patch(`/bookings/${id}/cancel`); await load() }
    catch (cancelError) { setError(getErrorMessage(cancelError)) }
  }
  function updateFilter(setter) { return (event) => { setter(event.target.value); setPage(1) } }

  return <main className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
    <p className="text-xs font-semibold uppercase tracking-widest text-emerald-800">Librarian</p><h1 className="mt-2 font-serif text-3xl text-stone-900">Space bookings</h1>
    <div className="mt-6 flex flex-wrap gap-3"><label className="text-sm font-medium text-stone-700">Date <input className={`${inputClass} ml-2`} type="date" value={date} onChange={updateFilter(setDate)} /></label><label className="text-sm font-medium text-stone-700">Space <select className={`${inputClass} ml-2`} value={spaceId} onChange={updateFilter(setSpaceId)}><option value="">All spaces</option>{spaces.map((space) => <option key={space.id} value={space.id}>{space.name}</option>)}</select></label><label className="text-sm font-medium text-stone-700">Status <select className={`${inputClass} ml-2`} value={status} onChange={updateFilter(setStatus)}><option value="">All statuses</option><option value="CONFIRMED">CONFIRMED</option><option value="CANCELLED">CANCELLED</option></select></label></div>
    {error && <p className="mt-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-800" role="alert">{error}</p>}
    <div className="mt-6 overflow-x-auto rounded-2xl border border-stone-200 bg-white"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-500"><tr><th className="p-4">Date / time</th><th className="p-4">Space</th><th className="p-4">Patron</th><th className="p-4">Status</th><th className="p-4">Action</th></tr></thead><tbody className="divide-y divide-stone-100">{result.data.map((booking) => <tr key={booking.id}><td className="p-4">{new Date(`${String(booking.date).slice(0, 10)}T00:00:00`).toLocaleDateString()}<p className="mt-1 text-xs text-stone-500">{booking.startTime}–{booking.endTime}</p></td><td className="p-4 font-medium">{booking.space.name} <span className="text-xs text-stone-500">({booking.space.seats} seats)</span></td><td className="p-4">{booking.user.name}<p className="mt-1 text-xs text-stone-500">{booking.user.email}</p></td><td className="p-4">{booking.status}</td><td className="p-4">{booking.status === 'CONFIRMED' && <button className="rounded-full border border-stone-300 px-3 py-1.5 text-xs font-semibold hover:bg-stone-50" type="button" onClick={() => cancel(booking.id)}>Cancel booking</button>}</td></tr>)}</tbody></table>{result.data.length === 0 && <p className="p-8 text-center text-sm text-stone-500">No bookings match these filters.</p>}</div>
    <div className="mt-5 flex items-center justify-between text-sm text-stone-600"><span>{result.meta.total} bookings</span><div className="flex gap-2"><button className="rounded-full border px-4 py-2 disabled:opacity-40" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button><span className="px-2 py-2">Page {page} of {Math.max(1, result.meta.totalPages)}</span><button className="rounded-full border px-4 py-2 disabled:opacity-40" disabled={page >= result.meta.totalPages} onClick={() => setPage((value) => value + 1)}>Next</button></div></div>
  </main>
}

export default AdminBookingsPage

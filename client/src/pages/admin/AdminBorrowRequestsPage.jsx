import { useCallback, useEffect, useState } from 'react'
import api from '../../api.js'
import getErrorMessage from '../../utils/getErrorMessage.js'

const STATUSES = ['REQUESTED', 'APPROVED', 'BORROWED', 'RETURNED', 'OVERDUE', 'CANCELLED']
const NEXT = { REQUESTED: ['APPROVED', 'CANCELLED'], APPROVED: ['BORROWED', 'CANCELLED'], BORROWED: ['RETURNED', 'OVERDUE'], OVERDUE: ['RETURNED'] }
const inputClass = 'h-10 rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-800'

function AdminBorrowRequestsPage() {
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [result, setResult] = useState({ data: [], meta: { total: 0, totalPages: 0 } })
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)

  const load = useCallback(async () => {
    try {
      const response = await api.get('/borrow-requests', { params: { status: status || undefined, page, limit: 10 } })
      setResult(response.data)
      setError('')
    } catch (loadError) { setError(getErrorMessage(loadError)) }
  }, [status, page])
  useEffect(() => { load() }, [load])

  async function transition(id, nextStatus) {
    setBusyId(id)
    try { await api.patch(`/borrow-requests/${id}`, { status: nextStatus }); await load() }
    catch (updateError) { setError(getErrorMessage(updateError)) }
    finally { setBusyId(null) }
  }

  return <main className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-widest text-emerald-800">Librarian</p><h1 className="mt-2 font-serif text-3xl text-stone-900">Borrow requests</h1></div><label className="text-sm font-medium text-stone-700">Status <select className={`${inputClass} ml-2`} value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }}><option value="">All statuses</option>{STATUSES.map((value) => <option key={value}>{value}</option>)}</select></label></div>
    {error && <p className="mt-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-800" role="alert">{error}</p>}
    <div className="mt-6 overflow-x-auto rounded-2xl border border-stone-200 bg-white"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-500"><tr><th className="p-4">Patron</th><th className="p-4">Book</th><th className="p-4">Requested</th><th className="p-4">Due / returned</th><th className="p-4">Fine</th><th className="p-4">Status / actions</th></tr></thead><tbody className="divide-y divide-stone-100">{result.data.map((request) => <tr key={request.id} className="align-top"><td className="p-4"><p className="font-semibold text-stone-800">{request.user.name}</p><p className="mt-1 text-xs text-stone-500">{request.user.email}</p></td><td className="p-4"><p className="font-medium text-stone-800">{request.bookTitle}</p><p className="mt-1 text-xs text-stone-500">{request.bookAuthor}</p></td><td className="p-4">{new Date(request.requestDate).toLocaleDateString()}</td><td className="p-4">{request.dueDate ? new Date(request.dueDate).toLocaleDateString() : '—'}{request.returnDate && <p className="mt-1 text-xs text-stone-500">Returned {new Date(request.returnDate).toLocaleDateString()}</p>}</td><td className="p-4">{request.fineAmount}</td><td className="p-4"><span className="font-semibold">{request.status}</span><div className="mt-2 flex flex-wrap gap-2">{(NEXT[request.status] || []).map((next) => <button key={next} className="rounded-full border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50" type="button" disabled={busyId === request.id} onClick={() => transition(request.id, next)}>{next}</button>)}</div></td></tr>)}</tbody></table>{result.data.length === 0 && <p className="p-8 text-center text-sm text-stone-500">No borrow requests match this filter.</p>}</div>
    <div className="mt-5 flex items-center justify-between text-sm text-stone-600"><span>{result.meta.total} requests</span><div className="flex gap-2"><button className="rounded-full border px-4 py-2 disabled:opacity-40" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button><span className="px-2 py-2">Page {page} of {Math.max(1, result.meta.totalPages)}</span><button className="rounded-full border px-4 py-2 disabled:opacity-40" disabled={page >= result.meta.totalPages} onClick={() => setPage((value) => value + 1)}>Next</button></div></div>
  </main>
}

export default AdminBorrowRequestsPage

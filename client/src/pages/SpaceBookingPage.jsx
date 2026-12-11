import { useCallback, useEffect, useState } from 'react'
import api from '../api.js'
import getErrorMessage from '../utils/getErrorMessage.js'

const EMPTY_FORM = { spaceId: '', date: '', startTime: '', endTime: '' }
const fieldClass = 'h-12 w-full rounded-xl border border-stone-300 bg-white px-4 text-sm text-stone-800 outline-none focus:border-emerald-800 focus:ring-4 focus:ring-emerald-900/5'

function localDateString() {
  const now = new Date()
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
  return now.toISOString().slice(0, 10)
}

function formatDate(date) {
  return new Date(`${String(date).slice(0, 10)}T00:00:00`).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
}

function SpaceBookingPage() {
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [spaces, setSpaces] = useState([])
  const [bookings, setBookings] = useState([])
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const today = localDateString()

  const loadPage = useCallback(async () => {
    try {
      const [spaceResponse, bookingResponse] = await Promise.all([api.get('/spaces'), api.get('/bookings/mine')])
      setSpaces(spaceResponse.data)
      setBookings(bookingResponse.data)
    } catch (error) {
      setErrors((current) => ({ ...current, form: getErrorMessage(error) }))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadPage() }, [loadPage])

  function handleChange(event) {
    setFormData((current) => ({ ...current, [event.target.name]: event.target.value }))
    setErrors((current) => ({ ...current, [event.target.name]: '', form: '' }))
    setNotice('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}
    if (!formData.spaceId) nextErrors.spaceId = 'Choose a study space.'
    if (!formData.date) nextErrors.date = 'Choose a date.'
    if (!formData.startTime) nextErrors.startTime = 'Choose a start time.'
    if (!formData.endTime) nextErrors.endTime = 'Choose an end time.'
    if (formData.date && formData.date < today) nextErrors.date = 'The booking date cannot be in the past.'
    if (formData.startTime && formData.endTime && formData.endTime <= formData.startTime) nextErrors.endTime = 'End time must be after the start time.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    setSubmitting(true)
    try {
      const response = await api.post('/bookings', { ...formData, spaceId: Number(formData.spaceId) })
      setNotice(`Booking confirmed for ${response.data.space.name} on ${formatDate(response.data.date)}.`)
      setFormData(EMPTY_FORM)
      await loadPage()
    } catch (error) {
      setErrors({ form: getErrorMessage(error) })
    } finally {
      setSubmitting(false)
    }
  }

  async function cancelBooking(id) {
    try {
      await api.patch(`/bookings/${id}/cancel`)
      await loadPage()
    } catch (error) {
      setErrors((current) => ({ ...current, form: getErrorMessage(error) }))
    }
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-12 sm:px-8">
      <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
        <div className="pt-2"><p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-800">A little room to focus</p><h1 className="mt-3 font-serif text-4xl font-medium leading-tight tracking-tight text-stone-950 sm:text-5xl">Find your place to read, think, and make.</h1><p className="mt-5 max-w-md text-sm leading-7 text-stone-600">Choose a space and time. Confirmed bookings appear in your schedule below.</p></div>
        <section className="rounded-[1.75rem] border border-stone-200 bg-white p-5 shadow-xl shadow-stone-900/[0.04] sm:p-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-800">Plan a visit</p><h2 className="mt-2 font-serif text-2xl font-medium text-stone-950">Book a study space</h2>
          {errors.form && <p className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-800" role="alert">{errors.form}</p>}
          {notice && <p className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900" role="status">{notice}</p>}
          <form className="mt-7 space-y-5" onSubmit={handleSubmit} noValidate>
            <div><label className="mb-2 block text-sm font-semibold text-stone-700" htmlFor="space-id">Study space</label><select className={fieldClass} id="space-id" name="spaceId" value={formData.spaceId} onChange={handleChange}><option value="">Select a study space</option>{spaces.map((space) => <option key={space.id} value={space.id}>{space.name} · {space.seats} {space.seats === 1 ? 'seat' : 'seats'}</option>)}</select>{errors.spaceId && <p className="mt-1.5 text-xs text-rose-700">{errors.spaceId}</p>}</div>
            <div><label className="mb-2 block text-sm font-semibold text-stone-700" htmlFor="booking-date">Date</label><input className={fieldClass} id="booking-date" name="date" type="date" min={today} value={formData.date} onChange={handleChange} />{errors.date && <p className="mt-1.5 text-xs text-rose-700">{errors.date}</p>}</div>
            <div className="grid gap-4 sm:grid-cols-2"><div><label className="mb-2 block text-sm font-semibold text-stone-700" htmlFor="start-time">Start time</label><input className={fieldClass} id="start-time" name="startTime" type="time" value={formData.startTime} onChange={handleChange} />{errors.startTime && <p className="mt-1.5 text-xs text-rose-700">{errors.startTime}</p>}</div><div><label className="mb-2 block text-sm font-semibold text-stone-700" htmlFor="end-time">End time</label><input className={fieldClass} id="end-time" name="endTime" type="time" value={formData.endTime} onChange={handleChange} />{errors.endTime && <p className="mt-1.5 text-xs text-rose-700">{errors.endTime}</p>}</div></div>
            <button className="inline-flex h-12 w-full items-center justify-center rounded-full bg-emerald-950 px-5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-50" type="submit" disabled={submitting || loading}>{submitting ? 'Booking…' : 'Confirm booking'}</button>
          </form>
        </section>
      </div>
      <section className="mx-auto mt-12 max-w-5xl"><h2 className="font-serif text-2xl font-medium text-stone-900">My bookings</h2>{loading ? <p className="mt-4 text-sm text-stone-500">Loading bookings…</p> : bookings.length === 0 ? <p className="mt-4 text-sm text-stone-500">No bookings yet.</p> : <div className="mt-5 grid gap-3">{bookings.map((booking) => <article className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-5" key={booking.id}><div><h3 className="font-semibold text-stone-900">{booking.space.name}</h3><p className="mt-1 text-sm text-stone-600">{formatDate(booking.date)} · {booking.startTime}–{booking.endTime}</p><p className="mt-1 text-xs font-semibold uppercase tracking-wide text-stone-500">{booking.status}</p></div>{booking.status === 'CONFIRMED' && <button className="rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-50" type="button" onClick={() => cancelBooking(booking.id)}>Cancel</button>}</article>)}</div>}</section>
    </main>
  )
}

export default SpaceBookingPage

import { useState } from 'react'
import spaces from '../data/spaces.js'

const EMPTY_FORM = { spaceId: '', date: '', startTime: '', endTime: '' }

function localDateString() {
  const now = new Date()
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
  return now.toISOString().slice(0, 10)
}

function formatDate(date) {
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

function SpaceBookingPage() {
  const [formData, setFormData] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [booking, setBooking] = useState(null)
  const today = localDateString()

  function handleChange(event) {
    setFormData((current) => ({ ...current, [event.target.name]: event.target.value }))
    setErrors((current) => ({ ...current, [event.target.name]: '' }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}

    if (!formData.spaceId) nextErrors.spaceId = 'Choose a study space.'
    if (!formData.date) nextErrors.date = 'Choose a date.'
    if (!formData.startTime) nextErrors.startTime = 'Choose a start time.'
    if (!formData.endTime) nextErrors.endTime = 'Choose an end time.'
    if (formData.date && formData.date < today) nextErrors.date = 'The booking date cannot be in the past.'
    if (formData.startTime && formData.endTime && formData.endTime <= formData.startTime) {
      nextErrors.endTime = 'End time must be after the start time.'
    }

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const selectedSpace = spaces.find((space) => space.id === formData.spaceId)
    setBooking({ ...formData, spaceName: selectedSpace.name })
    // A future POST /bookings call will submit this validated booking to the API.
  }

  function makeAnotherBooking() {
    setFormData(EMPTY_FORM)
    setErrors({})
    setBooking(null)
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-12 sm:px-8">
      <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
        <div className="pt-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-800">A little room to focus</p>
          <h1 className="mt-3 font-serif text-4xl font-medium leading-tight tracking-tight text-stone-950 sm:text-5xl">Find your place to read, think, and make.</h1>
          <p className="mt-5 max-w-md text-sm leading-7 text-stone-600">Choose a space and a time that works for you. We’ll hold the details here while booking requests are being connected.</p>
          <div className="mt-8 hidden rounded-2xl border border-emerald-900/10 bg-[#e8eee7] p-5 sm:block">
            <p className="font-serif text-lg font-medium text-emerald-950">A space for every kind of day</p>
            <p className="mt-1.5 text-sm leading-6 text-emerald-950/70">Settle into a quiet corner or bring your group together around a table.</p>
          </div>
        </div>

        <section className="rounded-[1.75rem] border border-stone-200 bg-white p-5 shadow-xl shadow-stone-900/[0.04] sm:p-8">
          {booking ? (
            <div className="py-3" role="status">
              <span className="grid size-12 place-items-center rounded-full bg-emerald-50 text-emerald-900">
                <svg className="size-5" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m4 10.5 4 4 8-9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
              <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-800">Request ready</p>
              <h2 className="mt-2 font-serif text-2xl font-medium text-stone-950">Your study time</h2>
              <div className="mt-6 space-y-4 rounded-xl bg-stone-50 p-4 text-sm">
                <div><p className="text-xs font-medium uppercase tracking-wider text-stone-400">Space</p><p className="mt-1 font-semibold text-stone-800">{booking.spaceName}</p></div>
                <div><p className="text-xs font-medium uppercase tracking-wider text-stone-400">Date</p><p className="mt-1 font-semibold text-stone-800">{formatDate(booking.date)}</p></div>
                <div><p className="text-xs font-medium uppercase tracking-wider text-stone-400">Time</p><p className="mt-1 font-semibold text-stone-800">{booking.startTime}–{booking.endTime}</p></div>
              </div>
              <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">Booking requests will be saved once the server is connected.</p>
              <button className="mt-6 h-11 rounded-full bg-emerald-950 px-5 text-sm font-semibold text-white transition hover:bg-emerald-800" type="button" onClick={makeAnotherBooking}>Make another booking</button>
            </div>
          ) : (
            <>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-800">Plan a visit</p>
              <h2 className="mt-2 font-serif text-2xl font-medium text-stone-950">Book a study space</h2>
              <form className="mt-7 space-y-5" onSubmit={handleSubmit} noValidate>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-stone-700" htmlFor="space-id">Study space</label>
                  <select className="h-12 w-full rounded-xl border border-stone-300 bg-white px-4 text-sm text-stone-800 outline-none focus:border-emerald-800 focus:ring-4 focus:ring-emerald-900/5" id="space-id" name="spaceId" value={formData.spaceId} onChange={handleChange}>
                    <option value="">Select a study space</option>
                    {spaces.map((space) => <option key={space.id} value={space.id}>{space.name} · {space.seats} {space.seats === 1 ? 'seat' : 'seats'}</option>)}
                  </select>
                  {errors.spaceId && <p className="mt-1.5 text-xs text-rose-700" role="alert">{errors.spaceId}</p>}
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-stone-700" htmlFor="booking-date">Date</label>
                  <input className="h-12 w-full rounded-xl border border-stone-300 bg-white px-4 text-sm text-stone-800 outline-none focus:border-emerald-800 focus:ring-4 focus:ring-emerald-900/5" id="booking-date" name="date" type="date" min={today} value={formData.date} onChange={handleChange} />
                  {errors.date && <p className="mt-1.5 text-xs text-rose-700" role="alert">{errors.date}</p>}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-stone-700" htmlFor="start-time">Start time</label>
                    <input className="h-12 w-full rounded-xl border border-stone-300 bg-white px-4 text-sm text-stone-800 outline-none focus:border-emerald-800 focus:ring-4 focus:ring-emerald-900/5" id="start-time" name="startTime" type="time" value={formData.startTime} onChange={handleChange} />
                    {errors.startTime && <p className="mt-1.5 text-xs text-rose-700" role="alert">{errors.startTime}</p>}
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-stone-700" htmlFor="end-time">End time</label>
                    <input className="h-12 w-full rounded-xl border border-stone-300 bg-white px-4 text-sm text-stone-800 outline-none focus:border-emerald-800 focus:ring-4 focus:ring-emerald-900/5" id="end-time" name="endTime" type="time" value={formData.endTime} onChange={handleChange} />
                    {errors.endTime && <p className="mt-1.5 text-xs text-rose-700" role="alert">{errors.endTime}</p>}
                  </div>
                </div>
                <button className="inline-flex h-12 w-full items-center justify-center rounded-full bg-emerald-950 px-5 text-sm font-semibold text-white transition hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-950" type="submit">Review booking request</button>
              </form>
            </>
          )}
        </section>
      </div>
    </main>
  )
}

export default SpaceBookingPage

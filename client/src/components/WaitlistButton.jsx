import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import api from '../api.js'
import getErrorMessage from '../utils/getErrorMessage.js'

function WaitlistButton({ book }) {
  const { isAuthenticated } = useAuth()
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  if (book.availableCopies !== 0) return null

  async function joinWaitlist() {
    setSubmitting(true)
    setMessage('')
    setError('')
    try {
      const response = await api.post('/reservations', { bookId: book.id })
      setMessage(`You joined the waitlist${response.data.position ? ` at position #${response.data.position}` : ''}.`)
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mt-3">
      {isAuthenticated ? (
        <button className="rounded-full border border-emerald-900 px-4 py-2 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-50 disabled:opacity-50" type="button" disabled={submitting} onClick={joinWaitlist}>
          {submitting ? 'Joining…' : 'Join the waitlist'}
        </button>
      ) : (
        <Link className="text-sm font-semibold text-emerald-900 underline underline-offset-4" to="/login">Log in to join the waitlist</Link>
      )}
      {message && <p className="mt-2 text-sm text-emerald-800" role="status">{message}</p>}
      {error && <p className="mt-2 text-sm text-rose-700" role="alert">{error}</p>}
    </div>
  )
}

export default WaitlistButton

import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import getErrorMessage from '../utils/getErrorMessage.js'

function LoginPage() {
  const [formData, setFormData] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { isAuthenticated, login } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  if (isAuthenticated) return <Navigate to="/" replace />

  function handleChange(event) {
    setFormData((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      await login(formData.email, formData.password)
      navigate(location.state?.from?.pathname || '/', { replace: true })
    } catch (loginError) {
      setError(getErrorMessage(loginError))
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-[calc(100vh-76px)] w-full max-w-7xl items-center justify-center px-5 py-12 sm:px-8">
      <section className="w-full max-w-md rounded-[1.75rem] border border-stone-200 bg-white p-6 shadow-xl shadow-stone-900/[0.04] sm:p-9">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-800">Welcome back</p>
        <h1 className="mt-3 font-serif text-3xl font-medium tracking-tight text-stone-950">Sign in to your account</h1>
        <p className="mt-2 text-sm leading-6 text-stone-500">Pick up where you left off and find your next read.</p>

        {error && <p className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-800" role="alert">{error}</p>}

        <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
          <div>
            <label className="mb-2 block text-sm font-semibold text-stone-700" htmlFor="login-email">Email address</label>
            <input
              className="h-12 w-full rounded-xl border border-stone-300 bg-white px-4 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-emerald-800 focus:ring-4 focus:ring-emerald-900/5"
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-semibold text-stone-700" htmlFor="login-password">Password</label>
            <input
              className="h-12 w-full rounded-xl border border-stone-300 bg-white px-4 text-sm text-stone-900 outline-none transition placeholder:text-stone-400 focus:border-emerald-800 focus:ring-4 focus:ring-emerald-900/5"
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>
          <button
            className="inline-flex h-12 w-full items-center justify-center rounded-full bg-emerald-950 px-5 text-sm font-semibold text-white transition hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-950 disabled:cursor-wait disabled:opacity-60"
            type="submit"
            disabled={loading}
          >
            {loading ? 'Logging in...' : 'Log in'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-stone-500">
          New to the library? <Link className="font-semibold text-emerald-900 underline underline-offset-4" to="/register">Create an account</Link>
        </p>
      </section>
    </main>
  )
}

export default LoginPage

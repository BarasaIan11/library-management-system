import { useEffect, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useReadingList } from '../context/ReadingListContext.jsx'

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { isAuthenticated, isLibrarian, user, logout } = useAuth()
  const { count, mergeNotice, dismissMergeNotice } = useReadingList()
  const navigate = useNavigate()

  useEffect(() => {
    if (mergeNotice < 1) return undefined
    const timer = window.setTimeout(dismissMergeNotice, 7000)
    return () => window.clearTimeout(timer)
  }, [mergeNotice, dismissMergeNotice])

  const linkClass = ({ isActive }) => `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-emerald-50 text-emerald-950' : 'text-stone-600 hover:bg-stone-100 hover:text-stone-950'
  }`

  function handleLogout() {
    logout()
    setMenuOpen(false)
    navigate('/')
  }

  return (
    <header className="relative z-20 border-b border-stone-200/80 bg-[#fbfcf9]">
      <div className="mx-auto flex min-h-[76px] max-w-7xl flex-wrap items-center justify-between px-5 py-3 sm:px-8">
        <Link className="group inline-flex items-center gap-3" to="/" onClick={() => setMenuOpen(false)} aria-label="The Reading Room home">
          <span className="grid size-10 place-items-center rounded-xl bg-emerald-900 text-white shadow-sm shadow-emerald-950/10 transition group-hover:bg-emerald-800">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
              <path d="M4.5 5.75c2.7-.9 5.2-.5 7.5 1.2v12c-2.3-1.7-4.8-2.1-7.5-1.2v-12Zm15 0c-2.7-.9-5.2-.5-7.5 1.2v12c2.3-1.7 4.8-2.1 7.5-1.2v-12Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
              <path d="M12 7v12" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-stone-900">The Reading Room</span>
        </Link>

        <button
          className="grid size-10 place-items-center rounded-xl border border-stone-200 text-stone-700 transition hover:bg-stone-100 md:hidden"
          type="button"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? (
            <svg className="size-5" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
          ) : (
            <svg className="size-5" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3.5 6h13m-13 4h13m-13 4h13" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
          )}
        </button>

        <div id="primary-navigation" className={`${menuOpen ? 'block' : 'hidden'} w-full pt-4 md:block md:w-auto md:pt-0`}>
          <nav className="flex flex-col gap-1 border-t border-stone-200 pt-3 md:flex-row md:items-center md:gap-1 md:border-0 md:pt-0" aria-label="Main navigation">
            <NavLink className={linkClass} to="/" onClick={() => setMenuOpen(false)}>Catalog</NavLink>
            <NavLink className={linkClass} to="/reading-list" onClick={() => setMenuOpen(false)}>
              Reading List
              {count > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-emerald-900 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">{count}</span>}
            </NavLink>
            <NavLink className={linkClass} to="/spaces/book" onClick={() => setMenuOpen(false)}>Book a Space</NavLink>
            {isAuthenticated && <NavLink className={linkClass} to="/borrow-requests" onClick={() => setMenuOpen(false)}>Borrow Requests</NavLink>}
            {isAuthenticated && <NavLink className={linkClass} to="/reservations" onClick={() => setMenuOpen(false)}>Reservations</NavLink>}
            {isLibrarian && <NavLink className={linkClass} to="/admin/borrow-requests" onClick={() => setMenuOpen(false)}>Admin Borrows</NavLink>}
            {isLibrarian && <NavLink className={linkClass} to="/admin/bookings" onClick={() => setMenuOpen(false)}>Admin Bookings</NavLink>}
            <span className="my-2 border-t border-stone-200 md:mx-2 md:my-0 md:h-6 md:border-l md:border-t-0" aria-hidden="true" />
            {isAuthenticated ? (
              <div className="flex flex-col gap-2 pt-1 md:flex-row md:items-center md:gap-3 md:pt-0">
                <span className="truncate px-3 py-2 text-sm font-medium text-stone-600">{user.name}</span>
                <button className="rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-700 transition hover:border-stone-500 hover:bg-white" type="button" onClick={handleLogout}>
                  Log out
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2 pt-1 sm:flex-row md:pt-0">
                <NavLink className={linkClass} to="/login" onClick={() => setMenuOpen(false)}>Log in</NavLink>
                <NavLink className="inline-flex items-center justify-center rounded-full bg-emerald-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800" to="/register" onClick={() => setMenuOpen(false)}>
                  Create account
                </NavLink>
              </div>
            )}
          </nav>
        </div>
      </div>
      {mergeNotice > 0 && (
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 pb-3 sm:px-8" role="status">
          <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-950">
            {mergeNotice} {mergeNotice === 1 ? 'book' : 'books'} from your guest list {mergeNotice === 1 ? 'was' : 'were'} added.
          </p>
          <button className="rounded-lg px-2 py-1 text-xs font-semibold text-emerald-900 underline underline-offset-2" type="button" onClick={dismissMergeNotice}>
            Dismiss
          </button>
        </div>
      )}
    </header>
  )
}

export default Navbar

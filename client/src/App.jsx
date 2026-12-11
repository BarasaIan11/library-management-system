import { Link, Route, Routes } from 'react-router-dom'
import BookDetail from './pages/BookDetail.jsx'
import HomePage from './pages/HomePage.jsx'

function NotFound() {
  return (
    <section className="mx-auto max-w-7xl px-5 py-24 text-center sm:px-8">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-800">404</p>
      <h1 className="mt-4 text-4xl font-semibold tracking-tight text-stone-900">Page not found</h1>
      <Link className="mt-6 inline-flex text-sm font-semibold text-emerald-800 underline underline-offset-4" to="/">
        Return to the catalog
      </Link>
    </section>
  )
}

function App() {
  return (
    <div className="min-h-screen bg-[#f6f7f4] text-stone-800">
      <header className="border-b border-stone-200/80 bg-[#fbfcf9]">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between px-5 sm:px-8">
          <Link className="group inline-flex items-center gap-3" to="/" aria-label="The Reading Room home">
            <span className="grid size-10 place-items-center rounded-xl bg-emerald-900 text-white shadow-sm shadow-emerald-950/10 transition group-hover:bg-emerald-800">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="size-5">
                <path d="M4.5 5.75c2.7-.9 5.2-.5 7.5 1.2v12c-2.3-1.7-4.8-2.1-7.5-1.2v-12Zm15 0c-2.7-.9-5.2-.5-7.5 1.2v12c2.3-1.7 4.8-2.1 7.5-1.2v-12Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
                <path d="M12 7v12" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </span>
            <span className="text-[15px] font-semibold tracking-tight text-stone-900">The Reading Room</span>
          </Link>
          <span className="hidden text-xs font-medium uppercase tracking-[0.16em] text-stone-500 sm:block">A neighborhood library</span>
        </div>
      </header>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/books/:id" element={<BookDetail />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  )
}

export default App

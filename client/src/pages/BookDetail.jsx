import { Link } from 'react-router-dom'

function BookDetail() {
  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-12 sm:px-8">
      <Link className="text-sm font-semibold text-emerald-800 underline underline-offset-4" to="/">
        Back to catalog
      </Link>
    </main>
  )
}

export default BookDetail

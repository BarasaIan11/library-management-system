import { Link } from 'react-router-dom'
import BookCover from '../components/BookCover.jsx'
import { useReadingList } from '../context/ReadingListContext.jsx'

function ReadingListPage() {
  const { readingList, removeBook, clearList } = useReadingList()

  function confirmClear() {
    if (window.confirm('Clear every book from your reading list?')) {
      clearList()
    }
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-12 sm:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-800">Keep for later</p>
          <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight text-stone-900">Your reading list</h1>
          <p className="mt-2 text-sm text-stone-500">{readingList.length} {readingList.length === 1 ? 'book' : 'books'} saved</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Link className="inline-flex min-h-10 items-center rounded-full bg-emerald-950 px-4 text-sm font-semibold text-white transition hover:bg-emerald-800" to="/borrow-requests">
            Request to borrow
          </Link>
          {readingList.length > 0 && (
            <button className="min-h-10 rounded-full border border-stone-300 px-4 text-sm font-semibold text-stone-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-800" type="button" onClick={confirmClear}>
              Clear list
            </button>
          )}
        </div>
      </div>

      {readingList.length === 0 ? (
        <section className="mt-9 rounded-2xl border border-dashed border-stone-300 bg-white/70 px-6 py-16 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-stone-100 text-2xl text-stone-500" aria-hidden="true">♡</span>
          <h2 className="mt-4 font-serif text-xl font-semibold text-stone-900">Your reading list is empty</h2>
          <p className="mt-2 text-sm leading-6 text-stone-500">Save a few books while you browse and they’ll be waiting here.</p>
          <Link className="mt-5 inline-flex text-sm font-semibold text-emerald-900 underline underline-offset-4" to="/">Explore the catalog</Link>
        </section>
      ) : (
        <ul className="mt-8 divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white px-4 sm:px-6">
          {readingList.map((book) => (
            <li className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center" key={book.id}>
              <Link className="h-32 w-24 shrink-0 overflow-hidden rounded-lg bg-stone-100 shadow-sm" to={`/books/${book.id}`} aria-label={`View ${book.title}`}>
                <BookCover coverUrl={book.coverUrl} title={book.title} />
              </Link>
              <div className="min-w-0 flex-1">
                <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-900">{book.genre.name}</span>
                <h2 className="mt-2 font-serif text-xl font-semibold text-stone-900">
                  <Link className="transition hover:text-emerald-900" to={`/books/${book.id}`}>{book.title}</Link>
                </h2>
                <p className="mt-1 text-sm text-stone-500">{book.author}</p>
              </div>
              <button className="self-start rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-800 sm:self-center" type="button" onClick={() => removeBook(book.id)}>
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

export default ReadingListPage

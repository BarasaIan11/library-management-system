import { Link } from 'react-router-dom'
import BookCover from './BookCover.jsx'
import AddToListButton from './AddToListButton.jsx'

function BookCard({ book }) {
  const available = book.availableCopies > 0

  return (
    <Link
      to={`/books/${book.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200/90 bg-white p-2.5 shadow-sm shadow-stone-900/[0.025] transition duration-200 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-lg hover:shadow-stone-900/[0.07] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
    >
      <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-stone-100">
        <BookCover coverUrl={book.coverUrl} title={book.title} />
        <span className="absolute left-3 top-3 max-w-[calc(100%-1.5rem)] truncate rounded-full border border-white/60 bg-white/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-950 shadow-sm backdrop-blur">
          {book.genre.name}
        </span>
      </div>
      <div className="flex flex-1 flex-col px-1.5 pb-1 pt-3.5">
        <h2 className="line-clamp-2 min-h-12 font-serif text-lg font-semibold leading-6 tracking-tight text-stone-900 transition group-hover:text-emerald-900">
          {book.title}
        </h2>
        <p className="mt-1 truncate text-sm text-stone-500">{book.author}</p>
        <div className="mt-auto pt-4">
          <div className="flex items-center gap-2 text-xs font-medium">
            {available ? (
              <>
                <span className="size-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                <span className="text-stone-600">{book.availableCopies} of {book.totalCopies} available</span>
              </>
            ) : (
              <>
                <span className="size-1.5 rounded-full bg-stone-400" aria-hidden="true" />
                <span className="text-stone-500">Unavailable</span>
              </>
            )}
          </div>
          <div className="mt-3">
            <AddToListButton book={book} />
          </div>
        </div>
      </div>
    </Link>
  )
}

export default BookCard

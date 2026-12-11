import { useReadingList } from '../context/ReadingListContext.jsx'

function AddToListButton({ book }) {
  const { addBook, isInList, removeBook } = useReadingList()
  const inList = isInList(book.id)

  function handleClick(event) {
    event.preventDefault()
    event.stopPropagation()
    if (inList) {
      removeBook(book.id)
    } else {
      addBook(book)
    }
  }

  return (
    <button
      className={`inline-flex min-h-9 items-center justify-center gap-2 rounded-full px-3.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-900 ${inList ? 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100' : 'border border-stone-300 bg-white text-stone-700 hover:border-emerald-800 hover:text-emerald-900'}`}
      type="button"
      aria-pressed={inList}
      onClick={handleClick}
    >
      {inList ? (
        <>
          <svg className="size-3.5" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m4 10.5 4 4 8-9" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
          In your list - remove
        </>
      ) : (
        <>
          <svg className="size-3.5" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M10 4v12M4 10h12" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
          Add to reading list
        </>
      )}
    </button>
  )
}

export default AddToListButton

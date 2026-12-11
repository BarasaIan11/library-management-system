import { useState } from 'react'
import BookGrid from '../components/BookGrid.jsx'
import GenreFilter from '../components/GenreFilter.jsx'
import SearchBar from '../components/SearchBar.jsx'

function HomePage() {
  const [search, setSearch] = useState('')
  const [genreId, setGenreId] = useState('')
  const [sortValue, setSortValue] = useState('title:asc')
  const [sortBy, order] = sortValue.split(':')

  return (
    <main className="mx-auto w-full max-w-7xl px-5 py-12 sm:px-8">
      <section className="relative isolate overflow-hidden rounded-[2rem] bg-[#e8eee7] px-7 py-9 sm:px-10 sm:py-12 lg:px-14 lg:py-14">
        <div className="absolute -right-16 -top-24 -z-10 size-80 rounded-full border border-emerald-900/10" aria-hidden="true" />
        <div className="absolute -right-4 -top-12 -z-10 size-56 rounded-full border border-emerald-900/10" aria-hidden="true" />
        <div className="grid items-center gap-10 md:grid-cols-[minmax(0,1fr)_270px]">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-emerald-900/70">Find a story to stay with you</p>
            <h1 className="mt-4 max-w-xl font-serif text-4xl font-medium leading-[1.08] tracking-tight text-emerald-950 sm:text-5xl lg:text-[3.5rem]">
              A little more wonder, one page at a time.
            </h1>
            <p className="mt-5 max-w-lg text-sm leading-7 text-emerald-950/70 sm:text-base">
              Explore thoughtful reads across fiction, science, history, and more. Your next favorite is waiting on the shelf.
            </p>
            <a className="mt-7 inline-flex items-center gap-2 rounded-full bg-emerald-950 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-950" href="#catalog">
              Explore the collection
              <svg className="size-4" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M4 10h11m-4.5-4.5L15 10l-4.5 4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </a>
          </div>
          <div className="relative mx-auto hidden h-48 w-60 md:block" aria-hidden="true">
            <div className="absolute bottom-1 left-4 h-40 w-24 -rotate-[12deg] rounded-r-lg rounded-l-sm border border-white/15 bg-[#a85e3d] p-3 text-white shadow-xl shadow-emerald-950/15">
              <span className="block border-t border-white/50 pt-2 font-serif text-[11px] uppercase leading-4 tracking-[0.16em]">The<br />quiet<br />hours</span>
              <span className="absolute bottom-3 left-3 text-[8px] uppercase tracking-widest text-white/70">A collection</span>
            </div>
            <div className="absolute bottom-0 left-[78px] z-10 h-44 w-24 rotate-[2deg] rounded-r-lg rounded-l-sm border border-white/20 bg-[#344b3a] p-3 text-[#f7f2e8] shadow-2xl shadow-emerald-950/20">
              <span className="block border-t border-white/45 pt-2 font-serif text-[11px] uppercase leading-4 tracking-[0.16em]">A field<br />guide to<br />wonder</span>
              <span className="absolute bottom-3 left-3 text-[8px] uppercase tracking-widest text-white/65">Volume 01</span>
            </div>
            <div className="absolute bottom-2 left-[145px] h-36 w-24 rotate-[12deg] rounded-r-lg rounded-l-sm border border-white/20 bg-[#d0a36c] p-3 text-[#45311d] shadow-xl shadow-emerald-950/15">
              <span className="block border-t border-[#45311d]/40 pt-2 font-serif text-[11px] uppercase leading-4 tracking-[0.16em]">Small<br />worlds,<br />wide open</span>
              <span className="absolute bottom-3 left-3 text-[8px] uppercase tracking-widest text-[#45311d]/65">Stories</span>
            </div>
          </div>
        </div>
      </section>

      <section id="catalog" className="scroll-mt-8 pb-16 pt-12 sm:pt-14">
        <div className="mb-6 flex flex-col gap-2 sm:mb-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-800">The shelves</p>
            <h2 className="mt-2 font-serif text-3xl font-medium tracking-tight text-stone-900 sm:text-[2rem]">Browse the collection</h2>
          </div>
          <p className="text-sm text-stone-500">A book for every curious mind.</p>
        </div>

        <div className="mb-7 grid gap-4 rounded-2xl border border-stone-200/80 bg-white/65 p-4 sm:grid-cols-[minmax(0,1fr)_180px_160px] sm:items-end sm:gap-4 sm:p-5">
          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500">
              Search the shelves
            </p>
            <SearchBar onSearch={setSearch} />
          </div>
          <GenreFilter value={genreId} onChange={setGenreId} />
          <div className="min-w-0">
            <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-stone-500" htmlFor="sort-books">
              Sort by
            </label>
            <div className="relative">
              <select
                id="sort-books"
                className="h-12 w-full appearance-none rounded-xl border border-stone-200 bg-white py-2 pl-4 pr-10 text-sm font-medium text-stone-700 shadow-sm shadow-stone-900/[0.02] outline-none transition focus:border-emerald-700 focus:ring-4 focus:ring-emerald-900/5"
                value={sortValue}
                onChange={(event) => setSortValue(event.target.value)}
              >
                <option value="title:asc">Title A-Z</option>
                <option value="title:desc">Title Z-A</option>
                <option value="author:asc">Author A-Z</option>
                <option value="author:desc">Author Z-A</option>
              </select>
              <svg className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-stone-400" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path d="m5.5 7.5 4.5 4.5 4.5-4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>

        <BookGrid genreId={genreId} search={search} sortBy={sortBy} order={order} />
      </section>
    </main>
  )
}

export default HomePage

function BookCardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl border border-stone-200/90 bg-white p-2.5" aria-hidden="true">
      <div className="aspect-[3/4] rounded-xl bg-stone-200" />
      <div className="flex min-h-[118px] flex-col px-1.5 pb-1 pt-3.5">
        <div className="h-5 w-4/5 rounded bg-stone-200" />
        <div className="mt-2 h-4 w-3/5 rounded bg-stone-100" />
        <div className="mt-auto flex items-center gap-2 pt-4">
          <span className="size-1.5 rounded-full bg-stone-300" />
          <span className="h-3 w-32 rounded bg-stone-100" />
        </div>
      </div>
    </div>
  )
}

export default BookCardSkeleton

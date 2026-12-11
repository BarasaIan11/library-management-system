import { useEffect, useState } from 'react'

function BookCover({ coverUrl, title, className = 'h-full w-full' }) {
  const [imageFailed, setImageFailed] = useState(false)

  useEffect(() => {
    setImageFailed(false)
  }, [coverUrl])

  return (
    <div className={className}>
      {coverUrl && !imageFailed ? (
        <img
          src={coverUrl}
          alt={`${title} cover`}
          className="h-full w-full object-cover"
          loading="lazy"
          onError={() => setImageFailed(true)}
        />
      ) : (
        <div className="grid h-full w-full place-items-center bg-gradient-to-br from-stone-100 via-[#f1f0e8] to-emerald-100/70">
          <span className="font-serif text-6xl font-medium text-emerald-950/35" aria-hidden="true">
            {title?.trim().charAt(0).toUpperCase() || 'B'}
          </span>
        </div>
      )}
    </div>
  )
}

export default BookCover

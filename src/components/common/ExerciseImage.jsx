import { useState } from 'react'
import { Dumbbell } from 'lucide-react'
import '../../styles/exercise-image.css'

function ExerciseImage({
  exercise,
  image = exercise?.image,
  name = exercise?.name,
  alt,
  className = '',
  fit = 'cover',
  loading = 'lazy',
}) {
  const [failedImage, setFailedImage] = useState(null)
  const hasImage = Boolean(image) && failedImage !== image
  const description = alt || (name ? `${name} exercise` : 'Exercise image')
  const classNames = [
    'exercise-image',
    hasImage ? '' : 'is-fallback',
    fit === 'contain' ? 'is-contained' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      className={classNames}
      role={hasImage ? undefined : 'img'}
      aria-label={hasImage ? undefined : description}
    >
      {hasImage ? (
        <img
          alt={description}
          decoding="async"
          loading={loading}
          onError={() => setFailedImage(image)}
          src={image}
        />
      ) : (
        <Dumbbell aria-hidden="true" className="exercise-image__fallback-icon" />
      )}
    </div>
  )
}

export default ExerciseImage

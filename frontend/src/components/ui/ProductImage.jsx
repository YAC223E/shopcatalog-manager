import { useState } from 'react'
import clsx from 'clsx'
import { assetUrl } from '../../api/client'
import { CategoryGlyph } from './CategoryGlyph'
import { strings } from '../../lib/strings'

/**
 * Product photo with a graceful, category-aware fallback for missing or
 * broken images.
 */
export function ProductImage({ src, alt, category, className, iconClassName }) {
  const [failedSrc, setFailedSrc] = useState(null)
  const failed = Boolean(src) && failedSrc === src

  if (!src || failed) {
    return (
      <div
        className={clsx(
          'grid shrink-0 place-items-center overflow-hidden bg-[radial-gradient(120%_120%_at_20%_10%,#2a221b_0%,#17120e_70%)] text-faint',
          className,
        )}
        aria-label={alt ? strings.ui.productImagePlaceholder(alt) : undefined}
        role="img"
      >
        <CategoryGlyph
          category={category}
          className={clsx('h-6 w-6', iconClassName)}
          strokeWidth={1.4}
        />
      </div>
    )
  }

  return (
    <img
      src={assetUrl(src)}
      alt={alt || ''}
      loading="lazy"
      onError={() => setFailedSrc(src)}
      className={clsx('shrink-0 object-cover', className)}
    />
  )
}

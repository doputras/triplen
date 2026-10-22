import Image from 'next/image'
import Link from 'next/link'
import { Badge, type BadgeProps } from './Badge'
import { cx } from './cx'
import { Icon } from './Icon'
import { PatternSwatch, type PatternSwatchProps } from './PatternSwatch'
import { PriceTag } from './PriceTag'

export interface ProductCardProps {
  /** Local photo path (4:5 crop). */
  image?: string
  hoverImage?: string
  imagePosition?: string
  imageAlt?: string
  cut?: string
  name: string
  price: number
  compareAt?: number
  badge?: string
  badgeTone?: BadgeProps['tone']
  swatches?: PatternSwatchProps[]
  href?: string
  onWishlist?: () => void
  wishlisted?: boolean
  /** Dims the photo and adds a "Habis" badge unless `badge` is set. */
  soldOut?: boolean
  /** next/image `sizes` for the photo; the default suits a 2 / 3 / 4 column grid. */
  sizes?: string
  className?: string
}

const LINK = 'group flex flex-col gap-3 rounded-md text-inherit no-underline'
const MEDIA = 'absolute inset-0 size-full object-cover'

export function ProductCard({
  image,
  hoverImage,
  imagePosition,
  imageAlt,
  cut,
  name,
  price,
  compareAt,
  badge,
  badgeTone,
  swatches,
  href,
  onWishlist,
  wishlisted,
  soldOut,
  sizes = '(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw',
  className,
}: ProductCardProps) {
  const label = badge ?? (soldOut ? 'Habis' : undefined)
  const body = (
    <>
      <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-oat transition-shadow duration-300 ease-calm group-hover:shadow-lift">
        {image && (
          <Image
            src={image}
            alt={imageAlt ?? name}
            fill
            sizes={sizes}
            className={cx(
              MEDIA,
              'transition-[opacity,transform] duration-300 ease-calm group-hover:scale-[1.02]',
              soldOut && 'opacity-80 saturate-[.4]',
            )}
            style={imagePosition ? { objectPosition: imagePosition } : undefined}
          />
        )}
        {hoverImage && (
          <Image
            src={hoverImage}
            alt=""
            fill
            sizes={sizes}
            className={cx(MEDIA, 'opacity-0 transition-opacity duration-300 ease-calm group-hover:opacity-100')}
          />
        )}
        {label && (
          <div className="absolute top-3 left-3">
            <Badge tone={badgeTone ?? (badge ? 'new' : 'soldout')}>{label}</Badge>
          </div>
        )}
      </div>
      <div className="flex flex-col gap-0.5">
        {cut && <p className="eyebrow m-0 text-ink-muted">{cut}</p>}
        <h3 className="serif m-0 text-product-name font-[450] text-ink">{name}</h3>
        <PriceTag price={price} compareAt={compareAt} showSaving={false} />
      </div>
    </>
  )
  return (
    <article className={cx('relative flex flex-col gap-2', className)}>
      {href ? (
        <Link href={href} className={LINK}>
          {body}
        </Link>
      ) : (
        <div className={LINK}>{body}</div>
      )}
      {swatches && swatches.length > 0 && (
        <div role="group" aria-label="Motif lain" className="flex items-center gap-1">
          {swatches.slice(0, 4).map((s, i) => (
            <PatternSwatch key={i} size={18} {...s} />
          ))}
          {swatches.length > 4 && <span className="ml-1 text-caption text-ink-muted">+{swatches.length - 4}</span>}
        </div>
      )}
      {onWishlist && (
        <button
          type="button"
          aria-pressed={!!wishlisted}
          aria-label="Simpan ke wishlist"
          onClick={onWishlist}
          className={cx(
            'absolute top-2 right-2 inline-flex size-11 items-center justify-center rounded-full bg-linen-raised',
            wishlisted ? 'text-plum' : 'text-ink',
          )}
        >
          <Icon name="heart" size={20} className={wishlisted ? 'fill-current' : undefined} />
        </button>
      )}
    </article>
  )
}

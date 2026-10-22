import { cx } from './cx'

export interface SplitHeadlineProps {
  bold: string
  italic: string
  size?: 'sm' | 'md' | 'lg' | 'social'
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'div' | 'span'
  /** `inverse` for plum-deep grounds. */
  tone?: 'inverse'
  className?: string
}

const SIZE = {
  sm: { box: '', bold: 'text-[24px]', italic: 'text-[24px]' },
  md: { box: '', bold: 'text-[40px]', italic: 'text-[36px]' },
  lg: { box: '', bold: 'text-[64px]', italic: 'text-[58px]' },
  social: { box: 'flex-col items-start', bold: 'text-[150px]', italic: 'ml-16 -mt-2 text-[136px]' },
}

/** The brand's signature: a bold sans word, a Fraunces italic word, and a period in the copy ("Size chart."). */
export function SplitHeadline({ bold, italic, size = 'md', as: Tag = 'h2', tone, className }: SplitHeadlineProps) {
  const s = SIZE[size]
  return (
    <Tag
      className={cx(
        'm-0 inline-flex flex-wrap items-baseline',
        tone === 'inverse' ? 'text-on-plum-deep' : 'text-ink',
        s.box,
        className,
      )}
    >
      <span className={cx('mr-[.2em] font-sans leading-none font-bold tracking-[-.035em]', s.bold)}>{bold}</span>{' '}
      <em className={cx('serif leading-none font-[380] tracking-[-.01em] italic', s.italic)}>{italic}</em>
    </Tag>
  )
}

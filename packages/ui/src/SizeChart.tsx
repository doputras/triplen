import { cx } from './cx'
import { Logo } from './Logo'
import { SplitHeadline } from './SplitHeadline'

export interface SizeChartData {
  title: string
  columns: string[]
  labels: string[]
  rows: (string | number)[][]
}

export const SIZE_CHART_DATA = {
  'short-sleeve': {
    title: 'short sleeve',
    columns: ['Length', 'Chest', 'Shoulder', 'Sleeve'],
    labels: ['Panjang', 'Dada', 'Bahu', 'Lengan'],
    rows: [
      ['S', 64, 100, 39, 22.5],
      ['M', 66, 104, 39, 22.5],
      ['L', 68, 108, 40, 23],
      ['XL', 70, 112, 42, 24],
      ['XXL', 74, 130, 48, 26],
    ],
  },
  'long-pants': {
    title: 'long pants',
    columns: ['Length', 'Waist', 'Hip', 'Thigh'],
    labels: ['Panjang', 'Pinggang', 'Pinggul', 'Paha'],
    rows: [
      ['S', 94, 76, 100, 56],
      ['M', 96, 76, 106, 60],
      ['L', 98, 76, 110, 64],
      ['XL', 98, 80, 112, 72],
      ['XXL', 104, 80, 140, 72],
    ],
  },
} satisfies Record<string, SizeChartData>

export interface SizeChartProps {
  garment?: 'short-sleeve' | 'long-pants'
  /** Size row to tint, e.g. the size the customer picked. */
  highlight?: string
  data?: SizeChartData
  className?: string
}

function GarmentDrawing({ kind }: { kind: 'short-sleeve' | 'long-pants' }) {
  const svg = 'h-40 w-35 max-[560px]:h-18 max-[560px]:w-16'
  if (kind === 'long-pants') {
    return (
      <svg className={svg} viewBox="0 0 120 200" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden="true">
        <path d="M22 14h76l8 168H72L60 52 48 182H14z" />
        <path d="M22 26h76M14 170h34M72 170h34" />
        <path d="M56 26c-2 10-6 14-10 16M64 26c2 10 6 14 10 16" strokeDasharray="2 3" />
        <path d="M54 26l6 10 6-10" />
      </svg>
    )
  }
  return (
    <svg className={svg} viewBox="0 0 160 160" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden="true">
      <path d="M58 16L26 30 10 66l22 10 12-20v92h72V56l12 20 22-10-16-36-32-14c-4 10-12 15-22 15S62 26 58 16z" />
      <path d="M58 16l22 30 22-30M80 46v102" />
      <path d="M90 70h18v18H90z" />
      <path d="M14 58l22 10M146 58l-22 10" />
    </svg>
  )
}

const CELL = 'border-b border-dashed border-line-strong px-3 py-2 text-center'

export function SizeChart({ garment = 'short-sleeve', highlight, data = SIZE_CHART_DATA[garment], className }: SizeChartProps) {
  return (
    <figure
      className={cx(
        'm-0 box-border max-w-190 rounded-md bg-linen-raised p-8 inset-ring-1 inset-ring-line max-[560px]:p-4',
        className,
      )}
    >
      <div className="mb-6 flex items-start justify-between">
        <SplitHeadline bold="Size" italic="chart." size="md" />
        <Logo variant="mark" height={40} alt="" />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_180px] items-center gap-8 max-[560px]:grid-cols-1">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-body tabular-nums">
            <caption className="sr-only">Ukuran {data.title} dalam sentimeter</caption>
            <thead>
              <tr>
                <th scope="col" className={cx(CELL, 'align-bottom text-label font-medium text-ink')}>
                  Size
                </th>
                {data.columns.map((c, i) => (
                  <th key={c} scope="col" className={cx(CELL, 'align-bottom text-label font-medium text-ink')}>
                    {c}
                    <span className="block text-[11px] leading-[14px] font-normal text-ink-muted">{data.labels[i]}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.rows.map(([size, ...values]) => (
                <tr
                  key={size}
                  className={cx(
                    '*:first:rounded-full',
                    size === highlight && '*:bg-plum-soft *:text-plum',
                  )}
                >
                  <th scope="row" className={cx(CELL, 'font-bold')}>
                    {size}
                  </th>
                  {values.map((v, i) => (
                    <td key={i} className={CELL}>
                      {String(v).replace('.', ',')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col items-center gap-3 text-ink-muted max-[560px]:flex-row">
          <GarmentDrawing kind={garment} />
          <p className="m-0 text-[20px] font-semibold tracking-[-.01em] text-ink">{data.title}</p>
        </div>
      </div>
      <figcaption className="mt-6 flex justify-between gap-4 border-t border-dashed border-line-strong pt-3 text-caption text-ink-muted">
        <span>Ukuran dalam sentimeter · toleransi ±1 cm</span>
        <span>triplen.collections</span>
      </figcaption>
    </figure>
  )
}

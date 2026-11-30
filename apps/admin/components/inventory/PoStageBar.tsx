import { StatusPill } from '../admin/StatusPill'
import { cx } from '../admin/cx'
import { OPEN_STAGES, STAGE_LABEL, STEP_LABEL, stageProgress, type PoStage } from './production'

/** Progress of one production step: full, half or empty (same look as the sample panel on /produk). */
function Step({ progress }: { progress: number }) {
  return (
    <span
      className={cx('block h-1 rounded-full', progress >= 1 ? 'bg-plum' : progress <= 0 && 'bg-oat')}
      style={progress > 0 && progress < 1 ? { background: `linear-gradient(90deg, var(--color-plum) ${progress * 100}%, var(--color-oat) ${progress * 100}%)` } : undefined}
    />
  )
}

/** The 4-step bar: Kain, Potong, Jahit, QC & label. */
export function PoStageBar({ stage }: { stage: PoStage }) {
  const progress = stageProgress(stage)
  return (
    <ol aria-label="Tahap produksi" className="m-0 grid min-w-[200px] list-none grid-cols-4 gap-1 p-0">
      {OPEN_STAGES.map((s, i) => (
        <li key={s} className="flex flex-col gap-1 text-[11px] leading-[14px] text-ink-muted">
          <Step progress={progress[i]} />
          {STEP_LABEL[s]}
          <span className="sr-only">{progress[i] >= 1 ? ', selesai' : progress[i] > 0 ? ', berjalan' : ', belum mulai'}</span>
        </li>
      ))}
    </ol>
  )
}

export function PoStagePill({ stage }: { stage: PoStage }) {
  return <StatusPill tone={stage === 'done' ? 'success' : stage === 'cancelled' ? 'danger' : 'plum'}>{STAGE_LABEL[stage]}</StatusPill>
}

/** Numbered how-to steps: serif italic numerals in plum, as in the designs. */
export function Steps({ steps, divided }: { steps: string[]; divided?: boolean }) {
  return (
    <ol className={`m-0 flex list-none flex-col p-0 text-label ${divided ? '' : 'gap-3.5'}`}>
      {steps.map((step, i) => (
        <li key={step} className={`flex gap-3.5 ${divided ? 'border-b border-line py-3' : ''}`}>
          <span className="serif w-[18px] shrink-0 text-plum italic tabular-nums">{i + 1}</span>
          <span>{step}</span>
        </li>
      ))}
    </ol>
  )
}

import type { ReactNode } from 'react'
import { ExternalButtonLink } from './Button.tsx'
import { CopyButton } from './CopyButton.tsx'
import { Input } from './Input.tsx'

type LinkFieldProps = {
  label: string
  value: string
  copyLabel: string
  open?: { url: string; label: string } | null
  children?: ReactNode
}

export function LinkField({ label, value, copyLabel, open, children }: LinkFieldProps) {
  return (
    <>
      <label className="field">
        <span className="descriptor">{label}</span>
        <Input className="feedUrl" readOnly value={value} onFocus={(event) => event.target.select()} />
      </label>
      <div className="buttonRow">
        <CopyButton value={value} label={copyLabel} />
        {open && (
          <ExternalButtonLink variant="outline" href={open.url}>
            {open.label}
          </ExternalButtonLink>
        )}
        {children}
      </div>
    </>
  )
}

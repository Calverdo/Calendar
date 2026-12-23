import type { ReactNode } from 'react'
import { getEventColorAttributes, type EventColor } from '../domain/event.ts'

type SettingCardProps = {
  title: string
  meta: readonly (string | false | null | undefined)[]
  color?: EventColor
  aside?: ReactNode
  children: ReactNode
}

export function SettingCard({ title, meta, color, aside, children }: SettingCardProps) {
  return (
    <li className="calendarSettingCard">
      <div className="calendarSettingHeader">
        {color && <span {...getEventColorAttributes(color, 'colorSwatch colorSwatch--large')} aria-hidden="true" />}
        <span className="itemRowMain">
          <span className="itemRowTitle">{title}</span>
          {meta.map(
            (line) =>
              line && (
                <span key={line} className="itemRowMeta">
                  {line}
                </span>
              ),
          )}
        </span>
        {aside}
      </div>
      {children}
    </li>
  )
}

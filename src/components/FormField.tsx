import { useId, type ReactNode } from 'react'
import { FieldLabelContext } from '../context/FieldLabelContext.ts'
import { classNames } from '../utils/classNames.ts'

type FormFieldProps = {
  label: string
  error?: string
  as?: 'label' | 'fieldset'
  className?: string
  children: ReactNode
}

export function FormField({ label, error, as: Element = 'label', className, children }: FormFieldProps) {
  const Caption = Element === 'fieldset' ? 'legend' : 'span'
  const captionId = useId()
  return (
    <Element className={classNames('field', className)}>
      <Caption id={captionId} className="descriptor">
        {label}
      </Caption>
      <FieldLabelContext value={Element === 'label' ? captionId : undefined}>{children}</FieldLabelContext>
      {error && <span className="errorText">{error}</span>}
    </Element>
  )
}

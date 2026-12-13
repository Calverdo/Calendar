import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useRootElement } from '../context/RootElementContext.ts'
import { classNames } from '../utils/classNames.ts'
import { useI18n } from '../i18n/index.ts'
import { CloseButton } from './RemoveButton.tsx'

let closingDialog: HTMLDialogElement | null = null

type ModalProps = {
  title: string
  onClose: () => void
  children: ReactNode
  variant?: 'default' | 'danger'
  size?: 'default' | 'large'
  placement?: 'center' | 'start'
  hidden?: boolean
}

export function Modal({
  title,
  onClose,
  children,
  variant = 'default',
  size = 'default',
  placement = 'center',
  hidden = false,
}: ModalProps) {
  const { m } = useI18n()
  const root = useRootElement()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    const rootNode = dialog.getRootNode() as Document | ShadowRoot
    const previous = rootNode.activeElement instanceof HTMLElement ? rootNode.activeElement : null
    if (closingDialog && closingDialog !== dialog) dialog.dataset.handoff = ''
    dialog.showModal()
    dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus()
    return () => {
      dialog.close()
      closingDialog = dialog
      queueMicrotask(() => {
        closingDialog = null
      })
      if (previous?.isConnected) previous.focus({ preventScroll: true })
    }
  }, [])

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (hidden && dialog.open) dialog.close()
    else if (!hidden && !dialog.open) dialog.showModal()
  }, [hidden])

  return createPortal(
    <dialog
      ref={dialogRef}
      className={classNames(
        'modal',
        variant === 'danger' && 'modal--danger',
        size === 'large' && 'modal--large',
        placement === 'start' && 'modal--start',
      )}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="modalContent">
        <div className="modalHeader">
          <h2 id={titleId} className="modalTitle">
            {title}
          </h2>
          <CloseButton label={m.common.close} onClick={onClose} />
        </div>
        {children}
      </div>
    </dialog>,
    root,
  )
}

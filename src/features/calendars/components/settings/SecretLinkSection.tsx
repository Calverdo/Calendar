import type { ReactNode } from 'react'
import { Button } from '../../../../components/Button.tsx'
import { LinkField } from '../../../../components/LinkField.tsx'
import { PageSection } from '../../../../components/PageSection.tsx'
import { ActionFeedback } from '../../../../components/StatusMessage.tsx'
import type { SecretLink } from '../../hooks/useSecretLink.ts'

type SecretLinkTexts = {
  title: string
  description: string
  create: string
  copy: string
  warning: string
  renew: string
  remove: string
}

type SecretLinkSectionProps = {
  texts: SecretLinkTexts
  link: SecretLink
  field: { label: string; value: string } | null
  openAction?: ReactNode
}

export function SecretLinkSection({ texts, link, field, openAction }: SecretLinkSectionProps) {
  if (!link.isAvailable) return null

  return (
    <PageSection title={texts.title} description={texts.description}>
      {field ? (
        <>
          <LinkField label={field.label} value={field.value} copyLabel={texts.copy}>
            {openAction}
          </LinkField>
          <p className="formHint">{texts.warning}</p>
          <div className="buttonRow">
            <Button variant="outline" isPending={link.create.isPending} onClick={() => void link.create.run()}>
              {texts.renew}
            </Button>
            <Button variant="danger" isPending={link.remove.isPending} onClick={() => void link.remove.run()}>
              {texts.remove}
            </Button>
          </div>
        </>
      ) : (
        <div className="buttonRow">
          <Button isPending={link.create.isPending} onClick={() => void link.create.run()}>
            {texts.create}
          </Button>
        </div>
      )}
      <ActionFeedback error={link.error} />
    </PageSection>
  )
}

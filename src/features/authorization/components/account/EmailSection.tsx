import { useState } from 'react'
import { useI18n } from '../../../../i18n/index.ts'
import { Button } from '../../../../components/Button.tsx'
import { Form } from '../../../../components/Form.tsx'
import { FormActions } from '../../../../components/FormActions.tsx'
import { Modal } from '../../../../components/Modal.tsx'
import { PageSection } from '../../../../components/PageSection.tsx'
import { ActionFeedback } from '../../../../components/StatusMessage.tsx'
import { EmailTextField } from '../../../../components/TextField.tsx'
import { useForm } from '../../../../hooks/useForm.ts'
import { useAuth } from '../../hooks/useAuth.ts'
import { useStepUp } from '../../hooks/useStepUp.ts'
import type { EmailChangeInput, User } from '../../types/auth.ts'
import { validateNewEmail } from '../../utils/validation.ts'
import { ResendVerificationButton } from '../ResendVerificationButton.tsx'
import { StepUpFeedback } from '../security/StepUpFeedback.tsx'
import { StepUpPasswordField } from '../security/StepUpPasswordField.tsx'

type ChangeEmailModalProps = {
  user: User
  changeEmail: (input: EmailChangeInput) => Promise<void>
  onSent: (email: string) => void
  onClose: () => void
}

function ChangeEmailModal({ user, changeEmail, onSent, onClose }: ChangeEmailModalProps) {
  const { m } = useI18n()
  const stepUp = useStepUp()
  const { bind, handleSubmit, isPending, error, errorCode } = useForm({
    initialValues: { email: '', password: '' },
    validate: ({ email, password }) => ({
      email: validateNewEmail(email, user.email, m),
      password: stepUp.validate(password),
    }),
    onSubmit: async ({ email, password }) => {
      const address = email.trim()
      await changeEmail({ email: address, ...stepUp.input(password) })
      onSent(address)
    },
  })

  return (
    <Modal title={m.auth.account.changeEmail} onClose={onClose}>
      <Form onSubmit={handleSubmit}>
        <EmailTextField
          label={m.auth.account.newEmail}
          name="email"
          autoComplete="email"
          {...bind('email')}
          data-autofocus
        />
        <StepUpPasswordField label={m.auth.account.deletePassword} {...bind('password')} />
        <StepUpFeedback error={error} errorCode={errorCode} />
        <FormActions
          isPending={isPending}
          onCancel={onClose}
          submitLabel={m.auth.account.changeEmailSubmit}
          pendingLabel={m.auth.verify.sending}
        />
      </Form>
    </Modal>
  )
}

export function EmailSection({ user }: { user: User }) {
  const { m } = useI18n()
  const { changeEmail } = useAuth()
  const [isChanging, setIsChanging] = useState(false)
  const [sentTo, setSentTo] = useState<string | null>(null)
  return (
    <PageSection title={m.auth.account.emailTitle}>
      <p className="settingValue">
        {user.email}
        <span className={user.emailVerified ? 'badge badge--success' : 'badge'}>
          {user.emailVerified ? m.auth.account.verified : m.auth.account.unverified}
        </span>
      </p>
      {!user.emailVerified && <p className="formHint">{m.auth.account.verificationSent}</p>}
      <ActionFeedback error={null} success={sentTo && m.auth.account.changeEmailSent(sentTo)} />
      <div className="formActions">
        {!user.emailVerified && <ResendVerificationButton label={m.auth.account.resendVerification} />}
        {changeEmail && (
          <Button variant="outline" onClick={() => setIsChanging(true)}>
            {m.auth.account.changeEmailOpen}
          </Button>
        )}
      </div>
      {isChanging && changeEmail && (
        <ChangeEmailModal
          user={user}
          changeEmail={changeEmail}
          onSent={(email) => {
            setSentTo(email)
            setIsChanging(false)
          }}
          onClose={() => setIsChanging(false)}
        />
      )}
    </PageSection>
  )
}

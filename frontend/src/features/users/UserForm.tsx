import { useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { translateApiError } from '../../api/errors'
import type { Role } from '../../auth/AuthContext'
import { Button } from '../../components/ui/Button'
import { Field, SelectInput, TextInput } from '../../components/ui/Field'
import { Sheet, type SheetHandle } from '../../components/ui/Sheet'
import { usersApi } from './api'

const ROLES: Role[] = ['ADMIN', 'EDITOR', 'VIEWER']
const FORM_ID = 'user-form'

interface UserFormProps {
  onCreated: () => void
  /** Wird gerufen, wenn das Sheet fertig ausgefahren ist — dann darf unmountet werden. */
  onClose: () => void
}

export function UserForm({ onCreated, onClose }: UserFormProps) {
  const { t } = useTranslation()
  const sheet = useRef<SheetHandle>(null)
  const [email, setEmail] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('VIEWER')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await usersApi.create({ email, firstName, lastName, password, role })
      onCreated()
      sheet.current?.close()
    } catch (err) {
      setError(translateApiError(t, err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Sheet
      ref={sheet}
      title={t('users.formTitle')}
      onClose={onClose}
      footer={
        <Button type="submit" form={FORM_ID} fullWidth disabled={submitting}>
          {submitting ? t('users.submitting') : t('users.submit')}
        </Button>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label={t('users.firstNameLabel')} htmlFor="user-first-name">
          <TextInput
            id="user-first-name"
            type="text"
            required
            autoComplete="given-name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
          />
        </Field>

        <Field label={t('users.lastNameLabel')} htmlFor="user-last-name">
          <TextInput
            id="user-last-name"
            type="text"
            required
            autoComplete="family-name"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
          />
        </Field>

        <Field label={t('users.emailLabel')} htmlFor="user-email">
          <TextInput
            id="user-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>

        <Field label={t('users.passwordLabel')} htmlFor="user-password">
          <TextInput
            id="user-password"
            type="text"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>

        <Field label={t('users.roleLabel')} htmlFor="user-role">
          <SelectInput id="user-role" value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {t(`users.role.${r}`)}
              </option>
            ))}
          </SelectInput>
        </Field>

        {error && <p className="text-sm font-medium text-expense">{error}</p>}
      </form>
    </Sheet>
  )
}

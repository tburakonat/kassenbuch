import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { translateApiError } from '../../api/errors'
import type { Role } from '../../auth/AuthContext'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { Field, ReadonlyValue, TextInput } from '../../components/ui/Field'
import { usersApi } from './api'

interface EditProfileFormProps {
  email: string
  firstName: string
  lastName: string
  role: Role
  onSaved: () => void
}

export function EditProfileForm({
  email,
  firstName: initialFirstName,
  lastName: initialLastName,
  role,
  onSaved,
}: EditProfileFormProps) {
  const { t } = useTranslation()
  const [firstName, setFirstName] = useState(initialFirstName)
  const [lastName, setLastName] = useState(initialLastName)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await usersApi.updateMe({ firstName, lastName })
      onSaved()
    } catch (err) {
      setError(translateApiError(t, err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card title={t('users.profileSectionTitle')}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label={t('users.emailReadonlyLabel')}>
          <ReadonlyValue>{email}</ReadonlyValue>
        </Field>

        <Field label={t('users.roleHeader')}>
          <ReadonlyValue>{t(`users.role.${role}`)}</ReadonlyValue>
        </Field>

        <Field label={t('users.firstNameLabel')} htmlFor="profile-first-name">
          <TextInput
            id="profile-first-name"
            type="text"
            required
            autoComplete="given-name"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
          />
        </Field>

        <Field label={t('users.lastNameLabel')} htmlFor="profile-last-name">
          <TextInput
            id="profile-last-name"
            type="text"
            required
            autoComplete="family-name"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
          />
        </Field>

        {error && <p className="text-sm font-medium text-expense">{error}</p>}

        <Button type="submit" fullWidth disabled={submitting}>
          {submitting ? t('users.submitting') : t('users.saveProfile')}
        </Button>
      </form>
    </Card>
  )
}

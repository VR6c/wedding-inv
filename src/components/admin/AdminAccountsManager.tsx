import React, { useCallback, useEffect, useState } from 'react'
import { EditorHeader, Field, SaveButton, SaveStatus } from './formFields'
import { PANEL } from './editors/shared'
import { useSaveAction } from '../../hooks/useSaveAction'
import {
  changeAdminPassword,
  createAdminUser,
  fetchAdminUsers,
  type AdminUser,
} from '../../lib/weddingApi'

const MIN_PASSWORD_LENGTH = 12

export const AdminAccountsManager: React.FC = () => {
  const [admins, setAdmins] = useState<AdminUser[]>([])
  const [loadError, setLoadError] = useState<string | null>(null)

  const [newEmail, setNewEmail] = useState('')
  const [newAdminPassword, setNewAdminPassword] = useState('')
  const create = useSaveAction()

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const change = useSaveAction()

  const loadAdmins = useCallback(async () => {
    try {
      setAdmins(await fetchAdminUsers())
      setLoadError(null)
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load administrators.')
    }
  }, [])

  useEffect(() => {
    loadAdmins()
  }, [loadAdmins])

  const handleCreate = (event: React.FormEvent) => {
    event.preventDefault()
    return create.run(async () => {
      if (newAdminPassword.length < MIN_PASSWORD_LENGTH) {
        throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`)
      }
      await createAdminUser(newEmail.trim(), newAdminPassword)
      setNewEmail('')
      setNewAdminPassword('')
      await loadAdmins()
    })
  }

  const handleChange = (event: React.FormEvent) => {
    event.preventDefault()
    return change.run(async () => {
      if (newPassword.length < MIN_PASSWORD_LENGTH) {
        throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`)
      }
      if (newPassword !== confirmPassword) throw new Error('New passwords do not match.')
      await changeAdminPassword(currentPassword, newPassword)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    })
  }

  return (
    <div className="space-y-6">
      <div className={`space-y-3 ${PANEL}`}>
        <EditorHeader title="Administrators" />
        {loadError && <p className="text-xs text-royal-ink">{loadError}</p>}
        <div className="divide-y divide-royal-gold/15">
          {admins.map((admin) => (
            <div key={admin.id} className="py-2 text-sm text-royal-ink">
              {admin.email}
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={handleCreate} className={`space-y-4 ${PANEL}`}>
        <EditorHeader title="Add Administrator">
          <SaveButton saving={create.saving} label="Create Admin" />
        </EditorHeader>
        <SaveStatus saved={create.saved} error={create.error} successMessage="Administrator created." />
        <Field label="Email" type="email" value={newEmail} onChange={setNewEmail} autoComplete="off" required />
        <Field
          label={`Password (min ${MIN_PASSWORD_LENGTH} characters)`}
          type="password"
          value={newAdminPassword}
          onChange={setNewAdminPassword}
          autoComplete="new-password"
          required
        />
      </form>

      <form onSubmit={handleChange} className={`space-y-4 ${PANEL}`}>
        <EditorHeader title="Change My Password">
          <SaveButton saving={change.saving} label="Update Password" />
        </EditorHeader>
        <SaveStatus saved={change.saved} error={change.error} successMessage="Password updated." />
        <Field
          label="Current password"
          type="password"
          value={currentPassword}
          onChange={setCurrentPassword}
          autoComplete="current-password"
          required
        />
        <Field
          label="New password"
          type="password"
          value={newPassword}
          onChange={setNewPassword}
          autoComplete="new-password"
          required
        />
        <Field
          label="Confirm new password"
          type="password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          autoComplete="new-password"
          required
        />
      </form>
    </div>
  )
}

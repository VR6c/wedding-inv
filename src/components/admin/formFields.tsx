import React from 'react'
import { Save } from 'lucide-react'

const CONTROL_BASE = 'w-full rounded-lg border border-royal-gold/45 px-3 py-2 text-royal-ink'

interface FieldProps {
  label: React.ReactNode
  value: string | number
  onChange: (value: string) => void
  /** Renders a textarea with this many rows instead of an input. */
  rows?: number
  type?: 'text' | 'url' | 'number'
  placeholder?: string
  /** Use the Khmer body font for the label and value. */
  khmer?: boolean
  mono?: boolean
  /** Smaller text for long URL values. */
  compact?: boolean
  step?: string
  className?: string
}

export const Field: React.FC<FieldProps> = ({
  label,
  value,
  onChange,
  rows,
  type = 'text',
  placeholder,
  khmer,
  mono,
  compact,
  step,
  className,
}) => {
  const controlClass = [
    CONTROL_BASE,
    compact ? 'text-xs' : 'text-sm',
    khmer && 'khmer-body',
    mono && 'font-mono',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <label className={`block ${className ?? ''}`}>
      <span className="mb-1 block text-xs font-medium text-royal-ink">{label}</span>
      {rows ? (
        <textarea
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={controlClass}
        />
      ) : (
        <input
          type={type}
          step={step}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={controlClass}
        />
      )}
    </label>
  )
}

export const CheckboxField: React.FC<{
  label: React.ReactNode
  checked: boolean
  onChange: (checked: boolean) => void
}> = ({ label, checked, onChange }) => (
  <label className="flex items-center gap-2 text-sm text-royal-ink">
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    <span>{label}</span>
  </label>
)

export const SaveButton: React.FC<{
  saving: boolean
  label: string
  /** Defaults to submit so it works inside a <form>. */
  onClick?: () => void
}> = ({ saving, label, onClick }) => (
  <button
    type={onClick ? 'button' : 'submit'}
    disabled={saving}
    onClick={onClick}
    className="inline-flex items-center gap-1.5 rounded-lg royal-gold-action px-4 py-2 text-xs font-medium transition disabled:opacity-60"
  >
    <Save className="h-4 w-4 text-royal-ink" />
    <span>{saving ? 'Saving...' : label}</span>
  </button>
)

export const SaveStatus: React.FC<{
  saved: boolean
  error: string | null
  successMessage: string
}> = ({ saved, error, successMessage }) => {
  if (error) {
    return (
      <p role="alert" className="rounded-lg border border-royal-gold/55 bg-royal-ivory px-3 py-2 text-xs font-medium text-royal-ink">
        {error}
      </p>
    )
  }
  if (saved) {
    return (
      <p role="status" className="rounded-lg border border-royal-gold/55 bg-royal-ivory px-3 py-2 text-xs text-royal-ink">
        {successMessage}
      </p>
    )
  }
  return null
}

export const EditorHeader: React.FC<{ title: React.ReactNode; children?: React.ReactNode }> = ({
  title,
  children,
}) => (
  <div className="flex flex-wrap items-center justify-between gap-2">
    <h2 className="text-lg font-semibold text-royal-ink">{title}</h2>
    {children && <div className="flex items-center gap-2">{children}</div>}
  </div>
)

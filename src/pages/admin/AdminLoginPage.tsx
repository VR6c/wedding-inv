import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Lock, LogIn, ShieldCheck } from 'lucide-react'
import { GoldenOrnamentalFrame } from '../../components/cultural/KbachOrnament'
import { isApiConfigured } from '../../lib/backend'
import { signInAdmin } from '../../lib/weddingApi'

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate()
  const [email, setEmail] = useState(isApiConfigured ? '' : 'admin@wedding.example.com')
  const [password, setPassword] = useState(isApiConfigured ? '' : 'demo-admin-access')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await signInAdmin(email, password)
      navigate('/admin', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[100dvh] silk-texture flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-4">
          <p className="khmer-heading text-lg royal-gold-heading">
            ប្រព័ន្ធគ្រប់គ្រងកម្មវិធីមង្គលការ
          </p>
          <p className="en-heading text-xs uppercase tracking-[0.22em] text-royal-muted font-semibold">
            Wedding Administrator Portal
          </p>
        </div>

        <GoldenOrnamentalFrame>
          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            <div className="flex items-center gap-2 text-royal-ink">
              <Lock className="w-4 h-4 text-royal-muted" />
              <h1 className="text-base font-semibold">Administrator Sign In</h1>
            </div>

            {!isApiConfigured && (
              <div className="rounded-lg border border-royal-gold/55 bg-royal-champagne px-3 py-2 text-xs text-royal-ink">
                <strong>Local Demo Mode:</strong> The API is not enabled in <code>.env</code> yet. You can sign in directly to test all admin features locally.
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-royal-ink mb-1">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="admin-field"
                placeholder="admin@yourdomain.com"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-royal-ink mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="admin-field pr-10"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-royal-muted hover:text-royal-ink"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <p className="rounded-lg bg-royal-champagne border border-royal-gold/55 px-3 py-2 text-xs text-royal-ink">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full royal-gold-action px-5 py-3 text-sm font-medium border border-royal-gold/60 transition disabled:opacity-60"
            >
              <LogIn className="w-4 h-4 text-royal-ink" />
              <span>{loading ? 'Signing in...' : 'Sign In to Dashboard'}</span>
            </button>

            <div className="pt-2 flex items-center justify-between text-xs text-royal-muted">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-royal-muted" />
                Protected Admin Route
              </span>
              <Link to="/invite/GUEST001" className="text-royal-ink underline hover:no-underline">
                Preview Invitation
              </Link>
            </div>
          </form>
        </GoldenOrnamentalFrame>
      </div>
    </div>
  )
}

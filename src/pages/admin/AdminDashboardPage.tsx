import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Activity,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Gift,
  Heart,
  KeyRound,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  MailOpen,
  MapPin,
  Menu,
  Music,
  Settings,
  Users,
  X,
} from 'lucide-react'
import { AdminAccountsManager } from '../../components/admin/AdminAccountsManager'
import { GuestsManager } from '../../components/admin/GuestsManager'
import { GalleryManager } from '../../components/admin/editors/GalleryManager'
import { GiftEditor } from '../../components/admin/editors/GiftEditor'
import { MusicEditor } from '../../components/admin/editors/MusicEditor'
import { WebsiteSettingsEditor } from '../../components/admin/editors/WebsiteSettingsEditor'
import { WeddingInfoEditor } from '../../components/admin/editors/WeddingInfoEditor'
import { WeddingProgramEditor } from '../../components/admin/editors/WeddingProgramEditor'
import { VenueEditor } from '../../components/admin/editors/VenueEditor'
import { formatRelativeTime } from '../../lib/utils'
import {
  fetchAdminSnapshot,
  getAdminSession,
  signOutAdmin,
  type AdminSnapshot,
} from '../../lib/weddingApi'

type AdminTab =
  | 'dashboard'
  | 'guests'
  | 'wedding-info'
  | 'gallery'
  | 'program'
  | 'venue'
  | 'gift'
  | 'music'
  | 'settings'
  | 'accounts'

const ADMIN_MENU: Array<{ id: AdminTab; label: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'guests', label: 'Guest Management', icon: Users },
  { id: 'wedding-info', label: 'Wedding Information', icon: Heart },
  { id: 'gallery', label: 'Photo Gallery', icon: ImageIcon },
  { id: 'program', label: 'Wedding Program', icon: CalendarClock },
  { id: 'venue', label: 'Venue & Location', icon: MapPin },
  { id: 'gift', label: 'Wedding Gift', icon: Gift },
  { id: 'music', label: 'Background Music', icon: Music },
  { id: 'settings', label: 'Website Settings', icon: Settings },
  { id: 'accounts', label: 'Admin Accounts', icon: KeyRound },
]

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate()
  const mainRef = useRef<HTMLElement>(null)
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [authChecked, setAuthChecked] = useState(false)
  const [adminEmail, setAdminEmail] = useState<string | null>(null)
  const [snapshot, setSnapshot] = useState<AdminSnapshot | null>(null)
  const [error, setError] = useState<string | null>(null)

  const loadSnapshot = useCallback(async () => {
    try {
      const data = await fetchAdminSnapshot()
      setSnapshot(data)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin data.')
    }
  }, [])

  useEffect(() => {
    let mounted = true
    getAdminSession().then(async (session) => {
      if (!mounted) return
      if (!session.authenticated) {
        navigate('/admin/login', { replace: true })
        return
      }
      setAdminEmail(session.email)
      setAuthChecked(true)
      await loadSnapshot()
    })
    return () => {
      mounted = false
    }
  }, [loadSnapshot, navigate])

  const handleLogout = async () => {
    await signOutAdmin()
    navigate('/admin/login', { replace: true })
  }

  if (!authChecked || !snapshot) {
    return (
      <div className="min-h-[100dvh] silk-texture flex items-center justify-center">
        <p className="text-sm text-royal-ink">Loading Wedding Admin Dashboard...</p>
      </div>
    )
  }

  const totalGuests = snapshot.guests.length
  const totalInvitations = snapshot.guests.filter((g) => Boolean(g.invitation)).length
  const openedInvitations = snapshot.guests.filter((g) => Boolean(g.invitation?.openedAt)).length
  const unopenedInvitations = snapshot.guests.filter(
    (g) => g.invitation?.isActive && !g.invitation?.openedAt
  ).length
  const confirmedAttendance = snapshot.guests.filter(
    (g) => g.invitation?.rsvpStatus === 'attending'
  ).length

  return (
    <div className="lotus-pattern relative isolate flex h-[calc(100dvh_-_env(safe-area-inset-bottom))] flex-col overflow-hidden bg-royal-background text-royal-ink md:flex-row">
      {/* Mobile Header */}
      <header className="flex shrink-0 items-center justify-between border-b border-royal-gold/40 bg-royal-ivory px-4 py-3 md:hidden">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle admin menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="admin-sidebar"
            className="rounded-lg border border-royal-gold/40 p-2 text-royal-ink"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <span className="font-semibold text-sm text-royal-ink">Royal Wedding Admin</span>
        </div>
        <Link
          to="/invite/GUEST001"
          target="_blank"
          className="inline-flex items-center gap-1 rounded-full bg-royal-button px-3 py-1.5 text-xs text-royal-ink"
        >
          <span>Preview</span>
          <ExternalLink className="w-3 h-3" />
        </Link>
      </header>

      {/* Sidebar */}
      <aside
        id="admin-sidebar"
        className={`${
          mobileMenuOpen ? 'flex' : 'hidden'
        } max-h-[70dvh] w-full shrink-0 flex-col border-r border-royal-gold/40 bg-royal-ivory md:flex md:max-h-none md:w-64`}
      >
        <div className="flex min-h-0 flex-col">
          <div className="hidden shrink-0 flex-col items-center border-b border-royal-gold/30 px-4 py-5 text-center md:flex">
            <h1 className="khmer-display text-sm text-royal-ink">
              គ្រប់គ្រងមង្គលការ
            </h1>
            <p className="text-[11px] text-royal-muted truncate max-w-full mt-0.5">
              {adminEmail}
            </p>
          </div>

          <nav className="min-h-0 space-y-1 overflow-y-auto overscroll-contain p-3">
            {ADMIN_MENU.map((item) => {
              const Icon = item.icon
              const active = activeTab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (!active) mainRef.current?.scrollTo(0, 0)
                    setActiveTab(item.id)
                    setMobileMenuOpen(false)
                  }}
                  className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs sm:text-sm font-medium transition text-left ${
                    active
                      ? 'royal-gold-action'
                      : 'text-royal-ink hover:bg-royal-champagne/60'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-royal-ink' : 'text-royal-muted'}`} />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </nav>
        </div>

        <div className="shrink-0 space-y-2 border-t border-royal-gold/30 p-3">
          <Link
            to="/invite/GUEST001"
            target="_blank"
            className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-royal-gold/50 bg-royal-champagne/50 px-3 py-2 text-xs font-medium text-royal-ink hover:bg-royal-champagne transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Preview Public Invite</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-royal-gold/55 bg-royal-champagne px-3 py-2 text-xs font-medium text-royal-ink hover:bg-royal-button transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main ref={mainRef} tabIndex={0} className="relative mx-auto min-h-0 w-full min-w-0 max-w-7xl flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
        {error && (
          <div className="mb-4 rounded-lg border border-royal-gold/55 bg-royal-champagne px-4 py-3 text-xs text-royal-ink">
            {error}
          </div>
        )}

        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-semibold text-royal-ink">Wedding Dashboard Overview</h2>
              <p className="text-xs text-royal-muted">
                Monitor generated invitations, guest opening activity, and confirmed attendance.
              </p>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
              {[
                { label: 'Total Guests', value: totalGuests, icon: Users },
                { label: 'Generated Invitations', value: totalInvitations, icon: Heart },
                { label: 'Opened Invitations', value: openedInvitations, icon: MailOpen },
                { label: 'Unopened Invitations', value: unopenedInvitations, icon: CalendarClock },
                { label: 'Confirmed Attendance', value: confirmedAttendance, icon: CheckCircle2 },
              ].map((stat) => {
                const Icon = stat.icon
                return (
                  <div
                    key={stat.label}
                    className="rounded-xl royal-gold-panel p-4"
                  >
                    <div className="flex items-center justify-between text-royal-muted">
                      <span className="text-xs font-medium text-royal-muted">{stat.label}</span>
                      <Icon className="w-4 h-4" />
                    </div>
                    <p className="mt-2 text-2xl font-semibold text-royal-ink tabular-nums">
                      {stat.value}
                    </p>
                  </div>
                )
              })}
            </div>

            {/* Recent Invitation Activity */}
            <div className="rounded-xl royal-gold-panel p-5">
              <div className="flex items-center gap-2 mb-4">
                <Activity className="w-4 h-4 text-royal-muted" />
                <h3 className="text-base font-semibold text-royal-ink">
                  Recent Invitation Activity
                </h3>
              </div>

              {snapshot.activity.length === 0 ? (
                <p className="text-sm text-royal-muted">No invitation activity recorded yet.</p>
              ) : (
                <div className="divide-y divide-royal-gold/15">
                  {snapshot.activity.slice(0, 12).map((act) => (
                    <div key={act.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                      <div>
                        <span className="khmer-body font-medium text-royal-ink">
                          {act.guestNameKm || 'Guest'}
                        </span>
                        <span className="ml-2 rounded-full bg-royal-champagne/70 px-2 py-0.5 text-[11px] text-royal-ink">
                          {act.eventType.replace('_', ' ')}
                        </span>
                      </div>
                      <span className="text-xs text-royal-muted">
                        {formatRelativeTime(act.createdAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'guests' && (
          <GuestsManager guests={snapshot.guests} onRefresh={loadSnapshot} />
        )}
        {activeTab === 'wedding-info' && (
          <WeddingInfoEditor settings={snapshot.settings} gallery={snapshot.gallery} onRefresh={loadSnapshot} />
        )}
        {activeTab === 'gallery' && (
          <GalleryManager gallery={snapshot.gallery} onRefresh={loadSnapshot} />
        )}
        {activeTab === 'program' && (
          <WeddingProgramEditor programs={snapshot.programs} weddingDate={snapshot.settings.eventDatetime.slice(0, 10)} onRefresh={loadSnapshot} />
        )}
        {activeTab === 'venue' && (
          <VenueEditor venue={snapshot.venue} onRefresh={loadSnapshot} />
        )}
        {activeTab === 'gift' && (
          <GiftEditor gift={snapshot.gift} settings={snapshot.settings} onRefresh={loadSnapshot} />
        )}
        {activeTab === 'music' && (
          <MusicEditor settings={snapshot.settings} onRefresh={loadSnapshot} />
        )}
        {activeTab === 'settings' && (
          <WebsiteSettingsEditor settings={snapshot.settings} onRefresh={loadSnapshot} />
        )}
        {activeTab === 'accounts' && <AdminAccountsManager />}
      </main>
    </div>
  )
}

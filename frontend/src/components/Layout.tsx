import { useState, useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Shield, LayoutDashboard, FileSearch, Upload,
  Search, ChevronLeft, ChevronRight, User, Settings, LogOut, X, Sun, Moon
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { ToastContainer } from './ToastContainer';
import { CommandPalette } from './CommandPalette';
import { NotificationsBell } from './NotificationsPanel';
import {
  AccountModal,
  SignedOutScreen,
  loadProfile,
  loadSettings,
  getInitials,
  type UserProfile,
  type UserSettings,
} from './AccountModal';
import { useToast } from '../hooks/useToast';

const NAV_ITEMS = [
  { to: '/', icon: Upload, label: 'Scan', exact: true },
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', exact: false },
  { to: '/findings', icon: FileSearch, label: 'Findings', exact: false },
];

export function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showAvatar, setShowAvatar] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [accountModal, setAccountModal] = useState<'profile' | 'settings' | null>(null);
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [signedOut, setSignedOut] = useState(() => sessionStorage.getItem('infraguard_signed_out') === 'true');
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('infraguard_theme');
    return saved === 'light' ? 'light' : 'dark';
  });
  const location = useLocation();
  const navigate = useNavigate();
  const { addToast } = useToast();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('infraguard_theme', theme);
  }, [theme]);

  useEffect(() => {
    setShowAvatar(false);
    setShowNotifs(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen(o => !o);
      } else if (e.key === 'Escape') {
        setShowAvatar(false);
        setShowNotifs(false);
        setAccountModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSaveProfile = (next: UserProfile) => {
    setProfile(next);
    localStorage.setItem('infraguard_profile', JSON.stringify(next));
    addToast('success', 'Profile updated.');
  };

  const handleSaveSettings = (next: UserSettings) => {
    setSettings(next);
    localStorage.setItem('infraguard_settings', JSON.stringify(next));
    addToast('success', 'Settings saved.');
  };

  const handleClearScanData = () => {
    sessionStorage.removeItem('infraguard_scan_result');
    addToast('info', 'Scan session cleared. Ready for a fresh scan.');
    navigate('/');
  };

  const handleSignOut = () => {
    setShowAvatar(false);
    setShowNotifs(false);
    sessionStorage.removeItem('infraguard_scan_result');
    sessionStorage.setItem('infraguard_signed_out', 'true');
    setSignedOut(true);
    addToast('info', 'Signed out of InfraGuard.');
  };

  const handleSignIn = (nextProfile: UserProfile) => {
    setProfile(nextProfile);
    localStorage.setItem('infraguard_profile', JSON.stringify(nextProfile));
    sessionStorage.removeItem('infraguard_signed_out');
    setSignedOut(false);
    addToast('success', `Welcome back, ${nextProfile.name}!`);
    navigate('/');
  };

  if (signedOut) {
    return (
      <>
        <SignedOutScreen profile={profile} onSignIn={handleSignIn} />
        <ToastContainer />
      </>
    );
  }

  const pageTitle = NAV_ITEMS.find(n =>
    n.exact ? location.pathname === n.to : location.pathname.startsWith(n.to) && n.to !== '/'
  )?.label ?? (location.pathname === '/' ? 'Scan' : '');

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: 'var(--bg-page)' }}>

      {/* ── Mobile overlay ── */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 md:hidden"
          style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* ── Sidebar ── */}
      <aside
        aria-label="Primary navigation"
        className={`
          fixed md:relative z-50 md:z-auto h-full flex flex-col py-5 shrink-0
          transition-all duration-300 ease-in-out
          ${collapsed ? 'w-[72px]' : 'w-[220px]'}
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
        style={{
          background: 'var(--bg-sidebar)',
          borderRight: '1px solid var(--border)',
        }}
      >
        {/* Logo */}
        <div className={`flex items-center gap-3 px-4 mb-6 ${collapsed ? 'justify-center px-0' : ''}`}>
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'linear-gradient(135deg, #7C3AED, #3B82F6)', boxShadow: '0 0 16px rgba(124,58,237,0.4)' }}
          >
            <Shield className="w-5 h-5 text-white" />
          </div>
          {!collapsed && (
            <span className="font-bold text-base tracking-tight" style={{ color: 'var(--text-primary)' }}>
              Infra<span style={{ color: '#A78BFA' }}>Guard</span>
            </span>
          )}
        </div>

        {/* Nav */}
        <nav className="flex flex-col gap-1 px-2 flex-1">
          {NAV_ITEMS.map(({ to, icon: Icon, label, exact }) => (
            <NavLink
              key={to}
              to={to}
              end={exact}
              onClick={() => setMobileOpen(false)}
              className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${collapsed ? 'justify-center' : ''}`}
              style={({ isActive }) => isActive ? {
                background: 'linear-gradient(135deg, rgba(124,58,237,0.28), rgba(59,130,246,0.18))',
                border: '1px solid rgba(124,58,237,0.35)',
                color: '#A78BFA',
              } : {
                color: 'var(--text-muted)',
              }}
            >
              <Icon className="shrink-0" style={{ width: 18, height: 18 }} />
              {!collapsed && <span>{label}</span>}
              {/* Tooltip when collapsed */}
              {collapsed && (
                <span
                  className="absolute left-14 px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap
                             opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50"
                  style={{ background: 'var(--bg-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border)' }}
                >
                  {label}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Collapse toggle */}
        <div className="px-2 mt-4 hidden md:block">
          <button
            onClick={() => setCollapsed(c => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${collapsed ? 'justify-center' : ''}`}
            style={{ color: 'var(--text-muted)', border: '1px solid var(--border)' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--border-hover)'; e.currentTarget.style.color = 'var(--text-secondary)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-muted)'; }}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <><ChevronLeft className="w-4 h-4" /><span>Collapse</span></>}
          </button>
        </div>
      </aside>

      {/* ── Main Area ── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

        {/* ── Top Bar ── */}
        <header
          className="h-14 flex items-center justify-between px-5 shrink-0 relative z-30"
          style={{
            background: theme === 'dark' ? 'rgba(11,13,23,0.85)' : 'rgba(255,255,255,0.85)',
            borderBottom: '1px solid var(--border)',
            backdropFilter: 'blur(12px)',
          }}
        >
          {/* Left: mobile menu + title */}
          <div className="flex items-center gap-3">
            <button
              className="md:hidden p-1.5 rounded-lg"
              style={{ color: 'var(--text-secondary)' }}
              onClick={() => setMobileOpen(o => !o)}
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <LayoutDashboard className="w-5 h-5" />}
            </button>
            <h1 className="text-sm font-semibold hidden sm:block" style={{ color: 'var(--text-secondary)' }}>
              {pageTitle}
            </h1>
          </div>

          {/* Right: Search + Theme Toggle + Notifications + Avatar */}
          <div className="flex items-center gap-2">
            {/* Search / Command Palette Trigger */}
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              aria-label="Open command palette"
              className="hidden sm:flex items-center gap-2 w-52 px-3 py-1.5 text-xs rounded-xl transition-all text-left"
              style={{
                background: 'var(--bg-input)',
                border: '1px solid var(--border)',
                color: 'var(--text-muted)',
              }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(124,58,237,0.4)')}
              onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}
            >
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="flex-1">Search…</span>
              <kbd className="px-1.5 py-0.5 text-[10px] rounded font-mono" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                ⌘K
              </kbd>
            </button>

            {/* Theme Toggle */}
            <button
              onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="p-2 rounded-xl transition-all"
              style={{ color: 'var(--text-secondary)', border: '1px solid transparent' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.background = 'var(--bg-elevated)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'transparent'; e.currentTarget.style.background = 'transparent'; }}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notifications */}
            <NotificationsBell
              open={showNotifs}
              onToggle={() => { setShowNotifs(n => !n); setShowAvatar(false); }}
              onCloseDropdown={() => setShowNotifs(false)}
              minAlertSeverity={settings.minAlertSeverity}
              routeKey={location.pathname}
            />

            {/* Avatar */}
            <div className="relative">
              <button
                onClick={() => { setShowAvatar(a => !a); setShowNotifs(false); }}
                aria-label="User menu"
                className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold text-white transition-all"
                style={{
                  background: 'linear-gradient(135deg, #7C3AED, #3B82F6)',
                  boxShadow: showAvatar ? '0 0 12px rgba(124,58,237,0.5)' : 'none',
                }}
              >
                {getInitials(profile.name)}
              </button>
              {showAvatar && (
                <div
                  className="absolute right-0 top-10 w-56 rounded-2xl p-2 z-50"
                  style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', boxShadow: '0 20px 60px rgba(0,0,0,0.4)' }}
                >
                  <div className="px-3 py-2 mb-1">
                    <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{profile.name}</p>
                    <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{profile.email}</p>
                  </div>
                  <div style={{ borderTop: '1px solid var(--border)', margin: '4px 0' }} />
                  {[
                    { icon: User, label: 'Profile', onClick: () => { setShowAvatar(false); setAccountModal('profile'); } },
                    { icon: Settings, label: 'Settings', onClick: () => { setShowAvatar(false); setAccountModal('settings'); } },
                    { icon: LogOut, label: 'Sign out', onClick: handleSignOut },
                  ].map(({ icon: Icon, label, onClick }) => (
                    <button
                      key={label}
                      type="button"
                      onClick={onClick}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all text-left"
                      style={{ color: label === 'Sign out' ? '#f87171' : 'var(--text-secondary)' }}
                      onMouseEnter={e => {
                        e.currentTarget.style.background = label === 'Sign out' ? 'rgba(248,113,113,0.1)' : 'var(--bg-elevated)';
                        e.currentTarget.style.color = label === 'Sign out' ? '#f87171' : 'var(--text-primary)';
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.background = 'transparent';
                        e.currentTarget.style.color = label === 'Sign out' ? '#f87171' : 'var(--text-secondary)';
                      }}
                    >
                      <Icon className="w-3.5 h-3.5" /> {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* ── Page Content with Framer Motion Transition ── */}
        <main className="flex-1 overflow-y-auto p-5 md:p-6 pb-20 md:pb-6" style={{ background: 'var(--bg-page)' }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>

        {/* ── Mobile Bottom Nav ── */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around py-2 px-4"
          style={{
            background: theme === 'dark' ? 'rgba(14,16,32,0.92)' : 'rgba(255,255,255,0.92)',
            borderTop: '1px solid var(--border)',
            backdropFilter: 'blur(12px)',
          }}
        >
          {NAV_ITEMS.map(({ to, icon: Icon, label, exact }) => (
            <NavLink
              key={to}
              to={to}
              end={exact}
              className="flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium"
              style={({ isActive }) => ({
                color: isActive ? '#A78BFA' : 'var(--text-muted)',
              })}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
      <AccountModal
        mode={accountModal}
        onClose={() => setAccountModal(null)}
        onSwitchMode={setAccountModal}
        profile={profile}
        onSaveProfile={handleSaveProfile}
        settings={settings}
        onSaveSettings={handleSaveSettings}
        theme={theme}
        onToggleTheme={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}
        onClearScanData={handleClearScanData}
      />
      <ToastContainer />
    </div>
  );
}

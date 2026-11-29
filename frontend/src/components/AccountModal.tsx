import { useState, useEffect } from 'react';
import {
  X, User, Settings, Shield, Sun, Moon, Trash2, Check, Sparkles, LogIn,
} from 'lucide-react';
import type { ScanResult } from '../types';

export interface UserProfile {
  name: string;
  email: string;
  role: string;
}

export interface UserSettings {
  autoOpenDashboard: boolean;
  minAlertSeverity: 'all' | 'medium' | 'high' | 'critical';
  showAgentTelemetry: boolean;
}

export const DEFAULT_PROFILE: UserProfile = {
  name: 'InfraGuard Team',
  email: 'capstone@team.dev',
  role: 'Cloud Security Engineering',
};

export const DEFAULT_SETTINGS: UserSettings = {
  autoOpenDashboard: true,
  minAlertSeverity: 'all',
  showAgentTelemetry: true,
};

export function loadProfile(): UserProfile {
  try {
    const raw = localStorage.getItem('infraguard_profile');
    if (raw) return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return DEFAULT_PROFILE;
}

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem('infraguard_settings');
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return DEFAULT_SETTINGS;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'IG';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[1]![0] ?? ''}`.toUpperCase();
}

interface AccountModalProps {
  mode: 'profile' | 'settings' | null;
  onClose: () => void;
  onSwitchMode: (mode: 'profile' | 'settings') => void;
  profile: UserProfile;
  onSaveProfile: (next: UserProfile) => void;
  settings: UserSettings;
  onSaveSettings: (next: UserSettings) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onClearScanData: () => void;
}

export function AccountModal({
  mode,
  onClose,
  onSwitchMode,
  profile,
  onSaveProfile,
  settings,
  onSaveSettings,
  theme,
  onToggleTheme,
  onClearScanData,
}: AccountModalProps) {
  const [draftProfile, setDraftProfile] = useState<UserProfile>(profile);
  const [draftSettings, setDraftSettings] = useState<UserSettings>(settings);

  useEffect(() => {
    setDraftProfile(profile);
    setDraftSettings(settings);
  }, [profile, settings, mode]);

  if (!mode) return null;

  let scanSummary: { findings: number; readiness: number } | null = null;
  try {
    const raw = sessionStorage.getItem('infraguard_scan_result');
    if (raw) {
      const parsed = JSON.parse(raw) as ScanResult;
      scanSummary = {
        findings: parsed.findings?.length ?? 0,
        readiness: parsed.scores?.deployment_readiness ?? 0,
      };
    }
  } catch {
    // ignore
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(6px)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl overflow-hidden"
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          boxShadow: '0 24px 80px rgba(0,0,0,0.55)',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header + Tabs */}
        <div
          className="px-5 py-4 flex items-center justify-between"
          style={{ borderBottom: '1px solid var(--border)' }}
        >
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSwitchMode('profile')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all"
              style={mode === 'profile' ? {
                background: 'rgba(124,58,237,0.18)',
                color: '#A78BFA',
                border: '1px solid rgba(124,58,237,0.35)',
              } : {
                color: 'var(--text-muted)',
                border: '1px solid transparent',
              }}
            >
              <User className="w-3.5 h-3.5" /> Profile
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode('settings')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all"
              style={mode === 'settings' ? {
                background: 'rgba(124,58,237,0.18)',
                color: '#A78BFA',
                border: '1px solid rgba(124,58,237,0.35)',
              } : {
                color: 'var(--text-muted)',
                border: '1px solid transparent',
              }}
            >
              <Settings className="w-3.5 h-3.5" /> Settings
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-xl transition-colors"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        {mode === 'profile' ? (
          <form
            className="p-5 space-y-4"
            onSubmit={e => {
              e.preventDefault();
              onSaveProfile({
                name: draftProfile.name.trim() || DEFAULT_PROFILE.name,
                email: draftProfile.email.trim() || DEFAULT_PROFILE.email,
                role: draftProfile.role.trim() || DEFAULT_PROFILE.role,
              });
              onClose();
            }}
          >
            {/* Avatar + quick stats */}
            <div
              className="flex items-center gap-3.5 p-3.5 rounded-2xl"
              style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
            >
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center text-sm font-bold text-white shrink-0"
                style={{ background: 'linear-gradient(135deg, #7C3AED, #3B82F6)' }}
              >
                {getInitials(draftProfile.name)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                  {draftProfile.name || DEFAULT_PROFILE.name}
                </p>
                <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                  {draftProfile.role || DEFAULT_PROFILE.role}
                </p>
                {scanSummary && (
                  <p className="text-[11px] mt-1 font-medium" style={{ color: '#A78BFA' }}>
                    Active scan: {scanSummary.findings} findings · Readiness {scanSummary.readiness}/100
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Display Name
              </label>
              <input
                type="text"
                value={draftProfile.name}
                onChange={e => setDraftProfile(p => ({ ...p, name: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl text-sm outline-none"
                style={{
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Email
              </label>
              <input
                type="email"
                value={draftProfile.email}
                onChange={e => setDraftProfile(p => ({ ...p, email: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl text-sm outline-none"
                style={{
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Role / Team
              </label>
              <input
                type="text"
                value={draftProfile.role}
                onChange={e => setDraftProfile(p => ({ ...p, role: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl text-sm outline-none"
                style={{
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold"
                style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-glow inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white"
              >
                <Check className="w-3.5 h-3.5" /> Save Profile
              </button>
            </div>
          </form>
        ) : (
          <div className="p-5 space-y-4">
            {/* Theme */}
            <div
              className="flex items-center justify-between p-3.5 rounded-xl"
              style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
            >
              <div className="flex items-center gap-2.5">
                {theme === 'dark' ? <Moon className="w-4 h-4" style={{ color: '#A78BFA' }} /> : <Sun className="w-4 h-4" style={{ color: '#FBBF24' }} />}
                <div>
                  <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>Appearance</p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Currently using {theme === 'dark' ? 'Dark' : 'Light'} mode
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleTheme}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold"
                style={{ background: 'var(--bg-card)', color: '#A78BFA', border: '1px solid rgba(124,58,237,0.3)' }}
              >
                Switch to {theme === 'dark' ? 'Light' : 'Dark'}
              </button>
            </div>

            {/* Alert Severity Filter */}
            <div
              className="p-3.5 rounded-xl space-y-2"
              style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
            >
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4" style={{ color: '#60A5FA' }} />
                <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Minimum Alert Severity
                </p>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {(['all', 'medium', 'high', 'critical'] as const).map(level => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setDraftSettings(s => ({ ...s, minAlertSeverity: level }))}
                    className="py-1.5 rounded-lg text-[11px] font-semibold capitalize transition-all"
                    style={draftSettings.minAlertSeverity === level ? {
                      background: 'rgba(124,58,237,0.22)',
                      color: '#A78BFA',
                      border: '1px solid rgba(124,58,237,0.45)',
                    } : {
                      background: 'var(--bg-card)',
                      color: 'var(--text-muted)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            {/* Toggles */}
            <label
              className="flex items-center justify-between p-3.5 rounded-xl cursor-pointer"
              style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
            >
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4" style={{ color: '#34D399' }} />
                <div>
                  <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>Agent Telemetry</p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Show multi-agent execution breakdown</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={draftSettings.showAgentTelemetry}
                onChange={e => setDraftSettings(s => ({ ...s, showAgentTelemetry: e.target.checked }))}
                className="accent-violet-500 w-4 h-4"
              />
            </label>

            {/* Clear Scan Cache */}
            <div
              className="flex items-center justify-between p-3.5 rounded-xl"
              style={{ background: 'rgba(248,113,113,0.06)', border: '1px solid rgba(248,113,113,0.2)' }}
            >
              <div>
                <p className="text-xs font-semibold" style={{ color: '#f87171' }}>Reset Scan Session</p>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Clear cached scan results &amp; start fresh</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClearScanData();
                  onClose();
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold"
                style={{ background: 'rgba(248,113,113,0.14)', color: '#f87171', border: '1px solid rgba(248,113,113,0.3)' }}
              >
                <Trash2 className="w-3.5 h-3.5" /> Reset
              </button>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold"
                style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveSettings(draftSettings);
                  onClose();
                }}
                className="btn-glow inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white"
              >
                <Check className="w-3.5 h-3.5" /> Save Settings
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface SignedOutScreenProps {
  profile: UserProfile;
  onSignIn: (nextProfile: UserProfile) => void;
}

export function SignedOutScreen({ profile, onSignIn }: SignedOutScreenProps) {
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: 'var(--bg-page)' }}
    >
      <div
        className="w-full max-w-md rounded-2xl p-7 space-y-5"
        style={{
          background: 'var(--bg-card)',
          border: '1px solid var(--border)',
          boxShadow: '0 24px 80px rgba(0,0,0,0.5)',
        }}
      >
        <div className="text-center space-y-2">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto"
            style={{ background: 'linear-gradient(135deg, #7C3AED, #3B82F6)', boxShadow: '0 0 24px rgba(124,58,237,0.45)' }}
          >
            <Shield className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Infra<span style={{ color: '#A78BFA' }}>Guard</span> AI
          </h1>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            You signed out. Sign back in to continue scanning infrastructure.
          </p>
        </div>

        <form
          className="space-y-3.5"
          onSubmit={e => {
            e.preventDefault();
            onSignIn({
              ...profile,
              name: name.trim() || DEFAULT_PROFILE.name,
              email: email.trim() || DEFAULT_PROFILE.email,
            });
          }}
        >
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Name
            </label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-sm outline-none"
              style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-secondary)' }}>
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full px-3 py-2 rounded-xl text-sm outline-none"
              style={{ background: 'var(--bg-input)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
            />
          </div>
          <button
            type="submit"
            className="btn-glow w-full py-2.5 rounded-xl text-sm font-bold text-white inline-flex items-center justify-center gap-2"
          >
            <LogIn className="w-4 h-4" /> Sign In to Workspace
          </button>
        </form>
      </div>
    </div>
  );
}

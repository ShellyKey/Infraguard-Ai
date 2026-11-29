import { CheckCircle, XCircle, Info, AlertTriangle, X } from 'lucide-react';
import { useToast, type ToastType } from '../hooks/useToast';

const TOAST_STYLES: Record<ToastType, { bg: string; border: string; icon: typeof Info; iconColor: string }> = {
  success: { bg: 'rgba(34,197,94,0.1)',  border: 'rgba(34,197,94,0.25)',  icon: CheckCircle,   iconColor: '#4ade80' },
  error:   { bg: 'rgba(248,113,113,0.1)',border: 'rgba(248,113,113,0.25)',icon: XCircle,       iconColor: '#f87171' },
  info:    { bg: 'rgba(96,165,250,0.1)', border: 'rgba(96,165,250,0.25)', icon: Info,          iconColor: '#60a5fa' },
  warning: { bg: 'rgba(251,191,36,0.1)', border: 'rgba(251,191,36,0.25)', icon: AlertTriangle, iconColor: '#fbbf24' },
};

export function ToastContainer() {
  const { toasts, removeToast } = useToast();

  return (
    <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-2.5 pointer-events-none">
      {toasts.map((toast) => {
        const style = TOAST_STYLES[toast.type];
        const Icon = style.icon;
        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-center gap-3 px-4 py-3.5 rounded-2xl animate-slide-in min-w-[320px] max-w-md"
            style={{
              background: 'var(--bg-card)',
              border: `1px solid ${style.border}`,
              boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
              backdropFilter: 'blur(12px)',
            }}
          >
            <Icon className="w-5 h-5 shrink-0" style={{ color: style.iconColor }} />
            <p className="text-sm flex-1" style={{ color: 'var(--text-primary)' }}>{toast.message}</p>
            <button
              onClick={() => removeToast(toast.id)}
              className="p-1 rounded-lg transition-colors"
              style={{ color: 'var(--text-muted)' }}
              onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-secondary)')}
              onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

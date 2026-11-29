import { AlertCircle, RefreshCw, FileX } from 'lucide-react';

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
      <div
        className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5"
        style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.2)' }}
      >
        <AlertCircle className="w-8 h-8" style={{ color: '#F87171' }} />
      </div>
      <h3 className="text-lg font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Something went wrong</h3>
      <p className="text-sm max-w-md mb-7" style={{ color: 'var(--text-secondary)' }}>{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="btn-glow inline-flex items-center gap-2 px-5 py-2.5 text-white text-sm font-semibold rounded-xl"
        >
          <RefreshCw className="w-4 h-4" />
          Try Again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ message = 'No data to display' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
      <div
        className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5"
        style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
      >
        <FileX className="w-8 h-8" style={{ color: 'var(--text-muted)' }} />
      </div>
      <h3 className="text-lg font-semibold mb-2" style={{ color: 'var(--text-primary)' }}>Nothing here yet</h3>
      <p className="text-sm max-w-md" style={{ color: 'var(--text-secondary)' }}>{message}</p>
    </div>
  );
}

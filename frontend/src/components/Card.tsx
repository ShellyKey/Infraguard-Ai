import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  hover?: boolean;
  glow?: boolean;
  glass?: boolean;
}

export function Card({ children, className = '', onClick, hover = false, glow = false, glass = false }: CardProps) {
  return (
    <div
      onClick={onClick}
      style={{
        background: glass ? 'rgba(22,24,37,0.7)' : 'var(--bg-card)',
        border: '1px solid var(--border)',
        backdropFilter: glass ? 'blur(16px)' : undefined,
        WebkitBackdropFilter: glass ? 'blur(16px)' : undefined,
      }}
      className={`
        rounded-2xl
        ${hover ? 'transition-all duration-200 hover:border-[rgba(255,255,255,0.14)] hover:-translate-y-0.5 cursor-pointer hover:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_12px_40px_rgba(0,0,0,0.6)]' : ''}
        ${glow ? 'hover:shadow-[var(--glow-accent)] hover:border-[rgba(124,58,237,0.3)]' : ''}
        shadow-[0_0_0_1px_rgba(255,255,255,0.03),0_4px_24px_rgba(0,0,0,0.4)]
        ${className}
      `}
    >
      {children}
    </div>
  );
}

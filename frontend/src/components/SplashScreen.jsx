import React, { useEffect, useState } from 'react';
import { Cloud, Database } from 'lucide-react';
import { APP_NAME, APP_VERSION } from '../version';
import AppLogo from './AppLogo';

export default function SplashScreen({
  progress = 0,
  statusMessage = 'Carregando sua coleção...',
  isComplete = false
}) {
  const [displayProgress, setDisplayProgress] = useState(10);
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const target = Math.max(10, Math.min(100, progress));
    setDisplayProgress(prev => Math.max(prev, target));
  }, [progress]);

  useEffect(() => {
    if (isComplete) {
      setDisplayProgress(100);
      const timer = setTimeout(() => setFadingOut(true), 300);
      return () => clearTimeout(timer);
    }
  }, [isComplete]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[var(--bg-app)] text-[var(--text-primary)] p-6 transition-opacity duration-300 select-none ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center text-center max-w-xs w-full space-y-5">
        <AppLogo size="xl" />

        <div className="space-y-1">
          <div className="flex items-center justify-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight">{APP_NAME}</h1>
            <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--accent)] border border-[var(--border-subtle)]">
              v{APP_VERSION}
            </span>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Gerenciador ágil de HQs, mangás e encadernados
          </p>
        </div>

        <div className="w-full space-y-2 pt-1">
          <div className="w-full h-2 bg-[var(--bg-elevated)] rounded-full overflow-hidden border border-[var(--border-subtle)]">
            <div
              style={{ width: `${displayProgress}%` }}
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-300 ease-out"
            />
          </div>
          <div className="flex items-center justify-between text-[11px] px-0.5">
            <span className="text-[var(--text-secondary)] flex items-center gap-1.5 truncate max-w-[210px]">
              <Database className="w-3 h-3 text-[var(--accent)] shrink-0" />
              <span className="truncate">{statusMessage}</span>
            </span>
            <span className="text-[var(--accent)] font-mono font-bold">
              {Math.round(displayProgress)}%
            </span>
          </div>
        </div>

        <p className="text-[10px] text-[var(--text-muted)] flex items-center gap-1.5">
          <Cloud className="w-3 h-3" />
          <span>Sincronização segura em tempo real</span>
        </p>
      </div>
    </div>
  );
}

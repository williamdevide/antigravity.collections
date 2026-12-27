import React, { useState, useEffect } from 'react';
import {
  Mail,
  Lock,
  User,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Compass,
  ShieldCheck
} from 'lucide-react';
import {
  loginWithEmail,
  registerWithEmail,
  loginWithGoogle,
  loginWithGoogleRedirect,
  checkRedirectResult,
  resetPassword,
  setAuthPersistence,
  isKeepLoggedIn
} from '../firebase';
import { APP_NAME, APP_VERSION } from '../version';
import AppLogo from './AppLogo';
import LegalModal from './LegalModal';

export default function AuthScreen({ onGuestLogin, initialMode = 'login', onBackToLanding = null }) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'register' | 'forgot'
  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem('hq_collections_remembered_email') || '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [keepLoggedIn, setKeepLoggedIn] = useState(() => isKeepLoggedIn());
  const [acceptedTerms, setAcceptedTerms] = useState(false); // Desmarcado por padrão (LGPD)
  const [showPassword, setShowPassword] = useState(false);
  const [showRedirectOption, setShowRedirectOption] = useState(false);
  const [legalModal, setLegalModal] = useState({ open: false, tab: 'privacy' });

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    checkRedirectResult().catch((err) => {
      handleGoogleError(err);
    });
  }, []);

  const persistRememberEmail = (emailToRemember) => {
    try {
      if (keepLoggedIn && emailToRemember) {
        localStorage.setItem('hq_collections_remembered_email', emailToRemember);
      } else {
        localStorage.removeItem('hq_collections_remembered_email');
        localStorage.removeItem('hq_tracker_remembered_email');
      }
    } catch {}
  };

  const handleGoogleError = (err) => {
    const code = err?.code || '';
    if (code === 'auth/popup-blocked') {
      setShowRedirectOption(true);
      setErrorMsg('A janela de login foi bloqueada pelo navegador. Use o botão "Entrar via redirecionamento" abaixo.');
    } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      setErrorMsg('Login com Google cancelado antes da conclusão.');
    } else if (code === 'auth/unauthorized-domain') {
      setShowRedirectOption(true);
      setErrorMsg('O acesso via Google não está disponível neste endereço no momento. Entre com e-mail e senha ou continue localmente.');
    } else {
      setErrorMsg('Não foi possível entrar com o Google agora. Tente novamente ou use e-mail e senha.');
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);
    try {
      await setAuthPersistence(keepLoggedIn);
      await loginWithGoogle();
    } catch (err) {
      handleGoogleError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleRedirectLogin = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);
    try {
      await setAuthPersistence(keepLoggedIn);
      await loginWithGoogleRedirect();
    } catch (err) {
      handleGoogleError(err);
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMsg('Informe um endereço de e-mail válido.');
      return;
    }

    if (mode === 'forgot') {
      setLoading(true);
      try {
        await resetPassword(cleanEmail);
      } catch {
        // Mensagem neutra contra enumeração de contas
      } finally {
        setLoading(false);
        setSuccessMsg('Se houver uma conta associada a este e-mail, enviaremos as instruções de recuperação.');
      }
      return;
    }

    if (!password || password.length < 6) {
      setErrorMsg('A senha deve conter no mínimo 6 caracteres.');
      return;
    }

    if (mode === 'register' && !acceptedTerms) {
      setErrorMsg('Para criar sua conta, aceite os Termos de Uso e a Política de Privacidade (LGPD).');
      return;
    }

    setLoading(true);
    try {
      await setAuthPersistence(keepLoggedIn);
      if (mode === 'login') {
        await loginWithEmail(cleanEmail, password);
        persistRememberEmail(cleanEmail);
      } else {
        const cleanName = displayName.trim() || cleanEmail.split('@')[0];
        await registerWithEmail(cleanEmail, password, cleanName);
        persistRememberEmail(cleanEmail);
      }
    } catch (err) {
      const code = err?.code || '';
      if (code === 'auth/weak-password') {
        setErrorMsg('Escolha uma senha mais forte com pelo menos 6 caracteres.');
      } else if (code === 'auth/invalid-email') {
        setErrorMsg('Formato de e-mail inválido.');
      } else if (code === 'auth/too-many-requests') {
        setErrorMsg('Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.');
      } else if (mode === 'register') {
        // Mensagem unificada sem vazar existência prévia da conta
        setErrorMsg('Não foi possível concluir o cadastro com este e-mail. Se você já possui conta, tente entrar ou recuperar a senha.');
      } else {
        setErrorMsg('E-mail ou senha inválidos. Verifique os dados e tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        {onBackToLanding && (
          <button
            type="button"
            onClick={onBackToLanding}
            className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1"
          >
            <span>← Voltar para a apresentação</span>
          </button>
        )}
        {/* Marca */}
        <div className="text-center space-y-2.5">
          <div className="inline-flex items-center justify-center">
            <AppLogo size="lg" />
          </div>
          <div className="flex items-center justify-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
              {APP_NAME}
            </h1>
            <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] text-[var(--accent)] border border-[var(--border-subtle)]">
              v{APP_VERSION}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-sm mx-auto">
            Organize suas HQs, mangás e encadernados em um só lugar, com busca automática de capas e sincronização na nuvem.
          </p>
        </div>

        {/* Card de Autenticação */}
        <div className="surface-card border border-[var(--border-subtle)] rounded-2xl p-6 shadow-xl space-y-5">
          <div className="flex border-b border-[var(--border-subtle)]">
            {[
              { id: 'login', label: 'Entrar' },
              { id: 'register', label: 'Criar conta' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => { setMode(tab.id); setErrorMsg(''); setSuccessMsg(''); }}
                className={`flex-1 min-h-[42px] text-xs font-bold border-b-2 transition ${
                  mode === tab.id
                    ? 'border-[var(--accent)] text-[var(--text-primary)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[var(--status-success)] text-xs flex items-start gap-2">
              <CheckCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--text-secondary)]">Nome</label>
                <div className="relative">
                  <User className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Como quer ser chamado"
                    className="w-full min-h-[44px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-xl pl-9 pr-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[var(--text-secondary)]">E-mail</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="voce@exemplo.com"
                  className="w-full min-h-[44px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-xl pl-9 pr-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-[var(--text-secondary)]">Senha</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => { setMode('forgot'); setErrorMsg(''); setSuccessMsg(''); }}
                      className="text-[11px] text-[var(--accent)] hover:underline font-medium"
                    >
                      Esqueci minha senha
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo de 6 caracteres"
                    className="w-full min-h-[44px] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-xl pl-9 pr-10 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(v => !v)}
                    aria-label="Mostrar ou ocultar senha"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {mode !== 'forgot' && (
              <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={keepLoggedIn}
                  onChange={(e) => setKeepLoggedIn(e.target.checked)}
                  className="w-4 h-4 rounded accent-[var(--accent)]"
                />
                <span>Manter conectado neste dispositivo</span>
              </label>
            )}

            {mode === 'register' && (
              <label className="flex items-start gap-2 text-[11px] text-[var(--text-secondary)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded accent-[var(--accent)] shrink-0"
                />
                <span>
                  Li e aceito os{' '}
                  <button
                    type="button"
                    onClick={() => setLegalModal({ open: true, tab: 'terms' })}
                    className="text-[var(--accent)] font-semibold hover:underline"
                  >
                    Termos de Uso
                  </button>{' '}
                  e a{' '}
                  <button
                    type="button"
                    onClick={() => setLegalModal({ open: true, tab: 'privacy' })}
                    className="text-[var(--accent)] font-semibold hover:underline"
                  >
                    Política de Privacidade (LGPD)
                  </button>
                  .
                </span>
              </label>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold flex items-center justify-center gap-2 transition disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>
                    {mode === 'login' ? 'Entrar' : mode === 'register' ? 'Criar minha estante' : 'Enviar link'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            {mode === 'forgot' && (
              <button
                type="button"
                onClick={() => { setMode('login'); setErrorMsg(''); setSuccessMsg(''); }}
                className="w-full min-h-[40px] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Voltar para o login
              </button>
            )}
          </form>

          {mode !== 'forgot' && (
            <>
              <div className="relative flex items-center">
                <div className="flex-1 border-t border-[var(--border-subtle)]" />
                <span className="px-3 text-[10px] font-medium uppercase tracking-wider text-[var(--text-muted)]">ou</span>
                <div className="flex-1 border-t border-[var(--border-subtle)]" />
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={loading}
                  className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-bold flex items-center justify-center gap-2.5 transition disabled:opacity-50"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/>
                    <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"/>
                    <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"/>
                    <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/>
                  </svg>
                  <span>Continuar com Google</span>
                </button>

                {showRedirectOption && (
                  <button
                    type="button"
                    onClick={handleGoogleRedirectLogin}
                    disabled={loading}
                    className="w-full min-h-[40px] rounded-xl border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-semibold transition"
                  >
                    Entrar com Google via redirecionamento
                  </button>
                )}

                {onGuestLogin && (
                  <button
                    type="button"
                    onClick={onGuestLogin}
                    className="w-full min-h-[40px] rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-xs font-medium flex items-center justify-center gap-1.5 transition"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    <span>Explorar localmente (sem conta)</span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        {/* Rodapé discreto LGPD & Marca */}
        <div className="text-center space-y-1.5 text-[11px] text-[var(--text-muted)]">
          <div className="flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[var(--status-success)]" />
            <button
              type="button"
              onClick={() => setLegalModal({ open: true, tab: 'privacy' })}
              className="hover:text-[var(--text-primary)] hover:underline"
            >
              Privacidade LGPD
            </button>
            <span>•</span>
            <button
              type="button"
              onClick={() => setLegalModal({ open: true, tab: 'terms' })}
              className="hover:text-[var(--text-primary)] hover:underline"
            >
              Termos de Uso
            </button>
          </div>
          <p className="font-mono text-[10px]">Milkfed Devs &amp;&amp; Reqs Lords</p>
        </div>
      </div>

      <LegalModal
        isOpen={legalModal.open}
        initialTab={legalModal.tab}
        onClose={() => setLegalModal(prev => ({ ...prev, open: false }))}
      />
    </div>
  );
}

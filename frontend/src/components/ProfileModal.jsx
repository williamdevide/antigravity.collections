import React, { useEffect, useState } from 'react';
import {
  X,
  User,
  Mail,
  KeyRound,
  Trash2,
  CheckCircle,
  AlertCircle,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Download,
  FileJson,
  FileSpreadsheet,
  Scale,
  UserX
} from 'lucide-react';
import {
  updateUserProfile,
  changeUserPassword,
  setAuthPersistence,
  isKeepLoggedIn,
  exportUserCollection,
  deleteUserAccountCompletely
} from '../firebase';

function triggerDownload(payload) {
  const blob = new Blob([payload.content], { type: payload.mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = payload.filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function ProfileModal({
  isOpen,
  onClose,
  currentUser,
  comics = [],
  onOpenClearConfirm,
  onOpenLegal,
  onProfileUpdated,
  onAccountDeleted
}) {
  // Todos os hooks antes de qualquer retorno condicional (Rules of Hooks)
  const [displayName, setDisplayName] = useState(currentUser?.displayName || '');
  const [savingName, setSavingName] = useState(false);
  const [nameMsg, setNameMsg] = useState({ text: '', type: '' });

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPass, setSavingPass] = useState(false);
  const [passMsg, setPassMsg] = useState({ text: '', type: '' });

  const [keepLoggedIn, setKeepLoggedIn] = useState(() => isKeepLoggedIn());
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [showDeleteBox, setShowDeleteBox] = useState(false);

  useEffect(() => {
    setDisplayName(currentUser?.displayName || '');
  }, [currentUser?.displayName, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isGoogleUser = currentUser?.providerData?.some(p => p.providerId === 'google.com');

  const handleToggleKeepLoggedIn = async (e) => {
    const checked = e.target.checked;
    setKeepLoggedIn(checked);
    await setAuthPersistence(checked);
  };

  const handleUpdateName = async (e) => {
    e.preventDefault();
    setNameMsg({ text: '', type: '' });
    if (!displayName.trim()) {
      setNameMsg({ text: 'Informe um nome válido.', type: 'error' });
      return;
    }
    setSavingName(true);
    try {
      await updateUserProfile(displayName.trim());
      setNameMsg({ text: 'Nome atualizado com sucesso!', type: 'success' });
      onProfileUpdated?.();
    } catch {
      setNameMsg({ text: 'Erro ao atualizar nome. Tente novamente.', type: 'error' });
    } finally {
      setSavingName(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPassMsg({ text: '', type: '' });
    if (!newPassword || newPassword.length < 6) {
      setPassMsg({ text: 'A senha deve possuir no mínimo 6 caracteres.', type: 'error' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassMsg({ text: 'As senhas não coincidem.', type: 'error' });
      return;
    }
    setSavingPass(true);
    try {
      await changeUserPassword(newPassword);
      setPassMsg({ text: 'Senha alterada com sucesso!', type: 'success' });
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      if (err?.code === 'auth/requires-recent-login') {
        setPassMsg({ text: 'Por segurança, entre novamente na conta antes de alterar a senha.', type: 'error' });
      } else {
        setPassMsg({ text: 'Erro ao alterar a senha. Tente novamente.', type: 'error' });
      }
    } finally {
      setSavingPass(false);
    }
  };

  const handleExport = (format) => {
    triggerDownload(exportUserCollection(comics, format));
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== 'EXCLUIR') return;
    setDeletingAccount(true);
    setDeleteError('');
    try {
      await deleteUserAccountCompletely(currentUser);
      onAccountDeleted?.();
      onClose?.();
    } catch (err) {
      if (err?.code === 'auth/requires-recent-login') {
        setDeleteError('Por segurança, saia e entre novamente na sua conta para confirmar a exclusão permanente.');
      } else {
        setDeleteError('Não foi possível excluir sua conta agora. Tente novamente.');
      }
    } finally {
      setDeletingAccount(false);
    }
  };

  const userInitial = displayName
    ? displayName.charAt(0).toUpperCase()
    : currentUser?.email
      ? currentUser.email.charAt(0).toUpperCase()
      : 'U';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="surface-card border border-[var(--border-subtle)] w-full max-w-lg rounded-2xl p-5 sm:p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent)]/15 border border-[var(--accent)]/40 flex items-center justify-center text-[var(--accent)]">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">Meu Perfil</h3>
              <p className="text-[11px] text-[var(--text-secondary)]">Conta, privacidade LGPD e backup</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar perfil"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Resumo da Conta (sem UID técnico exposto) */}
        <div className="bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-xl p-4 flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-[var(--accent)] text-white font-black text-xl flex items-center justify-center shrink-0">
            {currentUser?.photoURL ? (
              <img src={currentUser.photoURL} alt={displayName} className="w-full h-full rounded-xl object-cover" />
            ) : (
              userInitial
            )}
          </div>
          <div className="overflow-hidden flex-1 min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-sm font-bold text-[var(--text-primary)] truncate">
                {displayName || 'Colecionador'}
              </h4>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]">
                {isGoogleUser ? 'Conta Google' : 'E-mail e senha'}
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] truncate flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span>{currentUser?.email || 'Modo visitante local'}</span>
            </p>
          </div>
        </div>

        {/* Atualizar Nome */}
        <form onSubmit={handleUpdateName} className="bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-3">
          <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Nome de Exibição</span>
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Seu nome"
              className="flex-1 min-h-[42px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              disabled={savingName}
              className="min-h-[42px] px-4 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-bold text-xs transition disabled:opacity-50 shrink-0"
            >
              {savingName ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Salvar'}
            </button>
          </div>
          {nameMsg.text && (
            <p className={`text-[11px] flex items-center gap-1 ${nameMsg.type === 'success' ? 'text-[var(--status-success)]' : 'text-[var(--status-danger)]'}`}>
              {nameMsg.type === 'success' ? <CheckCircle className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
              <span>{nameMsg.text}</span>
            </p>
          )}
        </form>

        {/* Alterar Senha */}
        {!isGoogleUser && currentUser && (
          <form onSubmit={handleChangePassword} className="bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-3">
            <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Alterar Senha</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Nova senha (mín. 6)"
                className="w-full min-h-[42px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
              />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirmar nova senha"
                className="w-full min-h-[42px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              {passMsg.text ? (
                <p className={`text-[11px] flex items-center gap-1 ${passMsg.type === 'success' ? 'text-[var(--status-success)]' : 'text-[var(--status-danger)]'}`}>
                  {passMsg.type === 'success' ? <CheckCircle className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
                  <span>{passMsg.text}</span>
                </p>
              ) : <div />}
              <button
                type="submit"
                disabled={savingPass}
                className="min-h-[40px] px-4 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] font-bold text-xs transition disabled:opacity-50 shrink-0"
              >
                {savingPass ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Atualizar Senha'}
              </button>
            </div>
          </form>
        )}

        {/* Exportação / Portabilidade LGPD */}
        <div className="bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Exportar Minha Coleção (Portabilidade LGPD)</span>
            </h4>
            <span className="text-[10px] font-mono text-[var(--text-muted)]">{comics.length} HQs</span>
          </div>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Baixe uma cópia completa dos seus dados a qualquer momento em JSON ou planilha CSV compatível com Excel.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleExport('json')}
              className="flex-1 min-h-[42px] px-3 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-semibold flex items-center justify-center gap-1.5 transition"
            >
              <FileJson className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Backup JSON</span>
            </button>
            <button
              type="button"
              onClick={() => handleExport('csv')}
              className="flex-1 min-h-[42px] px-3 rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-semibold flex items-center justify-center gap-1.5 transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[var(--status-success)]" />
              <span>Planilha CSV</span>
            </button>
          </div>
        </div>

        {/* Sessão */}
        <div className="p-3.5 bg-[var(--bg-elevated)] rounded-xl border border-[var(--border-subtle)] flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />
              <span>Manter conectado</span>
            </p>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Mantém a sessão ativa neste navegador.
            </p>
          </div>
          <input
            type="checkbox"
            checked={keepLoggedIn}
            onChange={handleToggleKeepLoggedIn}
            className="w-4 h-4 rounded accent-[var(--accent)] cursor-pointer shrink-0"
          />
        </div>

        {/* Termos & Privacidade */}
        {onOpenLegal && (
          <button
            type="button"
            onClick={onOpenLegal}
            className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-secondary)] text-xs font-semibold flex items-center justify-center gap-2 transition"
          >
            <Scale className="w-3.5 h-3.5" />
            <span>Termos de Uso e Política de Privacidade (LGPD)</span>
          </button>
        )}

        {/* Zona de Risco */}
        <div className="border border-rose-500/40 bg-rose-500/5 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-rose-500">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <h4 className="text-xs font-bold uppercase tracking-wider">Zona de Risco</h4>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onOpenClearConfirm}
              className="min-h-[40px] px-3 rounded-lg bg-rose-600/90 hover:bg-rose-600 text-white text-xs font-bold transition flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Zerar Coleção...</span>
            </button>
            {currentUser && (
              <button
                type="button"
                onClick={() => setShowDeleteBox(v => !v)}
                className="min-h-[40px] px-3 rounded-lg border border-rose-500/50 text-rose-500 hover:bg-rose-500/10 text-xs font-bold transition flex items-center gap-1.5"
              >
                <UserX className="w-3.5 h-3.5" />
                <span>Excluir Conta (LGPD)</span>
              </button>
            )}
          </div>

          {showDeleteBox && (
            <div className="pt-2 border-t border-rose-500/30 space-y-2">
              <p className="text-[11px] text-[var(--text-secondary)]">
                Esta ação remove permanentemente sua conta, suas HQs, configurações e dados locais. Digite <strong className="text-rose-500 font-mono">EXCLUIR</strong> para confirmar:
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="Digite EXCLUIR"
                  className="flex-1 min-h-[40px] bg-[var(--bg-surface)] border border-rose-500/40 rounded-lg px-3 text-xs text-[var(--text-primary)] font-mono focus:outline-none"
                />
                <button
                  type="button"
                  disabled={deleteConfirmText.trim().toUpperCase() !== 'EXCLUIR' || deletingAccount}
                  onClick={handleDeleteAccount}
                  className="min-h-[40px] px-3 rounded-lg bg-rose-700 hover:bg-rose-600 text-white text-xs font-bold disabled:opacity-40 transition"
                >
                  {deletingAccount ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Confirmar'}
                </button>
              </div>
              {deleteError && <p className="text-[11px] text-rose-500">{deleteError}</p>}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs font-bold transition"
        >
          Fechar
        </button>
      </div>
    </div>
  );
}

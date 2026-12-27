import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Upload,
  FileSpreadsheet,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  ArrowRight
} from 'lucide-react';
import {
  MAX_IMPORT_BYTES,
  computeSafeMergePlan,
  parseCollectionImportFile
} from '../utils/collectionImport.js';

export default function ImportCollectionModal({
  isOpen,
  onClose,
  comics = [],
  onConfirmImport
}) {
  // Todos os hooks ANTES de qualquer return condicional (Rules of Hooks)
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [detectedFormat, setDetectedFormat] = useState('');
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveDone, setSaveDone] = useState(false);
  const fileInputRef = useRef(null);

  const resetState = () => {
    setIsDragging(false);
    setSelectedFileName('');
    setDetectedFormat('');
    setPlan(null);
    setError('');
    setIsSaving(false);
    setSaveDone(false);
  };

  const handleClose = () => {
    if (isSaving) return;
    resetState();
    onClose?.();
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !isSaving) {
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isSaving, onClose]);

  if (!isOpen) return null;

  const processFile = async (file) => {
    if (!file) return;
    setError('');
    setSaveDone(false);
    setPlan(null);
    setSelectedFileName(file.name || 'arquivo');

    if (file.size > MAX_IMPORT_BYTES) {
      setError('O arquivo excede o limite máximo de 5 MB.');
      return;
    }

    try {
      const text = await file.text();
      const parsed = parseCollectionImportFile(text, file.name);
      if (parsed.comics.length === 0) {
        setError('Nenhuma série válida foi encontrada neste arquivo.');
        return;
      }
      const mergePlan = computeSafeMergePlan(comics, parsed.comics);
      if (parsed.warnings.length > 0) {
        mergePlan.warnings = [...parsed.warnings, ...mergePlan.warnings];
      }
      setDetectedFormat(parsed.format.toUpperCase());
      setPlan(mergePlan);
    } catch (err) {
      setError(err?.message || 'Não foi possível ler o arquivo selecionado.');
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) processFile(file);
  };

  const handleConfirm = async () => {
    if (!plan || plan.finalUpsertList.length === 0 || isSaving) return;
    setIsSaving(true);
    setError('');
    try {
      await onConfirmImport?.(plan.finalUpsertList);
      setSaveDone(true);
      setTimeout(() => {
        resetState();
        onClose?.();
      }, 650);
    } catch (err) {
      setError(err?.message || 'Erro ao gravar a importação na estante.');
    } finally {
      setIsSaving(false);
    }
  };

  const previewList = plan ? plan.previewItems.slice(0, 12) : [];
  const remainingPreview = plan ? Math.max(0, plan.previewItems.length - previewList.length) : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-collection-title"
    >
      <div className="surface-card border border-[var(--border-subtle)] w-full max-w-lg rounded-2xl p-5 shadow-2xl space-y-4 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3 shrink-0">
          <h3
            id="import-collection-title"
            className="font-bold text-base text-[var(--text-primary)] flex items-center gap-2"
          >
            <FileSpreadsheet className="w-4 h-4 text-[var(--accent)]" />
            <span>Importar Coleção (JSON / CSV)</span>
          </h3>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Fechar importação"
            disabled={isSaving}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-lg hover:bg-[var(--bg-hover)] transition disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto pr-1">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition min-h-[112px] flex flex-col items-center justify-center gap-2 ${
              isDragging
                ? 'border-[var(--accent)] bg-[var(--accent)]/10'
                : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--accent)]/60'
            }`}
          >
            <Upload className="w-6 h-6 text-[var(--accent)]" />
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              {selectedFileName ? selectedFileName : 'Arraste seu arquivo .JSON ou .CSV aqui'}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              {selectedFileName && detectedFormat
                ? `Formato detectado: ${detectedFormat} — clique para trocar`
                : 'ou clique para selecionar (máx. 5 MB / 2.000 séries)'}
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.csv,application/json,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            <ShieldCheck className="w-4 h-4 shrink-0 text-[var(--status-success)] mt-0.5" />
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              <strong className="text-[var(--text-primary)]">Mesclagem 100% aditiva:</strong> capas
              manuais, capas já fixadas, preços salvos e edições marcadas como{' '}
              <strong className="text-[var(--text-primary)]">Lida</strong> nunca são apagados ou
              sobrescritos.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl border border-[var(--status-danger)]/50 bg-[var(--status-danger)]/10 text-xs text-[var(--text-primary)]">
              <AlertCircle className="w-4 h-4 shrink-0 text-[var(--status-danger)] mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {saveDone && (
            <div className="flex items-center gap-2 p-3 rounded-xl border border-[var(--status-success)]/50 bg-[var(--status-success)]/10 text-xs font-medium text-[var(--text-primary)]">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[var(--status-success)]" />
              <span>Importação concluída com segurança!</span>
            </div>
          )}

          {plan && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-3 text-center">
                  <div className="font-mono text-lg font-bold text-[var(--accent)]">
                    {plan.newSeriesCount}
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)]">novas séries</div>
                </div>
                <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-3 text-center">
                  <div className="font-mono text-lg font-bold text-[var(--text-primary)]">
                    {plan.mergedSeriesCount}
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)]">séries mescladas</div>
                </div>
                <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-3 text-center">
                  <div className="font-mono text-lg font-bold text-[var(--status-success)]">
                    {plan.totalIssuesAdded}
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)]">edições adicionadas</div>
                </div>
              </div>

              {plan.warnings.length > 0 && (
                <div className="rounded-xl border border-[var(--status-warning)]/40 bg-[var(--status-warning)]/10 p-3 space-y-1">
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    Avisos ({plan.warnings.length})
                  </div>
                  <ul className="text-[11px] text-[var(--text-secondary)] list-disc pl-4 space-y-0.5 max-h-20 overflow-y-auto">
                    {plan.warnings.slice(0, 6).map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                    {plan.warnings.length > 6 && (
                      <li>... e mais {plan.warnings.length - 6} avisos.</li>
                    )}
                  </ul>
                </div>
              )}

              <div className="rounded-xl border border-[var(--border-subtle)] divide-y divide-[var(--border-subtle)] overflow-hidden">
                {previewList.map((item) => (
                  <div
                    key={`${item.action}-${item.id}`}
                    className="flex items-center justify-between gap-3 px-3 py-2 bg-[var(--bg-surface)] text-xs"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <span
                        className={`shrink-0 px-1.5 py-0.5 rounded font-semibold text-[10px] uppercase tracking-wide ${
                          item.action === 'new'
                            ? 'bg-[var(--accent)]/20 text-[var(--accent)]'
                            : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {item.action === 'new' ? 'Nova' : 'Mesclar'}
                      </span>
                      <span className="truncate font-medium text-[var(--text-primary)]">
                        {item.name}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] text-[var(--text-secondary)]">
                      {item.addedIssues > 0 ? `+${item.addedIssues} ed.` : 'Metadados'}
                    </span>
                  </div>
                ))}
                {remainingPreview > 0 && (
                  <div className="px-3 py-2 bg-[var(--bg-elevated)] text-[11px] text-[var(--text-muted)] text-center">
                    + {remainingPreview} séries na fila de importação
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 pt-2 border-t border-[var(--border-subtle)] shrink-0">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSaving}
            className="min-h-[44px] px-4 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-subtle)] text-xs font-semibold transition disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!plan || plan.finalUpsertList.length === 0 || isSaving || saveDone}
            className="flex-1 min-h-[44px] px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold transition flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {isSaving ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Importando...</span>
              </>
            ) : (
              <>
                <span>Confirmar Importação Segura</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

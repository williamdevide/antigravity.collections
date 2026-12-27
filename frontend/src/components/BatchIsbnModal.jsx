import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import {
  X,
  Camera,
  CameraOff,
  Plus,
  Minus,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Layers,
  ShieldCheck
} from 'lucide-react';
import { cleanISBN, searchComicByISBN } from '../services/isbnService.js';
import { computeSafeMergePlan } from '../utils/collectionImport.js';

const SUPPORTED_FORMATS = [
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.CODE_128
];

const SCAN_COOLDOWN_MS = 2200;

export default function BatchIsbnModal({
  isOpen,
  onClose,
  comics = [],
  onConfirmBatch
}) {
  // REGRA CRÍTICA (Rules of Hooks): 100% dos hooks antes de qualquer return condicional
  const [queue, setQueue] = useState([]);
  const [manualCode, setManualCode] = useState('');
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [cameraInitializing, setCameraInitializing] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const scannerRef = useRef(null);
  const lastScannedRef = useRef(new Map());
  const controllersRef = useRef(new Map());
  const itemSeqRef = useRef(0);
  const mountedRef = useRef(true);
  const scannerContainerId = 'batch-isbn-barcode-reader';

  const abortAllLookups = useCallback(() => {
    controllersRef.current.forEach((ctrl) => {
      try {
        ctrl.abort();
      } catch {}
    });
    controllersRef.current.clear();
  }, []);

  const stopCamera = useCallback(async () => {
    const instance = scannerRef.current;
    scannerRef.current = null;
    if (!instance) return;
    try {
      if (instance.isScanning) {
        await instance.stop();
      }
      instance.clear();
    } catch {}
  }, []);

  const enqueueCode = useCallback((rawInput) => {
    const cleaned = cleanISBN(rawInput);
    if (!cleaned) return;

    itemSeqRef.current += 1;
    const itemId = `scan_${Date.now()}_${itemSeqRef.current}`;

    const controller = new AbortController();
    controllersRef.current.set(itemId, controller);

    setQueue((prev) => [
      {
        id: itemId,
        code: cleaned,
        isbn: cleaned,
        status: 'loading',
        title: '',
        issueNumber: 1,
        publisher: 'Outras',
        brazilPublisher: '',
        mainHero: '',
        startYear: '',
        type: 'Mensal',
        isCompleted: false,
        completedUntil: null,
        synopsis: '',
        coverUrl: '',
        message: ''
      },
      ...prev
    ]);

    searchComicByISBN(cleaned)
      .then((res) => {
        if (!mountedRef.current || controller.signal.aborted) return;
        controllersRef.current.delete(itemId);

        setQueue((prev) =>
          prev.map((item) => {
            if (item.id !== itemId) return item;
            if (res?.found) {
              const isOneShotOrClosed = Boolean(res.isCompleted || res.type === 'One-Shot');
              return {
                ...item,
                status: 'found',
                isbn: res.isbn || item.code,
                title: res.title || res.fullTitle || '',
                issueNumber: Number.isInteger(res.issueNumber) && res.issueNumber > 0 ? res.issueNumber : 1,
                publisher: res.publisher || 'Outras',
                brazilPublisher: res.brazilPublisher || '',
                mainHero: res.mainHero || '',
                startYear: res.startYear || '',
                type: res.type || 'Mensal',
                isCompleted: isOneShotOrClosed,
                completedUntil: isOneShotOrClosed ? 1 : null,
                synopsis: res.synopsis || '',
                coverUrl: res.coverUrl || '',
                message: res.source ? `Fonte: ${res.source}` : 'Encontrado'
              };
            }
            return {
              ...item,
              status: 'not_found',
              isbn: res?.isbn || item.code,
              issueNumber: Number.isInteger(res?.issueNumber) && res.issueNumber > 0 ? res.issueNumber : 1,
              message: res?.error || 'Não encontrado'
            };
          })
        );
      })
      .catch(() => {
        if (!mountedRef.current || controller.signal.aborted) return;
        controllersRef.current.delete(itemId);
        setQueue((prev) =>
          prev.map((item) =>
            item.id === itemId
              ? { ...item, status: 'not_found', message: 'Falha ao consultar bases online.' }
              : item
          )
        );
      });
  }, []);

  const enqueueRef = useRef(enqueueCode);
  useEffect(() => {
    enqueueRef.current = enqueueCode;
  }, [enqueueCode]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortAllLookups();
      stopCamera();
    };
  }, [abortAllLookups, stopCamera]);

  const handleClose = useCallback(() => {
    if (isSaving) return;
    abortAllLookups();
    stopCamera();
    setQueue([]);
    setManualCode('');
    setCameraEnabled(false);
    setCameraInitializing(false);
    setCameraError('');
    setSubmitError('');
    lastScannedRef.current.clear();
    onClose?.();
  }, [isSaving, abortAllLookups, stopCamera, onClose]);

  useEffect(() => {
    if (!isOpen) {
      abortAllLookups();
      stopCamera();
      lastScannedRef.current.clear();
    }
  }, [isOpen, abortAllLookups, stopCamera]);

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

  useEffect(() => {
    if (!isOpen || !cameraEnabled) {
      stopCamera();
      return;
    }

    const session = { active: true };

    const start = async () => {
      setCameraInitializing(true);
      setCameraError('');
      try {
        const instance = new Html5Qrcode(scannerContainerId, {
          formatsToSupport: SUPPORTED_FORMATS,
          experimentalFeatures: { useBarCodeDetectorIfSupported: true },
          verbose: false
        });
        scannerRef.current = instance;

        await instance.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 250, height: 120 }, aspectRatio: 1.77 },
          (decodedText) => {
            if (!session.active) return;
            const cleaned = cleanISBN(decodedText);
            if (!cleaned) return;
            const now = Date.now();
            const last = lastScannedRef.current.get(cleaned) || 0;
            if (now - last < SCAN_COOLDOWN_MS) return;
            lastScannedRef.current.set(cleaned, now);
            try {
              navigator.vibrate?.(35);
            } catch {}
            enqueueRef.current?.(cleaned);
          },
          () => {}
        );

        if (session.active) setCameraInitializing(false);
      } catch (err) {
        console.warn('[BatchScanner] Erro ao iniciar câmera:', err?.message || err);
        if (session.active) {
          setCameraError('Câmera indisponível. Use o campo de digitação rápida abaixo.');
          setCameraInitializing(false);
          setCameraEnabled(false);
        }
      }
    };

    const timer = setTimeout(start, 120);

    return () => {
      session.active = false;
      clearTimeout(timer);
      stopCamera();
    };
  }, [isOpen, cameraEnabled, stopCamera]);

  const readyItems = useMemo(() => {
    return queue.filter((item) => item.title.trim().length > 0 && item.status !== 'loading');
  }, [queue]);

  const mergePlan = useMemo(() => {
    if (readyItems.length === 0) return null;
    const mapped = readyItems.map((item) => {
      const issueNum = Math.max(1, parseInt(item.issueNumber, 10) || 1);
      return {
        name: item.title.trim(),
        type: item.type || 'Mensal',
        publisher: item.publisher || 'Outras',
        brazilPublisher: item.brazilPublisher || '',
        mainHero: item.mainHero || '',
        startYear: item.startYear || '',
        isbn: item.isbn || item.code,
        synopsis: item.synopsis || '',
        isCompleted: Boolean(item.isCompleted),
        completedUntil: item.completedUntil ?? null,
        startFrom: 1,
        ownedNumbers: [issueNum],
        issueStates: { [String(issueNum)]: 'owned' },
        issueCovers: item.coverUrl ? { [issueNum]: item.coverUrl } : {}
      };
    });
    return computeSafeMergePlan(comics, mapped);
  }, [comics, readyItems]);

  if (!isOpen) return null;

  const handleManualSubmit = (e) => {
    e.preventDefault();
    const cleaned = cleanISBN(manualCode);
    if (!cleaned) return;
    setManualCode('');
    enqueueCode(cleaned);
  };

  const handleUpdateIssue = (id, nextValue) => {
    const parsed = parseInt(nextValue, 10);
    const safeNum = Number.isNaN(parsed) ? 1 : Math.min(10000, Math.max(1, parsed));
    setQueue((prev) => prev.map((item) => (item.id === id ? { ...item, issueNumber: safeNum } : item)));
  };

  const handleUpdateTitle = (id, nextTitle) => {
    setQueue((prev) => prev.map((item) => (item.id === id ? { ...item, title: nextTitle } : item)));
  };

  const handleRemove = (id) => {
    const ctrl = controllersRef.current.get(id);
    if (ctrl) {
      try {
        ctrl.abort();
      } catch {}
      controllersRef.current.delete(id);
    }
    setQueue((prev) => prev.filter((item) => item.id !== id));
  };

  const handleConfirm = async () => {
    if (!mergePlan || readyItems.length === 0 || isSaving) return;
    setIsSaving(true);
    setSubmitError('');
    try {
      await stopCamera();
      await onConfirmBatch?.(mergePlan.finalUpsertList);
      handleClose();
    } catch (err) {
      setSubmitError(err?.message || 'Não foi possível salvar os itens na estante.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="batch-isbn-title"
    >
      <div className="surface-card border border-[var(--border-subtle)] w-full max-w-xl rounded-2xl p-5 shadow-2xl space-y-4 max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3 shrink-0">
          <h3
            id="batch-isbn-title"
            className="font-bold text-base text-[var(--text-primary)] flex items-center gap-2"
          >
            <Layers className="w-4 h-4 text-[var(--accent)]" />
            <span>Modo Pilha de Gibis (ISBN / ISSN)</span>
          </h3>
          <button
            type="button"
            onClick={handleClose}
            disabled={isSaving}
            aria-label="Fechar scanner em lote"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-lg hover:bg-[var(--bg-hover)] transition disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleManualSubmit} className="flex items-center gap-2 shrink-0">
          <input
            type="text"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="Digite ISBN-10, ISBN-13 ou ISSN-977 e aperte Enter"
            aria-label="Código ISBN ou ISSN"
            className="flex-1 min-h-[42px] px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
          />
          <button
            type="submit"
            disabled={!cleanISBN(manualCode)}
            className="min-h-[42px] px-3.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold transition flex items-center gap-1.5 disabled:opacity-45"
          >
            <Plus className="w-4 h-4" />
            <span>Adicionar</span>
          </button>
          <button
            type="button"
            onClick={() => setCameraEnabled((prev) => !prev)}
            aria-label={cameraEnabled ? 'Desativar câmera' : 'Ativar câmera'}
            title={cameraEnabled ? 'Desativar câmera' : 'Ativar câmera contínua'}
            className={`min-h-[42px] min-w-[42px] rounded-xl border flex items-center justify-center transition ${
              cameraEnabled
                ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:bg-[var(--bg-hover)]'
            }`}
          >
            {cameraEnabled ? <CameraOff className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
          </button>
        </form>

        {cameraEnabled && (
          <div className="relative w-full h-44 bg-black rounded-xl overflow-hidden border border-[var(--border-subtle)] shrink-0 flex items-center justify-center">
            <div id={scannerContainerId} className="w-full h-full" />
            {!cameraInitializing && (
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <div className="w-60 h-24 border-2 border-[var(--accent)] rounded-lg relative">
                  <div className="absolute left-0 right-0 top-1/2 h-0.5 bg-[var(--accent)] opacity-80" />
                </div>
              </div>
            )}
            {cameraInitializing && (
              <div className="absolute inset-0 bg-black/90 flex items-center justify-center gap-2 text-xs text-slate-300">
                <RefreshCw className="w-4 h-4 text-[var(--accent)] animate-spin" />
                <span>Iniciando câmera contínua...</span>
              </div>
            )}
          </div>
        )}

        {cameraError && (
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--status-warning)]/10 border border-[var(--status-warning)]/40 text-xs text-[var(--text-primary)] shrink-0">
            <AlertCircle className="w-4 h-4 shrink-0 text-[var(--status-warning)]" />
            <span>{cameraError}</span>
          </div>
        )}

        {submitError && (
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--status-danger)]/10 border border-[var(--status-danger)]/40 text-xs text-[var(--text-primary)] shrink-0">
            <AlertCircle className="w-4 h-4 shrink-0 text-[var(--status-danger)]" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto space-y-2 min-h-[140px] pr-1">
          {queue.length === 0 ? (
            <div className="h-full min-h-[130px] rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 flex flex-col items-center justify-center text-center p-4 gap-1.5">
              <Layers className="w-6 h-6 text-[var(--text-muted)]" />
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                Nenhum código na pilha ainda.
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                Ative a câmera para escanear continuamente ou digite os códigos acima.
              </p>
            </div>
          ) : (
            queue.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-2"
              >
                <div className="flex items-start justify-between gap-2.5">
                  {item.coverUrl && (
                    <img
                      src={item.coverUrl}
                      alt={item.title || `Capa ${item.code}`}
                      referrerPolicy="no-referrer"
                      className="w-11 h-16 object-cover rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] shrink-0 shadow-sm"
                    />
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">
                        {item.code}
                      </span>
                      {item.status === 'loading' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--bg-hover)] text-[var(--text-secondary)]">
                          <RefreshCw className="w-3 h-3 animate-spin" />
                          Buscando...
                        </span>
                      )}
                      {item.status === 'found' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--status-success)]/15 text-[var(--status-success)]">
                          <CheckCircle2 className="w-3 h-3" />
                          Encontrado
                        </span>
                      )}
                      {item.isCompleted && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)]/30">
                          One-Shot • Encerrada
                        </span>
                      )}
                      {item.status === 'not_found' && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--status-warning)]/15 text-[var(--status-warning)]">
                          <AlertCircle className="w-3 h-3" />
                          Não encontrado
                        </span>
                      )}
                    </div>

                    {item.status !== 'loading' && (
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => handleUpdateTitle(item.id, e.target.value)}
                        placeholder="Informe o título para incluir manualmente"
                        aria-label={`Título para ${item.code}`}
                        className="w-full min-h-[36px] px-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                      />
                    )}

                    {item.message && item.status !== 'found' && (
                      <p className="text-[11px] text-[var(--text-muted)] leading-snug">
                        {item.message}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemove(item.id)}
                    aria-label={`Remover ${item.code}`}
                    className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--status-danger)] hover:bg-[var(--bg-hover)] transition shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--border-subtle)]/60">
                  <span className="text-[11px] text-[var(--text-secondary)]">Nº da edição</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleUpdateIssue(item.id, item.issueNumber - 1)}
                      aria-label="Diminuir edição"
                      className="min-w-[40px] min-h-[40px] rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={10000}
                      value={item.issueNumber}
                      onChange={(e) => handleUpdateIssue(item.id, e.target.value)}
                      aria-label="Número da edição"
                      className="w-16 min-h-[40px] text-center font-mono text-xs font-semibold rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)]"
                    />
                    <button
                      type="button"
                      onClick={() => handleUpdateIssue(item.id, item.issueNumber + 1)}
                      aria-label="Aumentar edição"
                      className="min-w-[40px] min-h-[40px] rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <p className="text-[10px] text-[var(--text-muted)] flex items-center gap-1.5 shrink-0">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[var(--status-success)]" />
          <span>Privacidade LGPD: vídeo processado apenas localmente. Mesclagem aditiva preserva capas e estados salvos.</span>
        </p>

        <div className="flex items-center gap-2 pt-2 border-t border-[var(--border-subtle)] shrink-0">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSaving}
            className="min-h-[44px] px-4 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-subtle)] text-xs font-semibold transition disabled:opacity-50"
          >
            Fechar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={readyItems.length === 0 || !mergePlan || isSaving}
            className="flex-1 min-h-[44px] px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold transition flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {isSaving ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Salvando lote...</span>
              </>
            ) : (
              <span>
                Adicionar {readyItems.length} {readyItems.length === 1 ? 'item' : 'itens'} à estante
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

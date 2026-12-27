import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { X, Camera, AlertCircle, RefreshCw, ShieldCheck } from 'lucide-react';

const SUPPORTED_FORMATS = [
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.CODE_128
];

export default function BarcodeScannerModal({ isOpen, onClose, onScanSuccess }) {
  // Todos os hooks SEMPRE executados antes de qualquer retorno condicional (Rules of Hooks)
  const [scanError, setScanError] = useState('');
  const [isInitializing, setIsInitializing] = useState(true);
  const html5QrCodeRef = useRef(null);
  const hasScannedRef = useRef(false);
  const onScanSuccessRef = useRef(onScanSuccess);
  const scannerContainerId = 'interactive-barcode-reader';

  useEffect(() => {
    onScanSuccessRef.current = onScanSuccess;
  }, [onScanSuccess]);

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    hasScannedRef.current = false;
    setIsInitializing(true);
    setScanError('');

    const startScanner = async () => {
      try {
        const html5QrCode = new Html5Qrcode(scannerContainerId, {
          formatsToSupport: SUPPORTED_FORMATS,
          experimentalFeatures: { useBarCodeDetectorIfSupported: true },
          verbose: false
        });
        html5QrCodeRef.current = html5QrCode;

        await html5QrCode.start(
          { facingMode: 'environment' },
          { fps: 12, qrbox: { width: 260, height: 150 }, aspectRatio: 1.0 },
          (decodedText) => {
            if (!isMounted || hasScannedRef.current) return;
            hasScannedRef.current = true;
            try {
              navigator.vibrate?.([35, 25, 35]);
            } catch {}

            const finish = () => onScanSuccessRef.current?.(decodedText);
            if (html5QrCode.isScanning) {
              html5QrCode.stop().then(() => {
                html5QrCode.clear();
                finish();
              }).catch(finish);
            } else {
              finish();
            }
          },
          () => {}
        );

        if (isMounted) setIsInitializing(false);
      } catch (err) {
        console.warn('[Scanner] Erro ao inicializar câmera:', err?.message || err);
        if (isMounted) {
          setScanError('Não foi possível acessar a câmera. Verifique as permissões do navegador ou digite o ISBN/ISSN manualmente.');
          setIsInitializing(false);
        }
      }
    };

    const timer = setTimeout(startScanner, 150);

    return () => {
      isMounted = false;
      clearTimeout(timer);
      const instance = html5QrCodeRef.current;
      html5QrCodeRef.current = null;
      if (instance) {
        try {
          if (instance.isScanning) {
            instance.stop().then(() => instance.clear()).catch(() => {});
          } else {
            instance.clear();
          }
        } catch {}
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleClose = () => {
    const instance = html5QrCodeRef.current;
    if (instance && instance.isScanning) {
      instance.stop().then(() => {
        instance.clear();
        onClose();
      }).catch(() => onClose());
    } else {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="surface-card border border-[var(--border-subtle)] w-full max-w-sm rounded-2xl p-5 shadow-2xl space-y-4 relative overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <h3 className="font-bold text-base text-[var(--text-primary)] flex items-center gap-2">
            <Camera className="w-4 h-4 text-[var(--accent)]" />
            <span>Escanear Código (ISBN / ISSN)</span>
          </h3>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Fechar scanner"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] rounded-lg hover:bg-[var(--bg-hover)] transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[var(--text-secondary)]">
          Aponte a câmera para o código de barras no verso da HQ, mangá ou encadernado.
        </p>

        <div className="relative w-full aspect-square bg-black rounded-xl overflow-hidden border border-[var(--border-subtle)] flex flex-col items-center justify-center">
          <div id={scannerContainerId} className="w-full h-full" />

          {!scanError && !isInitializing && (
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className="w-64 h-36 border-2 border-[var(--accent)] rounded-lg relative">
                <div className="absolute left-0 right-0 top-1/2 h-0.5 bg-[var(--accent)] opacity-80" />
                <span className="absolute -top-6 left-0 right-0 text-center text-[10px] font-mono text-[var(--accent-secondary)] uppercase tracking-wider">
                  Alinhe o Código Aqui
                </span>
              </div>
            </div>
          )}

          {isInitializing && (
            <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center gap-2 text-slate-300">
              <RefreshCw className="w-6 h-6 text-[var(--accent)] animate-spin" />
              <span className="text-xs">Iniciando câmera...</span>
            </div>
          )}

          {scanError && (
            <div className="absolute inset-0 bg-black/95 p-4 flex flex-col items-center justify-center text-center gap-3">
              <AlertCircle className="w-8 h-8 text-[var(--accent)]" />
              <p className="text-xs text-slate-200 font-medium">{scanError}</p>
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 rounded-lg bg-[var(--accent)] text-white text-xs font-semibold transition"
              >
                Digitar Manualmente
              </button>
            </div>
          )}
        </div>

        <p className="text-[10px] text-[var(--text-muted)] flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[var(--status-success)]" />
          <span>Privacidade LGPD: o vídeo é processado apenas localmente no seu dispositivo e nunca é gravado ou enviado.</span>
        </p>

        <button
          type="button"
          onClick={handleClose}
          className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-subtle)] text-xs font-semibold transition"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
}

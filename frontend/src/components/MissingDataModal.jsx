import React, { useState, useMemo, useRef } from 'react';
import {
  X,
  Sparkles,
  Check,
  AlertCircle,
  Loader2,
  Database,
  FileText,
  Calendar,
  Building2,
  Shield,
  Image as ImageIcon,
  Play,
  Square,
  CheckCircle2
} from 'lucide-react';

/**
 * Calcula quais campos de metadados e quantas capas estão realmente faltando em uma HQ
 */
export function analyzeComicMissingData(comic) {
  if (!comic) {
    return {
      missingSynopsis: false,
      missingStartYear: false,
      missingBrazilPublisher: false,
      missingMainHero: false,
      missingCoversCount: 0,
      missingIssueNums: [],
      hasMissingMetadata: false,
      totalMissingItems: 0
    };
  }

  const missingSynopsis = !(comic.synopsis || comic.description || '').trim();
  const missingStartYear = !(comic.startYear || '').trim();
  const missingBrazilPublisher = !(comic.brazilPublisher || '').trim();
  const missingMainHero = !(comic.mainHero || '').trim();

  const startFrom = typeof comic.startFrom === 'number' && comic.startFrom > 1 ? comic.startFrom : 1;
  const initialChunkStart = Math.floor((startFrom - 1) / 10) * 10 + 1;
  const ownedNumbers = comic.ownedNumbers || [];

  let currentLimit = initialChunkStart + 9;
  if (ownedNumbers.length > 0) {
    const highestOwned = Math.max(...ownedNumbers);
    if (highestOwned % 10 === 0) {
      currentLimit = Math.max(currentLimit, highestOwned + 10);
    } else {
      currentLimit = Math.max(currentLimit, Math.ceil(highestOwned / 10) * 10);
    }
  }
  if (comic.isCompleted && comic.completedUntil) {
    currentLimit = comic.completedUntil;
  }

  const missingIssueNums = [];
  const covers = comic.issueCovers || {};
  const manual = comic.manualCovers || {};
  for (let n = initialChunkStart; n <= currentLimit; n++) {
    if (!covers[n] && !manual[n]) {
      missingIssueNums.push(n);
    }
  }

  const metaCount =
    (missingSynopsis ? 1 : 0) +
    (missingStartYear ? 1 : 0) +
    (missingBrazilPublisher ? 1 : 0) +
    (missingMainHero ? 1 : 0);

  return {
    missingSynopsis,
    missingStartYear,
    missingBrazilPublisher,
    missingMainHero,
    missingCoversCount: missingIssueNums.length,
    missingIssueNums,
    hasMissingMetadata: metaCount > 0,
    totalMissingItems: metaCount + missingIssueNums.length
  };
}

/**
 * Central "Completar Dados Faltantes" (Individual ou em Lote)
 * Preenche ESTRITAMENTE apenas campos em branco / edições sem capa fixada.
 */
export default function MissingDataModal({
  isOpen,
  onClose,
  comics = [],
  targetComicId = null,
  onCompleteComicMissingData
}) {
  const [fieldsConfig, setFieldsConfig] = useState({
    synopsis: true,
    startYear: true,
    brazilPublisher: true,
    mainHero: true,
    covers: false
  });

  const [isRunningBatch, setIsRunningBatch] = useState(false);
  const [runningComicId, setRunningComicId] = useState(null);
  const [progress, setProgress] = useState({ current: 0, total: 0, currentName: '' });
  const [logs, setLogs] = useState([]);
  const stopRequestedRef = useRef(false);

  const itemsWithAnalysis = useMemo(() => {
    const baseList = targetComicId
      ? comics.filter(c => c.id === targetComicId)
      : comics;

    return baseList.map(comic => ({
      comic,
      analysis: analyzeComicMissingData(comic)
    }));
  }, [comics, targetComicId]);

  // Filtra apenas HQs que possuem algo faltando conforme os checkboxes ativos
  const actionableItems = useMemo(() => {
    return itemsWithAnalysis.filter(({ analysis }) => {
      if (fieldsConfig.synopsis && analysis.missingSynopsis) return true;
      if (fieldsConfig.startYear && analysis.missingStartYear) return true;
      if (fieldsConfig.brazilPublisher && analysis.missingBrazilPublisher) return true;
      if (fieldsConfig.mainHero && analysis.missingMainHero) return true;
      if (fieldsConfig.covers && analysis.missingCoversCount > 0) return true;
      return false;
    });
  }, [itemsWithAnalysis, fieldsConfig]);

  if (!isOpen) return null;

  const toggleField = (fieldKey) => {
    if (isRunningBatch) return;
    setFieldsConfig(prev => ({ ...prev, [fieldKey]: !prev[fieldKey] }));
  };

  const handleRunSingle = async (comicId) => {
    if (isRunningBatch || runningComicId) return;
    setRunningComicId(comicId);
    try {
      const result = await onCompleteComicMissingData(comicId, fieldsConfig);
      if (result) {
        setLogs(prev => [result, ...prev.slice(0, 14)]);
      }
    } finally {
      setRunningComicId(null);
    }
  };

  const handleRunAll = async () => {
    if (isRunningBatch || actionableItems.length === 0) return;
    stopRequestedRef.current = false;
    setIsRunningBatch(true);
    setLogs([]);

    const queue = actionableItems.map(item => ({
      id: item.comic.id,
      name: item.comic.name
    }));

    setProgress({ current: 0, total: queue.length, currentName: '' });

    for (let i = 0; i < queue.length; i++) {
      if (stopRequestedRef.current) break;
      const target = queue[i];
      setRunningComicId(target.id);
      setProgress({ current: i + 1, total: queue.length, currentName: target.name });

      try {
        const result = await onCompleteComicMissingData(target.id, fieldsConfig);
        if (result) {
          setLogs(prev => [result, ...prev.slice(0, 29)]);
        }
      } catch (err) {
        setLogs(prev => [
          { comicName: target.name, updatedFields: [], updatedCovers: 0, error: err.message },
          ...prev.slice(0, 29)
        ]);
      }

      if (stopRequestedRef.current) break;
      await new Promise(r => setTimeout(r, 200));
    }

    setRunningComicId(null);
    setIsRunningBatch(false);
  };

  const handleStopBatch = () => {
    stopRequestedRef.current = true;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fadeIn font-sans">
      <div className="bg-[#0D1527] border border-indigo-500/50 w-full max-w-xl rounded-3xl p-4 sm:p-6 shadow-2xl space-y-4 max-h-[90vh] flex flex-col">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-300 shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-white truncate">
                {targetComicId && itemsWithAnalysis[0]
                  ? `Completar Faltantes: ${itemsWithAnalysis[0].comic.name}`
                  : 'Central: Completar Dados Faltantes'}
              </h3>
              <p className="text-[11px] text-slate-400 truncate">
                Busca somente informações vazias sem alterar nada já gravado
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (isRunningBatch) handleStopBatch();
              onClose();
            }}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition shrink-0"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Garantia de Segurança de Dados */}
        <div className="p-2.5 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-[11px] text-emerald-200 flex items-center gap-2 shrink-0">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            <strong>Proteção Ativa:</strong> Somente campos em branco serão preenchidos. Capas fixadas, coladas e dados existentes nunca são alterados.
          </span>
        </div>

        {/* Seleção do que buscar */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 space-y-2 shrink-0">
          <span className="text-[11px] font-bold text-slate-300 block">
            Escolha o que deseja preencher quando estiver vazio:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {[
              { key: 'synopsis', label: 'Sinopse / Descrição', icon: FileText },
              { key: 'startYear', label: 'Ano de Início', icon: Calendar },
              { key: 'brazilPublisher', label: 'Editora BR', icon: Building2 },
              { key: 'mainHero', label: 'Herói / Grupo', icon: Shield },
              { key: 'covers', label: 'Capas Faltantes', icon: ImageIcon }
            ].map(({ key, label, icon: Icon }) => {
              const active = fieldsConfig[key];
              return (
                <button
                  key={key}
                  type="button"
                  disabled={isRunningBatch}
                  onClick={() => toggleField(key)}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border flex items-center gap-1.5 transition cursor-pointer active:scale-95 ${
                    active
                      ? 'bg-indigo-600/30 border-indigo-400 text-white shadow-sm'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                  } disabled:opacity-50`}
                >
                  <span className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${active ? 'bg-indigo-500 border-indigo-400 text-white' : 'border-slate-600'}`}>
                    {active && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </span>
                  <Icon className="w-3 h-3 text-indigo-300" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Barra de Ação em Lote / Progresso */}
        <div className="flex items-center justify-between gap-2 bg-slate-950/90 border border-slate-800 rounded-xl p-2.5 shrink-0">
          <div className="text-xs min-w-0">
            {isRunningBatch ? (
              <div className="flex items-center gap-2 text-amber-300 font-semibold">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span className="truncate">
                  Processando {progress.current}/{progress.total}: {progress.currentName}
                </span>
              </div>
            ) : (
              <span className="text-slate-300">
                <strong className="text-amber-400">{actionableItems.length}</strong>{' '}
                {actionableItems.length === 1 ? 'publicação com pendências' : 'publicações com pendências'}
              </span>
            )}
          </div>

          {isRunningBatch ? (
            <button
              type="button"
              onClick={handleStopBatch}
              className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 transition shrink-0 cursor-pointer"
            >
              <Square className="w-3 h-3 fill-white" />
              <span>Parar</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleRunAll}
              disabled={actionableItems.length === 0 || Boolean(runningComicId)}
              className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 transition shrink-0 cursor-pointer shadow-md shadow-indigo-600/20"
            >
              <Play className="w-3 h-3 fill-white" />
              <span>Completar {actionableItems.length > 1 ? `Todas (${actionableItems.length})` : 'Agora'}</span>
            </button>
          )}
        </div>

        {/* Lista de HQs com Pendências */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-[160px] custom-scrollbar">
          {actionableItems.length === 0 ? (
            <div className="py-10 text-center space-y-2 bg-slate-950/50 rounded-2xl border border-dashed border-slate-800">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
              <p className="text-xs font-bold text-white">Tudo Completo!</p>
              <p className="text-[11px] text-slate-400 px-4">
                Nenhum dos campos selecionados está faltando nas publicações analisadas.
              </p>
            </div>
          ) : (
            actionableItems.map(({ comic, analysis }) => {
              const isThisRunning = runningComicId === comic.id;
              return (
                <div
                  key={comic.id}
                  className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 hover:border-slate-700 flex items-center justify-between gap-2.5 transition"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <h4 className="text-xs font-bold text-white truncate">{comic.name}</h4>
                      <span className="text-[10px] text-slate-400 shrink-0">({comic.publisher || 'Marvel'})</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {fieldsConfig.synopsis && analysis.missingSynopsis && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold">
                          Falta Sinopse
                        </span>
                      )}
                      {fieldsConfig.startYear && analysis.missingStartYear && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-semibold">
                          Falta Ano
                        </span>
                      )}
                      {fieldsConfig.brazilPublisher && analysis.missingBrazilPublisher && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30 font-semibold">
                          Falta Editora BR
                        </span>
                      )}
                      {fieldsConfig.mainHero && analysis.missingMainHero && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30 font-semibold">
                          Falta Herói
                        </span>
                      )}
                      {fieldsConfig.covers && analysis.missingCoversCount > 0 && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-semibold">
                          {analysis.missingCoversCount} capa(s) pendente(s)
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRunSingle(comic.id)}
                    disabled={isRunningBatch || Boolean(runningComicId)}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-slate-700 hover:border-indigo-400 text-[11px] font-bold flex items-center gap-1 transition shrink-0 disabled:opacity-40 cursor-pointer"
                  >
                    {isThisRunning ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin" />
                        <span>Buscando...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3 h-3" />
                        <span>Completar</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Histórico Rápido da Sessão */}
        {logs.length > 0 && (
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 max-h-28 overflow-y-auto space-y-1 text-[11px] custom-scrollbar shrink-0">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Últimas atualizações:
            </span>
            {logs.map((log, i) => (
              <div key={i} className="flex items-center justify-between gap-2 text-slate-300">
                <span className="truncate font-semibold">{log.comicName}</span>
                {log.error ? (
                  <span className="text-rose-400 text-[10px] shrink-0 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> Erro
                  </span>
                ) : (log.updatedFields?.length > 0 || log.updatedCovers > 0) ? (
                  <span className="text-emerald-400 text-[10px] shrink-0">
                    +{log.updatedFields?.length || 0} campo(s){log.updatedCovers ? `, +${log.updatedCovers} capa(s)` : ''}
                  </span>
                ) : (
                  <span className="text-slate-500 text-[10px] shrink-0">Nada novo na web</span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

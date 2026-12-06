import React, { useState, useMemo, useRef, useEffect } from 'react';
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
  Search,
  Square,
  CheckCircle2,
  Trash2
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
 * Central "Completar Dados Faltantes" (Fluxo em 2 Passos: Buscar ➔ Revisar/Editar ➔ Confirmar e Salvar)
 */
export default function MissingDataModal({
  isOpen,
  onClose,
  comics = [],
  targetComicId = null,
  onPreviewMissingData,
  onApplyMissingData
}) {
  const [fieldsConfig, setFieldsConfig] = useState({
    synopsis: true,
    startYear: true,
    brazilPublisher: true,
    mainHero: true,
    covers: false
  });

  const [isSearchingBatch, setIsSearchingBatch] = useState(false);
  const [searchingComicId, setSearchingComicId] = useState(null);
  const [savingComicId, setSavingComicId] = useState(null);
  const [isSavingAll, setIsSavingAll] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0, currentName: '' });

  // Mapa de rascunhos revisáveis: { [comicId]: { status, comicName, values, selected, sources, covers, message } }
  const [previews, setPreviews] = useState({});
  const stopRequestedRef = useRef(false);

  // Limpa rascunhos antigos quando abre outro alvo
  useEffect(() => {
    if (!isOpen) {
      setIsSearchingBatch(false);
      setSearchingComicId(null);
      setSavingComicId(null);
      setIsSavingAll(false);
      stopRequestedRef.current = true;
    } else {
      setPreviews({});
    }
  }, [isOpen, targetComicId]);

  const itemsWithAnalysis = useMemo(() => {
    const baseList = targetComicId
      ? comics.filter(c => c.id === targetComicId)
      : comics;

    return baseList.map(comic => ({
      comic,
      analysis: analyzeComicMissingData(comic)
    }));
  }, [comics, targetComicId]);

  const actionableItems = useMemo(() => {
    return itemsWithAnalysis.filter(({ comic, analysis }) => {
      if (previews[comic.id]) return true;
      if (fieldsConfig.synopsis && analysis.missingSynopsis) return true;
      if (fieldsConfig.startYear && analysis.missingStartYear) return true;
      if (fieldsConfig.brazilPublisher && analysis.missingBrazilPublisher) return true;
      if (fieldsConfig.mainHero && analysis.missingMainHero) return true;
      if (fieldsConfig.covers && analysis.missingCoversCount > 0) return true;
      return false;
    });
  }, [itemsWithAnalysis, fieldsConfig, previews]);

  const readyToConfirmIds = useMemo(() => {
    return Object.entries(previews)
      .filter(([, p]) => p && p.status === 'ready' && (
        Object.entries(p.selected || {}).some(([k, checked]) => checked && String(p.values?.[k] || '').trim()) ||
        (p.covers && p.covers.length > 0 && p.selectedCovers)
      ))
      .map(([id]) => id);
  }, [previews]);

  if (!isOpen) return null;

  const toggleField = (fieldKey) => {
    if (isSearchingBatch || isSavingAll) return;
    setFieldsConfig(prev => ({ ...prev, [fieldKey]: !prev[fieldKey] }));
  };

  const runPreviewForComic = async (comicId) => {
    const preview = await onPreviewMissingData(comicId, fieldsConfig);
    if (!preview) return;

    const { comicName, fields = {}, sources = {}, covers = [] } = preview;
    const hasFields = Object.keys(fields).length > 0;
    const hasCovers = covers.length > 0;

    if (!hasFields && !hasCovers) {
      setPreviews(prev => ({
        ...prev,
        [comicId]: {
          status: 'empty',
          comicName,
          values: {},
          selected: {},
          sources: {},
          covers: [],
          selectedCovers: false,
          message: 'Nenhum dado confiável encontrado na web para os campos faltantes desta HQ.'
        }
      }));
      return;
    }

    const selected = {};
    Object.keys(fields).forEach(k => {
      selected[k] = Boolean(String(fields[k] || '').trim());
    });

    setPreviews(prev => ({
      ...prev,
      [comicId]: {
        status: 'ready',
        comicName,
        values: { ...fields },
        selected,
        sources,
        covers,
        selectedCovers: hasCovers,
        message: ''
      }
    }));
  };

  const handleSearchSingle = async (comicId) => {
    if (isSearchingBatch || searchingComicId || isSavingAll) return;
    setSearchingComicId(comicId);
    try {
      await runPreviewForComic(comicId);
    } finally {
      setSearchingComicId(null);
    }
  };

  const handleSearchAll = async () => {
    if (isSearchingBatch || isSavingAll || actionableItems.length === 0) return;
    stopRequestedRef.current = false;
    setIsSearchingBatch(true);

    const queue = actionableItems.map(item => ({ id: item.comic.id, name: item.comic.name }));
    setProgress({ current: 0, total: queue.length, currentName: '' });

    for (let i = 0; i < queue.length; i++) {
      if (stopRequestedRef.current) break;
      const target = queue[i];
      setSearchingComicId(target.id);
      setProgress({ current: i + 1, total: queue.length, currentName: target.name });
      try {
        await runPreviewForComic(target.id);
      } catch (err) {
        setPreviews(prev => ({
          ...prev,
          [target.id]: {
            status: 'error',
            comicName: target.name,
            message: err?.message || 'Erro ao buscar informações.'
          }
        }));
      }
      if (stopRequestedRef.current) break;
      await new Promise(r => setTimeout(r, 150));
    }

    setSearchingComicId(null);
    setIsSearchingBatch(false);
  };

  const handleConfirmSingle = async (comicId) => {
    const p = previews[comicId];
    if (!p || p.status !== 'ready') return;

    const patch = {};
    ['synopsis', 'startYear', 'brazilPublisher', 'mainHero'].forEach(k => {
      if (p.selected?.[k] && String(p.values?.[k] || '').trim()) {
        patch[k] = String(p.values[k]).trim();
      }
    });
    const approvedCovers = p.selectedCovers ? (p.covers || []) : [];

    if (Object.keys(patch).length === 0 && approvedCovers.length === 0) {
      return;
    }

    setSavingComicId(comicId);
    try {
      const res = await onApplyMissingData(comicId, patch, approvedCovers);
      if (res?.ok) {
        setPreviews(prev => ({
          ...prev,
          [comicId]: {
            ...prev[comicId],
            status: 'saved',
            savedCount: Object.keys(patch).length,
            savedCovers: approvedCovers.length,
            message: `Salvo com sucesso (${Object.keys(patch).length} campo(s)${approvedCovers.length ? `, +${approvedCovers.length} sugestão(ões) de capa` : ''}).`
          }
        }));
      } else {
        setPreviews(prev => ({
          ...prev,
          [comicId]: {
            ...prev[comicId],
            status: 'error',
            message: res?.error || 'Erro ao gravar dados na nuvem.'
          }
        }));
      }
    } finally {
      setSavingComicId(null);
    }
  };

  const handleConfirmAllReady = async () => {
    if (readyToConfirmIds.length === 0 || isSavingAll) return;
    setIsSavingAll(true);
    for (const id of readyToConfirmIds) {
      await handleConfirmSingle(id);
    }
    setIsSavingAll(false);
  };

  const handleDiscardPreview = (comicId) => {
    setPreviews(prev => {
      const next = { ...prev };
      delete next[comicId];
      return next;
    });
  };

  const updatePreviewValue = (comicId, fieldKey, newVal) => {
    setPreviews(prev => {
      const current = prev[comicId];
      if (!current) return prev;
      return {
        ...prev,
        [comicId]: {
          ...current,
          values: { ...current.values, [fieldKey]: newVal },
          selected: { ...current.selected, [fieldKey]: Boolean(newVal.trim()) }
        }
      };
    });
  };

  const togglePreviewCheck = (comicId, fieldKey) => {
    setPreviews(prev => {
      const current = prev[comicId];
      if (!current) return prev;
      return {
        ...prev,
        [comicId]: {
          ...current,
          selected: { ...current.selected, [fieldKey]: !current.selected?.[fieldKey] }
        }
      };
    });
  };

  const FIELD_LABELS = [
    { key: 'synopsis', label: 'Sinopse / Descrição', icon: FileText, isTextarea: true },
    { key: 'startYear', label: 'Ano de Início', icon: Calendar, isTextarea: false },
    { key: 'brazilPublisher', label: 'Editora no Brasil', icon: Building2, isTextarea: false },
    { key: 'mainHero', label: 'Herói / Grupo Principal', icon: Shield, isTextarea: false }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fadeIn font-sans">
      <div className="bg-[#0D1527] border border-indigo-500/50 w-full max-w-2xl rounded-3xl p-4 sm:p-6 shadow-2xl space-y-4 max-h-[92vh] flex flex-col">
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
                Busca ➔ Você revisa e edita na tela ➔ Confirma para salvar somente campos vazios
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (isSearchingBatch) stopRequestedRef.current = true;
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
            <strong>Revisão Obrigatória:</strong> Nada é gravado sem sua confirmação. Capas fixadas e dados existentes permanecem protegidos.
          </span>
        </div>

        {/* Seleção do que buscar */}
        <div className="bg-slate-950/70 border border-slate-800 rounded-2xl p-3 space-y-2 shrink-0">
          <span className="text-[11px] font-bold text-slate-300 block">
            Campos vazios a pesquisar:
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
                  disabled={isSearchingBatch || isSavingAll}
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

        {/* Barra de Ação em Lote / Confirmação */}
        <div className="flex items-center justify-between gap-2 bg-slate-950/90 border border-slate-800 rounded-xl p-2.5 shrink-0 flex-wrap">
          <div className="text-xs min-w-0">
            {isSearchingBatch ? (
              <div className="flex items-center gap-2 text-amber-300 font-semibold">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span className="truncate">
                  Buscando {progress.current}/{progress.total}: {progress.currentName}
                </span>
              </div>
            ) : (
              <span className="text-slate-300">
                <strong className="text-amber-400">{actionableItems.length}</strong>{' '}
                {actionableItems.length === 1 ? 'publicação analisada' : 'publicações com pendências'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {readyToConfirmIds.length > 0 && !isSearchingBatch && (
              <button
                type="button"
                onClick={handleConfirmAllReady}
                disabled={isSavingAll}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 transition shrink-0 cursor-pointer shadow-md shadow-emerald-600/20"
              >
                {isSavingAll ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5 stroke-[3]" />}
                <span>Confirmar Todos ({readyToConfirmIds.length})</span>
              </button>
            )}

            {isSearchingBatch ? (
              <button
                type="button"
                onClick={() => { stopRequestedRef.current = true; }}
                className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 transition shrink-0 cursor-pointer"
              >
                <Square className="w-3 h-3 fill-white" />
                <span>Parar</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSearchAll}
                disabled={actionableItems.length === 0 || Boolean(searchingComicId) || isSavingAll}
                className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 transition shrink-0 cursor-pointer shadow-md shadow-indigo-600/20"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Buscar {actionableItems.length > 1 ? `Faltantes (${actionableItems.length})` : 'Faltantes'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Lista de HQs + Cards de Revisão */}
        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 min-h-[180px] custom-scrollbar">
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
              const isThisSearching = searchingComicId === comic.id;
              const isThisSaving = savingComicId === comic.id;
              const p = previews[comic.id];

              return (
                <div
                  key={comic.id}
                  className={`p-3 rounded-2xl border transition space-y-3 ${
                    p?.status === 'ready'
                      ? 'bg-indigo-950/30 border-indigo-500/60 shadow-lg'
                      : p?.status === 'saved'
                      ? 'bg-emerald-950/25 border-emerald-500/40'
                      : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {/* Linha Principal */}
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <h4 className="text-xs sm:text-sm font-bold text-white truncate">{comic.name}</h4>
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
                            {analysis.missingCoversCount} capa(s) sem fixar
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSearchSingle(comic.id)}
                      disabled={isSearchingBatch || Boolean(searchingComicId) || isThisSaving || isSavingAll}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-slate-700 hover:border-indigo-400 text-[11px] font-bold flex items-center gap-1 transition shrink-0 disabled:opacity-40 cursor-pointer"
                    >
                      {isThisSearching ? (
                        <>
                          <Loader2 className="w-3 h-3 animate-spin" />
                          <span>Buscando...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3 h-3" />
                          <span>{p ? 'Rebuscar' : 'Buscar'}</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Feedback: Nada encontrado ou Erro */}
                  {p && (p.status === 'empty' || p.status === 'error') && (
                    <div className={`p-2.5 rounded-xl text-[11px] flex items-center justify-between gap-2 border ${
                      p.status === 'error'
                        ? 'bg-rose-950/50 border-rose-500/40 text-rose-200'
                        : 'bg-slate-900/80 border-slate-700 text-slate-300'
                    }`}>
                      <span className="flex items-center gap-1.5">
                        <AlertCircle className={`w-3.5 h-3.5 shrink-0 ${p.status === 'error' ? 'text-rose-400' : 'text-amber-400'}`} />
                        <span>{p.message}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDiscardPreview(comic.id)}
                        className="text-slate-400 hover:text-white p-1"
                        title="Fechar aviso"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {/* Feedback: Confirmado e Salvo */}
                  {p && p.status === 'saved' && (
                    <div className="p-2.5 rounded-xl bg-emerald-950/60 border border-emerald-500/50 text-emerald-200 text-[11px] flex items-center gap-2 font-semibold animate-fadeIn">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>✓ {p.message}</span>
                    </div>
                  )}

                  {/* Card de Revisão e Edição Antes de Gravar */}
                  {p && p.status === 'ready' && (
                    <div className="bg-slate-900/90 border border-indigo-500/40 rounded-xl p-3 space-y-2.5 animate-fadeIn">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-indigo-300 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                          Dados Localizados — Revise e edite se desejar antes de confirmar:
                        </span>
                      </div>

                      <div className="space-y-2">
                        {FIELD_LABELS.map(({ key, label, icon: Icon, isTextarea }) => {
                          if (p.values?.[key] === undefined) return null;
                          const isChecked = Boolean(p.selected?.[key]);
                          const srcLabel = p.sources?.[key];

                          return (
                            <div key={key} className="bg-slate-950/80 border border-slate-800 rounded-xl p-2 space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <label className="flex items-center gap-2 cursor-pointer text-[11px] font-bold text-slate-200">
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={() => togglePreviewCheck(comic.id, key)}
                                    className="rounded bg-slate-900 border-slate-600 text-emerald-500 focus:ring-emerald-500"
                                  />
                                  <Icon className="w-3 h-3 text-indigo-400" />
                                  <span>{label}</span>
                                </label>
                                {srcLabel && (
                                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 font-semibold">
                                    Fonte: {srcLabel}
                                  </span>
                                )}
                              </div>

                              {isTextarea ? (
                                <textarea
                                  rows={3}
                                  value={p.values[key] || ''}
                                  onChange={(e) => updatePreviewValue(comic.id, key, e.target.value)}
                                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-indigo-400 custom-scrollbar resize-y"
                                />
                              ) : (
                                <input
                                  type="text"
                                  value={p.values[key] || ''}
                                  onChange={(e) => updatePreviewValue(comic.id, key, e.target.value)}
                                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-400"
                                />
                              )}
                            </div>
                          );
                        })}

                        {/* Capas encontradas para revisão */}
                        {p.covers && p.covers.length > 0 && (
                          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2 space-y-1.5">
                            <label className="flex items-center gap-2 cursor-pointer text-[11px] font-bold text-slate-200">
                              <input
                                type="checkbox"
                                checked={Boolean(p.selectedCovers)}
                                onChange={() =>
                                  setPreviews(prev => ({
                                    ...prev,
                                    [comic.id]: { ...prev[comic.id], selectedCovers: !prev[comic.id]?.selectedCovers }
                                  }))
                                }
                                className="rounded bg-slate-900 border-slate-600 text-emerald-500 focus:ring-emerald-500"
                              />
                              <ImageIcon className="w-3 h-3 text-emerald-400" />
                              <span>{p.covers.length} capa(s) encontrada(s) para adicionar como sugestão</span>
                            </label>
                            <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar">
                              {p.covers.map(c => (
                                <div key={c.issueNum} className="shrink-0 w-14 text-center space-y-0.5">
                                  <img src={c.coverUrl} alt={`#${c.issueNum}`} className="w-14 h-20 object-cover rounded border border-slate-700" />
                                  <span className="text-[9px] text-amber-300 font-mono block">#{String(c.issueNum).padStart(2, '0')}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Botões Confirmar e Salvar / Descartar */}
                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleDiscardPreview(comic.id)}
                          disabled={isThisSaving}
                          className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Descartar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleConfirmSingle(comic.id)}
                          disabled={isThisSaving}
                          className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-md shadow-emerald-600/20"
                        >
                          {isThisSaving ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Salvando...</span>
                            </>
                          ) : (
                            <>
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                              <span>Confirmar e Salvar</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

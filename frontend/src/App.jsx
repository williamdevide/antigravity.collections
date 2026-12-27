import React, { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react';
import { 
  BookOpen, 
  Plus, 
  Search, 
  CheckCircle2, 
  Check, 
  Trash2, 
  Edit3, 
  ChevronLeft,
  ChevronRight, 
  ChevronDown, 
  Flag, 
  Cloud, 
  HardDrive, 
  AlertTriangle, 
  X, 
  Layers, 
  Building2, 
  ListFilter, 
  Filter, 
  Eye, 
  EyeOff, 
  ScanEye,
  LayoutGrid,
  SlidersHorizontal, 
  GripVertical, 
  ArrowDownAZ, 
  ArrowDownZA, 
  Tag, 
  ArrowUp, 
  ArrowDown, 
  Pencil, 
  Calendar, 
  Shield, 
  Sparkles, 
  Image as ImageIcon,
  Images,
  RotateCw,
  Bookmark,
  CheckCircle,
  HelpCircle,
  RefreshCw,
  Loader2,
  Menu,
  User,
  Settings,
  Mic,
  LogOut,
  Zap,
  Camera,
  ScanBarcode,
  Paperclip,
  ClipboardPaste,
  Upload,
  FileText,
  Pause,
  Play,
  Database,
  ExternalLink
} from 'lucide-react';
import { 
  subscribeComics, 
  saveComic, 
  patchComicFields,
  deleteComic, 
  saveAllComicsOrder,
  saveComicsBatch,
  loadFromLocalStorage,
  loginWithEmail,
  registerWithEmail,
  loginWithGoogle,
  logoutUser,
  resetPassword,
  updateUserProfile,
  changeUserPassword,
  onAuthChange,
  getCurrentUser,
  clearUserCollection,
  loadUserSettings,
  loadUserSettingsAsync,
  saveUserSettings,
  uploadIssueCoverToStorage
} from './firebase';
import { APP_NAME, APP_VERSION } from './version';
import { searchIssueCover, searchAllIssueCovers } from './services/scraper';
import { contributeCatalogEdition } from './services/catalogService';
import { parseVoiceComicCommand } from './services/voiceParser';
import { cleanISBN, searchComicByISBN, fetchComicMetadataOnline } from './services/isbnService';
import {
  COMIC_TYPES,
  PUBLISHERS,
  getPublisherBadgeClass
} from './utils/comicTaxonomy';
import { resolveInitialDisplayMode, persistDisplayMode } from './utils/displayMode';
import AppLogo from './components/AppLogo';
import AuthScreen from './components/AuthScreen';
import DrawerMenu from './components/DrawerMenu';
import HeaderBar from './components/HeaderBar';
import ProfileModal from './components/ProfileModal';
import ClearCollectionModal from './components/ClearCollectionModal';
import SettingsModal, { DEFAULT_USER_SETTINGS } from './components/SettingsModal';
import MissingDataModal, { analyzeComicMissingData } from './components/MissingDataModal';
import SplashScreen from './components/SplashScreen';
import LegalModal from './components/LegalModal';
import OnboardingWizard from './components/OnboardingWizard';
import BuyMissingCard from './components/BuyMissingCard';
import { usePwaInstall } from './hooks/usePwaInstall';
import { useEntitlements } from './hooks/useEntitlements';

// Code-splitting (v2.2.0): modais e telas pesadas carregadas sob demanda
const VoiceInputModal = lazy(() => import('./components/VoiceInputModal'));
const BarcodeScannerModal = lazy(() => import('./components/BarcodeScannerModal'));
const BatchIsbnModal = lazy(() => import('./components/BatchIsbnModal'));
const ImportCollectionModal = lazy(() => import('./components/ImportCollectionModal'));
const ShareModal = lazy(() => import('./components/ShareModal'));
const PublicShareView = lazy(() => import('./components/PublicShareView'));
const AboutView = lazy(() => import('./components/AboutView'));
const LandingPage = lazy(() => import('./components/LandingPage'));
const PlansModal = lazy(() => import('./components/PlansModal'));
const StatsFinanceModal = lazy(() => import('./components/StatsFinanceModal'));

export default function App() {
  const [comics, setComics] = useState([]);

  // Separação ortogonal (v2.0.0):
  // - displayMode: apenas VISUALIZAÇÃO ('consulta' | 'capas' | 'capas_total')
  // - isEditMode: toggle independente de EDIÇÃO (sempre inicia false por segurança)
  const [displayMode, setDisplayMode] = useState(() => resolveInitialDisplayMode());
  const [isEditMode, setIsEditMode] = useState(false);

  // Salvar apenas o modo de visualização no localStorage
  useEffect(() => {
    persistDisplayMode(displayMode);
  }, [displayMode]);

  const toggleEditMode = () => setIsEditMode(prev => !prev);

  // Obter o número da última edição que o colecionador possui (owned ou read)
  const getHighestOwnedIssue = (comic) => {
    const ownedFromStates = Object.entries(comic.issueStates || {})
      .filter(([_, state]) => state === 'owned' || state === 'read')
      .map(([numStr]) => parseInt(numStr, 10))
      .filter(n => !isNaN(n));
    
    const allOwned = Array.from(new Set([
      ...(comic.ownedNumbers || []),
      ...ownedFromStates
    ]));

    if (allOwned.length === 0) return null;
    return Math.max(...allOwned);
  };

  // Cadastro Rápido
  const [newComicName, setNewComicName] = useState('');
  const [newComicType, setNewComicType] = useState('Mensal');
  const [newComicPublisher, setNewComicPublisher] = useState('Marvel');
  const [newComicStartFrom, setNewComicStartFrom] = useState('');
  
  // Modal de Inclusão Detalhada
  const [showDetailedAddModal, setShowDetailedAddModal] = useState(false);
  const [detailedName, setDetailedName] = useState('');
  const [detailedType, setDetailedType] = useState('Mensal');
  const [detailedPublisher, setDetailedPublisher] = useState('Marvel');
  const [detailedStartFrom, setDetailedStartFrom] = useState('1');
  const [detailedStartYear, setDetailedStartYear] = useState('');
  const [detailedBrazilPublisher, setDetailedBrazilPublisher] = useState('');
  const [detailedMainHero, setDetailedMainHero] = useState('');
  const [detailedSynopsis, setDetailedSynopsis] = useState('');
  const [detailedIsbn, setDetailedIsbn] = useState('');
  const [detailedCoverUrl, setDetailedCoverUrl] = useState(null);
  const [detailedAutoOwnedIssue, setDetailedAutoOwnedIssue] = useState(null);
  const [detailedIsCompleted, setDetailedIsCompleted] = useState(false);
  const [isEnrichingDetailed, setIsEnrichingDetailed] = useState(false);

  // Recursos de Busca por ISBN e Escaneamento por Câmera
  const [isbnInput, setIsbnInput] = useState('');
  const [isSearchingIsbn, setIsSearchingIsbn] = useState(false);
  const [isbnFeedback, setIsbnFeedback] = useState(null); // { type: 'success' | 'error', message: '' }
  const [showBarcodeScanner, setShowBarcodeScanner] = useState(false);

  // Tela de Splash e Barra de Progresso de Carregamento
  const [isCollectionLoaded, setIsCollectionLoaded] = useState(false);
  const [splashProgress, setSplashProgress] = useState(20);
  const [splashMessage, setSplashMessage] = useState('Inicializando HQ Collections...');

  // Ordenação persistida
  const [sortOrder, setSortOrder] = useState(() => {
    try {
      return localStorage.getItem('hq_collections_sort_order') || 'A-Z';
    } catch {
      return 'A-Z';
    }
  });

  // Filtros persistidos (busca por texto, tipo, editora, status e modo de coleção)
  const [searchQuery, setSearchQuery] = useState(() => {
    try {
      return localStorage.getItem('hq_collections_filter_search') || '';
    } catch {
      return '';
    }
  });
  const [filterType, setFilterType] = useState(() => {
    try {
      return localStorage.getItem('hq_collections_filter_type') || 'Todos';
    } catch {
      return 'Todos';
    }
  });
  const [filterPublisher, setFilterPublisher] = useState(() => {
    try {
      return localStorage.getItem('hq_collections_filter_publisher') || 'Todas';
    } catch {
      return 'Todas';
    }
  });
  const [filterStatus, setFilterStatus] = useState(() => {
    try {
      return localStorage.getItem('hq_collections_filter_status') || 'Todos';
    } catch {
      return 'Todos';
    }
  });
  const [viewMode, setViewMode] = useState(() => {
    try {
      return localStorage.getItem('hq_collections_filter_view_mode') || 'all';
    } catch {
      return 'all';
    }
  });
  const [showFilters, setShowFilters] = useState(false);

  // Persistir filtros automaticamente no localStorage sempre que alterados
  useEffect(() => {
    try {
      localStorage.setItem('hq_collections_sort_order', sortOrder);
      localStorage.setItem('hq_collections_filter_search', searchQuery);
      localStorage.setItem('hq_collections_filter_type', filterType);
      localStorage.setItem('hq_collections_filter_publisher', filterPublisher);
      localStorage.setItem('hq_collections_filter_status', filterStatus);
      localStorage.setItem('hq_collections_filter_view_mode', viewMode);
    } catch (e) {
      console.warn('Erro ao salvar filtros no localStorage:', e);
    }
  }, [sortOrder, searchQuery, filterType, filterPublisher, filterStatus, viewMode]);

  // Controle de Expansão dos Paineis: Inclusão ("Adicionar HQ +") e Filtro ("Filtrar HQ")
  // Iniciam escondidos por padrão conforme solicitado
  const [isAddFormExpanded, setIsAddFormExpanded] = useState(false);
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);

  // Status de Conexão
  const [connectionStatus, setConnectionStatus] = useState({ status: 'connecting', message: 'Conectando...' });
  
  // Estado de Scraping em Segundo Plano + Trava Atômica de Capas Fixadas + Pausa Manual
  const [isScrapingActive, setIsScrapingActive] = useState(false);
  const [isAutoScraperPaused, setIsAutoScraperPaused] = useState(() => {
    try {
      return localStorage.getItem('hq_collections_scraper_paused') === 'true';
    } catch {
      return false;
    }
  });
  const scrapingQueueRef = useRef(new Set());
  const lockedIssuesRef = useRef(new Set());
  const comicsRef = useRef(comics);
  useEffect(() => {
    comicsRef.current = comics;
  }, [comics]);

  useEffect(() => {
    try {
      localStorage.setItem('hq_collections_scraper_paused', isAutoScraperPaused ? 'true' : 'false');
    } catch {}
  }, [isAutoScraperPaused]);

  // Modal de Edição Completa da HQ
  const [editingComic, setEditingComic] = useState(null);
  const [editNameInput, setEditNameInput] = useState('');
  const [editTypeInput, setEditTypeInput] = useState('Mensal');
  const [editPublisherInput, setEditPublisherInput] = useState('Marvel');
  const [editStartFromInput, setEditStartFromInput] = useState('1');
  const [editStartYearInput, setEditStartYearInput] = useState('');
  const [editBrazilPublisherInput, setEditBrazilPublisherInput] = useState('');
  const [editMainHeroInput, setEditMainHeroInput] = useState('');
  const [editSynopsisInput, setEditSynopsisInput] = useState('');
  const [isEnrichingEdit, setIsEnrichingEdit] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  // Modal de Consulta de Detalhes da Edição (Modo Consulta com Visual Ampliado)
  const [viewingIssueDetail, setViewingIssueDetail] = useState(null); // { comic, issueNum }
  const [fullscreenCover, setFullscreenCover] = useState(null); // { url, title, issueNum } | null
  const [isSearchingSingleCover, setIsSearchingSingleCover] = useState(false);
  const [showPasteCoverModal, setShowPasteCoverModal] = useState(false);
  const [pastedCoverUrl, setPastedCoverUrl] = useState('');
  const [pasteUrlInput, setPasteUrlInput] = useState('');
  const [isReadingClipboard, setIsReadingClipboard] = useState(false);

  // Modal Detalhado de Status da Busca de Capas
  const [showCoverSearchModal, setShowCoverSearchModal] = useState(false);
  const [coverModalTab, setCoverModalTab] = useState('all'); // 'all' | 'searching' | 'found' | 'missing'
  const [coverModalSearchText, setCoverModalSearchText] = useState('');
  const [isProcessingBatch, setIsProcessingBatch] = useState(false);
  const [expandedAlternativesKey, setExpandedAlternativesKey] = useState(null); // `${comicId}_${issueNum}`
  const [alternativesMap, setAlternativesMap] = useState({}); // { [key]: { loading: boolean, candidates: [] } }

  // Modal de Confirmação para Desvincular Capa
  const [unlinkConfirmation, setUnlinkConfirmation] = useState(null); // { comicId, comicName, issueNum, coverUrl }

  // Notificação Discreta Temporária de Alinhamento de Série de Capas
  const [seriesToast, setSeriesToast] = useState(null); // { message, detail, type: 'loading' | 'success' | 'info' }

  // Autenticação Firebase & Modo Visitante
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [guestMode, setGuestMode] = useState(false);

  // Estados dos Novos Menus e Modais
  const [showDrawerMenu, setShowDrawerMenu] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showClearConfirmModal, setShowClearConfirmModal] = useState(false);
  const [isClearingCollection, setIsClearingCollection] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [showMissingDataModal, setShowMissingDataModal] = useState(false);
  const [missingDataTargetComicId, setMissingDataTargetComicId] = useState(null);
  const [showAboutView, setShowAboutView] = useState(false);
  const [legalModal, setLegalModal] = useState({ open: false, tab: 'privacy' });
  const [showPlansModal, setShowPlansModal] = useState(false);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showBatchIsbnModal, setShowBatchIsbnModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [publicShareId, setPublicShareId] = useState(() => {
    try {
      const code = new URLSearchParams(window.location.search).get('share') || '';
      return /^[a-z0-9]{6,24}$/i.test(code) ? code : '';
    } catch {
      return '';
    }
  });
  const [unauthView, setUnauthView] = useState('landing'); // 'landing' | 'auth'
  const [authInitialMode, setAuthInitialMode] = useState('login');
  const [onboardingDismissed, setOnboardingDismissed] = useState(() => {
    try { return localStorage.getItem('hq_collections_onboarding_done') === 'true'; } catch { return false; }
  });
  const { canInstall: canInstallPwa, promptInstall: handleInstallPwa } = usePwaInstall();
  const { entitlement } = useEntitlements(currentUser?.uid);

  // Controle de corrida para buscas sequenciais de ISBN
  const isbnRequestIdRef = useRef(0);

  // Configurações Visuais de Fundo e Preferências
  const [userSettings, setUserSettings] = useState(DEFAULT_USER_SETTINGS);

  // Aplica os tokens CSS oficiais do tema Milkfed globalmente no <html>
  useEffect(() => {
    const theme = userSettings?.theme || 'dark';
    document.documentElement.setAttribute('data-theme', theme);
  }, [userSettings?.theme]);

  // Modal de Título de Edição Específica (Minissérie e Coleção no Modo Edição)
  const [issueTitleModal, setIssueTitleModal] = useState(null); // { comic, issueNum, currentTitle }
  const [issueTitleInput, setIssueTitleInput] = useState('');

  // Drag and Drop State
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);

  const inputRef = useRef(null);

  // Efeito de escuta do estado de autenticação Firebase
  useEffect(() => {
    const unsubscribe = onAuthChange((user) => {
      setCurrentUser(user);
      setAuthLoading(false);
      if (!user) {
        setSplashProgress(100);
        setIsCollectionLoaded(true);
      } else {
        setSplashProgress(45);
        setSplashMessage(`Autenticado como ${user.displayName || user.email}. Carregando coleções...`);
      }
    });
    return () => unsubscribe();
  }, []);

  // Sincronização dinâmica do título da aba do navegador com a versão oficial do sistema
  useEffect(() => {
    document.title = `${APP_NAME} v${APP_VERSION} - Controle de Coleções`;
  }, []);

  // Sincronização em tempo real (Firestore com fallback para LocalStorage estritamente isolado por usuário)
  useEffect(() => {
    if (authLoading) return;
    
    // Limpa a tela imediatamente ao alternar ou deslogar usuário para isolamento absoluto
    setComics([]);

    if (!currentUser && !guestMode) {
      setIsCollectionLoaded(true);
      return;
    }

    const userId = currentUser ? currentUser.uid : 'guest';
    const savedSettings = loadUserSettings(userId);
    if (savedSettings) {
      setUserSettings(prev => ({ ...prev, ...savedSettings }));
    } else {
      setUserSettings(DEFAULT_USER_SETTINGS);
    }

    // Sincroniza preferências remotas entre dispositivos (sem sobrescrever caso offline)
    if (currentUser) {
      loadUserSettingsAsync(userId).then((remoteSettings) => {
        if (remoteSettings) {
          setUserSettings(prev => ({ ...prev, ...remoteSettings }));
        }
      }).catch(() => {});
    }

    setSplashProgress(75);
    setSplashMessage('Baixando sua coleção do banco de dados em tempo real...');

    const unsubscribe = subscribeComics(
      userId,
      (updatedComics) => {
        setComics(updatedComics);
        setSplashProgress(100);
        setSplashMessage('Coleções sincronizadas com sucesso!');
        setTimeout(() => {
          setIsCollectionLoaded(true);
        }, 350);
      },
      (status) => {
        setConnectionStatus(status);
      }
    );
    return () => unsubscribe();
  }, [currentUser, guestMode, authLoading]);

  // Listener de erros reais de sincronização no Firestore (exibe alerta visual imediato em vez de falhar silenciosamente)
  useEffect(() => {
    const handleSyncError = (e) => {
      const msg = e?.detail?.message;
      if (!msg) return;
      setSeriesToast({
        type: 'info',
        message: 'Atenção na Sincronização em Nuvem',
        detail: msg
      });
    };
    window.addEventListener('hq-sync-error', handleSyncError);
    return () => window.removeEventListener('hq-sync-error', handleSyncError);
  }, []);

  // Sincroniza o modal de detalhes caso ele já esteja aberto quando a coleção receber atualização da nuvem
  useEffect(() => {
    setViewingIssueDetail(prev => {
      if (!prev || !prev.comic?.id) return prev;
      const fresh = comics.find(c => c.id === prev.comic.id);
      if (!fresh || fresh === prev.comic) return prev;
      return { comic: fresh, issueNum: prev.issueNum };
    });
  }, [comics]);

  // Logout do Usuário com Limpeza Completa de Memória de Sessão
  const handleLogout = async () => {
    try {
      await logoutUser();
      setCurrentUser(null);
      setGuestMode(false);
      setComics([]);
      setIsCollectionLoaded(true);
      setUserSettings(DEFAULT_USER_SETTINGS);
      setShowDrawerMenu(false);
      setShowProfileModal(false);
      setShowSettingsModal(false);
      setShowVoiceModal(false);
      setShowCoverSearchModal(false);
    } catch (e) {
      console.warn('Erro ao desconectar:', e);
    }
  };

  // Limpeza Completa da Coleção do Usuário com Confirmação
  const handleConfirmClearCollection = async () => {
    setIsClearingCollection(true);
    try {
      const userId = currentUser ? currentUser.uid : 'guest';
      await clearUserCollection(userId);
      setComics([]);
      setShowClearConfirmModal(false);
      setShowProfileModal(false);
      setSeriesToast({
        type: 'info',
        message: 'Coleção Zerada!',
        detail: 'Todas as HQs e capas foram removidas com sucesso.'
      });
      setTimeout(() => setSeriesToast(null), 4000);
    } catch (e) {
      console.warn('Erro ao zerar coleção:', e);
    } finally {
      setIsClearingCollection(false);
    }
  };

  // Salvar Configurações Visuais
  const handleSaveSettings = async (newSettings) => {
    setUserSettings(newSettings);
    const userId = currentUser ? currentUser.uid : 'guest';
    await saveUserSettings(userId, newSettings);
  };

  // Processamento e Inclusão de HQ Reconhecida por Voz
  const handleConfirmVoiceComic = async (parsed, existingComic) => {
    if (!parsed || !parsed.name) return;

    if (existingComic) {
      // Mescla edições na HQ existente
      const currentOwned = existingComic.ownedNumbers || [];
      const mergedOwned = Array.from(new Set([...currentOwned, ...parsed.ownedNumbers])).sort((a, b) => a - b);
      
      const newIssueStates = { ...(existingComic.issueStates || {}) };
      parsed.ownedNumbers.forEach(n => {
        if (!newIssueStates[n] || newIssueStates[n] === 'none') {
          newIssueStates[n] = 'owned';
        }
      });

      const updatedComic = {
        ...existingComic,
        ownedNumbers: mergedOwned,
        issueStates: newIssueStates,
        highestOpenedChunk: Math.max(
          existingComic.highestOpenedChunk || 10,
          Math.ceil(Math.max(...mergedOwned, 1) / 10) * 10
        )
      };

      const updated = await saveComic(updatedComic);
      setComics(updated);
      scrollToComic(existingComic.id);

      setSeriesToast({
        type: 'success',
        message: `HQ "${existingComic.name}" Atualizada!`,
        detail: `${parsed.ownedNumbers.length} edições incorporadas com sucesso.`
      });
      setTimeout(() => setSeriesToast(null), 4000);
    } else {
      // Cria uma nova HQ
      const startFrom = parsed.startFrom || (parsed.ownedNumbers.length > 0 ? Math.min(...parsed.ownedNumbers) : 1);
      const newComic = {
        id: 'comic_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        name: parsed.name,
        type: parsed.type || 'Mensal',
        publisher: parsed.publisher || 'Marvel',
        startFrom: startFrom > 1 ? startFrom : 1,
        showHiddenChunks: false,
        ownedNumbers: parsed.ownedNumbers,
        issueStates: parsed.ownedNumbers.reduce((acc, num) => ({ ...acc, [num]: 'owned' }), {}),
        issueCovers: {},
        manualCovers: {},
        pendingCovers: {},
        rejectedCovers: {},
        searchedIssues: {},
        issueTitles: {},
        position: comics.length,
        isCompleted: false,
        completedUntil: null,
        highestOpenedChunk: Math.max(10, Math.ceil(Math.max(...parsed.ownedNumbers, 1) / 10) * 10),
        expandedChunks: [],
        startYear: '',
        brazilPublisher: '',
        mainHero: '',
        synopsis: '',
        isbn: '',
        preferredSeries: null,
        createdAt: new Date().toISOString()
      };

      const updated = await saveComic(newComic);
      setComics(updated);
      scrollToComic(newComic.id);

      setSeriesToast({
        type: 'success',
        message: `HQ "${newComic.name}" Criada via Voz!`,
        detail: `${parsed.ownedNumbers.length} edições marcadas e busca de capas iniciada.`
      });
      setTimeout(() => setSeriesToast(null), 4000);
    }
  };

  // Cálculo da Porcentagem de Buscas de Capas Concluídas em relação às edições
  const coverStats = useMemo(() => {
    let totalIssues = 0;
    let searchedCount = 0;
    let fixedCount = 0;
    let pendingCount = 0;

    comics.forEach((comic) => {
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

      const covers = comic.issueCovers || {};
      const pending = comic.pendingCovers || {};
      const searched = comic.searchedIssues || {};
      const rejected = comic.rejectedCovers || {};

      for (let n = initialChunkStart; n <= currentLimit; n++) {
        totalIssues++;
        if (covers[n]) {
          fixedCount++;
          searchedCount++;
        } else if (pending[n]) {
          pendingCount++;
          searchedCount++;
        } else if (rejected[n] && rejected[n].length > 0) {
          searchedCount++;
        } else if (searched[n]) {
          searchedCount++;
        }
      }
    });

    // A porcentagem agora indica estritamente a proporção de capas aprovadas/fixadas
    const percentage = totalIssues > 0 ? Math.round((fixedCount / totalIssues) * 100) : 0;
    return { totalIssues, searchedCount, fixedCount, pendingCount, percentage };
  }, [comics]);

  // Lista unificada de todas as edições monitoradas para o modal de status de capas
  const allTrackedIssues = useMemo(() => {
    const list = [];
    comics.forEach((comic) => {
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

      const covers = comic.issueCovers || {};
      const pending = comic.pendingCovers || {};
      const searched = comic.searchedIssues || {};
      const rejected = comic.rejectedCovers || {};

      for (let n = initialChunkStart; n <= currentLimit; n++) {
        let status = 'searching';
        let coverUrl = null;
        let source = null;

        if (covers[n]) {
          status = 'fixed';
          coverUrl = covers[n];
        } else if (pending[n]) {
          status = 'pending';
          coverUrl = pending[n].coverUrl;
          source = pending[n].source;
        } else if (rejected[n] && rejected[n].length > 0) {
          status = 'rejected';
        } else if (searched[n]) {
          status = 'missing';
        }

        list.push({
          comicId: comic.id,
          comicName: comic.name,
          comicType: comic.type || 'Mensal',
          comicPublisher: comic.publisher || 'Marvel',
          issueNum: n,
          status,
          coverUrl,
          source,
          comic
        });
      }
    });
    return list;
  }, [comics]);

  // Itens pendentes elegíveis para ações em lote no modal de status de capas
  const targetPendingIssues = useMemo(() => {
    if (coverModalSearchText && coverModalSearchText.trim()) {
      const q = coverModalSearchText.toLowerCase();
      return allTrackedIssues.filter(item => 
        item.status === 'pending' && item.comicName.toLowerCase().includes(q)
      );
    }
    return allTrackedIssues.filter(item => item.status === 'pending');
  }, [allTrackedIssues, coverModalSearchText]);

  // Efeito do Scraper em Segundo Plano (Background Worker) - Blindado contra sobrescrita de capas coladas/fixadas
  useEffect(() => {
    if (comics.length === 0 || isAutoScraperPaused) {
      setIsScrapingActive(false);
      return;
    }

    let isMounted = true;
    const comicIdsSnapshot = comics.map(c => c.id);

    const runBackgroundScraper = async () => {
      for (const comicId of comicIdsSnapshot) {
        if (!isMounted) break;

        const comicInitial = comicsRef.current.find(c => c.id === comicId);
        if (!comicInitial) continue;

        const startFrom = typeof comicInitial.startFrom === 'number' && comicInitial.startFrom > 1 ? comicInitial.startFrom : 1;
        const initialChunkStart = Math.floor((startFrom - 1) / 10) * 10 + 1;
        const ownedNumbers = comicInitial.ownedNumbers || [];

        let currentLimit = initialChunkStart + 9;
        if (ownedNumbers.length > 0) {
          const highestOwned = Math.max(...ownedNumbers);
          if (highestOwned % 10 === 0) {
            currentLimit = Math.max(currentLimit, highestOwned + 10);
          } else {
            currentLimit = Math.max(currentLimit, Math.ceil(highestOwned / 10) * 10);
          }
        }

        for (let n = initialChunkStart; n <= currentLimit; n++) {
          if (!isMounted) break;
          const key = `${comicId}_${n}`;

          // Lê o estado mais recente ANTES da busca
          const latestBefore = comicsRef.current.find(c => c.id === comicId);
          if (!latestBefore) break;

          const coversBefore = latestBefore.issueCovers || {};
          const manualBefore = latestBefore.manualCovers || {};
          const pendingBefore = latestBefore.pendingCovers || {};
          const searchedBefore = latestBefore.searchedIssues || {};
          const rejectedBefore = latestBefore.rejectedCovers || {};

          // Nunca buscar ou tocar edição com capa fixada/colada, pendente, travada ou já em fila
          if (
            coversBefore[n] ||
            manualBefore[n] ||
            pendingBefore[n] ||
            lockedIssuesRef.current.has(key) ||
            scrapingQueueRef.current.has(key)
          ) {
            continue;
          }

          if (searchedBefore[n] && (!rejectedBefore[n] || rejectedBefore[n].length === 0)) {
            continue;
          }

          const otherCoverUrls = Object.entries(coversBefore)
            .filter(([k]) => k !== String(n))
            .map(([, url]) => url)
            .concat(
              Object.entries(pendingBefore)
                .filter(([k]) => k !== String(n))
                .map(([, p]) => p?.coverUrl)
                .filter(Boolean)
            );

          const issueRejected = rejectedBefore[n] || [];
          const excludedUrls = Array.from(new Set([...issueRejected, ...otherCoverUrls]));

          scrapingQueueRef.current.add(key);
          setIsScrapingActive(true);

          try {
            const res = await searchIssueCover(latestBefore, n, excludedUrls);
            if (!isMounted) break;

            // Lê o estado mais recente APÓS o await (o usuário pode ter colado/aprovado durante a busca!)
            const freshComic = comicsRef.current.find(c => c.id === comicId);
            if (
              !freshComic ||
              freshComic.issueCovers?.[n] ||
              freshComic.manualCovers?.[n] ||
              lockedIssuesRef.current.has(key)
            ) {
              continue;
            }

            const updatedSearched = { ...(freshComic.searchedIssues || {}), [n]: true };
            const updatedPending = { ...(freshComic.pendingCovers || {}) };

            if (res.found && res.coverUrl && !excludedUrls.includes(res.coverUrl) && !updatedPending[n]) {
              updatedPending[n] = {
                coverUrl: res.coverUrl,
                source: res.source,
                year: res.year,
                title: res.title
              };
            }

            const nextList = await patchComicFields(comicId, {
              searchedIssues: updatedSearched,
              pendingCovers: updatedPending
            });
            if (isMounted) {
              setComics(nextList);
            }
          } catch (e) {
            console.warn(`Scraper erro na edição ${n} de ${latestBefore.name}:`, e);
          } finally {
            scrapingQueueRef.current.delete(key);
          }

          await new Promise(r => setTimeout(r, 350));
        }
      }

      if (isMounted) {
        setIsScrapingActive(false);
      }
    };

    const timer = setTimeout(runBackgroundScraper, 1200);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [comics.length, isAutoScraperPaused]);

  // Alternar o tipo do novo título
  const handleCycleNewType = () => {
    const currentIndex = COMIC_TYPES.indexOf(newComicType);
    const nextIndex = (currentIndex + 1) % COMIC_TYPES.length;
    setNewComicType(COMIC_TYPES[nextIndex]);
  };

  // Alternar a editora do novo título
  const handleCycleNewPublisher = () => {
    const currentIndex = PUBLISHERS.indexOf(newComicPublisher);
    const nextIndex = (currentIndex + 1) % PUBLISHERS.length;
    setNewComicPublisher(PUBLISHERS[nextIndex]);
  };

  // Rolar suavemente a tela até o card da HQ cadastrada ou atualizada com animação de foco
  const scrollToComic = (comicId) => {
    if (!comicId) return;
    setTimeout(() => {
      const el = document.getElementById(`comic-card-${comicId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('ring-4', 'ring-amber-400', 'ring-offset-2', 'ring-offset-slate-950', 'transition-all', 'duration-500');
        setTimeout(() => {
          el.classList.remove('ring-4', 'ring-amber-400', 'ring-offset-2', 'ring-offset-slate-950');
        }, 2200);
      }
    }, 250);
  };

  // Cadastro Rápido de HQ
  const handleAddComic = async (e) => {
    e?.preventDefault();
    const trimmed = newComicName.trim();
    if (!trimmed) return;

    try {
      const nextPosition = comics.length > 0 
        ? Math.max(...comics.map(c => typeof c.position === 'number' ? c.position : 0)) + 1 
        : 0;

      const parsedStart = parseInt(newComicStartFrom, 10);
      const startFrom = !isNaN(parsedStart) && parsedStart > 1 ? parsedStart : 1;

      const newComic = {
        id: 'comic_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        name: trimmed,
        type: newComicType,
        publisher: newComicPublisher,
        startFrom,
        showHiddenChunks: false,
        ownedNumbers: [],
        issueStates: {},
        issueCovers: {},
        pendingCovers: {},
        searchedIssues: {},
        issueTitles: {},
        position: nextPosition,
        isCompleted: false,
        completedUntil: null,
        expandedChunks: [],
        startYear: '',
        brazilPublisher: '',
        mainHero: '',
        synopsis: '',
        createdAt: new Date().toISOString()
      };

      const updated = await saveComic(newComic);
      setComics(updated);
      setNewComicName('');
      setNewComicStartFrom('');
      scrollToComic(newComic.id);
      inputRef.current?.focus();

      // Busca assíncrona na web para enriquecer dados da nova HQ (Ano, Editora, Herói e Sinopse)
      fetchComicMetadataOnline(trimmed, newComic.publisher, newComic).then(async (meta) => {
        const f = meta?.fields || meta;
        if (!f) return;
        const freshComic = comicsRef.current.find(c => c.id === newComic.id) || newComic;
        const patch = {};

        if (!freshComic.startYear && f.startYear) patch.startYear = f.startYear;
        if (!freshComic.brazilPublisher && f.brazilPublisher) patch.brazilPublisher = f.brazilPublisher;
        if (!freshComic.mainHero && f.mainHero) patch.mainHero = f.mainHero;
        if ((!freshComic.publisher || freshComic.publisher === 'Outras') && f.publisher && f.publisher !== 'Outras') patch.publisher = f.publisher;
        if (!freshComic.synopsis && f.synopsis) patch.synopsis = f.synopsis;

        if (Object.keys(patch).length > 0) {
          const reSaved = await patchComicFields(newComic.id, patch);
          setComics(reSaved);
        }
      }).catch(err => console.warn('Erro ao enriquecer metadados automaticamente:', err));
    } catch (err) {
      console.error('⚠️ Erro ao adicionar HQ:', err);
    }
  };

  const resetDetailedForm = () => {
    setDetailedName('');
    setDetailedStartYear('');
    setDetailedBrazilPublisher('');
    setDetailedMainHero('');
    setDetailedSynopsis('');
    setDetailedIsbn('');
    setDetailedStartFrom('1');
    setDetailedCoverUrl(null);
    setDetailedAutoOwnedIssue(null);
    setDetailedIsCompleted(false);
    setIsbnInput('');
    setIsbnFeedback(null);
  };

  // Busca assistida de metadados para o formulário de inclusão detalhada
  const handleEnrichDetailedForm = async () => {
    const trimmed = detailedName.trim();
    if (!trimmed) {
      setIsbnFeedback({ type: 'error', message: 'Digite o nome da HQ primeiro para buscar os dados.' });
      return;
    }
    setIsEnrichingDetailed(true);
    setIsbnFeedback(null);
    try {
      const meta = await fetchComicMetadataOnline(trimmed, detailedPublisher, {
        startYear: detailedStartYear,
        brazilPublisher: detailedBrazilPublisher,
        mainHero: detailedMainHero,
        synopsis: detailedSynopsis
      });
      const f = meta?.fields || meta;
      if (f && (f.startYear || f.brazilPublisher || f.mainHero || f.publisher || f.synopsis || f.coverUrl)) {
        if (f.startYear && !detailedStartYear) setDetailedStartYear(f.startYear);
        if (f.brazilPublisher && !detailedBrazilPublisher) setDetailedBrazilPublisher(f.brazilPublisher);
        if (f.mainHero && !detailedMainHero) setDetailedMainHero(f.mainHero);
        if (f.publisher && (!detailedPublisher || detailedPublisher === 'Outras')) setDetailedPublisher(f.publisher);
        if (f.synopsis && !detailedSynopsis) setDetailedSynopsis(f.synopsis);
        if (f.coverUrl && !detailedCoverUrl) setDetailedCoverUrl(f.coverUrl);
        setIsbnFeedback({ type: 'success', message: 'Informações complementares localizadas na internet! Revise os campos preenchidos.' });
      } else {
        setIsbnFeedback({ type: 'error', message: 'Não encontramos dados adicionais para este título na web.' });
      }
    } catch {
      setIsbnFeedback({ type: 'error', message: 'Falha ao buscar dados na internet.' });
    } finally {
      setIsEnrichingDetailed(false);
    }
  };

  // Cadastro Detalhado de HQ (com confirmação explícita na tela)
  const handleDetailedAddSubmit = async (e) => {
    e?.preventDefault();
    const trimmed = detailedName.trim();
    if (!trimmed) return;

    try {
      const parsedStart = parseInt(detailedStartFrom, 10);
      const startFrom = !isNaN(parsedStart) && parsedStart > 1 ? parsedStart : 1;
      const targetIssue = detailedAutoOwnedIssue || startFrom;

      // Verifica se já existe HQ com esse título cadastrado
      const existingComic = comics.find(c => c.name.trim().toLowerCase() === trimmed.toLowerCase());

      if (existingComic) {
        // Já existe um card com esse título: adiciona a edição como "Tenho", vincula capa e preserva/completa metadados faltantes
        const currentStates = existingComic.issueStates || {};
        const currentOwned = existingComic.ownedNumbers || [];
        const newStates = { ...currentStates, [targetIssue]: 'owned' };
        const newOwned = Array.from(new Set([...currentOwned, targetIssue])).sort((a, b) => a - b);
        const covers = { ...(existingComic.issueCovers || {}) };
        const manual = { ...(existingComic.manualCovers || {}) };
        if (detailedCoverUrl && !covers[targetIssue]) {
          covers[targetIssue] = detailedCoverUrl;
          manual[targetIssue] = true;
          lockedIssuesRef.current.add(`${existingComic.id}_${targetIssue}`);
        }

        const updatedComic = {
          ...existingComic,
          startYear: existingComic.startYear || detailedStartYear.trim(),
          brazilPublisher: existingComic.brazilPublisher || detailedBrazilPublisher.trim(),
          mainHero: existingComic.mainHero || detailedMainHero.trim(),
          synopsis: (existingComic.synopsis || existingComic.description || '').trim() || detailedSynopsis.trim(),
          isbn: existingComic.isbn || detailedIsbn.trim(),
          publisher: (existingComic.publisher && existingComic.publisher !== 'Outras') ? existingComic.publisher : detailedPublisher,
          issueStates: newStates,
          ownedNumbers: newOwned,
          issueCovers: covers,
          manualCovers: manual
        };

        const updated = await saveComic(currentUser?.uid || 'guest', updatedComic, { strict: true });
        setComics(updated);
        setShowDetailedAddModal(false);
        resetDetailedForm();
        scrollToComic(existingComic.id);
        return;
      }

      // Nova HQ: cria com startFrom = 1 (a menos que usuário tenha especificado > 1) e marca a edição localizada como "Tenho"
      const nextPosition = comics.length > 0
        ? Math.max(...comics.map(c => typeof c.position === 'number' ? c.position : 0)) + 1
        : 0;

      const isOneShotOrClosed = Boolean(detailedIsCompleted || detailedType === 'One-Shot');
      const ownedIssueNum = detailedAutoOwnedIssue || (parsedStart > 1 ? parsedStart : (isOneShotOrClosed ? 1 : null));
      const initialOwned = ownedIssueNum ? [ownedIssueNum] : [];
      const initialStates = ownedIssueNum ? { [ownedIssueNum]: 'owned' } : {};
      const initialCovers = (ownedIssueNum && detailedCoverUrl) ? { [ownedIssueNum]: detailedCoverUrl } : {};
      const initialManual = (ownedIssueNum && detailedCoverUrl) ? { [ownedIssueNum]: true } : {};

      const newComic = {
        id: 'comic_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        name: trimmed,
        type: detailedType,
        publisher: detailedPublisher,
        startFrom,
        showHiddenChunks: false,
        startYear: detailedStartYear.trim(),
        brazilPublisher: detailedBrazilPublisher.trim(),
        mainHero: detailedMainHero.trim(),
        synopsis: detailedSynopsis.trim(),
        isbn: detailedIsbn.trim(),
        ownedNumbers: initialOwned,
        issueStates: initialStates,
        issueCovers: initialCovers,
        manualCovers: initialManual,
        pendingCovers: {},
        searchedIssues: {},
        issueTitles: {},
        position: nextPosition,
        isCompleted: isOneShotOrClosed,
        completedUntil: isOneShotOrClosed ? (ownedIssueNum || 1) : null,
        expandedChunks: [],
        createdAt: new Date().toISOString()
      };

      const updated = await saveComic(currentUser?.uid || 'guest', newComic, { strict: true });
      setComics(updated);
      setShowDetailedAddModal(false);
      resetDetailedForm();
      scrollToComic(newComic.id);

      // Enriquecimento pós-criação usa SEMPRE patchComicFields (nunca sobrescreve alterações concorrentes!)
      if (!newComic.startYear || !newComic.brazilPublisher || !newComic.mainHero || !newComic.synopsis || (!detailedCoverUrl && !newComic.issueCovers?.[1])) {
        fetchComicMetadataOnline(trimmed, newComic.publisher, newComic).then(async (meta) => {
          const f = meta?.fields || meta;
          if (!f) return;
          const fresh = comicsRef.current.find(c => c.id === newComic.id) || newComic;
          const patch = {};

          if (!fresh.startYear && f.startYear) patch.startYear = f.startYear;
          if (!fresh.brazilPublisher && f.brazilPublisher) patch.brazilPublisher = f.brazilPublisher;
          if (!fresh.mainHero && f.mainHero) patch.mainHero = f.mainHero;
          if (!fresh.synopsis && f.synopsis) patch.synopsis = f.synopsis;
          if (!fresh.issueCovers?.[1] && typeof f.coverUrl === 'string' && f.coverUrl.startsWith('https://')) {
            patch.issueCovers = { ...(fresh.issueCovers || {}), 1: f.coverUrl };
          }

          if (Object.keys(patch).length > 0) {
            const reSaved = await patchComicFields(newComic.id, patch);
            setComics(reSaved);
          }
        }).catch(err => console.warn('Erro ao enriquecer após cadastro:', err));
      }
    } catch (err) {
      console.error('Erro ao cadastrar HQ detalhada:', err);
      setIsbnFeedback({
        type: 'error',
        message: err?.message || 'Não foi possível salvar a HQ. Verifique sua conexão e tente novamente.'
      });
    }
  };

  // Busca por ISBN-10, ISBN-13 ou ISSN-977 (aguarda confirmação explícita antes de salvar)
  const handleSearchISBN = async (codeToSearch) => {
    const raw = codeToSearch || isbnInput;
    const clean = cleanISBN(raw);
    if (!clean) {
      setIsbnFeedback({ type: 'error', message: 'Digite ou escaneie um código ISBN/ISSN válido.' });
      return;
    }

    const requestId = ++isbnRequestIdRef.current;
    setIsSearchingIsbn(true);
    setIsbnFeedback(null);

    try {
      const data = await searchComicByISBN(clean);
      // Descarta respostas fora de ordem se o usuário iniciou outra busca
      if (requestId !== isbnRequestIdRef.current) return;

      if (!data || !data.found) {
        if (data?.isPeriodic && data?.issueNumber) {
          setDetailedAutoOwnedIssue(data.issueNumber);
          setDetailedIsbn(data.isbn || clean);
        }
        setIsbnFeedback({
          type: 'error',
          message: data?.error || 'Nenhuma HQ encontrada para o código pesquisado.'
        });
        return;
      }

      // Limpa campos residuais de buscas anteriores antes de preencher os novos valores
      const title = data.title || data.fullTitle || '';
      const year = data.startYear || '';
      const publisherBR = data.brazilPublisher || '';
      const originalPublisher = data.publisher || 'Outras';
      const hero = data.mainHero || '';
      const issueNum = data.issueNumber || 1;
      const coverUrl = data.coverUrl || null;
      const synopsis = data.synopsis || '';

      setDetailedName(title);
      setDetailedStartYear(year);
      setDetailedBrazilPublisher(publisherBR);
      setDetailedPublisher(originalPublisher);
      setDetailedMainHero(hero);
      setDetailedSynopsis(synopsis);
      setDetailedIsbn(data.isbn || clean);
      // Mantém startFrom = 1 em coleções novas para não ocultar edições 01..10
      setDetailedStartFrom('1');
      setDetailedCoverUrl(coverUrl);
      setDetailedAutoOwnedIssue(issueNum);
      if (data.type && COMIC_TYPES.includes(data.type)) {
        setDetailedType(data.type);
      }
      const isOneShot = Boolean(data.isCompleted || data.type === 'One-Shot');
      setDetailedIsCompleted(isOneShot);

      const feedbackTags = [];
      if (isOneShot) feedbackTags.push('One-Shot • Encerrada');
      if (coverUrl) feedbackTags.push('com capa carregada');
      const feedbackExtra = feedbackTags.length > 0 ? ` — ${feedbackTags.join(', ')}` : '';

      setIsbnFeedback({
        type: 'success',
        message: `Localizada via ${data.source}: "${title}" (Edição #${issueNum})${feedbackExtra}. Revise os campos abaixo e clique em "Cadastrar HQ" para confirmar.`
      });
    } catch (err) {
      if (requestId !== isbnRequestIdRef.current) return;
      console.warn('Erro ao consultar ISBN:', err);
      setIsbnFeedback({ type: 'error', message: err?.message || 'Erro ao consultar serviço de ISBN.' });
    } finally {
      if (requestId === isbnRequestIdRef.current) {
        setIsSearchingIsbn(false);
      }
    }
  };

  // Callback de sucesso ao escanear código de barras via câmera
  const handleBarcodeScanned = (decodedText) => {
    setShowBarcodeScanner(false);
    setIsbnInput(decodedText);
    handleSearchISBN(decodedText);
  };

  // Ciclo dos 4 Estágios por Edição (Modo Edição em qualquer visualização)
  // none ➔ owned (amarelo) ➔ read (amarelo com borda azul neon) ➔ wishlist (desmarcado com borda pink neon) ➔ none
  const handleCycleIssueState = async (comic, num) => {
    if (userSettings?.hapticFeedback) {
      try { navigator.vibrate?.(12); } catch {}
    }
    // Obter estágio atual
    let currentStage = 'none';
    if (comic.issueStates && (comic.issueStates[num] || comic.issueStates[String(num)])) {
      currentStage = comic.issueStates[num] || comic.issueStates[String(num)];
    } else if (comic.ownedNumbers?.includes(num) || comic.ownedNumbers?.includes(Number(num))) {
      currentStage = 'owned';
    }

    let nextStage;
    if (currentStage === 'none') {
      nextStage = 'owned';     // 1. Comprei / Tenho (amarelo)
    } else if (currentStage === 'owned') {
      nextStage = 'read';      // 2. Tenho e já li (borda azul neon)
    } else if (currentStage === 'read') {
      nextStage = 'wishlist';  // 3. Quero comprar (borda pink neon)
    } else {
      nextStage = 'none';      // 4. Não tenho e não pretendo comprar (original)
    }

    const updatedStates = { ...(comic.issueStates || {}) };
    if (nextStage === 'none') {
      delete updatedStates[num];
      delete updatedStates[String(num)];
    } else {
      updatedStates[num] = nextStage;
    }

    // Sincronizar com ownedNumbers (apenas 'owned' e 'read' contam como possuídos)
    let newOwned = (comic.ownedNumbers || []).filter(n => Number(n) !== Number(num));
    if (nextStage === 'owned' || nextStage === 'read') {
      newOwned.push(Number(num));
    }
    newOwned.sort((a, b) => a - b);

    const updatedComic = {
      ...comic,
      ownedNumbers: newOwned,
      issueStates: updatedStates
    };

    const updated = await saveComic(updatedComic);
    setComics(updated);

    // Se estiver visualizando detalhes, atualiza apenas se o modal ainda estiver aberto para esta edição
    setViewingIssueDetail(prev => {
      if (!prev || prev.comic?.id !== comic.id || prev.issueNum !== num) return prev;
      return { comic: updatedComic, issueNum: num };
    });
  };

  // Propagação inteligente de sugestões de capas da mesma série para as outras edições
  const propagateSeriesSuggestions = async (targetComic, series) => {
    if (!targetComic || !series) return;

    const seriesLabel = series.sourceLabel || (series.source === 'panini' ? 'Panini Brasil' : 'Fandom');
    const seriesDesc = `${seriesLabel}${series.year ? ' • ' + series.year : ''}${series.volume ? ' • Vol ' + series.volume : ''}`;

    setSeriesToast({
      message: `Série identificada para ${targetComic.name}`,
      detail: `${seriesDesc}: buscando e alinhando capas para as outras edições...`,
      type: 'loading'
    });

    const startFrom = typeof targetComic.startFrom === 'number' && targetComic.startFrom > 1 ? targetComic.startFrom : 1;
    const initialChunkStart = Math.floor((startFrom - 1) / 10) * 10 + 1;
    const ownedNumbers = targetComic.ownedNumbers || [];
    const maxOwned = ownedNumbers.length > 0 ? Math.max(...ownedNumbers) : startFrom;
    const currentLimit = targetComic.completedUntil || Math.max(initialChunkStart + 9, maxOwned, startFrom);

    const issuesToSearch = [];
    for (let n = initialChunkStart; n <= currentLimit; n++) {
      // Alinha todas as edições que ainda não possuem capa fixada oficialmente
      if (!targetComic.issueCovers?.[n]) {
        issuesToSearch.push(n);
      }
    }

    if (issuesToSearch.length === 0) {
      setSeriesToast({
        message: `Série alinhada para ${targetComic.name}`,
        detail: `Todas as edições já possuem capa oficial fixada.`,
        type: 'success'
      });
      setTimeout(() => setSeriesToast(null), 4000);
      return;
    }

    let foundCount = 0;

    try {
      for (const n of issuesToSearch) {
        const key = `${targetComic.id}_${n}`;
        const latestLoop = comicsRef.current.find(c => c.id === targetComic.id) || targetComic;

        // Nunca tocar em edição que já recebeu capa fixada ou colada neste meio tempo
        if (latestLoop.issueCovers?.[n] || latestLoop.manualCovers?.[n] || lockedIssuesRef.current.has(key)) {
          continue;
        }

        const otherCoverUrls = Object.entries(latestLoop.issueCovers || {})
          .filter(([k]) => k !== String(n))
          .map(([, url]) => url)
          .concat(
            Object.entries(latestLoop.pendingCovers || {})
              .filter(([k]) => k !== String(n))
              .map(([, p]) => p?.coverUrl)
              .filter(Boolean)
          );

        const issueRejected = latestLoop.rejectedCovers?.[n] || [];
        const excludedUrls = Array.from(new Set([...issueRejected, ...otherCoverUrls]));
        scrapingQueueRef.current.delete(key);

        const res = await searchIssueCover(latestLoop, n, excludedUrls);
        if (res && res.found && res.coverUrl && !excludedUrls.includes(res.coverUrl)) {
          // Verifica novamente em comicsRef.current antes de gravar esta sugestão
          const freshAfterSearch = comicsRef.current.find(c => c.id === targetComic.id) || latestLoop;
          if (freshAfterSearch.issueCovers?.[n] || freshAfterSearch.manualCovers?.[n] || lockedIssuesRef.current.has(key)) {
            continue;
          }

          foundCount++;
          const savedStep = await patchComicFields(targetComic.id, {
            pendingCovers: {
              ...(freshAfterSearch.pendingCovers || {}),
              [n]: {
                coverUrl: res.coverUrl,
                source: res.source,
                year: res.year,
                title: res.title
              }
            },
            searchedIssues: {
              ...(freshAfterSearch.searchedIssues || {}),
              [n]: true
            }
          });
          setComics(savedStep);
        }

        await new Promise(r => setTimeout(r, 200));
      }

      const freshFinalList = comicsRef.current;

      // Atualiza o modal de detalhes apenas se ele continuar aberto para a mesma HQ
      // Evita reabrir o modal tardiamente caso o usuário já o tenha fechado
      setViewingIssueDetail(prev => {
        if (!prev || prev.comic?.id !== targetComic.id) return prev;
        const fresh = freshFinalList.find(c => c.id === targetComic.id);
        return fresh ? { comic: fresh, issueNum: prev.issueNum } : prev;
      });

      setSeriesToast({
        message: `Capas da série alinhadas com sucesso!`,
        detail: `${foundCount} sugestão(ões) da série ${seriesDesc} adicionada(s) para ${targetComic.name}. Toque no botão verde (✓) em cada edição para confirmar.`,
        type: 'success'
      });
      setTimeout(() => setSeriesToast(null), 6000);
    } catch (err) {
      console.warn('Erro ao propagar série:', err);
      setSeriesToast({
        message: `Alinhamento de série`,
        detail: `Houve uma intermitência na busca, mas a série foi gravada e as buscas continuarão em segundo plano.`,
        type: 'info'
      });
      setTimeout(() => setSeriesToast(null), 4000);
    }
  };

  // Aprovar Capa Pendente (Botão com V verde sem texto)
  // Ao aprovar, trava imediatamente a edição em lockedIssuesRef e propaga sugestões apenas para edições ainda sem capa
  const handleApproveCover = async (comicId, issueNum) => {
    const comic = comicsRef.current.find(c => c.id === comicId);
    if (!comic) return;

    const pendingCover = comic.pendingCovers?.[issueNum];
    if (!pendingCover) return;

    const key = `${comicId}_${issueNum}`;
    lockedIssuesRef.current.add(key);
    scrapingQueueRef.current.delete(key);

    const approvedUrl = pendingCover.coverUrl;
    const approvedSource = pendingCover.source || '';
    const approvedYear = pendingCover.year || null;
    let approvedVol = pendingCover.volume || null;

    if (!approvedVol && approvedSource) {
      const volM = approvedSource.match(/Vol\s*(\d+)/i) || (pendingCover.title && pendingCover.title.match(/Vol(?:ume|\.)?\s*(\d+)/i));
      if (volM) approvedVol = parseInt(volM[1], 10);
    }

    let srcKey = 'panini';
    if (approvedSource.toLowerCase().includes('fandom')) srcKey = 'fandom';
    else if (approvedSource.toLowerCase().includes('open library')) srcKey = 'openlibrary';
    else if (approvedSource.toLowerCase().includes('panini')) srcKey = 'panini';

    const preferredSeries = {
      year: approvedYear,
      volume: approvedVol,
      source: srcKey,
      sourceLabel: approvedSource || (srcKey === 'panini' ? 'Panini Brasil' : 'Web'),
      approvedFromIssue: issueNum
    };

    const updatedCovers = { ...(comic.issueCovers || {}), [issueNum]: approvedUrl };
    const updatedManual = { ...(comic.manualCovers || {}), [issueNum]: true };
    const updatedPending = { ...(comic.pendingCovers || {}) };
    delete updatedPending[issueNum];

    const updatedComic = {
      ...comic,
      issueCovers: updatedCovers,
      manualCovers: updatedManual,
      pendingCovers: updatedPending,
      searchedIssues: { ...(comic.searchedIssues || {}), [issueNum]: true },
      preferredSeries
    };

    const updated = await saveComic(updatedComic);
    setComics(updated);

    setViewingIssueDetail(prev => {
      if (!prev || prev.comic?.id !== comicId) return prev;
      return { comic: updatedComic, issueNum: prev.issueNum };
    });

    // Contribui a capa curada (apenas URL HTTPS) ao Catálogo Mestre Compartilhado
    if (approvedUrl && approvedUrl.startsWith('https://')) {
      contributeCatalogEdition({
        isbn: issueNum === 1 ? (comic.isbn || '') : '',
        title: comic.name,
        issueNumber: issueNum,
        coverUrl: approvedUrl,
        publisher: comic.publisher,
        brazilPublisher: comic.brazilPublisher,
        startYear: comic.startYear,
        mainHero: comic.mainHero,
        synopsis: comic.synopsis,
        source: approvedSource || 'Comunidade HQ Collections'
      }).catch(() => {});
    }

    // Auxilia na escolha de capas para as outras edições da mesma HQ
    propagateSeriesSuggestions(updatedComic, preferredSeries);
  };

  // Compactar e converter arquivos de imagem ou Blobs em DataURL otimizada (<= 90KB) para nunca exceder limite do Firestore
  const compressImageFile = (fileOrBlob, maxWidth = 440, maxHeight = 660, quality = 0.78) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          let width = img.width;
          let height = img.height;

          if (width > maxWidth || height > maxHeight) {
            const ratio = Math.min(maxWidth / width, maxHeight / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          let q = quality;
          let dataUrl = canvas.toDataURL('image/jpeg', q);
          while (dataUrl.length > 110000 && q > 0.45) {
            q -= 0.1;
            dataUrl = canvas.toDataURL('image/jpeg', q);
          }
          resolve(dataUrl);
        };
        img.onerror = () => reject(new Error('Falha ao decodificar imagem'));
        img.src = e.target.result;
      };
      reader.onerror = () => reject(new Error('Falha ao ler arquivo'));
      reader.readAsDataURL(fileOrBlob);
    });
  };

  // Salvar capa personalizada na edição (via Colar da área de transferência ou Anexo de Arquivo)
  // Bloqueia permanentemente buscas automáticas nessa edição para nunca ser substituída
  const handleSaveCustomCover = async (comicId, issueNum, coverUrl) => {
    const comic = comicsRef.current.find(c => c.id === comicId);
    if (!comic || !coverUrl) return;

    const key = `${comicId}_${issueNum}`;
    lockedIssuesRef.current.add(key);
    scrapingQueueRef.current.delete(key);

    let finalCoverUrl = coverUrl;
    // Tenta enviar capas locais/coladas (data:image/) para o Firebase Storage; se indisponível, mantém WebP compacto
    if (typeof coverUrl === 'string' && coverUrl.startsWith('data:image/') && currentUser?.uid) {
      const uploaded = await uploadIssueCoverToStorage(currentUser.uid, comicId, issueNum, coverUrl);
      if (uploaded?.uploaded && uploaded.url) {
        finalCoverUrl = uploaded.url;
      }
    }

    const updatedCovers = { ...(comic.issueCovers || {}), [issueNum]: finalCoverUrl };
    const updatedManual = { ...(comic.manualCovers || {}), [issueNum]: true };
    const updatedPending = { ...(comic.pendingCovers || {}) };
    delete updatedPending[issueNum];

    const updatedComic = {
      ...comic,
      issueCovers: updatedCovers,
      manualCovers: updatedManual,
      pendingCovers: updatedPending,
      searchedIssues: { ...(comic.searchedIssues || {}), [issueNum]: true }
    };

    const updated = await saveComic(updatedComic);
    setComics(updated);

    if (expandedAlternativesKey === key) {
      setExpandedAlternativesKey(null);
    }

    setViewingIssueDetail(prev => {
      if (!prev || prev.comic?.id !== comicId) return prev;
      return { comic: updatedComic, issueNum: prev.issueNum };
    });

    setSeriesToast({
      type: 'success',
      message: `Capa oficial fixada e protegida!`,
      detail: `${comic.name} #${format2(issueNum)} salva manualmente — não será substituída pelo buscador.`
    });
    setTimeout(() => setSeriesToast(null), 3500);
  };

  // Anexar imagem a partir de um arquivo salvo no dispositivo
  const handleAttachCoverFromFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !viewingIssueDetail) return;
    e.target.value = '';

    try {
      const compressedDataUrl = await compressImageFile(file);
      await handleSaveCustomCover(
        viewingIssueDetail.comic.id,
        viewingIssueDetail.issueNum,
        compressedDataUrl
      );
    } catch (err) {
      console.error('Erro ao anexar arquivo de imagem:', err);
      alert('Não foi possível processar a imagem do dispositivo. Tente outro arquivo.');
    }
  };

  // Captura global de colagem (Ctrl + V) enquanto o Modal de Colar estiver aberto
  useEffect(() => {
    if (!showPasteCoverModal) return;

    const handleWindowPaste = async (e) => {
      const items = e.clipboardData?.items;
      if (items) {
        for (let i = 0; i < items.length; i++) {
          if (items[i].type.startsWith('image/')) {
            e.preventDefault();
            const file = items[i].getAsFile();
            if (file) {
              try {
                const dataUrl = await compressImageFile(file);
                setPastedCoverUrl(dataUrl);
                return;
              } catch (err) {
                console.error('Erro ao processar imagem colada:', err);
              }
            }
          }
        }
      }

      const text = e.clipboardData?.getData('text');
      if (text && (text.startsWith('http') || text.startsWith('data:image'))) {
        setPastedCoverUrl(text.trim());
      }
    };

    window.addEventListener('paste', handleWindowPaste);
    return () => window.removeEventListener('paste', handleWindowPaste);
  }, [showPasteCoverModal]);

  // Ação de colar via API de Clipboard do navegador
  const handleReadFromClipboard = async () => {
    setIsReadingClipboard(true);
    try {
      if (navigator.clipboard && navigator.clipboard.read) {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          const imageType = item.types.find(t => t.startsWith('image/'));
          if (imageType) {
            const blob = await item.getType(imageType);
            const dataUrl = await compressImageFile(blob);
            setPastedCoverUrl(dataUrl);
            setIsReadingClipboard(false);
            return;
          }
        }
      }

      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text && (text.startsWith('http') || text.startsWith('data:image'))) {
          setPastedCoverUrl(text.trim());
          setIsReadingClipboard(false);
          return;
        }
      }

      alert('Nenhuma imagem detectada na área de transferência. Copie uma imagem (Ctrl+C ou botão direito) ou cole a URL no campo abaixo.');
    } catch (err) {
      console.warn('Clipboard read error:', err);
      alert('Não foi possível acessar a área de transferência automaticamente. Pressione Ctrl+V no teclado ou cole a URL da imagem.');
    } finally {
      setIsReadingClipboard(false);
    }
  };

  // Confirmar e salvar a capa colada
  const handleConfirmPastedCover = async () => {
    if (!pastedCoverUrl || !viewingIssueDetail) return;
    await handleSaveCustomCover(
      viewingIssueDetail.comic.id,
      viewingIssueDetail.issueNum,
      pastedCoverUrl
    );
    setShowPasteCoverModal(false);
    setPastedCoverUrl('');
    setPasteUrlInput('');
  };

  // Rejeitar Capa Pendente (Botão com X vermelho sem texto)
  // Ao rejeitar, busca por todas as ocorrências disponíveis dessa HQ e número e abre o carrossel na linha
  const handleRejectCover = async (comicId, issueNum) => {
    const comic = comics.find(c => c.id === comicId);
    if (!comic) return;

    const pendingCover = comic.pendingCovers?.[issueNum];
    const rejectedUrl = pendingCover?.coverUrl;

    const updatedPending = { ...(comic.pendingCovers || {}) };
    delete updatedPending[issueNum];

    const updatedRejected = { ...(comic.rejectedCovers || {}) };
    if (rejectedUrl) {
      const prevList = updatedRejected[issueNum] || [];
      if (!prevList.includes(rejectedUrl)) {
        updatedRejected[issueNum] = [...prevList, rejectedUrl];
      }
    }

    // Libera a fila
    const queueKey = `${comicId}_${issueNum}`;
    scrapingQueueRef.current.delete(queueKey);

    const updatedComic = {
      ...comic,
      pendingCovers: updatedPending,
      rejectedCovers: updatedRejected
    };

    const updated = await saveComic(updatedComic);
    setComics(updated);

    setViewingIssueDetail(prev => {
      if (!prev || prev.comic?.id !== comicId) return prev;
      return { comic: updatedComic, issueNum: prev.issueNum };
    });

    // Abre imediatamente o carrossel na própria linha buscando todas as ocorrências encontradas
    handleOpenAlternatives(updatedComic, issueNum, rejectedUrl ? [rejectedUrl] : []);
  };

  // Carregar todas as ocorrências de capas para uma edição
  const loadAlternatives = async (comic, issueNum, customExcluded = [], forceRefresh = false) => {
    const key = `${comic.id}_${issueNum}`;
    setAlternativesMap(prev => ({
      ...prev,
      [key]: { loading: true, candidates: prev[key]?.candidates || [] }
    }));

    try {
      const otherCoverUrls = Object.entries(comic.issueCovers || {})
        .filter(([k]) => k !== String(issueNum))
        .map(([, url]) => url)
        .concat(
          Object.entries(comic.pendingCovers || {})
            .filter(([k]) => k !== String(issueNum))
            .map(([, p]) => p?.coverUrl)
            .filter(Boolean)
        );

      const existingRejected = comic.rejectedCovers?.[issueNum];
      const rejectedArr = Array.isArray(existingRejected) 
        ? existingRejected 
        : (existingRejected ? [existingRejected] : []);

      const allExcluded = Array.from(new Set([
        ...rejectedArr,
        ...otherCoverUrls,
        ...customExcluded
      ]));

      const result = await searchAllIssueCovers(comic, issueNum, allExcluded, { forceRefresh });
      setAlternativesMap(prev => ({
        ...prev,
        [key]: { loading: false, candidates: result.candidates || [] }
      }));
    } catch (err) {
      console.warn('Erro ao carregar todas as alternativas de capa:', err);
      setAlternativesMap(prev => ({
        ...prev,
        [key]: { loading: false, candidates: [] }
      }));
    }
  };

  // Abrir ou alternar o carrossel de todas as ocorrências de capas para uma edição
  const handleOpenAlternatives = async (comic, issueNum, customExcluded = []) => {
    const key = `${comic.id}_${issueNum}`;
    
    // Se já estiver aberto para esta chave e não for uma rejeição forçada, permite alternar/fechar
    if (expandedAlternativesKey === key && customExcluded.length === 0) {
      setExpandedAlternativesKey(null);
      return;
    }

    setExpandedAlternativesKey(key);
    await loadAlternatives(comic, issueNum, customExcluded);
  };

  // Carregamento automático de alternativas de capa quando o modal de detalhes da edição for aberto (apenas se a capa ainda não estiver fixada)
  useEffect(() => {
    if (!viewingIssueDetail) return;
    const { comic, issueNum } = viewingIssueDetail;
    const hasFixedCover = Boolean(comic.issueCovers?.[issueNum]);
    // Se a edição já tem capa fixada oficialmente, o carrossel fica fechado e não faz requisição
    if (hasFixedCover) return;

    const key = `${comic.id}_${issueNum}`;
    if (!alternativesMap[key]) {
      loadAlternatives(comic, issueNum);
    }
  }, [viewingIssueDetail?.comic?.id, viewingIssueDetail?.issueNum, viewingIssueDetail?.comic?.issueCovers]);

  // Selecionar uma capa alternativa do carrossel para ser a nova candidata pendente
  const handleSelectAlternative = async (comicId, issueNum, candidate) => {
    const comic = comicsRef.current.find(c => c.id === comicId);
    if (!comic) return;

    // Nunca cria sugestão pendente se a edição já possui capa fixada oficialmente
    if (comic.issueCovers?.[issueNum] || comic.manualCovers?.[issueNum]) {
      return;
    }

    const freshPending = {
      ...(comic.pendingCovers || {}),
      [issueNum]: {
        coverUrl: candidate.coverUrl,
        source: candidate.source,
        year: candidate.year,
        volume: candidate.volume,
        title: candidate.title
      }
    };

    const saved = await patchComicFields(comicId, { pendingCovers: freshPending });
    setComics(saved);

    const freshComic = saved.find(c => c.id === comicId);
    setViewingIssueDetail(prev => {
      if (!prev || prev.comic?.id !== comicId || !freshComic) return prev;
      return { comic: freshComic, issueNum: prev.issueNum };
    });
  };

  // Solicitar confirmação para desvincular capa fixada (abre modal de alerta customizado)
  const requestUnlinkCover = (comicId, comicName, issueNum, coverUrl) => {
    setUnlinkConfirmation({ comicId, comicName, issueNum, coverUrl });
  };

  // Confirmar desvinculação da capa e reabrir o carrossel de alternativas
  const handleConfirmUnlinkCover = async () => {
    if (!unlinkConfirmation) return;
    const { comicId, issueNum } = unlinkConfirmation;
    setUnlinkConfirmation(null);
    await handleRemoveFixedCover(comicId, issueNum);
  };

  // Desvincular / Remover Capa Fixada e reabrir imediatamente o carrossel de alternativas
  const handleRemoveFixedCover = async (comicId, issueNum) => {
    const comic = comicsRef.current.find(c => c.id === comicId);
    if (!comic) return;

    const key = `${comicId}_${issueNum}`;
    lockedIssuesRef.current.delete(key);

    const unlinkedCoverUrl = comic.issueCovers?.[issueNum];
    const updatedCovers = { ...(comic.issueCovers || {}) };
    delete updatedCovers[issueNum];
    const updatedManual = { ...(comic.manualCovers || {}) };
    delete updatedManual[issueNum];

    const updatedComic = {
      ...comic,
      issueCovers: updatedCovers,
      manualCovers: updatedManual
    };

    const updated = await saveComic(updatedComic);
    setComics(updated);

    setViewingIssueDetail(prev => {
      if (!prev || prev.comic?.id !== comicId) return prev;
      return { comic: updatedComic, issueNum: prev.issueNum };
    });

    // Reabre imediatamente o carrossel de alternativas para escolher uma nova capa na hora
    await loadAlternatives(updatedComic, issueNum, unlinkedCoverUrl ? [unlinkedCoverUrl] : []);
  };

  // Aprovar Todas as Capas Pendentes (Ação em Lote)
  // Exclusivo para edições com capas pendentes de aprovação (não altera edições já aprovadas)
  const handleApproveAllPending = async () => {
    if (targetPendingIssues.length === 0 || isProcessingBatch) return;

    setIsProcessingBatch(true);
    try {
      const pendingByComic = new Map();
      targetPendingIssues.forEach(item => {
        if (!pendingByComic.has(item.comicId)) {
          pendingByComic.set(item.comicId, []);
        }
        pendingByComic.get(item.comicId).push(item.issueNum);
      });

      const changedComics = [];
      comics.forEach(comic => {
        const issueNums = pendingByComic.get(comic.id);
        if (!issueNums || issueNums.length === 0) return;

        const updatedCovers = { ...(comic.issueCovers || {}) };
        const updatedPending = { ...(comic.pendingCovers || {}) };

        issueNums.forEach(num => {
          const p = updatedPending[num];
          if (p?.coverUrl) {
            updatedCovers[num] = p.coverUrl;
            delete updatedPending[num];
          }
        });

        changedComics.push({
          ...comic,
          issueCovers: updatedCovers,
          pendingCovers: updatedPending
        });
      });

      if (changedComics.length > 0) {
        const saved = await saveComicsBatch(changedComics);
        setComics(saved);

        setViewingIssueDetail(prev => {
          if (!prev || !pendingByComic.has(prev.comic?.id)) return prev;
          const fresh = saved.find(c => c.id === prev.comic.id);
          return fresh ? { comic: fresh, issueNum: prev.issueNum } : prev;
        });
      }
    } catch (err) {
      console.error('Erro ao aprovar todas as capas pendentes:', err);
    } finally {
      setIsProcessingBatch(false);
    }
  };

  // Rejeitar Todas as Capas Pendentes (Ação em Lote)
  // Exclusivo para edições com capas pendentes de aprovação e dispara busca por capas anteriores
  const handleRejectAllPending = async () => {
    if (targetPendingIssues.length === 0 || isProcessingBatch) return;

    setIsProcessingBatch(true);
    try {
      const pendingByComic = new Map();
      targetPendingIssues.forEach(item => {
        if (!pendingByComic.has(item.comicId)) {
          pendingByComic.set(item.comicId, []);
        }
        pendingByComic.get(item.comicId).push(item.issueNum);
      });

      const changedComics = [];
      const rejectedPairs = [];

      comics.forEach(comic => {
        const issueNums = pendingByComic.get(comic.id);
        if (!issueNums || issueNums.length === 0) return;

        const updatedPending = { ...(comic.pendingCovers || {}) };
        const updatedRejected = { ...(comic.rejectedCovers || {}) };

        issueNums.forEach(num => {
          const p = updatedPending[num];
          const rejectedUrl = p?.coverUrl;
          delete updatedPending[num];

          if (rejectedUrl) {
            const prevList = updatedRejected[num] || [];
            if (!prevList.includes(rejectedUrl)) {
              updatedRejected[num] = [...prevList, rejectedUrl];
            }
          }

          const queueKey = `${comic.id}_${num}`;
          scrapingQueueRef.current.delete(queueKey);
          rejectedPairs.push({ comicId: comic.id, issueNum: num });
        });

        changedComics.push({
          ...comic,
          pendingCovers: updatedPending,
          rejectedCovers: updatedRejected
        });
      });

      if (changedComics.length > 0) {
        const saved = await saveComicsBatch(changedComics);
        setComics(saved);

        setViewingIssueDetail(prev => {
          if (!prev || !pendingByComic.has(prev.comic?.id)) return prev;
          const fresh = saved.find(c => c.id === prev.comic.id);
          return fresh ? { comic: fresh, issueNum: prev.issueNum } : prev;
        });

        // Buscar sequencialmente a próxima alternativa cronológica para cada edição rejeitada (sem sobrescrever capas fixadas/coladas)
        setTimeout(async () => {
          for (const pair of rejectedPairs) {
            const freshComic = comicsRef.current.find(c => c.id === pair.comicId);
            const pairKey = `${pair.comicId}_${pair.issueNum}`;
            if (!freshComic || freshComic.issueCovers?.[pair.issueNum] || freshComic.manualCovers?.[pair.issueNum] || lockedIssuesRef.current.has(pairKey)) {
              continue;
            }

            const otherCoverUrls = Object.entries(freshComic.issueCovers || {})
              .filter(([k]) => k !== String(pair.issueNum))
              .map(([, url]) => url)
              .concat(
                Object.entries(freshComic.pendingCovers || {})
                  .filter(([k]) => k !== String(pair.issueNum))
                  .map(([, p]) => p?.coverUrl)
                  .filter(Boolean)
              );

            const allExcluded = Array.from(new Set([...(freshComic.rejectedCovers?.[pair.issueNum] || []), ...otherCoverUrls]));

            try {
              const nextRes = await searchIssueCover(freshComic, pair.issueNum, allExcluded);
              const latestAfter = comicsRef.current.find(c => c.id === pair.comicId);
              if (!latestAfter || latestAfter.issueCovers?.[pair.issueNum] || latestAfter.manualCovers?.[pair.issueNum] || lockedIssuesRef.current.has(pairKey)) {
                continue;
              }
              if (nextRes.found && nextRes.coverUrl && !allExcluded.includes(nextRes.coverUrl)) {
                const resaved = await patchComicFields(pair.comicId, {
                  pendingCovers: {
                    ...(latestAfter.pendingCovers || {}),
                    [pair.issueNum]: {
                      coverUrl: nextRes.coverUrl,
                      source: nextRes.source,
                      year: nextRes.year,
                      title: nextRes.title
                    }
                  }
                });
                setComics(resaved);
              }
            } catch (e) {
              console.warn('Erro ao buscar alternativa após rejeição em lote:', e);
            }
          }
        }, 150);
      }
    } catch (err) {
      console.error('Erro ao rejeitar todas as capas pendentes:', err);
    } finally {
      setIsProcessingBatch(false);
    }
  };

  // Forçar busca manual de capa na tela de detalhes
  const handleManualSearchCover = async (comic, issueNum) => {
    const latestStart = comicsRef.current.find(c => c.id === comic.id) || comic;
    if (latestStart.issueCovers?.[issueNum] || latestStart.manualCovers?.[issueNum]) {
      return;
    }

    setIsSearchingSingleCover(true);
    try {
      const otherCoverUrls = Object.entries(latestStart.issueCovers || {})
        .filter(([k]) => k !== String(issueNum))
        .map(([, url]) => url)
        .concat(
          Object.entries(latestStart.pendingCovers || {})
            .filter(([k]) => k !== String(issueNum))
            .map(([, p]) => p?.coverUrl)
            .filter(Boolean)
        );

      const allExcluded = Array.from(new Set([...(latestStart.rejectedCovers?.[issueNum] || []), ...otherCoverUrls]));

      const res = await searchIssueCover(latestStart, issueNum, allExcluded, { forceRefresh: true });
      const latestAfter = comicsRef.current.find(c => c.id === comic.id) || latestStart;
      if (latestAfter.issueCovers?.[issueNum] || latestAfter.manualCovers?.[issueNum]) {
        return;
      }

      if (res.found && res.coverUrl && !allExcluded.includes(res.coverUrl)) {
        const updatedPending = {
          ...(latestAfter.pendingCovers || {}),
          [issueNum]: {
            coverUrl: res.coverUrl,
            source: res.source,
            year: res.year,
            title: res.title
          }
        };
        const updated = await patchComicFields(comic.id, { pendingCovers: updatedPending });
        setComics(updated);
        const freshComic = updated.find(c => c.id === comic.id);
        setViewingIssueDetail(prev => {
          if (!prev || prev.comic?.id !== comic.id || !freshComic) return prev;
          return { comic: freshComic, issueNum };
        });
        loadAlternatives(freshComic || latestStart, issueNum, [], true);
      } else {
        alert('Nenhuma capa localizada nos servidores para esta edição.');
      }
    } catch (e) {
      alert('Falha ao pesquisar capa.');
    } finally {
      setIsSearchingSingleCover(false);
    }
  };

  // Ciclar tipo diretamente no card
  const handleCycleComicType = async (comic) => {
    const latest = comicsRef.current.find(c => c.id === comic.id) || comic;
    const currentIndex = COMIC_TYPES.indexOf(latest.type || 'Mensal');
    const nextIndex = (currentIndex + 1) % COMIC_TYPES.length;
    const updated = await patchComicFields(latest.id, { type: COMIC_TYPES[nextIndex] });
    setComics(updated);
  };

  // Ciclar editora diretamente no card
  const handleCycleComicPublisher = async (comic) => {
    const latest = comicsRef.current.find(c => c.id === comic.id) || comic;
    const currentIndex = PUBLISHERS.indexOf(latest.publisher || 'Marvel');
    const nextIndex = (currentIndex + 1) % PUBLISHERS.length;
    const updated = await patchComicFields(latest.id, { publisher: PUBLISHERS[nextIndex] });
    setComics(updated);
  };

  // Alternar visualização de dezenas ocultas anteriores
  const handleToggleHiddenChunks = async (comic) => {
    const latest = comicsRef.current.find(c => c.id === comic.id) || comic;
    const updated = await patchComicFields(latest.id, { showHiddenChunks: !latest.showHiddenChunks });
    setComics(updated);
  };

  // Alternar expandir/recolher bloco resumido (ex: 01..10)
  const handleToggleChunkExpand = async (comic, chunkStart) => {
    const latest = comicsRef.current.find(c => c.id === comic.id) || comic;
    const currentExpanded = latest.expandedChunks || [];
    const isExpanded = currentExpanded.includes(chunkStart);
    const newExpanded = isExpanded
      ? currentExpanded.filter(c => c !== chunkStart)
      : [...currentExpanded, chunkStart];

    const updated = await patchComicFields(latest.id, { expandedChunks: newExpanded });
    setComics(updated);
  };

  // Encerrar item / Minissérie (conclui e resume até o maior número marcado)
  const handleToggleCompleteSeries = async (comic) => {
    const latest = comicsRef.current.find(c => c.id === comic.id) || comic;
    if (latest.isCompleted) {
      const updated = await patchComicFields(latest.id, {
        isCompleted: false,
        completedUntil: null
      });
      setComics(updated);
      return;
    }

    const startFrom = typeof latest.startFrom === 'number' && latest.startFrom > 1 ? latest.startFrom : 1;
    const maxNum = latest.ownedNumbers && latest.ownedNumbers.length > 0 
      ? Math.max(...latest.ownedNumbers) 
      : startFrom;

    const count = Math.max(1, maxNum - startFrom + 1);
    const completeRange = Array.from({ length: count }, (_, i) => startFrom + i);

    const updated = await patchComicFields(latest.id, {
      isCompleted: true,
      completedUntil: maxNum,
      ownedNumbers: completeRange,
      expandedChunks: []
    });
    setComics(updated);
  };

  // Iniciar modo de edição completa da HQ
  const handleStartEdit = (comic) => {
    setEditingComic(comic);
    setEditNameInput(comic.name);
    setEditTypeInput(comic.type || 'Mensal');
    setEditPublisherInput(comic.publisher || 'Marvel');
    setEditStartFromInput(String(comic.startFrom || 1));
    setEditStartYearInput(comic.startYear || '');
    setEditBrazilPublisherInput(comic.brazilPublisher || '');
    setEditMainHeroInput(comic.mainHero || '');
    setEditSynopsisInput(comic.synopsis || comic.description || '');
  };

  // Busca assistida de metadados para o modal de edição
  const handleEnrichEditForm = async () => {
    const trimmed = editNameInput.trim();
    if (!trimmed) return;
    setIsEnrichingEdit(true);
    try {
      const meta = await fetchComicMetadataOnline(trimmed, editPublisherInput, {
        startYear: editStartYearInput,
        brazilPublisher: editBrazilPublisherInput,
        mainHero: editMainHeroInput,
        synopsis: editSynopsisInput
      });
      const f = meta?.fields || meta;
      if (f) {
        if (f.startYear && !editStartYearInput) setEditStartYearInput(f.startYear);
        if (f.brazilPublisher && !editBrazilPublisherInput) setEditBrazilPublisherInput(f.brazilPublisher);
        if (f.mainHero && !editMainHeroInput) setEditMainHeroInput(f.mainHero);
        if (f.publisher && (!editPublisherInput || editPublisherInput === 'Outras')) setEditPublisherInput(f.publisher);
        if (f.synopsis && !editSynopsisInput) setEditSynopsisInput(f.synopsis);
      }
    } catch (err) {
      console.warn('Erro ao buscar dados na edição:', err);
    } finally {
      setIsEnrichingEdit(false);
    }
  };

  // Salvar alteração no modal de edição usando patch parcial para nunca sobrescrever capas fixadas
  const handleSaveEdit = async () => {
    if (!editingComic) return;
    const trimmed = editNameInput.trim();
    if (!trimmed) return;
    const parsedStart = parseInt(editStartFromInput, 10);
    const startFrom = !isNaN(parsedStart) && parsedStart > 1 ? parsedStart : 1;

    const updated = await patchComicFields(editingComic.id, {
      name: trimmed,
      type: editTypeInput,
      publisher: editPublisherInput,
      startFrom,
      startYear: editStartYearInput.trim(),
      brazilPublisher: editBrazilPublisherInput.trim(),
      mainHero: editMainHeroInput.trim(),
      synopsis: editSynopsisInput.trim()
    });
    setComics(updated);
    setEditingComic(null);
  };

  // Confirmar e excluir HQ
  const handleDeleteComic = async (comicId) => {
    const updated = await deleteComic(comicId);
    setComics(updated);
    setConfirmDeleteId(null);
    setEditingComic(null);
  };

  // Abertura do Modal de Título de Edição Específica
  const handleOpenIssueTitleModal = (comic, issueNum) => {
    if (comic.type !== 'Minissérie' && comic.type !== 'Coleção') return;
    const currentTitle = comic.issueTitles?.[issueNum] || '';
    setIssueTitleModal({ comic, issueNum, currentTitle });
    setIssueTitleInput(currentTitle);
  };

  // Salvar Título de Edição
  const handleSaveIssueTitle = async () => {
    if (!issueTitleModal) return;
    const { comic, issueNum } = issueTitleModal;
    const latest = comicsRef.current.find(c => c.id === comic.id) || comic;
    const trimmed = issueTitleInput.trim();
    const updatedTitles = { ...(latest.issueTitles || {}) };
    
    if (trimmed) {
      updatedTitles[issueNum] = trimmed;
    } else {
      delete updatedTitles[issueNum];
    }

    const updated = await patchComicFields(latest.id, { issueTitles: updatedTitles });
    setComics(updated);
    setIssueTitleModal(null);
  };

  // Remover Título de Edição
  const handleRemoveIssueTitle = async () => {
    if (!issueTitleModal) return;
    const { comic, issueNum } = issueTitleModal;
    const updatedTitles = { ...(comic.issueTitles || {}) };
    delete updatedTitles[issueNum];

    const updatedComic = {
      ...comic,
      issueTitles: updatedTitles
    };

    const updated = await saveComic(updatedComic);
    setComics(updated);
    setIssueTitleModal(null);
  };

  // Drag and Drop Handlers
  const handleDragStart = (e, index) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', index);
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    if (dragOverIndex !== index) {
      setDragOverIndex(index);
    }
  };

  const handleDrop = async (e, targetIndex) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === targetIndex) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      return;
    }

    const updatedList = [...sortedAndFilteredComics];
    const [movedItem] = updatedList.splice(draggedIndex, 1);
    updatedList.splice(targetIndex, 0, movedItem);

    setSortOrder('personal');
    setDraggedIndex(null);
    setDragOverIndex(null);

    const reindexedList = updatedList.map((item, idx) => ({
      ...item,
      position: idx
    }));

    const fullComicsMap = new Map(comics.map(c => [c.id, c]));
    reindexedList.forEach(item => fullComicsMap.set(item.id, item));
    const fullList = Array.from(fullComicsMap.values());

    setComics(fullList);
    await saveAllComicsOrder(fullList);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  // Mover card para cima/baixo manualmente
  const handleMoveCard = async (index, direction) => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= sortedAndFilteredComics.length) return;

    const updatedList = [...sortedAndFilteredComics];
    const [movedItem] = updatedList.splice(index, 1);
    updatedList.splice(targetIndex, 0, movedItem);

    setSortOrder('personal');

    const reindexedList = updatedList.map((item, idx) => ({
      ...item,
      position: idx
    }));

    const fullComicsMap = new Map(comics.map(c => [c.id, c]));
    reindexedList.forEach(item => fullComicsMap.set(item.id, item));
    const fullList = Array.from(fullComicsMap.values());

    setComics(fullList);
    await saveAllComicsOrder(fullList);
  };

  // Filtragem e Ordenação (A-Z, Z-A, Ordem Pessoal)
  const sortedAndFilteredComics = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();

    const filtered = comics.filter((comic) => {
      if (query && !comic.name.toLowerCase().includes(query)) {
        return false;
      }
      if (filterType !== 'Todos' && (comic.type || 'Mensal') !== filterType) {
        return false;
      }
      if (filterPublisher !== 'Todas' && (comic.publisher || 'Marvel') !== filterPublisher) {
        return false;
      }
      if (filterStatus === 'Em Andamento' && comic.isCompleted) {
        return false;
      }
      if (filterStatus === 'Encerrados' && !comic.isCompleted) {
        return false;
      }
      return true;
    });

    return filtered.sort((a, b) => {
      if (sortOrder === 'hero') {
        const heroA = (a.mainHero || '').trim();
        const heroB = (b.mainHero || '').trim();
        if (heroA && heroB) {
          const comp = heroA.localeCompare(heroB, 'pt-BR', { sensitivity: 'base' });
          if (comp !== 0) return comp;
        } else if (heroA && !heroB) {
          return -1;
        } else if (!heroA && heroB) {
          return 1;
        }
        return a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' });
      }
      if (sortOrder === 'A-Z') {
        return a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' });
      }
      if (sortOrder === 'Z-A') {
        return b.name.localeCompare(a.name, 'pt-BR', { sensitivity: 'base' });
      }
      const posA = typeof a.position === 'number' ? a.position : 0;
      const posB = typeof b.position === 'number' ? b.position : 0;
      return posA - posB;
    });
  }, [comics, searchQuery, filterType, filterPublisher, filterStatus, sortOrder]);

  const totalComics = comics.length;
  const totalIssuesOwned = useMemo(() => {
    return comics.reduce((acc, c) => acc + (c.ownedNumbers?.length || 0), 0);
  }, [comics]);

  // Quantidade de HQs que possuem campos de metadados (sinopse, ano, editora BR, herói) em branco
  const missingMetadataCount = useMemo(() => {
    return comics.filter(c => analyzeComicMissingData(c).hasMissingMetadata).length;
  }, [comics]);

  // Etapa 1 de Completar Faltantes: SOMENTE busca dados faltantes (não salva nada ainda) para revisão do usuário
  const handlePreviewMissingData = async (comicId, fieldsConfig) => {
    const target = comicsRef.current.find(c => c.id === comicId);
    if (!target) return null;

    const fields = {};
    const sources = {};
    const covers = [];

    // 1. Metadados em branco
    const needsSynopsis = fieldsConfig.synopsis && !(target.synopsis || target.description || '').trim();
    const needsYear = fieldsConfig.startYear && !(target.startYear || '').trim();
    const needsBrPub = fieldsConfig.brazilPublisher && !(target.brazilPublisher || '').trim();
    const needsHero = fieldsConfig.mainHero && !(target.mainHero || '').trim();

    if (needsSynopsis || needsYear || needsBrPub || needsHero) {
      try {
        const meta = await fetchComicMetadataOnline(target.name, target.publisher, target);
        const f = meta?.fields || meta;
        if (f) {
          if (needsSynopsis && f.synopsis) {
            fields.synopsis = f.synopsis;
            sources.synopsis = meta?.sources?.synopsis || 'Web PT-BR';
          }
          if (needsYear && f.startYear) {
            fields.startYear = f.startYear;
            sources.startYear = meta?.sources?.startYear || 'Web PT-BR';
          }
          if (needsBrPub && f.brazilPublisher) {
            fields.brazilPublisher = f.brazilPublisher;
            sources.brazilPublisher = meta?.sources?.brazilPublisher || 'Web PT-BR';
          }
          if (needsHero && f.mainHero) {
            fields.mainHero = f.mainHero;
            sources.mainHero = meta?.sources?.mainHero || 'Web PT-BR';
          }
        }
      } catch (err) {
        console.warn('Erro ao buscar prévia de metadados faltantes:', err);
      }
    }

    // 2. Capas faltantes (apenas se marcado e somente para edições sem issueCovers/manualCovers)
    if (fieldsConfig.covers) {
      const analysis = analyzeComicMissingData(target);
      for (const n of analysis.missingIssueNums) {
        const key = `${comicId}_${n}`;
        if (target.issueCovers?.[n] || target.manualCovers?.[n] || lockedIssuesRef.current.has(key)) {
          continue;
        }
        const otherCoverUrls = Object.entries(target.issueCovers || {})
          .filter(([k]) => k !== String(n))
          .map(([, url]) => url);
        const excluded = Array.from(new Set([...(target.rejectedCovers?.[n] || []), ...otherCoverUrls]));
        try {
          const res = await searchIssueCover(target, n, excluded);
          if (res?.found && res.coverUrl && !excluded.includes(res.coverUrl)) {
            covers.push({
              issueNum: n,
              coverUrl: res.coverUrl,
              source: res.source,
              year: res.year,
              title: res.title
            });
          }
        } catch {}
      }
    }

    return {
      comicName: target.name,
      fields,
      sources,
      covers
    };
  };

  // Etapa 2 de Completar Faltantes: Salva SOMENTE os campos revisados e confirmados pelo usuário
  const handleApplyMissingData = async (comicId, approvedPatch, approvedCovers = []) => {
    try {
      const fresh = comicsRef.current.find(c => c.id === comicId);
      if (!fresh) return { ok: false, error: 'HQ não encontrada.' };

      const finalPatch = {};
      if (approvedPatch.synopsis && !(fresh.synopsis || fresh.description || '').trim()) {
        finalPatch.synopsis = approvedPatch.synopsis;
      }
      if (approvedPatch.startYear && !(fresh.startYear || '').trim()) {
        finalPatch.startYear = approvedPatch.startYear;
      }
      if (approvedPatch.brazilPublisher && !(fresh.brazilPublisher || '').trim()) {
        finalPatch.brazilPublisher = approvedPatch.brazilPublisher;
      }
      if (approvedPatch.mainHero && !(fresh.mainHero || '').trim()) {
        finalPatch.mainHero = approvedPatch.mainHero;
      }

      if (approvedCovers.length > 0) {
        const updatedPending = { ...(fresh.pendingCovers || {}) };
        const updatedSearched = { ...(fresh.searchedIssues || {}) };
        approvedCovers.forEach(c => {
          const n = c.issueNum;
          const key = `${comicId}_${n}`;
          if (!fresh.issueCovers?.[n] && !fresh.manualCovers?.[n] && !lockedIssuesRef.current.has(key)) {
            updatedPending[n] = {
              coverUrl: c.coverUrl,
              source: c.source,
              year: c.year,
              title: c.title
            };
            updatedSearched[n] = true;
          }
        });
        finalPatch.pendingCovers = updatedPending;
        finalPatch.searchedIssues = updatedSearched;
      }

      if (Object.keys(finalPatch).length === 0) {
        return { ok: true };
      }

      const saved = await patchComicFields(comicId, finalPatch);
      setComics(saved);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.message || 'Erro ao salvar alterações.' };
    }
  };

  // Helpers de estilo de Editora (incluindo Crossover)

  const format2 = (n) => String(n).padStart(2, '0');

  // Helpers de Estilização por Tipo (contraste forte nos temas Light e Bege Conforto)
  const getTypeBadgeStyle = (type) => {
    const isLight = userSettings?.theme === 'light' || userSettings?.theme === 'sepia';
    switch (type) {
      case 'Especial':
        return isLight
          ? 'bg-red-100 text-red-800 border-red-300'
          : 'bg-red-500/20 text-red-200 border-red-500/40';
      case 'Minissérie':
        return isLight
          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
          : 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40';
      case 'Coleção':
        return isLight
          ? 'bg-amber-100 text-amber-900 border-amber-300'
          : 'bg-amber-500/20 text-amber-200 border-amber-500/40';
      case 'Mangá':
        return isLight
          ? 'bg-sky-100 text-sky-900 border-sky-300'
          : 'bg-sky-500/20 text-sky-200 border-sky-500/40';
      case 'Encadernado':
      case 'Omnibus':
      case 'Box':
        return isLight
          ? 'bg-stone-200 text-stone-900 border-stone-400'
          : 'bg-stone-500/25 text-stone-100 border-stone-400/40';
      case 'One-Shot':
        return isLight
          ? 'bg-teal-100 text-teal-900 border-teal-300'
          : 'bg-teal-500/20 text-teal-200 border-teal-500/40';
      case 'Mensal':
      default:
        return isLight
          ? 'bg-blue-100 text-blue-900 border-blue-300'
          : 'bg-blue-500/20 text-blue-200 border-blue-500/40';
    }
  };

  // Helpers de Estilização por Editora (reutiliza taxonomia centralizada v2.0.0)
  const getPublisherBadgeStyle = (pub) => `${getPublisherBadgeClass(pub)} font-bold tracking-wide`;

  const hasActiveFilters = filterType !== 'Todos' || filterPublisher !== 'Todas' || filterStatus !== 'Todos' || viewMode !== 'all' || Boolean(searchQuery.trim());

  // Limites de edições navegáveis para uma HQ no modal de detalhes
  const getComicMinNavigableIssue = (comic) => {
    if (!comic) return 1;
    const startFrom = typeof comic.startFrom === 'number' && comic.startFrom > 1 ? comic.startFrom : 1;
    const initialChunkStart = Math.floor((startFrom - 1) / 10) * 10 + 1;
    const hasHiddenPriorChunks = initialChunkStart > 1;
    return (hasHiddenPriorChunks && comic.showHiddenChunks) ? 1 : startFrom;
  };

  const getComicMaxNavigableIssue = (comic) => {
    if (!comic) return 10;
    const startFrom = typeof comic.startFrom === 'number' && comic.startFrom > 1 ? comic.startFrom : 1;
    const initialChunkStart = Math.floor((startFrom - 1) / 10) * 10 + 1;

    // Se for minissérie ou coleção encerrada com total pré-definido em completedUntil
    if ((comic.isCompleted || comic.type === 'Minissérie' || comic.type === 'Coleção') && 
        typeof comic.completedUntil === 'number' && comic.completedUntil >= startFrom) {
      return comic.completedUntil;
    }

    // Edições com algum lançamento ou registro (owned, read, wishlist, título específico ou capa)
    const activeNums = [
      ...(comic.ownedNumbers || []),
      ...Object.keys(comic.issueStates || {})
        .filter(n => comic.issueStates[n] && comic.issueStates[n] !== 'none')
        .map(Number),
      ...Object.keys(comic.issueTitles || {}).map(Number),
      ...Object.keys(comic.issueCovers || {}).map(Number)
    ];

    const baseChunkEnd = initialChunkStart + 9;
    if (activeNums.length === 0) {
      return baseChunkEnd;
    }

    const highestActive = Math.max(...activeNums);
    if (highestActive <= baseChunkEnd) {
      // Se não houver nenhum lançamento além da primeira dezena (1..10), o teto é 10
      return baseChunkEnd;
    }

    // Se houver lançamentos além da primeira dezena (ex: 11 ao 20), continua avançando até a dezena do maior lançamento
    const chunkOfHighest = Math.ceil(highestActive / 10) * 10;
    return Math.max(baseChunkEnd, chunkOfHighest);
  };

  // Metadados de Navegação Lateral no Modal de Detalhes da Edição
  const issueNavigationInfo = useMemo(() => {
    if (!viewingIssueDetail) {
      return {
        hasPrev: false,
        hasNext: false,
        prevTitle: '',
        nextTitle: '',
        prevComic: null,
        prevIssue: null,
        nextComic: null,
        nextIssue: null
      };
    }

    const comicList = sortedAndFilteredComics.length > 0 ? sortedAndFilteredComics : comics;
    const currentComicIndex = comicList.findIndex(c => c.id === viewingIssueDetail.comic.id);
    const currentComic = (currentComicIndex !== -1 ? comicList[currentComicIndex] : null) || viewingIssueDetail.comic;
    const currentIssue = viewingIssueDetail.issueNum;

    const minIssue = getComicMinNavigableIssue(currentComic);
    const maxIssue = getComicMaxNavigableIssue(currentComic);

    let hasPrev = false;
    let prevTitle = '';
    let prevComic = null;
    let prevIssue = null;

    if (currentIssue > minIssue) {
      hasPrev = true;
      prevComic = currentComic;
      prevIssue = currentIssue - 1;
      prevTitle = `Edição anterior (#${format2(prevIssue)})`;
    } else if (currentComicIndex > 0) {
      hasPrev = true;
      prevComic = comicList[currentComicIndex - 1];
      prevIssue = getComicMaxNavigableIssue(prevComic);
      prevTitle = `HQ Anterior: ${prevComic.name} (#${format2(prevIssue)})`;
    }

    let hasNext = false;
    let nextTitle = '';
    let nextComic = null;
    let nextIssue = null;

    if (currentIssue < maxIssue) {
      hasNext = true;
      nextComic = currentComic;
      nextIssue = currentIssue + 1;
      nextTitle = `Próxima edição (#${format2(nextIssue)})`;
    } else if (currentComicIndex !== -1 && currentComicIndex < comicList.length - 1) {
      hasNext = true;
      nextComic = comicList[currentComicIndex + 1];
      nextIssue = getComicMinNavigableIssue(nextComic);
      nextTitle = `Próxima HQ: ${nextComic.name} (#${format2(nextIssue)})`;
    }

    return {
      hasPrev,
      hasNext,
      prevTitle,
      nextTitle,
      prevComic,
      prevIssue,
      nextComic,
      nextIssue
    };
  }, [viewingIssueDetail, sortedAndFilteredComics, comics]);

  const handlePrevIssueDetail = () => {
    if (!issueNavigationInfo.hasPrev || !issueNavigationInfo.prevComic) return;
    setViewingIssueDetail({
      comic: issueNavigationInfo.prevComic,
      issueNum: issueNavigationInfo.prevIssue
    });
  };

  const handleNextIssueDetail = () => {
    if (!issueNavigationInfo.hasNext || !issueNavigationInfo.nextComic) return;
    setViewingIssueDetail({
      comic: issueNavigationInfo.nextComic,
      issueNum: issueNavigationInfo.nextIssue
    });
  };

  // Atalhos de teclado (Seta Esquerda / Seta Direita / Escape) no Modal de Detalhes
  useEffect(() => {
    if (!viewingIssueDetail && !fullscreenCover) return;

    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (fullscreenCover) {
          setFullscreenCover(null);
        } else {
          setViewingIssueDetail(null);
        }
        return;
      }
      if (fullscreenCover || !viewingIssueDetail) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (issueNavigationInfo.hasPrev && issueNavigationInfo.prevComic) {
          setViewingIssueDetail({
            comic: issueNavigationInfo.prevComic,
            issueNum: issueNavigationInfo.prevIssue
          });
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (issueNavigationInfo.hasNext && issueNavigationInfo.nextComic) {
          setViewingIssueDetail({
            comic: issueNavigationInfo.nextComic,
            issueNum: issueNavigationInfo.nextIssue
          });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewingIssueDetail, issueNavigationInfo, fullscreenCover]);

  // Cor de fundo dinâmica a partir dos 4 temas oficiais Milkfed
  const activeBgColor = useMemo(() => {
    const theme = userSettings?.theme || 'dark';
    if (theme === 'light') return '#F4F6F9';
    if (theme === 'sepia') return '#F5EFEB';
    if (theme === 'graphite') return '#1E232B';
    return '#0F1117';
  }, [userSettings?.theme]);

  const densityClass = useMemo(() => {
    if (userSettings?.density === 'compact') return 'p-2 sm:p-2.5 gap-2';
    if (userSettings?.density === 'relaxed') return 'p-4 sm:p-5 gap-4';
    return 'p-3 sm:p-3.5 gap-3';
  }, [userSettings?.density]);

  // Tela de Abertura / Splash Screen animada enquanto a base da coleção carrega
  if (!isCollectionLoaded) {
    return (
      <SplashScreen
        progress={splashProgress}
        statusMessage={splashMessage}
        isComplete={splashProgress >= 100}
      />
    );
  }

  // Handlers da Fase 2 Comercial: Onboarding 30s & Preço de Capa (R$)
  const handleDismissOnboarding = () => {
    setOnboardingDismissed(true);
    try { localStorage.setItem('hq_collections_onboarding_done', 'true'); } catch {}
  };

  const handleOnboardingAddSeries = async (selectedList = []) => {
    if (!Array.isArray(selectedList) || selectedList.length === 0) return;
    const basePos = comics.length;
    const createdBatch = selectedList.map((item, idx) => ({
      id: 'comic_' + Date.now() + '_' + idx + '_' + Math.random().toString(36).slice(2, 6),
      name: item.name,
      type: item.type || 'Mensal',
      publisher: item.publisher || 'Marvel',
      startFrom: 1,
      showHiddenChunks: false,
      startYear: '',
      brazilPublisher: item.brazilPublisher || '',
      mainHero: item.mainHero || '',
      synopsis: '',
      isbn: '',
      ownedNumbers: [],
      issueStates: {},
      issueCovers: {},
      manualCovers: {},
      pendingCovers: {},
      searchedIssues: {},
      issueTitles: {},
      position: basePos + idx,
      isCompleted: false,
      completedUntil: null,
      expandedChunks: [],
      createdAt: new Date().toISOString()
    }));
    const updated = await saveComicsBatch(currentUser?.uid || 'guest', createdBatch);
    setComics(updated);
    handleDismissOnboarding();
  };

  const handleUpdateCoverPrice = async (comicId, coverPrice) => {
    const updated = await patchComicFields(currentUser?.uid || 'guest', comicId, { coverPrice });
    setComics(updated);
  };

  const handleConfirmSafeMerge = async (finalUpsertList = []) => {
    if (!Array.isArray(finalUpsertList) || finalUpsertList.length === 0) return;
    const updated = await saveComicsBatch(currentUser?.uid || 'guest', finalUpsertList);
    setComics(updated);
    setSeriesToast({
      type: 'success',
      message: `${finalUpsertList.length} série(s) adicionada(s)/mesclada(s) com segurança!`,
      detail: 'Capas manuais, preços e edições lidas existentes foram preservados.'
    });
    setTimeout(() => setSeriesToast(prev => (prev?.type === 'success' ? null : prev)), 5000);
  };

  const handleExitPublicShare = () => {
    setPublicShareId('');
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('share');
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    } catch {}
  };

  // Vitrine pública somente leitura (?share=<codigo>) — sem exigir autenticação
  if (publicShareId) {
    return (
      <Suspense fallback={null}>
        <PublicShareView
          shareId={publicShareId}
          onExitShare={handleExitPublicShare}
        />
      </Suspense>
    );
  }

  // Se não autenticado e não estiver em modo convidado local, exibe Landing Page comercial -> AuthScreen
  if (!currentUser && !guestMode) {
    if (unauthView === 'landing') {
      return (
        <Suspense fallback={null}>
          <LandingPage
            onOpenAuth={(mode = 'login') => {
              setAuthInitialMode(mode);
              setUnauthView('auth');
            }}
            onGuestExplore={() => {
              setGuestMode(true);
              setIsCollectionLoaded(false);
            }}
            onOpenAbout={() => setShowAboutView(true)}
            onOpenLegal={(tab = 'privacy') => setLegalModal({ open: true, tab })}
          />
          {showAboutView && (
            <AboutView isOpen={showAboutView} onClose={() => setShowAboutView(false)} />
          )}
          {legalModal.open && (
            <LegalModal
              isOpen={legalModal.open}
              initialTab={legalModal.tab}
              onClose={() => setLegalModal(prev => ({ ...prev, open: false }))}
            />
          )}
        </Suspense>
      );
    }

    return (
      <AuthScreen
        initialMode={authInitialMode}
        onBackToLanding={() => setUnauthView('landing')}
        onGuestLogin={() => {
          setGuestMode(true);
          setIsCollectionLoaded(false);
        }}
      />
    );
  }

  return (
    <div
      style={{ backgroundColor: activeBgColor }}
      className="min-h-screen transition-colors duration-200 flex flex-col font-sans text-[var(--text-primary)]"
    >
      <HeaderBar
        currentUser={currentUser}
        displayMode={displayMode}
        onChangeDisplayMode={setDisplayMode}
        isEditMode={isEditMode}
        onToggleEditMode={toggleEditMode}
        coverStats={coverStats}
        isScrapingActive={isScrapingActive}
        onOpenCoverSearch={() => setShowCoverSearchModal(true)}
        onOpenDrawer={() => setShowDrawerMenu(true)}
        connectionStatus={connectionStatus}
        totalComics={totalComics}
        totalIssuesOwned={totalIssuesOwned}
      />

      {/* CONTEÚDO PRINCIPAL - RESPONSIVO MOBILE-FIRST + DESKTOP (max-w-6xl) */}
      <main className="flex-1 max-w-6xl w-full mx-auto p-3.5 sm:p-5 space-y-4">

        {/* BANNER/TOAST DE NOTIFICAÇÃO DISCRETA DE ALINHAMENTO DE SÉRIE */}
        {seriesToast && (
          <aside
            role="status"
            aria-live="polite"
            className="relative overflow-hidden p-3 rounded-2xl bg-gradient-to-r from-indigo-950/90 via-slate-900/95 to-purple-950/90 border border-indigo-500/40 shadow-xl backdrop-blur-md animate-fadeIn"
          >
            <div className="flex items-start gap-2.5">
              <div className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-400 shrink-0 mt-0.5">
                {seriesToast.type === 'loading' ? (
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                ) : (
                  <Sparkles className="w-4 h-4 text-amber-400" />
                )}
              </div>
              <div className="flex-1 min-w-0 pr-6">
                <h3 className="text-xs font-bold text-white tracking-wide flex items-center gap-1.5">
                  {seriesToast.message}
                </h3>
                {seriesToast.detail && (
                  <p className="text-[11px] text-indigo-200/90 mt-0.5 leading-snug break-words">
                    {seriesToast.detail}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSeriesToast(null)}
                className="absolute top-2.5 right-2.5 p-1 rounded-lg text-indigo-300/60 hover:text-white hover:bg-white/10 transition"
                title="Fechar notificação"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </aside>
        )}
        
        {/* BOTÕES DE CONTROLE PRINCIPAL: ADICIONAR HQ + e FILTRAR HQ (50% de largura cada) */}
        <div className="grid grid-cols-2 gap-2 w-full">
          {/* Botão 1: Adicionar HQ + */}
          <button
            type="button"
            onClick={() => setIsAddFormExpanded(prev => !prev)}
            className={`w-full py-2.5 px-3 rounded-xl border font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all shadow-md active:scale-[0.98] cursor-pointer ${
              isAddFormExpanded
                ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-amber-500/25 ring-1 ring-amber-400'
                : 'bg-[#12192B] hover:bg-slate-800 text-amber-400 border-slate-700/80 hover:border-amber-500/50'
            }`}
            title={isAddFormExpanded ? 'Ocultar formulário de inclusão' : 'Expandir formulário para adicionar nova HQ'}
          >
            <Plus className={`w-4 h-4 stroke-[3] transition-transform duration-200 ${isAddFormExpanded ? 'rotate-45' : ''}`} />
            <span>Adicionar HQ</span>
          </button>

          {/* Botão 2: Filtrar HQ (com ícone de funil) */}
          <button
            type="button"
            onClick={() => setIsFilterExpanded(prev => !prev)}
            className={`w-full py-2.5 px-3 rounded-xl border font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all shadow-md active:scale-[0.98] cursor-pointer relative ${
              isFilterExpanded
                ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-amber-500/25 ring-1 ring-amber-400'
                : hasActiveFilters
                ? 'bg-[#12192B] text-amber-400 border-amber-500/60 shadow-amber-500/10'
                : 'bg-[#12192B] hover:bg-slate-800 text-slate-300 border-slate-700/80 hover:border-slate-600'
            }`}
            title={isFilterExpanded ? 'Ocultar painel de filtros e busca' : 'Expandir painel de filtros, busca e ordenação'}
          >
            <Filter className="w-4 h-4 stroke-[2.5]" />
            <span>Filtrar HQ</span>
            {hasActiveFilters && (
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ml-1 ${
                isFilterExpanded ? 'bg-slate-950 text-amber-400' : 'bg-amber-500 text-slate-950'
              }`}>
                Ativo
              </span>
            )}
          </button>
        </div>

        {/* BARRA RESUMO DE FILTRO ATIVO QUANDO A ÁREA DE FILTRO ESTÁ RECOLHIDA */}
        {!isFilterExpanded && hasActiveFilters && (
          <div className="flex items-center justify-between bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 rounded-xl text-xs text-amber-300 animate-fadeIn">
            <div className="flex items-center gap-1.5 truncate">
              <Filter className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">
                Filtro ativo: {searchQuery.trim() ? `"${searchQuery}" • ` : ''}
                {filterType !== 'Todos' ? `${filterType} • ` : ''}
                {filterPublisher !== 'Todas' ? `${filterPublisher} • ` : ''}
                {filterStatus !== 'Todos' ? `${filterStatus} • ` : ''}
                {viewMode !== 'all' ? `Exibição (${viewMode})` : ''}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setFilterType('Todos');
                setFilterPublisher('Todas');
                setFilterStatus('Todos');
                setViewMode('all');
              }}
              className="text-[11px] font-bold text-amber-400 hover:text-white bg-amber-500/20 hover:bg-amber-500/30 px-2 py-0.5 rounded-lg shrink-0 transition cursor-pointer"
              title="Limpar todos os filtros"
            >
              Limpar
            </button>
          </div>
        )}
        
        {/* BARRA DE ADICIONAR NOVO TÍTULO COM TIPO, EDITORA, INÍCIO E BOTÃO DETALHADO (EXPANSÍVEL) */}
        {isAddFormExpanded && (
          <section className={`p-3.5 rounded-2xl border shadow-sm space-y-2.5 transition ${
            isEditMode
              ? 'surface-card border-[var(--accent)]/50'
              : 'surface-card border-[var(--border-subtle)]'
          }`}>
          <form onSubmit={handleAddComic} className="space-y-2">
            <div className="flex gap-1.5">
              <input
                ref={inputRef}
                type="text"
                value={newComicName}
                onChange={(e) => setNewComicName(e.target.value)}
                placeholder="Nome da HQ (ex: Batman, Sandman)..."
                className="flex-1 bg-slate-900/90 text-white placeholder-slate-500 px-3.5 py-2.5 rounded-xl border border-slate-700/80 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 text-sm transition"
              />
              <button
                type="submit"
                disabled={!newComicName.trim()}
                className="bg-amber-500 hover:bg-amber-400 disabled:opacity-40 disabled:hover:bg-amber-500 text-slate-950 font-bold px-4 py-2.5 rounded-xl text-sm flex items-center gap-1 transition shadow-md shadow-amber-500/20 active:scale-95 shrink-0"
                title="Adicionar HQ"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span className="hidden sm:inline">Adicionar</span>
              </button>
            </div>

            {/* BOTÕES DE ALTERNÂNCIA: TIPO, EDITORA, INÍCIO E BOTÃO DE INCLUSÃO DETALHADA */}
            <div className="flex items-center justify-between text-xs pt-0.5 flex-wrap gap-1.5">
              <div className="flex items-center gap-1.5 flex-wrap">
                {/* Botão Tipo */}
                <button
                  type="button"
                  onClick={handleCycleNewType}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 ${getTypeBadgeStyle(newComicType)}`}
                  title="Clique para alternar o Tipo (Mensal / Especial / Minissérie / Coleção)"
                >
                  <Layers className="w-3 h-3 opacity-70" />
                  <span>Tipo: <strong>{newComicType}</strong></span>
                </button>

                {/* Botão Editora */}
                <button
                  type="button"
                  onClick={handleCycleNewPublisher}
                  className={`px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition active:scale-95 shadow-sm ${getPublisherBadgeStyle(newComicPublisher)}`}
                  title="Clique para alternar a Editora (Marvel / DC / Vertigo / Crossover / Outras)"
                >
                  <Building2 className="w-3 h-3 opacity-80" />
                  <span>{newComicPublisher}</span>
                </button>

                {/* Campo de Início da Coleção */}
                <div className="flex items-center gap-1 bg-slate-900/90 border border-slate-700/80 rounded-lg px-2 py-1 text-xs">
                  <span className="text-slate-400 text-[11px]">Início nº:</span>
                  <input
                    type="number"
                    min="1"
                    placeholder="1"
                    value={newComicStartFrom}
                    onChange={(e) => setNewComicStartFrom(e.target.value)}
                    className="w-10 bg-transparent text-amber-300 font-bold text-center focus:outline-none text-xs"
                    title="Defina o número inicial se começou adiante (ex: 32)"
                  />
                </div>

                {/* Botão de Inclusão Detalhada - Somente Ícone */}
                <button
                  type="button"
                  onClick={() => {
                    setDetailedName(newComicName);
                    setDetailedType(newComicType);
                    setDetailedPublisher(newComicPublisher);
                    setDetailedStartFrom(newComicStartFrom || '1');
                    setShowDetailedAddModal(true);
                  }}
                  className="p-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/20 text-indigo-300 hover:bg-indigo-500/30 transition flex items-center justify-center active:scale-95 shadow-sm"
                  title="Abrir Formulário de Inclusão Detalhada (com Ano, Editora BR e Herói)"
                >
                  <Sparkles className="w-4 h-4 text-indigo-300" />
                </button>
              </div>

              <span className="text-[10px] text-slate-500 hidden sm:inline">
                Toque nos botões para alternar
              </span>
            </div>
          </form>
        </section>
        )}

        {/* CONTROLES: ORDENAÇÃO + BUSCA + FILTROS (EXPANSÍVEL) */}
        {isFilterExpanded && (
        <section className="space-y-2 animate-fadeIn">
          {/* BARRA DE ORDENAÇÃO (A-Z / Z-A / HERÓI / USUÁRIO) */}
          <div className="flex items-center justify-between bg-[#0F1626] p-1.5 rounded-xl border border-slate-800 text-xs gap-1.5">
            <span className="text-[11px] font-semibold text-slate-400 pl-1 shrink-0">Ordenar por:</span>
            <div className="flex gap-1 shrink-0">
              <button
                onClick={() => setSortOrder('A-Z')}
                className={`p-1.5 sm:px-2 rounded-lg text-xs font-semibold transition flex items-center justify-center ${
                  sortOrder === 'A-Z'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
                title="Ordem Alfabética Crescente (A-Z)"
              >
                <ArrowDownAZ className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => setSortOrder('Z-A')}
                className={`p-1.5 sm:px-2 rounded-lg text-xs font-semibold transition flex items-center justify-center ${
                  sortOrder === 'Z-A'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
                title="Ordem Alfabética Decrescente (Z-A)"
              >
                <ArrowDownZA className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => setSortOrder('hero')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                  sortOrder === 'hero'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
                title="Ordenar por Herói Principal e Título"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Herói</span>
              </button>

              <button
                onClick={() => setSortOrder('personal')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                  sortOrder === 'personal'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
                title="Ordem do Usuário (Arrastar e Soltar)"
              >
                <User className="w-3.5 h-3.5" />
                <span>Usuário</span>
              </button>
            </div>
          </div>

          {/* BUSCA RÁPIDA E BOTÃO FILTROS */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por título na coleção..."
                className="w-full bg-[#0F1626] text-white placeholder-slate-500 pl-10 pr-8 py-2.5 rounded-xl border border-slate-800 text-xs focus:outline-none focus:border-slate-600 transition"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`p-2.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition shrink-0 ${
                showFilters || hasActiveFilters
                  ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20'
                  : 'bg-[#0F1626] text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
              title="Filtros e Modo de Visualização"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span className="hidden sm:inline">Filtros</span>
              {hasActiveFilters && (
                <span className="w-2 h-2 rounded-full bg-slate-950 sm:hidden"></span>
              )}
            </button>
          </div>

          {/* PAINEL DE FILTROS AVANÇADOS */}
          {showFilters && (
            <div className="bg-[#12192B] border border-slate-800 rounded-2xl p-3.5 space-y-3 animate-fadeIn shadow-lg">
              {/* Filtro por Tipo */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                  <Layers className="w-3 h-3 text-amber-400" /> Tipo de Publicação
                </label>
                <div className="flex flex-wrap gap-1">
                  {['Todos', ...COMIC_TYPES].map((t) => (
                    <button
                      key={t}
                      onClick={() => setFilterType(t)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                        filterType === t
                          ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                          : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Filtro por Editora */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                  <Building2 className="w-3 h-3 text-amber-400" /> Editora
                </label>
                <div className="flex flex-wrap gap-1">
                  {['Todas', ...PUBLISHERS].map((p) => (
                    <button
                      key={p}
                      onClick={() => setFilterPublisher(p)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                        filterPublisher === p
                          ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                          : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              {/* Filtro por Status */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                  <ListFilter className="w-3 h-3 text-amber-400" /> Status da Coleção
                </label>
                <div className="flex flex-wrap gap-1">
                  {['Todos', 'Em Andamento', 'Encerrados'].map((s) => (
                    <button
                      key={s}
                      onClick={() => setFilterStatus(s)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                        filterStatus === s
                          ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                          : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Modo de Visualização dos 4 Estágios */}
              <div className="space-y-1 pt-1 border-t border-slate-800">
                <label className="text-[11px] font-semibold text-slate-400 flex items-center gap-1">
                  <Eye className="w-3 h-3 text-amber-400" /> Visualização por Estágio de Edição
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                  <button
                    onClick={() => setViewMode('all')}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-medium transition text-center ${
                      viewMode === 'all'
                        ? 'bg-slate-200 text-slate-950 font-bold shadow-sm'
                        : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    Todas as Edições
                  </button>
                  <button
                    onClick={() => setViewMode('owned')}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-medium transition text-center ${
                      viewMode === 'owned'
                        ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                        : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    Compradas (Tenho)
                  </button>
                  <button
                    onClick={() => setViewMode('read')}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-medium transition text-center ${
                      viewMode === 'read'
                        ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm'
                        : 'bg-slate-800/80 text-cyan-300 hover:bg-slate-700'
                    }`}
                  >
                    Lidas (Azul Neon)
                  </button>
                  <button
                    onClick={() => setViewMode('wishlist')}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-medium transition text-center ${
                      viewMode === 'wishlist'
                        ? 'bg-pink-500 text-slate-950 font-bold shadow-sm'
                        : 'bg-slate-800/80 text-pink-300 hover:bg-slate-700'
                    }`}
                  >
                    Quero Comprar (Pink)
                  </button>
                  <button
                    onClick={() => setViewMode('none')}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-medium transition text-center ${
                      viewMode === 'none'
                        ? 'bg-slate-500 text-white font-bold shadow-sm'
                        : 'bg-slate-800/80 text-slate-400 hover:bg-slate-700'
                    }`}
                  >
                    Não Pretendo
                  </button>
                </div>
              </div>

              {/* Limpar Filtros */}
              {hasActiveFilters && (
                <div className="pt-1 flex justify-end">
                  <button
                    onClick={() => {
                      setFilterType('Todos');
                      setFilterPublisher('Todas');
                      setFilterStatus('Todos');
                      setViewMode('all');
                      setSearchQuery('');
                    }}
                    className="text-[11px] text-amber-400 hover:underline font-semibold"
                  >
                    Limpar todos os filtros
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
        )}

        {/* LISTAGEM DE QUADRINHOS */}
        <section className="space-y-3 pb-8">
          {comics.length === 0 && !onboardingDismissed ? (
            <OnboardingWizard
              onAddSelectedSeries={handleOnboardingAddSeries}
              onOpenScanner={() => {
                setShowDetailedAddModal(true);
                setShowBarcodeScanner(true);
              }}
              onSkip={handleDismissOnboarding}
            />
          ) : sortedAndFilteredComics.length === 0 ? (
            <div className="bg-[#101726]/80 rounded-2xl border border-dashed border-slate-800 p-8 text-center space-y-2">
              <BookOpen className="w-10 h-10 text-slate-600 mx-auto" />
              <p className="text-sm font-semibold text-slate-300">
                {comics.length === 0 ? 'Nenhuma coleção cadastrada ainda' : 'Nenhuma HQ encontrada com os filtros selecionados'}
              </p>
              <p className="text-xs text-slate-500">
                {comics.length === 0 
                  ? 'Digite o nome do quadrinho acima e escolha o tipo/editora para começar!' 
                  : 'Tente alterar os filtros ou o termo de busca.'}
              </p>
            </div>
          ) : displayMode === 'capas' ? (
            /* MODO CONSULTA CAPA: GRID RESPONSIVO DE CARDS COM A CAPA DA ÚLTIMA EDIÇÃO QUE TENHO */
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3.5">
              {sortedAndFilteredComics.map((comic, index) => {
                const lastIssueNum = getHighestOwnedIssue(comic);
                const coverUrl = lastIssueNum
                  ? (comic.issueCovers?.[lastIssueNum] || comic.pendingCovers?.[lastIssueNum]?.coverUrl || null)
                  : null;

                return (
                  <div
                    key={comic.id}
                    id={`comic-card-${comic.id}`}
                    draggable={isEditMode}
                    onDragStart={(e) => isEditMode && handleDragStart(e, index)}
                    onDragOver={(e) => isEditMode && handleDragOver(e, index)}
                    onDrop={(e) => isEditMode && handleDrop(e, index)}
                    onDragEnd={handleDragEnd}
                    onClick={() => {
                      const targetIssue = lastIssueNum || (comic.startFrom || 1);
                      setViewingIssueDetail({ comic, issueNum: targetIssue });
                    }}
                    className={`surface-card border border-[var(--border-subtle)] hover:border-[var(--accent)] rounded-2xl p-2 sm:p-2.5 flex flex-col justify-between shadow-sm transition-all duration-200 cursor-pointer group active:scale-[0.98] relative ${
                      dragOverIndex === index ? 'ring-2 ring-[var(--accent)]' : ''
                    } ${draggedIndex === index ? 'opacity-40 scale-[0.98]' : 'opacity-100'}`}
                  >
                    {isEditMode && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStartEdit(comic);
                        }}
                        aria-label={`Editar ${comic.name}`}
                        title="Editar detalhes da HQ"
                        className="absolute top-3 left-3 z-20 w-7 h-7 rounded-lg bg-black/80 text-white hover:bg-[var(--accent)] flex items-center justify-center border border-white/20 transition"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {/* CAPA DA ÚLTIMA EDIÇÃO (Proporção 2:3) */}
                    <div className="w-full aspect-[2/3] rounded-xl overflow-hidden bg-[var(--bg-elevated)] border border-[var(--border-subtle)] relative mb-2 flex items-center justify-center">
                      {coverUrl ? (
                        <>
                          <img
                            src={coverUrl}
                            alt={`Capa ${comic.name} #${lastIssueNum}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            loading="lazy"
                          />
                          <div className="absolute top-1.5 right-1.5 bg-black/85 backdrop-blur-sm text-white font-mono font-black text-[11px] px-2 py-0.5 rounded-md border border-white/20 shadow-md">
                            #{format2(lastIssueNum)}
                          </div>
                          {comic.issueCovers?.[lastIssueNum] && (
                            <div className="absolute bottom-1.5 left-1.5 bg-emerald-600/90 backdrop-blur-sm text-white text-[9px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1 shadow">
                              <Check className="w-2.5 h-2.5 stroke-[3]" /> Fixada
                            </div>
                          )}
                        </>
                      ) : lastIssueNum ? (
                        <div className="flex flex-col items-center justify-center p-3 text-center text-slate-500">
                          <ImageIcon className="w-8 h-8 text-slate-600 mb-1" />
                          <span className="font-mono font-bold text-xs text-amber-400">#{format2(lastIssueNum)}</span>
                          <span className="text-[9px] text-slate-500 mt-0.5">Sem Capa</span>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center p-3 text-center text-slate-600">
                          <BookOpen className="w-8 h-8 text-slate-700 mb-1" />
                          <span className="text-[10px] text-slate-500 font-semibold">Sem edições</span>
                        </div>
                      )}
                    </div>

                    {/* TEXTOS EM 2 LINHAS */}
                    <div className="space-y-1 text-left w-full overflow-hidden">
                      {/* LINHA 1: NOME DA HQ E NÚMERO DA ÚLTIMA EDIÇÃO QUE TENHO */}
                      <div className="flex items-center justify-between gap-1 w-full">
                        <h4 
                          className="font-bold text-xs text-white group-hover:text-amber-300 transition truncate leading-tight flex-1" 
                          title={comic.name}
                        >
                          {comic.name}
                        </h4>
                        {lastIssueNum ? (
                          <span className="font-mono font-bold text-xs text-amber-400 shrink-0">
                            #{format2(lastIssueNum)}
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-500 shrink-0 font-medium">
                            (Sem ed.)
                          </span>
                        )}
                      </div>

                      {/* LINHA 2: EDITORA E TIPO */}
                      <div className="flex items-center gap-1 flex-wrap">
                        <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold truncate ${getPublisherBadgeStyle(comic.publisher || 'Marvel')}`}>
                          {comic.publisher || 'Marvel'}
                        </span>
                        <span className={`text-[9px] px-1.5 py-0.5 rounded border font-semibold truncate ${getTypeBadgeStyle(comic.type || 'Mensal')}`}>
                          {comic.type || 'Mensal'}
                        </span>
                        {comic.preferredSeries && (
                          <span 
                            className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-950/80 border border-indigo-500/50 text-indigo-300 font-bold truncate flex items-center gap-0.5 shadow-sm"
                            title={`Série: ${comic.preferredSeries.year || comic.preferredSeries.sourceLabel}`}
                          >
                            <Zap className="w-2 h-2 text-amber-400 fill-amber-400" />
                            {comic.preferredSeries.year || comic.preferredSeries.sourceLabel}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className={displayMode === 'consulta' ? 'grid grid-cols-1 lg:grid-cols-2 gap-3' : 'space-y-3'}>
            {sortedAndFilteredComics.map((comic, index) => (
              <div
                key={comic.id}
                id={`comic-card-${comic.id}`}
                draggable={isEditMode}
                onDragStart={(e) => isEditMode && handleDragStart(e, index)}
                onDragOver={(e) => isEditMode && handleDragOver(e, index)}
                onDrop={(e) => isEditMode && handleDrop(e, index)}
                onDragEnd={handleDragEnd}
                className={`transition-all duration-150 ${
                  dragOverIndex === index ? 'border-t-4 border-[var(--accent)] pt-1' : ''
                } ${draggedIndex === index ? 'opacity-40 scale-[0.98]' : 'opacity-100'}`}
              >
                <ComicRow
                  comic={comic}
                  index={index}
                  totalItems={sortedAndFilteredComics.length}
                  displayMode={displayMode}
                  isEditMode={isEditMode}
                  densityClass={densityClass}
                  viewMode={viewMode}
                  onCycleIssueState={(num) => handleCycleIssueState(comic, num)}
                  onViewIssueDetail={(num) => setViewingIssueDetail({ comic, issueNum: num })}
                  onToggleChunkExpand={(chunkStart) => handleToggleChunkExpand(comic, chunkStart)}
                  onToggleHiddenChunks={() => handleToggleHiddenChunks(comic)}
                  onToggleComplete={() => handleToggleCompleteSeries(comic)}
                  onCycleType={() => handleCycleComicType(comic)}
                  onCyclePublisher={() => handleCycleComicPublisher(comic)}
                  onStartEdit={() => handleStartEdit(comic)}
                  onOpenMissingData={() => {
                    setMissingDataTargetComicId(comic.id);
                    setShowMissingDataModal(true);
                  }}
                  onOpenIssueTitleModal={(num) => handleOpenIssueTitleModal(comic, num)}
                  onMoveCard={(dir) => handleMoveCard(index, dir)}
                  getTypeBadgeStyle={getTypeBadgeStyle}
                  getPublisherBadgeStyle={getPublisherBadgeStyle}
                  format2={format2}
                />
              </div>
            ))}
            </div>
          )}
        </section>
      </main>

      {/* MODAL DE INCLUSÃO DETALHADA DE HQ */}
      {showDetailedAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#12192B] border border-indigo-500/50 w-full max-w-sm rounded-2xl p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-700/80 pb-3">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-400" /> Cadastro Detalhado de HQ
              </h3>
              <button 
                onClick={() => { setShowDetailedAddModal(false); resetDetailedForm(); }}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* BUSCA RÁPIDA POR ISBN / CÓDIGO DE BARRAS COM CÂMERA */}
            <div className="bg-slate-900/90 border border-amber-500/40 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                  <ScanBarcode className="w-3.5 h-3.5" /> Busca por ISBN
                </label>
                <span className="text-[10px] text-slate-400">BrasilAPI • Google Books</span>
              </div>

              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={isbnInput}
                  onChange={(e) => setIsbnInput(e.target.value)}
                  placeholder="ISBN (10 ou 13 dígitos)"
                  className="flex-1 bg-slate-950 text-white px-3 py-1.5 rounded-lg border border-slate-700 text-xs focus:outline-none focus:border-amber-400 font-mono"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSearchISBN();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => handleSearchISBN()}
                  disabled={isSearchingIsbn || !isbnInput.trim()}
                  className="w-8 h-8 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold text-xs flex items-center justify-center transition shrink-0 shadow-sm"
                  title="Consultar dados da HQ via ISBN"
                >
                  {isSearchingIsbn ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4 stroke-[2.5]" />}
                </button>
                <button
                  type="button"
                  onClick={() => setShowBarcodeScanner(true)}
                  className="w-8 h-8 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center justify-center transition shrink-0 shadow-sm"
                  title="Escanear código de barras com a câmera do celular"
                >
                  <Camera className="w-4 h-4 stroke-[2.2]" />
                </button>
              </div>

              {isbnFeedback && (
                <div className={`text-[11px] p-2 rounded-lg flex items-center gap-1.5 ${
                  isbnFeedback.type === 'success' 
                    ? 'bg-emerald-950/70 border border-emerald-500/40 text-emerald-300' 
                    : 'bg-red-950/70 border border-red-500/40 text-red-300'
                }`}>
                  {isbnFeedback.type === 'success' ? <CheckCircle className="w-3.5 h-3.5 shrink-0" /> : <AlertTriangle className="w-3.5 h-3.5 shrink-0" />}
                  <span>{isbnFeedback.message}</span>
                </div>
              )}
            </div>

            <form onSubmit={handleDetailedAddSubmit} className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-300">Nome da HQ *</label>
                  <button
                    type="button"
                    onClick={handleEnrichDetailedForm}
                    disabled={isEnrichingDetailed || !detailedName.trim()}
                    className="text-[11px] text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1 transition disabled:opacity-40"
                    title="Buscar ano, editora, herói e sinopse na internet"
                  >
                    <Sparkles className={`w-3 h-3 ${isEnrichingDetailed ? 'animate-spin' : ''}`} />
                    <span>{isEnrichingDetailed ? 'Buscando...' : 'Buscar Dados'}</span>
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={detailedName}
                  onChange={(e) => setDetailedName(e.target.value)}
                  placeholder="Ex: Demolidor: O Homem Sem Medo"
                  className="w-full bg-slate-900 text-white px-3.5 py-2 rounded-xl border border-slate-700 text-sm focus:outline-none focus:border-indigo-500"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Tipo</label>
                  <select
                    value={detailedType}
                    onChange={(e) => {
                      const nextType = e.target.value;
                      setDetailedType(nextType);
                      if (nextType === 'One-Shot') setDetailedIsCompleted(true);
                    }}
                    className="w-full bg-slate-900 text-white px-3 py-2 rounded-xl border border-slate-700 text-xs focus:outline-none focus:border-indigo-500"
                  >
                    {COMIC_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Editora Original</label>
                  <select
                    value={detailedPublisher}
                    onChange={(e) => setDetailedPublisher(e.target.value)}
                    className="w-full bg-slate-900 text-white px-3 py-2 rounded-xl border border-slate-700 text-xs focus:outline-none focus:border-indigo-500"
                  >
                    {PUBLISHERS.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>

              <label className="flex items-start gap-2.5 p-2.5 min-h-[42px] rounded-xl bg-slate-900/70 border border-slate-700/80 hover:border-indigo-500/50 cursor-pointer transition select-none">
                <input
                  type="checkbox"
                  checked={detailedIsCompleted}
                  onChange={(e) => setDetailedIsCompleted(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-600 bg-slate-800 text-indigo-500 focus:ring-indigo-500 focus:ring-offset-slate-900 shrink-0"
                />
                <span className="flex flex-col min-w-0">
                  <span className="text-xs font-semibold text-slate-200 leading-tight">
                    Volume Único / Coleção Encerrada
                  </span>
                  {detailedIsCompleted && detailedType === 'One-Shot' && (
                    <span className="text-[10px] text-emerald-400 mt-0.5">
                      Marca a edição #01 como completa
                    </span>
                  )}
                </span>
              </label>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                  <span>Começar no nº</span>
                  <span className="text-[10px] text-slate-500">Dezenas anteriores ocultas</span>
                </label>
                <input
                  type="number"
                  min="1"
                  value={detailedStartFrom}
                  onChange={(e) => setDetailedStartFrom(e.target.value)}
                  placeholder="1"
                  className="w-full bg-slate-900 text-white px-3.5 py-2 rounded-xl border border-slate-700 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-indigo-400" /> Ano de Início
                </label>
                <input
                  type="text"
                  value={detailedStartYear}
                  onChange={(e) => setDetailedStartYear(e.target.value)}
                  placeholder="Ex: 1986, 2002, 2024"
                  className="w-full bg-slate-900 text-white px-3.5 py-2 rounded-xl border border-slate-700 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-indigo-400" /> Editora de Venda no Brasil
                </label>
                <input
                  type="text"
                  value={detailedBrazilPublisher}
                  onChange={(e) => setDetailedBrazilPublisher(e.target.value)}
                  placeholder="Ex: Panini Comics, Editora Abril, Mythos..."
                  className="w-full bg-slate-900 text-white px-3.5 py-2 rounded-xl border border-slate-700 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-indigo-400" /> Herói / Grupo Principal
                </label>
                <input
                  type="text"
                  value={detailedMainHero}
                  onChange={(e) => setDetailedMainHero(e.target.value)}
                  placeholder="Ex: Demolidor, Batman, X-Men..."
                  className="w-full bg-slate-900 text-white px-3.5 py-2 rounded-xl border border-slate-700 text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-indigo-400" /> Descrição / Sinopse
                </label>
                <textarea
                  rows={3}
                  value={detailedSynopsis}
                  onChange={(e) => setDetailedSynopsis(e.target.value)}
                  placeholder="Resumo ou sinopse da história da HQ (preenchido automaticamente na busca)..."
                  className="w-full bg-slate-900 text-white px-3.5 py-2 rounded-xl border border-slate-700 text-xs focus:outline-none focus:border-indigo-500 custom-scrollbar resize-none"
                />
              </div>

              {detailedCoverUrl && (
                <div className="flex items-center gap-2.5 p-2.5 bg-slate-900/90 border border-slate-700/80 rounded-xl animate-fadeIn">
                  <img referrerPolicy="no-referrer" src={detailedCoverUrl} alt="Capa da HQ" className="w-10 h-14 object-cover rounded-lg border border-slate-700 shrink-0 shadow" />
                  <div className="text-[11px] min-w-0">
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <Check className="w-3 h-3 stroke-[3]" /> Capa Localizada via ISBN
                    </span>
                    <p className="text-slate-400 text-[10px] truncate">Será salva na edição #{detailedAutoOwnedIssue || detailedStartFrom || '1'}</p>
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => { setShowDetailedAddModal(false); resetDetailedForm(); }}
                  className="flex-1 px-3 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={!detailedName.trim()}
                  className="flex-1 px-3 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-bold transition shadow-md shadow-indigo-600/30"
                >
                  Cadastrar HQ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE LEITURA DE CÓDIGO DE BARRAS / ISBN POR CÂMERA (lazy para não carregar html5-qrcode no boot) */}
      {showBarcodeScanner && (
        <Suspense fallback={null}>
          <BarcodeScannerModal
            isOpen={showBarcodeScanner}
            onClose={() => setShowBarcodeScanner(false)}
            onScanSuccess={handleBarcodeScanned}
          />
        </Suspense>
      )}

      {/* MODAL DE CONSULTA DE DETALHES DA EDIÇÃO COM CAPA AMPLIADA E APROVAÇÃO (V VERDE) */}
      {viewingIssueDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fadeIn overflow-y-auto">
          <div className="bg-[#101726] border border-cyan-500/40 w-full max-w-md rounded-2xl p-5 shadow-2xl space-y-4 my-auto">
            {/* Header do Modal */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={handlePrevIssueDetail}
                  disabled={!issueNavigationInfo.hasPrev}
                  className="p-1.5 rounded-xl bg-slate-800/90 hover:bg-cyan-500 hover:text-slate-950 text-slate-300 border border-slate-700 hover:border-cyan-400 disabled:opacity-20 disabled:pointer-events-none transition active:scale-90"
                  title={issueNavigationInfo.prevTitle}
                  aria-label="Edição ou HQ anterior"
                >
                  <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
                </button>
                <h3 className="font-bold text-base text-white flex items-center gap-1.5 sm:gap-2">
                  <BookOpen className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>Edição #{format2(viewingIssueDetail.issueNum)}</span>
                </h3>
                <button
                  type="button"
                  onClick={handleNextIssueDetail}
                  disabled={!issueNavigationInfo.hasNext}
                  className="p-1.5 rounded-xl bg-slate-800/90 hover:bg-cyan-500 hover:text-slate-950 text-slate-300 border border-slate-700 hover:border-cyan-400 disabled:opacity-20 disabled:pointer-events-none transition active:scale-90"
                  title={issueNavigationInfo.nextTitle}
                  aria-label="Próxima edição ou HQ"
                >
                  <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>
              <button 
                onClick={() => setViewingIssueDetail(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
                title="Fechar detalhes"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Nome da HQ e Badges */}
            <div className="space-y-1">
              <h4 className="text-lg font-black text-white leading-tight">
                {viewingIssueDetail.comic.name}
              </h4>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${getTypeBadgeStyle(viewingIssueDetail.comic.type || 'Mensal')}`}>
                  {viewingIssueDetail.comic.type || 'Mensal'}
                </span>
                <span className={`text-[10px] px-2 py-0.5 rounded ${getPublisherBadgeStyle(viewingIssueDetail.comic.publisher || 'Marvel')}`}>
                  {viewingIssueDetail.comic.publisher || 'Marvel'}
                </span>
                {/* Estágio Atual da Edição */}
                {(() => {
                  const stage = viewingIssueDetail.comic.issueStates?.[viewingIssueDetail.issueNum] || 
                    (viewingIssueDetail.comic.ownedNumbers?.includes(viewingIssueDetail.issueNum) ? 'owned' : 'none');
                  
                  if (stage === 'read') {
                    return (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded border-2 border-cyan-400 bg-amber-500 text-slate-950 shadow-[0_0_8px_rgba(34,211,238,0.8)]">
                        ✓ Tenho e Já Li
                      </span>
                    );
                  }
                  if (stage === 'owned') {
                    return (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500 text-slate-950">
                        ✓ Comprada (Tenho)
                      </span>
                    );
                  }
                  if (stage === 'wishlist') {
                    return (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded border-2 border-pink-500 text-pink-300 bg-slate-900 shadow-[0_0_8px_rgba(236,72,153,0.8)]">
                        ★ Quero Comprar
                      </span>
                    );
                  }
                  return (
                    <span className="text-[10px] text-slate-400 px-2 py-0.5 rounded bg-slate-800 border border-slate-700">
                      Não Pretendo Comprar
                    </span>
                  );
                })()}

                {/* Alinhamento de Série Reconhecida */}
                {viewingIssueDetail.comic.preferredSeries && (
                  <span 
                    className="text-[10px] font-semibold px-2 py-0.5 rounded border border-indigo-500/40 bg-indigo-950/70 text-indigo-300 flex items-center gap-1 shadow-sm"
                    title={`Série Confirmada: ${viewingIssueDetail.comic.preferredSeries.sourceLabel || ''}${viewingIssueDetail.comic.preferredSeries.year ? ' (' + viewingIssueDetail.comic.preferredSeries.year + ')' : ''}`}
                  >
                    <Sparkles className="w-3 h-3 text-amber-400" />
                    Série: {viewingIssueDetail.comic.preferredSeries.year || viewingIssueDetail.comic.preferredSeries.sourceLabel}
                  </span>
                )}
              </div>

              {viewingIssueDetail.comic.issueTitles?.[viewingIssueDetail.issueNum] && (
                <div className="mt-1 p-2 rounded-lg bg-purple-950/40 border border-purple-800/60 text-xs text-purple-200 flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  <span>Título: <strong>"{viewingIssueDetail.comic.issueTitles[viewingIssueDetail.issueNum]}"</strong></span>
                </div>
              )}
            </div>

            {/* ÁREA DE CAPA AMPLIADA COM VISUAL ESTÉTICO DE GIBI */}
            <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-4 flex flex-col items-center justify-center text-center relative overflow-hidden shadow-inner min-h-[220px]">
              {/* Botões Laterais Flutuantes de Navegação Rápida (Anterior / Próximo) */}
              {issueNavigationInfo.hasPrev && (
                <button
                  type="button"
                  onClick={handlePrevIssueDetail}
                  className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-900/80 hover:bg-cyan-500 hover:text-slate-950 text-slate-300 border border-slate-700/80 hover:border-cyan-400 shadow-xl backdrop-blur-md flex items-center justify-center transition active:scale-90 z-20"
                  title={issueNavigationInfo.prevTitle}
                  aria-label="Edição ou HQ anterior"
                >
                  <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
                </button>
              )}

              {issueNavigationInfo.hasNext && (
                <button
                  type="button"
                  onClick={handleNextIssueDetail}
                  className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-900/80 hover:bg-cyan-500 hover:text-slate-950 text-slate-300 border border-slate-700/80 hover:border-cyan-400 shadow-xl backdrop-blur-md flex items-center justify-center transition active:scale-90 z-20"
                  title={issueNavigationInfo.nextTitle}
                  aria-label="Próxima edição ou HQ"
                >
                  <ChevronRight className="w-5 h-5 stroke-[2.5]" />
                </button>
              )}
              {/* CENÁRIO 1: Capa Fixada Oficialmente */}
              {viewingIssueDetail.comic.issueCovers?.[viewingIssueDetail.issueNum] ? (
                <div className="space-y-3 w-full flex flex-col items-center">
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() =>
                      setFullscreenCover({
                        url: viewingIssueDetail.comic.issueCovers[viewingIssueDetail.issueNum],
                        title: viewingIssueDetail.comic.name,
                        issueNum: viewingIssueDetail.issueNum
                      })
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setFullscreenCover({
                          url: viewingIssueDetail.comic.issueCovers[viewingIssueDetail.issueNum],
                          title: viewingIssueDetail.comic.name,
                          issueNum: viewingIssueDetail.issueNum
                        });
                      }
                    }}
                    className="relative group max-w-[220px] rounded-xl overflow-hidden shadow-2xl border border-slate-700 bg-slate-900 cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-cyan-400"
                    title="Clique para ampliar a capa em tela cheia"
                    aria-label="Ampliar capa em tela cheia"
                  >
                    <img referrerPolicy="no-referrer" 
                      src={viewingIssueDetail.comic.issueCovers[viewingIssueDetail.issueNum]} 
                      alt={`Capa da edição #${viewingIssueDetail.issueNum}`}
                      className="w-full h-auto max-h-[300px] object-cover transition duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute top-2 right-2 bg-emerald-600 text-white text-[10px] font-black px-2 py-0.5 rounded-md shadow-md flex items-center gap-1">
                      <Check className="w-3 h-3 stroke-[3]" /> Fixada
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => requestUnlinkCover(
                      viewingIssueDetail.comic.id, 
                      viewingIssueDetail.comic.name, 
                      viewingIssueDetail.issueNum, 
                      viewingIssueDetail.comic.issueCovers[viewingIssueDetail.issueNum]
                    )}
                    className="text-xs text-slate-400 hover:text-rose-400 transition underline pt-1 cursor-pointer"
                  >
                    Desvincular capa desta edição
                  </button>
                </div>
              ) : viewingIssueDetail.comic.pendingCovers?.[viewingIssueDetail.issueNum] ? (
                /* CENÁRIO 2: Capa Encontrada Pendente de Aprovação (Com Botão Verde V) */
                <div className="space-y-3 w-full flex flex-col items-center">
                  {viewingIssueDetail.comic.preferredSeries ? (
                    <div className="w-full bg-indigo-950/80 border border-indigo-500/60 rounded-xl p-2.5 text-xs text-indigo-200 flex items-center gap-2.5 shadow-md">
                      <div className="w-7 h-7 rounded-lg bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-amber-400 shrink-0">
                        <Zap className="w-4 h-4 fill-amber-400" />
                      </div>
                      <div className="min-w-0 flex-1 text-left">
                        <p className="font-bold text-white text-xs leading-tight flex items-center gap-1.5">
                          <span>Sugestão da Mesma Série</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/30 text-indigo-300 font-mono font-bold">
                            {viewingIssueDetail.comic.preferredSeries.year || viewingIssueDetail.comic.preferredSeries.sourceLabel}
                          </span>
                        </p>
                        <p className="text-[10px] text-indigo-300/80 leading-tight mt-0.5">
                          Alinhada com a série confirmada desta HQ. Toque no botão verde (✓) para fixar.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full bg-amber-500/15 border border-amber-500/40 rounded-xl px-3 py-1.5 text-xs text-amber-300 font-semibold flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        Capa Encontrada (Aguardando Aprovação)
                      </span>
                      <span className="text-[10px] text-amber-400/80">
                        {viewingIssueDetail.comic.pendingCovers[viewingIssueDetail.issueNum].source || 'Panini / Web'}
                      </span>
                    </div>
                  )}

                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() =>
                      setFullscreenCover({
                        url: viewingIssueDetail.comic.pendingCovers[viewingIssueDetail.issueNum].coverUrl,
                        title: viewingIssueDetail.comic.name,
                        issueNum: viewingIssueDetail.issueNum
                      })
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setFullscreenCover({
                          url: viewingIssueDetail.comic.pendingCovers[viewingIssueDetail.issueNum].coverUrl,
                          title: viewingIssueDetail.comic.name,
                          issueNum: viewingIssueDetail.issueNum
                        });
                      }
                    }}
                    className="relative group max-w-[220px] rounded-xl overflow-hidden shadow-2xl border-2 border-emerald-500/50 bg-slate-900 cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-cyan-400"
                    title="Clique para ampliar a capa em tela cheia"
                    aria-label="Ampliar capa em tela cheia"
                  >
                    <img referrerPolicy="no-referrer" 
                      src={viewingIssueDetail.comic.pendingCovers[viewingIssueDetail.issueNum].coverUrl} 
                      alt="Capa pendente de aprovação"
                      className="w-full h-auto max-h-[300px] object-cover transition duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                  </div>

                  {/* Botões de Ação: Aprovar (Verde ✓) e Rejeitar (Vermelho ✗) - Ambos SEM TEXTO */}
                  <div className="flex items-center justify-center gap-3 w-full max-w-[220px]">
                    <button
                      type="button"
                      onClick={() => handleApproveCover(viewingIssueDetail.comic.id, viewingIssueDetail.issueNum)}
                      className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-sm flex items-center justify-center shadow-lg shadow-emerald-600/30 active:scale-95 transition border border-emerald-400/40"
                      title="Aprovar e fixar capa oficial"
                      aria-label="Aprovar capa"
                    >
                      <Check className="w-5 h-5 stroke-[3]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRejectCover(viewingIssueDetail.comic.id, viewingIssueDetail.issueNum)}
                      className="flex-1 py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-sm flex items-center justify-center shadow-lg shadow-rose-600/30 active:scale-95 transition border border-rose-400/40"
                      title="Rejeitar esta capa"
                      aria-label="Rejeitar capa"
                    >
                      <X className="w-5 h-5 stroke-[3]" />
                    </button>
                  </div>
                </div>
              ) : (
                /* CENÁRIO 3: Sem Capa / Em Busca */
                <div className="space-y-3 py-6 px-4">
                  <div 
                    onClick={() => {
                      setPastedCoverUrl('');
                      setPasteUrlInput('');
                      setShowPasteCoverModal(true);
                    }}
                    role="button"
                    tabIndex={0}
                    className="w-20 h-28 mx-auto rounded-xl bg-slate-900 border-2 border-dashed border-slate-700 hover:border-cyan-400 hover:bg-slate-800/80 cursor-pointer flex flex-col items-center justify-center text-slate-500 hover:text-cyan-300 transition group active:scale-95 shadow-inner"
                    title="Clique para abrir o modal e colar capa da área de transferência"
                  >
                    <ClipboardPaste className="w-7 h-7 text-slate-500 group-hover:text-cyan-400 transition mb-1" />
                    <span className="text-[9px] uppercase tracking-wider font-bold text-slate-400 group-hover:text-cyan-300">Sem Capa</span>
                    <span className="text-[8px] text-cyan-400/90 font-medium mt-0.5">Toque p/ colar</span>
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-slate-300">
                      {isSearchingSingleCover ? 'Buscando capa nos servidores Panini/Web...' : 'Nenhuma capa aprovada para esta edição'}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      Toque na área da capa para colar da área de transferência ou anexe um arquivo salvo.
                    </p>
                  </div>
                  <div className="flex items-center justify-center gap-2 flex-wrap pt-1">
                    <button
                      type="button"
                      onClick={() => handleManualSearchCover(viewingIssueDetail.comic, viewingIssueDetail.issueNum)}
                      disabled={isSearchingSingleCover}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 text-xs font-bold transition flex items-center gap-1.5 active:scale-95"
                      title="Buscar capa automaticamente na internet"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isSearchingSingleCover ? 'animate-spin' : ''}`} />
                      <span>Buscar Capa Agora</span>
                    </button>

                    <label 
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 text-cyan-400 hover:border-cyan-400 border border-slate-700 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer active:scale-95 shadow-sm"
                      title="Anexar imagem a partir de um arquivo salvo no seu dispositivo"
                    >
                      <Paperclip className="w-3.5 h-3.5" />
                      <span>Anexar Imagem</span>
                      <input 
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={handleAttachCoverFromFile}
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* CARROSSEL INTEGRADO DE SUGESTÕES DE CAPA DISPONÍVEIS */}
            {(() => {
              const hasFixedCover = Boolean(viewingIssueDetail.comic.issueCovers?.[viewingIssueDetail.issueNum]);
              // Se a capa já foi fixada na edição, fecha o carrossel e só reexibe ao clicar em desvincular
              if (hasFixedCover) return null;

              const detailKey = `${viewingIssueDetail.comic.id}_${viewingIssueDetail.issueNum}`;
              const altState = alternativesMap[detailKey];
              const candidates = altState?.candidates || [];
              const isLoadingAlts = altState?.loading;
              const currentPendingUrl = viewingIssueDetail.comic.pendingCovers?.[viewingIssueDetail.issueNum]?.coverUrl;
              const currentFixedUrl = viewingIssueDetail.comic.issueCovers?.[viewingIssueDetail.issueNum];

              return (
                <div className="w-full bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 space-y-2.5 text-left shadow-lg">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" /> 
                      Sugestões de Capas
                      {candidates.length > 0 && (
                        <span className="text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 px-1.5 py-0.5 rounded-full">
                          {candidates.length}
                        </span>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => loadAlternatives(viewingIssueDetail.comic, viewingIssueDetail.issueNum, [], true)}
                      disabled={isLoadingAlts}
                      className="text-[10px] text-amber-400 hover:text-amber-300 font-semibold flex items-center gap-1 transition px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700"
                      title="Recarregar todas as capas encontradas"
                    >
                      <RefreshCw className={`w-3 h-3 ${isLoadingAlts ? 'animate-spin' : ''}`} />
                      <span>{isLoadingAlts ? 'Buscando...' : 'Atualizar'}</span>
                    </button>
                  </div>

                  {isLoadingAlts ? (
                    <div className="py-6 flex flex-col items-center justify-center gap-2 text-slate-400">
                      <RefreshCw className="w-5 h-5 animate-spin text-amber-400" />
                      <span className="text-xs">Buscando edições na Panini e acervos web...</span>
                    </div>
                  ) : candidates.length > 0 ? (
                    <div className="relative group/carousel">
                      {/* Seta para Rolar para Esquerda */}
                      <button
                        type="button"
                        onClick={() => {
                          const el = document.getElementById(`alts-carousel-${viewingIssueDetail.comic.id}-${viewingIssueDetail.issueNum}`);
                          if (el) el.scrollBy({ left: -240, behavior: 'smooth' });
                        }}
                        className="flex absolute left-0 top-1/2 -translate-y-1/2 -translate-x-2 z-20 w-8 h-8 rounded-full bg-slate-900/95 border border-slate-700 text-amber-400 hover:text-white hover:bg-slate-800 shadow-xl items-center justify-center transition-all opacity-85 hover:opacity-100 hover:scale-110 cursor-pointer"
                        title="Rolar sugestões para a esquerda"
                        aria-label="Rolar para esquerda"
                      >
                        <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
                      </button>

                      <div 
                        id={`alts-carousel-${viewingIssueDetail.comic.id}-${viewingIssueDetail.issueNum}`}
                        className="flex items-stretch gap-2.5 overflow-x-auto pb-2 pt-1 custom-scrollbar snap-x scroll-smooth px-1"
                      >
                        {candidates.map((cand, cIdx) => {
                          const isCurrentActive = currentPendingUrl === cand.coverUrl || currentFixedUrl === cand.coverUrl;

                          return (
                            <button
                              key={`${cand.coverUrl}_${cIdx}`}
                              type="button"
                              onClick={() => handleSelectAlternative(viewingIssueDetail.comic.id, viewingIssueDetail.issueNum, cand)}
                              className={`flex-shrink-0 w-24 sm:w-28 text-left rounded-xl p-1.5 transition border flex flex-col gap-1.5 relative group snap-start cursor-pointer active:scale-95 ${
                                isCurrentActive
                                  ? 'bg-amber-950/40 border-amber-400 ring-2 ring-amber-400/50 shadow-lg'
                                  : 'bg-slate-950/90 border-slate-800 hover:border-amber-400/60 hover:bg-slate-900'
                              }`}
                              title={`Selecionar: ${cand.title || 'Capa'} (${cand.year || ''})`}
                            >
                              <div className="w-full aspect-[2/3] rounded-lg overflow-hidden bg-slate-900 border border-slate-800 relative">
                                <img referrerPolicy="no-referrer"
                                  src={cand.coverUrl}
                                  alt={cand.title || 'Capa'}
                                  className="w-full h-full object-cover transition group-hover:scale-105"
                                  loading="lazy"
                                />
                                {isCurrentActive && (
                                  <div className="absolute top-1 right-1 bg-amber-500 text-slate-950 p-1 rounded-full shadow-md font-bold">
                                    <Check className="w-3 h-3 stroke-[3]" />
                                  </div>
                                )}
                                {cand.year && (
                                  <div className="absolute bottom-1 left-1 bg-black/80 backdrop-blur-sm text-[9px] font-bold text-white px-1.5 py-0.5 rounded border border-white/20">
                                    {cand.year}
                                  </div>
                                )}
                              </div>

                              <div className="space-y-0.5 w-full overflow-hidden">
                                <p className="text-[10px] font-bold text-slate-200 truncate" title={cand.title}>
                                  {cand.title || `Edição #${viewingIssueDetail.issueNum}`}
                                </p>
                                <p className="text-[9px] text-slate-400 truncate" title={cand.source}>
                                  {cand.source || 'Panini / Web'}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Seta para Rolar para Direita */}
                      <button
                        type="button"
                        onClick={() => {
                          const el = document.getElementById(`alts-carousel-${viewingIssueDetail.comic.id}-${viewingIssueDetail.issueNum}`);
                          if (el) el.scrollBy({ left: 240, behavior: 'smooth' });
                        }}
                        className="flex absolute right-0 top-1/2 -translate-y-1/2 translate-x-2 z-20 w-8 h-8 rounded-full bg-slate-900/95 border border-slate-700 text-amber-400 hover:text-white hover:bg-slate-800 shadow-xl items-center justify-center transition-all opacity-85 hover:opacity-100 hover:scale-110 cursor-pointer"
                        title="Rolar sugestões para a direita"
                        aria-label="Rolar para direita"
                      >
                        <ChevronRight className="w-5 h-5 stroke-[2.5]" />
                      </button>
                    </div>
                  ) : (
                    <div className="py-3.5 px-3 bg-slate-950/50 rounded-xl border border-dashed border-slate-800 text-center space-y-2">
                      <p className="text-xs text-slate-400">Nenhuma outra ocorrência de capa encontrada automaticamente.</p>
                      <div className="flex items-center justify-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => loadAlternatives(viewingIssueDetail.comic, viewingIssueDetail.issueNum, [], true)}
                          className="text-xs text-amber-400 hover:underline font-semibold"
                        >
                          Tentar novamente
                        </button>
                        <span className="text-slate-600">•</span>
                        <a
                          href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(`capa hq ${viewingIssueDetail.comic.name} ${format2(viewingIssueDetail.issueNum)} ${viewingIssueDetail.comic.brazilPublisher || ''}`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-cyan-400 hover:underline font-semibold inline-flex items-center gap-1"
                        >
                          <span>Buscar no Google</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <span className="text-slate-600">•</span>
                        <a
                          href={`https://panini.com.br/catalogsearch/result/?q=${encodeURIComponent(`${viewingIssueDetail.comic.name} ${format2(viewingIssueDetail.issueNum)}`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-rose-400 hover:underline font-semibold inline-flex items-center gap-1"
                        >
                          <span>Ver na Panini</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Metadados Complementares da HQ */}
            <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800 space-y-1.5 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-500 block text-[10px]">Editora no Brasil:</span>
                  <span className="font-semibold text-slate-200">
                    {viewingIssueDetail.comic.brazilPublisher || 'Não informada'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Ano de Início:</span>
                  <span className="font-semibold text-slate-200">
                    {viewingIssueDetail.comic.startYear || 'Não informado'}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-500 block text-[10px]">Herói / Grupo Principal:</span>
                  <span className="font-semibold text-slate-200">
                    {viewingIssueDetail.comic.mainHero || 'Não informado'}
                  </span>
                </div>
              </div>
            </div>

            {/* Sinopse / Descrição da HQ */}
            <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-800 space-y-1.5 text-xs text-left">
              <span className="text-slate-400 block text-[10px] font-semibold uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-cyan-400" />
                Descrição / Sinopse:
              </span>
              <p className="text-slate-300 text-[11px] leading-relaxed max-h-32 overflow-y-auto custom-scrollbar italic bg-slate-950/40 p-2.5 rounded-lg border border-slate-800/60">
                {viewingIssueDetail.comic.synopsis || viewingIssueDetail.comic.description || 'Nenhuma sinopse cadastrada para esta obra.'}
              </p>
            </div>

            {/* Links de Compra Contextuais (Afiliados Amazon BR / Panini BR / Shopee) para edições faltantes ou Wishlist */}
            {(() => {
              const c = viewingIssueDetail.comic;
              const n = viewingIssueDetail.issueNum;
              const st = c.issueStates?.[n] || c.issueStates?.[String(n)] || (c.ownedNumbers?.includes(n) ? 'owned' : 'none');
              if (st === 'owned' || st === 'read') return null;
              return (
                <BuyMissingCard
                  title={c.name}
                  issueNum={n}
                  brazilPublisher={c.brazilPublisher || ''}
                  isbn={n === 1 ? (c.isbn || '') : ''}
                />
              );
            })()}

            <div className="pt-1">
              <button
                onClick={() => setViewingIssueDetail(null)}
                className="w-full py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 transition"
              >
                Fechar Detalhes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL LIGHTBOX DE CAPA EM TELA CHEIA */}
      {fullscreenCover && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Capa em tela cheia: ${fullscreenCover.title} #${format2(fullscreenCover.issueNum)}`}
          onClick={() => setFullscreenCover(null)}
          className="fixed inset-0 z-[80] bg-black/95 backdrop-blur-md flex flex-col items-center justify-center p-3 sm:p-6 cursor-zoom-out animate-fadeIn select-none"
        >
          <img referrerPolicy="no-referrer"
            src={fullscreenCover.url}
            alt={`Capa ampliada ${fullscreenCover.title} #${format2(fullscreenCover.issueNum)}`}
            className="max-w-[96vw] max-h-[88vh] w-auto h-auto object-contain rounded-xl shadow-2xl border border-slate-700/70"
          />
          <p className="mt-3 text-xs sm:text-sm text-slate-300 font-semibold text-center px-3">
            {fullscreenCover.title} • #{format2(fullscreenCover.issueNum)} • <span className="text-amber-400">Clique para voltar</span>
          </p>
        </div>
      )}

      {/* MODAL GRANDE PARA COLAR CAPA A PARTIR DA ÁREA DE TRANSFERÊNCIA */}
      {showPasteCoverModal && viewingIssueDetail && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fadeIn overflow-y-auto">
          <div className="bg-[#101726] border border-cyan-500/50 w-full max-w-xl rounded-2xl p-5 sm:p-6 shadow-2xl space-y-4 my-auto">
            {/* Header do Modal de Colar */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-base text-white flex items-center gap-2">
                  <ClipboardPaste className="w-5 h-5 text-cyan-400" />
                  <span>Colar Capa da Área de Transferência</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {viewingIssueDetail.comic.name} • Edição #{format2(viewingIssueDetail.issueNum)}
                </p>
              </div>
              <button 
                onClick={() => {
                  setShowPasteCoverModal(false);
                  setPastedCoverUrl('');
                  setPasteUrlInput('');
                }}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
                title="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Conteúdo: Área de Prévia ou Área de Colar */}
            {pastedCoverUrl ? (
              <div className="space-y-4 text-center">
                <div className="p-3 bg-slate-950/80 rounded-2xl border border-slate-800 flex flex-col items-center">
                  <div className="relative group max-w-[220px] rounded-xl overflow-hidden shadow-2xl border-2 border-cyan-400 bg-slate-900">
                    <img referrerPolicy="no-referrer" 
                      src={pastedCoverUrl} 
                      alt="Capa colada da área de transferência"
                      className="w-full h-auto max-h-[320px] object-cover"
                    />
                    <div className="absolute top-2 right-2 bg-cyan-500 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-md shadow-md flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> Pré-visualização
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setPastedCoverUrl('');
                      setPasteUrlInput('');
                    }}
                    className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition border border-slate-700 active:scale-95"
                  >
                    Trocar Imagem
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmPastedCover}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs transition shadow-lg shadow-emerald-600/30 flex items-center gap-2 active:scale-95 border border-emerald-400/40"
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                    <span>Salvar como Capa Oficial</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Zona de Drop / Paste */}
                <div 
                  onClick={handleReadFromClipboard}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={async (e) => {
                    e.preventDefault();
                    const file = e.dataTransfer?.files?.[0];
                    if (file && file.type.startsWith('image/')) {
                      try {
                        const dataUrl = await compressImageFile(file);
                        setPastedCoverUrl(dataUrl);
                      } catch (err) {
                        console.error('Erro ao processar imagem arrastada:', err);
                      }
                    }
                  }}
                  className="border-2 border-dashed border-cyan-500/40 hover:border-cyan-400 rounded-2xl p-6 sm:p-10 text-center bg-slate-900/60 hover:bg-slate-900/90 transition cursor-pointer space-y-3 group"
                  title="Clique para colar ou arraste uma imagem para cá"
                >
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 group-hover:scale-110 transition shadow-inner">
                    <ClipboardPaste className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-base font-bold text-white group-hover:text-cyan-300 transition">
                      Pressione <kbd className="px-2 py-0.5 bg-slate-800 border border-slate-700 rounded text-cyan-400 font-mono text-xs">Ctrl + V</kbd> ou Toque Aqui
                    </h4>
                    <p className="text-xs text-slate-400 max-w-sm mx-auto">
                      Cole uma imagem da internet, captura de tela ou arraste um arquivo para cá.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isReadingClipboard}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleReadFromClipboard();
                    }}
                    className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs transition shadow-md shadow-cyan-500/20 flex items-center gap-2 mx-auto active:scale-95 disabled:opacity-50"
                  >
                    {isReadingClipboard ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        <span>Acessando...</span>
                      </>
                    ) : (
                      <>
                        <ClipboardPaste className="w-3.5 h-3.5" />
                        <span>Colar da Área de Transferência</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Entrada alternativa via URL direta */}
                <div className="p-3 bg-slate-900/50 rounded-xl border border-slate-800 space-y-2">
                  <label className="text-[11px] font-bold text-slate-300 block">
                    Ou cole o link direto da imagem (URL):
                  </label>
                  <div className="flex items-center gap-2">
                    <input 
                      type="url"
                      value={pasteUrlInput}
                      onChange={(e) => setPasteUrlInput(e.target.value)}
                      onKeyDown={(e) => {
                        const raw = pasteUrlInput.trim();
                        if (e.key === 'Enter' && raw) {
                          if (!raw.startsWith('https://')) {
                            alert('Informe uma URL segura iniciando com https://');
                            return;
                          }
                          setPastedCoverUrl(raw);
                          setPasteUrlInput('');
                        }
                      }}
                      placeholder="https://exemplo.com/capa.jpg"
                      className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const raw = pasteUrlInput.trim();
                        if (raw) {
                          if (!raw.startsWith('https://')) {
                            alert('Informe uma URL segura iniciando com https://');
                            return;
                          }
                          setPastedCoverUrl(raw);
                          setPasteUrlInput('');
                        }
                      }}
                      disabled={!pasteUrlInput.trim()}
                      className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 disabled:opacity-30 text-xs font-bold transition shrink-0 active:scale-95"
                    >
                      Carregar
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <a
                    href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(`capa hq ${viewingIssueDetail.comic.name} ${format2(viewingIssueDetail.issueNum)} ${viewingIssueDetail.comic.brazilPublisher || ''}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 text-[11px] font-bold inline-flex items-center gap-1.5 transition"
                  >
                    <Search className="w-3 h-3" />
                    <span>Google Imagens</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <a
                    href={`https://panini.com.br/catalogsearch/result/?q=${encodeURIComponent(`${viewingIssueDetail.comic.name} ${format2(viewingIssueDetail.issueNum)}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-300 text-[11px] font-bold inline-flex items-center gap-1.5 transition"
                  >
                    <span>Panini Brasil</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div className="pt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setShowPasteCoverModal(false);
                      setPastedCoverUrl('');
                      setPasteUrlInput('');
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 transition"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL DE EDIÇÃO E EXCLUSÃO DO TÍTULO */}
      {editingComic && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#12192B] border border-slate-700 w-full max-w-sm rounded-2xl p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-700/80 pb-3">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-amber-400" /> Editar Coleção
              </h3>
              <button 
                onClick={() => { setEditingComic(null); setConfirmDeleteId(null); }}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Nome da HQ</label>
                <input
                  type="text"
                  value={editNameInput}
                  onChange={(e) => setEditNameInput(e.target.value)}
                  className="w-full bg-slate-900 text-white px-3.5 py-2 rounded-xl border border-slate-700 text-sm focus:outline-none focus:border-amber-500"
                  autoFocus
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300 flex items-center justify-between">
                  <span>Começar no nº</span>
                  <span className="text-[10px] text-amber-400 font-normal">Oculta dezenas anteriores</span>
                </label>
                <input
                  type="number"
                  min="1"
                  value={editStartFromInput}
                  onChange={(e) => setEditStartFromInput(e.target.value)}
                  className="w-full bg-slate-900 text-white px-3.5 py-2 rounded-xl border border-slate-700 text-sm focus:outline-none focus:border-amber-500"
                  placeholder="1"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Tipo de Publicação</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {COMIC_TYPES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setEditTypeInput(t)}
                      className={`py-1.5 px-2 rounded-xl text-xs font-semibold transition border ${
                        editTypeInput === t
                          ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                          : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Editora Original</label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                  {PUBLISHERS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setEditPublisherInput(p)}
                      className={`py-1.5 px-1 rounded-xl text-[11px] font-semibold transition border text-center ${
                        editPublisherInput === p
                          ? 'border-amber-500 bg-amber-500/20 text-amber-300'
                          : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-amber-400" /> Ano de Início
                </label>
                <input
                  type="text"
                  value={editStartYearInput}
                  onChange={(e) => setEditStartYearInput(e.target.value)}
                  placeholder="Ex: 1986, 2024"
                  className="w-full bg-slate-900 text-white px-3.5 py-2 rounded-xl border border-slate-700 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-amber-400" /> Editora de Venda no Brasil
                </label>
                <input
                  type="text"
                  value={editBrazilPublisherInput}
                  onChange={(e) => setEditBrazilPublisherInput(e.target.value)}
                  placeholder="Ex: Panini Comics, Abril..."
                  className="w-full bg-slate-900 text-white px-3.5 py-2 rounded-xl border border-slate-700 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-amber-400" /> Herói / Grupo Principal
                </label>
                <input
                  type="text"
                  value={editMainHeroInput}
                  onChange={(e) => setEditMainHeroInput(e.target.value)}
                  placeholder="Ex: Demolidor, Batman, X-Men..."
                  className="w-full bg-slate-900 text-white px-3.5 py-2 rounded-xl border border-slate-700 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-amber-400" /> Descrição / Sinopse
                  </label>
                  <button
                    type="button"
                    onClick={handleEnrichEditForm}
                    disabled={isEnrichingEdit || !editNameInput.trim()}
                    className="text-[11px] text-amber-400 hover:text-amber-300 font-medium flex items-center gap-1 transition disabled:opacity-40"
                    title="Buscar sinopse e dados na internet"
                  >
                    <Sparkles className={`w-3 h-3 ${isEnrichingEdit ? 'animate-spin' : ''}`} />
                    <span>{isEnrichingEdit ? 'Buscando...' : 'Buscar na Web'}</span>
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={editSynopsisInput}
                  onChange={(e) => setEditSynopsisInput(e.target.value)}
                  placeholder="Resumo da história ou sinopse da obra..."
                  className="w-full bg-slate-900 text-white px-3.5 py-2 rounded-xl border border-slate-700 text-xs focus:outline-none focus:border-amber-500 custom-scrollbar resize-none"
                />
              </div>
            </div>

            {/* BOTÕES DE AÇÃO */}
            <div className="space-y-3 pt-2">
              <div className="flex gap-2">
                <button
                  onClick={() => { setEditingComic(null); setConfirmDeleteId(null); }}
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 transition"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSaveEdit}
                  disabled={!editNameInput.trim()}
                  className="flex-1 px-3 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400 disabled:opacity-40 transition"
                >
                  Salvar
                </button>
              </div>

              <div className="pt-2 border-t border-slate-800">
                {confirmDeleteId === editingComic.id ? (
                  <div className="bg-red-950/40 border border-red-800/80 p-3 rounded-xl space-y-2">
                    <p className="text-[11px] text-red-200 font-medium flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                      Tem certeza que deseja excluir esta coleção inteira?
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setConfirmDeleteId(null)}
                        className="flex-1 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-[11px] font-medium"
                      >
                        Não, manter
                      </button>
                      <button
                        onClick={() => handleDeleteComic(editingComic.id)}
                        className="flex-1 py-1.5 rounded-lg bg-red-600 text-white text-[11px] font-bold hover:bg-red-500 transition"
                      >
                        Sim, Excluir
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmDeleteId(editingComic.id)}
                    className="w-full flex items-center justify-center gap-1.5 text-red-400 hover:text-red-300 text-xs font-medium py-2 rounded-xl hover:bg-red-950/30 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Excluir esta coleção
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE TÍTULO DA EDIÇÃO ESPECÍFICA */}
      {issueTitleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#12192B] border border-purple-800/80 w-full max-w-sm rounded-2xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-700/80 pb-3">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <Tag className="w-4 h-4 text-purple-400" /> Título da Edição #{format2(issueTitleModal.issueNum)}
              </h3>
              <button 
                onClick={() => setIssueTitleModal(null)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-400">
              Defina um nome específico para o fascículo #{format2(issueTitleModal.issueNum)} de <strong>"{issueTitleModal.comic.name}"</strong>:
            </p>

            <div className="space-y-2">
              <input
                type="text"
                value={issueTitleInput}
                onChange={(e) => setIssueTitleInput(e.target.value)}
                placeholder="Ex: Ano Um, O Longo Dia das Bruxas..."
                className="w-full bg-slate-900 text-white px-3.5 py-2.5 rounded-xl border border-slate-700 text-sm focus:outline-none focus:border-purple-500"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveIssueTitle();
                }}
              />
            </div>

            <div className="space-y-2 pt-2">
              <div className="flex gap-2">
                <button
                  onClick={() => setIssueTitleModal(null)}
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold hover:bg-slate-700 transition"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSaveIssueTitle}
                  className="flex-1 px-3 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-500 transition shadow-md shadow-purple-600/30"
                >
                  Salvar Título
                </button>
              </div>

              {issueTitleModal.currentTitle && (
                <button
                  onClick={handleRemoveIssueTitle}
                  className="w-full py-1.5 text-xs text-red-400 hover:text-red-300 hover:underline transition"
                >
                  Remover título personalizado
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL DETALHADO DE STATUS DA BUSCA DE CAPAS */}
      {showCoverSearchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fadeIn overflow-y-auto">
          <div className="bg-[#101726] border border-cyan-500/40 w-full max-w-lg rounded-2xl p-4 sm:p-5 shadow-2xl space-y-4 my-auto max-h-[90vh] flex flex-col">
            {/* Header do Modal */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
                  <ImageIcon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-white leading-tight">
                    Status da Busca de Capas
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Monitoramento assíncrono Panini Brasil & Web
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setShowCoverSearchModal(false)}
                className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Barra de Estatísticas em Tempo Real */}
            <div className="grid grid-cols-4 gap-2 bg-slate-950/80 p-3 rounded-xl border border-slate-800 text-center shrink-0">
              <div className="p-1">
                <div className="text-base font-black text-amber-400">{coverStats.percentage}%</div>
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Fixadas %</div>
              </div>
              <div className="p-1 border-l border-slate-800">
                <div className="text-base font-black text-white">{coverStats.searchedCount}/{coverStats.totalIssues}</div>
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Buscadas</div>
              </div>
              <div className="p-1 border-l border-slate-800">
                <div className="text-base font-black text-emerald-400">{coverStats.fixedCount}</div>
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Fixadas</div>
              </div>
              <div className="p-1 border-l border-slate-800">
                <div className="text-base font-black text-amber-300">{coverStats.pendingCount}</div>
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Pendentes</div>
              </div>
            </div>

            {/* Status da Fila em Segundo Plano + Botão Pausar/Retomar */}
            <div className={`p-2.5 rounded-xl text-xs flex items-center justify-between gap-2 border shrink-0 ${
              isAutoScraperPaused
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                : isScrapingActive 
                ? 'bg-blue-500/10 border-blue-500/30 text-blue-300' 
                : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
            }`}>
              <span className="flex items-center gap-2 min-w-0">
                {isAutoScraperPaused ? (
                  <>
                    <Pause className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="truncate">Robô automático pausado pelo usuário</span>
                  </>
                ) : isScrapingActive ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-400 shrink-0" />
                    <span className="truncate">Buscador rápido ativo (Panini + Web Retrato)...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate">Busca de capas ociosa (capas coladas estão protegidas)</span>
                  </>
                )}
              </span>

              <button
                type="button"
                onClick={() => setIsAutoScraperPaused(prev => !prev)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 transition shrink-0 cursor-pointer border ${
                  isAutoScraperPaused
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400/50'
                    : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-slate-700'
                }`}
                title={isAutoScraperPaused ? 'Retomar busca automática em segundo plano' : 'Pausar busca automática em segundo plano'}
              >
                {isAutoScraperPaused ? (
                  <>
                    <Play className="w-3 h-3 fill-white" />
                    <span>Retomar</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3 h-3" />
                    <span>Pausar</span>
                  </>
                )}
              </button>
            </div>

            {/* Abas e Filtro por Nome */}
            <div className="space-y-2 shrink-0">
              <div className="flex items-center gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setCoverModalTab('all')}
                  className={`flex-1 py-1 px-2 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                    coverModalTab === 'all'
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Todas ({allTrackedIssues.length})
                </button>
                <button
                  type="button"
                  onClick={() => setCoverModalTab('found')}
                  className={`flex-1 py-1 px-2 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                    coverModalTab === 'found'
                      ? 'bg-emerald-600 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Encontradas ({allTrackedIssues.filter(i => i.status === 'fixed' || i.status === 'pending').length})
                </button>
                <button
                  type="button"
                  onClick={() => setCoverModalTab('searching')}
                  className={`flex-1 py-1 px-2 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                    coverModalTab === 'searching'
                      ? 'bg-cyan-600 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Em Busca ({allTrackedIssues.filter(i => i.status === 'searching').length})
                </button>
                <button
                  type="button"
                  onClick={() => setCoverModalTab('missing')}
                  className={`flex-1 py-1 px-2 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                    coverModalTab === 'missing'
                      ? 'bg-rose-900/60 text-rose-200 border border-rose-700/50 shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Sem Capa ({allTrackedIssues.filter(i => i.status === 'missing' || i.status === 'rejected').length})
                </button>
              </div>

              {/* Input de filtro por nome */}
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  placeholder="Filtrar por título de HQ..."
                  value={coverModalSearchText}
                  onChange={(e) => setCoverModalSearchText(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            {/* Barra de Ações em Lote (Aceitar Todos / Rejeitar Todos - exclusivo para pendentes) */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 bg-slate-950/90 border border-slate-800 rounded-xl p-2.5 shrink-0">
              <div className="flex items-center justify-between sm:justify-start gap-2 text-xs">
                <span className="font-semibold text-slate-300">Capas pendentes:</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                  targetPendingIssues.length > 0 
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 animate-pulse' 
                    : 'bg-slate-800 text-slate-500 border border-slate-700/50'
                }`}>
                  {targetPendingIssues.length}
                </span>
                {coverModalSearchText && (
                  <span className="text-[10px] text-slate-400 italic">
                    (filtradas por &ldquo;{coverModalSearchText}&rdquo;)
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleApproveAllPending}
                  disabled={targetPendingIssues.length === 0 || isProcessingBatch}
                  className={`flex-1 sm:flex-none justify-center px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-sm ${
                    targetPendingIssues.length > 0 && !isProcessingBatch
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white active:scale-95 cursor-pointer shadow-emerald-950/40'
                      : 'bg-slate-800/80 text-slate-500 border border-slate-800 cursor-not-allowed opacity-50'
                  }`}
                  title="Aprovar todas as capas pendentes selecionadas de uma vez"
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                  <span>Aceitar Todos</span>
                  <span className="text-[11px] opacity-80">({targetPendingIssues.length})</span>
                </button>

                <button
                  type="button"
                  onClick={handleRejectAllPending}
                  disabled={targetPendingIssues.length === 0 || isProcessingBatch}
                  className={`flex-1 sm:flex-none justify-center px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-sm ${
                    targetPendingIssues.length > 0 && !isProcessingBatch
                      ? 'bg-rose-600 hover:bg-rose-500 text-white active:scale-95 cursor-pointer shadow-rose-950/40'
                      : 'bg-slate-800/80 text-slate-500 border border-slate-800 cursor-not-allowed opacity-50'
                  }`}
                  title="Rejeitar todas as capas pendentes e buscar edições alternativas"
                >
                  <X className="w-3.5 h-3.5 stroke-[3]" />
                  <span>Rejeitar Todos</span>
                  <span className="text-[11px] opacity-80">({targetPendingIssues.length})</span>
                </button>
              </div>
            </div>

            {/* Lista com Scroll das Edições */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 min-h-[220px]">
              {(() => {
                const filtered = allTrackedIssues.filter(item => {
                  const itemKey = `${item.comicId}_${item.issueNum}`;
                  // Se o carrossel de opções desta edição estiver aberto, NUNCA a remova da visão para não causar saltos
                  if (expandedAlternativesKey === itemKey) return true;

                  if (coverModalTab === 'found' && !(item.status === 'fixed' || item.status === 'pending')) return false;
                  if (coverModalTab === 'searching' && item.status !== 'searching') return false;
                  if (coverModalTab === 'missing' && !(item.status === 'missing' || item.status === 'rejected')) return false;
                  if (coverModalSearchText) {
                    return item.comicName.toLowerCase().includes(coverModalSearchText.toLowerCase());
                  }
                  return true;
                });

                if (filtered.length === 0) {
                  return (
                    <div className="py-12 text-center text-slate-500 text-xs">
                      Nenhuma edição encontrada nesta aba com os filtros atuais.
                    </div>
                  );
                }

                return filtered.map((item) => {
                  const itemKey = `${item.comicId}_${item.issueNum}`;
                  const isExpanded = expandedAlternativesKey === itemKey;
                  const altState = alternativesMap[itemKey];

                  return (
                    <div 
                      key={itemKey}
                      className={`p-2.5 rounded-xl bg-slate-950/70 border transition flex flex-col ${
                        isExpanded ? 'border-amber-500/60 ring-1 ring-amber-500/30' : 'border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      {/* Linha Principal da Edição */}
                      <div className="flex items-center justify-between gap-3 w-full">
                        {/* Miniatura ou Placeholder */}
                        <div className="w-10 h-14 rounded-lg bg-slate-900 border border-slate-800 overflow-hidden shrink-0 flex items-center justify-center relative">
                          {item.coverUrl ? (
                            <img referrerPolicy="no-referrer" 
                              src={item.coverUrl} 
                              alt={`${item.comicName} #${item.issueNum}`} 
                              className="w-full h-full object-cover"
                              loading="lazy"
                            />
                          ) : (
                            <ImageIcon className="w-4 h-4 text-slate-600" />
                          )}
                          {item.status === 'fixed' && (
                            <div className="absolute top-0.5 right-0.5 bg-emerald-600 text-white rounded p-0.5 shadow">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </div>
                          )}
                        </div>

                        {/* Informações da Edição */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h4 className="font-bold text-xs text-white truncate">
                              {item.comicName}
                            </h4>
                            <span className="font-mono text-xs font-black text-amber-400 shrink-0">
                              #{format2(item.issueNum)}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-slate-400">
                            <span className={`px-1.5 py-0.2 rounded border ${getTypeBadgeStyle(item.comicType)}`}>
                              {item.comicType}
                            </span>
                            <span>•</span>
                            <span>{item.comicPublisher}</span>
                            {item.source && (
                              <>
                                <span>•</span>
                                <span className="text-amber-400/80 truncate max-w-[120px]">{item.source}</span>
                              </>
                            )}
                            {item.comic.preferredSeries && (
                              <>
                                <span>•</span>
                                <span className="text-[10px] text-indigo-300 font-semibold truncate max-w-[140px]" title={`Série Alinhada: ${item.comic.preferredSeries.sourceLabel || ''}`}>
                                  ⚡ {item.comic.preferredSeries.year || item.comic.preferredSeries.sourceLabel}
                                </span>
                              </>
                            )}
                          </div>
                          <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                            {item.status === 'fixed' && (
                              <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-950/50 border border-emerald-800/60 px-1.5 py-0.5 rounded">
                                ✓ Capa Fixada
                              </span>
                            )}
                            {item.status === 'pending' && (
                              item.comic.preferredSeries ? (
                                <span className="text-[10px] font-bold text-indigo-200 bg-indigo-950/80 border border-indigo-500/60 px-2 py-0.5 rounded flex items-center gap-1 animate-pulse shadow-sm">
                                  <Zap className="w-2.5 h-2.5 text-amber-400 fill-amber-400" />
                                  <span>⚡ Sugestão da Série ({item.comic.preferredSeries.year || item.comic.preferredSeries.sourceLabel})</span>
                                </span>
                              ) : (
                                <span className="text-[10px] font-semibold text-amber-300 bg-amber-950/50 border border-amber-800/60 px-1.5 py-0.5 rounded animate-pulse">
                                  ⏳ Pendente de Aprovação
                                </span>
                              )
                            )}
                            {item.status === 'searching' && (
                              <span className="text-[10px] font-semibold text-blue-300 bg-blue-950/50 border border-blue-800/60 px-1.5 py-0.5 rounded flex items-center gap-1 w-max">
                                <RefreshCw className="w-2.5 h-2.5 animate-spin" /> Na Fila / Buscando
                              </span>
                            )}
                            {item.status === 'missing' && (
                              <span className="text-[10px] text-slate-400 bg-slate-900 border border-slate-800 px-1.5 py-0.5 rounded">
                                Sem Capa Localizada
                              </span>
                            )}
                            {item.status === 'rejected' && (
                              <span className="text-[10px] text-rose-300 bg-rose-950/50 border border-rose-800/60 px-1.5 py-0.5 rounded">
                                ✗ Capa Rejeitada
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Botões Rápidos de Ação (Aprovar / Rejeitar / Galeria de Opções / Re-buscar) */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          {/* Botão de Galeria de Alternativas (disponível a qualquer momento) */}
                          <button
                            type="button"
                            onClick={() => handleOpenAlternatives(item.comic, item.issueNum)}
                            className={`p-2 rounded-xl border active:scale-95 transition ${
                              isExpanded
                                ? 'bg-amber-500 text-slate-950 border-amber-400 font-bold shadow'
                                : 'bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border-slate-700/80'
                            }`}
                            title="Explorar todas as capas disponíveis desta edição"
                            aria-label="Explorar todas as capas disponíveis"
                          >
                            <Images className="w-4 h-4" />
                          </button>

                          {item.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleApproveCover(item.comicId, item.issueNum)}
                                className="p-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm active:scale-95 transition"
                                title="Aprovar capa"
                                aria-label="Aprovar capa"
                              >
                                <Check className="w-4 h-4 stroke-[3]" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRejectCover(item.comicId, item.issueNum)}
                                className="p-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white shadow-sm active:scale-95 transition"
                                title="Rejeitar capa e ver opções"
                                aria-label="Rejeitar capa e ver opções"
                              >
                                <X className="w-4 h-4 stroke-[3]" />
                              </button>
                            </>
                          )}

                          {item.status === 'fixed' && (
                            <button
                              type="button"
                              onClick={() => requestUnlinkCover(item.comicId, item.comicName, item.issueNum, item.coverUrl)}
                              className="p-2 rounded-xl bg-slate-800 hover:bg-rose-950/80 text-slate-400 hover:text-rose-300 border border-slate-700/80 active:scale-95 transition cursor-pointer"
                              title="Desvincular capa"
                              aria-label="Desvincular capa"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}

                          {(item.status === 'missing' || item.status === 'rejected' || item.status === 'searching') && (
                            <button
                              type="button"
                              onClick={() => handleManualSearchCover(item.comic, item.issueNum)}
                              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 active:scale-95 transition"
                              title="Buscar na Panini Brasil"
                              aria-label="Buscar na Panini Brasil"
                            >
                              <RefreshCw className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Expansão com Carrossel de Alternativas Encontradas */}
                      {isExpanded && (
                        <div className="mt-3 pt-3 border-t border-slate-800 w-full animate-fadeIn">
                          {/* Cabeçalho da Expansão */}
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-1.5 text-xs">
                              <Images className="w-3.5 h-3.5 text-amber-400" />
                              <span className="font-bold text-white">Todas as opções encontradas:</span>
                              {altState?.candidates && (
                                <span className="text-[10px] bg-slate-800 text-amber-300 px-1.5 py-0.5 rounded font-mono font-bold">
                                  {altState.candidates.length} {altState.candidates.length === 1 ? 'capa' : 'capas'}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => setExpandedAlternativesKey(null)}
                              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition text-[11px] flex items-center gap-1"
                              title="Fechar opções"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Conteúdo: Carregando / Carrossel Horizontal / Mensagem Vazia */}
                          {altState?.loading ? (
                            <div className="py-6 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs bg-slate-950/60 rounded-xl border border-slate-800/60">
                              <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
                              <span>Buscando todas as edições na Panini Brasil e Web...</span>
                            </div>
                          ) : (altState?.candidates || []).length > 0 ? (
                            <div className="relative group/statuscarousel">
                              <button
                                type="button"
                                onClick={() => {
                                  const el = document.getElementById(`alts-status-${itemKey}`);
                                  if (el) el.scrollBy({ left: -220, behavior: 'smooth' });
                                }}
                                className="flex absolute left-0 top-1/2 -translate-y-1/2 -translate-x-2 z-20 w-7 h-7 rounded-full bg-slate-900/95 border border-slate-700 text-amber-400 hover:text-white hover:bg-slate-800 shadow-xl items-center justify-center transition-all opacity-85 hover:opacity-100 hover:scale-110 cursor-pointer"
                                title="Rolar sugestões para a esquerda"
                                aria-label="Rolar para esquerda"
                              >
                                <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
                              </button>

                              <div 
                                id={`alts-status-${itemKey}`}
                                className="flex gap-2.5 overflow-x-auto pb-2 pt-1 px-1 scrollbar-thin scroll-smooth"
                              >
                                {altState.candidates.map((cand, cIdx) => {
                                  const isCurrentSelected = item.coverUrl === cand.coverUrl;
                                  return (
                                    <button
                                      key={`${cand.coverUrl}_${cIdx}`}
                                      type="button"
                                      onClick={() => handleSelectAlternative(item.comicId, item.issueNum, cand)}
                                      className={`flex-shrink-0 w-24 sm:w-28 text-left rounded-xl p-1.5 transition border flex flex-col gap-1.5 relative group ${
                                        isCurrentSelected
                                          ? 'bg-amber-950/40 border-amber-400 ring-2 ring-amber-400/40 shadow-lg'
                                          : 'bg-slate-900/90 border-slate-800 hover:border-amber-400/60 hover:bg-slate-850'
                                      }`}
                                      title="Clique para definir esta capa como sugestão pendente"
                                    >
                                      <div className="w-full aspect-[2/3] rounded-lg overflow-hidden bg-slate-950 relative border border-slate-800/80">
                                        <img referrerPolicy="no-referrer"
                                          src={cand.coverUrl}
                                          alt={cand.title || `Opção ${cIdx + 1}`}
                                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                          loading="lazy"
                                        />
                                        {isCurrentSelected && (
                                          <div className="absolute top-1 right-1 bg-amber-500 text-slate-950 rounded p-0.5 shadow">
                                            <Check className="w-3 h-3 stroke-[3]" />
                                          </div>
                                        )}
                                        {cand.year && (
                                          <div className="absolute bottom-1 left-1 bg-black/85 backdrop-blur-sm px-1.5 py-0.2 rounded text-[9px] font-mono font-bold text-amber-300 border border-white/10">
                                            {cand.year}
                                          </div>
                                        )}
                                      </div>
                                      <div className="w-full text-[10px] leading-tight">
                                        <div className="font-semibold text-slate-200 truncate" title={cand.title}>
                                          {cand.title || `Opção #${cIdx + 1}`}
                                        </div>
                                        <div className="text-[9px] text-slate-400 truncate mt-0.5" title={cand.source}>
                                          {cand.source || 'Web'}
                                        </div>
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  const el = document.getElementById(`alts-status-${itemKey}`);
                                  if (el) el.scrollBy({ left: 220, behavior: 'smooth' });
                                }}
                                className="flex absolute right-0 top-1/2 -translate-y-1/2 translate-x-2 z-20 w-7 h-7 rounded-full bg-slate-900/95 border border-slate-700 text-amber-400 hover:text-white hover:bg-slate-800 shadow-xl items-center justify-center transition-all opacity-85 hover:opacity-100 hover:scale-110 cursor-pointer"
                                title="Rolar sugestões para a direita"
                                aria-label="Rolar para direita"
                              >
                                <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                              </button>
                            </div>
                          ) : (
                            <div className="py-4 text-center text-slate-500 text-xs bg-slate-950/40 rounded-xl border border-slate-800/60">
                              Nenhuma outra ocorrência de capa encontrada para esta edição.
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                });
              })()}
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE ALERTA CUSTOMIZADO PARA CONFIRMAÇÃO DE DESVINCULAR CAPA */}
      {unlinkConfirmation && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fadeIn">
          <div className="bg-[#12192B] border border-rose-500/50 w-full max-w-sm rounded-2xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 border-b border-slate-800 pb-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-rose-400" />
              </div>
              <div className="overflow-hidden">
                <h4 className="font-bold text-sm text-white leading-tight">Desvincular Capa</h4>
                <p className="text-[11px] text-slate-400 truncate">
                  Edição #{format2(unlinkConfirmation.issueNum)} • {unlinkConfirmation.comicName}
                </p>
              </div>
            </div>

            {unlinkConfirmation.coverUrl ? (
              <div className="flex items-center gap-3 bg-slate-950/70 p-2.5 rounded-xl border border-slate-800">
                <img referrerPolicy="no-referrer" 
                  src={unlinkConfirmation.coverUrl} 
                  alt="Capa a desvincular" 
                  className="w-12 h-16 object-cover rounded-lg border border-slate-700 shrink-0" 
                />
                <p className="text-xs text-slate-300 leading-relaxed">
                  Deseja realmente desvincular a capa oficial desta edição? Ao desvincular, o carrossel de sugestões será reaberto para você escolher outra capa.
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-300 leading-relaxed">
                Deseja realmente desvincular a capa desta edição? Ao desvincular, o carrossel de sugestões será reaberto imediatamente.
              </p>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setUnlinkConfirmation(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmUnlinkCover}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition shadow-lg shadow-rose-600/30 flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Sim, Desvincular</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MENU LATERAL HAMBÚRGUER */}
      <DrawerMenu
        isOpen={showDrawerMenu}
        onClose={() => setShowDrawerMenu(false)}
        currentUser={currentUser}
        coverStats={coverStats}
        missingMetadataCount={missingMetadataCount}
        onOpenProfile={() => setShowProfileModal(true)}
        onOpenSettings={() => setShowSettingsModal(true)}
        onOpenVoice={() => setShowVoiceModal(true)}
        onOpenCoverSearch={() => setShowCoverSearchModal(true)}
        onOpenMissingData={() => {
          setMissingDataTargetComicId(null);
          setShowMissingDataModal(true);
        }}
        onOpenStats={() => setShowStatsModal(true)}
        onOpenPlans={() => setShowPlansModal(true)}
        onOpenImport={() => setShowImportModal(true)}
        onOpenBatchIsbn={() => setShowBatchIsbnModal(true)}
        onOpenShare={() => setShowShareModal(true)}
        onOpenAbout={() => setShowAboutView(true)}
        onOpenLegal={() => setLegalModal({ open: true, tab: 'privacy' })}
        canInstallPwa={canInstallPwa}
        onInstallPwa={handleInstallPwa}
        onLogout={handleLogout}
      />

      {/* MODAL ESTATÍSTICAS, CONTROLE FINANCEIRO (R$) E WISHLIST */}
      {showStatsModal && (
        <Suspense fallback={null}>
          <StatsFinanceModal
            isOpen={showStatsModal}
            onClose={() => setShowStatsModal(false)}
            comics={comics}
            onUpdateCoverPrice={handleUpdateCoverPrice}
          />
        </Suspense>
      )}

      {/* MODAL PLANOS FREE VS PRO (CHECKOUT ASAAS + ENTITLEMENTS REAL) */}
      {showPlansModal && (
        <Suspense fallback={null}>
          <PlansModal
            isOpen={showPlansModal}
            onClose={() => setShowPlansModal(false)}
            currentUser={currentUser}
            comics={comics}
            entitlement={entitlement}
          />
        </Suspense>
      )}

      {/* MODAL IMPORTAÇÃO SEGURA JSON/CSV (MESCLAGEM ADITIVA) */}
      {showImportModal && (
        <Suspense fallback={null}>
          <ImportCollectionModal
            isOpen={showImportModal}
            onClose={() => setShowImportModal(false)}
            comics={comics}
            onConfirmImport={handleConfirmSafeMerge}
          />
        </Suspense>
      )}

      {/* MODAL SCANNER ISBN/ISSN EM LOTE (MODO PILHA DE GIBIS) */}
      {showBatchIsbnModal && (
        <Suspense fallback={null}>
          <BatchIsbnModal
            isOpen={showBatchIsbnModal}
            onClose={() => setShowBatchIsbnModal(false)}
            comics={comics}
            onConfirmBatch={handleConfirmSafeMerge}
          />
        </Suspense>
      )}

      {/* MODAL COMPARTILHAR ESTANTE / WISHLIST (OPT-IN LGPD + CARD PNG) */}
      {showShareModal && (
        <Suspense fallback={null}>
          <ShareModal
            isOpen={showShareModal}
            onClose={() => setShowShareModal(false)}
            user={currentUser}
            defaultDisplayName={currentUser?.displayName || ''}
            comics={comics}
          />
        </Suspense>
      )}

      {/* TELA INSTITUCIONAL SOBRE (MILKFED DEVS && REQS LORDS) */}
      {showAboutView && (
        <Suspense fallback={null}>
          <AboutView
            isOpen={showAboutView}
            onClose={() => setShowAboutView(false)}
          />
        </Suspense>
      )}

      {/* MODAL LEGAL (TERMOS DE USO E PRIVACIDADE LGPD) */}
      {legalModal.open && (
        <LegalModal
          isOpen={legalModal.open}
          initialTab={legalModal.tab}
          onClose={() => setLegalModal(prev => ({ ...prev, open: false }))}
        />
      )}

      {/* CENTRAL COMPLETAR DADOS FALTANTES (BUSCA + REVISÃO E CONFIRMAÇÃO) */}
      <MissingDataModal
        isOpen={showMissingDataModal}
        onClose={() => {
          setShowMissingDataModal(false);
          setMissingDataTargetComicId(null);
        }}
        comics={comics}
        targetComicId={missingDataTargetComicId}
        onPreviewMissingData={handlePreviewMissingData}
        onApplyMissingData={handleApplyMissingData}
      />

      {/* MODAL MEU PERFIL */}
      <ProfileModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        currentUser={currentUser}
        comics={comics}
        onOpenClearConfirm={() => setShowClearConfirmModal(true)}
        onOpenLegal={() => setLegalModal({ open: true, tab: 'privacy' })}
        onProfileUpdated={() => {
          setCurrentUser(getCurrentUser());
        }}
        onAccountDeleted={() => {
          setComics([]);
          setCurrentUser(null);
          setGuestMode(false);
        }}
      />

      {/* MODAL DE CONFIRMAÇÃO DE ALERTA MÁXIMO: ZERAR COLEÇÃO */}
      <ClearCollectionModal
        isOpen={showClearConfirmModal}
        onClose={() => setShowClearConfirmModal(false)}
        onConfirmClear={handleConfirmClearCollection}
        isClearing={isClearingCollection}
      />

      {/* MODAL DE CONFIGURAÇÕES VISUAIS E CORES */}
      <SettingsModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        currentSettings={userSettings}
        onSaveSettings={handleSaveSettings}
      />

      {/* MODAL DE ENTRADA POR VOZ INTELIGENTE */}
      {showVoiceModal && (
        <Suspense fallback={null}>
          <VoiceInputModal
            isOpen={showVoiceModal}
            onClose={() => setShowVoiceModal(false)}
            existingComics={comics}
            onConfirmVoiceComic={handleConfirmVoiceComic}
          />
        </Suspense>
      )}
    </div>
  );
}

/**
 * Componente de Linha de Quadrinho com 4 Estágios, 10 Bolinhas Estritas em 1 Linha e Botões de Largura Fixa
 */
function ComicRow({
  comic,
  index,
  totalItems,
  displayMode,
  isEditMode,
  densityClass,
  viewMode,
  onCycleIssueState,
  onViewIssueDetail,
  onToggleChunkExpand,
  onToggleHiddenChunks,
  onToggleComplete,
  onCycleType,
  onCyclePublisher,
  onStartEdit,
  onOpenMissingData,
  onOpenIssueTitleModal,
  onMoveCard,
  getTypeBadgeStyle,
  getPublisherBadgeStyle,
  format2
}) {
  const missingAnalysis = useMemo(() => analyzeComicMissingData(comic), [comic]);
  const ownedSet = useMemo(() => new Set(comic.ownedNumbers || []), [comic.ownedNumbers]);
  const expandedChunksSet = useMemo(() => new Set(comic.expandedChunks || []), [comic.expandedChunks]);

  const comicType = comic.type || 'Mensal';
  const comicPublisher = comic.publisher || 'Marvel';
  const issueTitles = comic.issueTitles || {};
  const issueStates = comic.issueStates || {};

  const startFrom = typeof comic.startFrom === 'number' && comic.startFrom > 1 ? comic.startFrom : 1;
  const initialChunkStart = Math.floor((startFrom - 1) / 10) * 10 + 1;
  const hasHiddenPriorChunks = initialChunkStart > 1;

  const supportsIssueTitles = comicType === 'Minissérie' || comicType === 'Coleção';

  const getCardThemeClasses = (type) => {
    const isLightTheme = typeof document !== 'undefined' && ['light', 'sepia'].includes(document.documentElement.getAttribute('data-theme'));
    if (isLightTheme) {
      switch (type) {
        case 'Especial':
          return 'bg-[var(--bg-surface)] border-red-400/70 hover:border-red-500';
        case 'Minissérie':
          return 'bg-[var(--bg-surface)] border-emerald-500/70 hover:border-emerald-600';
        case 'Coleção':
          return 'bg-[var(--bg-surface)] border-amber-500/70 hover:border-amber-600';
        case 'Mangá':
          return 'bg-[var(--bg-surface)] border-sky-500/70 hover:border-sky-600';
        default:
          return 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--accent)]';
      }
    }
    switch (type) {
      case 'Especial':
        return 'bg-[#220B10] border-red-900/70 hover:border-red-700';
      case 'Minissérie':
        return 'bg-[#0B2117] border-emerald-900/70 hover:border-emerald-700';
      case 'Coleção':
        return 'bg-[#1B1726] border-amber-900/50 hover:border-amber-700';
      case 'Mangá':
        return 'bg-[#0F1E2E] border-sky-900/70 hover:border-sky-700';
      case 'Mensal':
      default:
        return 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--accent)]/60';
    }
  };

  // Determinar o estágio da edição: 'none' | 'owned' | 'read' | 'wishlist'
  const getStage = (num) => {
    if (issueStates[num]) return issueStates[num];
    if (ownedSet.has(num)) return 'owned';
    return 'none';
  };

  // Classes Visuais dos 4 Estágios
  const getIssueClasses = (num) => {
    const stage = getStage(num);
    switch (stage) {
      case 'owned':
        // 1. Comprei / Tenho: amarelo sólido
        return 'bg-amber-500 text-slate-950 font-black border border-amber-400 shadow-md shadow-amber-500/30';
      case 'read':
        // 2. Tenho e já li: amarelo com borda azul neon vibrante
        return 'bg-amber-500 text-slate-950 font-black border-2 border-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.95)]';
      case 'wishlist':
        // 3. Quero comprar: desmarcado com borda pink neon
        return 'bg-slate-900 text-pink-300 font-bold border-2 border-pink-500 shadow-[0_0_12px_rgba(236,72,153,0.95)]';
      case 'none':
      default:
        // 4. Não tenho e não pretendo comprar: desmarcado original
        return 'bg-slate-900/90 text-slate-300 border border-slate-700/80 hover:border-slate-500 hover:text-white';
    }
  };

  // Renderizador de Minicapa para o Modo Consulta Total com Capas
  const renderCoverIssueCard = (n) => {
    const stage = getStage(n);
    if (viewMode === 'owned' && stage !== 'owned' && stage !== 'read') return null;
    if (viewMode === 'read' && stage !== 'read') return null;
    if (viewMode === 'wishlist' && stage !== 'wishlist') return null;
    if (viewMode === 'none' && stage !== 'none') return null;

    const specificTitle = issueTitles[n];
    const fixedCoverUrl = comic.issueCovers?.[n];
    const pendingCoverUrl = comic.pendingCovers?.[n]?.coverUrl;
    const hasPendingSeries = !fixedCoverUrl && pendingCoverUrl && comic.preferredSeries;
    const coverUrl = fixedCoverUrl || pendingCoverUrl || null;

    // Bordas e sombras de acordo com o estágio da edição (como no modo consulta normal)
    let stageBorderClasses = '';
    let stageBgClasses = '';
    switch (stage) {
      case 'owned':
        // Comprei / Tenho: amarelo sólido
        stageBorderClasses = 'border-2 border-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.4)]';
        stageBgClasses = 'bg-amber-500/10';
        break;
      case 'read':
        // Tenho e já li: amarelo com borda azul neon vibrante
        stageBorderClasses = 'border-2 border-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.9)]';
        stageBgClasses = 'bg-cyan-500/15';
        break;
      case 'wishlist':
        // Quero comprar: desmarcado com borda pink neon
        stageBorderClasses = 'border-2 border-pink-500 shadow-[0_0_10px_rgba(236,72,153,0.8)]';
        stageBgClasses = 'bg-pink-500/10';
        break;
      case 'none':
      default:
        // Não tenho e não pretendo comprar: desmarcado original
        stageBorderClasses = 'border border-slate-700/80 hover:border-slate-500';
        stageBgClasses = 'bg-slate-950/70 opacity-60 hover:opacity-100';
        break;
    }

    return (
      <div
        key={n}
        role="button"
        tabIndex={0}
        onClick={() => {
          if (isEditMode) {
            onCycleIssueState(n);
          } else {
            onViewIssueDetail(n);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (isEditMode) onCycleIssueState(n);
            else onViewIssueDetail(n);
          }
        }}
        className={`group relative w-full aspect-[2/3] rounded-lg overflow-hidden transition-all duration-200 active:scale-95 cursor-pointer flex flex-col justify-between ${stageBorderClasses} ${stageBgClasses}`}
        title={
          isEditMode
            ? `Edição #${format2(n)} — Toque para alternar estágio (Tenho / Lido / Desejo / Nada)`
            : specificTitle
              ? `Edição #${format2(n)}: ${specificTitle}`
              : `Edição #${format2(n)} — Toque para detalhes`
        }
      >
        {/* Capa ou Placeholder Temático */}
        {coverUrl ? (
          <img
            src={coverUrl}
            alt={`Capa ${comic.name} #${format2(n)}`}
            referrerPolicy="no-referrer"
            onError={(e) => {
              const img = e.currentTarget;
              const currentSrc = img.getAttribute('src') || '';
              if (currentSrc.includes('static.wikia.nocookie.net') && !img.dataset.proxied) {
                img.dataset.proxied = '1';
                img.src = `/api/image-proxy?url=${encodeURIComponent(currentSrc)}`;
              } else {
                // Evita texto alt sobrepor o micro-botão de olho na minicapa
                img.style.display = 'none';
              }
            }}
            className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${!fixedCoverUrl && pendingCoverUrl ? 'opacity-70' : 'opacity-100'}`}
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-1 text-slate-400 bg-gradient-to-b from-slate-900/90 to-slate-950">
            <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-slate-500 mb-0.5" />
            <span className="text-[8px] text-slate-400 font-mono">Sem Capa</span>
          </div>
        )}

        {/* Micro-botão Olho para abrir detalhes sem sair do Modo Edição */}
        {isEditMode && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onViewIssueDetail(n);
            }}
            aria-label={`Ver detalhes da edição #${format2(n)}`}
            title="Abrir detalhes da edição"
            className="absolute top-1 left-1 z-20 w-5 h-5 rounded bg-black/80 text-white hover:bg-[var(--accent)] flex items-center justify-center border border-white/25 transition"
          >
            <Eye className="w-3 h-3" />
          </button>
        )}

        {/* Indicadores no Topo: Ponto Verde de Capa Fixada ou Raio Pulsante de Sugestão da Série */}
        <div className="absolute top-1 right-1 flex items-center gap-0.5 pointer-events-none z-10">
          {fixedCoverUrl && (
            <span className="w-2 h-2 rounded-full bg-emerald-400 border border-slate-950 shadow-sm" title="Capa oficial fixada" />
          )}
          {hasPendingSeries && (
            <span 
              className="w-3.5 h-3.5 rounded-full bg-amber-500 border border-slate-950 flex items-center justify-center animate-pulse shadow-[0_0_8px_rgba(245,158,11,0.9)]" 
              title={`⚡ Sugestão da Série (${comic.preferredSeries.year || comic.preferredSeries.sourceLabel}) aguardando aprovação`}
            >
              <Zap className="w-2 h-2 text-slate-950 fill-slate-950" />
            </span>
          )}
          {specificTitle && !hasPendingSeries && !fixedCoverUrl && (
            <span className="w-2 h-2 rounded-full bg-purple-400 border border-slate-950" title={`Título: ${specificTitle}`} />
          )}
        </div>

        {/* Número da Edição no Canto Inferior Esquerdo da Capa */}
        <div className="absolute bottom-1 left-1 pointer-events-none z-10">
          <span className="bg-slate-950/90 backdrop-blur-sm border border-slate-700/90 px-1.5 py-0.5 rounded text-[10px] sm:text-[11px] font-mono font-black text-amber-300 shadow-md leading-none flex items-center">
            #{format2(n)}
          </span>
        </div>
      </div>
    );
  };

  // Se estiver encerrada como minissérie/coleção
  if (comic.isCompleted && comic.completedUntil) {
    const endNum = comic.completedUntil;
    const isExpanded = expandedChunksSet.has('completed');
    const countIssues = Math.max(1, endNum - startFrom + 1);
    const summaryLabel = startFrom > 1 
      ? `${format2(startFrom)}..${format2(endNum)}` 
      : `01..${format2(endNum)}`;

    return (
      <div className={`border rounded-2xl shadow-md transition overflow-hidden flex flex-row ${getCardThemeClasses(comicType)}`}>
        {/* Lombada vertical do Personagem Principal (-90°) - Unificada e presente em todos os cards */}
        <div 
          className="w-8 sm:w-9 bg-slate-950/70 border-r border-slate-800/80 flex items-center justify-center shrink-0 select-none py-2 overflow-hidden relative"
          title={comic.mainHero ? `Personagem Principal: ${comic.mainHero}` : 'Sem personagem principal definido'}
        >
          {comic.mainHero ? (
            <span 
              className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-amber-400 select-none text-center whitespace-nowrap block"
              style={{
                writingMode: 'vertical-rl',
                transform: 'rotate(180deg)',
                maxHeight: '150px',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              {comic.mainHero}
            </span>
          ) : (
            <Shield className="w-3.5 h-3.5 text-slate-800/40" />
          )}
        </div>

        <div className={`flex-1 space-y-2.5 min-w-0 ${densityClass || 'p-3 sm:p-3.5'}`}>
          {/* LINHA 1: SOMENTE O TÍTULO */}
        <div className="flex items-center gap-1.5 min-w-0">
          {isEditMode && (
            <div className="flex items-center gap-0.5 text-[var(--text-muted)] shrink-0">
              <span className="cursor-grab active:cursor-grabbing p-1 hover:text-[var(--text-primary)]" title="Arraste para reordenar">
                <GripVertical className="w-4 h-4" />
              </span>
              <button onClick={() => onMoveCard('up')} disabled={index === 0} className="disabled:opacity-20 hover:text-[var(--text-primary)] p-0.5" aria-label="Mover para cima">
                <ArrowUp className="w-3 h-3" />
              </button>
              <button onClick={() => onMoveCard('down')} disabled={index === totalItems - 1} className="disabled:opacity-20 hover:text-[var(--text-primary)] p-0.5" aria-label="Mover para baixo">
                <ArrowDown className="w-3 h-3" />
              </button>
            </div>
          )}

          {isEditMode ? (
            <button
              onClick={onStartEdit}
              className="text-left font-bold text-sm text-[var(--text-primary)] hover:text-[var(--accent)] transition truncate flex items-center gap-1.5 min-w-0 flex-1"
              title="Clique para editar detalhes desta HQ"
            >
              <span className="truncate">{comic.name}</span>
              <Edit3 className="w-3 h-3 text-[var(--text-muted)] shrink-0" />
            </button>
          ) : (
            <div className="text-left font-bold text-sm text-[var(--text-primary)] truncate min-w-0 flex-1" title={comic.name}>
              {comic.name}
            </div>
          )}

          {isEditMode && missingAnalysis.hasMissingMetadata && (
            <button
              type="button"
              onClick={onOpenMissingData}
              className="px-2 py-0.5 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/30 border border-indigo-500/40 text-indigo-300 text-[10px] font-bold flex items-center gap-1 transition shrink-0 cursor-pointer"
              title="Buscar apenas informações que ainda estão faltando nesta HQ"
            >
              <Sparkles className="w-3 h-3" />
              <span className="hidden xs:inline">Faltantes</span>
            </button>
          )}
        </div>

        {/* LINHA 2: OS 3 BOTÕES COM LARGURA IGUAL E FIXA ALINHADOS À DIREITA */}
        <div className="flex items-center justify-between gap-1.5 flex-wrap">
          {comic.preferredSeries ? (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-950/80 border border-indigo-500/50 text-[10px] font-bold text-indigo-300 shadow-sm"
              title={`Série Vinculada: ${comic.preferredSeries.sourceLabel || ''}${comic.preferredSeries.year ? ' (' + comic.preferredSeries.year + ')' : ''}`}
            >
              <Zap className="w-2.5 h-2.5 text-amber-400 fill-amber-400 animate-pulse shrink-0" />
              <span className="truncate max-w-[130px] sm:max-w-[180px]">
                ⚡ Série: {comic.preferredSeries.year || comic.preferredSeries.sourceLabel}
              </span>
            </span>
          ) : <div />}
          <div className="flex items-center justify-end gap-1.5 ml-auto">
            {isEditMode ? (
              <>
                <button
                  onClick={onCyclePublisher}
                  className={`w-24 text-[11px] py-1 rounded-lg transition active:scale-95 text-center font-bold truncate ${getPublisherBadgeStyle(comicPublisher)}`}
                  title="Editora Original (Toque para alternar)"
                >
                  {comicPublisher}
                </button>
                <button
                  onClick={onCycleType}
                  className={`w-24 text-[11px] py-1 rounded-lg border transition active:scale-95 text-center font-bold truncate ${getTypeBadgeStyle(comicType)}`}
                  title="Tipo de Publicação (Toque para alternar)"
                >
                  {comicType}
                </button>
                <button
                  onClick={onToggleComplete}
                  className="w-24 text-[11px] py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30 transition font-bold flex items-center justify-center gap-1 shrink-0"
                  title="Coleção Encerrada. Toque para reabrir."
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Concluída</span>
                </button>
              </>
            ) : (
              <>
                <span className={`px-2 text-[10px] py-0.5 rounded-md font-bold truncate ${getPublisherBadgeStyle(comicPublisher)}`}>
                  {comicPublisher}
                </span>
                <span className={`px-2 text-[10px] py-0.5 rounded-md border font-semibold truncate ${getTypeBadgeStyle(comicType)}`}>
                  {comicType}
                </span>
                <span className="px-2 text-[10px] py-0.5 rounded-md bg-emerald-500/15 text-[var(--status-success)] border border-emerald-500/30 font-semibold flex items-center gap-1 shrink-0">
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                  <span>Concluída</span>
                </span>
              </>
            )}
          </div>
        </div>

        {/* Resumo da Coleção ou Grade Direta de Capas */}
        {displayMode === 'capas_total' ? (
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-[11px] text-[var(--status-success)] px-1 font-medium">
              <span>{summaryLabel} • Todas as Capas ({countIssues} edições)</span>
              <span className="text-[10px] text-[var(--text-secondary)]">
                {isEditMode ? 'Toque para alternar estágio • Olho para detalhes' : 'Toque na capa para ver detalhes'}
              </span>
            </div>
            <div className="grid grid-cols-5 sm:grid-cols-8 lg:grid-cols-10 gap-1.5 sm:gap-2">
              {Array.from({ length: countIssues }, (_, i) => startFrom + i).map((n) => renderCoverIssueCard(n))}
            </div>
          </div>
        ) : (
          <>
            {(() => {
              const completedNumbers = Array.from({ length: countIssues }, (_, i) => startFrom + i);
              const readCompletedCount = completedNumbers.filter(n => getStage(n) === 'read').length;
              const wishlistCompletedCount = completedNumbers.filter(n => getStage(n) === 'wishlist').length;
              const isAllCompletedRead = readCompletedCount === countIssues;
              const isAllCompletedWishlist = wishlistCompletedCount === countIssues;

              let completedBadgeStyle = 'bg-amber-500 text-slate-950 font-black border border-amber-400 shadow-md shadow-amber-500/30';
              let completedIcon = <Check className="w-3.5 h-3.5 stroke-[3] text-slate-950" />;
              let completedTitle = "Minissérie/Coleção Completa (Igual à Bolinha de Tenho)";

              if (isAllCompletedRead) {
                completedBadgeStyle = 'bg-amber-500 text-slate-950 font-black border-2 border-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.95)] hover:shadow-[0_0_16px_rgba(34,211,238,1)]';
                completedTitle = "Minissérie/Coleção Completa e Lida (Borda Azul Neon igual à Bolinha de Lido)";
              } else if (isAllCompletedWishlist) {
                completedBadgeStyle = 'bg-slate-900 text-pink-300 font-bold border-2 border-pink-500 shadow-[0_0_12px_rgba(236,72,153,0.95)] hover:shadow-[0_0_16px_rgba(236,72,153,1)]';
                completedIcon = <Bookmark className="w-3.5 h-3.5 text-pink-400 stroke-[2.5]" />;
                completedTitle = "Minissérie/Coleção Toda em Desejo (Borda Pink Neon e Preenchimento igual à Bolinha de Desejo)";
              }

              return (
                <div className="flex items-center flex-wrap gap-2 pt-1">
                  <button
                    onClick={() => onToggleChunkExpand('completed')}
                    className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl transition active:scale-95 ${completedBadgeStyle}`}
                    title={completedTitle}
                  >
                    {completedIcon}
                    <span>{summaryLabel}</span>
                    <span className={`text-[10px] font-bold ${isAllCompletedWishlist ? 'text-pink-300/80' : 'text-slate-900/80'}`}>({countIssues} edições)</span>
                    {isExpanded ? <ChevronDown className="w-3 h-3 ml-1" /> : <ChevronRight className="w-3 h-3 ml-1" />}
                  </button>
                </div>
              );
            })()}

            {/* Edições expandidas em grid */}
            {isExpanded && (
              <div 
                onClick={(e) => {
                  if (!e.target.closest('button')) {
                    onToggleChunkExpand('completed');
                  }
                }}
                className="mt-2 pt-2 border-t border-slate-800/80 space-y-2 cursor-pointer hover:border-slate-700 transition"
                title="Toque nesta área (fora das bolinhas) para recolher a minissérie"
              >
                <div className="grid grid-cols-10 gap-1 sm:gap-1.5">
                  {Array.from({ length: countIssues }, (_, i) => startFrom + i).map((n) => {
                    const stage = getStage(n);
                    if (viewMode === 'owned' && stage !== 'owned' && stage !== 'read') return null;
                    if (viewMode === 'read' && stage !== 'read') return null;
                    if (viewMode === 'wishlist' && stage !== 'wishlist') return null;
                    if (viewMode === 'none' && stage !== 'none') return null;

                    const specificTitle = issueTitles[n];
                    const hasCover = comic.issueCovers?.[n];
                    const hasPendingSeries = !hasCover && comic.pendingCovers?.[n] && comic.preferredSeries;

                    return (
                      <button
                        key={n}
                        onClick={() => {
                          if (isEditMode) {
                            onCycleIssueState(n);
                          } else {
                            onViewIssueDetail(n);
                          }
                        }}
                        className={`relative h-9 rounded-full text-xs font-bold flex items-center justify-center transition-all active:scale-90 ${getIssueClasses(n)}`}
                        title={
                          specificTitle 
                            ? `Edição #${format2(n)}: ${specificTitle}${hasPendingSeries ? ' [⚡ Sugestão da Série Disponível]' : ''}` 
                            : `Edição #${format2(n)}${hasPendingSeries ? ' [⚡ Sugestão da Série Disponível]' : ''}`
                        }
                      >
                        {format2(n)}
                        {hasCover && (
                          <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-400 border border-slate-950" title="Capa fixada" />
                        )}
                        {hasPendingSeries && (
                          <span 
                            className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-amber-500 border border-slate-950 flex items-center justify-center animate-pulse shadow-[0_0_8px_rgba(245,158,11,0.8)] z-10" 
                            title={`⚡ Sugestão da Série (${comic.preferredSeries.year || comic.preferredSeries.sourceLabel}) aguardando aprovação`}
                          >
                            <Zap className="w-2 h-2 text-slate-950 fill-slate-950" />
                          </span>
                        )}
                        {specificTitle && (
                          <span className="absolute top-0 right-0 w-2.5 h-2.5 rounded-full bg-purple-400 border border-slate-950" title={`Título: ${specificTitle}`} />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
        </div>
      </div>
    );
  }

  // CÁLCULO ESTRITO DE DEZENAS
  const allActiveNumbers = [
    ...(comic.ownedNumbers || []),
    ...Object.entries(comic.issueStates || {})
      .filter(([_, state]) => state === 'owned' || state === 'read' || state === 'wishlist')
      .map(([num]) => Number(num))
  ];
  let currentChunkLimit = initialChunkStart + 9;
  if (allActiveNumbers.length > 0) {
    const highestActive = Math.max(...allActiveNumbers);
    if (highestActive % 10 === 0) {
      currentChunkLimit = Math.max(currentChunkLimit, highestActive + 10);
    } else {
      currentChunkLimit = Math.max(currentChunkLimit, Math.ceil(highestActive / 10) * 10);
    }
  }

  // Edições ativas para o Modo Consulta Total com Capas
  const allOngoingIssues = [];
  const minOngoingIssue = (hasHiddenPriorChunks && comic.showHiddenChunks) ? 1 : startFrom;
  for (let n = minOngoingIssue; n <= currentChunkLimit; n++) {
    allOngoingIssues.push(n);
  }

  const normalChunkStarts = [];
  for (let start = initialChunkStart; start <= currentChunkLimit; start += 10) {
    normalChunkStarts.push(start);
  }

  const priorChunkStarts = [];
  if (hasHiddenPriorChunks) {
    for (let start = 1; start < initialChunkStart; start += 10) {
      priorChunkStarts.push(start);
    }
  }

  // Renderizador de um bloco de 10 bolinhas estritas em 1 linha única
  const renderChunkBlock = (chunkStart) => {
    const chunkEnd = chunkStart + 9;
    const chunkNumbers = Array.from({ length: 10 }, (_, i) => chunkStart + i);
    
    const readCount = chunkNumbers.filter(n => getStage(n) === 'read').length;
    const wishlistCount = chunkNumbers.filter(n => getStage(n) === 'wishlist').length;
    const ownedOnlyCount = chunkNumbers.filter(n => getStage(n) === 'owned').length;
    const acquiredCount = readCount + ownedOnlyCount;

    const isAllRead = readCount === 10;
    const isAllWishlist = wishlistCount === 10;
    const isAllOwned = acquiredCount === 10;

    const isChunkComplete = isAllRead || isAllWishlist || isAllOwned;
    const isManuallyExpanded = expandedChunksSet.has(chunkStart);

    // Se estiver 100% completo e não foi expandido: resume como 01..10 com o padrão exato de cores das bolinhas
    if (isChunkComplete && !isManuallyExpanded) {
      let badgeStyle = 'bg-amber-500 text-slate-950 font-black border border-amber-400 shadow-md shadow-amber-500/30';
      let icon = <Check className="w-3.5 h-3.5 stroke-[3] text-slate-950" />;
      let badgeTitle = 'Todas as edições adquiridas (Igual à Bolinha de Tenho) - Toque para expandir';

      if (isAllRead) {
        // Borda azul neon vibrante igual à das bolinhas individuais e preenchimento amarelo
        badgeStyle = 'bg-amber-500 text-slate-950 font-black border-2 border-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.95)] hover:shadow-[0_0_16px_rgba(34,211,238,1)]';
        icon = <Check className="w-3.5 h-3.5 stroke-[3] text-slate-950" />;
        badgeTitle = 'Todas as edições lidas (Borda Azul Neon igual à Bolinha de Lido) - Toque para expandir';
      } else if (isAllWishlist) {
        // Quando forem todas as bolinhas desejo: borda pink neon e preenchimento igual às bolinhas (bg-slate-900 text-pink-300)
        badgeStyle = 'bg-slate-900 text-pink-300 font-bold border-2 border-pink-500 shadow-[0_0_12px_rgba(236,72,153,0.95)] hover:shadow-[0_0_16px_rgba(236,72,153,1)]';
        icon = <Bookmark className="w-3.5 h-3.5 text-pink-400 stroke-[2.5]" />;
        badgeTitle = 'Todas as edições em Desejo (Borda Pink Neon e Preenchimento igual à Bolinha de Desejo) - Toque para expandir';
      }

      return (
        <div key={chunkStart} className="inline-block mr-2 mb-1">
          <button
            onClick={() => onToggleChunkExpand(chunkStart)}
            className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl transition active:scale-95 ${badgeStyle}`}
            title={badgeTitle}
          >
            {icon}
            <span>{format2(chunkStart)}..{format2(chunkEnd)}</span>
            <ChevronRight className={`w-3 h-3 ${isAllWishlist ? 'text-pink-400/80' : 'text-slate-950/80'}`} />
          </button>
        </div>
      );
    }

    // Filtragem visual dos estágios
    const visibleNumbers = chunkNumbers.filter((n) => {
      const s = getStage(n);
      if (viewMode === 'owned') return s === 'owned' || s === 'read';
      if (viewMode === 'read') return s === 'read';
      if (viewMode === 'wishlist') return s === 'wishlist';
      if (viewMode === 'none') return s === 'none';
      return true;
    });

    return (
      <div 
        key={chunkStart} 
        onClick={(e) => {
          // Importante: se clicar na div (mas NÃO nas bolinhas), volta para a visão 01..10
          if (isChunkComplete && !e.target.closest('button')) {
            onToggleChunkExpand(chunkStart);
          }
        }}
        className={`rounded-xl p-2.5 space-y-1.5 transition ${
          isChunkComplete 
            ? 'cursor-pointer bg-slate-950/70 border border-slate-700/80 hover:border-slate-500' 
            : 'bg-slate-950/60 border border-slate-800/80'
        }`}
        title={isChunkComplete ? "Clique nesta área (fora das bolinhas) para recolher de volta para 01..10" : undefined}
      >
        <div className="flex items-center justify-between text-[11px] text-slate-400 px-1 font-medium select-none">
          <span className="flex items-center gap-1.5">
            <span>Edições {format2(chunkStart)} a {format2(chunkEnd)}</span>
            {isChunkComplete && (
              <span className="text-[10px] text-amber-400/80">
                (Toque fora das bolinhas para recolher)
              </span>
            )}
          </span>
          <span className="text-amber-400 text-[10px]">
            {isAllRead ? '10/10 lidas' : isAllWishlist ? '10/10 desejadas' : `${acquiredCount}/10 adquiridas`}
          </span>
        </div>

        {/* AS 10 BOLINHAS SEMPRE EM UMA ÚNICA LINHA RIGOROSA */}
        <div className="grid grid-cols-10 gap-1 sm:gap-1.5">
          {chunkNumbers.map((num) => {
            const isVisible = visibleNumbers.includes(num);
            const specificTitle = issueTitles[num];
            const hasCover = comic.issueCovers?.[num];
            const hasPendingSeries = !hasCover && comic.pendingCovers?.[num] && comic.preferredSeries;
            const stage = getStage(num);

            if (!isVisible) {
              return (
                <div 
                  key={num} 
                  className="h-8 sm:h-9 rounded-full border border-slate-800/40 bg-slate-950/20 opacity-20 flex items-center justify-center text-[10px] text-slate-600 font-mono"
                >
                  {format2(num)}
                </div>
              );
            }

            return (
              <button
                key={num}
                onClick={() => {
                  if (isEditMode) {
                    onCycleIssueState(num);
                  } else {
                    onViewIssueDetail(num);
                  }
                }}
                className={`relative h-8 sm:h-9 rounded-full text-xs font-bold flex items-center justify-center transition-all active:scale-90 ${getIssueClasses(num)}`}
                title={
                  specificTitle 
                    ? `Edição #${format2(num)}: ${specificTitle} [${stage === 'read' ? 'Tenho e Já Li' : stage === 'owned' ? 'Tenho' : stage === 'wishlist' ? 'Quero Comprar' : 'Não Pretendo'}]${hasPendingSeries ? ' [⚡ Sugestão da Série Disponível]' : ''}` 
                    : `Edição #${format2(num)} [${stage === 'read' ? 'Tenho e Já Li' : stage === 'owned' ? 'Tenho' : stage === 'wishlist' ? 'Quero Comprar' : 'Não Pretendo'}]${hasPendingSeries ? ' [⚡ Sugestão da Série Disponível]' : ''}`
                }
              >
                {format2(num)}
                {hasCover && (
                  <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-400 border border-slate-950" title="Capa fixada" />
                )}
                {hasPendingSeries && (
                  <span 
                    className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-amber-500 border border-slate-950 flex items-center justify-center animate-pulse shadow-[0_0_8px_rgba(245,158,11,0.8)] z-10" 
                    title={`⚡ Sugestão da Série (${comic.preferredSeries.year || comic.preferredSeries.sourceLabel}) aguardando aprovação`}
                  >
                    <Zap className="w-2 h-2 text-slate-950 fill-slate-950" />
                  </span>
                )}
                {specificTitle && (
                  <span className="absolute top-0 right-0 w-2.5 h-2.5 rounded-full bg-purple-400 border border-slate-950" title={`Título: ${specificTitle}`} />
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className={`border rounded-2xl shadow-md transition overflow-hidden flex flex-row ${getCardThemeClasses(comicType)}`}>
      {/* Lombada vertical do Personagem Principal (-90°) - Unificada e presente em todos os cards */}
      <div 
        className="w-8 sm:w-9 bg-slate-950/70 border-r border-slate-800/80 flex items-center justify-center shrink-0 select-none py-2 overflow-hidden relative"
        title={comic.mainHero ? `Personagem Principal: ${comic.mainHero}` : 'Sem personagem principal definido'}
      >
        {comic.mainHero ? (
          <span 
            className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-amber-400 select-none text-center whitespace-nowrap block"
            style={{
              writingMode: 'vertical-rl',
              transform: 'rotate(180deg)',
              maxHeight: '150px',
              overflow: 'hidden',
              textOverflow: 'ellipsis'
            }}
          >
            {comic.mainHero}
          </span>
        ) : (
          <Shield className="w-3.5 h-3.5 text-slate-800/40" />
        )}
      </div>

      <div className={`flex-1 space-y-2.5 min-w-0 ${densityClass || 'p-3 sm:p-3.5'}`}>
        {/* LINHA 1: SOMENTE O TÍTULO */}
      <div className="flex items-center gap-1.5 min-w-0">
        {isEditMode && (
          <div className="flex items-center gap-0.5 text-[var(--text-muted)] shrink-0">
            <span className="cursor-grab active:cursor-grabbing p-1 hover:text-[var(--text-primary)]" title="Arraste para reordenar">
              <GripVertical className="w-4 h-4" />
            </span>
            <button onClick={() => onMoveCard('up')} disabled={index === 0} className="disabled:opacity-20 hover:text-[var(--text-primary)] p-0.5" aria-label="Mover para cima">
              <ArrowUp className="w-3 h-3" />
            </button>
            <button onClick={() => onMoveCard('down')} disabled={index === totalItems - 1} className="disabled:opacity-20 hover:text-[var(--text-primary)] p-0.5" aria-label="Mover para baixo">
              <ArrowDown className="w-3 h-3" />
            </button>
          </div>
        )}

        {isEditMode ? (
          <button
            onClick={onStartEdit}
            className="text-left font-bold text-sm text-[var(--text-primary)] hover:text-[var(--accent)] transition truncate flex items-center gap-1.5 min-w-0 flex-1"
            title="Clique para editar detalhes desta HQ"
          >
            <span className="truncate">{comic.name}</span>
            <Edit3 className="w-3 h-3 text-[var(--text-muted)] shrink-0" />
          </button>
        ) : (
          <div className="text-left font-bold text-sm text-[var(--text-primary)] truncate min-w-0 flex-1" title={comic.name}>
            {comic.name}
          </div>
        )}

        {isEditMode && missingAnalysis.hasMissingMetadata && (
          <button
            type="button"
            onClick={onOpenMissingData}
            className="px-2 py-0.5 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/30 border border-indigo-500/40 text-indigo-300 text-[10px] font-bold flex items-center gap-1 transition shrink-0 cursor-pointer"
            title="Buscar apenas informações que ainda estão faltando nesta HQ"
          >
            <Sparkles className="w-3 h-3" />
            <span className="hidden xs:inline">Faltantes</span>
          </button>
        )}
      </div>

      {/* LINHA 2: OS 3 BOTÕES COM LARGURA IGUAL E FIXA ALINHADOS À DIREITA (EDITORA, TIPO, ENCERRAR) */}
      <div className="flex items-center justify-between gap-1.5 flex-wrap">
        {comic.preferredSeries ? (
          <span
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-950/80 border border-indigo-500/50 text-[10px] font-bold text-indigo-300 shadow-sm"
            title={`Série Vinculada: ${comic.preferredSeries.sourceLabel || ''}${comic.preferredSeries.year ? ' (' + comic.preferredSeries.year + ')' : ''}`}
          >
            <Zap className="w-2.5 h-2.5 text-amber-400 fill-amber-400 animate-pulse shrink-0" />
            <span className="truncate max-w-[130px] sm:max-w-[180px]">
              ⚡ Série: {comic.preferredSeries.year || comic.preferredSeries.sourceLabel}
            </span>
          </span>
        ) : <div />}
        <div className="flex items-center justify-end gap-1.5 ml-auto">
          {isEditMode ? (
            <>
              <button
                onClick={onCyclePublisher}
                className={`w-24 text-[11px] py-1 rounded-lg transition active:scale-95 text-center font-bold truncate ${getPublisherBadgeStyle(comicPublisher)}`}
                title="Editora Original (Toque para alternar)"
              >
                {comicPublisher}
              </button>
              <button
                onClick={onCycleType}
                className={`w-24 text-[11px] py-1 rounded-lg border transition active:scale-95 text-center font-bold truncate ${getTypeBadgeStyle(comicType)}`}
                title="Tipo de Publicação (Toque para alternar)"
              >
                {comicType}
              </button>
              <button
                onClick={onToggleComplete}
                className="w-24 text-[11px] py-1 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-subtle)] transition font-bold flex items-center justify-center gap-1 shrink-0"
                title="Encerrar minissérie/coleção no número atual"
              >
                <Flag className="w-3 h-3 text-[var(--accent)] shrink-0" />
                <span>Encerrar</span>
              </button>
            </>
          ) : (
            <>
              <span className={`px-2 text-[10px] py-0.5 rounded-md font-bold truncate ${getPublisherBadgeStyle(comicPublisher)}`}>
                {comicPublisher}
              </span>
              <span className={`px-2 text-[10px] py-0.5 rounded-md border font-semibold truncate ${getTypeBadgeStyle(comicType)}`}>
                {comicType}
              </span>
            </>
          )}
        </div>
      </div>

      {/* ÁREA DE INTERVALOS DE 10 EM 10 OU GRADE TOTAL DE CAPAS */}
      {displayMode === 'capas_total' ? (
        <div className="space-y-2 pt-1">
          {hasHiddenPriorChunks && (
            <div className="flex items-center justify-between px-1 text-[11px]">
              <button
                type="button"
                onClick={onToggleHiddenChunks}
                className="text-[10px] text-[var(--accent)] hover:underline flex items-center gap-1 font-medium cursor-pointer"
              >
                {comic.showHiddenChunks ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                {comic.showHiddenChunks ? 'Ocultar edições anteriores' : `Ver edições anteriores (01..${format2(initialChunkStart - 1)})`}
              </button>
            </div>
          )}
          <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)] px-1 font-medium">
            <span>Todas as Capas ({allOngoingIssues.length} edições)</span>
            <span className="text-[10px] text-[var(--text-secondary)]">
              {isEditMode ? 'Toque para alternar estágio • Olho para detalhes' : 'Toque na capa para ver detalhes'}
            </span>
          </div>
          <div className="grid grid-cols-5 sm:grid-cols-8 lg:grid-cols-10 gap-1.5 sm:gap-2">
            {allOngoingIssues.map((num) => renderCoverIssueCard(num))}
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {hasHiddenPriorChunks && (
            <div>
              {!comic.showHiddenChunks ? (
                <button
                  onClick={onToggleHiddenChunks}
                  className="w-full flex items-center justify-between px-3 py-1.5 rounded-xl bg-slate-950/70 hover:bg-slate-900 border border-slate-800/80 text-slate-400 hover:text-slate-200 text-xs font-medium transition shadow-sm"
                >
                  <span className="flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-slate-500" />
                    <span>Edições 01..{format2(initialChunkStart - 1)}</span>
                  </span>
                  <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded-md font-normal">
                    Ocultas (Início nº {startFrom}) • Toque para ver
                  </span>
                </button>
              ) : (
                <div className="space-y-2 p-2 rounded-xl bg-slate-950/50 border border-dashed border-slate-700/80">
                  <div className="flex items-center justify-between text-[11px] text-amber-400 font-medium px-1">
                    <span>Edições Anteriores (01 a {format2(initialChunkStart - 1)})</span>
                    <button
                      onClick={onToggleHiddenChunks}
                      className="text-[10px] text-slate-400 hover:text-white flex items-center gap-1 underline"
                    >
                      <EyeOff className="w-3 h-3" /> Recolher anteriores
                    </button>
                  </div>
                  {priorChunkStarts.map((chunkStart) => renderChunkBlock(chunkStart))}
                </div>
              )}
            </div>
          )}

          {normalChunkStarts.map((chunkStart) => renderChunkBlock(chunkStart))}
        </div>
      )}
      </div>
    </div>
  );
}

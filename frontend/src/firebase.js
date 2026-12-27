import { initializeApp, getApps } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  getDocs,
  writeBatch
} from 'firebase/firestore';
import {
  getStorage,
  ref as storageRef,
  uploadBytes,
  getDownloadURL
} from 'firebase/storage';
import {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  updateProfile,
  updatePassword,
  deleteUser,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence
} from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || ''
};

let app = null;
let db = null;
let auth = null;
let storage = null;
let isFirebaseInitialized = false;

const hasFirebaseEnv = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
if (!hasFirebaseEnv) {
  console.warn('[Firebase] Variáveis VITE_FIREBASE_* ausentes. Operando em modo local offline.');
} else {
  try {
    app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
    db = getFirestore(app);
    auth = getAuth(app);
    if (firebaseConfig.storageBucket) {
      try {
        storage = getStorage(app);
      } catch {
        storage = null;
      }
    }
    isFirebaseInitialized = true;
  } catch (error) {
    console.warn('[Firebase] Falha ao inicializar SDK:', error?.message);
  }
}

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Whitelist estrita espelhando firestore.rules (100% retrocompatível com a coleção real)
const ALLOWED_COMIC_KEYS = new Set([
  'id', 'name', 'type', 'publisher', 'startFrom', 'showHiddenChunks',
  'ownedNumbers', 'issueStates', 'issueCovers', 'pendingCovers',
  'rejectedCovers', 'searchedIssues', 'issueTitles', 'manualCovers', 'position',
  'isCompleted', 'completedUntil', 'highestOpenedChunk', 'expandedChunks',
  'startYear', 'brazilPublisher', 'mainHero', 'preferredSeries',
  'synopsis', 'description', 'isbn', 'coverPrice', 'issuePrices',
  'createdAt', 'updatedAt', 'userId', 'uid', 'ownerId'
]);

const MAX_BATCH_OPS = 450; // Margem segura abaixo do limite de 500 ops/batch do Firestore
const MAX_DOC_BYTES = 920_000; // Margem segura abaixo do limite de 1 MiB do Firestore
const MAX_PRICE_ENTRIES = 5000;

function sanitizeCoverPrice(value) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') return null;
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0 || num > 100000) return null;
  return Math.round(num * 100) / 100;
}

function sanitizeIssuePrices(rawPrices) {
  const out = {};
  if (!rawPrices || typeof rawPrices !== 'object' || Array.isArray(rawPrices)) return out;
  let count = 0;
  for (const [k, v] of Object.entries(rawPrices)) {
    if (count >= MAX_PRICE_ENTRIES) break;
    if (v === null || v === undefined || v === '' || typeof v === 'boolean') continue;
    const num = Number(v);
    if (!Number.isFinite(num) || num < 0 || num > 100000) continue;
    out[k] = Math.round(num * 100) / 100;
    count += 1;
  }
  return out;
}

export function getEstimatedDocBytes(obj) {
  try {
    return new Blob([JSON.stringify(obj)]).size;
  } catch {
    return JSON.stringify(obj || {}).length;
  }
}

function truncateStr(val, maxLen) {
  return String(val ?? '').trim().slice(0, maxLen);
}

/**
 * Remove URLs perigosas (aceita apenas https:, /api/image-proxy ou data:image/ legado).
 */
export function isValidCoverValue(value) {
  if (typeof value !== 'string') return false;
  const v = value.trim();
  if (!v) return false;
  return (
    v.startsWith('https://') ||
    v.startsWith('/api/image-proxy?') ||
    /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,/i.test(v)
  );
}

/**
 * Remove sugestões pendentes (pendingCovers) de edições que já possuem capa oficial fixada (issueCovers).
 */
export function sanitizeComicCovers(comic) {
  if (!comic || typeof comic !== 'object') return comic;
  const issueCovers = comic.issueCovers || {};
  const pendingCovers = { ...(comic.pendingCovers || {}) };
  let removedAny = false;

  Object.keys(issueCovers).forEach((k) => {
    if (issueCovers[k] && pendingCovers[k]) {
      delete pendingCovers[k];
      removedAny = true;
    }
  });

  if (!removedAny && comic.pendingCovers !== undefined) return comic;
  return { ...comic, pendingCovers };
}

/**
 * Sanitiza e valida o payload da HQ para respeitar estritamente firestore.rules
 * SEM perder nem apagar campos legítimos da coleção real do usuário.
 */
export function sanitizeComicForFirestore(comic, userId = null) {
  const clean = sanitizeComicCovers(comic || {});
  const payload = {};

  Object.entries(clean).forEach(([k, v]) => {
    if (k === 'id' || v === undefined) return;
    if (!ALLOWED_COMIC_KEYS.has(k)) return;
    payload[k] = v;
  });

  const safeCovers = {};
  Object.entries(clean.issueCovers || {}).forEach(([k, v]) => {
    if (isValidCoverValue(v)) safeCovers[k] = v;
  });

  const safePending = {};
  Object.entries(clean.pendingCovers || {}).forEach(([k, v]) => {
    if (v && typeof v === 'object' && (!v.coverUrl || isValidCoverValue(v.coverUrl))) {
      safePending[k] = v;
    } else if (isValidCoverValue(v)) {
      safePending[k] = v;
    }
  });

  const result = {
    ...payload,
    name: truncateStr(clean.name || 'HQ Sem Título', 200),
    type: truncateStr(clean.type || 'Mensal', 100),
    publisher: truncateStr(clean.publisher || 'Outras', 100),
    startFrom: typeof clean.startFrom === 'number' && !Number.isNaN(clean.startFrom) ? clean.startFrom : 1,
    showHiddenChunks: Boolean(clean.showHiddenChunks),
    ownedNumbers: Array.isArray(clean.ownedNumbers) ? clean.ownedNumbers.slice(0, 10000) : [],
    issueStates: clean.issueStates && typeof clean.issueStates === 'object' ? clean.issueStates : {},
    issueCovers: safeCovers,
    pendingCovers: safePending,
    rejectedCovers: clean.rejectedCovers && typeof clean.rejectedCovers === 'object' ? clean.rejectedCovers : {},
    searchedIssues: clean.searchedIssues && typeof clean.searchedIssues === 'object' ? clean.searchedIssues : {},
    issueTitles: clean.issueTitles && typeof clean.issueTitles === 'object' ? clean.issueTitles : {},
    manualCovers: clean.manualCovers && typeof clean.manualCovers === 'object' ? clean.manualCovers : {},
    position: typeof clean.position === 'number' && !Number.isNaN(clean.position) ? clean.position : 0,
    isCompleted: Boolean(clean.isCompleted),
    completedUntil: clean.completedUntil ?? null,
    highestOpenedChunk: typeof clean.highestOpenedChunk === 'number' ? clean.highestOpenedChunk : 10,
    expandedChunks: Array.isArray(clean.expandedChunks) ? clean.expandedChunks.slice(0, 500) : [],
    startYear: truncateStr(clean.startYear || '', 10),
    brazilPublisher: truncateStr(clean.brazilPublisher || '', 100),
    mainHero: truncateStr(clean.mainHero || '', 100),
    synopsis: truncateStr(clean.synopsis || clean.description || '', 5000),
    isbn: truncateStr(clean.isbn || '', 30),
    coverPrice: sanitizeCoverPrice(clean.coverPrice),
    issuePrices: sanitizeIssuePrices(clean.issuePrices),
    preferredSeries: clean.preferredSeries && typeof clean.preferredSeries === 'object' ? clean.preferredSeries : null,
    createdAt: typeof clean.createdAt === 'string' ? clean.createdAt.slice(0, 50) : (clean.createdAt || new Date().toISOString()),
    updatedAt: new Date().toISOString()
  };

  if (userId && userId !== 'guest' && !result.userId) {
    result.userId = userId;
  }
  return result;
}

/**
 * Serviços de Autenticação Firebase
 */
export async function getAuthHeaders() {
  try {
    if (!auth?.currentUser) return {};
    const token = await auth.currentUser.getIdToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

export async function loginWithEmail(email, password) {
  if (!auth) throw new Error('Firebase Auth não inicializado.');
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function registerWithEmail(email, password, displayName) {
  if (!auth) throw new Error('Firebase Auth não inicializado.');
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (displayName && cred.user) {
    await updateProfile(cred.user, { displayName });
  }
  return cred.user;
}

export async function loginWithGoogle() {
  if (!auth) throw new Error('Firebase Auth não inicializado.');
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function loginWithGoogleRedirect() {
  if (!auth) throw new Error('Firebase Auth não inicializado.');
  await signInWithRedirect(auth, googleProvider);
}

export async function checkRedirectResult() {
  if (!auth) return null;
  const cred = await getRedirectResult(auth);
  return cred?.user || null;
}

export async function logoutUser() {
  if (!auth) return;
  await signOut(auth);
}

export async function setAuthPersistence(keepLoggedIn = true) {
  if (!auth) return;
  try {
    const persistence = keepLoggedIn ? browserLocalPersistence : browserSessionPersistence;
    await setPersistence(auth, persistence);
    localStorage.setItem('hq_collections_keep_logged_in', keepLoggedIn ? 'true' : 'false');
  } catch (err) {
    console.warn('Erro ao configurar persistência:', err?.message);
  }
}

export function isKeepLoggedIn() {
  try {
    const val = localStorage.getItem('hq_collections_keep_logged_in');
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export async function resetPassword(email) {
  if (!auth) throw new Error('Firebase Auth não inicializado.');
  await sendPasswordResetEmail(auth, email);
}

export async function updateUserProfile(displayName, photoURL) {
  if (!auth?.currentUser) throw new Error('Nenhum usuário conectado.');
  const data = {};
  if (displayName !== undefined) data.displayName = displayName;
  if (photoURL !== undefined) data.photoURL = photoURL;
  await updateProfile(auth.currentUser, data);
  return auth.currentUser;
}

export async function changeUserPassword(newPassword) {
  if (!auth?.currentUser) throw new Error('Nenhum usuário conectado.');
  await updatePassword(auth.currentUser, newPassword);
}

export function onAuthChange(callback) {
  if (!auth) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
}

export function getCurrentUser() {
  return auth?.currentUser || null;
}

function resolveUserAndData(arg1, arg2) {
  if (arg2 !== undefined) {
    return { userId: arg1 || auth?.currentUser?.uid || 'guest', data: arg2 };
  }
  return { userId: auth?.currentUser?.uid || 'guest', data: arg1 };
}

function getUserStorageKey(userId) {
  const effectiveId = userId || auth?.currentUser?.uid || 'guest';
  const newKey = `hq_collections_${effectiveId}`;
  const oldKey = `hq_tracker_collections_${effectiveId}`;
  try {
    if (!localStorage.getItem(newKey) && localStorage.getItem(oldKey)) {
      localStorage.setItem(newKey, localStorage.getItem(oldKey));
    }
  } catch {}
  return newKey;
}

const memoryComicsByUser = new Map();

function notifySyncError(message, code = 'unknown') {
  try {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('hq-sync-error', { detail: { message, code } }));
    }
  } catch {}
}

export function loadFromLocalStorage(userId = null) {
  const effectiveId = userId || auth?.currentUser?.uid || 'guest';
  if (memoryComicsByUser.has(effectiveId)) {
    return memoryComicsByUser.get(effectiveId);
  }
  try {
    const raw = localStorage.getItem(getUserStorageKey(effectiveId));
    if (raw) {
      const parsed = JSON.parse(raw);
      const sanitized = Array.isArray(parsed) ? parsed.map(sanitizeComicCovers) : [];
      memoryComicsByUser.set(effectiveId, sanitized);
      return sanitized;
    }
    return [];
  } catch (e) {
    console.error('Erro ao ler do LocalStorage:', e);
    return [];
  }
}

export function saveToLocalStorage(data, userId = null) {
  const effectiveId = userId || auth?.currentUser?.uid || 'guest';
  const safeList = Array.isArray(data) ? data.map(sanitizeComicCovers) : [];
  memoryComicsByUser.set(effectiveId, safeList);

  const key = getUserStorageKey(effectiveId);
  try {
    localStorage.setItem(key, JSON.stringify(safeList));
  } catch {
    try {
      const lightweight = safeList.map(c => {
        const lightCovers = {};
        Object.entries(c.issueCovers || {}).forEach(([k, v]) => {
          lightCovers[k] = (typeof v === 'string' && v.startsWith('data:image') && v.length > 20000) ? '' : v;
        });
        return { ...c, issueCovers: lightCovers };
      });
      localStorage.setItem(key, JSON.stringify(lightweight));
    } catch (e2) {
      console.error('Erro ao salvar espelho leve no LocalStorage:', e2);
    }
  }
}

export function subscribeComics(userId, onUpdate, onStatusChange) {
  const effectiveUser = userId || auth?.currentUser?.uid || 'guest';

  if (!db || !isFirebaseInitialized || !effectiveUser || effectiveUser === 'guest') {
    onStatusChange?.({ status: 'local', message: 'Armazenamento Local' });
    onUpdate(loadFromLocalStorage(effectiveUser || 'guest'));
    return () => {};
  }

  const colRef = collection(db, 'users', effectiveUser, 'comics');
  try {
    return onSnapshot(colRef, (snapshot) => {
      const remoteComics = [];
      snapshot.forEach(docSnap => {
        remoteComics.push(sanitizeComicCovers({ id: docSnap.id, ...docSnap.data() }));
      });
      saveToLocalStorage(remoteComics, effectiveUser);
      onUpdate(remoteComics);
      onStatusChange?.({ status: 'connected', message: 'Nuvem Conectada' });
    }, (error) => {
      console.warn('[Firestore] listener error:', error?.message);
      onStatusChange?.({ status: 'local-fallback', message: 'Modo Offline/Local' });
      onUpdate(loadFromLocalStorage(effectiveUser));
    });
  } catch (err) {
    console.warn('[Firestore] exceção ao conectar:', err?.message);
    onStatusChange?.({ status: 'local', message: 'Armazenamento Local' });
    onUpdate(loadFromLocalStorage(effectiveUser));
    return () => {};
  }
}

/**
 * Salva uma HQ com sanitização estrita e sem apagar metadados em permission-denied.
 * Quando options.strict === true, relança o erro para a UI não fechar o modal em falha.
 */
export async function saveComic(arg1, arg2, options = {}) {
  const { userId, data: comic } = resolveUserAndData(arg1, arg2);
  if (!comic || !comic.id) {
    if (options.strict) throw new Error('HQ inválida para salvamento.');
    return loadFromLocalStorage(userId);
  }

  const normalizedComic = sanitizeComicCovers({
    ...comic,
    synopsis: truncateStr(comic.synopsis || comic.description || '', 5000),
    isbn: truncateStr(comic.isbn || '', 30),
    manualCovers: comic.manualCovers || {}
  });

  const fullPayload = sanitizeComicForFirestore(normalizedComic, userId);
  const estBytes = getEstimatedDocBytes(fullPayload);
  if (estBytes > MAX_DOC_BYTES) {
    const msg = `A HQ "${normalizedComic.name}" está muito grande (${Math.round(estBytes / 1024)} KB, limite 1 MB do Firestore). Remova capas coladas antigas ou use URL/Storage.`;
    notifySyncError(msg, 'resource-exhausted');
    if (options.strict) throw new Error(msg);
    return loadFromLocalStorage(userId);
  }

  const current = loadFromLocalStorage(userId);
  const index = current.findIndex(c => c.id === normalizedComic.id);
  const updated = index >= 0
    ? current.map((item, i) => (i === index ? normalizedComic : item))
    : [...current, normalizedComic];
  saveToLocalStorage(updated, userId);

  if (db && isFirebaseInitialized && userId && userId !== 'guest') {
    const docRef = doc(db, 'users', userId, 'comics', normalizedComic.id);
    try {
      await setDoc(docRef, fullPayload);
    } catch (e) {
      const code = e?.code || 'unknown';
      const msg = code === 'resource-exhausted' || String(e?.message).includes('maximum allowed size')
        ? `A HQ "${normalizedComic.name}" ultrapassou o limite de 1 MB do Firestore.`
        : `Não foi possível salvar "${normalizedComic.name}" na nuvem (${code}).`;
      console.warn('[Firestore] Erro em saveComic:', code, e?.message);
      notifySyncError(msg, code);
      // Reverte estado local em modo estrito para não mentir que salvou
      if (options.strict) {
        saveToLocalStorage(current, userId);
        throw new Error(msg);
      }
    }
  }

  return updated;
}

/**
 * Atualização parcial segura via updateDoc (nunca sobrescreve capas fixadas/manuais não incluídas no patch).
 */
export async function patchComicFields(arg1, arg2, arg3) {
  let userId;
  let comicId;
  let partialFields;

  if (arg3 !== undefined) {
    userId = arg1 || auth?.currentUser?.uid || 'guest';
    comicId = arg2;
    partialFields = arg3;
  } else {
    userId = auth?.currentUser?.uid || 'guest';
    comicId = arg1;
    partialFields = arg2;
  }

  if (!comicId || !partialFields || typeof partialFields !== 'object') {
    return loadFromLocalStorage(userId);
  }

  const cleanPartial = {};
  Object.entries(partialFields).forEach(([k, v]) => {
    if (k !== 'id' && v !== undefined && ALLOWED_COMIC_KEYS.has(k)) {
      if (k === 'synopsis' || k === 'description') cleanPartial[k] = truncateStr(v, 5000);
      else if (k === 'name') cleanPartial[k] = truncateStr(v, 200);
      else if (k === 'isbn') cleanPartial[k] = truncateStr(v, 30);
      else if (k === 'startYear') cleanPartial[k] = truncateStr(v, 10);
      else if (k === 'brazilPublisher' || k === 'mainHero' || k === 'publisher' || k === 'type') cleanPartial[k] = truncateStr(v, 100);
      else if (k === 'coverPrice') cleanPartial[k] = sanitizeCoverPrice(v);
      else if (k === 'issuePrices') cleanPartial[k] = sanitizeIssuePrices(v);
      else cleanPartial[k] = v;
    }
  });

  const current = loadFromLocalStorage(userId);
  const index = current.findIndex(c => c.id === comicId);
  if (index < 0) return current;

  const base = current[index];
  const nowIso = new Date().toISOString();
  const merged = sanitizeComicCovers({
    ...base,
    ...cleanPartial,
    issueCovers: cleanPartial.issueCovers
      ? { ...(base.issueCovers || {}), ...cleanPartial.issueCovers }
      : (base.issueCovers || {}),
    manualCovers: cleanPartial.manualCovers
      ? { ...(base.manualCovers || {}), ...cleanPartial.manualCovers }
      : (base.manualCovers || {}),
    updatedAt: nowIso
  });

  const updated = current.map((item, i) => (i === index ? merged : item));
  saveToLocalStorage(updated, userId);

  if (db && isFirebaseInitialized && userId && userId !== 'guest') {
    const docRef = doc(db, 'users', userId, 'comics', comicId);
    const firestorePatch = {
      ...cleanPartial,
      pendingCovers: merged.pendingCovers,
      updatedAt: nowIso
    };
    if (cleanPartial.issueCovers) firestorePatch.issueCovers = merged.issueCovers;
    if (cleanPartial.manualCovers) firestorePatch.manualCovers = merged.manualCovers;

    try {
      await updateDoc(docRef, firestorePatch);
    } catch (e) {
      const code = e?.code || 'unknown';
      if (code === 'not-found') {
        try {
          await setDoc(docRef, sanitizeComicForFirestore(merged, userId));
        } catch (err2) {
          notifySyncError(`Falha ao gravar atualização de "${merged.name}" na nuvem.`, err2?.code || code);
        }
      } else {
        notifySyncError(`Erro ao sincronizar "${merged.name}" com a nuvem (${code}).`, code);
      }
    }
  }

  return updated;
}

export async function deleteComic(arg1, arg2) {
  const { userId, data: comicId } = resolveUserAndData(arg1, arg2);
  const current = loadFromLocalStorage(userId);
  const updated = current.filter(c => c.id !== comicId);
  saveToLocalStorage(updated, userId);

  if (db && isFirebaseInitialized && userId && userId !== 'guest') {
    try {
      await deleteDoc(doc(db, 'users', userId, 'comics', comicId));
    } catch (e) {
      notifySyncError('Falha ao excluir HQ na nuvem.', e?.code || 'unknown');
    }
  }
  return updated;
}

async function commitInChunks(operations) {
  for (let i = 0; i < operations.length; i += MAX_BATCH_OPS) {
    const slice = operations.slice(i, i + MAX_BATCH_OPS);
    const batch = writeBatch(db);
    slice.forEach(op => op(batch));
    await batch.commit();
  }
}

export async function saveAllComicsOrder(arg1, arg2) {
  const { userId, data: comicsList } = resolveUserAndData(arg1, arg2);
  if (!Array.isArray(comicsList)) return [];
  saveToLocalStorage(comicsList, userId);

  if (db && isFirebaseInitialized && userId && userId !== 'guest') {
    try {
      const ops = comicsList.map((comic, idx) => (batch) => {
        const docRef = doc(db, 'users', userId, 'comics', comic.id);
        batch.update(docRef, { position: idx, updatedAt: new Date().toISOString() });
      });
      await commitInChunks(ops);
    } catch (e) {
      notifySyncError('Falha ao salvar ordem da coleção na nuvem.', e?.code || 'unknown');
    }
  }
  return comicsList;
}

export async function saveComicsBatch(arg1, arg2) {
  const { userId, data: comicsToUpdate } = resolveUserAndData(arg1, arg2);
  if (!Array.isArray(comicsToUpdate)) return [];

  const current = loadFromLocalStorage(userId);
  const currentMap = new Map(current.map(c => [c.id, c]));
  comicsToUpdate.forEach(comic => {
    if (comic?.id) currentMap.set(comic.id, sanitizeComicCovers(comic));
  });

  const updated = Array.from(currentMap.values());
  saveToLocalStorage(updated, userId);

  if (db && isFirebaseInitialized && userId && userId !== 'guest') {
    try {
      const ops = comicsToUpdate.filter(c => c?.id).map((comic) => (batch) => {
        const docRef = doc(db, 'users', userId, 'comics', comic.id);
        batch.set(docRef, sanitizeComicForFirestore(comic, userId));
      });
      await commitInChunks(ops);
    } catch (e) {
      notifySyncError('Falha ao salvar alterações em lote na nuvem.', e?.code || 'unknown');
    }
  }
  return updated;
}

export async function clearUserCollection(userId = null) {
  const effectiveUser = userId || auth?.currentUser?.uid || 'guest';
  saveToLocalStorage([], effectiveUser);

  if (db && isFirebaseInitialized && effectiveUser && effectiveUser !== 'guest') {
    try {
      const colRef = collection(db, 'users', effectiveUser, 'comics');
      const snap = await getDocs(colRef);
      if (!snap.empty) {
        const ops = snap.docs.map(docSnap => (batch) => batch.delete(docSnap.ref));
        await commitInChunks(ops);
      }
    } catch (e) {
      notifySyncError('Falha ao zerar coleção na nuvem.', e?.code || 'unknown');
      throw e;
    }
  }
  return [];
}

/**
 * Upload de capa manual para o Firebase Storage (com fallback seguro caso o bucket não esteja ativado).
 */
export async function uploadIssueCoverToStorage(userId, comicId, issueNum, blobOrDataUrl) {
  if (!storage || !userId || userId === 'guest') {
    return { uploaded: false, url: null, reason: 'storage-unavailable' };
  }
  try {
    let blob = blobOrDataUrl;
    if (typeof blobOrDataUrl === 'string' && blobOrDataUrl.startsWith('data:image/')) {
      const resp = await fetch(blobOrDataUrl);
      blob = await resp.blob();
    }
    if (!(blob instanceof Blob)) return { uploaded: false, url: null, reason: 'invalid-blob' };
    const safePath = `users/${userId}/covers/${comicId}/${issueNum}.webp`;
    const fileRef = storageRef(storage, safePath);
    await uploadBytes(fileRef, blob, {
      contentType: blob.type || 'image/webp',
      cacheControl: 'public, max-age=31536000'
    });
    const url = await getDownloadURL(fileRef);
    return { uploaded: true, url };
  } catch (err) {
    return { uploaded: false, url: null, reason: err?.code || err?.message || 'upload-failed' };
  }
}

/**
 * Exportação / Portabilidade de Dados (LGPD Art. 18, V).
 */
export function exportUserCollection(comics = [], format = 'json') {
  const dateTag = new Date().toISOString().slice(0, 10);
  if (format === 'csv') {
    const headers = [
      'Nome', 'Tipo', 'Editora', 'Editora BR', 'Herói Principal', 'Ano Inicial',
      'ISBN', 'Início', 'Edições Tenho', 'Edições Lidas', 'Edições Desejo', 'Encerrada', 'Sinopse'
    ];
    const escapeCsv = (val) => {
      let str = String(val ?? '').replace(/\r?\n/g, ' ');
      // Mitigação de CSV Formula Injection (Excel / LibreOffice)
      if (/^[=+\-@\t\r]/.test(str)) {
        str = `'${str}`;
      }
      return `"${str.replace(/"/g, '""')}"`;
    };
    const rows = comics.map(c => {
      const states = c.issueStates || {};
      const owned = Object.entries(states).filter(([, s]) => s === 'owned' || s === 'read').map(([n]) => n).join('; ');
      const read = Object.entries(states).filter(([, s]) => s === 'read').map(([n]) => n).join('; ');
      const wish = Object.entries(states).filter(([, s]) => s === 'wishlist').map(([n]) => n).join('; ');
      return [
        c.name, c.type, c.publisher, c.brazilPublisher, c.mainHero, c.startYear,
        c.isbn, c.startFrom || 1, owned || (c.ownedNumbers || []).join('; '), read, wish,
        c.isCompleted ? 'Sim' : 'Não', c.synopsis || ''
      ].map(escapeCsv).join(',');
    });
    const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\r\n');
    return { filename: `hq-collections-backup-${dateTag}.csv`, mimeType: 'text/csv;charset=utf-8', content: csvContent };
  }

  const jsonPayload = {
    exportedAt: new Date().toISOString(),
    app: 'HQ Collections',
    version: '2.3.0',
    totalComics: comics.length,
    comics
  };
  return {
    filename: `hq-collections-backup-${dateTag}.json`,
    mimeType: 'application/json;charset=utf-8',
    content: JSON.stringify(jsonPayload, null, 2)
  };
}

/**
 * Exclusão definitiva de conta e dados pessoais (LGPD Art. 18, VI).
 */
export async function deleteUserAccountCompletely(user = auth?.currentUser) {
  if (!user) throw new Error('Nenhum usuário conectado.');
  const uid = user.uid;

  if (db && isFirebaseInitialized) {
    const comicsSnap = await getDocs(collection(db, 'users', uid, 'comics'));
    const settingsSnap = await getDocs(collection(db, 'users', uid, 'settings'));
    const ops = [
      ...comicsSnap.docs.map(d => (batch) => batch.delete(d.ref)),
      ...settingsSnap.docs.map(d => (batch) => batch.delete(d.ref))
    ];
    if (ops.length > 0) await commitInChunks(ops);
    await deleteDoc(doc(db, 'users', uid)).catch(() => {});
  }

  memoryComicsByUser.delete(uid);
  try {
    localStorage.removeItem(`hq_collections_${uid}`);
    localStorage.removeItem(`hq_tracker_collections_${uid}`);
    localStorage.removeItem(`hq_collections_settings_${uid}`);
    localStorage.removeItem(`hq_tracker_settings_${uid}`);
    localStorage.removeItem('hq_collections_remembered_email');
    localStorage.removeItem('hq_tracker_remembered_email');
  } catch {}

  await deleteUser(user);
}

/**
 * Carregamento síncrono de configurações (localStorage) + sincronização assíncrona do Firestore.
 */
export function loadUserSettings(userId = null) {
  try {
    const effectiveUser = userId || 'default';
    const newKey = `hq_collections_settings_${effectiveUser}`;
    const oldKey = `hq_tracker_settings_${effectiveUser}`;
    let raw = localStorage.getItem(newKey);
    if (!raw && localStorage.getItem(oldKey)) {
      raw = localStorage.getItem(oldKey);
      localStorage.setItem(newKey, raw);
    }
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function loadUserSettingsAsync(userId = null) {
  const local = loadUserSettings(userId);
  if (!db || !isFirebaseInitialized || !userId || userId === 'guest') return local;
  try {
    const snap = await getDoc(doc(db, 'users', userId, 'settings', 'preferences'));
    if (snap.exists()) {
      const merged = { ...(local || {}), ...snap.data() };
      localStorage.setItem(`hq_collections_settings_${userId}`, JSON.stringify(merged));
      return merged;
    }
  } catch (e) {
    console.warn('[Firestore] Falha ao carregar preferências remotas:', e?.message);
  }
  return local;
}

export async function saveUserSettings(userId, settings) {
  const effectiveUser = userId || 'default';
  try {
    localStorage.setItem(`hq_collections_settings_${effectiveUser}`, JSON.stringify(settings));
  } catch {}
  if (db && isFirebaseInitialized && userId && userId !== 'guest') {
    try {
      const allowed = {};
      ['theme', 'viewModeBg', 'editModeBg', 'coversModeBg', 'fullCoversModeBg', 'density', 'hapticFeedback'].forEach(k => {
        if (settings?.[k] !== undefined) allowed[k] = settings[k];
      });
      await setDoc(doc(db, 'users', userId, 'settings', 'preferences'), {
        ...allowed,
        userId,
        updatedAt: new Date().toISOString()
      }, { merge: true });
    } catch (e) {
      notifySyncError('Falha ao salvar preferências na nuvem.', e?.code || 'unknown');
    }
  }
}

export { db, auth, storage };

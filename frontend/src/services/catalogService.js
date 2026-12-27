/**
 * Catálogo Mestre Compartilhado (/catalog_editions)
 * Uma capa/metadado validado para uma edição serve milhares de colecionadores com custo zero de scraping.
 * Nunca grava Base64 — apenas URLs HTTPS ou proxy allowlisted.
 */

import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, getCurrentUser } from '../firebase.js';
import { normalizeText } from '../utils/comicTaxonomy.js';

export function buildCatalogKey({ isbn = '', title = '', issueNumber = 1 }) {
  const cleanIsbn = String(isbn || '').replace(/[^0-9X]/gi, '').trim();
  if (cleanIsbn.length === 10 || cleanIsbn.length === 13) {
    return `isbn_${cleanIsbn}`;
  }
  const slug = normalizeText(title).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100);
  const num = parseInt(issueNumber, 10) || 1;
  if (!slug) return '';
  return `series_${slug}_${num}`;
}

export async function lookupCatalogEdition({ isbn = '', title = '', issueNumber = 1 }) {
  const user = getCurrentUser();
  if (!db || !user) return null;
  const catalogId = buildCatalogKey({ isbn, title, issueNumber });
  if (!catalogId) return null;

  try {
    const snap = await getDoc(doc(db, 'catalog_editions', catalogId));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (!data?.coverUrl && !data?.synopsis) return null;
    return { ...data, catalogId };
  } catch {
    return null;
  }
}

export async function contributeCatalogEdition(entry = {}) {
  const user = getCurrentUser();
  if (!db || !user) return false;

  const catalogId = buildCatalogKey({
    isbn: entry.isbn,
    title: entry.title,
    issueNumber: entry.issueNumber
  });
  if (!catalogId || !entry.title) return false;

  const rawCover = String(entry.coverUrl || '').trim();
  // Nunca envia Base64 para o catálogo compartilhado
  const safeCover = (rawCover.startsWith('https://') || rawCover.startsWith('/api/image-proxy?'))
    ? rawCover.slice(0, 1000)
    : '';

  if (!safeCover && !entry.synopsis) return false;

  try {
    await setDoc(doc(db, 'catalog_editions', catalogId), {
      catalogId,
      title: String(entry.title).trim().slice(0, 200),
      normalizedTitle: normalizeText(entry.title).slice(0, 200),
      issueNumber: parseInt(entry.issueNumber, 10) || 1,
      isbn: String(entry.isbn || '').replace(/[^0-9X]/gi, '').slice(0, 30),
      coverUrl: safeCover,
      publisher: String(entry.publisher || '').slice(0, 100),
      brazilPublisher: String(entry.brazilPublisher || '').slice(0, 100),
      startYear: String(entry.startYear || '').slice(0, 10),
      mainHero: String(entry.mainHero || '').slice(0, 100),
      synopsis: String(entry.synopsis || '').slice(0, 4000),
      source: String(entry.source || 'Comunidade HQ Collections').slice(0, 120),
      contributedBy: user.uid,
      updatedAt: new Date().toISOString()
    }, { merge: true });
    return true;
  } catch {
    return false;
  }
}

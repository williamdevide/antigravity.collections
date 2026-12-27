/**
 * Cálculos de Estatísticas e Controle Financeiro (BRL) da Coleção.
 * 100% retrocompatível: funciona perfeitamente mesmo para HQs sem coverPrice/issuePrices.
 */

export function formatBRL(value) {
  const num = Number(value);
  const safe = Number.isFinite(num) ? num : 0;
  return safe.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function parseBRLInput(raw) {
  if (raw === '' || raw === null || raw === undefined) return null;
  const cleaned = String(raw).replace(/[R$\s.]/g, '').replace(',', '.');
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0 || num > 100000) return null;
  return Math.round(num * 100) / 100;
}

export function computeCollectionStats(comics = []) {
  const safeComics = Array.isArray(comics) ? comics : [];
  let totalAcquired = 0;
  let totalRead = 0;
  let totalWishlist = 0;
  let completedSeries = 0;
  let totalEstimatedValue = 0;
  let pricedIssuesCount = 0;

  const byPublisherMap = new Map();
  const byTypeMap = new Map();
  const wishlistItems = [];

  for (const comic of safeComics) {
    const pub = comic.publisher || 'Outras';
    const type = comic.type || 'Mensal';
    const states = comic.issueStates || {};
    const issuePrices = comic.issuePrices || {};
    const defaultPrice = typeof comic.coverPrice === 'number' && comic.coverPrice >= 0 ? comic.coverPrice : null;

    if (comic.isCompleted) completedSeries += 1;

    const acquiredSet = new Set(
      (comic.ownedNumbers || []).map(Number).filter(n => !Number.isNaN(n) && n > 0)
    );
    const readSet = new Set();
    const wishSet = new Set();

    Object.entries(states).forEach(([k, st]) => {
      const n = Number(k);
      if (Number.isNaN(n) || n <= 0) return;
      if (st === 'owned') {
        acquiredSet.add(n);
      } else if (st === 'read') {
        acquiredSet.add(n);
        readSet.add(n);
      } else if (st === 'wishlist') {
        wishSet.add(n);
      }
    });

    totalAcquired += acquiredSet.size;
    totalRead += readSet.size;
    totalWishlist += wishSet.size;

    byPublisherMap.set(pub, (byPublisherMap.get(pub) || 0) + acquiredSet.size);
    byTypeMap.set(type, (byTypeMap.get(type) || 0) + 1);

    acquiredSet.forEach((n) => {
      const specific = issuePrices[n] ?? issuePrices[String(n)];
      const price = typeof specific === 'number' && specific >= 0 ? specific : defaultPrice;
      if (price !== null && price > 0) {
        totalEstimatedValue += price;
        pricedIssuesCount += 1;
      }
    });

    Array.from(wishSet).sort((a, b) => a - b).forEach((n) => {
      wishlistItems.push({
        comicId: comic.id,
        title: comic.name,
        issueNum: n,
        publisher: pub,
        brazilPublisher: comic.brazilPublisher || '',
        isbn: n === 1 ? (comic.isbn || '') : '',
        estimatedPrice: issuePrices[n] ?? defaultPrice
      });
    });
  }

  const readPct = totalAcquired > 0 ? Math.round((totalRead / totalAcquired) * 100) : 0;

  const byPublisher = Array.from(byPublisherMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const byType = Array.from(byTypeMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  return {
    totalSeries: safeComics.length,
    completedSeries,
    totalAcquired,
    totalRead,
    totalWishlist,
    readPct,
    totalEstimatedValue: Math.round(totalEstimatedValue * 100) / 100,
    pricedIssuesCount,
    unpricedIssuesCount: Math.max(0, totalAcquired - pricedIssuesCount),
    byPublisher,
    byType,
    wishlistItems: wishlistItems.slice(0, 40)
  };
}

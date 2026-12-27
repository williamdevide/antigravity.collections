# HANDOFF.md — HQ Collections

**Versão atual:** `v2.0.0` (branch `feature/v2-commercial-foundation` — **release local ainda NÃO enviada/deployada**)  
**Data:** 2026-12-27  
**Restrição P0:** Preservar 100% da coleção real já salva em `/users/{uid}/comics` (schema 100% aditivo/retrocompatível).

## O que foi concluído na última sessão
- **Modo Editar desassociado:** `HeaderBar.jsx` com 3 visualizações (**Lista**, **Capas**, **Grade**) + toggle independente **Editar** (sempre inicia `false`). Em leitura não há drag/mutações acidentais; em edição funciona nos 3 modos (incluindo minicapas de `Grade` com micro-botão `Olho`).
- **Motor de capas & ISBN:** `api/scrape-cover.js` migrado para **Panini Brasil Magento 2 GraphQL** (`200 OK` comprovado), `api/image-proxy.js` anti-SSRF (sem SVG, com CSP), `api/_lib/security.js` (CORS allowlist, rate limit, RS256 ID Token), `/catalog_editions` compartilhado, conectores plugáveis `.env`, **ISSN-977 com add-on**, `AbortController` e sem truncamento destrutivo de subtítulos.
- **Crashes & Segurança:** Corrigidos Rules of Hooks em `BarcodeScannerModal.jsx`/`ProfileModal.jsx`, 5 CVEs corrigidas (`npm audit --omit=dev`: **0 vulnerabilidades**), `firestore.rules` retrocompatível + `/catalog_editions` + `/entitlements` read-only, `sanitizeComicForFirestore`, `writeBatch` em chunks de 450, headers HTTP em `vercel.json`.
- **Visual & LGPD:** 4 temas oficiais `wdk-milkfed` (`Dark`, `Grafite Titânio`, `Light`, `Bege Conforto`) com contraste AAA, `Inter` + `JetBrains Mono`, desktop responsivo `max-w-6xl`, `AboutView.jsx`, `LegalModal.jsx` (Termos/Privacidade LGPD), exportação JSON/CSV e exclusão de conta.
- **Qualidade:** `oxlint` (**0 erros**), `vitest` (**4 arquivos / 20 testes passando**), `vite build` (**OK**), QA real no navegador (Desktop `1280x800` + Mobile `390x844`), `wdk-auditor-seguranca` (**Aprovado com ressalvas — 0 bloqueantes**).

## Decisões técnicas e arquivos-chave
- `frontend/src/utils/displayMode.js` — migra legado `edicao` → `consulta`.
- `frontend/src/utils/comicTaxonomy.js` — tipos/editoras BR e mangás retrocompatíveis.
- `frontend/src/firebase.js` — sem fallback hardcoded de `apiKey`; `saveComic(uid, comic, { strict: true })`; upload opcional para Firebase Storage com fallback WebP.
- `frontend/vite.config.js` — `pathToFileURL` absoluto para middleware `/api/*` no Vite 8.
- `DESIGN.md` — contrato visual dos 4 temas Milkfed e regras `/unslop`.

## Próximos passos imediatos (após validação do usuário)
1. Validar localmente (`npm --prefix frontend run dev`) com a **conta real** do usuário (checar carregamento da coleção, Modo Editar ortogonal, busca Panini/ISBN e temas Light/Bege).
2. Quando aprovado: fazer deploy de `firestore.rules`, configurar `ALLOWED_ORIGINS`, `REQUIRE_API_AUTH="true"` e `GOOGLE_BOOKS_API_KEY` na Vercel, mergear `feature/v2-commercial-foundation` em `main`, `git push --follow-tags` e deploy Vercel.
3. **Fase 2 Comercial:** Landing page de conversão, onboarding 30s, PWA offline-first (`vite-plugin-pwa`), billing BRL (Asaas/Mercado Pago/Stripe) e links de afiliado (Amazon/Panini/Shopee) na Wishlist/buracos.

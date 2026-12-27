# Changelog

Todas as mudanças notáveis do **HQ Collections** são documentadas neste arquivo seguindo o formato [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e [Semantic Versioning](https://semver.org/lang/pt-BR/).

## [2.0.0] - 2026-12-27

### Added
- **Separação ortogonal entre visualização e edição:** `HeaderBar.jsx` com Segmented Control de 3 visualizações (**Lista**, **Capas**, **Grade**) e botão independente **Editar** (sempre desligado ao abrir o app), funcionando nos 3 modos com micro-botão `Olho` nas minicapas em edição.
- **Panini Brasil via Magento 2 GraphQL (`api/scrape-cover.js`):** contorna bloqueio Fastly HTML 403, filtra `panini-placeholder` e retorna URLs oficiais limpas (`521x800 JPEG`) carregadas com `referrerPolicy="no-referrer"`.
- **Proxy seguro anti-SSRF (`api/image-proxy.js`)** com allowlist HTTPS, bloqueio de IPs privados/redirects, bloqueio de `image/svg+xml` e CSP `sandbox`.
- **Segurança Serverless (`api/_lib/security.js`):** CORS allowlist, rate limiter, verificação RS256 de Firebase ID Token e parsing seguro de `rejected` via `|` ou array JSON.
- **Catálogo Mestre Compartilhado (`/catalog_editions`):** `catalogService.js` evita scraping repetido entre usuários sem armazenar Base64.
- **Conectores plugáveis via `.env`:** suporte opcional a `GOOGLE_BOOKS_API_KEY`, `MERCADOLIVRE_ACCESS_TOKEN`, `BRAVE_SEARCH_API_KEY`, `SERPER_API_KEY` e `METRON_USERNAME`/`METRON_PASSWORD`.
- **Suporte a ISSN-977 (add-on de 2 e 5 dígitos)**, checksum real ISBN-10/ISBN-13 e taxonomia brasileira centralizada (`comicTaxonomy.js`: Mangá, Encadernado, Omnibus, Box, One-Shot e editoras JBC, NewPOP, Mythos, Pipoca & Nanquim, DarkSide, Comix Zone, Devir, Conrad, Abril, MSP).
- **4 Temas Oficiais `wdk-milkfed`** (`Dark`, `Grafite Titânio`, `Light`, `Bege Conforto`) via CSS tokens com regra de contraste WCAG e fontes `Inter` + `JetBrains Mono`.
- **Layout responsivo Desktop (`max-w-6xl`)**, `DESIGN.md`, `AboutView.jsx` (Milkfed Devs && Reqs Lords), `ErrorBoundary.jsx` e conformidade **LGPD** (`LegalModal.jsx` com Termos/Privacidade, checkbox desmarcado por padrão no cadastro, exportação JSON/CSV e exclusão permanente de conta).
- **Suíte de testes Vitest** (`20` testes unitários passando em `frontend/src/__tests__/`).

### Changed
- `frontend/vite.config.js`: corrigido carregamento das APIs locais usando `pathToFileURL` absoluto (Vite 8).
- `frontend/src/firebase.js`: removida `apiKey` hardcoded; adicionada sanitização estrita `sanitizeComicForFirestore` (100% retrocompatível com coleções reais), `writeBatch` em chunks de 450, sincronização remota de preferências (`loadUserSettingsAsync`), upload opcional para Firebase Storage com fallback seguro e mitigação de CSV Formula Injection.
- `firestore.rules`: retrocompatível com todos os campos v1.x, adicionados `/catalog_editions` (com proteção contra *catalog poisoning*), `/users/{uid}/entitlements` somente leitura e bloqueio da coleção legada `/comics`.
- `AuthScreen.jsx`, `DrawerMenu.jsx`, `SettingsModal.jsx`, `ProfileModal.jsx`, `SplashScreen.jsx`, `AppLogo.jsx`: limpeza `/unslop`, remoção de debug Firebase Console, UID técnico, badge `MOBILE` e menções legadas.
- `backend/src/server.js`: removidas ~755 linhas mortas duplicadas; delegação limpa para `/api/*`.
- `vercel.json` e `frontend/vercel.json`: adicionados headers de segurança HTTP e exceção `/api/` preservada.

### Fixed
- **Crash de Rules of Hooks** em `BarcodeScannerModal.jsx` e `ProfileModal.jsx` (`if (!isOpen) return null` antes dos hooks).
- **Bug de `onDoubleClick`** em `ComicRow` que disparava `onCycleIssueState` duas vezes antes de abrir o título da edição.
- **Falhas em `isbnService.js`:** truncamento destrutivo após `:`, parsing de ano da Open Library (`"May 15, 2022"` → `"2022"`), `cover_url` da BrasilAPI ignorado, ausência de `AbortController`, vazamento de estado entre buscas e corrida de requisições.
- **Falhas silenciosas de salvamento:** modo `strict` em `saveComic` e enriquecimento pós-criação migrado para `patchComicFields`.
- **Fallback `onError` em minicapas** (contornando bloqueio CORP do Fandom sem vazar texto `alt`).
- **Vulnerabilidades `npm audit`:** corrigidas 5 CVEs (1 Crítica + 4 Altas) em `firebase` / `websocket-driver` / `@grpc/grpc-js` (agora **0 vulnerabilidades**).

### Removed
- `frontend/api/scrape-cover.js` (cópia legada com `child_process.exec`).
- Dependência do proxy CORS público `api.allorigins.win` e URL hardcoded `http://localhost:3001`.

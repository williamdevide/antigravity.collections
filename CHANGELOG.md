# Changelog

Todas as mudanças notáveis do **HQ Collections** são documentadas neste arquivo seguindo o formato [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e [Semantic Versioning](https://semver.org/lang/pt-BR/).

## [2.4.0] - 2026-12-27

### Added
- **Landing Page Cinematográfica (`LandingPage.jsx` + `components/landing/`):** reestruturada em 9 seções assimétricas sob `wdk-design` (`/unslop`), `wdk-milkfed` e `wdk-psicologia-marketing` (zero dark patterns, zero neon roxo, zero prova social inventada).
- **Demo Interativo Vivo no Hero (`InteractiveHeroDemo.jsx`):** 3 modos funcionais (`Lista`, `Capas`, `Grade`), toggle `Editar` independente ciclando os 4 estágios (`none → owned → read → wishlist`) e seletor dos **4 temas oficiais Milkfed** ao vivo (`data-theme`).
- **Calculadora de Economia Ética (`SavingsCalculator.jsx`):** sliders de gibis/mês e edições repetidas/ano com contabilidade mental transparente (`R$ 0,33/dia • R$ 119,00/ano`).
- **Vídeo Real MP4 + Galeria Interativa (`ProductShowcaseGallery.jsx`):** vídeo H.264 `+faststart` (`demo-hq-collections.mp4`, `549 KB`, `20,5s`, respeitando `prefers-reduced-motion`) + 5 screenshots reais em WebP com Lightbox (`Esc`, `Anterior`/`Próxima`).
- **Pacote de Mídia Otimizado (`frontend/public/media/`):** 4 fotografias editoriais exclusivas na paleta slate `#0F1117` + âmbar `#FF6B00` (`hero-editorial.webp`, `persona-banca.webp`, `persona-manga.webp`, `persona-graphic-novel.webp`), `og-cover.jpg` (`1200x630`), `demo-poster.jpg` e 5 screenshots reais (`~1,1 MB` total).
- **Dossiê Completo de Campanha (`documentation/CAMPANHA_MARKETING.md`):** posicionamento, 3 personas BR, matriz comportamental LGPD, 3 roteiros de Reels/Shorts (15s/30s/45s), Meta Ads + Google Search Ads, templates orgânicos para comunidades BR, sequência de 5 e-mails, plano 30 dias e KPIs de funil.
- **SEO & OpenGraph (`frontend/index.html`):** tags `og:*`, `twitter:card="summary_large_image"` e `canonical`.
- **Testes (`landingPage.test.js`):** validação de `calculateCollectorSavings` e presença/integridade dos 12 ativos de mídia (**62/62 testes passando em 10 arquivos**).

### Changed
- `DESIGN.md`: atualizado para `v2.4.0` com referências curadas, catálogo dos 12 ativos, momento `Overdrive` e checklist `/unslop`.

## [2.3.0] - 2026-12-27

### Added
- **Cascata Inteligente de Herói / Grupo Principal (`comicTaxonomy.js`, `isbnService.js`, `api/enrich-comic.js`):** 23 novos universos literários/graphic novels (`Terra-Média`, `Will Eisner`, `Sin City`, `Watchmen`, `V de Vingança`, `Maus`, `Persépolis`, `Asterix`, `Tintim`, `Mafalda`, `Calvin e Haroldo`, `Conan`, `The Walking Dead`, `Invencível`, `Juiz Dredd`, `Scott Pilgrim`, `Garfield`, `Peanuts`, `Cavaleiros do Zodíaco`, `Fullmetal Alchemist`, `Death Note`, `Vagabond`, `Junji Ito`) + fallback automático para **Autor principal formatado** (`SOBRENOME, NOME` → `Nome Sobrenome`) e **Título curto da obra** (nunca fica vazio).
- **Editoras BR expandidas:** 19 novas editoras de graphic novels (`HarperCollins`, `Quadrinhos na Cia`, `Companhia das Letras`, `Intrínseca`, `Nemo`, `Veneta`, `Zarabatana`, `L&PM`, `WMF Martins Fontes`, `Martins Fontes`, `Mino`, `Figura`, `Skript`, `Draco`, `Record`, `Rocco`, `Suma`, `Todavia`, `Globo`).
- **Auto-detecção de `One-Shot` e Encerramento Automático (`App.jsx`, `BatchIsbnModal.jsx`, `collectionImport.js`):** ISBN-10/13 sem número de volume agora vira **`One-Shot`** com toggle **"Volume Único / Coleção Encerrada"** marcado (`isCompleted: true`, `completedUntil: 1`, edição `#01` Tenho), exibindo badge e miniatura de capa também no Scanner em Lote.
- **Busca Automática de Capa no ISBN (`api/scrape-cover.js`, `api/enrich-comic.js`, `isbnService.js`):** quando o ISBN retorna sem capa, dispara automaticamente em paralelo `/api/scrape-cover` (novo `searchOpenLibraryCovers` com título limpo/traduzido e `authorMatch`) e fallback direto `HEAD covers.openlibrary.org/b/isbn/...` + `openlibrary.org/search.json`.

### Changed
- `api/scrape-cover.js`: expandido `TITLE_MAP` com graphic novels clássicas PT-BR→EN e adicionadas `quadrinhos`, `graphic`, `novel`, `unico` em `TITLE_STOP_WORDS`.
- `api/enrich-comic.js`: extração e exposição de `authors` e `pageCount` em BrasilAPI, Google Books e Open Library.
- `frontend/src/__tests__/isbnService.test.js`: 9 novos testes cobrindo *O Hobbit em quadrinhos*, *Decorum*, *Nova York: A Vida na Grande Cidade*, fallback de título curto e séries numeradas (**57/57 testes passando**).

## [2.2.1] - 2026-12-27

### Fixed
- **Motor Panini Brasil — Capas Reais via CloudFront DAM (`api/_lib/paniniGraphql.js`, `api/scrape-cover.js`):** quase todas as edições individuais retornam `panini-placeholder.png` em `image.url`; a busca agora lê `custom_attributesV2` (`cloudimage_base_image_full` e fallback `cloud_image` JSON → `https://d14d9vp3wdof84.cloudfront.net/.../-S897-f.webp`), encontrando imediatamente capas como *Capitão América E Os Vingadores #10* (`ACAPV010`), *Wolverine (2025) #10*, *O Espetacular Homem-Aranha (2025) #10* e *Batman/Superman #10*.
- **Filtro Anti-Assinatura/Kit e `matchIssueNumber`:** bloqueio explícito de assinaturas (`SUB*`, `is_subscription: "1"`) e kits (`BUNDLE*`), remoção de percentuais (`"10% Desc."`) e prazos (`"6 Meses"`), exigência de `>= 2` palavras significativas quando o título possui várias palavras (evitando *Avante, Vingadores!* confundir *Capitão América E Os Vingadores*), suporte a `Vol. 10/28` e bônus/penalidade pelo atributo estruturado `number`.
- **Bypass real de cache no recarregar (`frontend/src/services/scraper.js`, `App.jsx`):** `forceRefresh: true` (`nocache=1`) nos botões manuais de buscar/atualizar capa e alternativas, pulando `CLIENT_COVER_CACHE`, `COVER_CACHE` do servidor e hits antigos de `/catalog_editions`; timeouts ajustados (`5.5s` Panini / `10s–10.5s` cliente).

### Added
- **Enriquecimento Oficial Panini Brasil (`api/enrich-comic.js`):** novo conector `fetchPaniniMetadata` reaproveitando `queryPaniniProducts` para preencher sinopse oficial em PT-BR, ano, editora (`Panini`/`Panini Mangás`), ISBN, preço de capa e imagem oficial logo após busca exata por ISBN.
- **Testes unitários Panini CloudFront:** 4 novos cenários em `scraperAndProxy.test.js` (48/48 testes passando em 9 arquivos).

## [2.2.0] - 2026-12-27

### Added
- **Persistência Server-Side de Assinaturas (`api/_lib/firestoreAdmin.js`, `useEntitlements.js`):** cliente mínimo da Firestore REST API v1 via Service Account JWT RS256 nativo (`node:crypto`, zero `firebase-admin`), fallback gracioso sem credencial (`service-account-not-configured`) e escuta em tempo real de `/users/{uid}/entitlements/subscription`.
- **Importador Seguro JSON/CSV (`collectionImport.js`, `ImportCollectionModal.jsx`):** suporte a JSON (backup oficial ou array) e CSV RFC-4180 (BOM UTF-8, `,`/`;`, headers PT-BR/EN, round-trip completo com `exportUserCollection` e anti-formula injection), com prévia e mesclagem estritamente aditiva (nunca sobrescreve edições lidas, capas manuais ou preços existentes).
- **Scanner ISBN/ISSN em Lote (`BatchIsbnModal.jsx`):** "Modo Pilha de Gibis" com câmera contínua (`html5-qrcode`, cooldown de 2,2s), digitação rápida (`Enter`), fila editável com `AbortController` e adição em lote via mesclagem segura.
- **Vitrine Pública Opt-In LGPD & Card Social (`shareService.js`, `ShareModal.jsx`, `PublicShareView.jsx`):** link público somente leitura `/?share=<codigo>` (desligado por padrão, revogável em 1 clique, modos **Só Wishlist** e **Estante Completa sem R$**), Card PNG `1080x1350` no tema Milkfed Dark + `#FF6B00`, texto pronto para WhatsApp e integração com `BuyMissingCard`.
- **Code-Splitting Vite 8 / Rolldown:** `manualChunks` (`vendor-firebase`, `vendor-scanner`, `vendor-icons`, `vendor-react`) + `React.lazy`/`Suspense` em `App.jsx` — chunk principal `index.js` reduzido de `1,56 MB` (`451 kB` gzip) para `~289 kB` (`~71 kB` gzip), isolando `html5-qrcode` (`367 kB`) sob demanda.

### Changed
- `api/billing/webhook.js`: persiste `entitlements/subscription` em eventos válidos, valida `planId` em allowlist, compara tokens via digest SHA-256 em `timingSafeEqual` (sem vazar comprimento), retorna HTTP `503` para retry do Asaas se a escrita falhar com Service Account configurada e sanitiza logs sem PII/erro bruto.
- `api/_lib/firestoreAdmin.js`: leitura dinâmica de `projectId`, validação `UID_REGEX` interna e invalidação de `tokenCache` em HTTP `401`.
- `firestore.rules`: adicionado `/public_shares/{shareId}` (`allow get: if true`, `allow list: if false`, `hasOnly` + `hasAll` nas 8 chaves, dono obrigatório em `create`/`update`/`delete`) e endurecido `isValidCatalogEdition` exigindo `contributedBy == request.auth.uid` e `catalogId == path`.
- `frontend/src/services/billingService.js` e `PlansModal.jsx`: integração com `entitlement` real (`active`/`past_due`/`canceled`) e validação estrita de hostname `*.asaas.com` no link de pagamento.
- `frontend/src/components/DrawerMenu.jsx` e `App.jsx`: atalhos para **Importar Coleção**, **Scanner em Lote** e **Compartilhar Estante**; roteamento `?share=<codigo>`; `LegalModal` mantido estático (eliminando aviso de dynamic import).
- `documentation/GUIA_CHAVES_API.md` e `.env.example`: adicionada seção 6.1 para `FIREBASE_SERVICE_ACCOUNT_JSON`.

### Fixed
- `frontend/src/utils/collectionImport.js`: proteção anti-DoS em `parseIssueList` (limite de tokens/tamanho), validação de chave numérica `1..10000` e teto de tamanho em `issuePrices`/`issueCovers`/`issueStates` e `Object.hasOwn(HEADER_ALIASES, key)`.
- `frontend/src/services/shareService.js`: removido fallback `Math.random()` em `generateShareCode` (exige `crypto.getRandomValues`).

## [2.1.0] - 2026-12-27

### Added
- **Landing Page Comercial (`LandingPage.jsx`):** página de conversão exibida apenas para visitantes deslogados (usuários autenticados acessam direto a estante), com hero anti-AI-slop, comparação Antes/Depois, grade de recursos, planos em BRL, FAQ e rodapé institucional `Milkfed Devs && Reqs Lords`.
- **Onboarding de 30s (`OnboardingWizard.jsx`):** criação em 1 clique de séries brasileiras populares quando a coleção do usuário está vazia, com atalho para escanear ISBN.
- **PWA Offline-First (`manifest.webmanifest`, `sw.js`, `usePwaInstall.js`):** cache do shell estático (ignorando `/api/` e `/__/`), `Network-First` para HTML e botão condicional "Instalar App" no menu lateral.
- **Controle Financeiro Aditivo (`financeStats.js`, `StatsFinanceModal.jsx`):** KPIs de séries/edições/desejos/leitura e estimativa de valor do acervo em BRL (`coverPrice` e `issuePrices`, 100% aditivos e retrocompatíveis no Firestore).
- **Billing Asaas Soft-Launch (`billingService.js`, `PlansModal.jsx`, `api/billing/checkout.js`, `api/billing/webhook.js`):** planos Grátis (50 séries / 250 edições), Pro Mensal (`R$ 12,90/mês`) e Pro Anual (`R$ 119,00/ano`, 23% OFF) via Pix, Cartão ou Boleto com webhook validado em tempo constante (`timingSafeEqual`).
- **Afiliados Transparentes (`affiliateService.js`, `BuyMissingCard.jsx`):** links de busca/afiliado para Amazon BR, Panini BR (Awin) e Shopee em edições faltantes/desejadas, com aviso transparente de conformidade LGPD.
- **Guia de Chaves API (`documentation/GUIA_CHAVES_API.md`):** passo a passo com links oficiais, custos e limites gratuitos para todas as variáveis de ambiente.

### Changed
- `frontend/src/firebase.js`: adicionados `coverPrice` e `issuePrices` com helpers unificados `sanitizeCoverPrice`/`sanitizeIssuePrices` (rejeitando `""`/`null`/`boolean`, limite de 5.000 entradas) reutilizados em `sanitizeComicForFirestore` e `patchComicFields`; `exportUserCollection` atualizado para `version: '2.1.0'`.
- `api/_lib/security.js`: `verifyFirebaseIdToken` agora retorna `emailVerified`; `guardApiRequest` agora isola rate limits por `scope` para que buscas de capa em segundo plano não bloqueiem `/api/billing/checkout`.
- `api/billing/checkout.js`: escopo de rate limit dedicado (`billing:checkout`), busca de cliente Asaas priorizando `externalReference` (e `email` apenas quando `emailVerified === true`) e validação de `paymentUrl` via `isSafeHttpsUrl`.
- `api/billing/webhook.js`: rate limit próprio (`billing:webhook`) e remoção de cabeçalhos CORS (endpoint server-to-server com `X-Content-Type-Options: nosniff`).
- `frontend/src/services/billingService.js` e `.env.example`: removido e-mail pessoal hardcoded do bundle público; configuração via `VITE_FOUNDER_EMAILS`.
- `frontend/src/components/AuthScreen.jsx` e `DrawerMenu.jsx`: suporte a `initialMode`/`onBackToLanding`, atalhos de **Estatísticas & Finanças**, **Plano & Assinatura** e instalação PWA.

### Fixed
- `firestore.rules`: removidas validações residuais de `coverPrice`/`issuePrices` de `isValidCatalogEdition` (mantendo-as apenas em `isValidComic`, onde preços são privados do usuário).
- `frontend/src/components/PlansModal.jsx`: validação `https://` antes de renderizar `<a href>` do link de pagamento.
- `frontend/src/components/OnboardingWizard.jsx`: texto do botão desabilitado quando nenhuma série está selecionada (`"Selecione ao menos 1 série"`).
- `frontend/src/App.jsx`: removido `+` duplicado no botão `"Adicionar HQ"`.
- `frontend/src/__tests__/`: adicionados `affiliateService.test.js` e `billingAndFinance.test.js` (cobrindo fundador, soft-launch, cálculo BRL, webhook Asaas e isolamento de rate limit).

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

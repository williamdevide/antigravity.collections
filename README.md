<div align="center">

# 📚 HQ Collections `v2.4.0`
### *Plataforma Mobile-First & Desktop para Coleções de HQs, Mangás e Encadernados*

[![Version](https://img.shields.io/badge/version-2.4.0-FF6B00?style=for-the-badge&logo=semver&logoColor=white)](#)
[![Powered by Antigravity](https://img.shields.io/badge/Powered%20by-Google%20Antigravity-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://deepmind.google/technologies/antigravity/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.x-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.x-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Vitest](https://img.shields.io/badge/Vitest-62%20passed-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev/)

<p align="center">
  <a href="#versão-em-português-brasil"><b>Português (Brasil)</b></a> | <a href="#english-version"><b>English</b></a>
</p>

</div>

---

## 🇧🇷 Versão em Português (Brasil)

### 🎯 Visão Geral
O **HQ Collections `v2.4.0`** é uma aplicação web responsiva (mobile-first + desktop `max-w-6xl`) criada para colecionadores brasileiros de quadrinhos, mangás, encadernados, omnibus e boxes gerenciarem suas séries, edições lidas, lista de desejos, valor estimado do acervo, importação em lote, vitrine compartilhável e capas oficiais com agilidade e conformidade LGPD.

### ✨ Novidades da `v2.4.0` (Landing Page Cinematográfica & Campanha)
- **Nova Landing Page (`/unslop` + `wdk-milkfed`):** 9 seções assimétricas com **Demo Interativo clicável** (3 modos + `Editar` + 4 temas ao vivo), **Calculadora de Economia ética** (`R$ 0,33/dia • R$ 119,00/ano`), **vídeo real MP4 HD** (`549 KB`, `20,5s`), galeria de **5 screenshots reais com Lightbox (`Esc`)**, 4 fotos editoriais exclusivas, 3 personas BR, FAQ Accordion e OpenGraph (`og-cover.jpg`).
- **Dossiê Completo de Campanha:** roteiros de Reels/Shorts (15s/30s/45s), Meta/Google Ads, comunidades BR, sequência de 5 e-mails, plano 30 dias e KPIs em [`documentation/CAMPANHA_MARKETING.md`](documentation/CAMPANHA_MARKETING.md) (100% ético e LGPD).

### ✨ Novidades da `v2.3.0` (Cadastro Inteligente ISBN/ISSN)
- **Cascata de Herói / Grupo Principal:** 23 novos universos literários/graphic novels (`Terra-Média`, `Will Eisner`, `Sin City`, `Watchmen`, `Maus`, etc.) → Autor principal formatado → Título curto da obra, mais 19 novas editoras brasileiras.
- **`One-Shot` & Encerramento Automático:** ISBN-10/13 sem número de edição vira `One-Shot` com toggle **"Volume Único / Coleção Encerrada"** marcado (`isCompleted: true`, `completedUntil: 1`, `#01` Tenho), tanto no cadastro individual quanto no Scanner em Lote.
- **Capa Automática no ISBN:** busca imediata via `/api/scrape-cover` (`searchOpenLibraryCovers` com `authorMatch`) e fallback direto Open Library (`HEAD /b/isbn/...` + `search.json`).

### ✨ Novidade da `v2.2.1` (Hotfix Motor Panini Brasil)
- **Capas reais Panini via CloudFront DAM (`api/_lib/paniniGraphql.js`):** lê `custom_attributesV2` (`cloudimage_base_image_full` / `cloud_image`), bloqueia assinaturas/kits (`SUB`/`BUNDLE`) e `"10% Desc."`/`"6 Meses"`, exige `>= 2` palavras em títulos compostos, adiciona `forceRefresh`/`nocache=1` ao recarregar e integra sinopse PT-BR/ano/ISBN/preço oficiais em `/api/enrich-comic`.

### ✨ Novidades da `v2.2.0` (Fase 3 Comercial)
- **Billing Server-Side Leve (`api/_lib/firestoreAdmin.js` + `useEntitlements.js`):** webhook Asaas grava assinaturas direto no Firestore REST API via JWT RS256 nativo (zero `firebase-admin`), retry `503` em falhas transitórias e digest SHA-256 `timingSafeEqual`.
- **Importador Seguro JSON/CSV (`ImportCollectionModal.jsx`):** round-trip completo com backup oficial, prévia antes de gravar e mesclagem estritamente aditiva (preserva edições lidas, capas manuais e preços).
- **Scanner ISBN/ISSN em Lote (`BatchIsbnModal.jsx`):** "Modo Pilha de Gibis" com câmera contínua (`html5-qrcode`) e entrada rápida por teclado.
- **Vitrine Pública Opt-In LGPD (`ShareModal.jsx` + `PublicShareView.jsx`):** link `/?share=<codigo>` revogável em 1 clique (**Só Wishlist** ou **Estante Completa sem R$**), Card PNG `1080x1350` e compartilhamento no WhatsApp.
- **Performance (Code-Splitting):** `manualChunks` Vite 8/Rolldown + `React.lazy`, reduzindo `index.js` de `1,56 MB` para **`~289 kB` (`~71 kB` gzip)**.

### ✨ Recursos Consolidados da `v2.1.0` (Fase 2 Comercial)
- **Landing Page Comercial (`LandingPage.jsx`):** página de conversão para visitantes deslogados (usuários autenticados acessam direto a estante).
- **Onboarding de 30s (`OnboardingWizard.jsx`):** seleção rápida de séries brasileiras populares para novas contas vazias.
- **PWA Offline-First:** `manifest.webmanifest`, `sw.js` e instalação guiada no menu lateral.
- **Controle Financeiro (`StatsFinanceModal.jsx`):** KPIs e valor estimado em BRL (`coverPrice` e `issuePrices`, 100% retrocompatível no Firestore).
- **Billing Asaas em Soft-Launch (`PlansModal.jsx` + `/api/billing/*`):** planos Grátis, Pro Mensal (`R$ 12,90/mês`) e Pro Anual (`R$ 119,00/ano` — 23% OFF) via Pix, Cartão ou Boleto + NFS-e, com webhook validado em tempo constante e rate limit isolado por escopo.
- **Afiliados Transparentes (`BuyMissingCard.jsx`):** Amazon BR, Panini BR (Awin) e Shopee em edições faltantes/desejadas.
- **Guia de Chaves API:** passo a passo completo com links oficiais em [`documentation/GUIA_CHAVES_API.md`](documentation/GUIA_CHAVES_API.md).

### ✨ Recursos Consolidados da `v2.0.0` (Fundação Comercial)
- **Modo Editar desassociado dos 3 Modos de Visualização:** Segmented Control no header (**Lista**, **Capas**, **Grade**) e toggle independente **Editar** (sempre inicia desligado para evitar alterações acidentais).
- **Motor Panini Brasil via Magento 2 GraphQL (`/api/scrape-cover`):** contorna bloqueio Fastly HTML 403, filtra placeholders e traz capas oficiais limpas (`521x800`), além de conectores plugáveis via `.env` (**Google Books API Key**, **Mercado Livre Catalog**, **Brave Search**, **Serper.dev**, **Metron.cloud**) e proxy anti-SSRF (`/api/image-proxy`).
- **Catálogo Mestre Compartilhado (`/catalog_editions`):** reaproveita capas/metadados validados entre colecionadores sem armazenar Base64.
- **Busca ISBN-10/13 & ISSN-977 corrigida:** checksum real, suporte a add-on de 2/5 dígitos de revistas de banca BR, preservação de subtítulos (`Batman: A Piada Mortal`), timeout via `AbortController` e correção do crash de hooks no scanner de câmera.
- **4 Temas Oficiais Milkfed (`wdk-milkfed`):** `Dark`, `Grafite Titânio`, `Light` e `Bege Conforto` com contraste WCAG AAA, tipografia `Inter` + `JetBrains Mono` e `prefers-reduced-motion`.
- **Catálogo Brasileiro Expandido (retrocompatível):** `Mangá`, `Encadernado`, `Omnibus`, `Box`, `One-Shot` e editoras (`Panini`, `Panini Mangás`, `JBC`, `NewPOP`, `Mythos`, `Pipoca & Nanquim`, `DarkSide`, `Comix Zone`, `Devir`, `Conrad`, `Abril`, `MSP`, além de `Marvel`, `DC`, `Vertigo`, `Crossover`).
- **Segurança & Conformidade LGPD (Lei nº 13.709/2018):** Termos de Uso, Política de Privacidade, consentimento desmarcado no cadastro, exportação/portabilidade JSON e CSV, exclusão permanente de conta, CORS allowlist, rate limit, validação RS256 e **0 vulnerabilidades** em `npm audit --omit=dev`.
- **Qualidade Automatizada:** suíte **Vitest** (62 testes unitários em 10 arquivos), `oxlint` com 0 erros e `ErrorBoundary` global.

### 🛠️ Como Executar Localmente
```bash
# Instalar dependências
npm install
npm --prefix frontend install

# Configurar variáveis de ambiente (ver .env.example)
# frontend/.env -> VITE_FIREBASE_*
# .env          -> GOOGLE_BOOKS_API_KEY (opcional), etc.

# Rodar em desenvolvimento (frontend + middleware /api/*)
npm run dev:frontend

# Qualidade e testes
npm run lint
npm run test
npm run build
```

### 🤖 Desenvolvido com Google Antigravity
Desenvolvido com **Google Antigravity** utilizando o ecossistema **`wdk-pack`**:
- **Skills utilizadas:** `wdk-agente`, `wdk-total`, `wdk-design`, `wdk-milkfed`, `wdk-psicologia-marketing`, `wdk-qa-navegador`, `wdk-seguranca-lgpd`, `wdk-versao`, `wdk-publique`.
- **Subagentes especializados:** `wdk-auditor-seguranca`, `wdk-revisor-release`, `browser` (QA visual/funcional Desktop & Mobile) e swarm multi-agente para análise arquitetural/comercial.

---

## 🇺🇸 English Version

### 🎯 Overview
**HQ Collections `v2.4.0`** is a responsive (mobile-first + desktop `max-w-6xl`) comic book, manga, graphic novel, omnibus, and box set collection manager tailored for Brazilian collectors, built with React 19, Vite 8, Tailwind CSS, Firebase (Auth/Firestore/Storage), PWA offline support, server-side Asaas billing, JSON/CSV safe importer, batch ISBN scanner, opt-in public sharing, and code-split performance.

### ✨ Highlights in `v2.4.0` (Cinematic Landing & Campaign)
- **Redesigned Landing Page:** 9 asymmetric `/unslop` sections featuring a live **Interactive Hero Demo** (3 view modes, decoupled `Edit` toggle & live 4 Milkfed themes), ethical **Savings Calculator**, real **20.5s HD MP4 demo video (`549 KB`)**, **5 real screenshots gallery with Lightbox**, 4 bespoke editorial photographs, 3 Brazilian collector personas, FAQ accordion, and OpenGraph (`og-cover.jpg`).
- **Full Marketing Campaign Playbook:** ethical, LGPD-compliant campaign dossier (Reels/Shorts scripts, Meta/Google Ads, BR community posts, 5-email sequence, 30-day plan & KPIs) in [`documentation/CAMPANHA_MARKETING.md`](documentation/CAMPANHA_MARKETING.md).

### ✨ Highlights in `v2.3.0` (Smart ISBN/ISSN Intake)
- **Smart Spine / Hero Cascade:** 23 new literary/graphic novel universes (`Terra-Média`, `Will Eisner`, `Sin City`, `Watchmen`, `Maus`, etc.) → formatted primary author → short title fallback, plus 19 Brazilian publishers.
- **Auto `One-Shot` & Completed Toggle:** ISBN-10/13 without an issue number defaults to `One-Shot` with `isCompleted: true` and `completedUntil: 1` across both single and Batch Scanner intake.
- **Automatic Cover Lookup on ISBN:** parallel `/api/scrape-cover` (`searchOpenLibraryCovers` with `authorMatch`) and direct Open Library ISBN/search fallback.

### ✨ Hotfix `v2.2.1` (Panini Brazil CloudFront DAM)
- **Official Panini covers fixed (`api/_lib/paniniGraphql.js`):** reads `custom_attributesV2` (`cloudimage_base_image_full` / `cloud_image`) when `image.url` returns `panini-placeholder.png`, filters subscriptions/bundles (`SUB`/`BUNDLE`), adds `forceRefresh`/`nocache=1` cache bypass, and enriches official PT-BR synopsis/year/ISBN/cover price in `/api/enrich-comic`.

### ✨ Highlights in `v2.2.0` (Commercial Phase 3)
- **Server-Side Billing Persistence:** Zero-dependency Firestore REST client using native RS256 JWT (`api/_lib/firestoreAdmin.js`), SHA-256 `timingSafeEqual` webhook verification with `503` retries, and real-time `useEntitlements` hook.
- **Safe Additive JSON/CSV Importer:** RFC-4180 CSV & JSON round-trip import with preview and strict non-destructive merging (never overwrites read states, manual covers, or prices).
- **Batch ISBN/ISSN Scanner:** Continuous camera & keyboard-entry queue ("Stack Mode") powered by lazy-loaded `html5-qrcode`.
- **Opt-In Public Shelf & Social Card:** LGPD-compliant `/?share=<code>` read-only view (`wishlist` or price-free `collection`), `allow list: false`, `1080x1350` PNG card generator, and WhatsApp formatter.
- **Code-Splitting Performance:** Vite 8 / Rolldown `manualChunks` + `React.lazy`, slashing initial `index.js` from `1.56 MB` to **`~289 kB` (`~71 kB` gzip)**.

### ✨ Highlights from `v2.1.0` (Commercial Phase 2)
- **Commercial Landing Page & 30s Onboarding:** High-contrast conversion landing for signed-out visitors and 1-click Brazilian series onboarding for empty accounts.
- **PWA Offline-First:** `manifest.webmanifest`, `sw.js` shell caching (bypassing `/api/` and `/__/`), and in-app install prompt.
- **Financial Tracking:** Additive `coverPrice`/`issuePrices` fields powering BRL portfolio valuation and reading KPIs.
- **Asaas Billing (Soft-Launch) & Affiliates:** Pix/Card/Boleto recurring checkout + constant-time verified webhook (isolated rate limits), plus LGPD-transparent Amazon BR, Panini BR (Awin), and Shopee links for missing issues.
- **API Keys Guide:** Full setup instructions and official links in [`documentation/GUIA_CHAVES_API.md`](documentation/GUIA_CHAVES_API.md).

### ✨ Highlights from `v2.0.0` (Commercial Foundation)
- **Decoupled Edit Mode:** Orthogonal **Edit** toggle (always off on launch) working cleanly across all 3 display modes (**List**, **Covers**, **Grid**).
- **Panini Brazil Magento 2 GraphQL Engine:** Bypasses Fastly HTML 403 blocks with clean official cover URLs, pluggable `.env` connectors (Google Books API key, Mercado Livre Catalog, Brave Search, Serper.dev, Metron.cloud), SSRF-hardened `/api/image-proxy`, and shared `/catalog_editions`.
- **Hardened ISBN-10/13 & ISSN-977 Lookup:** Real checksum validation, magazine 2/5-digit add-on support, subtitle preservation, `AbortController` timeouts, and fixed React Hooks violations in camera scanner/profile modals.
- **4 Milkfed Official Themes:** `Dark`, `Grafite Titânio`, `Light`, and `Bege Conforto` with WCAG AAA contrast tokens, `Inter` + `JetBrains Mono`, and `prefers-reduced-motion`.
- **LGPD & Security:** Terms of Use & Privacy Policy, unchecked-by-default signup consent, JSON/CSV portability export, full account deletion, RS256 ID token verification, CORS allowlist, rate limiting, and **0 production `npm audit` vulnerabilities**.
- **Automated Testing:** Vitest unit test suite (62/62 passing), `oxlint` (0 errors), and global `ErrorBoundary`.

### 🛠️ How to Run Locally
```bash
npm install
npm --prefix frontend install
npm run dev:frontend   # Dev server + /api/* middleware
npm run lint           # oxlint (0 errors)
npm run test           # Vitest (62/62 passed)
npm run build          # Production Vite build
```

### 🤖 Powered by Google Antigravity
Built with **Google Antigravity** and the **`wdk-pack`** multi-agent workflow (`wdk-agente`, `wdk-total`, `wdk-design`, `wdk-milkfed`, `wdk-psicologia-marketing`, `wdk-qa-navegador`, `wdk-seguranca-lgpd`, `wdk-versao`, `wdk-publique`, `wdk-auditor-seguranca`, `wdk-revisor-release`).

---
*Mantido por **Milkfed Devs && Reqs Lords** — Prof. William Devidé Komel.*

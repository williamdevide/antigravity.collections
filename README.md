<div align="center">

# 📚 HQ Collections `v2.0.0`
### *Plataforma Mobile-First & Desktop para Coleções de HQs, Mangás e Encadernados*

[![Version](https://img.shields.io/badge/version-2.0.0-FF6B00?style=for-the-badge&logo=semver&logoColor=white)](#)
[![Powered by Antigravity](https://img.shields.io/badge/Powered%20by-Google%20Antigravity-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://deepmind.google/technologies/antigravity/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.x-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.x-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%26%20Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Vitest](https://img.shields.io/badge/Vitest-20%20passed-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev/)

<p align="center">
  <a href="#versão-em-português-brasil"><b>Português (Brasil)</b></a> | <a href="#english-version"><b>English</b></a>
</p>

</div>

---

## 🇧🇷 Versão em Português (Brasil)

### 🎯 Visão Geral
O **HQ Collections `v2.0.0`** é uma aplicação web responsiva (mobile-first + desktop `max-w-6xl`) criada para colecionadores brasileiros de quadrinhos, mangás, encadernados, omnibus e boxes gerenciarem suas séries, edições lidas, lista de desejos e capas oficiais com agilidade e conformidade LGPD.

### ✨ Principais Recursos da `v2.0.0` (Fundação Comercial)
- **Modo Editar desassociado dos 3 Modos de Visualização:** Segmented Control no header (**Lista**, **Capas**, **Grade**) e toggle independente **Editar** (sempre inicia desligado para evitar alterações acidentais).
- **Motor Panini Brasil via Magento 2 GraphQL (`/api/scrape-cover`):** contorna bloqueio Fastly HTML 403, filtra placeholders e traz capas oficiais limpas (`521x800`), além de conectores plugáveis via `.env` (**Google Books API Key**, **Mercado Livre Catalog**, **Brave Search**, **Serper.dev**, **Metron.cloud**) e proxy anti-SSRF (`/api/image-proxy`).
- **Catálogo Mestre Compartilhado (`/catalog_editions`):** reaproveita capas/metadados validados entre colecionadores sem armazenar Base64.
- **Busca ISBN-10/13 & ISSN-977 corrigida:** checksum real, suporte a add-on de 2/5 dígitos de revistas de banca BR, preservação de subtítulos (`Batman: A Piada Mortal`), timeout via `AbortController` e correção do crash de hooks no scanner de câmera.
- **4 Temas Oficiais Milkfed (`wdk-milkfed`):** `Dark`, `Grafite Titânio`, `Light` e `Bege Conforto` com contraste WCAG AAA, tipografia `Inter` + `JetBrains Mono` e `prefers-reduced-motion`.
- **Catálogo Brasileiro Expandido (retrocompatível):** `Mangá`, `Encadernado`, `Omnibus`, `Box`, `One-Shot` e editoras (`Panini`, `Panini Mangás`, `JBC`, `NewPOP`, `Mythos`, `Pipoca & Nanquim`, `DarkSide`, `Comix Zone`, `Devir`, `Conrad`, `Abril`, `MSP`, além de `Marvel`, `DC`, `Vertigo`, `Crossover`).
- **Segurança & Conformidade LGPD (Lei nº 13.709/2018):** Termos de Uso, Política de Privacidade, consentimento desmarcado no cadastro, exportação/portabilidade JSON e CSV, exclusão permanente de conta, CORS allowlist, rate limit, validação RS256 e **0 vulnerabilidades** em `npm audit --omit=dev`.
- **Qualidade Automatizada:** suíte **Vitest** (20 testes unitários), `oxlint` com 0 erros e `ErrorBoundary` global.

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
**HQ Collections `v2.0.0`** is a responsive (mobile-first + desktop `max-w-6xl`) comic book, manga, graphic novel, omnibus, and box set collection manager tailored for Brazilian collectors, built with React 19, Vite 8, Tailwind CSS, Firebase (Auth/Firestore/Storage), and Vercel Serverless Functions.

### ✨ Highlights in `v2.0.0` (Commercial Foundation)
- **Decoupled Edit Mode:** Orthogonal **Edit** toggle (always off on launch) working cleanly across all 3 display modes (**List**, **Covers**, **Grid**).
- **Panini Brazil Magento 2 GraphQL Engine:** Bypasses Fastly HTML 403 blocks with clean official cover URLs, pluggable `.env` connectors (Google Books API key, Mercado Livre Catalog, Brave Search, Serper.dev, Metron.cloud), SSRF-hardened `/api/image-proxy`, and shared `/catalog_editions`.
- **Hardened ISBN-10/13 & ISSN-977 Lookup:** Real checksum validation, magazine 2/5-digit add-on support, subtitle preservation, `AbortController` timeouts, and fixed React Hooks violations in camera scanner/profile modals.
- **4 Milkfed Official Themes:** `Dark`, `Grafite Titânio`, `Light`, and `Bege Conforto` with WCAG AAA contrast tokens, `Inter` + `JetBrains Mono`, and `prefers-reduced-motion`.
- **LGPD & Security:** Terms of Use & Privacy Policy, unchecked-by-default signup consent, JSON/CSV portability export, full account deletion, RS256 ID token verification, CORS allowlist, rate limiting, and **0 production `npm audit` vulnerabilities**.
- **Automated Testing:** Vitest unit test suite (20/20 passing), `oxlint` (0 errors), and global `ErrorBoundary`.

### 🛠️ How to Run Locally
```bash
npm install
npm --prefix frontend install
npm run dev:frontend   # Dev server + /api/* middleware
npm run lint           # oxlint (0 errors)
npm run test           # Vitest (20/20 passed)
npm run build          # Production Vite build
```

### 🤖 Powered by Google Antigravity
Built with **Google Antigravity** and the **`wdk-pack`** multi-agent workflow (`wdk-agente`, `wdk-total`, `wdk-design`, `wdk-milkfed`, `wdk-psicologia-marketing`, `wdk-qa-navegador`, `wdk-seguranca-lgpd`, `wdk-versao`, `wdk-publique`, `wdk-auditor-seguranca`, `wdk-revisor-release`).

---
*Mantido por **Milkfed Devs && Reqs Lords** — Prof. William Devidé Komel.*

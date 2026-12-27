# HANDOFF.md — HQ Collections

**Versão atual:** `v2.1.0` (branch `feature/v2.1-commercial-phase2`)  
**Produção:** `https://wdk-collections.vercel.app` (Projeto Vercel `prj_IeQ9T9cAqzrRGH5euAn7CzHYVHHI`)  
**Firebase:** `antigravitycollections` (`firestore.rules` publicado)  
**Restrição P0:** Preservar 100% da coleção real em `/users/{uid}/comics` (schema aditivo/retrocompatível).

## O que foi concluído na Fase 2 (`v2.1.0`)
- **Guia de chaves & `.env`:** criado [documentation/GUIA_CHAVES_API.md](documentation/GUIA_CHAVES_API.md) com links oficiais e limites; `.env.example`, `.env` e `frontend/.env` atualizados com espaços vazios sem expor segredos.
- **Aquisição & Ativação:** `LandingPage.jsx` (apenas deslogados), `OnboardingWizard.jsx` (30s, apenas `comics.length === 0`) e integração em `AuthScreen.jsx`.
- **PWA Offline-First:** `manifest.webmanifest`, `sw.js` (ignora `/api/` e `/__/`), `usePwaInstall.js` e opção "Instalar App" no `DrawerMenu.jsx`.
- **Monetização & Finanças (Soft-Launch):** `billingService.js` + `PlansModal.jsx` + `api/billing/checkout.js` + `api/billing/webhook.js` (Asaas Pix/Cartão/Boleto, sem bloquear usuários enquanto `VITE_BILLING_ENFORCE_LIMITS !== 'true'`), `affiliateService.js` + `BuyMissingCard.jsx` (Amazon BR, Panini BR/Awin, Shopee com transparência LGPD) e `financeStats.js` + `StatsFinanceModal.jsx` (`coverPrice`, `issuePrices` aditivos).
- **Hardening pós-auditoria & QA:** `coverPrice`/`issuePrices` removidos de `isValidCatalogEdition`, sanitizadores unificados em `firebase.js`, removido e-mail fundador hardcoded do bundle, `emailVerified` + `isSafeHttpsUrl` em `checkout.js`, rate limit isolado por `scope` (corrigindo HTTP 429 no checkout durante buscas de capa), webhook sem CORS e polimento UI no Onboarding/botão `"Adicionar HQ"`.

## Decisões técnicas e arquivos-chave
- `VITE_FOUNDER_EMAILS`: sem fallback hardcoded; preencher no `frontend/.env` e na Vercel antes de ativar `VITE_BILLING_ENFORCE_LIMITS="true"`.
- `api/_lib/security.js`: rate limit namespaced (`default`, `billing:checkout`, `billing:webhook`).
- `firestore.rules`: preços privados somente em `/users/{uid}/comics` (`isValidComic`).

## Próximos passos imediatos (Fase 3 / Ativação)
1. Preencher chaves opcionais no `.env`, `frontend/.env` e na Vercel seguindo `documentation/GUIA_CHAVES_API.md` (`GOOGLE_BOOKS_API_KEY`, `ASAAS_*`, `VITE_AFFILIATE_*`, `VITE_FOUNDER_EMAILS`).
2. Configurar webhook do Asaas apontando para `https://wdk-collections.vercel.app/api/billing/webhook` com `ASAAS_WEBHOOK_TOKEN`.
3. Persistir status de assinatura no Firestore via Firebase Admin SDK no webhook quando ativar cobrança real (`VITE_BILLING_ENFORCE_LIMITS="true"`).

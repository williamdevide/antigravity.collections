# HANDOFF.md — HQ Collections

**Versão atual:** `v2.2.0` (branch `feature/v2.2-commercial-phase3`)  
**Produção:** `https://wdk-collections.vercel.app` (Projeto Vercel `prj_IeQ9T9cAqzrRGH5euAn7CzHYVHHI`)  
**Firebase:** `antigravitycollections` (`firestore.rules` com `/public_shares`, `/catalog_editions` endurecido e `/entitlements` read-only)  
**Restrição P0:** Preservar 100% da coleção real em `/users/{uid}/comics` (schema estritamente aditivo/retrocompatível).

## O que foi concluído na Fase 3 (`v2.2.0`)
- **Billing server-side leve:** `api/_lib/firestoreAdmin.js` (Firestore REST API + JWT RS256 nativo, zero `firebase-admin`), `api/billing/webhook.js` (SHA-256 `timingSafeEqual`, retry `503` em falha com SA configurada, allowlist `planId`), `useEntitlements.js`, `billingService.js` e `PlansModal.jsx` (validação `*.asaas.com`).
- **Importador & Scanner em Lote:** `collectionImport.js` (JSON/CSV RFC-4180 round-trip + mesclagem aditiva segura + anti-DoS/prototype lookup), `ImportCollectionModal.jsx` e `BatchIsbnModal.jsx` ("Modo Pilha de Gibis" com `html5-qrcode` contínuo + digitação manual).
- **Vitrine Pública Opt-In LGPD & Card PNG:** `shareService.js` (sem `coverPrice`, `issuePrices`, `email` ou Base64, `crypto.getRandomValues`), `ShareModal.jsx` (`Só Wishlist` / `Estante Completa`, Card `1080x1350`, WhatsApp, revogar em 1 clique) e `PublicShareView.jsx` (`/?share=<codigo>` com `BuyMissingCard`).
- **Performance (Code-Splitting):** `manualChunks` Vite 8/Rolldown + `React.lazy`/`Suspense` em `App.jsx` — chunk principal `index.js` caiu de **1,56 MB** para **~289 kB (~71 kB gzip)**, com `html5-qrcode` (`367 kB`) isolado sob demanda.
- **Regras & Auditoria:** `firestore.rules` validado por `firestore-rules-author` (dry-run OK); `wdk-auditor-seguranca` (`APROVADO COM RESSALVAS`, 0 Críticos/Altos, 0 CVEs `npm audit`).

## Decisões técnicas e notas pós-release
- `FIREBASE_SERVICE_ACCOUNT_JSON` (opcional): espaço pronto em `.env` e passo a passo em `documentation/GUIA_CHAVES_API.md` (seção 6.1). Sem ela, o webhook segue em soft-launch seguro (`persisted: false`).
- `VITE_BILLING_ENFORCE_LIMITS="false"` mantido em soft-launch até preenchimento de `VITE_FOUNDER_EMAILS`, `ASAAS_*` e `FIREBASE_SERVICE_ACCOUNT_JSON` na Vercel.
- Próximos aprimoramentos (v2.3.0): mover vínculo de posse `ownerUid` de `/public_shares` para `/users/{uid}/shares`, deduplicação idempotente por `lastEventId`/`lastEventAt` no webhook e claim server-side no lugar de `VITE_FOUNDER_EMAILS`.

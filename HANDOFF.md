# HANDOFF.md — HQ Collections

**Versão atual:** `v2.2.1` (branch `fix/v2.2.1-panini-cloudimage`)  
**Produção:** `https://wdk-collections.vercel.app` (Projeto Vercel `prj_IeQ9T9cAqzrRGH5euAn7CzHYVHHI`)  
**Firebase:** `antigravitycollections` (`firestore.rules` com `/public_shares`, `/catalog_editions` endurecido e `/entitlements` read-only)  
**Restrição P0:** Preservar 100% da coleção real em `/users/{uid}/comics` (schema aditivo/retrocompatível).

## O que foi concluído na `v2.2.1` (Hotfix Panini Brasil)
- **Causa raiz resolvida:** edições individuais no GraphQL da Panini Brasil retornam `panini-placeholder.png` em `image.url`; a capa oficial real está em `custom_attributesV2` (`cloudimage_base_image_full` / `cloud_image` → `d14d9vp3wdof84.cloudfront.net/.../-S897-f.webp`).
- **Novo módulo `api/_lib/paniniGraphql.js`:** centraliza leitura de `custom_attributesV2`, extração CloudFront DAM, bloqueio de assinaturas/kits (`SUB`/`BUNDLE`/`is_subscription`) e query unificada reutilizada por `scrape-cover.js` e `enrich-comic.js`.
- **Ranking & match corrigidos:** remove `"10% Desc."`/`"6 Meses"`, exige `>= 2` palavras em títulos compostos, suporta `Vol. 10/28` e prioriza atributo estruturado `number` (`+350k` / `-250k`). Validado ao vivo em *Capitão América E Os Vingadores #10* (`ACAPV010`), *Wolverine #10*, *Homem-Aranha #10* e *Batman #10*.
- **Bypass de cache real:** `forceRefresh` / `nocache=1` em `scraper.js`, `api/scrape-cover.js` e `App.jsx` ao clicar em buscar/atualizar capa e alternativas; timeouts ajustados (`5.5s` / `10–10.5s`).
- **Enriquecimento Panini oficial:** `api/enrich-comic.js` agora preenche sinopse PT-BR, ano, ISBN, preço de capa e capa CloudFront da Panini Brasil.

## Próximos passos (ativação comercial / `v2.3.0`)
1. Preencher chaves opcionais em `.env`, `frontend/.env` e Vercel conforme `documentation/GUIA_CHAVES_API.md` (`FIREBASE_SERVICE_ACCOUNT_JSON`, `ASAAS_*`, `VITE_FOUNDER_EMAILS`, `GOOGLE_BOOKS_API_KEY`).
2. Backlog `v2.3.0`: mover `ownerUid` de `/public_shares` para `/users/{uid}/shares`, idempotência por `lastEventId` no webhook Asaas e claim server-side para fundadores.

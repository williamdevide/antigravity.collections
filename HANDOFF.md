# HANDOFF.md — HQ Collections

**Versão atual:** `v2.3.0` (branch `feat/v2.3.0-smart-isbn-oneshot`)  
**Produção:** `https://wdk-collections.vercel.app` (Projeto Vercel `prj_IeQ9T9cAqzrRGH5euAn7CzHYVHHI`)  
**Firebase:** `antigravitycollections` (`firestore.rules` com `/public_shares`, `/catalog_editions` endurecido e `/entitlements` read-only)  
**Restrição P0:** Preservar 100% da coleção real em `/users/{uid}/comics` (schema aditivo/retrocompatível).

## O que foi concluído na `v2.3.0` (Cadastro Inteligente ISBN/ISSN)
- **Lombada sempre preenchida (`comicTaxonomy.js`, `isbnService.js`, `enrich-comic.js`):** cascata `23 novos universos/heróis` → `Autor principal formatado` → `Título curto da obra`; +19 editoras BR de graphic novels; extração de `authors` e `pageCount`.
- **`One-Shot` + Encerramento automático (`App.jsx`, `BatchIsbnModal.jsx`, `collectionImport.js`):** ISBN-10/13 sem número de volume vira `One-Shot` com toggle **"Volume Único / Coleção Encerrada"** marcado (`isCompleted: true`, `completedUntil: 1`, `#01` Tenho), badge e miniatura no Scanner em Lote.
- **Capa automática imediata no ISBN (`scrape-cover.js`, `enrich-comic.js`, `isbnService.js`):** novo `searchOpenLibraryCovers` + `HEAD covers.openlibrary.org/b/isbn/...` + `authorMatch` (`+240k`). Validado ao vivo em *O Hobbit em quadrinhos* (`Terra-Média`), *Decorum* (`Jonathan Hickman`) e *Nova York: A Vida na Grande Cidade* (`Will Eisner`) — todos `One-Shot`, `isCompleted: true` e capa `HTTP 200`.

## Próximos passos (ativação comercial / `v2.4.0`)
1. Preencher chaves opcionais em `.env`, `frontend/.env` e Vercel conforme `documentation/GUIA_CHAVES_API.md` (`FIREBASE_SERVICE_ACCOUNT_JSON`, `ASAAS_*`, `VITE_FOUNDER_EMAILS`, `GOOGLE_BOOKS_API_KEY`).
2. Backlog técnico: mover `ownerUid` de `/public_shares` para `/users/{uid}/shares`, idempotência por `lastEventId` no webhook Asaas e claim server-side para fundadores.

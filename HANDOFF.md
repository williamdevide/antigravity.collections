# HANDOFF.md — HQ Collections

**Versão atual:** `v2.4.0` (branch `feat/v2.4.0-marketing-landing-campaign`)  
**Produção:** `https://wdk-collections.vercel.app` (Projeto Vercel `prj_IeQ9T9cAqzrRGH5euAn7CzHYVHHI`)  
**Firebase:** `antigravitycollections` (`firestore.rules` com `/public_shares`, `/catalog_editions` endurecido e `/entitlements` read-only)  
**Restrição P0:** Preservar 100% da coleção real em `/users/{uid}/comics` (schema aditivo/retrocompatível).

## O que foi concluído na `v2.4.0` (Landing Page Cinematográfica & Campanha)
- **Mídia real (`frontend/public/media/` — 12 ativos, ~1,1 MB):** 4 fotos editoriais exclusivas (`hero-editorial.webp`, 3 personas `4:3`), `og-cover.jpg` (`1200x630`), 5 screenshots reais em WebP e vídeo `demo-hq-collections.mp4` (`20,5s`, `549 KB`, H.264 `+faststart`).
- **Nova `LandingPage.jsx` (9 seções assimétricas `/unslop`):** `InteractiveHeroDemo.jsx` (3 modos + `Editar` + 4 temas Milkfed ao vivo), faixa de 13 editoras BR, Antes vs Depois + `SavingsCalculator.jsx` (`R$ 0,33/dia • R$ 119,00/ano`), `ProductShowcaseGallery.jsx` (vídeo MP4 + Lightbox `Esc`), Bento Grid, 3 personas BR, Planos Zero Lock-In, FAQ Accordion e Pico-Fim.
- **SEO & OpenGraph:** `frontend/index.html` com `og:image`, `twitter:card`, `canonical`.
- **Campanha Completa:** criado `documentation/CAMPANHA_MARKETING.md` (ética + LGPD, 3 roteiros Reels/Shorts, Meta/Google Ads, comunidades BR, 5 e-mails, plano 30 dias e KPIs) e atualizado `DESIGN.md` `v2.4.0`.

## Próximos passos (ativação comercial)
1. Preencher chaves opcionais em `.env`, `frontend/.env` e Vercel conforme `documentation/GUIA_CHAVES_API.md` (`FIREBASE_SERVICE_ACCOUNT_JSON`, `ASAAS_*`, `VITE_FOUNDER_EMAILS`, `GOOGLE_BOOKS_API_KEY`).
2. Executar o plano de 30 dias em `documentation/CAMPANHA_MARKETING.md` (Reels/Shorts, comunidades BR, Meta/Google Ads e sequência de 5 e-mails).

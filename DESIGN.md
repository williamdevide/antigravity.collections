# DESIGN.md — HQs Collections v2.4.0

## 1. Metáfora Visual & Direção de Arte
**Landing Page Cinematográfica + Catálogo Editorial de Precisão (Anti-AI-Slop)** para o **HQ Collections v2.4.0**, unindo apresentação editorial de produto para visitantes deslogados com o ambiente denso e tátil de catálogo para colecionadores ativos.

- **Referências consultadas (`wdk-design` Etapa 0.5):**
  - `godly.design` — composição cinematográfica assimétrica de Hero, ritmo vertical variado entre faixas e Bento Grid editorial (sem grade monótona de cards idênticos).
  - `linear.app` — superfícies neutras em camadas, bordas `1px` estruturais sutis, alto rigor de espaçamento e hierarquia tipográfica limpa.
  - `footer.design` — rodapé editorial minimalista com navegação direta (`Sobre`, `Privacidade (LGPD)`, `Termos de Uso`) e assinatura institucional `Milkfed Devs && Reqs Lords`.
  - `realtimecolors.com` — validação prática de contraste real nos **4 temas oficiais `wdk-milkfed`** (garantindo legibilidade tanto no `Dark`/`Grafite` quanto no `Light`/`Bege Conforto`).
  - *(Referências herdadas do app interno v2.0.0: `mobbin` para fluxos móveis densos `390px+` e expansão desktop `max-w-6xl mx-auto`).*
- **Responsividade:** Mobile-first (`390px+`) com adaptação fluida para Tablet e Desktop (`max-w-6xl mx-auto`).
- **Motion 60fps & Acessibilidade:** apenas propriedades *compositor-only* (`transform`, `opacity`, `clip-path`), tap targets `>= 40px` (`>= 44px` em CTAs principais), contraste AAA nos temas claros/escuros e respeito integral a `@media (prefers-reduced-motion: reduce)`.

## 2. Par Tipográfico (`wdk-milkfed`)
- **UI / Sans-serif:** `'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`
- **Versões / ISBN / Códigos / Preços / Numeração:** `'JetBrains Mono', 'Fira Code', Consolas, monospace`

## 3. Paleta Oficial — 4 Temas `wdk-milkfed` (Regra de Contraste Obrigatória)
> **Claros (`light`, `sepia`):** letras, objetos e ícones **fortes** (alto contraste WCAG AAA).  
> **Escuros (`dark`, `graphite`):** letras, objetos e ícones **claros** sobre fundos profundos.

| Token CSS | Dark (Padrão) | Grafite Titânio | Light (Claro) | Bege Conforto (Sépia) |
| :--- | :--- | :--- | :--- | :--- |
| `--bg-app` | `#0F1117` | `#1E232B` | `#F4F6F9` | `#F5EFEB` |
| `--bg-surface` | `#161922` | `#262C36` | `#FFFFFF` | `#FAF6F1` |
| `--bg-elevated` | `#1E222D` | `#2F3642` | `#E9ECEF` | `#EDE4DC` |
| `--bg-hover` | `#2A2F3D` | `#394250` | `#DEE2E6` | `#E3D7CB` |
| `--border-subtle` | `#2E3445` | `#3F4858` | `#CFD4DA` | `#D4C5B6` |
| `--text-primary` | `#F0F4F8` | `#F0F4F8` | `#111827` | `#2C2420` |
| `--text-secondary` | `#94A3B8` | `#CBD5E1` | `#374151` | `#5F524C` |
| `--accent` | `#FF6B00` | `#FF6B00` | `#C2410C` | `#C2410C` |
| `--accent-secondary` | `#FFE600` | `#FFE600` | `#1D4ED8` | `#B45309` |
| `--status-success` | `#00E676` | `#00E676` | `#15803D` | `#15803D` |
| `--status-danger` | `#FF3366` | `#FF3366` | `#DC2626` | `#DC2626` |

> **Overlays do Hero Cinematográfico:** o fundo editorial `/media/hero-editorial.webp` utiliza gradiente ancorado em `var(--bg-app)` para preservar contraste absoluto dos títulos e botões nos 4 temas (escuros e claros).

## 4. Momento Focal (`Overdrive`)
A v2.4.0 concentra o encanto interativo em **dois pontos focais complementares** (mantendo o restante da página calmo e editorial):

1. **Hero Vivo (`InteractiveHeroDemo.jsx`):**
   - Demonstração clicável real de **Wolverine (2025)** (`#01..#10`) com os **3 modos de visualização** (`Lista`, `Capas`, `Grade`) e o **toggle independente `Editar`** (inicia desligado por segurança contra cliques acidentais).
   - Com `Editar` ativado, tocar nas edições cicla os 4 estágios reais (`none → owned → read → wishlist → none`) atualizando o contador `X/10 adquiridas` em tempo real; com `Editar` desligado, exibe orientação discreta.
   - **Alternância ao vivo dos 4 temas `wdk-milkfed`** (`Dark`, `Grafite`, `Light`, `Bege`), aplicando `document.documentElement.setAttribute('data-theme', themeId)` em toda a Landing Page em tempo real.
2. **Showcase Real de Produto (`ProductShowcaseGallery.jsx`):**
   - **Vídeo real de demonstração** (`/media/demo-hq-collections.mp4` com `poster="/media/demo-poster.jpg"`, `muted`, `loop`, `playsInline`, `controls`, `preload="metadata"`), habilitando `autoPlay` apenas quando `prefers-reduced-motion: reduce` **não** está ativo.
   - **Galeria interativa com 5 screenshots reais** e **Lightbox em tela cheia** (fechamento via `Esc` e navegação `Anterior` / `Próxima`).

Complementando o Hero, a seção `#economia` inclui a **`SavingsCalculator.jsx`** (função pura `calculateCollectorSavings`), traduzindo em `JetBrains Mono` a economia evitável de edições repetidas contra o **Pro Anual (`R$ 119,00/ano • R$ 0,33/dia`)** com total transparência.

## 5. Catálogo Completo de Ativos (`frontend/public/media/`)

| Arquivo | Tipo | Tamanho | Papel & Onde é Usado | Conteúdo Real Verificado |
| :--- | :--- | ---: | :--- | :--- |
| `demo-hq-collections.mp4` | MP4 | 548,8 KB | Showcase principal da LP + Reels/TikTok/Shorts | Demonstração em vídeo do fluxo real do HQ Collections (Lista, Grade/Editar, Finanças R$, Compartilhar LGPD e Mobile). |
| `demo-poster.jpg` | JPG | 81,6 KB | Atributo `poster` do `<video>` | Frame inicial Dark da tela principal (`HQ Collections`, *Batman*, *Decorum*, *One Piece*, *Sandman*, *Wolverine*). |
| `hero-editorial.webp` | WebP | 115,0 KB | Fundo sutil do Hero cinematográfico (+ overlay `var(--bg-app)`) | Estante arquitetônica escura repleta de HQs/encadernados com acentos laranja e luminária de mesa minimalista. |
| `og-cover.jpg` | JPG | 106,3 KB | Meta tags OpenGraph / Twitter (`summary_large_image`) | Arte editorial horizontal da estante escura para pré-visualização social limpa (`pt_BR`). |
| `persona-banca.webp` | WebP | 103,2 KB | Card Persona 1 (`aspect-[4/3]`, `loading="lazy"`) | Colecionador consultando o celular em frente a prateleiras de quadrinhos em loja/banca. |
| `persona-manga.webp` | WebP | 75,6 KB | Card Persona 2 (`aspect-[4/3]`, `loading="lazy"`) | Estante de madeira iluminada com fileiras organizadas de mangás e boxes colecionáveis. |
| `persona-graphic-novel.webp` | WebP | 74,0 KB | Card Persona 3 (`aspect-[4/3]`, `loading="lazy"`) | Pilha de 5 encadernados capa dura revestidos em tecido sobre mesa de madeira escura. |
| `screen-lista.webp` | WebP | 28,1 KB | Galeria / Lightbox + Roteiros de vídeo | Modo `Lista` (desktop Dark) com `Editar` desligado: *Batman*, *Decorum* (`One-Shot • Concluída`), *One Piece*, *Sandman* e *Wolverine*. |
| `screen-grade.webp` | WebP | 42,2 KB | Galeria / Lightbox + Roteiros de vídeo | Modo `Grade` com `Editando` ativo (botão laranja) exibindo as 10 capas de *Batman* `#01..#10` com bordas dos estágios. |
| `screen-financas.webp` | WebP | 14,4 KB | Galeria / Lightbox + Roteiros de vídeo | Modal `Estatísticas & Finanças`: `5 Séries`, `13 Edições (54% lidas)`, `4 Desejos`, `R$ 438,80 Estimado`, barras por editora e formato. |
| `screen-compartilhar.webp` | WebP | 23,6 KB | Galeria / Lightbox + Roteiros de vídeo | Modal `Compartilhar Estante & Wishlist` (Opt-in LGPD): `Só Wishlist` vs. `Estante Completa (sem R$)`, WhatsApp, Card PNG `1080×1350` e revogação. |
| `screen-mobile.webp` | WebP | 34,9 KB | Galeria / Lightbox + Roteiros de vídeo | Visão Mobile `390px` (modo `Lista` + `Editar` independente + cards de séries), projetada para consulta rápida na banca. |

## 6. Checklist `/unslop` Aprovado (Landing Page v2.4.0)
- [x] **Zero degradês roxo/neon gratuitos:** base neutra oficial `wdk-milkfed` com um único acento principal (`--accent` laranja `#FF6B00` / `#C2410C` nos temas claros) e cores semânticas restritas a status.
- [x] **Brilho e sombras controlados:** removidos glows difusos e glassmorphism redundante; hierarquia construída por superfícies em camadas, bordas `1px` (`--border-subtle`) e contraste tipográfico.
- [x] **Zero emojis em rótulos de UI:** todos os botões, abas, badges e menus utilizam exclusivamente ícones vetoriais `Lucide` ou tipografia pura.
- [x] **Microcopy calma e específica:** sem exclamações empilhadas, sem CAIXA ALTA gritante, sem slogans genéricos — narrativa honesta e ética (*Efeito Pratfall*, zero escassez falsa, zero prova social inventada).
- [x] **Disciplina de paleta nos 4 temas:** uso consistente dos tokens CSS `--bg-app`, `--bg-surface`, `--bg-elevated`, `--border-subtle`, `--text-primary`, `--text-secondary`, `--accent` e `--status-success` em `Dark`, `Grafite`, `Light` e `Bege`.
- [x] **Espaçamento e composição assimétrica:** Hero `lg:col-span-6 / lg:col-span-6`, Bento Grid variado (quebrando a grade repetitiva de 6 cards iguais), respiro vertical claro entre as 9 seções, imagens com `aspect-[4/3]` e `loading="lazy"`, vídeo respeitando `prefers-reduced-motion` e Lightbox com `Esc`.

## 7. Assinatura & Identidade Institucional
- **Empresa:** `Milkfed Devs && Reqs Lords`
- **Idealizador:** `Professor William Devidé Komel` (`williamdevide@gmail.com`)
- **Tela "Sobre":** `AboutView.jsx` acessível no menu lateral, com badge de versão `v2.4.0`, card do idealizador, card Milkfed com modal ampliado (`Esc` para fechar), pilares e changelog.
- **Documentação de campanha vinculada:** [`documentation/CAMPANHA_MARKETING.md`](./documentation/CAMPANHA_MARKETING.md).

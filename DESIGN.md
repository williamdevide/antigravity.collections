# DESIGN.md — HQs Collections v2.0.0

## 1. Metáfora Visual & Direção de Arte
**Catálogo Editorial de Precisão (Anti-AI-Slop)** inspirado nas referências `mobbin` (fluxos de catálogo denso e mobile-first), `linear.app` (superfícies neutras com bordas `1px` sutis e hierarquia tipográfica limpa) e `realtimecolors.com` (contraste real verificado nos 4 temas oficiais `wdk-milkfed`).

- **Princípios `/unslop`:** zero degradês roxo/neon gratuitos, zero blobs `blur-3xl`, zero emojis em rótulos de UI, microcopy direta e calma, bordas `1px` estruturais em vez de glows excessivos.
- **Responsividade:** Mobile-first preservado (`390px+`) com expansão fluida no Desktop (`max-w-6xl mx-auto`, grids multi-coluna de 2 a 5 colunas).
- **Momento Focal (`Overdrive`):** Separação cristalina entre **3 Modos de Visualização** (`Lista` | `Capas` | `Grade Total`) e **Toggle Independente `Editar`**, permitindo curadoria tátil sobre minicapas 2:3 com resposta instantânea e suporte a `prefers-reduced-motion`.

## 2. Par Tipográfico (`wdk-milkfed`)
- **UI / Sans-serif:** `'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`
- **Versões / ISBN / Códigos / Numeração:** `'JetBrains Mono', 'Fira Code', Consolas, monospace`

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

## 4. Assinatura & Identidade Institucional
- **Empresa:** `Milkfed Devs && Reqs Lords`
- **Idealizador:** `Professor William Devidé Komel` (`williamdevide@gmail.com`)
- **Tela "Sobre":** `AboutView.jsx` acessível no menu lateral, com badge de versão `v2.0.0`, card do idealizador, card Milkfed com modal ampliado (`Esc` para fechar), pilares e changelog.

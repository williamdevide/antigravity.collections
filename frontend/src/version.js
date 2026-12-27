/**
 * Versão e Nome do Sistema
 * Gerenciado automaticamente pelo Agente Orquestrador sob o padrão SemVer (MAJOR.MINOR.PATCH)
 * v2.4.0: Landing Page Cinematográfica & Campanha Completa (branch feat/v2.4.0-marketing-landing-campaign):
 *          Nova Landing Page em 9 seções assimétricas (anti-AI-slop /unslop + wdk-milkfed +
 *          wdk-psicologia-marketing ético e LGPD) com demo interativo clicável (3 modos, Editar e
 *          4 temas Milkfed ao vivo), Calculadora de Economia transparente (R$ 0,33/dia • R$ 119/ano),
 *          vídeo real MP4 HD (549 KB, xfade com 5 screenshots reais), galeria com Lightbox (Esc),
 *          4 fotos editoriais exclusivas, 3 personas BR, Bento Grid, FAQ Accordion, OpenGraph
 *          (og-cover.jpg) e dossiê completo em documentation/CAMPANHA_MARKETING.md.
 * v2.3.0: Cadastro Inteligente ISBN/ISSN (branch feat/v2.3.0-smart-isbn-oneshot):
 *          Cascata inteligente de Herói/Grupo Principal (23 novos universos literários/graphic
 *          novels como Terra-Média, Will Eisner, Sin City, Watchmen, Maus -> Autor principal
 *          formatado -> Título curto da obra); 19 novas editoras BR; detecção automática de One-Shot
 *          para ISBN-10/13 sem número de volume + toggle "Volume Único / Coleção Encerrada"
 *          (isCompleted: true, completedUntil: 1, #01 Tenho) no cadastro individual e no Scanner
 *          em Lote (BatchIsbnModal); busca automática imediata de capa via /api/scrape-cover +
 *          Open Library (HEAD por ISBN + search.json por título/autor) quando o ISBN volta sem capa.
 * v2.2.1: Hotfix Motor Panini Brasil (branch fix/v2.2.1-panini-cloudimage):
 *          Extração oficial das capas em alta resolução via custom_attributesV2
 *          (cloudimage_base_image_full / cloud_image -> CloudFront d14d9vp3wdof84.cloudfront.net),
 *          resolvendo edições com panini-placeholder.png (ex.: Capitão América E Os Vingadores #10);
 *          bloqueio de assinaturas/kits (SUB/BUNDLE) e percentuais ("10% Desc.")/prazos ("6 Meses")
 *          em matchIssueNumber; correspondência por atributo estruturado `number`; bypass real de
 *          cache (forceRefresh / nocache=1) no recarregar manual; e enriquecimento oficial Panini
 *          (sinopse PT-BR, ano, ISBN, preço de capa e editora) em /api/enrich-comic.
 * v2.2.0: Fase 3 Comercial (branch feature/v2.2-commercial-phase3):
 *          Persistência server-side de assinaturas via Firestore REST API + JWT RS256 nativo
 *          (api/_lib/firestoreAdmin.js + webhook.js com retry 503 e hash SHA-256 timingSafeEqual)
 *          + hook useEntitlements.js; Importador JSON/CSV RFC-4180 round-trip com mesclagem aditiva
 *          segura (collectionImport.js + ImportCollectionModal.jsx); Scanner ISBN/ISSN em Lote
 *          "Modo Pilha de Gibis" (BatchIsbnModal.jsx); Vitrine Pública Opt-In LGPD ?share=<codigo>
 *          sem preços/email/Base64 + Card PNG 1080x1350 + WhatsApp (shareService.js, ShareModal.jsx,
 *          PublicShareView.jsx, /public_shares em firestore.rules com allow list: false);
 *          Code-splitting Vite 8 / Rolldown + React.lazy (index.js de 1,56 MB para ~289 kB).
 * v2.1.0: Fase 2 Comercial (branch feature/v2.1-commercial-phase2):
 *          Landing Page de conversão para visitantes deslogados, OnboardingWizard de 30s (para coleções
 *          vazias), PWA offline-first (manifest.webmanifest + sw.js + hook usePwaInstall),
 *          Controle Financeiro aditivo (coverPrice, issuePrices) com StatsFinanceModal,
 *          Monetização via Asaas (Pix, Cartão, Boleto + NFS-e, /api/billing/checkout e /api/billing/webhook
 *          com soft-launch sem bloquear usuários atuais) e links de afiliado transparentes (Amazon BR,
 *          Panini BR/Awin e Shopee) em BuyMissingCard; guia documentation/GUIA_CHAVES_API.md.
 *          Hardening de segurança: isolamento de rate limit por escopo, remoção de preço em
 *          isValidCatalogEdition, sanitização de preços em firebase.js, remoção de e-mail hardcoded
 *          no bundle, verificação emailVerified no checkout e webhook server-to-server sem CORS.
 * v2.0.0: Fundação Comercial HQs Collections (branch feature/v2-commercial-foundation):
 *          Modo Editar desassociado dos 3 modos de visualização (Lista, Capas, Grade) iniciando sempre
 *          desligado por segurança; novo motor Panini Brasil via Magento 2 GraphQL + /api/image-proxy
 *          anti-SSRF + /catalog_editions compartilhado + conectores plugáveis (.env) para Brave, Serper,
 *          Metron e Mercado Livre Catalog; correção integral de ISBN-10/13, ISSN-977 com add-on de 2/5
 *          dígitos, Rules of Hooks em BarcodeScannerModal/ProfileModal e sanitização estrita no Firestore
 *          100% retrocompatível com coleções reais; 4 temas oficiais Milkfed com contraste WCAG,
 *          layout responsivo desktop (max-w-6xl), taxonomia brasileira/mangás, conformidade LGPD
 *          (Termos, Privacidade, Exportação JSON/CSV e Exclusão de Conta), AboutView, Vitest (20 testes)
 *          e 0 vulnerabilidades npm audit.
 * v1.17.0: Correção definitiva e deploy das regras de segurança Firestore (firestore.rules) liberando
 *          os campos 'synopsis', 'description', 'isbn' e 'manualCovers' que estavam sendo bloqueados
 *          pela whitelist hasOnly (eliminando reversão de capas coladas/fixadas e falha ao salvar sinopse);
 *          cache autoritativo em memória no firebase.js com sanitizeComicCovers (removendo automaticamente
 *          qualquer sugestão pendente de edições já fixadas) e notificação explícita de erros de nuvem;
 *          novo endpoint brasileiro /api/enrich-comic (Universo HQ WordPress REST + Wikipédia PT-BR estrita
 *          + Bing Guia dos Quadrinhos + BrasilAPI ISBN); e reformulação do "Completar Dados Faltantes"
 *          para fluxo transparente de 2 passos (Buscar ➔ Revisar/Editar com Fonte ➔ Confirmar e Salvar).
 * v1.16.1: Visualização de capa em tela cheia (lightbox) na tela de detalhes da edição:
 *          ao clicar na capa do gibi (fixada ou pendente de aprovação), amplia a imagem em tela
 *          cheia com fundo escuro e retorna à tela de detalhes com um novo clique (ou tecla Esc).
 * v1.16.0: Blindagem total de capas coladas/fixadas (lockedIssuesRef + manualCovers + comicsRef evitando
 *          sobrescrita por snapshots em segundo plano + controle Pausar/Retomar do robô), novo motor
 *          paralelo ultra-rápido de busca de capas (Panini Brasil + Web Retrato + Fandom Top 2 + Google
 *          Books em ~1s com cache TTL e penalização severa para variantes/textless), correção completa
 *          da gravação de Sinopse e ISBN no Firestore (buildComicPayload + patchComicFields com updateDoc),
 *          Central "Completar Dados Faltantes" (individual e em lote para preencher apenas campos vazios),
 *          novo logotipo oficial vetorial Quadrinhos Neo-Pop (AppLogo + favicon SVG) e nova editora
 *          "Crossover" com gradiente tricolor em todo o catálogo, filtros e parser de voz.
 * v1.15.0: Botões duplos de controle em grade 50/50 na tela principal ('Adicionar HQ +' e 'Filtrar HQ' com ícone de funil)
 *          com áreas de inclusão e de filtros recolhidas por padrão em acordeão expansível para visão limpa do catálogo;
 *          persistência completa de sessão no localStorage do último modo de exibição (Consulta / Edição / Consulta Capa /
 *          Consulta Total) e dos filtros configurados (termo de busca, tipo, editora, status, ordenação e modo de coleção),
 *          com restauração automática na abertura do app e barra resumo informativa com botão rápido de limpar quando recolhido;
 *          e correção definitiva do bug de reabertura indesejada do Modal de Detalhes da Edição 5 a 10 segundos após
 *          confirmações sucessivas de capas, utilizando updaters funcionais seguros (setViewingIssueDetail(prev => ...))
 *          que impedem closures assíncronas obsoletas de forçar a reabertura de modais já fechados pelo usuário.
 * v1.14.0: Setas de navegação horizontal (esquerda e direita) nos carrosséis de sugestões de capas
 *          (otimizado para navegação fluida com mouse no PC no Modal de Detalhes da Edição e no Painel de Status de Capas);
 *          busca e enriquecimento automático na web de metadados da HQ (Ano de Início, Editora de Venda no Brasil,
 *          Editora Original, Herói Principal e Sinopse da Obra) tanto no Cadastro Rápido quanto no Cadastro Detalhado;
 *          novo campo dedicado de Descrição / Sinopse no modelo da HQ com visualização no Card Detalhado da Edição,
 *          no formulário de Cadastro Detalhado e no Modal de Edição da Coleção (com botão de busca assistida na web);
 *          e aprimoramento da busca de capas na internet fora da Panini (Open Library e Fandom Multi-Wiki)
 *          com consultas compostas priorizando o Título da Edição/Arco, a Editora de Venda e o Herói Principal.
 * v1.13.1: Correção de persistência do estágio 'Desejo': remoção de mesclagem recursiva ({ merge: true })
 *          no Firestore que preservava chaves excluídas em issueStates durante dessincronizações em tempo real;
 *          e correção integral da busca/escaneamento por ISBN na inclusão detalhada: mapeamento correto das
 *          propriedades do serviço (título, ano, editora Brasil, herói, capa e nº da edição), preenchimento
 *          imediato de todos os campos do formulário na tela e espera obrigatória pela confirmação do usuário.
 * v1.13.0: Módulo de Inserção de Capas Personalizadas no Card Detalhado da HQ:
 *          ao clicar na área da capa quando sem capa, abertura de Modal Grande imersivo para colar imagem
 *          a partir da área de transferência (Ctrl+V, Clipboard API, URL direta ou Drag & Drop) com
 *          pré-visualização e compressão automática via HTML5 Canvas; e novo botão dedicado 'Anexar Imagem'
 *          ao lado de 'Buscar Capa Agora' para carregar capas diretamente de arquivos locais salvos no dispositivo.
 * v1.12.0: Navegação lateral interativa no Card Detalhado da HQ: setas anterior e próxima (no cabeçalho,
 *          em botões flutuantes sobre a capa e via atalhos de teclado ⬅️ / ➡️ / Esc), permitindo percorrer
 *          todas as edições da dezena (1 a 10) independentemente de tê-las ou não; ao atingir o final da dezena,
 *          se houver lançamentos subsequentes (ex: 11 ao 20) a navegação continua na mesma HQ, caso contrário
 *          avança de forma fluida para a próxima HQ cadastrada na ordem da coleção (com retorno recíproco para a anterior).
 * v1.11.3: Refinamento dos agrupamentos 01..10 e de minisséries completas: borda azul neon vibrante
 *          (border-2 border-cyan-400 com brilho neon) idêntica à das bolinhas individuais para edições lidas,
 *          e quando todas forem desejo, agrupamento com borda pink neon (border-2 border-pink-500) e
 *          preenchimento escuro com texto rosa (bg-slate-900 text-pink-300) idêntico às bolinhas de Desejo,
 *          eliminação de interferência de sombra CSS e suporte dinâmico a avanços de dezenas por edições desejadas.
 * v1.11.2: Refinamento estético da barra de ordenação mobile: botões A-Z e Z-A compactos apenas com ícones,
 *          renomeação de 'Personagem' para 'Herói' e de 'Pessoal' para 'Usuário' com ícone dedicado e
 *          encaixe fluido em linha única em todas as resoluções de smartphone.
 * v1.11.1: Botões da busca por ISBN com exibição compacta exclusiva por ícones (Buscar e Câmera),
 *          manutenção estrita das cores originais dos 4 estágios das bolinhas (amarelo sólido para Tenho,
 *          amarelo com borda azul neon vibrante para Lido, escuro com borda pink neon para Desejo) nos
 *          agrupamentos 01..10 e de minisséries encerradas independentemente do tema do card, rolagem
 *          suave automática (smooth scroll) até o card da nova HQ cadastrada ou atualizada com animação
 *          de anel pulsante, e correção da lombada vertical (-90°) do Herói Principal no lado esquerdo
 *          do card utilizando writing-mode vertical sem corte de caracteres e espaço fixo unificado em todos os cards.
 * v1.11.0: Substituição integral de marca para 'HQ Collections', Tela de Splash animada com logotipo,
 *          slogan e barra de progresso vinculada ao carregamento completo da coleção, autenticação com
 *          persistência de sessão ('Manter usuário conectado') no login e no perfil, agrupamentos 01..10
 *          com bordas neon estilizadas (azul neon para lidos, pink neon para desejo, preenchimento âmbar
 *          para tenho), recolhimento do bloco expandido ao tocar na área da div, nova ordenação por
 *          Personagem Principal e título, faixa vertical estilizada (-90°) do Herói/Personagem no lado
 *          esquerdo de cada card, e módulo de inclusão com busca e escaneamento de código de barras (ISBN)
 *          via câmera do celular e APIs BrasilAPI / Google Books / OpenLibrary com marcação automática de Tenho.
 * v1.10.2: Endpoint Serverless Panini Brasil oficial (/api/scrape-cover), middleware de desenvolvimento
 *          no Vite (vite.config.js) com fetch Node.js direto contornando bloqueios de proxy/WAF,
 *          priorização de consulta com preenchimento em 2 dígitos ('Wolverine 01'), bônus massivo (+600k)
 *          para correspondência exata do título base da série (eliminando falsos positivos e spinoffs
 *          como 'Novíssima Wolverine' em buscas por 'Wolverine') e penalização severa (-200k) para capas
 *          variantes de revendedores (ex: 616 Comics Exclusive, Homage, etc.).
 * v1.10.1: Descoberta dinâmica e tradução automática de títulos PT-BR ➔ EN via API da Wikipédia/Wikidata,
 *          expansão massiva do catálogo DC Comics/Vertigo (A Brigada dos Encapotados / The Trenchcoat Brigade,
 *          Os Livros da Magia, Hellblazer, Sandman, etc.), busca resiliente com e sem artigos ('The', 'A', 'O')
 *          e pontuação com bônus prioritário (+500k) para candidatos com número de edição explícito correspondente.
 * v1.10.0: Quarto Modo de Visualização "Consulta Total com Capas" (appMode === 'capas_total') com
 *          botão cíclico de 4 modos no header (Consulta [Eye] ➔ Edição [Pencil] ➔ Consulta Capa [ScanEye]
 *          ➔ Consulta Total com Capas [LayoutGrid]), exibindo cada card de HQ com grade adaptativa completa
 *          de minicapas verticais na proporção 2:3 de gibi (5 colunas mobile / 10 desktop), bordas dos estágios
 *          (amarelo tenho, ciano neon já li, pink neon quero comprar, escuro não pretendo), número da edição
 *          fixado no canto inferior esquerdo de cada capa (#{format2(n)}) e seletor de cor de fundo dedicado.
 * v1.9.2: Scraper Multi-Wiki Fandom (Star Wars/Wookieepedia, Marvel, DC, Image, Dark Horse, Disney),
 *          dicionário de tradução de títulos PT-BR/EN, suporte a graphic novels/volumes únicos na edição #01
 *          e busca bibliográfica global na Open Library.
 * v1.9.1: Trava de foco estrito sem saltos de edição no carrossel de capas, cálculo realista da
 *          porcentagem de capas (% Fixadas) e indicadores visuais completos de séries alinhadas (⚡).
 * v1.9.0: Menu Hambúrguer ao tocar na marca/logo com gaveta lateral elegante, Autenticação de Usuários
 *         (Firebase Auth com Google e E-mail/Senha, persistência de login e recuperação de senha),
 *         Painel Meu Perfil com atualização de nome de exibição, alteração de senha e ação de segurança
 *         'Zerar Minha Coleção' com confirmação estrita da palavra 'ZERAR', Tela de Configurações Visuais
 *         com 5 presets prontos e seletores livres de cor para os modos Consulta, Edição e Consulta Capa,
 *         e Módulo de Entrada por Voz com Web Speech API (PT-BR), transcrição em tempo real, parser
 *         estruturado inteligente de HQs e cadastro/mesclagem instantânea no catálogo.
 * v1.8.0: Propagação inteligente de séries de capas: ao confirmar a capa de uma edição (ex: Wolverine #16),
 *         o sistema identifica automaticamente o Ano, Volume e Fonte da publicação e propaga sugestões
 *         da mesma série para todas as outras edições daquela HQ que ainda não possuem capa fixada,
 *         mantendo-as pendentes de aprovação e exibindo notificação discreta em tempo real no topo do app.
 * v1.7.0: Novo Modo Consulta Capa com botão cíclico de 3 modos no header (Consulta [Eye] ➔ Edição [Pencil]
 *         ➔ Consulta Capa [ScanEye]), exibindo galeria de cards compactos em 2 colunas com nome da HQ
 *         e número da última edição que tenho na linha 1, editora e tipo na linha 2, e capa da última edição.
 * v1.6.0: Fechamento automático do carrossel ao fixar capa oficial na edição, modal de alerta customizado
 *         com confirmação para desvincular capas e reabertura imediata do carrossel de sugestões ao desvincular.
 * v1.5.0: Carrossel integrado de alternativas e sugestões de capas na tela de detalhes da edição
 *         com carregamento automático em segundo plano e seleção imediata para aprovação.
 *         Super-otimização do scraper Panini Brasil: validação estrita do nome da HQ, suporte a
 *         edições com 'Vol. N' no título e elevação de resolução estável sem erro CDN (-S300-).
 * v1.4.0: Ao rejeitar capa na tela de status, busca por todas as ocorrências encontradas daquela
 *         HQ e número e abre carrossel expandido na própria linha para seleção tátil e botão de galeria.
 * v1.3.0: Ações em lote na tela de status de capas: botões 'Aceitar Todos' e 'Rejeitar Todos'
 *         exclusivamente para capas pendentes de aprovação.
 * v1.2.1: Ordenação cronológica estrita (lançamentos mais novos 2025/2026 / maiores volumes primeiro),
 *         filtro rigoroso por número de edição (evitando repetição de capa em edições diferentes) e
 *         fallback progressivo para edições mais antigas ao rejeitar uma capa.
 */
export const APP_NAME = 'HQ Collections';
export const APP_VERSION = '2.4.0';

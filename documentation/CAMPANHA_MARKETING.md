# Dossiê de Campanha de Marketing — HQ Collections v2.4.0

> **Metodologia:** `wdk-psicologia-marketing` (psicologia comportamental aplicada com ética estrita e conformidade **LGPD — Lei nº 13.709/2018**)  
> **Produto:** HQ Collections (`https://wdk-collections.vercel.app`) — mantido por **Milkfed Devs && Reqs Lords**  
> **Responsável / Canal LGPD:** Prof. William Devidé Komel (`williamdevide@gmail.com`)  
> **Versão-base:** `v2.4.0` (branch `feat/v2.4.0-marketing-landing-campaign`)  
> **Regra Inegociável:** **zero** *dark patterns*, **zero** escassez ou urgência falsa, **zero** prova social inventada, **zero** *confirmshaming* e transparência total em preços e links de afiliados.

---

## 1. Posicionamento & Proposta Única de Valor

### Headline Principal
> **"Pare de comprar gibi repetido. Domine toda a sua estante em 3 segundos."**

### Subtítulo de Apoio
> Controle suas séries mensais, mangás, encadernados, boxes e wishlist em uma única tela rápida — com capas oficiais brasileiras, scanner ISBN-13/ISSN-977 e valor estimado do acervo em reais.

### Triângulo de Posicionamento
1. **Aversão à Perda (econômica e prática):** cada edição duplicada na banca custa entre R$ 15 e R$ 60 — dinheiro que poderia ir para uma nova história. Evitar 5 compras repetidas de R$ 24,90 já equivale a R$ 124,50/ano, acima do Pro Anual (`R$ 119,00/ano`).
2. **Controle Absoluto (sem ruído):** 3 modos de visualização independentes (`Lista`, `Capas`, `Grade`) + toggle `Editar` que **inicia desligado** para evitar alterações acidentais no celular. Funciona offline como PWA na banca.
3. **Efeito Pratfall (honestidade que gera confiança):** *"Sem feed de rede social, sem spoilers, sem anúncios invasivos."* Admitimos claramente o que o HQ Collections **não** é — ele não disputa atenção como rede social; foi construído exclusivamente para organizar e consultar o acervo.

### Jobs to Be Done (JTBD)
- **Na banca / loja:** *"Quero bater o olho no celular em 3 segundos e ter certeza se já tenho ou li o número X antes de passar o cartão."*
- **Em casa:** *"Quero visualizar todas as minhas séries, mangás e graphic novels com capas oficiais, saber quanto falta para fechar cada arco e quanto meu acervo vale em reais."*
- **Na troca / presente:** *"Quero compartilhar só minha wishlist com amigos ou família sem expor preços pagos nem meu e-mail."*

### Diferencial Brasileiro (Gap vs. Apps Estrangeiros)
Ferramentas internacionais priorizam catálogos norte-americanos em inglês/dólar. O HQ Collections foi modelado para a realidade das bancas e livrarias do Brasil:
- **Editoras suportadas:** Panini, Panini Mangás, JBC, NewPOP, Pipoca & Nanquim, DarkSide, Devir, Comix Zone, Mythos, Conrad, Quadrinhos na Cia, HarperCollins, MSP, entre outras.
- **Formatos nativos:** Mensal, Mangá, Encadernado, Omnibus, Box e One-Shot (com auto-detecção de volume único / coleção encerrada).
- **Códigos brasileiros:** ISBN-10/13, ISSN-977 com add-on de edição, busca em lote (*Modo Pilha*) e entrada por voz em PT-BR.
- **Monetização justa e transparente:**
  - **Grátis (`R$ 0`):** até **50 séries ou 250 edições**, sem expiração e sem cartão de crédito.
  - **Pro Mensal (`R$ 12,90/mês`):** séries e edições ilimitadas, controle financeiro e cancelamento em 1 clique.
  - **Pro Anual (`R$ 119,00/ano`):** equivale a **R$ 9,92/mês** (**R$ 0,33/dia**), **23% de desconto** sobre o mensal (economia de **R$ 35,80/ano** em relação a `12 × R$ 12,90 = R$ 154,80`), cobrança via Pix, cartão ou boleto com NFS-e via Asaas.
  - **Links de afiliados transparentes (`BuyMissingCard`):** atalhos opcionais para `Amazon BR`, `Panini BR` (via Awin) e `Shopee` nas edições que faltam.

---

## 2. ICP & 3 Personas Brasileiras

### Perfil de Cliente Ideal (ICP)
Colecionadores brasileiros de 18 a 50 anos que compram quadrinhos, mangás ou graphic novels regularmente (mínimo de 2 edições/mês), possuem estante física em expansão (20 a 1.000+ edições), já tiveram dificuldade com planilhas/notas no celular ou apps em inglês, e valorizam organização rápida, privacidade e zero anúncios.

| Persona | Ativo Visual | Contexto & Perfil | Dores Reais | Objeções Comuns | Gatilhos Éticos & Oferta Ideal |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Colecionador de Mensais na Banca** (*Lucas, 27–42 anos*) | `persona-banca.webp` | Acompanha séries da Marvel, DC, Vertigo e Image nas bancas e comic shops. Compra de 4 a 12 edições por mês e às vezes acumula leitura. | Comprar número repetido na pressa; esquecer quais edições já leu vs. só adquiriu; perder tempo conferindo bloco de notas ou planilha no celular com 4G fraco. | *"Vou perder tempo digitando tudo"*; *"E se eu clicar sem querer e bagunçar?"*; *"Não quero pagar mensalidade antes de testar"*. | **Gatilhos:** Aversão à Perda (custo do gibi repetido), Efeito Dotação (`InteractiveHeroDemo`), PWA offline. **Features:** Modo `Lista` + toggle `Editar` desligado por padrão, estágios `Tenho`/`Lido`/`Desejo`, entrada por voz PT-BR. **Oferta ideal:** Entrada no **Grátis**; conversão para **Pro Anual (`R$ 119,00/ano`)** ao passar de 50 séries ou 250 edições. |
| **2. Colecionador de Mangás & Boxes** (*Camila, 18–32 anos*) | `persona-manga.webp` | Coleciona séries longas e boxes (Panini Mangás, JBC, NewPOP, Devir), alternando pré-venda online e compras em eventos/sebos. | Lacunas no meio de séries com 20–100 volumes; dificuldade para diferenciar edição comum, reimpressão e box; estourar o orçamento mensal sem perceber o total gasto. | *"App de HQ nunca tem mangá brasileiro"*; *"Não quero expor quanto gastei na minha estante"*. | **Gatilhos:** Efeito Gradiente de Meta (barra de progresso por volume), Contabilidade Mental (`R$ 0,33/dia`), Reciprocidade (wishlist compartilhável sem preços). **Features:** Scanner ISBN em lote (*Modo Pilha*), busca de capas Panini/web, `StatsFinanceModal` em R$, Vitrine Pública **opt-in** só com Wishlist (sem R$). **Oferta ideal:** **Grátis** para séries iniciais; **Pro Mensal (`R$ 12,90/mês`)** ou **Pro Anual (`R$ 119,00/ano`)** para acervos grandes + controle financeiro. |
| **3. Colecionador de Graphic Novels & One-Shots** (*Roberto, 30–50 anos*) | `persona-graphic-novel.webp` | Foca em edições definitivas, capa dura, obras autorais e volumes únicos (Pipoca & Nanquim, DarkSide, Comix Zone, Quadrinhos na Cia, HarperCollins, Mythos). | Apps focados em super-heróis ignoram autores e volumes únicos; falta de inventário confiável para seguro residencial ou herança/venda; receio de *vendor lock-in*. | *"Meu acervo é caro, não quero depender de um site que pode sumir"*; *"Não preciso de rede social nem gamificação infantil"*. | **Gatilhos:** Efeito Pratfall (estética editorial calma, sem ruído social), Aversão ao Arrependimento (**Zero Lock-In**: exportação JSON/CSV), Autoridade técnica (LGPD + isolamento por conta). **Features:** Auto-detecção de `One-Shot • Encerrada`, lombada com Autor Principal (ex.: Will Eisner, Jonathan Hickman), exportação JSON/CSV compatível com Excel, tema `Bege Conforto` / `Grafite Titânio`. **Oferta ideal:** **Pro Anual (`R$ 119,00/ano`)** pelo backup/valor estimado em R$ e NFS-e automática. |

---

## 3. Matriz de Psicologia Comportamental Aplicada na Landing Page v2.4.0

| Princípio | O que é | Por que funciona | Aplicação Concreta na Landing Page v2.4.0 | Limite Ético |
| :--- | :--- | :--- | :--- | :--- |
| **Aversão à Perda** | Perder dinheiro ou tempo dói ~2× mais do que ganhar o equivalente agrada. | Conecta o produto a um vazamento real já sofrido pelo colecionador. | Headline *"Pare de comprar gibi repetido..."*, seção `#economia` (*"O Custo Invisível do Caos"*) e `SavingsCalculator` calculando o desperdício anual evitável (`duplicatePerYear × avgPriceBRL`). | Usar apenas faixas realistas preenchidas pelo próprio usuário nos sliders; zero terrorismo emocional. |
| **Efeito Dotação / Efeito IKEA** | Valorizamos mais aquilo que já testamos ou personalizamos com as próprias mãos. | Criar micro-apego legítimo ao fluxo antes do cadastro. | `InteractiveHeroDemo` permite alternar `Lista`/`Capas`/`Grade`, ativar `Editar`, mudar estágios de *Wolverine (2025)* `#01..#10` e trocar ao vivo os 4 temas Milkfed na própria página. | Nenhuma simulação enganosa: os controles refletem exatamente o comportamento real do app. |
| **Efeito Pratfall** | Admitir um limite ou recusa deliberada aumenta credibilidade imediata. | Quebra o ceticismo contra promessas perfeitas demais de SaaS. | Micro-prova no Hero (*"Sem feed de rede social, sem spoilers, sem anúncios invasivos."*) e copy direta nos planos (*"Comece grátis e evolua só quando sua estante crescer"*). | Ser honesto sobre o que ainda está em evolução e sobre limites do plano Grátis (`50 séries / 250 edições`). |
| **Heurística da Disponibilidade** | Um exemplo concreto e visual pesa mais do que cinco adjetivos abstratos. | Facilita imaginar o uso real na banca e em casa. | Vídeo real `demo-hq-collections.mp4` + 5 screenshots reais (`screen-lista`, `screen-grade`, `screen-financas`, `screen-compartilhar`, `screen-mobile`) com Lightbox em tela cheia. | Mostrar apenas capturas autênticas do app em execução; zero mockups falsos com métricas inventadas. |
| **Lei de Hick** | Quanto mais escolhas simultâneas, maior o tempo de decisão e o abandono. | Reduz paralisia e aumenta a taxa de início do fluxo. | Acima da dobra: **1 promessa + 1 CTA principal** (`Criar minha estante grátis`) + 1 secundário discreto (`Explorar sem conta`). Apenas **3 planos** claros em `#planos`. | Não esconder o link `Entrar` nem a opção gratuita para forçar assinatura paga. |
| **Regra dos 100** | Abaixo de 100, percentuais costumam parecer maiores; acima de 100, valores absolutos costumam ter maior clareza. | Calibra o destaque econômico sem distorcer a matemática. | No **Pro Anual (`R$ 119,00/ano`, acima de R$ 100)**, destacamos **tanto** a economia absoluta (`Economize R$ 35,80/ano`) **quanto** o percentual real (`23% OFF` sobre `R$ 154,80`), evitando qualquer ambiguidade. Para o desconto relativo sobre `R$ 154,80` vs. mensal (`R$ 12,90/mês`), `23%` é exato e transparente. | Jamais inflar um "preço de lista falso" para criar desconto artificial. Base de cálculo sempre = `12 × R$ 12,90`. |
| **Contabilidade Mental** | A percepção de custo muda conforme a unidade temporal usada. | Ajuda a comparar a assinatura com um hábito cotidiano real (ex.: um café ou um gibi mensal). | `R$ 0,33/dia • R$ 119,00 cobrado anualmente` no `#planos` e na `SavingsCalculator` (e *"Menos que 1 gibi mensal"* no Pro Mensal de `R$ 12,90/mês`). | **Obrigatório:** o valor total (`R$ 119,00/ano`) e a periodicidade anual aparecem sempre em destaque junto do valor diário. |
| **Gradiente de Meta** | O esforço acelera quando percebemos progresso rumo à conclusão. | Incentiva completar o primeiro cadastro e as primeiras coleções. | Contadores visuais `X/10 adquiridas` no `InteractiveHeroDemo`, % lida no `screen-financas.webp` (`54% lidas`) e barra de uso transparente do plano Grátis dentro do app (`seriesPct`, `issuesPct`). | Sem barras de progresso falsas pré-preenchidas para simular urgência. |
| **Regra Pico-Fim** | Avaliamos uma experiência principalmente pelo pico emocional e pelo fechamento. | Deixa impressão memorável e reduz atrito no passo final. | **Pico:** trocar tema ao vivo + clicar nas edições de *Wolverine (2025)* + ver o app real no vídeo/Lightbox. **Fim:** FAQ objetivo (6 respostas) + Banner CTA final calmo + rodapé editorial Milkfed com LGPD/Zero Lock-In. | Encerrar com convite simples e livre, sem pop-up agressivo de saída (*exit-intent* bloqueador). |

### Checklist Anti-Dark-Pattern & Conformidade LGPD (Lei nº 13.709/2018)
- [x] **Zero escassez ou urgência falsa:** nenhum cronômetro fake, nenhuma mensagem de *"restam X vagas"* sem lastro real.
- [x] **Zero *confirmshaming*:** nenhum botão de recusa humilhante (ex.: *"Não, prefiro continuar perdendo dinheiro"*). Alternativas são neutras (`Explorar sem conta`, `Começar grátis`).
- [x] **Consentimento livre e inequívoco (Art. 7º e 8º):** nenhuma caixa pré-marcada para e-mail marketing, cookies não essenciais ou cobrança automática.
- [x] **Transparência total de preços e cancelamento:** valor total cobrado, periodicidade, meios de pagamento (Pix, cartão, boleto via Asaas) e cancelamento em 1 clique visíveis antes da assinatura.
- [x] **Zero prova social fabricada:** nenhum depoimento fictício, nota de estrelas falsa ou contagem de usuários inventada.
- [x] **Direitos do Titular (Art. 18 LGPD):** exportação integral da coleção em JSON/CSV, correção de dados, exclusão definitiva da conta em 1 clique e vitrine pública **estritamente opt-in** (sem preços em R$, sem e-mail, sem Base64).
- [x] **Transparência de câmera/voz:** explicitar que o scanner ISBN/ISSN processa imagem localmente no navegador e que o microfone só ativa sob ação manual do usuário.
- [x] **Transparência em links de afiliado:** informar claramente quando botões para `Amazon BR`, `Panini BR` (Awin) ou `Shopee` podem gerar comissão sem custo extra ao usuário.
- [x] **Canal de contato e descadastro:** `williamdevide@gmail.com` acessível no rodapé, no `LegalModal` e em todo e-mail de campanha.

---

## 4. Roteiros Prontos de Vídeo Curto (Reels / TikTok / YouTube Shorts)

> **Padrão técnico:** formato vertical `9:16` (`1080×1920`), legendas queimadas grandes em alto contraste (fonte sans limpa + destaques laranja `#FF6B00` ou amarelo `#FFE600`), sem *watermark* de terceiros e **1 único CTA simples** no final. Os ativos listados abaixo vêm diretamente de `frontend/public/media/`.

### Roteiro 1 — 15s (Rápido / Topo de Funil — *Dor Direta na Banca*)
- **Objetivo:** CTR para a Landing Page / salvar para lembrar na próxima ida à banca.
- **Gancho (0–2s):** *"Você já comprou o mesmo gibi duas vezes?"*
- **Áudio sugerido:** batida lo-fi ou instrumental boom-bap seca (sem letra para não competir com a narração), corte seco com efeito sutil de *click/page flip* nos cortes.

| Tempo | Visual / Ativo Real (`frontend/public/media/`) | Texto em Tela (overlay) | Narração |
| :--- | :--- | :--- | :--- |
| **0–2s** | Close com zoom suave em `screen-mobile.webp` (foco nas bolinhas `01..05` de Batman/One Piece). | **"Já comprou gibi repetido?"** | "Você já chegou em casa e percebeu que comprou o mesmo gibi duas vezes?" |
| **2–6s** | Corte para trecho de `demo-hq-collections.mp4` mostrando a alternância rápida no catálogo. | **"3 segundos na banca"** | "Em três segundos no celular você vê o que já tem, o que já leu e o que falta." |
| **6–11s** | Split vertical limpo ou transição rápida `screen-lista.webp` → `screen-grade.webp` (destacando capas `#01..#10` e `Editar` ativo). | **"Tenho • Lido • Desejo"** | "Funciona em lista ou grade de capas — e o botão Editar fica travado contra clique acidental." |
| **11–15s** | `screen-mobile.webp` + selo discreto `"Grátis até 50 séries"`. | **"Grátis até 50 séries • Link na bio"** | "Grátis até cinquenta séries, sem cartão. Testa no link da bio." |

- **CTA único:** *"Link na bio para criar sua estante grátis."*

---

### Roteiro 2 — 30s (Demonstração Real — *Feito para o Brasil*)
- **Objetivo:** Prova visual de utilidade real (Heurística da Disponibilidade + Efeito Pratfall).
- **Gancho (0–2s):** *"Por que app gringo de HQ falha no Brasil?"*
- **Áudio sugerido:** trilha instrumental synth-editorial discreta (110 BPM), volume em `-18 LUFS` sob voz limpa.

| Tempo | Visual / Ativo Real (`frontend/public/media/`) | Texto em Tela (overlay) | Narração |
| :--- | :--- | :--- | :--- |
| **0–2s** | `screen-lista.webp` em zoom out rápido destacando `Panini Mangás`, `DC`, `Vertigo`, `Image`, `Marvel`. | **"App gringo não conhece a banca BR"** | "App em inglês nunca acerta sua mensal da banca nem seus mangás brasileiros." |
| **2–8s** | `demo-hq-collections.mp4` (início) + overlay sutil com nomes `Panini • JBC • NewPOP • Pipoca & Nanquim`. | **"Capas oficiais + editoras BR"** | "O HQ Collections foi feito para o Brasil: Panini, JBC, NewPOP, Pipoca e Nanquim, DarkSide, Mythos e mais." |
| **8–15s** | `screen-grade.webp` com pan lateral nas 10 capas de *Batman* e badge `Editando`. | **"Lista, Capas e Grade + Editar separado"** | "Você escolhe Lista, Capas ou Grade — e ativa o Editar só quando quiser mexer nas edições." |
| **15–22s** | `screen-financas.webp` destacando o card `R$ 438,80 Estimado` e `54% lidas`, seguido de corte rápido para `screen-lista.webp` (foco em *Decorum • One-Shot • Concluída*). | **"One-Shot • Valor estimado em R$"** | "One-shot entra marcada como concluída, e o painel mostra quanto você já leu e o valor estimado em reais." |
| **22–26s** | `screen-compartilhar.webp` destacando `Só Wishlist (Presentes/Trocas)` e `Privacidade LGPD`. | **"Sem feed • Sem spoilers • Sem anúncios"** | "Sem feed social, sem spoilers e com exportação livre em JSON e CSV." |
| **26–30s** | `screen-mobile.webp` centralizado com fundo escuro `#0F1117` e URL limpa. | **"Teste grátis sem criar conta"** | "Dá para explorar sem nem criar conta. Acessa o link da bio." |

- **CTA único:** *"Explora a demo grátis no link da bio."*

---

### Roteiro 3 — 45s (Contabilidade Mental + LGPD — *Conversão / Meios de Funil*)
- **Objetivo:** Quebrar objeção de preço e *lock-in*, incentivando salvar e testar o app.
- **Gancho (0–2s):** *"5 gibis repetidos pagam o ano inteiro."*
- **Áudio sugerido:** trilha calma, minimalista e ritmada; pausas curtas de 0,3s antes dos números.

| Tempo | Visual / Ativo Real (`frontend/public/media/`) | Texto em Tela (overlay) | Narração |
| :--- | :--- | :--- | :--- |
| **0–2s** | Fundo escuro `#0F1117` + texto limpo `5 × R$ 24,90 = R$ 124,50`, corte rápido para `screen-mobile.webp`. | **"5 gibis repetidos = R$ 124,50"** | "Se você comprar só cinco edições repetidas de vinte e cinco reais no ano, já perdeu cento e vinte e quatro reais e cinquenta." |
| **2–10s** | `screen-lista.webp` com destaque nas bolinhas amarelas (`Tenho`), ciano (`Lido`) e pink (`Desejo`). | **"Antes de pagar: 3 segundos"** | "Com o HQ Collections no celular você confere antes de pagar: amarelo eu tenho, borda ciano já li, borda rosa quero comprar." |
| **10–19s** | `demo-hq-collections.mp4` + recorte de `screen-grade.webp` (capas em grade `#01..#10`). | **"Visual de estante real no bolso"** | "Ele organiza mensais, mangás, boxes e graphic novels — inclusive com busca de capas oficiais brasileiras." |
| **19–28s** | `screen-financas.webp` (zoom nos 4 cards: `Séries`, `Edições`, `Desejos`, `R$ Estimado`). | **"Wishlist + Valor do Acervo (R$)"** | "Na aba de finanças você vê o valor estimado da coleção e a lista exata de desejos para não estourar o mês." |
| **28–36s** | `screen-compartilhar.webp` destacando `Card PNG (1080x1350)` e aviso LGPD. | **"Compartilhe só a wishlist (sem R$)"** | "Quer mandar lista de presentes? Gera link ou card PNG só da wishlist, sem expor preço nem e-mail — e pode revogar em um clique." |
| **36–41s** | Quadro limpo com comparação transparente: `Grátis: R$ 0 (50 séries)` | `Pro Anual: R$ 119,00/ano (R$ 0,33/dia)`. | **"Grátis até 50 séries • Pro: R$ 119/ano"** | "Até cinquenta séries ou duzentas e cinquenta edições é grátis para sempre. No Pro Anual sai por cento e dezenove reais no ano — trinta e três centavos por dia." |
| **41–45s** | `screen-mobile.webp` + texto de encerramento. | **"Salve pra próxima ida à banca"** | "Salva esse vídeo e testa grátis no link da bio." |

- **CTA único:** *"Salva esse vídeo e cria sua estante grátis no link da bio."*

---

## 5. Campanha de Mídia Paga

### 5.1 Meta Ads (Instagram & Facebook) — 3 Conjuntos / Ângulos

> **Estrutura recomendada:** 1 campanha de **Tráfego/Cadastros (Conversions → `CompleteRegistration` ou `ViewContent` enquanto aquece pixel)** com orçamento distribuído em 3 conjuntos de anúncio para teste A/B de ângulo (sem misturar públicos). **Nunca** ativar *Advantage+ Creative* para gerar textos exagerados fora do filtro ético.

#### Conjunto 1 — Ângulo: Aversão à Perda (Gibi Repetido na Banca)
- **Ativo recomendado:** Vídeo `demo-hq-collections.mp4` (corte 15s vertical) ou imagem `screen-mobile.webp`.
- **Público / Interesses BR:** Brasil, 18–50 anos, Português. Interesses: *Histórias em quadrinhos*, *Batman*, *Homem-Aranha*, *X-Men*, *Marvel Comics*, *DC Comics*, *Panini*, *Graphic novel*.
- **Exclusões:** visitantes que já finalizaram cadastro (`CompleteRegistration` últimos 180 dias); interesses genéricos de jogos mobile infantis sem relação com leitura.
- **Primary Text:**
  > Já chegou da banca e percebeu que tinha aquela edição na estante?
  >
  > O HQ Collections mostra em 3 segundos o que você **tem**, **já leu** e **quer comprar** — direto no celular, mesmo com sinal fraco.
  >
  > Sem feed de rede social, sem spoilers e sem anúncios invasivos. Grátis até 50 séries ou 250 edições (sem cartão).
- **Headline:** `Pare de comprar gibi repetido`
- **Descrição:** `Grátis até 50 séries • Feito para o Brasil`
- **Botão CTA nativo:** `Saiba mais`

#### Conjunto 2 — Ângulo: Organização Visual (Mangás, Boxes & Editoras BR)
- **Ativo recomendado:** Carrossel de 4 quadros (`screen-lista.webp` → `screen-grade.webp` → `persona-manga.webp` → `screen-compartilhar.webp`).
- **Público / Interesses BR:** Brasil, 18–35 anos, Português. Interesses: *Mangá*, *One Piece*, *Naruto*, *Berserk*, *JBC*, *NewPOP*, *Colecionismo*, *Leitura*.
- **Exclusões:** `CompleteRegistration` últimos 180 dias; compradores recentes já convertidos.
- **Primary Text:**
  > Apps em inglês ignoram sua coleção brasileira.
  >
  > Organize séries da Panini Mangás, JBC, NewPOP, Devir, Pipoca & Nanquim e DarkSide em um só lugar — com scanner ISBN em lote, capas oficiais e lista de desejos compartilhável **sem expor preços em R$**.
  >
  > Explore direto no navegador antes mesmo de criar conta.
- **Headline:** `Sua estante de mangás e HQs em 1 toque`
- **Descrição:** `Scanner ISBN + Capas BR + Backup CSV`
- **Botão CTA nativo:** `Testar agora` *(ou `Saiba mais` se indisponível na conta)*

#### Conjunto 3 — Ângulo: Controle Financeiro & Zero Lock-In (Graphic Novels / Adulto)
- **Ativo recomendado:** Imagem estática editorial (`hero-editorial.webp` ou `persona-graphic-novel.webp` + overlay limpo `screen-financas.webp`).
- **Público / Interesses BR:** Brasil, 28–55 anos, Português. Interesses: *Graphic novel*, *Sandman*, *Watchmen*, *Quadrinhos independentes*, *Literatura*, *Livros capa dura*, *Companhia das Letras*.
- **Exclusões:** `CompleteRegistration` últimos 180 dias.
- **Primary Text:**
  > Seu acervo levou anos para ser construído. Ele merece um catálogo limpo — não uma planilha quebrada.
  >
  > Registre preços de capa, acompanhe o valor estimado em reais e mantenha backup total em **JSON ou CSV** a qualquer momento (seus dados nunca ficam presos).
  >
  > Grátis até 50 séries. Pro Anual por **R$ 119,00/ano** (equivale a R$ 0,33/dia) quando sua coleção crescer.
- **Headline:** `Controle e valor real do seu acervo`
- **Descrição:** `LGPD de verdade • Exporte em JSON/CSV`
- **Botão CTA nativo:** `Saiba mais`

---

### 5.2 Google Search Ads — 2 Grupos de Anúncios

> **Limites oficiais respeitados:** Títulos `<= 30` caracteres • Descrições `<= 90` caracteres.  
> **Estratégia inicial:** lances de *Maximizar Cliques* (com teto de CPC manual para controle de caixa) → migrar para *Maximizar Conversões* após 30+ cadastros válidos no período.

#### Grupo 1 — Organização de HQs, Gibis & Quadrinhos
- **URL final:** `https://wdk-collections.vercel.app/?utm_source=google&utm_medium=cpc&utm_campaign=search_hqs_br`
- **Palavras-chave (Exatas `[ ]` e Frase `" "`):**
  - `[app organizar colecao hq]`
  - `[organizador de quadrinhos]`
  - `[app controle de gibis]`
  - `[catalogo de quadrinhos]`
  - `"organizar colecao de hqs"`
  - `"controlar colecao de gibis"`
  - `"app para catalogar quadrinhos"`
  - `"planilha colecao quadrinhos"`
- **Títulos (RSA — todos ≤ 30 chars):**
  1. `Organize sua estante de HQs` *(27)*
  2. `Chega de gibi repetido` *(22)*
  3. `HQ Collections — Grátis` *(23)*
  4. `Controle séries e wishlist` *(26)*
  5. `Capas oficiais da Panini BR` *(27)*
  6. `Feito para colecionador BR` *(26)*
  7. `Scanner ISBN-13 e ISSN-977` *(26)*
  8. `3 modos: Lista, Capas e Grade` *(29)*
  9. `Backup em JSON e CSV livre` *(26)*
  10. `Até 50 séries sem pagar nada` *(28)*
- **Descrições (RSA — todas ≤ 90 chars):**
  1. `Pare de comprar gibi repetido na banca. Veja o que tem, leu e quer em 3 segundos.` *(81)*
  2. `Capas oficiais brasileiras, scanner de código de barras e valor estimado em R$.` *(79)*
  3. `Comece grátis até 50 séries ou 250 edições. Sem cartão e sem anúncios invasivos.` *(80)*
  4. `Funciona no celular na banca (PWA offline) e no desktop. Dados sob controle LGPD.` *(81)*

#### Grupo 2 — Mangás, Scanner ISBN & Alternativa em Português
- **URL final:** `https://wdk-collections.vercel.app/?utm_source=google&utm_medium=cpc&utm_campaign=search_mangas_br`
- **Palavras-chave (Exatas `[ ]` e Frase `" "`):**
  - `[app organizar mangas]`
  - `[catalogar colecao de mangas]`
  - `[scanner isbn quadrinhos]`
  - `[alternativa clz comics brasil]`
  - `"organizador de mangas portugues"`
  - `"controle colecao mangas"`
  - `"app colecao encadernados"`
  - `"guia dos quadrinhos app"`
- **Títulos (RSA — todos ≤ 30 chars):**
  1. `Organizador de Mangás BR` *(24)*
  2. `Panini, JBC, NewPOP e mais` *(26)*
  3. `Scanner de código de barras` *(27)*
  4. `Cadastre boxes e one-shots` *(26)*
  5. `Controle valor do seu acervo` *(28)*
  6. `Vitrine pública sem exibir R$` *(29)*
  7. `Sem feed ou spoilers no app` *(27)*
  8. `Exporte sua coleção em CSV` *(26)*
  9. `Alternativa BR em português` *(27)*
  10. `Pro Anual por R$ 119,00/ano` *(27)*
- **Descrições (RSA — todas ≤ 90 chars):**
  1. `Cataloge mangás, boxes e graphic novels da Panini, JBC, NewPOP, Pipoca & Nanquim.` *(81)*
  2. `Escaneie ISBN-13 e ISSN-977 em lote direto pelo celular. Auto-detecção de One-Shot.` *(83)*
  3. `Acompanhe gastos em reais e wishlist pronta para compras. Exporte tudo em JSON/CSV.` *(83)*
  4. `Grátis até 50 séries. Pro Anual R$ 119,00/ano (equivale a R$ 0,33/dia). Sem fidelidade.` *(87)*

#### Lista de Palavras-Chave Negativas (Compartilhada nos 2 Grupos)
```text
ler online
download pdf
cbr
cbz
torrent
gratis ler
scan
mangas online
anime assistir
pirata
ebook gratis
vaga emprego
sebo comprar lote
aluguel
```

---

## 6. Campanha Orgânica em Comunidades Brasileiras (Sem Spam)

> **Princípio de etiqueta:** só publique em grupos/servidores onde autopromoção de projetos da comunidade é permitida ou após pedir permissão a um administrador. Fale como criador/colecionador pedindo feedback real (**Reciprocidade + Efeito Pratfall**).

### 6.1 Grupos de WhatsApp / Telegram (HQs & Mangás)
```text
Pessoal, pedi permissão aos admins pra compartilhar um projeto que nasceu de um problema real meu na banca: comprar gibi repetido porque planilha no celular é horrível de abrir com 4G ruim.

Fiz o HQ Collections (roda no navegador/PWA):
- 3 modos: Lista, Capas e Grade (e botão Editar separado pra não clicar sem querer)
- Busca capas oficiais BR (Panini, JBC, NewPOP, Pipoca & Nanquim, DarkSide, Mythos...)
- Scanner ISBN/ISSN, inclusive em lote
- Grátis até 50 séries ou 250 edições e sem anúncios / sem feed social

Dá pra testar sem nem criar conta: https://wdk-collections.vercel.app

Se alguém testar, me diz sinceramente o que ainda falta pra ficar melhor pra sua coleção!
```

### 6.2 Servidores Discord (Quadrinhos / Mangás / Colecionismo)
```markdown
**[Projeto da Comunidade] HQ Collections — organizador de estante feito pro Brasil**

Salve! Desenvolvi uma ferramenta pra parar de depender de planilha e app gringo que não reconhece mensal da Panini nem mangá da JBC/NewPOP.

O que já funciona na v2.4.0:
- Modos **Lista**, **Capas** e **Grade Total** + botão **Editar** independente (começa travado)
- Scanner **ISBN-13 / ISSN-977** (inclusive em lote) + detecção automática de **One-Shot**
- Controle de valor estimado em **R$** e wishlist compartilhável (**opt-in**, sem exibir preço nem e-mail)
- Backup livre em **JSON/CSV** e **4 temas** com contraste real (Dark, Grafite, Light, Bege)

Não é rede social e não tem anúncio. Plano grátis cobre até **50 séries / 250 edições** (e dá pra explorar sem login).
Link: https://wdk-collections.vercel.app

Feedback honesto (principalmente bugs ou editoras que faltaram) é muito bem-vindo!
```

### 6.3 Reddit — `r/Quadrinhos`
**Título sugerido:** *Fiz um organizador gratuito de HQs e mangás focado no mercado brasileiro (cansado de planilha e app gringo) — feedback?*

```markdown
Oi, pessoal! Como colecionador, eu vivia alternando entre planilha no Drive e apps em inglês que raramente acham mensal da Panini ou encadernado BR. Acabei desenvolvendo o **HQ Collections** pra resolver o meu próprio fluxo na banca e resolvi abrir pra comunidade testar.

**O que tentei fazer diferente:**
- **Sem ruído:** não tem feed, curtida, spoiler nem anúncio invasivo. É só catálogo.
- **Editar travado por padrão:** você pode olhar a estante em Lista, Capas ou Grade sem esbarrar e marcar uma edição errada.
- **Foco BR:** Panini, Panini Mangás, JBC, NewPOP, Pipoca & Nanquim, DarkSide, Comix Zone, Devir, Mythos, Quadrinhos na Cia, HarperCollins, MSP, etc.
- **Scanner ISBN-13 / ISSN-977** (lote inclusive) e auto-detecção de volume único (One-Shot).
- **Sem lock-in (LGPD):** exporta tudo em JSON/CSV e exclui a conta em 1 clique.

**Limites honestos (Pra deixar claro antes de clicarem):**
- Plano grátis comporta até 50 séries ou 250 edições (se crescer mais, existe o Pro opcional — R$ 12,90/mês ou R$ 119,00/ano).
- Capas de edições muito antigas ou raras ainda podem precisar de ajuste manual (mas dá pra colar imagem/anexar).

Se quiserem testar (funciona inclusive em modo visitante sem conta): https://wdk-collections.vercel.app

Qual recurso vocês sentem mais falta em catálogos de quadrinhos no Brasil?
```

### 6.4 Proposta de Parceria — Canais YouTube de HQs / Mangás
**Assunto do e-mail / DM:** `Acesso Pro Fundador (sem obrigação de elogio) — HQ Collections`

```text
Olá, [Nome do Criador]!

Acompanho os vídeos de [unboxing / compras do mês / guia de leitura] do canal — especialmente [mencionar 1 vídeo real recente, sem elogio genérico].

Sou o William, criador do HQ Collections (um organizador de estantes de HQs e mangás feito pro Brasil, com capas da Panini/JBC/NewPOP, scanner ISBN em lote e wishlist compartilhável sem expor preços).

Quero te oferecer uma conta **Pro Fundador** gratuita (vitalícia) para você testar no dia a dia. Sem roteiro pronto e sem obrigação de citar no canal — se achar útil e quiser mostrar numa recomendação ou live de organização de estante, podemos combinar um link com UTM própria (e transparência total se houver afiliação ou apoio).

Faz sentido eu liberar o acesso pra você conhecer?

Link pra dar uma olhada sem criar conta: https://wdk-collections.vercel.app

Abraço,
Prof. William Devidé Komel
Milkfed Devs && Reqs Lords | williamdevide@gmail.com
```

---

## 7. Sequência de 5 E-mails de Onboarding & Conversão Free → Pro

> **Regras LGPD aplicadas em TODOS os e-mails:** envio **apenas** para usuários que deram opt-in explícito para comunicações de produto/onboarding (ou transacionais quando cabível); **1 único CTA principal**; linguagem calma e direta; link de descadastro visível em 1 clique no rodapé.

**Rodapé padrão LGPD (obrigatório nos 5 e-mails):**
```text
---
Você está recebendo este e-mail porque autorizou novidades e dicas de uso ao criar sua conta no HQ Collections (Milkfed Devs && Reqs Lords).
Não quer mais receber esta sequência? Descadastre-se em 1 clique: {{unsubscribe_url}}
Dúvidas ou direitos LGPD (Lei nº 13.709/2018): williamdevide@gmail.com
```

### E-mail 1 — Dia 0 (Boas-vindas + Vitória Rápida em 60s)
- **Gatilho:** imediatamente após criação de conta (com opt-in).
- **Princípio:** Energia de Ativação + Efeito IKEA.
- **Assunto:** `Sua estante está pronta — cadastre a 1ª série em 30 segundos`
- **Pré-header:** `Dica rápida: comece pelas séries que você mais compra na banca.`
- **Corpo:**
  > Olá, {{first_name}}!
  >
  > Sua conta no **HQ Collections** está criada. Para não deixar o app vazio, a melhor estratégia é simples: comece apenas pelas **3 séries que você está colecionando agora** (ou pelas últimas que chegaram da livraria).
  >
  > No painel você pode usar:
  > - **Busca por ISBN / ISSN** (ou código de barras pela câmera, processado localmente no celular)
  > - **Entrada por voz em português** para adiantar rapidamente
  > - **Botão Editar separado:** pode navegar por Lista, Capas e Grade sem medo de alterar uma edição sem querer
  >
  > Qual vai ser a primeira série na sua estante?
- **CTA único:** `[ Cadastrar minha 1ª série ]` → `https://wdk-collections.vercel.app/?utm_source=email&utm_campaign=onboarding_d0`

### E-mail 2 — Dia 2 (Uso na Banca + Modo Offline PWA)
- **Gatilho:** 48h após cadastro (para quem ainda tem poucas edições ou quer usar no celular).
- **Princípio:** Heurística da Disponibilidade + Viés do Presente.
- **Assunto:** `Antes da próxima ida à banca: instale na tela inicial`
- **Pré-header:** `Rápido mesmo com 4G fraco — e você nunca perde tempo conferindo planilhas.`
- **Corpo:**
  > Olá, {{first_name}}!
  >
  > Um dos momentos mais chatos de colecionar é ficar na frente da prateleira tentando lembrar se você já comprou a edição `#07` — com o sinal do celular falhando.
  >
  > O **HQ Collections** funciona como aplicativo instalável (**PWA offline-first**):
  > - No Android (Chrome): toque no menu **⋮** → *Instalar aplicativo*
  > - No iPhone (Safari): toque em **Compartilhar** → *Adicionar à Tela de Início*
  >
  > Na próxima compra, é só bater o olho nas bolinhas: amarelo (**Tenho**), borda ciano (**Lido**) e borda rosa (**Desejo**).
- **CTA único:** `[ Abrir minha estante no celular ]` → `https://wdk-collections.vercel.app/?utm_source=email&utm_campaign=onboarding_d2`

### E-mail 3 — Dia 5 (Valor Escondido: Finanças em R$ + Wishlist sem Preços)
- **Gatilho:** 5 dias após cadastro.
- **Princípio:** Gradiente de Meta + Reciprocidade.
- **Assunto:** `Você sabe quanto já investiu (e o que falta fechar)?`
- **Pré-header:** `Veja o resumo em reais e gere sua wishlist compartilhável sem expor valores.`
- **Corpo:**
  > Olá, {{first_name}}!
  >
  > Depois que você registra algumas séries, dois recursos deixam o HQ Collections ainda mais útil no dia a dia:
  >
  > 1. **Estatísticas & Finanças (R$):** mostra seu percentual de leitura, distribuição por editora/formato e o valor estimado das edições precificadas.
  > 2. **Vitrine Pública Opt-In:** quer mandar sua **lista de desejos** para amigos, grupo de troca ou família? Gere um link ou **Card PNG (1080×1350)** só com a wishlist — **sem preços em reais, sem seu e-mail e revogável em 1 clique**.
  >
  > Dica extra: já tem coleção em planilha? Use o **Importador JSON/CSV** com mesclagem segura.
- **CTA único:** `[ Ver resumo da minha coleção ]` → `https://wdk-collections.vercel.app/?utm_source=email&utm_campaign=onboarding_d5`

### E-mail 4 — Dia 10 (Efeito Pratfall + Zero Lock-In + Convite Transparente ao Pro)
- **Gatilho:** 10 dias após cadastro (especialmente usuários acima de 20 séries ou 80 edições).
- **Princípio:** Efeito Pratfall + Contabilidade Mental (`R$ 0,33/dia • R$ 119,00/ano`) + Regra dos 100.
- **Assunto:** `Quando o plano Grátis deixa de ser suficiente (transparência total)`
- **Pré-header:** `Até 50 séries segue grátis para sempre. Veja quando o Pro faz sentido.`
- **Corpo:**
  > Olá, {{first_name}}!
  >
  > Transparência primeiro: se sua coleção cabe em **50 séries ou 250 edições**, você **não precisa pagar nada**. O plano Grátis não expira e não exige cartão.
  >
  > Mas se o seu acervo está crescendo, o **Pro** libera séries e edições ilimitadas, controle financeiro completo e enriquecimento prioritário em lote:
  > - **Pro Mensal:** `R$ 12,90/mês` (cancele quando quiser em 1 clique)
  > - **Pro Anual:** **`R$ 119,00/ano`** (equivale a `R$ 9,92/mês` ou `R$ 0,33/dia` — economia de **R$ 35,80/ano**, **23% OFF** sobre o mensal, via Pix, cartão ou boleto com NFS-e)
  >
  > E a qualquer momento você continua livre para exportar toda a sua coleção em **JSON/CSV** ou excluir sua conta. Sem retenção forçada.
- **CTA único:** `[ Comparar planos em reais ]` → `https://wdk-collections.vercel.app/?utm_source=email&utm_campaign=onboarding_d10#planos`

### E-mail 5 — Dia 18 (Aversão à Perda Ética + Pedido de Feedback)
- **Gatilho:** 18 dias após cadastro para quem ainda está no Grátis.
- **Princípio:** Aversão ao Arrependimento + Compromisso & Consistência.
- **Assunto:** `5 edições repetidas ou 1 ano de estante ilimitada?`
- **Pré-header:** `Sem pressão — e se algo estiver travando você, responda este e-mail.`
- **Corpo:**
  > Olá, {{first_name}}!
  >
  > Uma conta rápida: se cada edição custa cerca de **R$ 24,90**, evitar **5 compras repetidas no ano** (`R$ 124,50`) já paga o **Pro Anual inteiro (`R$ 119,00/ano`)** — e ainda sobram **R$ 5,50**.
  >
  > Se o plano Grátis já atende você hoje, ótimo — continue usando sem custo nenhum!
  >
  > Agora, se **faltou alguma editora**, alguma capa específica ou algum recurso que faria você recomendar o HQ Collections para outro colecionador, é só **responder este e-mail direto para mim**. Eu leio todas as mensagens.
- **CTA único:** `[ Ver minha estante e planos ]` → `https://wdk-collections.vercel.app/?utm_source=email&utm_campaign=onboarding_d18#planos`

---

## 8. Plano de Execução — 30 Dias

| Semana | Foco Estratégico | Ações Concretas | Entregáveis / Critério de Pronto |
| :--- | :--- | :--- | :--- |
| **Semana 1 (Dias 1–7)** | Fundação, Rastreamento & Orgânico Piloto | Publicar Landing Page `v2.4.0` + meta tags OpenGraph (`og-cover.jpg`); validar fluxo de cadastro, `InteractiveHeroDemo`, `SavingsCalculator` e Lightbox no mobile `390px` e desktop; configurar UTMs e eventos (`visit_landing`, `guest_explore`, `signup_complete`, `first_comic_added`, `affiliate_click`, `checkout_start`); publicar **Roteiro 1 (15s)** e **Roteiro 2 (30s)** em Reels/TikTok/Shorts; enviar posts orgânicos em 3–5 grupos (com permissão) + `r/Quadrinhos`. | LP no ar com 4 temas validados, eventos disparando sem dados pessoais indevidos (LGPD), 2 vídeos publicados e primeiros feedbacks registrados. |
| **Semana 2 (Dias 8–14)** | Lançamento de Mídia Paga (Teste Controlado) | Subir os **3 conjuntos Meta Ads** (orçamento teste baixo e igual entre os 3 ângulos) e **2 grupos Google Search Ads** com lista de negativas; publicar **Roteiro 3 (45s)**; enviar proposta de parceria para **5 canais YouTube BR** de HQs/mangás; ativar sequência de e-mails **Dias 0, 2 e 5** (com opt-in). | Primeiros dados reais de CTR e CPC por ângulo/grupo; 5 contatos feitos com criadores; zero erros de console/checkout. |
| **Semana 3 (Dias 15–21)** | Otimização 80/20 & Escala do Vencedor | Pausar criativos/palavras-chave com pior custo por cadastro ativado (`first_comic_added`); realocar verba para o melhor ângulo Meta + termos vencedores do Search; ajustar copy/FAQ da LP com dúvidas reais recebidas nos comentários/e-mails; ativar **E-mails Dias 10 e 18**; testar 1 carrossel estático focado na objeção vencedora. | Relatório intermediário de funil (onde mais há abandono), 1ª leva de melhorias de copy/onboarding aplicada. |
| **Semana 4 (Dias 22–30)** | Retenção, Afiliados & Balanço Mensal | Analisar retenção **D7/D30** e conversão `Free → Pro` (Mensal vs. Anual); verificar cliques em `Amazon BR`, `Panini BR` e `Shopee` (`BuyMissingCard`); consolidar aprendizados da campanha com criadores YouTube; decidir ativação/ajuste das tags de afiliados e metas do mês 2. | Dossiê de resultados reais do Mês 1 + backlog priorizado do Mês 2 (produto + aquisição). |

---

## 9. Tabela de KPIs de Funil

> **Aviso de integridade:** os valores da coluna **"Referência Inicial (Hipótese)"** são metas de aprendizado para o Mês 1 de um SaaS de nicho no Brasil — **não** representam resultados históricos nem garantias. Reavalie após acumular amostra estatística mínima (ex.: 1.000 impressões por criativo / 100 cadastros).

| Etapa | KPI | Fórmula / Definição | Origem / Evento | Referência Inicial (Hipótese) | Ação se Ficar Abaixo |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Aquisição** | **CTR Meta Ads** | `Cliques no link ÷ Impressões × 100` | Meta Ads Manager | `>= 1,2%` (Reels/vídeo) | Trocar gancho `0–2s` e primeiro quadro da thumbnail; testar outro ângulo. |
| **Aquisição** | **CTR Google Search** | `Cliques ÷ Impressões × 100` | Google Ads | `>= 4,5%` | Revisar correspondência de palavras-chave, expandir negativas e alinhar Títulos RSA. |
| **Landing** | **Conversão Visitante → Cadastro** | `Cadastros concluídos ÷ Visitantes únicos × 100` | Analytics / Auth (`signup_complete`) | `>= 8%` *(ou `>= 15%` somando `guest_explore`)* | Checar velocidade LCP mobile, clareza do CTA acima da dobra e atrito no cadastro. |
| **Ativação** | **Ativação 1ª Série (24h)** | `Novos cadastros com >= 1 HQ ÷ Total novos cadastros × 100` | Firestore (`comics.length >= 1`) | `>= 55%` | Simplificar `OnboardingWizard` e reforçar exemplo de 1 clique / ISBN no E-mail Dia 0. |
| **Monetização** | **Conversão Free → Pro** | `Assinantes Pro ativos ÷ Usuários ativos (ou >= 50 séries) × 100` | Asaas / Entitlements | `2% – 5%` no geral (`>= 10%` ao atingir limite) | Revisar momento do convite Pro, destacar `R$ 119,00/ano` vs. economia de 5 gibis repetidos e validar método Pix. |
| **Receita Extra** | **Taxa de Clique Afiliado** | `Cliques em Amazon/Panini/Shopee ÷ Visualizações de BuyMissingCard × 100` | Evento `affiliate_click` (`store`) | `>= 6%` | Ajustar clareza do botão `"Buscar edição faltante"` e conferir precisão da query ISBN/título. |
| **Retenção** | **Retenção D7 / D30** | `Usuários que retornam no Dia 7 (ou 30) ÷ Coorte cadastrada × 100` | Analytics / Auth | **D7:** `>= 25%` • **D30:** `>= 15%` | Reforçar prompt de instalação PWA offline, valor do controle de leitura e utilidade da wishlist. |

---

*Documento elaborado sob `wdk-psicologia-marketing` em total conformidade com a LGPD (Lei nº 13.709/2018) e alinhado ao código real do HQ Collections v2.4.0 (`billingService.js`, `affiliateService.js`, `LegalModal.jsx` e ativos em `frontend/public/media/`).*

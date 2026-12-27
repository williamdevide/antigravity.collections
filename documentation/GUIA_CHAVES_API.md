# 🔑 Guia Passo-a-Passo de Chaves & Credenciais — HQ Collections `v2.3.0`

Este guia reúne os **links oficiais**, **custos/limites gratuitos** e o **passo a passo** para gerar cada chave opcional e comercial do **HQ Collections**.

> **Segurança:** nunca commite `.env` nem `frontend/.env` no Git (ambos já estão bloqueados no `.gitignore`). Para produção (`https://wdk-collections.vercel.app`), configure as mesmas chaves no painel da Vercel em **Project Settings → Environment Variables** e faça um *Redeploy*.

---

## 📊 Visão Geral Rápida

| Variável | Onde colocar | Obrigatória? | Plano Grátis / Custo | Para que serve |
| :--- | :--- | :---: | :--- | :--- |
| `VITE_FIREBASE_*` | `frontend/.env` + Vercel | **Sim** (já configurada) | Plano Spark gratuito | Auth, Firestore e Storage |
| `FIREBASE_PROJECT_ID` | `.env` + Vercel | **Sim** (já configurada) | Gratuito | Validação RS256 dos tokens nas APIs |
| `ALLOWED_ORIGINS` | `.env` + Vercel | **Sim em prod** (já configurada) | Gratuito | Allowlist CORS das APIs serverless |
| `REQUIRE_API_AUTH` | `.env` + Vercel | **Sim em prod** (já configurada) | Gratuito | Exige Firebase ID Token em `/api/*` |
| `GOOGLE_BOOKS_API_KEY` | `.env` + Vercel | Recomendada | Gratuito (~1.000 req/dia) | Elimina `HTTP 429` no Google Books |
| `MERCADOLIVRE_ACCESS_TOKEN` | `.env` + Vercel | Opcional | Gratuito (OAuth2) | Catálogo oficial MLB1196 (ISBN/capas) |
| `BRAVE_SEARCH_API_KEY` | `.env` + Vercel | Opcional | US$ 5 crédito grátis/mês | Busca web/imagens 100% licenciada |
| `SERPER_API_KEY` | `.env` + Vercel | Opcional | 2.500 buscas grátis | Fallback Google Images Brasil |
| `METRON_USERNAME` / `METRON_PASSWORD` | `.env` + Vercel | Opcional | Gratuito (com atribuição) | Capas oficiais de HQs EUA (Marvel/DC/Image) |
| `ASAAS_API_KEY` / `ASAAS_WEBHOOK_TOKEN` / `ASAAS_ENV` | `.env` + Vercel | Para cobrar Pro | Sem mensalidade (taxa por venda) | Assinaturas Pix, Cartão, Boleto e NFS-e |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | `.env` + Vercel | Para webhook Pro | Gratuito (Firebase Admin/REST) | Grava status de assinatura no Firestore via servidor |
| `VITE_AFFILIATE_AMAZON_TAG` | `frontend/.env` + Vercel | Monetização Free | Gratuito (~10% em HQs/livros) | Link afiliado Amazon Brasil |
| `VITE_AFFILIATE_PANINI_ID` | `frontend/.env` + Vercel | Monetização Free | Gratuito (comissão por venda) | Link afiliado Panini Brasil (Awin) |
| `VITE_AFFILIATE_SHOPEE_ID` | `frontend/.env` + Vercel | Monetização Free | Gratuito (3%+ comissão) | Link afiliado Shopee Brasil |
| `VITE_BILLING_ENFORCE_LIMITS` | `frontend/.env` + Vercel | Opcional (`false` no beta) | — | Ativa limite 50 séries / 250 edições no Free |
| `VITE_FOUNDER_EMAILS` | `frontend/.env` + Vercel | Opcional | — | E-mails (vírgula) com Pro Fundador vitalício |

---

## 1. `GOOGLE_BOOKS_API_KEY` (Recomendada — resolve HTTP 429)
- **Link oficial:** https://console.cloud.google.com/apis/library/books.googleapis.com
- **Passo a passo:**
  1. Acesse o Google Cloud Console e selecione o projeto **`antigravitycollections`** (ou crie um projeto novo).
  2. Ative a API **Books API**.
  3. Vá em **APIs e Serviços → Credenciais → Criar credenciais → Chave de API**.
  4. Clique na chave criada → **Restrições de API** → selecione apenas **Books API** e salve.
  5. Cole o valor em `GOOGLE_BOOKS_API_KEY=` no `.env` e na Vercel (**Environment Variables**).

---

## 2. `MERCADOLIVRE_ACCESS_TOKEN` (Catálogo Oficial `MLB1196`)
- **Link oficial:** https://developers.mercadolivre.com.br/devcenter
- **Passo a passo:**
  1. Faça login com sua conta Mercado Livre e clique em **Criar nova aplicação**.
  2. Defina uma Redirect URI válida (ex.: `https://wdk-collections.vercel.app`) e marque escopo de **leitura** (`read`).
  3. Copie `APP_ID` e `CLIENT_SECRET` e gere um token OAuth2 (`grant_type=client_credentials` ou Authorization Code) em `https://api.mercadolibre.com/oauth/token`.
  4. Cole o `access_token` em `MERCADOLIVRE_ACCESS_TOKEN=` no `.env` e na Vercel.
  - *Dica:* tokens OAuth2 do Mercado Livre expiram (geralmente 6h); em produção em escala, automatize o refresh via `refresh_token`.

---

## 3. `BRAVE_SEARCH_API_KEY` (Fallback Web/Imagens 100% Licenciado)
- **Link oficial:** https://api-dashboard.search.brave.com/register
- **Plano gratuito:** US$ 5/mês de crédito (cerca de 1.000 buscas/mês; depois US$ 5 por 1.000 req).
- **Passo a passo:**
  1. Crie sua conta no painel **Brave Search API**.
  2. Escolha o plano gratuito / base e acesse **API Keys → Add API Key**.
  3. Copie a chave e cole em `BRAVE_SEARCH_API_KEY=` no `.env` e na Vercel.

---

## 4. `SERPER_API_KEY` (Fallback Google Images BR)
- **Link oficial:** https://serper.dev/
- **Plano gratuito:** 2.500 consultas gratuitas sem cartão (depois pacotes a partir de US$ 50 por 50k req).
- **Passo a passo:**
  1. Faça cadastro em https://serper.dev/signup.
  2. No dashboard, copie sua **API Key** e cole em `SERPER_API_KEY=` no `.env` e na Vercel.

---

## 5. `METRON_USERNAME` e `METRON_PASSWORD` (Capas EUA — Marvel/DC/Image/Dark Horse)
- **Link oficial:** https://metron.cloud/accounts/signup/
- **Documentação da API:** https://metron.cloud/docs/
- **Custo:** Gratuito (uso comercial permitido **com atribuição ao Metron**; evite abuso de rate limit).
- **Passo a passo:**
  1. Crie sua conta gratuita no Metron.cloud e confirme seu e-mail.
  2. Use exatamente seu usuário e senha em `METRON_USERNAME=` e `METRON_PASSWORD=` no `.env` e na Vercel.

---

## 6. `ASAAS_API_KEY`, `ASAAS_WEBHOOK_TOKEN` e `ASAAS_ENV` (Pagamentos Pix + Cartão + Boleto + NFS-e)
- **Sandbox (testes gratuitos):** https://sandbox.asaas.com/
- **Produção (cobrança real):** https://www.asaas.com/
- **Documentação oficial:** https://docs.asaas.com/
- **Passo a passo:**
  1. Comece criando conta no **Sandbox** (`ASAAS_ENV=sandbox`) para testar sem dinheiro real.
  2. No painel Asaas, vá em **Configurações da conta → Integrações → Chaves de API → Gerar nova chave**.
  3. Cole a chave em `ASAAS_API_KEY=`.
  4. Invente um token secreto longo e aleatório (ex.: 32+ caracteres hex) e coloque em `ASAAS_WEBHOOK_TOKEN=`.
  5. Ainda em **Integrações → Webhooks**, clique em **Novo Webhook**:
     - **URL:** `https://wdk-collections.vercel.app/api/billing/webhook`
     - **Token de autenticação (`asaas-access-token`):** o mesmo valor de `ASAAS_WEBHOOK_TOKEN`
     - **Eventos:** `PAYMENT_CONFIRMED`, `PAYMENT_RECEIVED`, `PAYMENT_OVERDUE`, `SUBSCRIPTION_DELETED`
  6. Quando quiser cobrar de verdade: gere a chave no painel de **Produção**, troque `ASAAS_ENV=production` e atualize `VITE_BILLING_ENFORCE_LIMITS=true` na Vercel.

### 6.1 `FIREBASE_SERVICE_ACCOUNT_JSON` (Persistência Server-Side do Webhook Asaas)
- **Link oficial:** https://console.firebase.google.com/project/antigravitycollections/settings/serviceaccounts/adminsdk
- **Por que é necessária:** permite que `/api/billing/webhook` atualize o plano/assinatura do usuário diretamente no Firestore pelo servidor, mesmo sem sessão do cliente aberta.
- **Passo a passo:**
  1. Acesse o link oficial acima (**Configurações do projeto → Contas de serviço → SDK Admin do Firebase**).
  2. Clique em **Gerar nova chave privada** → confirme em **Gerar chave** para baixar o arquivo `.json`.
  3. Converta o conteúdo do `.json` para **linha única** (JSON minificado) ou **Base64** (evita quebras de linha no `.env` e na Vercel):
     - **Linha única (PowerShell):**
       ```powershell
       (Get-Content .\chave-firebase.json -Raw | ConvertFrom-Json | ConvertTo-Json -Compress)
       ```
     - **Base64 (PowerShell):**
       ```powershell
       [Convert]::ToBase64String([IO.File]::ReadAllBytes(".\chave-firebase.json"))
       ```
     - **Linha única (Node.js):**
       ```powershell
       node -e "console.log(JSON.stringify(JSON.parse(require('fs').readFileSync('chave-firebase.json','utf8'))))"
       ```
  4. Cole o resultado em `FIREBASE_SERVICE_ACCOUNT_JSON=` no arquivo `.env` local (apenas para testes locais de API) e na Vercel (**Project Settings → Environment Variables**).
     - Se usar linha única no `.env`, envolva em aspas simples (`'...'`) ou escape adequadamente; em Base64, aspas duplas funcionam sem risco de escape.
  5. Faça um **Redeploy** na Vercel após salvar a variável.

> **⚠️ Aviso de Segurança:** esta chave concede acesso administrativo total ao projeto Firebase. **Nunca** commite o arquivo `.json` no Git (nem o cole em issues, chats ou código frontend `VITE_*`). Após copiar o valor para o `.env` e/ou Vercel, **exclua imediatamente o arquivo baixado da pasta `Downloads`** (e esvazie a Lixeira). Caso a chave vaze, revogue-a imediatamente no Google Cloud IAM e gere uma nova.

---

## 7. Afiliados Brasil (Monetiza também usuários do plano Free)

### 7.1 `VITE_AFFILIATE_AMAZON_TAG` (Amazon Associados BR — até 10% em HQs/Livros)
- **Link oficial:** https://associados.amazon.com.br/
- **Passo a passo:** cadastre seu site `https://wdk-collections.vercel.app`, aguarde aprovação inicial e copie sua **ID de Afiliado** (formato `seunome-20`) para `VITE_AFFILIATE_AMAZON_TAG=`.

### 7.2 `VITE_AFFILIATE_PANINI_ID` (Panini Brasil via Awin)
- **Link oficial:** https://www.awin.com/br (procure o programa **Panini Brasil**)
- **Passo a passo:** crie conta de publisher na Awin, solicite afiliação à **Panini Brasil**, copie seu **Publisher ID** numérico para `VITE_AFFILIATE_PANINI_ID=`.

### 7.3 `VITE_AFFILIATE_SHOPEE_ID` (Shopee Afiliados Brasil)
- **Link oficial:** https://affiliate.shopee.com.br/
- **Passo a passo:** cadastre-se no programa **Shopee Afiliados**, acesse **Configurações → ID de Afiliado** e cole o código em `VITE_AFFILIATE_SHOPEE_ID=`.

> **Importante:** Mesmo enquanto as tags de afiliado estiverem vazias, os botões de compra na Wishlist e nos detalhes da edição continuam funcionando com busca limpa direta nas lojas (sem erro). Ao preencher as tags, os links passam a comissionar automaticamente com aviso transparente LGPD.

---

## 8. Como Aplicar na Vercel Depois de Preencher
1. Acesse https://vercel.com/williamdevides-projects/antigravity.collections/settings/environment-variables
2. Adicione ou atualize as chaves desejadas (`Production` e `Preview`).
3. Em **Deployments → ... → Redeploy**, publique para que as variáveis `VITE_*` sejam incluídas no bundle do frontend e as chaves de backend fiquem ativas nas funções serverless.

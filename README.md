# GitHub Activity Tracker

Rastreador de atividades de repositórios GitHub em tempo real. Monitore commits, pull requests, issues e comentários dos seus repositórios favoritos em um feed unificado.

## Funcionalidades

- **Login com GitHub OAuth** — autenticação segura via GitHub
- **Seleção de repositórios** — escolha quais repos monitorar
- **Webhooks automáticos** — ao adicionar um repo, um webhook é criado automaticamente via API do GitHub
- **Feed de atividades** — visualize todos os eventos em ordem cronológica
- **Filtros avançados** — filtre por repositório, tipo de evento e intervalo de datas
- **Paginação** — navegue por grandes volumes de eventos

## Stack Tecnológica

| Componente | Tecnologia |
|-----------|-----------|
| Backend | Node.js + TypeScript + Fastify |
| ORM | Prisma |
| Banco de Dados | PostgreSQL |
| Frontend | React + TypeScript + Tailwind CSS |
| Build Tool | Vite |
| Auth | GitHub OAuth |

## Estrutura de Pastas

```
├── backend/
│   ├── prisma/
│   │   └── schema.prisma          # Schema do banco (User, Repository, Event)
│   └── src/
│       ├── lib/
│       │   ├── env.ts             # Variáveis de ambiente
│       │   ├── github.ts          # Cliente Octokit
│       │   └── prisma.ts          # Cliente Prisma
│       ├── middleware/
│       │   └── auth.ts            # Middleware de autenticação JWT
│       ├── routes/
│       │   ├── auth.ts            # Rotas de OAuth (login/callback/me)
│       │   ├── events.ts          # Listagem de eventos com filtros
│       │   ├── repositories.ts    # CRUD de repositórios monitorados
│       │   └── webhooks.ts        # Receptor de webhooks do GitHub
│       └── server.ts              # Entrada principal do servidor
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   └── Layout.tsx         # Layout principal com navbar
│   │   ├── hooks/
│   │   │   └── useAuth.tsx        # Context e hook de autenticação
│   │   ├── lib/
│   │   │   └── api.ts             # Cliente HTTP para o backend
│   │   ├── pages/
│   │   │   ├── AuthCallbackPage.tsx
│   │   │   ├── DashboardPage.tsx  # Feed de atividades com filtros
│   │   │   ├── LoginPage.tsx      # Tela de login
│   │   │   └── ReposPage.tsx      # Seleção de repositórios
│   │   ├── types/
│   │   │   └── index.ts           # Tipos TypeScript
│   │   ├── index.css
│   │   └── main.tsx
│   └── index.html
└── README.md
```

## Pré-requisitos

- Node.js 18+
- PostgreSQL 14+
- Uma [GitHub OAuth App](https://github.com/settings/developers) configurada

## Configuração

### 1. Criar GitHub OAuth App

1. Acesse [GitHub Developer Settings](https://github.com/settings/developers)
2. Clique em **New OAuth App**
3. Preencha:
   - **Application name**: GitHub Activity Tracker
   - **Homepage URL**: `http://localhost:5173`
   - **Authorization callback URL**: `http://localhost:3001/api/auth/github/callback`
4. Copie o **Client ID** e gere um **Client Secret**

### 2. Configurar variáveis de ambiente

```bash
cp backend/.env.example backend/.env
```

Edite o arquivo `backend/.env`:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/github_tracker?schema=public"

GITHUB_CLIENT_ID="seu_client_id_aqui"
GITHUB_CLIENT_SECRET="seu_client_secret_aqui"

JWT_SECRET="uma_chave_secreta_forte_e_aleatoria"

FRONTEND_URL="http://localhost:5173"
BACKEND_URL="http://localhost:3001"
WEBHOOK_SECRET="um_segredo_para_validar_webhooks"

PORT=3001
```

### 3. Configurar o banco de dados

```bash
# Criar o banco PostgreSQL (se necessário)
createdb github_tracker

# Instalar dependências e configurar o Prisma
cd backend
npm install
npx prisma db push
```

### 4. Iniciar o backend

```bash
cd backend
npm run dev
```

O servidor estará disponível em `http://localhost:3001`.

### 5. Iniciar o frontend

```bash
cd frontend
npm install
npm run dev
```

A aplicação estará disponível em `http://localhost:5173`.

## Variáveis de Ambiente

| Variável | Descrição | Exemplo |
|----------|-----------|---------|
| `DATABASE_URL` | URL de conexão PostgreSQL | `postgresql://postgres:postgres@localhost:5432/github_tracker` |
| `GITHUB_CLIENT_ID` | Client ID da OAuth App do GitHub | `Iv1.abc123def456` |
| `GITHUB_CLIENT_SECRET` | Client Secret da OAuth App do GitHub | `abc123def456789...` |
| `JWT_SECRET` | Chave secreta para assinar tokens JWT | `minha-chave-secreta-42` |
| `FRONTEND_URL` | URL do frontend | `http://localhost:5173` |
| `BACKEND_URL` | URL do backend (usada para webhook callback) | `http://localhost:3001` |
| `WEBHOOK_SECRET` | Segredo para validar payloads de webhooks | `webhook-secret-123` |
| `PORT` | Porta do servidor backend | `3001` |

## API Endpoints

### Autenticação

| Método | Rota | Descrição |
|--------|------|-----------|
| `GET` | `/api/auth/github` | Inicia fluxo OAuth com GitHub |
| `GET` | `/api/auth/github/callback` | Callback do OAuth |
| `GET` | `/api/auth/me` | Retorna dados do usuário autenticado |

### Repositórios

| Método | Rota | Descrição |
|--------|------|-----------|
| `GET` | `/api/repos/github` | Lista repos do usuário no GitHub |
| `GET` | `/api/repos` | Lista repos monitorados |
| `POST` | `/api/repos/track` | Adiciona repo ao monitoramento (cria webhook) |
| `DELETE` | `/api/repos/:id` | Remove repo do monitoramento (remove webhook) |

### Eventos

| Método | Rota | Descrição |
|--------|------|-----------|
| `GET` | `/api/events` | Lista eventos com filtros |

**Query params para filtros:**

- `repositoryId` — filtrar por repositório
- `type` — filtrar por tipo (`COMMIT`, `PULL_REQUEST`, `ISSUE`, `COMMENT`)
- `startDate` — data inicial (ISO 8601)
- `endDate` — data final (ISO 8601)
- `page` — página (padrão: 1)
- `limit` — itens por página (padrão: 50, máximo: 100)

### Webhooks

| Método | Rota | Descrição |
|--------|------|-----------|
| `POST` | `/api/webhooks/github` | Recebe eventos do GitHub |

## Eventos Capturados

| Tipo | Eventos GitHub |
|------|---------------|
| `COMMIT` | `push` — cada commit individual |
| `PULL_REQUEST` | `pull_request` — opened, closed, merged, etc. |
| `ISSUE` | `issues` — opened, closed, reopened, etc. |
| `COMMENT` | `issue_comment`, `pull_request_review_comment` |

## Para Produção

Para receber webhooks em produção, o `BACKEND_URL` precisa ser uma URL pública acessível pelo GitHub. Para desenvolvimento local, você pode usar ferramentas como [ngrok](https://ngrok.com/) ou [smee.io](https://smee.io/):

```bash
# Com ngrok
ngrok http 3001

# Atualize BACKEND_URL no .env com a URL gerada pelo ngrok
```

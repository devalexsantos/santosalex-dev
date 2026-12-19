# santosalex.dev — Portfolio

Portfólio e notas técnicas com Next.js 16, Postgres, Docker e i18n (pt-BR / en).

Stack: Next.js · React 19 · TypeScript · Tailwind v4 · shadcn/ui · Prisma 7 · PostgreSQL · next-intl · Docker.

> Documento-fonte: [`plano-portfolio-dev-ai.md`](./plano-portfolio-dev-ai.md).

## Quickstart

```bash
# 1. instalar dependências
npm install

# 2. configurar variáveis de ambiente
cp .env.example .env

# 3. subir Postgres
npm run db:up

# 4. aplicar migrations e popular dados iniciais
npm run db:migrate
npm run db:seed

# 5. rodar em desenvolvimento
npm run dev
# http://localhost:3000  → redireciona para /pt-BR
# /en disponível em http://localhost:3000/en
```

## Scripts úteis

| Script | Descrição |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento (Turbopack) |
| `npm run build` | Build de produção (`output: standalone`) |
| `npm run start` | Inicia o build de produção |
| `npm run lint` | ESLint |
| `npm run db:up` | Sobe o Postgres no Docker |
| `npm run db:down` | Para os containers |
| `npm run db:migrate` | Roda `prisma migrate dev` |
| `npm run db:reset` | Reseta o banco e re-roda seed |
| `npm run db:seed` | Roda `prisma/seed.ts` |
| `npm run db:studio` | Abre Prisma Studio |
| `npm run prisma:generate` | Gera o Prisma Client |

## Arquitetura

- `src/app/[locale]/` — App Router com segmento de locale (pt-BR / en)
- `src/i18n/` — configuração do `next-intl` (`routing`, `request`, `navigation`)
- `src/proxy.ts` — middleware do next-intl (Next 16 renomeou `middleware.ts` para `proxy.ts`)
- `src/messages/` — JSON de traduções por locale
- `src/lib/prisma.ts` — singleton do Prisma Client com `PrismaPg` adapter
- `src/lib/auth/admin-session.ts` — stub (Fase 4)
- `prisma/schema.prisma` — modelos de Project, Post, Technology, Profile, etc.
- `prisma.config.ts` — config Prisma 7 (substitui `url` do `datasource`)

## Roadmap

| Fase | Conteúdo | Status |
| --- | --- | --- |
| 1 — Fundação | Next.js + Prisma + pgvector + i18n + Docker base | ✅ |
| 2 — Design System | tokens, layout shell, Navbar/Footer, BentoGrid, ProjectCard | ✅ |
| 3 — Conteúdo público | Home, /projects, case studies, /stack, /build-notes, /contact | ✅ |
| 4 — Admin | login simples, CRUD de projetos/posts/tech/perfil | ✅ |
| 5 — Produção | SEO, sitemap, hreflang, JSON-LD, OG dinâmico, ISR, Docker, deploy EasyPanel | ✅ |

## Deploy em VPS (EasyPanel)

O projeto **não** depende da Vercel. É um app standalone Next.js (Node) + Postgres. Pode rodar em qualquer VPS com Docker; o caminho oficial é EasyPanel.

### 1. Provisione os serviços

No EasyPanel, crie um projeto e adicione:

| Serviço | Imagem | Notas |
| --- | --- | --- |
| `postgres` | `pgvector/pgvector:pg17` | Necessário para repassar o histórico de migrações. Volume persistente em `/var/lib/postgresql/data`; abrir porta interna `5432` para o app. |
| `app`      | Build a partir do repositório | Dockerfile na raiz; multi-stage com `output: "standalone"`. |

### 2. Variáveis de ambiente (`app`)

```env
# DB — aponta para o serviço EasyPanel criado acima
DATABASE_URL="postgresql://portfolio:senha-forte@postgres:5432/portfolio"

# URL pública (com https, sem barra final) — usada por sitemap, robots, OG, JSON-LD
APP_URL="https://seu-dominio.com"
NODE_ENV="production"

# Admin
ADMIN_PASSWORD="<gere com: openssl rand -hex 32>"
SESSION_SECRET="<gere com: openssl rand -hex 32>"

```

> `APP_URL` afeta sitemap, robots, hreflang, JSON-LD e `metadataBase` para Open Graph. Configurar errado quebra SEO.

### 3. Build + start

EasyPanel constrói o `Dockerfile`. O container final roda `node server.js` na porta `3000`. Aponte o domínio do EasyPanel para essa porta — o Caddy/Traefik dele resolve TLS automaticamente.

### 4. Migrations e seed

**Migrations: automáticas.** O entrypoint do container roda `prisma migrate deploy` a cada startup (idempotente — Prisma ignora migrations já aplicadas). Cada redeploy aplica novas migrations antes de aceitar tráfego.

**Seed inicial (opcional, uma vez):** se quiser popular o site com os projetos de exemplo + tecnologias + 2 build notes, rode do seu laptop apontando pro DB de produção:

```bash
DATABASE_URL="postgresql://portfolio:senha-forte@db-host:5432/portfolio" \
  npx prisma db seed
```

Depois é só logar em `/admin/login` com `ADMIN_PASSWORD`, editar Profile / Projects.

### 5. Healthcheck (recomendado no EasyPanel)

- **HTTP**: `GET /` → 200
- **Periodicidade**: 30s

### 6. Local: docker compose para reproduzir produção

```bash
docker compose --profile prod up -d --build
# http://localhost:3000
```

## Notas técnicas

- **Prisma 7** removeu o `url` do bloco `datasource`. Conexão fica em `prisma.config.ts` e o Client é instanciado com `PrismaPg` adapter (`src/lib/prisma.ts`).
- **Next 16** deprecou `middleware.ts` — usa `proxy.ts` rodando em Node runtime.
- **Imagem do Postgres**: use `pgvector/pgvector:pg17`. As migrações antigas criam a extensão `vector`; a migração `drop_ai_features` remove essa extensão e as tabelas de IA. Mesmo assim, uma imagem Postgres pura falharia ao repassar o histórico de migrações num banco novo.
- **i18n**: rotas sempre prefixadas (`/pt-BR/...`, `/en/...`). Locale default = `pt-BR`.

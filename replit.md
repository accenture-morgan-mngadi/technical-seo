# Technical SEO Suite

An enterprise-grade Technical SEO diagnostic platform with an Accenture aesthetic — six professional tools plus a technical insights blog, all in one dark, precision-designed interface.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/seo-tool run dev` — run the frontend (port 22662)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS v4, wouter, shadcn/ui, TanStack Query
- API: Express 5
- DB: PostgreSQL + Drizzle ORM (`lib/db/src/schema/blog.ts`)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec at `lib/api-spec/openapi.yaml`)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — source of truth for all API contracts
- `lib/api-zod/src/generated/api.ts` — generated Zod schemas (server validation)
- `lib/api-client-react/src/generated/api.ts` — generated React Query hooks
- `lib/db/src/schema/blog.ts` — blog_posts Drizzle table
- `artifacts/api-server/src/routes/` — route handlers (robots, htaccess, sitemap, hreflang, serp, schema, blog)
- `artifacts/seo-tool/src/pages/` — all frontend pages (Home, Robots, Htaccess, Sitemap, Hreflang, Serp, Schema, BlogList, BlogPostDetail)
- `artifacts/seo-tool/src/index.css` — Accenture dark theme (CSS variables, --primary: 278 100% 50% = #A100FF)

## Architecture decisions

- SEO analysis tools (robots, htaccess, sitemap, hreflang, serp, schema) are pure stateless computation — no DB needed, logic lives in `artifacts/api-server/src/lib/`
- Blog posts are persisted in PostgreSQL via Drizzle; 8 seed posts seeded on initial setup
- Single dark theme hardcoded as default (no light/dark toggle) — `class="dark"` on `<html>`, CSS variables in `:root`
- Tailwind v4 custom dark variant: `@custom-variant dark (&:is(.dark *))` — `dark` cannot be used in `@apply`, only as a variant prefix
- Blog stats endpoint `/api/blog/stats/summary` must be registered before `/api/blog/:slug` to avoid route conflict

## Product

Six SEO diagnostic tools:
1. **Robots.txt Tester** — parses robots.txt, validates syntax, tests URL accessibility
2. **.htaccess Redirect Tester** — parses redirect rules, detects chains, tests URL matching
3. **XML Sitemap Tool** — generates valid XML sitemaps from URL lists; validates existing XML
4. **Hreflang Validator** — validates language/region tags, checks bidirectionality, x-default
5. **SERP Snippet Simulator** — desktop/mobile preview with title/description length analysis
6. **Schema Markup Generator** — JSON-LD generation for 9 schema types + structural validation

Plus a **Technical Insights Blog** with 8 seeded articles on crawl budget, hreflang, redirects, CWV, and more.

All tools support CSV/JSON export of results.

## Gotchas

- After any schema change in `lib/db/src/schema/`, run `pnpm run typecheck:libs` before typechecking the API server (the DB lib must be rebuilt for exports to resolve)
- Blog stats route `/api/blog/stats/summary` must be registered before the `/api/blog/:slug` route in `blog.ts`
- Tailwind v4: do NOT use `dark` in `@apply` statements — it's a variant, not a utility class
- Google Fonts `@import url(...)` must be in `index.html`, not `index.css` (PostCSS ordering)

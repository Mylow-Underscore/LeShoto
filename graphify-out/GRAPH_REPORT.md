# Graph Report - Le Shoto  (2026-12-20)

## Corpus Check
- Corpus is ~41,371 words - fits in a single context window. You may not need a graph.

## Summary
- 616 nodes · 1403 edges · 29 communities (25 shown, 4 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 6 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Admin & Business Pages
- Auth & API Routes
- Boutique & Order APIs
- Public Pages & UI
- Cover Sync & Scripts
- Loyalty & Points
- Catalog UI & Assets
- Package Manifest
- CI Workflow
- Docker Compose
- Account Page
- TypeScript Config
- UI Primitives
- Runtime Dependencies
- Admin Stock API
- SEO & Metadata
- NPM Scripts
- Stock Admin UI
- Projet Le Shoto (README)
- Login Page
- ESLint Config
- cn Utility
- Root Layout & Fonts
- Dependency Overrides
- Logs Admin
- Client Search Select
- Container Component
- PostCSS Config

## God Nodes (most connected - your core abstractions)
1. `next` - 53 edges
2. `getSession()` - 43 edges
3. `react` - 29 edges
4. `formatPrice()` - 25 edges
5. `motion` - 21 edges
6. `prisma` - 21 edges
7. `vitest` - 20 edges
8. `useAdminData()` - 17 edges
9. `DataState()` - 17 edges
10. `compilerOptions` - 16 edges

## Surprising Connections (you probably didn't know these)
- `imageExists()` --calls--> `shotoImageLoader()`  [EXTRACTED]
  tests/product-images.test.ts → src/lib/imageLoader.ts
- `CommandesResponse` --references--> `CommandeDTO`  [EXTRACTED]
  src/app/compte/page.tsx → src/types/api.ts
- `AdminContent()` --calls--> `Stock()`  [EXTRACTED]
  src/app/admin/page.tsx → src/components/admin/Stock.tsx
- `authorized()` --calls--> `getSession()`  [EXTRACTED]
  src/app/api/admin/stock/route.ts → src/lib/session.ts
- `GET()` --calls--> `normalizeTitle()`  [EXTRACTED]
  src/app/api/admin/stock/route.ts → src/lib/coverSearch.ts

## Import Cycles
- None detected.

## Communities (29 total, 4 thin omitted)

### Community 0 - "Admin & Business Pages"
Cohesion: 0.06
Nodes (62): motion, react, AdminContent(), AdminPage(), Tab, TABS, ComptaContent(), ComptaPage() (+54 more)

### Community 1 - "Auth & API Routes"
Cohesion: 0.07
Nodes (39): nextConfig, next, getClientIp(), LoginAttempts, loginAttemptsByIp, POST(), registerLoginAttempt(), POST() (+31 more)

### Community 2 - "Boutique & Order APIs"
Cohesion: 0.07
Nodes (48): vitest, CATEGORIES, GET(), parseCategory(), parsePositiveInteger(), GET(), OnsiteOrder, OnsiteOrderResult (+40 more)

### Community 3 - "Public Pages & UI"
Cohesion: 0.10
Nodes (34): BoutiquePage(), MenuPage(), WavingCharacter2(), WavingCharacter3(), WavingCharacter(), Footer(), ConceptSlide(), ConceptSlideMobile() (+26 more)

### Community 4 - "Cover Sync & Scripts"
Cohesion: 0.09
Nodes (29): dotenv@^17.4.2, @prisma/adapter-mariadb@^7.10.1, dotenv, @prisma/adapter-mariadb, adapter, prisma, adapter, prisma (+21 more)

### Community 5 - "Loyalty & Points"
Cohesion: 0.13
Nodes (27): @prisma/client, PATCH(), PATCH(), findOrder(), GET(), PATCH(), withChannel(), VALEUR_BON (+19 more)

### Community 6 - "Catalog UI & Assets"
Cohesion: 0.11
Nodes (15): lucide-react@^1.80.0, lucide-react, CatalogGrid(), CatalogGridProps, CatalogImage(), CatalogResponse, CATEGORIES, VenueGallery() (+7 more)

### Community 7 - "Package Manifest"
Cohesion: 0.11
Nodes (23): react-dom@19.2.4, devDependencies, prisma@^7.10.1, tailwindcss@^4, @tailwindcss/postcss@^4, @types/node@^22.20.7, @types/nodemailer@^8.0.2, @types/react@^19 (+15 more)

### Community 8 - "CI Workflow"
Cohesion: 0.10
Nodes (20): DATABASE_URL, jobs, verify, name, on, pull_request, push, permissions (+12 more)

### Community 9 - "Docker Compose"
Cohesion: 0.11
Nodes (18): context, dockerfile, HOSTNAME, NODE_ENV, PORT, interval, retries, start_period (+10 more)

### Community 10 - "Account Page"
Cohesion: 0.13
Nodes (13): Badge(), C, ClientData, CommandesResponse, ComptePage(), formatDate(), formatDateShort(), getInitials() (+5 more)

### Community 11 - "TypeScript Config"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 12 - "UI Primitives"
Cohesion: 0.19
Nodes (13): CustomLink(), CustomLinkProps, CustomTransition(), CustomTransitionProps, alignStyles, cn(), colorStyles, HTMLElement (+5 more)

### Community 13 - "Runtime Dependencies"
Cohesion: 0.13
Nodes (15): dependencies, @aws-sdk/client-s3@^3.1192.0, @aws-sdk/s3-request-presigner@^3.1193.0, iron-session@^8.0.4, motion@^12.42.2, mysql2@^3.26.0, next@16.4.6, nodemailer@^10.6.2 (+7 more)

### Community 14 - "Admin Stock API"
Cohesion: 0.32
Nodes (10): authorized(), DELETE(), dto(), GET(), parsePositiveInteger(), parseText(), PATCH(), POST() (+2 more)

### Community 15 - "SEO & Metadata"
Cohesion: 0.22
Nodes (6): jsonLd, metadata, baseUrl, BUSINESS, OPENING_HOURS, SITE_URL

### Community 16 - "NPM Scripts"
Cohesion: 0.17
Nodes (12): scripts, build, dev, lint, postbuild, prebuild, predev, prisma:generate (+4 more)

### Community 17 - "Stock Admin UI"
Cohesion: 0.20
Nodes (8): initialForm, parsePriceToCents(), Stock(), createItem(), saveEdit(), StockItem, StockResponse, StockType

### Community 18 - "Projet Le Shoto (README)"
Cohesion: 0.32
Nodes (7): Administration, Boutique en ligne, Commandes, Comptabilité, Fidélité, Le Shoto Manga Café, Panier

### Community 19 - "Login Page"
Cohesion: 0.33
Nodes (4): C, formatRetryDelay(), LoginPage(), LoginResponse

### Community 20 - "ESLint Config"
Cohesion: 0.33
Nodes (5): eslintConfig, eslint@^9, eslint-config-next@16.4.6, eslint, eslint-config-next

### Community 21 - "cn Utility"
Cohesion: 0.33
Nodes (4): clsx@^2.1.1, tailwind-merge@^3.7.3, clsx, tailwind-merge

### Community 22 - "Root Layout & Fonts"
Cohesion: 0.33
Nodes (3): geistMono, geistSans, metadata

### Community 23 - "Dependency Overrides"
Cohesion: 0.40
Nodes (5): overrides, baseline-browser-mapping, cross-spawn, fast-uri, source-map-js

### Community 24 - "Logs Admin"
Cohesion: 0.50
Nodes (3): formatDate(), Log, Logs()

## Knowledge Gaps
- **3 isolated node(s):** `Boutique en ligne`, `Administration`, `Comptabilité`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 222 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `Auth & API Routes` to `Admin & Business Pages`, `Boutique & Order APIs`, `Public Pages & UI`, `Cover Sync & Scripts`, `Loyalty & Points`, `Catalog UI & Assets`, `Package Manifest`, `Account Page`, `UI Primitives`, `Runtime Dependencies`, `Admin Stock API`, `SEO & Metadata`, `Login Page`, `Root Layout & Fonts`?**
  _High betweenness centrality (0.283) - this node is a cross-community bridge._
- **What connects `Boutique en ligne`, `Administration`, `Comptabilité` to the rest of the system?**
  _3 weakly-connected nodes found - possible missing edges._
- **Should `Admin & Business Pages` be split into smaller, more focused modules?**
  _Cohesion score 0.06056701030927835 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Admin & Business Pages` to `Public Pages & UI`, `Catalog UI & Assets`, `Package Manifest`, `Account Page`, `UI Primitives`, `Runtime Dependencies`, `Stock Admin UI`, `Login Page`, `Logs Admin`?**
  _High betweenness centrality (0.107) - this node is a cross-community bridge._
- **Should `Auth & API Routes` be split into smaller, more focused modules?**
  _Cohesion score 0.06892010535557506 - nodes in this community are weakly interconnected._
- **Why does `motion` connect `Admin & Business Pages` to `Public Pages & UI`, `Catalog UI & Assets`, `Package Manifest`, `Account Page`, `UI Primitives`, `Runtime Dependencies`, `Stock Admin UI`, `Login Page`?**
  _High betweenness centrality (0.049) - this node is a cross-community bridge._
- **Should `Boutique & Order APIs` be split into smaller, more focused modules?**
  _Cohesion score 0.06656426011264721 - nodes in this community are weakly interconnected._
<img src="readme-banner.png" alt="OpenCMS preview" />

# OpenCMS

[![Deploy with Clawnify](https://app.clawnify.com/deploy-button.svg)](https://app.clawnify.com/deploy?repo=clawnify/OpenCMS)

Part of the [Clawnify v1 library](https://www.clawnify.com/v1/headless-cms?utm_source=github&utm_medium=readme&utm_campaign=OpenCMS): working internal apps you add to your workspace and adapt to your business.

A headless content-management studio built for **Clawnify**. **React + Tailwind CSS + Hono + D1 + R2**, deployed to Cloudflare Workers via [Clawnify](https://clawnify.com).

Auth, plugins, and integrations are handled by Clawnify — this template focuses on a clean editing UI and a typed REST API that Clawnify agents can consume from day one.

<img width="1728" height="425" alt="Image" src="https://github.com/user-attachments/assets/1289ef81-3d97-47b6-9988-9a5b6af6d3d2" />

## Features

- **Spreadsheet-style table** — every field is a column; cells are inline-editable (text, image, status, featured)
- **Slide-in editor sheet** — opens as an overlay (table stays visible underneath) for rich-text editing
- **Rich-text content** — Tiptap editor with image upload, links, lists, blockquote, code blocks, and headings
- **Notes on every entry** — a freeform brief for whoever writes the content: the angle, what you know first-hand, what to avoid. Weighted above everything else in AI generation, so what comes out carries a point of view instead of the usual generic summary. Present in every library with no setup, kept out of the table, and served from its own non-public endpoint so it never rides along on the public read API
- **Live status pill** — green / gray pill with embedded chevron, change inline or from the editor
- **Auto-save with debounce** — 350ms debounce, Saving / Saved / Error indicator
- **Slug auto-generation** — slugified from title, kept unique server-side (a unique index backs it, built as soon as the column has no duplicates; the editor flags any that do), with live URL preview
- **Image library on R2** — upload from cell or rich-text editor, served from `/api/uploads/:filename`
- **OpenAPI spec at `/api/openapi.json`** — Clawnify agents introspect the schema and call endpoints directly
- **URL routing** — `pushState`-based, bookmarkable post URLs (`/posts/:id`)

## Quickstart

```bash
git clone https://github.com/clawnify/OpenCMS.git
cd open-cms
pnpm install
```

Start the dev server:

```bash
pnpm dev
```

Open `http://localhost:5173`. The D1 schema is applied automatically on the first request.

No environment variables required — Clawnify provides auth and any third-party credentials at deploy time.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 19, TypeScript, Tailwind CSS v4, Vite |
| **UI** | shadcn/ui (radix-nova preset), lucide-react |
| **Table** | TanStack Table v8 |
| **Editor** | Tiptap v3 (StarterKit + Image + Link + Placeholder) |
| **Backend** | Hono on Cloudflare Workers, `@hono/zod-openapi` |
| **Database** | D1 (SQLite at the edge) |
| **Storage** | R2 (file uploads) |

### Prerequisites

- Node.js 22+
- pnpm

## Architecture

```
src/
  server/
    index.ts              — Worker entry, Hono app + D1/R2 middleware + auto-schema
    routes-posts.ts       — REST endpoints for posts (OpenAPI-documented)
    routes-uploads.ts     — Multipart upload + serving from R2
    db.ts                 — D1 query/get/run helpers
    uploads.ts            — R2 put/get adapter
    schema.sql            — Posts table, indexes, status check
  client/
    main.tsx              — React mount point
    app.tsx               — Root: sidebar + table + sheet overlay editor
    hooks/
      use-router.ts       — pushState routing for /posts/:id
    lib/
      api.ts              — Typed fetch client
      types.ts            — Post, PostStatus, PostPatch
      utils.ts            — cn() shadcn helper
    components/
      sidebar.tsx         — Collections / Fields tabs (Plugins owned by Clawnify)
      posts-table.tsx     — TanStack Table with inline cell editors
      post-editor.tsx     — Sheet content: all fields + rich-text editor
      rich-editor.tsx     — Tiptap toolbar + EditorContent + image upload
      status-pill.tsx     — Green / gray pill, optional chevron
      ui/                 — shadcn primitives (table, button, sheet, select, …)
```

### API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET    | `/api/posts`              | List all posts (newest first) |
| POST   | `/api/posts`              | Create a post (optional title) |
| GET    | `/api/posts/:id`          | Get a single post |
| PATCH  | `/api/posts/:id`          | Update any subset of fields |
| DELETE | `/api/posts/:id`          | Delete a post |
| POST   | `/api/uploads`            | Multipart image upload, returns `{ url, filename }` |
| GET    | `/api/uploads/:filename`  | Serve an uploaded file from R2 |
| GET    | `/api/openapi.json`       | OpenAPI 3.0 spec for the whole API |

Every entry has a `notes` string — the author's brief. Write it through the entry `PATCH`, read
it from `GET /api/notes/:pluralName/:id`. It deliberately never appears in `/api/entries/**`
responses: those are declared public in `clawnify.json` (which is what makes them readable
cross-origin by a site or Zapier), while `/api/notes/*` is not, so the platform perimeter gates
it. Agents and the editor reach it; an anonymous visitor gets a 403.

## Deploy

```bash
npx clawnify deploy
```

<!-- clawnify:access:start -->
## Sign-in and access

On [Clawnify](https://clawnify.com), sign-in, access and roles are run by the platform, not written into this app: they are the code where one mistake exposes your data.

- **One sign-in for every app.** Your team signs in to Clawnify once. This app has no login page, password reset or user table of its own.
- **Private by default.** Only your workspace's members and agents can open it. Every other request is refused before it reaches the app's code. Owners can require two-factor sign-in.
- **People and roles.** Each request carries the verified person (`user(c)` from `@clawnify/app`), and `members(env)` (0.4.20 and later) lists the workspace with names, photos and roles. `hasRole(c, "admin")` keeps an action to admins on Team plans and above.
- **Public only where declared.** As shipped, `clawnify.json` opens these paths to anyone under `api.public_routes`: `/api/entries/**` (GET), `/api/uploads/*` (GET), `/api/openapi.json`. Everything else stays private.

Running this app outside Clawnify? There is no sign-in in the code, so put your own in front of it. [How access works](https://docs.clawnify.com/concepts/apps/#who-can-open-your-app)
<!-- clawnify:access:end -->

## License

MIT

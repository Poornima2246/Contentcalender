# CodeWithPoorni · Content Journal

A personal content operating system for planning, producing, publishing and analysing Instagram content —
with a cute notebook feel. React + Vite (JSX) · Tailwind · Framer Motion · Lucide · Supabase.

## Run it

```bash
npm install
npm run dev
```

With no `.env`, the app runs in **Local Mode**: no login, data saved in your browser (use *Settings → Full backup*
regularly). That's enough to try everything.

## Turn on login + cloud sync (Supabase)

1. Create a project at supabase.com.
2. **SQL Editor → New query** → paste `supabase/schema.sql` → **Run**.
3. **Project Settings → API** → copy the Project URL and the `anon` public key.
4. `cp .env.example .env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
5. Restart `npm run dev`. You'll get a sign-in screen; create your account once.
   (Optional: Authentication → Providers → Email → turn off "Confirm email" while testing, and once your
   account exists, turn off sign-ups so nobody else can register.)

All tables have row-level security: a signed-in user can only ever read or write their own rows.
On first sign-in the app seeds your brand settings, the 4 pillars with topics, and the daily b-roll checklist —
no fake ideas, projects or analytics.

## Deploy

`npm run build` → upload `dist/` to Netlify / Vercel / Cloudflare Pages. Add the two `VITE_` variables in the host's
environment settings, and set a rewrite of all paths to `/index.html` (single-page app).

## What's inside

| Area | Where |
| --- | --- |
| Dashboard (all numbers computed from your records) | `src/pages/Dashboard.jsx` |
| Idea bank, search / filter / sort, duplicate warning | `src/pages/Ideas.jsx`, `components/ideas/IdeaForm.jsx` |
| Kanban pipeline (drag & drop, 9 stages) | `src/pages/Pipeline.jsx` |
| Content workspace (script / production / publishing / performance, autosave) | `src/pages/Workspace.jsx` |
| Project Content Engine | `src/pages/Projects.jsx`, `src/lib/suggestions.js` |
| Weekly + monthly planner | `src/pages/Planner.jsx` |
| Daily b-roll tracker | `src/pages/BRoll.jsx` |
| Published library & analytics | `src/pages/Published.jsx` |
| Content intelligence | `src/pages/Intelligence.jsx`, `src/lib/analytics.js` |
| Pillars, settings, export/backup | `src/pages/Pillars.jsx`, `src/pages/Settings.jsx` |
| Data layer (Supabase or Local Mode) | `src/data/` |

## Good to know

- **Project Content Engine** builds angles from templates filled with your project's details — it doesn't call an AI
  model. Nothing is saved until you tick suggestions and add them; they land in the idea bank for you to edit.
- **Analytics are manual.** Nothing is invented or estimated. `post_metrics` has `source` / `external_id` /
  `fetched_at` columns, so an Instagram API sync can fill the same table later.
- **Intelligence** shows how many posts each insight is based on, and holds back comparisons until you have at least 3
  published posts with numbers.
- Published posts can't be deleted (they stay in your history). Backup *restore* merges — it never deletes existing data.
- Drag-and-drop uses the browser's native API: great on desktop; on phones use the stage dropdown on each card.
- Shortcut: press **N** anywhere to add an idea.

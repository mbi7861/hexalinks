# Hexalinks — Truck Dispatch & Fleet Back Office

Marketing site for **Hexalinks** (hexalinks.co): truck dispatching, fleet operations management and
transportation back-office support for owner-operators and trucking fleets across the United States.

Built with Next.js 14 (App Router), TypeScript, Tailwind CSS, Framer Motion, GSAP and three.js.

## Running it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build (runs the SEO audit afterwards)
npm run lint
```

> Building on Windows needs Node 20 or 22 LTS. Very new Node releases (v25) break some Next 14 internals.

## Static mode (current)

The site runs **without a database** for now: `MONGODB_URI` is commented out in `.env`, so every page
renders from the files in `src/data`. To change content, edit those files:

| What | File |
|---|---|
| Company name, phone, email, address | `src/data/site.ts` |
| Services and their detail pages | `src/data/static-services.ts` |
| Services heading | `src/data/offerings.ts` (`servicesSectionDefaults`) |
| "Why Hexalinks" section | `src/data/ai-section.ts` |
| How it works (onboarding steps) | `src/data/process.ts` |
| Who we serve (carrier types) | `src/data/industries.ts` |
| Capability strip + equipment types | `src/data/capabilities.ts` |
| Team | `src/data/team.ts` |
| About page commitments | `src/data/principles.ts` |
| Contact form options (services, fleet size) | `src/data/inquiry.ts` |
| Privacy, cookies, terms | `src/data/legal.ts` |
| Navigation and footer links | `src/data/navigation.ts` |
| SEO keywords and routes | `src/data/seo.ts` |

Work (`/projects`) and Journal (`/blog`) are hidden until there is Hexalinks content for them.

### Turning the database back on

Uncomment `MONGODB_URI` in `.env` and point it at a **`hexalinks`** database. The admin panel at
`/admin` then manages services, sections, projects and journal posts; anything not yet saved there
falls back to the files above.

## Brand

- Colours: red `#E51B23`, deep red `#B5121B`, gold `#FFC400` (fills and highlights only, never text on
  white), graphite text `#242424`, warm off-white surfaces. Tokens live in `tailwind.config.ts` and
  `src/app/globals.css`.
- Logo: `public/brand/hexalinks-logo.png` (light surfaces) and `hexalinks-logo-light.png` (dark/red).
- Icon mark (red hexagon, gold H): `src/app/icon.svg`, plus the PNGs in `public/icons/`,
  `public/logo.png` and `src/app/apple-icon.png`.
- Share image: `public/og.png` (1200×630).

## Folder structure

```
src/
  app/          routes (pages, API, sitemap, robots, llms.txt, admin)
  components/   UI by area (home, services, contact, layout, brand, …)
  data/         site content and configuration (see table above)
  lib/          SEO, metadata, server code (MongoDB repos, email)
public/         logo, icons, share image, fonts, sounds
scripts/        maintenance scripts (SEO audit, IndexNow, database tools)
```

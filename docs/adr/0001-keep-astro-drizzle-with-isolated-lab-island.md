# Keep Astro 7 + Drizzle ORM with an Isolated `/lab` Island

The pasted Lab & Basement specification suggested Next.js App Router + Prisma and a 0 KB Three.js landing page, but this repository already runs Astro 7 + React 19 + Drizzle ORM + Supabase Postgres with working 3D Lanyard and 3D Mechanical Keyboard islands on `/`. We decided to keep Astro 7 + Drizzle ORM, switch the deployment adapter to `@astrojs/vercel`, preserve the existing dual theme and 3D objects on `/`, and isolate the entire `/lab` 3D world inside a `client:only="react"` island so zero `/lab` geometry, Zustand state, or Web Audio code leaks into `/` or `/cv`.

## Considered Options
- **Rewrite to Next.js App Router + Prisma:** Matches the original spec text verbatim, but forces rebuilding every existing route, API endpoint, Drizzle schema, and Vercel/Supabase integration from scratch with higher risk and no user-visible benefit.
- **Strip all 3D (Lanyard & Keyboard) from `/`:** Maximizes Lighthouse score strictly at 0 KB WebGL on `/`, but discards signature interactive elements the owner wants to keep on the Pro Page.

## Consequences
- Astro's native island boundary guarantees `/lab` dependencies remain isolated from `/` and `/cv`, enforced automatically in `./scripts/verify.sh`.
- Locale detection (`Accept-Language`) and `/rashqaaa` route protection are implemented with Astro middleware instead of Next.js middleware.
- Hosting moves from standalone Node (`@astrojs/node`) to Vercel serverless (`@astrojs/vercel`), requiring stateless HTTP-only HMAC session cookies and external media storage (Supabase Storage) instead of local disk writes.

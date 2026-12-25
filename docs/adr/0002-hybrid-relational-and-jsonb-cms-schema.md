# Hybrid Relational and JSONB CMS Schema

The existing CMS stores every portfolio section as a JSONB blob inside `site_content`, which cannot cleanly support paginated 16-card filtering for the Superlab Spiral Carousel, per-item image management, or concurrent guestbook moderation. We decided to use a hybrid Postgres schema managed by Drizzle: normalized relational tables for `items` (projects & certificates), `skills` (unified fields for both the 3D keyboard and Periodic Board), `guestbook`, and `project_inquiries`, while retaining `site_content` JSONB rows for singleton editorial sections (`profile`, `services`, `books`, `records`, and the new `basement` profile), backed by deterministic fallback seed data when `DATABASE_URL` is absent or unreachable.

## Considered Options
- **Keep everything inside `site_content` JSONB:** Minimal schema change, but breaks clean SQL pagination/filtering as portfolio items grow and risks whole-array overwrite collisions in `/rashqaaa`.
- **Normalize every single section into relational tables:** Over-normalizes small singleton editorial structures (profile, services, books, basement rules) that are always read and edited as cohesive blocks.

## Consequences
- Editing a single `Skill` in `/rashqaaa` immediately updates both the Pro Page 3D keyboard and the Superlab Periodic Board with zero duplicate entry.
- `/api/items` supports server-side type filtering (`ALL`, `PROJECT`, `CERTIFICATE`) and batch pagination (`limit <= 16`) without transferring the full catalog.
- Local development and CI tests work seamlessly even without live database credentials by falling back to `src/data/portfolio.ts` defaults.

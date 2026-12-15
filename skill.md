# Project Skills and Technical Standards

## Stack

- Next.js 16 App Router, React 19, and TypeScript strict mode.
- Tailwind CSS and reusable Shadcn UI patterns.
- Prisma 6 with Supabase-managed PostgreSQL.
- Auth.js/NextAuth credentials authentication with database-backed revocation records.
- PostgreSQL RLS for database-enforced tenant isolation.
- Supabase Storage, Razorpay, PWA, Vitest/Jest, and Playwright as defined by the master prompt.

## Architecture

- Server Components are the default. Use Client Components only for browser interaction.
- Keep database access and business rules in server-only modules.
- Use Server Actions for application mutations and Route Handlers for APIs/webhooks.
- Separate presentation, application services, data access, authentication, authorization, validation, integrations, and auditing.
- Never expose database credentials or privileged provider keys to browser code.
- Use dedicated auth and application database roles. Authentication lookup uses `sms_auth`; tenant-protected operations use `sms_app`.
- Store password hashes with Argon2id and reset/verification tokens as SHA-256 hashes.
- Resolve active school membership, roles, and permissions server-side for every protected operation.

## Database

- Every school-owned record has `schoolId`.
- Use composite school-scoped uniqueness and indexes.
- Set the transaction-local `app.current_school_id` and `app.current_user_id` for protected operations.
- Never use a superuser or `BYPASSRLS` database role for application queries.
- Use migrations for reproducible schema changes and `server-only` modules for Prisma access.

## Coding

- Enable strict TypeScript and avoid `any`.
- Validate external input with Zod.
- Reuse server authorization helpers and components.
- Use centralized error handling and audit significant administrative/financial actions.
- Use generic authentication errors to avoid account enumeration.
- Do not leave fake implementations, TODO placeholders, or hardcoded permissions.
- Add tests for meaningful behavior and security boundaries.

## Verification

- Run formatting, ESLint, type checking, relevant tests, database validation, and production builds as appropriate.
- Report actual command results only. Never claim external services or deployments succeeded without verification.

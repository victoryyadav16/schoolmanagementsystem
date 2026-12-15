# School Management System

A production-oriented, multi-school-ready school management platform for Indian schools.

## Technology

- Next.js 16 App Router
- React 19
- TypeScript strict mode
- Tailwind CSS
- Prisma 6
- Supabase-managed PostgreSQL
- PostgreSQL Row-Level Security
- Zod
- Auth.js/NextAuth
- Argon2id
- Resend

## Prerequisites

- Node.js 22 or newer
- npm
- Git
- Supabase project
- GitHub account for CI/CD
- Vercel account for deployment

## Local Setup

```bash
npm install
cp .env.example .env
npm run db:generate
npm run db:migrate:dev
npm run db:seed
npm run dev
```

Set real non-secret development values in `.env`. Never commit it.

For a local administrator, set `SEED_ADMIN_EMAIL` and a password of at least 12 characters in `.env`. The seed script creates the account only when both values are configured.

## Database

```bash
npm run db:validate
npm run db:generate
npm run db:migrate:dev
npm run db:seed
npm run db:studio
```

For Supabase serverless use a pooled `DATABASE_URL` and direct `DIRECT_DATABASE_URL` for migrations. Use a least-privileged application role for runtime queries and a separate privileged role for migrations.

Apply `prisma/rls/phase1-tenant-isolation.sql` after the Prisma schema migration. RLS testing requires a non-privileged application role and transaction-local security context setup.

Apply `prisma/rls/phase2-auth-roles.sql` to create the dedicated `sms_auth` and `sms_app` roles and grants. Configure `AUTH_DATABASE_URL` with a login for `sms_auth`; runtime tenant queries use `DATABASE_URL` with `sms_app`.

## Authentication

- Login is available at `/login`.
- Password reset is available at `/forgot-password`.
- Email verification is available at `/verify-email`.
- Protected dashboard access is available at `/dashboard`.
- Auth.js uses credentials authentication and an encrypted JWT cookie with server-side session revocation records in PostgreSQL.
- Passwords are hashed with Argon2id.
- Password reset and verification tokens are stored as hashes.
- Login attempts are rate-limited and accounts lock temporarily after repeated failures.

## Verification

```bash
npm run db:validate
npm run db:generate
npm run lint
npm run typecheck
npm test
npm run build
```

The health endpoint is available at `/api/health`.

## External Setup

Supabase credentials are required for database and Storage operations. Razorpay, email, VAPID, GitHub, and Vercel credentials are not required for Phase 1 but are listed in `.env.example`.

## Development Boundary

Phase 2 authentication, authorization, tenant security, and account recovery are implemented. Academic modules, payments, PWA features, and deployment actions remain for later approved phases.

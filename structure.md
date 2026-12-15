# Project Structure

```text
/
├── .github/workflows/ci.yml
├── prisma/
│   ├── migrations/
│   ├── rls/phase1-tenant-isolation.sql
│   ├── rls/phase2-auth-roles.sql
│   ├── schema.prisma
│   └── seed.ts
├── public/
├── src/
│   ├── app/
│   │   ├── api/health/route.ts
│   │   ├── api/auth/[...nextauth]/route.ts
│   │   ├── dashboard/page.tsx
│   │   ├── login/page.tsx
│   │   ├── forgot-password/page.tsx
│   │   ├── reset-password/page.tsx
│   │   ├── verify-email/page.tsx
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   └── lib/
│       ├── auth/
│       │   ├── account-actions.ts
│       │   ├── admin-actions.ts
│       │   ├── authorization.ts
│       │   ├── credentials.ts
│       │   ├── options.ts
│       │   ├── password.ts
│       │   ├── permission-matrix.ts
│       │   ├── rate-limit.ts
│       │   ├── server.ts
│       │   └── tokens.ts
│       ├── auth-prisma.ts
│       ├── db-security-context.ts
│       ├── email.ts
│       └── prisma.ts
├── tests/
│   ├── unit/
│   └── integration/
├── .env.example
├── skill.md
├── instruction.md
├── structure.md
├── README.md
├── package.json
└── tsconfig.json
```

## Directory Rules

- `src/app/`: Next.js App Router pages, layouts, route handlers, loading/error boundaries.
- `src/lib/`: Server-only infrastructure and shared technical helpers.
- `prisma/`: Database schema, migrations, RLS SQL, and seeds.
- `prisma/rls/`: PostgreSQL tenant-isolation policies.
- `src/lib/auth/`: Authentication, account recovery, session, RBAC, and authorization services.
- `src/components/auth/`: Phase 2 authentication forms and controls.
- `tests/`: Unit tests and database-backed security integration tests.
- `.github/workflows/`: CI and later deployment automation.

Update this file whenever files or directories are reorganized.

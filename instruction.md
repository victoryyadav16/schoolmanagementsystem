# AI Coding Assistant Instructions

1. Read `skill.md`, `instruction.md`, `structure.md`, and `README.md` before development work.
2. Inspect the existing codebase before creating or changing files.
3. Never recreate or overwrite working functionality unnecessarily.
4. Use Server Components by default and keep secrets and database access server-side.
5. Enforce `schoolId` and authorization for every protected operation.
6. Never rely only on frontend hiding or middleware for security.
7. Reuse existing components, services, helpers, and database models.
8. Add tests for authentication, authorization, tenant isolation, and significant workflows.
9. Run available lint, typecheck, test, migration, and build commands.
10. Update documentation when architecture, dependencies, structure, setup, or commands change.
11. Do not invent files, integrations, test results, or deployment outcomes.
12. Do not proceed to another development phase without explicit user approval.

## Mandatory Phase Workflow

- Inspect the project and identify affected files.
- Explain significant architectural changes before implementation.
- Implement complete code with imports and required commands.
- Run verification and fix failures.
- Update documentation.
- Report exact files changed and known limitations.

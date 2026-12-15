export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
      <section className="max-w-xl text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-700">
          Phase 1 Foundation
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-slate-950">
          School Management System
        </h1>
        <p className="mt-4 text-slate-600">
          Foundation, database architecture, tenant isolation, and project
          standards are being prepared.
        </p>
        <a
          className="mt-8 inline-flex rounded-md bg-slate-950 px-5 py-3 text-sm font-semibold text-white"
          href="/api/health"
        >
          Check application health
        </a>
      </section>
    </main>
  );
}

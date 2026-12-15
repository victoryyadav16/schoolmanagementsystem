import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth/authorization";
import { LogoutButton } from "@/components/auth/logout-button";

export default async function DashboardPage() {
  let session;

  try {
    session = await requireAuth();
  } catch {
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-10">
      <div className="mx-auto max-w-5xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-700">
              {session.user.schoolCode}
            </p>
            <h1 className="mt-2 text-3xl font-bold text-slate-950">
              Welcome, {session.user.name}
            </h1>
            <p className="mt-2 text-slate-600">
              Authenticated roles: {session.user.roles.join(", ")}
            </p>
          </div>
          <LogoutButton />
        </div>
        <section className="mt-10 rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-950">
            Phase 2 security foundation
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            This protected page confirms the server session, active school,
            role assignments, and permission context.
          </p>
        </section>
      </div>
    </main>
  );
}

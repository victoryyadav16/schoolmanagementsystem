import Link from "next/link";
import { LoginForm } from "@/components/auth/login-form";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-6 py-12">
      <section className="w-full max-w-md rounded-xl bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-950">Sign in</h1>
        <p className="mt-2 text-sm text-slate-600">
          Use your school account and school code.
        </p>
        <div className="mt-8">
          <LoginForm />
        </div>
        <div className="mt-6 flex justify-between text-sm">
          <Link className="text-sky-700 underline" href="/forgot-password">
            Forgot password
          </Link>
          <Link className="text-sky-700 underline" href="/verify-email">
            Verify email
          </Link>
        </div>
      </section>
    </main>
  );
}

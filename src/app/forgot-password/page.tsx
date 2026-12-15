import Link from "next/link";
import { PasswordResetRequestForm } from "@/components/auth/password-reset-form";

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-6 py-12">
      <section className="w-full max-w-md rounded-xl bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-950">Forgot password</h1>
        <p className="mt-2 text-sm text-slate-600">
          We will send reset instructions if an account exists.
        </p>
        <div className="mt-8">
          <PasswordResetRequestForm />
        </div>
        <Link className="mt-6 block text-sm text-sky-700 underline" href="/login">
          Back to sign in
        </Link>
      </section>
    </main>
  );
}

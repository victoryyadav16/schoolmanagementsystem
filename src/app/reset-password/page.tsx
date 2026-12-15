import Link from "next/link";
import { PasswordResetForm } from "@/components/auth/password-reset-form";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-6 py-12">
      <section className="w-full max-w-md rounded-xl bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-950">Reset password</h1>
        {token ? (
          <div className="mt-8">
            <PasswordResetForm token={token} />
          </div>
        ) : (
          <p className="mt-4 text-sm text-red-700">
            This reset link is missing its token.
          </p>
        )}
        <Link className="mt-6 block text-sm text-sky-700 underline" href="/login">
          Back to sign in
        </Link>
      </section>
    </main>
  );
}

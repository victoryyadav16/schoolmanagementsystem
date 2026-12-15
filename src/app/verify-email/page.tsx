import { redirect } from "next/navigation";
import Link from "next/link";
import { verifyEmail } from "@/lib/auth/account-actions";
import { EmailVerificationForm } from "@/components/auth/email-verification-form";

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; token?: string }>;
}) {
  const { email, token } = await searchParams;

  if (email && token) {
    try {
      await verifyEmail({ email, token });
      redirect("/login?verified=1");
    } catch {
      redirect("/login?verified=0");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-6 py-12">
      <section className="w-full max-w-md rounded-xl bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-950">Verify email</h1>
        <p className="mt-4 text-sm text-slate-600">
          Request a new verification link or open the link sent to your email.
        </p>
        <div className="mt-8">
          <EmailVerificationForm />
        </div>
        <Link className="mt-6 block text-sm text-sky-700 underline" href="/login">
          Back to sign in
        </Link>
      </section>
    </main>
  );
}

"use client";

import { FormEvent, useState } from "react";
import { signIn } from "next-auth/react";

export function LoginForm() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);

    const form = new FormData(event.currentTarget);
    const result = await signIn("credentials", {
      email: String(form.get("email") ?? ""),
      schoolCode: String(form.get("schoolCode") ?? ""),
      password: String(form.get("password") ?? ""),
      callbackUrl: "/dashboard",
      redirect: false,
    });

    setPending(false);

    if (result?.error) {
      setError("Invalid credentials or unavailable school access.");
      return;
    }

    window.location.assign(result?.url ?? "/dashboard");
  }

  return (
    <form className="space-y-5" onSubmit={onSubmit}>
      <div>
        <label
          className="block text-sm font-medium text-slate-700"
          htmlFor="email"
        >
          Email
        </label>
        <input
          className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2"
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
      </div>
      <div>
        <label
          className="block text-sm font-medium text-slate-700"
          htmlFor="schoolCode"
        >
          School code
        </label>
        <input
          className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2"
          id="schoolCode"
          name="schoolCode"
          type="text"
          autoComplete="organization"
          required
        />
      </div>
      <div>
        <label
          className="block text-sm font-medium text-slate-700"
          htmlFor="password"
        >
          Password
        </label>
        <input
          className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2"
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </div>
      {error ? (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      ) : null}
      <button
        className="w-full rounded-md bg-slate-950 px-4 py-2.5 font-semibold text-white disabled:opacity-60"
        type="submit"
        disabled={pending}
      >
        {pending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}

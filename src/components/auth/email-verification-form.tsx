"use client";

import { FormEvent, useState } from "react";
import { requestEmailVerificationAction } from "@/app/actions/auth";

export function EmailVerificationForm() {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    const form = new FormData(event.currentTarget);
    const result = await requestEmailVerificationAction({
      email: String(form.get("email") ?? ""),
    });
    setMessage(result.message);
    setPending(false);
  }

  return (
    <form className="space-y-5" onSubmit={onSubmit}>
      <label className="block text-sm font-medium text-slate-700">
        Email
        <input
          className="mt-2 w-full rounded-md border border-slate-300 px-3 py-2"
          name="email"
          type="email"
          autoComplete="email"
          required
        />
      </label>
      {message ? <p className="text-sm text-slate-700">{message}</p> : null}
      <button
        className="w-full rounded-md bg-slate-950 px-4 py-2.5 font-semibold text-white disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "Sending..." : "Send verification link"}
      </button>
    </form>
  );
}

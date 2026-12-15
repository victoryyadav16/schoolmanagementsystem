"use server";

import {
  requestEmailVerification,
  requestPasswordReset,
  resetPassword,
} from "@/lib/auth/account-actions";

export async function requestPasswordResetAction(input: unknown) {
  try {
    await requestPasswordReset(input);
    return {
      ok: true,
      message:
        "If the account exists, password-reset instructions have been sent.",
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to send password-reset instructions.",
    };
  }
}

export async function resetPasswordAction(input: unknown) {
  try {
    await resetPassword(input);
    return {
      ok: true,
      message: "Your password has been reset.",
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to reset your password.",
    };
  }
}

export async function requestEmailVerificationAction(input: unknown) {
  try {
    await requestEmailVerification(input);
    return {
      ok: true,
      message:
        "If the account is unverified, verification instructions have been sent.",
    };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error
          ? error.message
          : "Unable to send verification instructions.",
    };
  }
}

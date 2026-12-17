import "server-only";

import { z } from "zod";
import { authPrisma } from "@/lib/auth-prisma";
import { sendEmail } from "@/lib/email";
import { hashPassword } from "@/lib/auth/password";
import { createSecureToken, hashToken } from "@/lib/auth/tokens";

const emailSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
});

const passwordSchema = z
  .string()
  .min(12)
  .max(128)
  .regex(/[a-z]/, "Password must contain a lowercase letter")
  .regex(/[A-Z]/, "Password must contain an uppercase letter")
  .regex(/[0-9]/, "Password must contain a number")
  .regex(/[^A-Za-z0-9]/, "Password must contain a symbol");

const resetSchema = z.object({
  token: z.string().min(20).max(200),
  password: passwordSchema,
});

export async function requestPasswordReset(rawInput: unknown) {
  const parsed = emailSchema.safeParse(rawInput);
  if (!parsed.success) {
    return;
  }

  const user = await authPrisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, email: true },
  });

  if (!user) {
    return;
  }

  const token = createSecureToken();
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

  await authPrisma.$transaction(async (transaction) => {
    await transaction.passwordResetToken.updateMany({
      where: {
        userId: user.id,
        usedAt: null,
      },
      data: { usedAt: new Date() },
    });

    await transaction.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });
  });

  const baseUrl =
    process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  const resetUrl = `${baseUrl}/reset-password?token=${encodeURIComponent(token)}`;

  try {
    await sendEmail({
      to: user.email,
      subject: "Reset your School Management System password",
      html: `<p>Use this link to reset your password:</p><p><a href="${resetUrl}">${resetUrl}</a></p><p>This link expires in one hour.</p>`,
    });
  } catch (error) {
    await authPrisma.passwordResetToken.deleteMany({
      where: { tokenHash },
    });
    throw error;
  }
}

export async function resetPassword(rawInput: unknown) {
  const parsed = resetSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new Error("The reset link or password is invalid.");
  }

  const tokenHash = hashToken(parsed.data.token);
  const resetToken = await authPrisma.passwordResetToken.findFirst({
    where: {
      tokenHash,
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    select: { id: true, userId: true },
  });

  if (!resetToken) {
    throw new Error("The reset link is invalid or has expired.");
  }

  const passwordHash = await hashPassword(parsed.data.password);

  await authPrisma.$transaction(async (transaction) => {
    const consumed = await transaction.passwordResetToken.updateMany({
      where: {
        id: resetToken.id,
        userId: resetToken.userId,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      data: { usedAt: new Date() },
    });

    if (consumed.count !== 1) {
      throw new Error("The reset link is invalid or has expired.");
    }

    await transaction.passwordResetToken.updateMany({
      where: {
        userId: resetToken.userId,
        usedAt: null,
      },
      data: { usedAt: new Date() },
    });

    await transaction.user.update({
      where: { id: resetToken.userId },
      data: {
        passwordHash,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });

    await transaction.session.updateMany({
      where: {
        userId: resetToken.userId,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  });
}

export async function requestEmailVerification(rawInput: unknown) {
  const parsed = emailSchema.safeParse(rawInput);
  if (!parsed.success) {
    return;
  }

  const user = await authPrisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, email: true, emailVerified: true },
  });

  if (!user || user.emailVerified) {
    return;
  }

  const token = createSecureToken();
  const tokenHash = hashToken(token);
  const expires = new Date(Date.now() + 24 * 60 * 60 * 1000);

  await authPrisma.verificationToken.deleteMany({
    where: { identifier: user.email },
  });
  await authPrisma.verificationToken.create({
    data: {
      identifier: user.email,
      token: tokenHash,
      expires,
    },
  });

  const baseUrl =
    process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  const verificationUrl = `${baseUrl}/verify-email?token=${encodeURIComponent(token)}&email=${encodeURIComponent(user.email)}`;

  await sendEmail({
    to: user.email,
    subject: "Verify your School Management System email",
    html: `<p>Verify your email:</p><p><a href="${verificationUrl}">${verificationUrl}</a></p><p>This link expires in 24 hours.</p>`,
  });
}

export async function verifyEmail(rawInput: unknown) {
  const parsed = z
    .object({
      email: z.string().trim().toLowerCase().email(),
      token: z.string().min(20).max(200),
    })
    .safeParse(rawInput);

  if (!parsed.success) {
    throw new Error("The verification link is invalid.");
  }

  const tokenHash = hashToken(parsed.data.token);
  const verification = await authPrisma.verificationToken.findUnique({
    where: {
      identifier_token: {
        identifier: parsed.data.email,
        token: tokenHash,
      },
    },
  });

  if (!verification || verification.expires <= new Date()) {
    throw new Error("The verification link is invalid or has expired.");
  }

  await authPrisma.$transaction([
    authPrisma.user.update({
      where: { email: parsed.data.email },
      data: {
        emailVerified: new Date(),
        accountStatus: "ACTIVE",
      },
    }),
    authPrisma.verificationToken.delete({
      where: {
        identifier_token: {
          identifier: parsed.data.email,
          token: tokenHash,
        },
      },
    }),
  ]);
}

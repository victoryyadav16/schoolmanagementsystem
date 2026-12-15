import "server-only";

import { authPrisma } from "@/lib/auth-prisma";

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS_PER_IP = 20;
const MAX_ATTEMPTS_PER_EMAIL = 10;

export async function assertLoginAllowed(email: string, ipAddress?: string) {
  const windowStart = new Date(Date.now() - LOGIN_WINDOW_MS);
  const attempts = await authPrisma.loginAttempt.findMany({
    where: {
      createdAt: { gte: windowStart },
      success: false,
      OR: [
        { email },
        ...(ipAddress ? [{ ipAddress }] : []),
      ],
    },
    select: { email: true, ipAddress: true },
  });

  const emailAttempts = attempts.filter((attempt) => attempt.email === email);
  const ipAttempts = ipAddress
    ? attempts.filter((attempt) => attempt.ipAddress === ipAddress)
    : [];

  if (
    emailAttempts.length >= MAX_ATTEMPTS_PER_EMAIL ||
    ipAttempts.length >= MAX_ATTEMPTS_PER_IP
  ) {
    throw new Error("Too many login attempts. Try again later.");
  }
}

export function recordLoginAttempt(input: {
  email: string;
  ipAddress?: string;
  userId?: string;
  success: boolean;
}) {
  return authPrisma.loginAttempt.create({ data: input });
}

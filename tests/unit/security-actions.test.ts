import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  authPrisma: {
    $transaction: vi.fn(),
    schoolMembership: { findFirst: vi.fn(), update: vi.fn() },
    passwordResetToken: {
      findFirst: vi.fn(),
      updateMany: vi.fn(),
      create: vi.fn(),
      deleteMany: vi.fn(),
    },
    user: { findUnique: vi.fn(), update: vi.fn() },
    session: { updateMany: vi.fn() },
  },
  requirePermission: vi.fn(),
  withDatabaseSecurityContext: vi.fn(),
  prisma: {},
  sendEmail: vi.fn(),
  hashPassword: vi.fn(),
  hashToken: vi.fn((token: string) => `hash:${token}`),
  createSecureToken: vi.fn(() => "secure-reset-token"),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth-prisma", () => ({ authPrisma: mocks.authPrisma }));
vi.mock("@/lib/prisma", () => ({ prisma: mocks.prisma }));
vi.mock("@/lib/auth/authorization", () => ({
  requirePermission: mocks.requirePermission,
}));
vi.mock("@/lib/db-security-context", () => ({
  withDatabaseSecurityContext: mocks.withDatabaseSecurityContext,
}));
vi.mock("@/lib/email", () => ({ sendEmail: mocks.sendEmail }));
vi.mock("@/lib/auth/password", () => ({
  hashPassword: mocks.hashPassword,
}));
vi.mock("@/lib/auth/tokens", () => ({
  createSecureToken: mocks.createSecureToken,
  hashToken: mocks.hashToken,
}));

import { resetPassword, requestPasswordReset } from "@/lib/auth/account-actions";
import { updateAccountStatus } from "@/lib/auth/admin-actions";

describe("security-sensitive auth actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("invalidates previous reset tokens when issuing and completing a reset", async () => {
    mocks.authPrisma.user.findUnique.mockResolvedValue({
      id: "user1",
      email: "user@example.com",
    });

    const issueTransaction = {
      passwordResetToken: {
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        create: vi.fn().mockResolvedValue({ id: "reset1" }),
      },
    };
    mocks.authPrisma.$transaction
      .mockImplementationOnce(async (callback) => callback(issueTransaction));

    await requestPasswordReset({ email: "user@example.com" });

    expect(issueTransaction.passwordResetToken.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: "user1", usedAt: null },
      })
    );

    mocks.authPrisma.passwordResetToken.findFirst.mockResolvedValue({
      id: "reset1",
      userId: "user1",
    });
    mocks.hashPassword.mockResolvedValue("hashed-password");

    const completeTransaction = {
      passwordResetToken: {
        updateMany: vi
          .fn()
          .mockResolvedValueOnce({ count: 1 })
          .mockResolvedValueOnce({ count: 2 }),
      },
      user: { update: vi.fn().mockResolvedValue({ id: "user1" }) },
      session: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
    };
    mocks.authPrisma.$transaction
      .mockImplementationOnce(async (callback) => callback(completeTransaction));

    await resetPassword({
      token: "abcdefghijklmnopqrst",
      password: "StrongPassword1!",
    });

    expect(completeTransaction.passwordResetToken.updateMany).toHaveBeenCalledTimes(2);
    expect(completeTransaction.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "user1" } })
    );
  });

  it("changes only the target membership and that school's sessions", async () => {
    mocks.requirePermission.mockResolvedValue({
      user: { id: "admin1", schoolId: "school1" },
    });
    mocks.authPrisma.schoolMembership.findFirst.mockResolvedValue({
      id: "membership1",
    });

    const transaction = {
      schoolMembership: {
        update: vi.fn().mockResolvedValue({
          id: "membership1",
          isActive: false,
        }),
      },
      userRoleAssignment: {
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      session: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      user: { update: vi.fn() },
    };
    mocks.authPrisma.$transaction.mockImplementationOnce(async (callback) =>
      callback(transaction)
    );
    mocks.withDatabaseSecurityContext.mockImplementation(
      async (_prisma, _context, callback) => callback({ auditLog: { create: vi.fn() } })
    );

    await updateAccountStatus({
      userId: "c000000000000000000000000",
      accountStatus: "SUSPENDED",
    });

    expect(transaction.schoolMembership.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          schoolId_userId: {
            schoolId: "school1",
            userId: "c000000000000000000000000",
          },
        },
      })
    );
    expect(transaction.session.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          userId: "c000000000000000000000000",
          activeSchoolId: "school1",
        }),
      })
    );
    expect(mocks.authPrisma.user.update).not.toHaveBeenCalled();
  });
});

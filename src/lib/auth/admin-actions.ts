import "server-only";

import { z } from "zod";
import { authPrisma } from "@/lib/auth-prisma";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth/authorization";
import { withDatabaseSecurityContext } from "@/lib/db-security-context";

const assignmentSchema = z.object({
  userId: z.string().cuid(),
  roleId: z.string().cuid(),
});

const accountStatusSchema = z.object({
  userId: z.string().cuid(),
  accountStatus: z.enum([
    "ACTIVE",
    "INACTIVE",
    "SUSPENDED",
    "PENDING_VERIFICATION",
  ]),
});

export async function assignRole(rawInput: unknown) {
  const input = assignmentSchema.parse(rawInput);
  const session = await requirePermission("roles.manage");

  return withDatabaseSecurityContext(
    prisma,
    {
      userId: session.user.id,
      schoolId: session.user.schoolId,
    },
    async (transaction) => {
      const membership = await transaction.schoolMembership.findUnique({
        where: {
          schoolId_userId: {
            schoolId: session.user.schoolId,
            userId: input.userId,
          },
        },
        select: { id: true, isActive: true },
      });

      if (!membership?.isActive) {
        throw new Error("The user is not an active school member.");
      }

      const role = await transaction.role.findFirst({
        where: {
          id: input.roleId,
          schoolId: session.user.schoolId,
        },
        select: { id: true },
      });

      if (!role) {
        throw new Error("The role does not belong to this school.");
      }

      const assignment = await transaction.userRoleAssignment.upsert({
        where: {
          schoolId_userId_roleId: {
            schoolId: session.user.schoolId,
            userId: input.userId,
            roleId: role.id,
          },
        },
        update: {
          isActive: true,
          assignedBy: session.user.id,
          expiresAt: null,
        },
        create: {
          schoolId: session.user.schoolId,
          userId: input.userId,
          roleId: role.id,
          assignedBy: session.user.id,
          isActive: true,
        },
      });

      await transaction.auditLog.create({
        data: {
          schoolId: session.user.schoolId,
          actorId: session.user.id,
          action: "role.assign",
          resource: "UserRoleAssignment",
          resourceId: assignment.id,
          after: {
            userId: input.userId,
            roleId: role.id,
            isActive: true,
          },
        },
      });

      return assignment;
    }
  );
}

export async function revokeRole(rawInput: unknown) {
  const input = assignmentSchema.parse(rawInput);
  const session = await requirePermission("roles.manage");

  return withDatabaseSecurityContext(
    prisma,
    {
      userId: session.user.id,
      schoolId: session.user.schoolId,
    },
    async (transaction) => {
      const assignment = await transaction.userRoleAssignment.updateMany({
        where: {
          schoolId: session.user.schoolId,
          userId: input.userId,
          roleId: input.roleId,
          isActive: true,
        },
        data: { isActive: false },
      });

      if (assignment.count !== 1) {
        throw new Error("The active role assignment was not found.");
      }

      await transaction.auditLog.create({
        data: {
          schoolId: session.user.schoolId,
          actorId: session.user.id,
          action: "role.revoke",
          resource: "UserRoleAssignment",
          resourceId: `${session.user.schoolId}:${input.userId}:${input.roleId}`,
          after: {
            userId: input.userId,
            roleId: input.roleId,
            isActive: false,
          },
        },
      });

      return assignment;
    }
  );
}

export async function updateAccountStatus(rawInput: unknown) {
  const input = accountStatusSchema.parse(rawInput);
  const session = await requirePermission("users.manage");

  const targetMembership = await authPrisma.schoolMembership.findFirst({
    where: {
      schoolId: session.user.schoolId,
      userId: input.userId,
    },
    select: { id: true },
  });

  if (!targetMembership) {
    throw new Error("The user is not a member of this school.");
  }

  const updated = await authPrisma.$transaction(async (transaction) => {
    const membership = await transaction.schoolMembership.update({
      where: {
        schoolId_userId: {
          schoolId: session.user.schoolId,
          userId: input.userId,
        },
      },
      data: {
        isActive: input.accountStatus === "ACTIVE",
        leftAt: input.accountStatus === "ACTIVE" ? null : new Date(),
      },
    });

    if (input.accountStatus !== "ACTIVE") {
      await transaction.userRoleAssignment.updateMany({
        where: {
          schoolId: session.user.schoolId,
          userId: input.userId,
          isActive: true,
        },
        data: { isActive: false },
      });

      await transaction.session.updateMany({
        where: {
          userId: input.userId,
          activeSchoolId: session.user.schoolId,
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });
    }

    return membership;
  });

  await withDatabaseSecurityContext(
    prisma,
    {
      userId: session.user.id,
      schoolId: session.user.schoolId,
    },
    (transaction) =>
      transaction.auditLog.create({
        data: {
          schoolId: session.user.schoolId,
          actorId: session.user.id,
          action: "user.account_status.update",
          resource: "User",
          resourceId: input.userId,
          after: {
            accountStatus: input.accountStatus,
            isActive: updated.isActive,
          },
        },
      })
  );

  return {
    id: input.userId,
    accountStatus: input.accountStatus,
    isActive: updated.isActive,
  };
}

import "server-only";

import { auth } from "@/lib/auth/server";
import { prisma } from "@/lib/prisma";
import { withDatabaseSecurityContext } from "@/lib/db-security-context";

export type AuthorizedSession = Awaited<ReturnType<typeof auth>>;

export async function requireAuth() {
  const session = await auth();
  if (
    !session?.user?.id ||
    !session.user.schoolId ||
    session.user.roles.length === 0
  ) {
    throw new Error("Authentication required.");
  }

  return session;
}

export async function requirePermission(permission: string) {
  const session = await requireAuth();
  if (!session.user.permissions.includes(permission)) {
    throw new Error("Permission denied.");
  }

  return session;
}

export async function requireRole(role: string) {
  const session = await requireAuth();
  if (!session.user.roles.includes(role)) {
    throw new Error("Role denied.");
  }

  return session;
}

export async function canAccessStudent(studentId: string) {
  const session = await requireAuth();

  return withDatabaseSecurityContext(
    prisma,
    {
      userId: session.user.id,
      schoolId: session.user.schoolId,
    },
    async (transaction) => {
      if (session.user.roles.includes("ADMIN")) {
        return Boolean(
          await transaction.student.findFirst({
            where: { id: studentId, schoolId: session.user.schoolId },
            select: { id: true },
          })
        );
      }

      if (session.user.roles.includes("STUDENT")) {
        return Boolean(
          await transaction.student.findFirst({
            where: {
              id: studentId,
              schoolId: session.user.schoolId,
              userId: session.user.id,
            },
            select: { id: true },
          })
        );
      }

      if (session.user.roles.includes("PARENT")) {
        return Boolean(
          await transaction.studentParent.findFirst({
            where: {
              schoolId: session.user.schoolId,
              studentId,
              parent: { userId: session.user.id },
            },
            select: { id: true },
          })
        );
      }

      if (session.user.roles.includes("TEACHER")) {
        return Boolean(
          await transaction.studentEnrollment.findFirst({
            where: {
              schoolId: session.user.schoolId,
              studentId,
              class: {
                timetables: {
                  some: {
                    teacher: { userId: session.user.id },
                  },
                },
              },
            },
            select: { id: true },
          })
        );
      }

      return false;
    }
  );
}

export async function canAccessClass(classId: string) {
  const session = await requireAuth();

  return withDatabaseSecurityContext(
    prisma,
    {
      userId: session.user.id,
      schoolId: session.user.schoolId,
    },
    async (transaction) => {
      if (session.user.roles.includes("ADMIN")) {
        return Boolean(
          await transaction.class.findFirst({
            where: { id: classId, schoolId: session.user.schoolId },
            select: { id: true },
          })
        );
      }

      if (session.user.roles.includes("TEACHER")) {
        return Boolean(
          await transaction.class.findFirst({
            where: {
              id: classId,
              schoolId: session.user.schoolId,
              timetables: {
                some: { teacher: { userId: session.user.id } },
              },
            },
            select: { id: true },
          })
        );
      }

      return false;
    }
  );
}

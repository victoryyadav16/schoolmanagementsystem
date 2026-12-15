import "server-only";

import { z } from "zod";
import { authPrisma } from "@/lib/auth-prisma";
import { verifyPassword } from "@/lib/auth/password";
import {
  assertLoginAllowed,
  recordLoginAttempt,
} from "@/lib/auth/rate-limit";

const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  schoolCode: z.string().trim().min(2).max(50),
  password: z.string().min(8).max(128),
});

export type CredentialResult = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  schoolId: string;
  schoolCode: string;
  roles: string[];
  permissions: string[];
  ipAddress?: string;
  userAgent?: string;
};

function genericCredentialsError() {
  return new Error("Invalid credentials or unavailable school access.");
}

export async function authenticateCredentials(
  rawCredentials: unknown,
  requestMetadata: { ipAddress?: string; userAgent?: string }
): Promise<CredentialResult> {
  const parsed = credentialsSchema.safeParse(rawCredentials);
  if (!parsed.success) {
    throw genericCredentialsError();
  }

  const { email, schoolCode, password } = parsed.data;
  await assertLoginAllowed(email, requestMetadata.ipAddress);

  const user = await authPrisma.user.findUnique({
    where: { email },
    include: {
      memberships: {
        where: { isActive: true },
        include: {
          school: true,
          roleAssignments: {
            where: {
              isActive: true,
              OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
            },
            include: {
              role: {
                include: {
                  permissions: {
                    include: { permission: true },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  const membership = user?.memberships.find(
    (candidate) =>
      candidate.school.code === schoolCode && candidate.school.isActive
  );

  if (
    !user ||
    !user.passwordHash ||
    !user.isActive ||
    user.accountStatus !== "ACTIVE" ||
    !membership
  ) {
    await recordLoginAttempt({
      email,
      ipAddress: requestMetadata.ipAddress,
      userId: user?.id,
      success: false,
    });
    throw genericCredentialsError();
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    await recordLoginAttempt({
      email,
      ipAddress: requestMetadata.ipAddress,
      userId: user.id,
      success: false,
    });
    throw genericCredentialsError();
  }

  const passwordMatches = await verifyPassword(user.passwordHash, password);
  if (!passwordMatches) {
    const failedAttempts = user.failedLoginAttempts + 1;
    const lockedUntil =
      failedAttempts >= 5
        ? new Date(Date.now() + 15 * 60 * 1000)
        : null;

    await authPrisma.$transaction([
      authPrisma.user.update({
        where: { id: user.id },
        data: { failedLoginAttempts: failedAttempts, lockedUntil },
      }),
      authPrisma.loginAttempt.create({
        data: {
          email,
          ipAddress: requestMetadata.ipAddress,
          userId: user.id,
          success: false,
        },
      }),
    ]);
    throw genericCredentialsError();
  }

  const activeAssignments = membership.roleAssignments.filter(
    (assignment) => assignment.role.schoolId === membership.schoolId
  );

  if (activeAssignments.length === 0) {
    await recordLoginAttempt({
      email,
      ipAddress: requestMetadata.ipAddress,
      userId: user.id,
      success: false,
    });
    throw genericCredentialsError();
  }

  const roles = [...new Set(activeAssignments.map(({ role }) => role.name))];
  const permissions = [
    ...new Set(
      activeAssignments.flatMap(({ role }) =>
        role.permissions.map(
          ({ permission }) =>
            `${permission.resource}.${permission.action}`
        )
      )
    ),
  ];

  await authPrisma.$transaction([
    authPrisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLoginAt: new Date(),
      },
    }),
    authPrisma.loginAttempt.create({
      data: {
        email,
        ipAddress: requestMetadata.ipAddress,
        userId: user.id,
        success: true,
      },
    }),
  ]);

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    image: user.image,
    schoolId: membership.schoolId,
    schoolCode: membership.school.code,
    roles,
    permissions,
    ...requestMetadata,
  };
}

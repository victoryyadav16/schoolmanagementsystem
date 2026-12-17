import { PrismaClient, type Permission } from "@prisma/client";
import { hash } from "@node-rs/argon2";
import {
  permissionNames,
  rolePermissions,
} from "../src/lib/auth/permission-matrix";

const prisma = new PrismaClient();

async function main() {
  const school = await prisma.school.upsert({
    where: { code: "DEFAULT-SCHOOL" },
    update: {},
    create: {
      name: "Default School",
      code: "DEFAULT-SCHOOL",
      country: "India",
      board: "CBSE",
      timezone: "Asia/Kolkata",
      currency: "INR",
    },
  });

  await prisma.academicYear.upsert({
    where: {
      schoolId_name: {
        schoolId: school.id,
        name: "2026-2027",
      },
    },
    update: {},
    create: {
      schoolId: school.id,
      name: "2026-2027",
      startDate: new Date("2026-04-01T00:00:00.000Z"),
      endDate: new Date("2027-03-31T00:00:00.000Z"),
      isActive: true,
    },
  });

  for (const [resource, action] of permissionNames) {
    await prisma.permission.upsert({
      where: { resource_action: { resource, action } },
      update: {},
      create: { resource, action },
    });
  }

  const roleNames = [
    "ADMIN",
    "TEACHER",
    "STUDENT",
    "PARENT",
    "ACCOUNTANT",
    "LIBRARIAN",
  ];

  for (const name of roleNames) {
    await prisma.role.upsert({
      where: {
        schoolId_name: {
          schoolId: school.id,
          name,
        },
      },
      update: {},
      create: {
        schoolId: school.id,
        name,
        isSystemRole: true,
      },
    });
  }

  const allPermissions = await prisma.permission.findMany();
  const permissionIds = new Map(
    allPermissions.map((permission: Permission) => [
      `${permission.resource}.${permission.action}`,
      permission.id,
    ])
  );

  for (const [roleName, permissionNames] of Object.entries(rolePermissions)) {
    const role = await prisma.role.findUniqueOrThrow({
      where: {
        schoolId_name: {
          schoolId: school.id,
          name: roleName,
        },
      },
    });

    await prisma.rolePermission.createMany({
      data: permissionNames.flatMap((permissionName) => {
        const permissionId = permissionIds.get(permissionName);
        return permissionId
          ? [{ schoolId: school.id, roleId: role.id, permissionId }]
          : [];
      }),
      skipDuplicates: true,
    });
  }

  const seedAdminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const seedAdminPassword = process.env.SEED_ADMIN_PASSWORD;

  if (seedAdminEmail && seedAdminPassword) {
    if (seedAdminPassword.length < 12) {
      throw new Error("SEED_ADMIN_PASSWORD must contain at least 12 characters");
    }

    const adminRole = await prisma.role.findUniqueOrThrow({
      where: {
        schoolId_name: {
          schoolId: school.id,
          name: "ADMIN",
        },
      },
    });

    const admin = await prisma.user.upsert({
      where: { email: seedAdminEmail },
      update: {},
      create: {
        name: "Local Administrator",
        email: seedAdminEmail,
        passwordHash: await hash(seedAdminPassword),
        emailVerified: new Date(),
        accountStatus: "ACTIVE",
      },
    });

    await prisma.schoolMembership.upsert({
      where: {
        schoolId_userId: {
          schoolId: school.id,
          userId: admin.id,
        },
      },
      update: { isActive: true },
      create: {
        schoolId: school.id,
        userId: admin.id,
        isActive: true,
      },
    });

    await prisma.userRoleAssignment.upsert({
      where: {
        schoolId_userId_roleId: {
          schoolId: school.id,
          userId: admin.id,
          roleId: adminRole.id,
        },
      },
      update: { isActive: true },
      create: {
        schoolId: school.id,
        userId: admin.id,
        roleId: adminRole.id,
        isActive: true,
      },
    });
  }

  console.log(`Seeded default school ${school.code}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

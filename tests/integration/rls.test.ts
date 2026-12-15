import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";

const databaseUrl = process.env.RLS_TEST_DATABASE_URL;
const applicationRole = process.env.RLS_TEST_ROLE ?? "sms_app";

describe.skipIf(!databaseUrl)("database-enforced tenant isolation", () => {
  let prisma: PrismaClient;

  let schoolAId: string;
  let schoolBId: string;
  let studentAId: string;
  let studentBId: string;

  beforeAll(async () => {
    prisma = new PrismaClient({
      datasources: {
        db: { url: databaseUrl! },
      },
    });

    const schoolA = await prisma.school.create({
      data: { name: "RLS School A", code: `RLS-A-${Date.now()}` },
    });
    const schoolB = await prisma.school.create({
      data: { name: "RLS School B", code: `RLS-B-${Date.now()}` },
    });

    schoolAId = schoolA.id;
    schoolBId = schoolB.id;

    const studentA = await prisma.student.create({
      data: {
        schoolId: schoolAId,
        admissionNumber: `A-${Date.now()}`,
        name: "Student A",
      },
    });
    const studentB = await prisma.student.create({
      data: {
        schoolId: schoolBId,
        admissionNumber: `B-${Date.now()}`,
        name: "Student B",
      },
    });

    studentAId = studentA.id;
    studentBId = studentB.id;
  });

  afterAll(async () => {
    if (!prisma) {
      return;
    }

    await prisma.student.deleteMany({
      where: { id: { in: [studentAId, studentBId] } },
    });
    await prisma.school.deleteMany({
      where: { id: { in: [schoolAId, schoolBId] } },
    });
    await prisma.$disconnect();
  });

  it("denies reads when the security context is missing", async () => {
    const count = await prisma.$transaction(async (transaction) => {
      await transaction.$executeRawUnsafe(
        `SET LOCAL ROLE "${applicationRole.replaceAll('"', '""')}"`
      );
      return transaction.student.count();
    });

    expect(count).toBe(0);
  });

  it("allows only records belonging to the active school", async () => {
    const students = await prisma.$transaction(async (transaction) => {
      await transaction.$executeRawUnsafe(
        `SET LOCAL ROLE "${applicationRole.replaceAll('"', '""')}"`
      );
      await transaction.$executeRaw`
        SELECT set_config('app.current_school_id', ${schoolAId}, true)
      `;
      return transaction.student.findMany({
        select: { id: true, schoolId: true },
      });
    });

    expect(students.map((student) => student.id)).toContain(studentAId);
    expect(students.map((student) => student.id)).not.toContain(studentBId);
  });

  it("rejects cross-school writes", async () => {
    await expect(
      prisma.$transaction(async (transaction) => {
        await transaction.$executeRawUnsafe(
          `SET LOCAL ROLE "${applicationRole.replaceAll('"', '""')}"`
        );
        await transaction.$executeRaw`
          SELECT set_config('app.current_school_id', ${schoolAId}, true)
        `;
        return transaction.student.update({
          where: { id: studentBId },
          data: { name: "Unauthorized update" },
        });
      })
    ).rejects.toThrow();
  });
});

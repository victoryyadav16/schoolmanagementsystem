import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  const checks: Record<string, "configured" | "missing" | "ok" | "error"> = {
    database: "missing",
  };

  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      {
        status: "degraded",
        checks,
      },
      { status: 503 }
    );
  }

  checks.database = "configured";

  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.database = "ok";
    return NextResponse.json({ status: "ok", checks });
  } catch {
    checks.database = "error";
    return NextResponse.json(
      {
        status: "degraded",
        checks,
      },
      { status: 503 }
    );
  }
}

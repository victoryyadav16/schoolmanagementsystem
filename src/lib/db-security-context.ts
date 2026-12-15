import "server-only";

import type { PrismaClient } from "@prisma/client";

export type DatabaseSecurityContext = {
  userId: string;
  schoolId: string;
};

export async function withDatabaseSecurityContext<T>(
  client: PrismaClient,
  context: DatabaseSecurityContext,
  operation: (
    transaction: Omit<
      PrismaClient,
      "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
    >
  ) => Promise<T>
): Promise<T> {
  return client.$transaction(async (transaction) => {
    await transaction.$executeRaw`
      SELECT set_config('app.current_user_id', ${context.userId}, true),
             set_config('app.current_school_id', ${context.schoolId}, true)
    `;

    return operation(transaction);
  });
}

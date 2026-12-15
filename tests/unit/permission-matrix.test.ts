import { describe, expect, it } from "vitest";
import {
  permissionNames,
  rolePermissions,
} from "@/lib/auth/permission-matrix";

describe("role permission matrix", () => {
  it("contains every permission referenced by a role", () => {
    const knownPermissions = new Set(
      permissionNames.map(([resource, action]) => `${resource}.${action}`)
    );

    for (const permissions of Object.values(rolePermissions)) {
      for (const permission of permissions) {
        expect(knownPermissions.has(permission)).toBe(true);
      }
    }
  });

  it("grants the administrator every permission", () => {
    expect(rolePermissions.ADMIN).toEqual(
      permissionNames.map(([resource, action]) => `${resource}.${action}`)
    );
  });

  it("does not grant privileged role-management permissions to non-admin roles", () => {
    for (const roleName of [
      "TEACHER",
      "STUDENT",
      "PARENT",
      "ACCOUNTANT",
      "LIBRARIAN",
    ]) {
      expect(rolePermissions[roleName]).not.toContain("roles.manage");
      expect(rolePermissions[roleName]).not.toContain("users.manage");
    }
  });
});

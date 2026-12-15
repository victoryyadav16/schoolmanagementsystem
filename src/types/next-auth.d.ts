import "next-auth";

declare module "next-auth" {
  interface User {
    schoolId?: string;
    schoolCode?: string;
    roles?: string[];
    permissions?: string[];
    ipAddress?: string;
    userAgent?: string;
  }

  interface Session {
    user: {
      id: string;
      schoolId: string;
      schoolCode: string;
      roles: string[];
      permissions: string[];
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    sessionToken?: string;
    schoolId?: string;
    schoolCode?: string;
    roles?: string[];
    permissions?: string[];
  }
}

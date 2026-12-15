import "server-only";

import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { authPrisma } from "@/lib/auth-prisma";
import { authenticateCredentials } from "@/lib/auth/credentials";
import { createSecureToken } from "@/lib/auth/tokens";

const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(authPrisma),
  providers: [
    CredentialsProvider({
      name: "Email and password",
      credentials: {
        email: { label: "Email", type: "email" },
        schoolCode: { label: "School code", type: "text" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials, request) => {
        const forwardedFor = request.headers?.["x-forwarded-for"];
        const ipAddress = Array.isArray(forwardedFor)
          ? forwardedFor[0]?.split(",")[0]?.trim()
          : forwardedFor?.split(",")[0]?.trim();
        const userAgent = request.headers?.["user-agent"];

        return authenticateCredentials(credentials, {
          ipAddress,
          userAgent,
        });
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: SESSION_MAX_AGE_SECONDS,
    updateAge: 24 * 60 * 60,
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  callbacks: {
    async jwt({ token, user, trigger }) {
      if (trigger === "signIn" && user) {
        const sessionToken = createSecureToken();
        const expires = new Date(
          Date.now() + SESSION_MAX_AGE_SECONDS * 1000
        );

        await authPrisma.session.create({
          data: {
            sessionToken,
            userId: user.id,
            expires,
            activeSchoolId: user.schoolId,
            ipAddress: user.ipAddress,
            userAgent: user.userAgent,
          },
        });

        token.sessionToken = sessionToken;
        token.schoolId = user.schoolId;
        token.schoolCode = user.schoolCode;
        token.roles = user.roles;
        token.permissions = user.permissions;
      }

      return token;
    },
    async session({ session, token }) {
      if (!token.sessionToken) {
        return session;
      }

      const storedSession = await authPrisma.session.findUnique({
        where: { sessionToken: token.sessionToken },
        include: {
          user: {
            include: {
              memberships: {
                where: {
                  isActive: true,
                  schoolId: token.schoolId,
                },
                include: {
                  school: true,
                  roleAssignments: {
                    where: {
                      isActive: true,
                      OR: [
                        { expiresAt: null },
                        { expiresAt: { gt: new Date() } },
                      ],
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
          },
        },
      });

      const membership = storedSession?.user.memberships[0];
      if (
        !storedSession ||
        storedSession.revokedAt ||
        storedSession.expires <= new Date() ||
        !storedSession.user.isActive ||
        storedSession.user.accountStatus !== "ACTIVE" ||
        !membership ||
        !membership.school.isActive ||
        membership.roleAssignments.length === 0
      ) {
        return session;
      }

      const roles = [
        ...new Set(
          membership.roleAssignments.map((assignment) => assignment.role.name)
        ),
      ];
      const permissions = [
        ...new Set(
          membership.roleAssignments.flatMap((assignment) =>
            assignment.role.permissions.map(
              ({ permission }) =>
                `${permission.resource}.${permission.action}`
            )
          )
        ),
      ];

      session.user = {
        id: storedSession.user.id,
        name: storedSession.user.name,
        email: storedSession.user.email,
        image: storedSession.user.image,
        schoolId: membership.schoolId,
        schoolCode: membership.school.code,
        roles,
        permissions,
      };
      session.expires = storedSession.expires.toISOString();

      return session;
    },
  },
  events: {
    async signOut({ token }) {
      if (typeof token.sessionToken === "string") {
        await authPrisma.session.updateMany({
          where: {
            sessionToken: token.sessionToken,
            revokedAt: null,
          },
          data: { revokedAt: new Date() },
        });
      }
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};

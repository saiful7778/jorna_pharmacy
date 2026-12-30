/* eslint-disable @typescript-eslint/require-await */
import { betterAuth } from "better-auth";
import type { BetterAuthPlugin } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { admin, captcha, haveIBeenPwned } from "better-auth/plugins";
import { and, eq } from "drizzle-orm";

import { APP_NAME } from "#/constant";
import type { DatabaseType } from "#/db/clients/drizzle-client";
import {
  AccountTable,
  RoleTable,
  SessionTable,
  UserDeviceTable,
  UserEventTable,
  UserRoleTable,
  UserSessionTable,
  UserTable,
  VerificationTable,
} from "#/db/schemas";
import type {
  InsertUserDevice,
  InsertUserEvent,
  InsertUserSession,
} from "#/db/schemas";
import { RoleEnumSchema } from "#/db/schemas/enums/zod-db-enums";
import type { Logger } from "#/logger/logger";
import type { MailService } from "#/mail/services/mail.service";
import { parseUserAgent } from "#/utils/device-fingerprint";
import { getIp } from "#/utils/getIp";

import { systemAc, systemRoles } from "./access-control";
import {
  assertPasswordPolicy,
  shouldEnforcePasswordPolicy,
} from "./passwordPolicy";

async function createUserEvent(database: DatabaseType, value: InsertUserEvent) {
  return await database.insert(UserEventTable).values(value);
}

async function upsertUserDevice(
  database: DatabaseType,
  value: InsertUserDevice
) {
  const [device] = await database
    .insert(UserDeviceTable)
    .values(value)
    .onConflictDoUpdate({
      target: [UserDeviceTable.userId, UserDeviceTable.fingerprint],
      set: {
        browser: value.browser,
        os: value.os,
        deviceType: value.deviceType,
        lastSeenAt: new Date(),
      },
    })
    .returning();

  return device;
}

export type AuthMailHooks = Pick<
  MailService,
  | "sendWelcomeMail"
  | "sendEmailVerificationMail"
  | "sendPasswordResetMail"
  | "sendPasswordChangedMail"
  | "sendNewDeviceLoginMail"
>;

export interface TurnstileConfig {
  secretKey: string;
  action: string;
  allowedHostnames: Array<string>;
}

export interface AuthConfig {
  secret: string;
  isDev: boolean;
  baseURL: string;
  trustedOrigins: Array<string>;
  cookieDomain: string | undefined;
  database: DatabaseType;
  mailHooks: AuthMailHooks;
  logger: Logger;
  turnstile: TurnstileConfig;
  plugins?: Array<BetterAuthPlugin>;
}

export function createAuth(config: AuthConfig) {
  const defaultPlugins: Array<BetterAuthPlugin> = config.isDev
    ? []
    : [
        captcha({
          provider: "cloudflare-turnstile",
          secretKey: config.turnstile.secretKey,
          endpoints: ["/sign-up/email", "/sign-in/email"],
          expectedAction: config.turnstile.action,
          allowedHostnames: config.turnstile.allowedHostnames,
        }),
        haveIBeenPwned({
          customPasswordCompromisedMessage:
            "This password is compromised, choose a stronger one",
        }),
      ];

  return betterAuth({
    baseURL: config.baseURL,
    secret: config.secret,
    appName: APP_NAME,
    database: drizzleAdapter(config.database, {
      provider: "sqlite",
      schema: {
        user: UserTable,
        session: SessionTable,
        account: AccountTable,
        verification: VerificationTable,
      },
    }),
    telemetry: { enabled: true },
    trustedOrigins: config.trustedOrigins,
    advanced: {
      database: {
        generateId: false,
      },
      crossSubDomainCookies: config.cookieDomain
        ? { enabled: !config.isDev, domain: config.cookieDomain }
        : undefined,
    },
    databaseHooks: {
      user: {
        create: {
          after: async (user) => {
            // 1. Find the default USER role
            const [defaultRole] = await config.database
              .select()
              .from(RoleTable)
              .where(eq(RoleTable.roleName, "USER"))
              .limit(1);

            if (!defaultRole) return;

            // 2. Assign it in your user_roles join table
            await config.database.insert(UserRoleTable).values({
              userId: user.id,
              roleId: defaultRole.id,
            });
          },
        },
        delete: {
          after: async (user) => {
            await config.database
              .delete(UserRoleTable)
              .where(eq(UserRoleTable.userId, user.id));
          },
        },
      },
      session: {
        delete: {
          before: async (session) => {
            try {
              const [closed] = await config.database
                .update(UserSessionTable)
                .set({ logoutAt: new Date(), lastSeenAt: new Date() })
                .where(eq(UserSessionTable.sessionId, session.id))
                .returning({ deviceId: UserSessionTable.deviceId });

              await createUserEvent(config.database, {
                userId: session.userId,
                event: "auth.logout",
                sessionId: session.id,
                deviceId: closed?.deviceId ?? null,
                ipAddress: session.ipAddress,
                userAgent: session.userAgent,
              });
            } catch (error) {
              config.logger.error("auth.logout.activity_failed", {
                error,
                sessionId: session.id,
              });
            }
          },
        },
      },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        const password = ctx.body?.password ?? ctx.body?.newPassword;
        if (
          typeof password === "string" &&
          shouldEnforcePasswordPolicy(ctx.path)
        ) {
          assertPasswordPolicy(password);
        }
      }),
      after: createAuthMiddleware(async (ctx) => {
        const headers = ctx.headers ?? ctx.request?.headers;
        const newSession = ctx.context.newSession;
        const userAgent = headers?.get("user-agent") ?? null;
        const ip = headers ? getIp(headers) : null;

        if (newSession && userAgent) {
          ctx.context.runInBackgroundOrAwait(
            (async () => {
              const parsed = parseUserAgent(userAgent);

              const [existingDevice] = await config.database
                .select({ id: UserDeviceTable.id })
                .from(UserDeviceTable)
                .where(
                  and(
                    eq(UserDeviceTable.userId, newSession.user.id),
                    eq(UserDeviceTable.fingerprint, parsed.fingerprint)
                  )
                )
                .limit(1);

              const device = await upsertUserDevice(config.database, {
                userId: newSession.user.id,
                fingerprint: parsed.fingerprint,
                browser: parsed.browser,
                os: parsed.os,
                deviceType: parsed.deviceType,
                firstSeenAt: new Date(),
                lastSeenAt: new Date(),
              });

              const inserted = await config.database
                .insert(UserSessionTable)
                .values({
                  userId: newSession.user.id,
                  deviceId: device?.id ?? null,
                  sessionId: newSession.session.id,
                  loginAt: new Date(),
                  lastSeenAt: new Date(),
                  expiresAt: newSession.session.expiresAt,
                } satisfies InsertUserSession)
                .onConflictDoNothing({ target: UserSessionTable.sessionId })
                .returning({ id: UserSessionTable.id });

              if (inserted.length === 0) return;

              await createUserEvent(config.database, {
                userId: newSession.user.id,
                event: "auth.login",
                sessionId: newSession.session.id,
                deviceId: device?.id ?? null,
                ipAddress: ip,
                userAgent,
              });

              if (existingDevice) return;

              await createUserEvent(config.database, {
                userId: newSession.user.id,
                event: "device.new_detected",
                sessionId: newSession.session.id,
                deviceId: device?.id ?? null,
                ipAddress: ip,
                userAgent,
              });

              if (config.isDev || !ip) return;

              await config.mailHooks.sendNewDeviceLoginMail({
                to: newSession.user.email,
                userName: newSession.user.name,
                loginTimestamp: Date.now().toString(),
                deviceInfo: parsed.deviceType ?? "unknown",
                browser: [parsed.browser, parsed.os].filter(Boolean).join(" "),
                ipAddress: ip,
                approximateLocation: "not available",
                secureAccountUrl: `${config.baseURL}/settings/update-password`,
              });
            })()
          );
        }

        // failed sign in
        if (ctx.path.startsWith("/sign-in") && !newSession) {
          if (userAgent && ctx.context.returned instanceof APIError) {
            const email =
              typeof ctx.body?.email === "string" ? ctx.body.email : null;

            ctx.context.runInBackgroundOrAwait(
              createUserEvent(config.database, {
                email,
                event: "auth.login_failed",
                ipAddress: ip,
                userAgent,
              })
            );
          }
        }

        // after password changed
        if (ctx.path.startsWith("/change-password")) {
          const session = ctx.context.session ?? ctx.context.newSession;

          if (session && headers && userAgent && ip) {
            ctx.context.runInBackgroundOrAwait(
              (async () => {
                const { deviceType } = parseUserAgent(userAgent);

                await createUserEvent(config.database, {
                  userId: session.user.id,
                  event: "auth.password_changed",
                  ipAddress: ip,
                  userAgent,
                });

                await config.mailHooks.sendPasswordChangedMail({
                  to: session.user.email,
                  userName: session.user.name,
                  changeTimestamp: Date.now().toString(),
                  ipAddress: ip,
                  deviceInfo: deviceType ?? "unknown",
                });
              })()
            );
          }
        }

        // after user successfully sign up
        if (ctx.path.startsWith("/sign-up")) {
          const user = ctx.context.newSession?.user ?? {
            name: ctx.body.name,
            email: ctx.body.email,
          };

          ctx.context.runInBackgroundOrAwait(
            (async () => {
              await config.mailHooks.sendWelcomeMail({
                to: user.email,
                userName: user.name,
                dashboardUrl: `${config.baseURL}`,
              });
            })()
          );
        }
      }),
    },
    onAPIError: {
      onError: (error) => {
        config.logger.error("auth.api_error", { error });
      },
      errorURL: new URL("/auth/error", config.baseURL).toString(),
    },
    account: {
      accountLinking: {
        trustedProviders: ["google", "credential"],
      },
    },
    user: {
      additionalFields: {
        timezone: {
          type: "string",
          input: true,
          required: false,
        },
        locale: {
          type: "string",
          input: true,
          required: false,
        },
        currency: {
          type: "string",
          input: true,
          required: false,
        },
      },
      changeEmail: {
        enabled: false,
      },
    },
    session: {
      freshAge: 0, // disables the freshness check
      cookieCache: {
        enabled: true,
        maxAge: 5 * 60, // Cache duration in seconds
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      expiresIn: 60 * 60,
      autoSignInAfterVerification: true,
      sendVerificationEmail: async ({ user, url }) => {
        await config.mailHooks.sendEmailVerificationMail({
          to: user.email,
          userName: user.name,
          verifyUrl: url,
        });
      },
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 6,
      maxPasswordLength: 20,
      autoSignIn: false,
      requireEmailVerification: true,
      resetPasswordTokenExpiresIn: 60 * 60,
      sendResetPassword: async ({ user, url }) => {
        await createUserEvent(config.database, {
          userId: user.id,
          email: user.email,
          event: "auth.password_reset",
        });

        await config.mailHooks.sendPasswordResetMail({
          to: user.email,
          userName: user.name,
          resetUrl: url,
        });
      },
    },
    plugins: [
      admin({
        ac: systemAc,
        roles: systemRoles,
        defaultRole: RoleEnumSchema.enum.USER,
        adminRoles: [
          RoleEnumSchema.enum.ADMIN,
          RoleEnumSchema.enum.SUPER_ADMIN,
        ],
        defaultBanExpiresIn: 60 * 60 * 24 * 10, // 10 day
        bannedUserMessage: "Your account is currently banned",
      }),
      ...defaultPlugins,
      ...(config.plugins ?? []),
    ],
  });
}

export type AuthType = ReturnType<typeof createAuth>;
export type AuthUser = AuthType["$Infer"]["Session"]["user"];
export type AuthSession = AuthType["$Infer"]["Session"]["session"];

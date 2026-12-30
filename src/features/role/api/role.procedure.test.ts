import { call } from "@orpc/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestDatabase } from "#/db/clients/drizzle-client.mock";
import type { MockDatabaseType } from "#/db/clients/drizzle-client.mock";
import {
  PermissionTable,
  RolePermissionTable,
  RoleTable,
  UserRoleTable,
  UserTable,
} from "#/db/schemas";
import type { ORPCContext } from "#/types/orpc.types";

import { listRoleProcedure } from "./role.procedure";

vi.mock("#/oRPC/middleware/auth.middleware", async () => {
  const { os } = await import("@orpc/server");
  const passThrough = os.middleware(({ next }) => next());

  return {
    authMiddleware: passThrough,
    userPermissionMiddleware: () => passThrough,
  };
});

const USER_ROLE_ID = "11111111-1111-4111-8111-111111111111";
const ADMIN_ROLE_ID = "22222222-2222-4222-8222-222222222222";
const USER_ID = "33333333-3333-4333-8333-333333333333";
const LIST_PERMISSION_ID = "44444444-4444-4444-8444-444444444444";
const MANAGE_PERMISSION_ID = "55555555-5555-4555-8555-555555555555";

const buildContext = (db: MockDatabaseType) => ({
  context: {
    reqHeaders: new Headers(),
    db,
    user: { id: USER_ID },
    session: { id: "session-id" },
    roles: [{ roleName: "ADMIN" }],
    permissions: [
      { level: "system", resource: "role_permission", action: "list" },
    ],
  } as unknown as ORPCContext,
});

describe("role list procedure", () => {
  let db: MockDatabaseType;

  beforeEach(async () => {
    db = await createTestDatabase();
    await db.insert(RoleTable).values([
      {
        id: USER_ROLE_ID,
        roleName: "USER",
        description: "Regular user",
      },
      {
        id: ADMIN_ROLE_ID,
        roleName: "ADMIN",
        description: "Administrator",
      },
    ]);
    await db.insert(PermissionTable).values([
      {
        id: LIST_PERMISSION_ID,
        level: "system",
        resource: "user",
        action: "list",
        description: "List users",
      },
      {
        id: MANAGE_PERMISSION_ID,
        level: "system",
        resource: "user",
        action: "manage",
        description: "Manage users",
      },
    ]);
    await db.insert(RolePermissionTable).values([
      { roleId: ADMIN_ROLE_ID, permissionId: LIST_PERMISSION_ID },
      { roleId: ADMIN_ROLE_ID, permissionId: MANAGE_PERMISSION_ID },
    ]);
    await db.insert(UserTable).values({
      id: USER_ID,
      name: "John",
      email: "john@mail.com",
      role: "ADMIN",
    });
    await db.insert(UserRoleTable).values({
      userId: USER_ID,
      roleId: ADMIN_ROLE_ID,
    });
  });

  it("returns every role with its user count and permissions", async () => {
    const result = await call(listRoleProcedure, undefined, buildContext(db));

    const admin = result.data.find((role) => role.id === ADMIN_ROLE_ID);
    const user = result.data.find((role) => role.id === USER_ROLE_ID);

    expect(admin).toMatchObject({
      roleName: "ADMIN",
      description: "Administrator",
      totalUsers: 1,
    });
    expect(admin?.permissions.map((permission) => permission.action)).toEqual(
      expect.arrayContaining(["list", "manage"])
    );
    expect(user).toMatchObject({
      roleName: "USER",
      totalUsers: 0,
      permissions: [],
    });
  });
});

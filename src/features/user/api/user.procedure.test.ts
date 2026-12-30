import { call } from "@orpc/server";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestDatabase } from "#/db/clients/drizzle-client.mock";
import type { MockDatabaseType } from "#/db/clients/drizzle-client.mock";
import { RoleTable, UserRoleTable, UserTable } from "#/db/schemas";
import type { ORPCContext } from "#/types/orpc.types";

import {
  listUserForSearchProcedure,
  listUserProcedure,
  profileUpdateProcedure,
  updateUserRoleProcedure,
  userBanProcedure,
  userDetailsProcedure,
  userStatsProcedure,
} from "./user.procedure";

const authApi = vi.hoisted(() => ({
  banUser: vi.fn(),
  unbanUser: vi.fn(),
  updateUser: vi.fn(),
}));

vi.mock("#/features/auth/auth.server", () => ({
  getAuth: () => ({ api: authApi }),
}));

const ADMIN_ID = "11111111-1111-4111-8111-111111111111";
const JOHN_ID = "22222222-2222-4222-8222-222222222222";
const JANE_ID = "33333333-3333-4333-8333-333333333333";
const USER_ROLE_ID = "44444444-4444-4444-8444-444444444444";
const ADMIN_ROLE_ID = "55555555-5555-4555-8555-555555555555";

async function seed(db: MockDatabaseType) {
  await db.insert(RoleTable).values([
    { id: USER_ROLE_ID, roleName: "USER" },
    { id: ADMIN_ROLE_ID, roleName: "ADMIN" },
  ]);
  await db.insert(UserTable).values([
    {
      id: ADMIN_ID,
      name: "Admin",
      email: "admin@mail.com",
      role: "ADMIN",
    },
    {
      id: JOHN_ID,
      name: "John",
      email: "john@mail.com",
      role: "USER",
    },
    {
      id: JANE_ID,
      name: "Jane",
      email: "jane@mail.com",
      role: "USER",
    },
  ]);
  await db.insert(UserRoleTable).values([
    { userId: ADMIN_ID, roleId: ADMIN_ROLE_ID },
    { userId: JOHN_ID, roleId: USER_ROLE_ID },
    { userId: JANE_ID, roleId: USER_ROLE_ID },
  ]);
}

function buildContext(
  db: MockDatabaseType,
  {
    roleName = "ADMIN",
    permissions = [{ level: "system", resource: "user", action: "manage" }],
  }: {
    roleName?: string;
    permissions?: ORPCContext["permissions"];
  } = {}
) {
  return {
    context: {
      reqHeaders: new Headers(),
      db,
      user: { id: ADMIN_ID },
      session: { id: "session-id" },
      roles: [{ roleName }],
      permissions,
    } as unknown as ORPCContext,
  };
}

describe("user procedures", () => {
  let db: MockDatabaseType;

  beforeEach(async () => {
    vi.clearAllMocks();
    db = await createTestDatabase();
    await seed(db);
  });

  it("counts only users that match the search", async () => {
    const listResult = await call(
      listUserProcedure,
      {
        page: 1,
        limit: 20,
        search: "John",
        searchFields: ["name", "email"],
      },
      buildContext(db)
    );

    expect(listResult.data.data).toHaveLength(1);
    expect(listResult.data.meta.totalCount).toBe(1);
    expect(listResult.data.data[0]?.roles).toEqual([
      { id: USER_ROLE_ID, roleName: "USER" },
    ]);
  });

  it("lists users for search without the current user", async () => {
    const listResult = await call(
      listUserForSearchProcedure,
      { page: 1, limit: 20, searchFields: ["name", "email"] },
      buildContext(db)
    );

    expect(listResult.data.map((user) => user.id).sort()).toEqual(
      [JOHN_ID, JANE_ID].sort()
    );
    expect(
      listResult.data.find((user) => user.id === JOHN_ID)?.roles[0]?.roleName
    ).toBe("USER");

    const searchResult = await call(
      listUserForSearchProcedure,
      {
        page: 1,
        limit: 20,
        search: "Jane",
        searchFields: ["name", "email"],
      },
      buildContext(db)
    );
    expect(searchResult.data.map((user) => user.id)).toEqual([JANE_ID]);
  });

  it("returns user details and rejects an unknown user", async () => {
    const detailsResult = await call(
      userDetailsProcedure,
      { userId: JOHN_ID },
      buildContext(db)
    );

    expect(detailsResult.data).toMatchObject({
      id: JOHN_ID,
      name: "John",
      email: "john@mail.com",
      role: "USER",
      lastLogin: null,
    });

    await expect(
      call(
        userDetailsProcedure,
        { userId: "99999999-9999-4999-8999-999999999999" },
        buildContext(db)
      )
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("bans and unbans a user through Better Auth", async () => {
    const banExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await call(
      userBanProcedure,
      {
        userId: JOHN_ID,
        banned: true,
        banReason: "Spam",
        banExpires,
      },
      buildContext(db)
    );

    expect(authApi.banUser).toHaveBeenCalledWith({
      body: expect.objectContaining({
        userId: JOHN_ID,
        banReason: "Spam",
        banExpiresIn: expect.any(Number),
      }),
      headers: expect.any(Headers),
    });

    await call(
      userBanProcedure,
      { userId: JOHN_ID, banned: false },
      buildContext(db)
    );

    expect(authApi.unbanUser).toHaveBeenCalledWith({
      body: { userId: JOHN_ID },
      headers: expect.any(Headers),
    });

    await expect(
      call(
        userBanProcedure,
        { userId: "99999999-9999-4999-8999-999999999999", banned: true },
        buildContext(db)
      )
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("updates the signed-in profile name", async () => {
    authApi.updateUser.mockImplementation(
      async ({ body }: { body: { name: string } }) => {
        await db
          .update(UserTable)
          .set({ name: body.name })
          .where(eq(UserTable.id, ADMIN_ID));
      }
    );

    const result = await call(
      profileUpdateProcedure,
      { name: "Admin Updated", email: "admin@mail.com" },
      buildContext(db, {
        permissions: [{ level: "self", resource: "user", action: "update" }],
      })
    );

    expect(result.data.name).toBe("Admin Updated");
    expect(authApi.updateUser).toHaveBeenCalledWith({
      body: { name: "Admin Updated" },
      headers: expect.any(Headers),
    });
  });

  it("updates the Better Auth role and the role relation together", async () => {
    await call(
      updateUserRoleProcedure,
      { userId: JOHN_ID, roleName: "ADMIN" },
      buildContext(db)
    );

    const [user] = await db
      .select({ role: UserTable.role })
      .from(UserTable)
      .where(eq(UserTable.id, JOHN_ID));
    const [relation] = await db
      .select({ roleName: RoleTable.roleName })
      .from(UserRoleTable)
      .innerJoin(RoleTable, eq(RoleTable.id, UserRoleTable.roleId))
      .where(eq(UserRoleTable.userId, JOHN_ID));

    expect(user?.role).toBe("ADMIN");
    expect(relation?.roleName).toBe("ADMIN");
  });

  it("allows a SUPER_ADMIN with user.list permission to load user stats", async () => {
    const listResult = await call(
      userStatsProcedure,
      undefined,
      buildContext(db, {
        roleName: "SUPER_ADMIN",
        permissions: [{ level: "system", resource: "user", action: "list" }],
      })
    );

    expect(listResult.data.totalUsers).toBe(3);
  });
});

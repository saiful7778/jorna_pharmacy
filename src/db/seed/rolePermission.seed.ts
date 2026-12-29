import type { DatabaseType } from "../clients/drizzle-client";
import type {
  PermissionDataModel,
  RoleDataModel,
  RolePermissionDataModel,
} from "../schemas";
import { RolePermissionTable } from "../schemas";
import type { RoleEnumType } from "../schemas/enums/zod-db-enums";
import type { PermissionType } from "./permission.seed";
import { insertChunked } from "./seed-utils";

const userPermissions: Array<PermissionType> = [
  { level: "self", resource: "user", action: "read" },
  { level: "self", resource: "user", action: "update" },
];

const adminPermissions: Array<PermissionType> = [
  // Own profile
  { level: "self", resource: "user", action: "read" },
  { level: "self", resource: "user", action: "update" },

  { level: "system", resource: "role_permission", action: "manage" },
  { level: "system", resource: "user", action: "manage" },
  { level: "system", resource: "report", action: "manage" },
];

export const rolesAndPermissionData: Array<{
  roleName: RoleEnumType;
  permissions: Array<PermissionType>;
}> = [
  {
    roleName: "USER",
    permissions: userPermissions,
  },
  {
    roleName: "ADMIN",
    permissions: adminPermissions,
  },
];

export async function seedRolePermission(
  db: DatabaseType,
  roles: Array<RoleDataModel>,
  permissions: Array<PermissionDataModel>
): Promise<Array<RolePermissionDataModel>> {
  console.log("🌱 Seeding role permissions...");

  const rolePermissionRows = rolesAndPermissionData.flatMap((r) => {
    const role = roles.find(({ roleName }) => roleName === r.roleName);

    if (!role) return [];

    const permissionsForRole = permissions
      .filter((permission) =>
        r.permissions.some(
          (rp) =>
            rp.level === permission.level &&
            rp.resource === permission.resource &&
            rp.action === permission.action
        )
      )
      .map(({ id }) => ({
        roleId: role.id,
        permissionId: id,
      }));

    console.log(
      `📝 Assigning ${permissionsForRole.length} permissions to ${r.roleName}`
    );

    return permissionsForRole;
  });

  await insertChunked(rolePermissionRows, (chunk) =>
    db.insert(RolePermissionTable).values(chunk).onConflictDoNothing()
  );

  const rolePermissions = await db.select().from(RolePermissionTable);

  console.log(`✅ ${rolePermissions.length} Role permissions ready`);
  return rolePermissions;
}

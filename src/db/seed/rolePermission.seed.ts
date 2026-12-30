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

const employeePermissions: Array<PermissionType> = [
  // Own profile
  { level: "self", resource: "user", action: "read" },
  { level: "self", resource: "user", action: "update" },

  // Customers
  { level: "system", resource: "customer", action: "create" },
  { level: "system", resource: "customer", action: "read" },
  { level: "system", resource: "customer", action: "list" },
  { level: "system", resource: "customer", action: "update" },
  { level: "system", resource: "customer_payment", action: "create" },
  { level: "system", resource: "customer_payment", action: "read" },
  { level: "system", resource: "customer_payment", action: "list" },

  // Sales
  { level: "system", resource: "sale", action: "create" },
  { level: "system", resource: "sale", action: "read" },
  { level: "system", resource: "sale", action: "list" },
  { level: "system", resource: "sale_closing", action: "create" },
  { level: "system", resource: "sale_closing", action: "read" },
  { level: "system", resource: "sale_closing", action: "list" },

  // Expenses
  { level: "system", resource: "expense", action: "create" },
  { level: "system", resource: "expense", action: "read" },
  { level: "system", resource: "expense", action: "list" },
  { level: "system", resource: "expense", action: "update" },

  // Inventory and purchases (read only)
  { level: "system", resource: "medicine", action: "read" },
  { level: "system", resource: "medicine", action: "list" },
  { level: "system", resource: "purchase", action: "read" },
  { level: "system", resource: "purchase", action: "list" },
  { level: "system", resource: "purchase_return", action: "read" },
  { level: "system", resource: "purchase_return", action: "list" },
  { level: "system", resource: "company", action: "read" },
  { level: "system", resource: "company", action: "list" },
  { level: "system", resource: "company_payment", action: "read" },
  { level: "system", resource: "company_payment", action: "list" },

  // Reports
  { level: "system", resource: "report", action: "read" },
  { level: "system", resource: "report", action: "list" },
];

const adminPermissions: Array<PermissionType> = [
  // Own profile
  { level: "self", resource: "user", action: "read" },
  { level: "self", resource: "user", action: "update" },

  { level: "system", resource: "user", action: "manage" },
  { level: "system", resource: "role_permission", action: "manage" },
  { level: "system", resource: "report", action: "manage" },
  { level: "system", resource: "purchase", action: "manage" },
  { level: "system", resource: "purchase_return", action: "manage" },
  { level: "system", resource: "company", action: "manage" },
  { level: "system", resource: "company_payment", action: "manage" },
  { level: "system", resource: "medicine", action: "manage" },
  { level: "system", resource: "customer", action: "manage" },
  { level: "system", resource: "customer_payment", action: "manage" },
  { level: "system", resource: "salary", action: "manage" },
  { level: "system", resource: "sale", action: "manage" },
  { level: "system", resource: "sale_closing", action: "manage" },
  { level: "system", resource: "expense", action: "manage" },
];

const superAdminPermissions: Array<PermissionType> = [
  // Own profile
  { level: "self", resource: "user", action: "read" },
  { level: "self", resource: "user", action: "update" },

  { level: "system", resource: "user", action: "manage" },
  { level: "system", resource: "role_permission", action: "manage" },
  { level: "system", resource: "report", action: "manage" },
  { level: "system", resource: "purchase", action: "manage" },
  { level: "system", resource: "purchase_return", action: "manage" },
  { level: "system", resource: "company", action: "manage" },
  { level: "system", resource: "company_payment", action: "manage" },
  { level: "system", resource: "medicine", action: "manage" },
  { level: "system", resource: "customer", action: "manage" },
  { level: "system", resource: "customer_payment", action: "manage" },
  { level: "system", resource: "salary", action: "manage" },
  { level: "system", resource: "sale", action: "manage" },
  { level: "system", resource: "sale_closing", action: "manage" },
  { level: "system", resource: "expense", action: "manage" },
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
    roleName: "EMPLOYEE",
    permissions: employeePermissions,
  },
  {
    roleName: "ADMIN",
    permissions: adminPermissions,
  },
  {
    roleName: "SUPER_ADMIN",
    permissions: superAdminPermissions,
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

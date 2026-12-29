import type { DatabaseType } from "../clients/drizzle-client";
import type { InsertRole, RoleDataModel } from "../schemas";
import { RoleTable } from "../schemas";
import { RoleEnumSchema } from "../schemas/enums/zod-db-enums";

export const SYSTEM_ROLES = [
  RoleEnumSchema.enum.USER,
  RoleEnumSchema.enum.EMPLOYEE,
  RoleEnumSchema.enum.ADMIN,
  RoleEnumSchema.enum.SUPER_ADMIN,
] as ReadonlyArray<string>;

export const rolesData: Array<InsertRole> = [
  {
    roleName: RoleEnumSchema.enum.USER,
    description: "Regular user with basic self-management permissions",
  },
  {
    roleName: RoleEnumSchema.enum.EMPLOYEE,
    description: "Pharmacy staff handling customers, sales and inventory",
  },
  {
    roleName: RoleEnumSchema.enum.ADMIN,
    description: "Admin with full operational and management access",
  },
  {
    roleName: RoleEnumSchema.enum.SUPER_ADMIN,
    description: "Super admin with full access to all resources",
  },
];

export async function seedRoles(
  db: DatabaseType
): Promise<Array<RoleDataModel>> {
  console.log("🌱 Seeding roles...");

  const inserted = await db
    .insert(RoleTable)
    .values(rolesData)
    .onConflictDoNothing()
    .returning();
  const roles = await db.select().from(RoleTable);

  console.log(`✅ ${roles.length} Roles ready (${inserted.length} new)`);
  return roles;
}

import type { DatabaseType } from "../clients/drizzle-client";
import type { PermissionDataModel } from "../schemas";
import { PermissionTable } from "../schemas";
import type {
  ActionTypeEnumType,
  PermissionLevelEnumType,
  ResourceTypeEnumType,
} from "../schemas/enums/zod-db-enums";
import { insertChunked } from "./seed-utils";

export type PermissionType = Pick<
  PermissionDataModel,
  "level" | "resource" | "action"
>;

type CreatePermissionType = {
  level: PermissionLevelEnumType;
  resource: ResourceTypeEnumType;
  action: ActionTypeEnumType;
  description?: string | null | undefined;
};

const selfPermissions: Array<CreatePermissionType> = [
  // User
  {
    level: "self",
    resource: "user",
    action: "read",
    description: "View own profile information",
  },
  {
    level: "self",
    resource: "user",
    action: "update",
    description: "Edit own profile details",
  },
];

const systemPermissions: Array<CreatePermissionType> = [
  // User
  {
    level: "system",
    resource: "user",
    action: "create",
    description: "Create new user accounts",
  },
  {
    level: "system",
    resource: "user",
    action: "read",
    description: "View any user's profile information",
  },
  {
    level: "system",
    resource: "user",
    action: "list",
    description: "List all users with filters and pagination",
  },
  {
    level: "system",
    resource: "user",
    action: "update",
    description: "Edit any user's profile details",
  },
  {
    level: "system",
    resource: "user",
    action: "delete",
    description: "Deactivate or remove any user account",
  },
  {
    level: "system",
    resource: "user",
    action: "manage",
    description: "Full user administration including role assignments",
  },

  // Role Permission
  {
    level: "system",
    resource: "role_permission",
    action: "create",
    description: "Create new roles and permissions",
  },
  {
    level: "system",
    resource: "role_permission",
    action: "read",
    description: "View role and permission configurations",
  },
  {
    level: "system",
    resource: "role_permission",
    action: "list",
    description: "List all roles and their assigned permissions",
  },
  {
    level: "system",
    resource: "role_permission",
    action: "update",
    description: "Modify role details and permission assignments",
  },
  {
    level: "system",
    resource: "role_permission",
    action: "delete",
    description: "Remove roles from the system",
  },
  {
    level: "system",
    resource: "role_permission",
    action: "manage",
    description: "Full access to configure roles and permissions",
  },

  // Report
  {
    level: "system",
    resource: "report",
    action: "read",
    description: "View a specific report and its figures",
  },
  {
    level: "system",
    resource: "report",
    action: "list",
    description: "List available reports and saved report runs",
  },
  {
    level: "system",
    resource: "report",
    action: "export",
    description: "Export report data to CSV or PDF",
  },
  {
    level: "system",
    resource: "report",
    action: "manage",
    description: "Full access to build and manage reports",
  },

  // Purchase
  {
    level: "system",
    resource: "purchase",
    action: "create",
    description: "Create new purchase entries",
  },
  {
    level: "system",
    resource: "purchase",
    action: "read",
    description: "View a specific purchase and its line items",
  },
  {
    level: "system",
    resource: "purchase",
    action: "list",
    description: "List purchase records with filters and pagination",
  },
  {
    level: "system",
    resource: "purchase",
    action: "update",
    description: "Edit purchase details and line items",
  },
  {
    level: "system",
    resource: "purchase",
    action: "delete",
    description: "Delete purchase records",
  },
  {
    level: "system",
    resource: "purchase",
    action: "manage",
    description: "Full access to manage purchases",
  },

  // Purchase Return
  {
    level: "system",
    resource: "purchase_return",
    action: "create",
    description: "Create new purchase return entries",
  },
  {
    level: "system",
    resource: "purchase_return",
    action: "read",
    description: "View a specific purchase return and its line items",
  },
  {
    level: "system",
    resource: "purchase_return",
    action: "list",
    description: "List purchase return records with filters and pagination",
  },
  {
    level: "system",
    resource: "purchase_return",
    action: "update",
    description: "Edit purchase return details and line items",
  },
  {
    level: "system",
    resource: "purchase_return",
    action: "delete",
    description: "Delete purchase return records",
  },
  {
    level: "system",
    resource: "purchase_return",
    action: "manage",
    description: "Full access to manage purchase returns",
  },

  // Company
  {
    level: "system",
    resource: "company",
    action: "create",
    description: "Create new company records",
  },
  {
    level: "system",
    resource: "company",
    action: "read",
    description: "View a specific company's details",
  },
  {
    level: "system",
    resource: "company",
    action: "list",
    description: "List companies with filters and pagination",
  },
  {
    level: "system",
    resource: "company",
    action: "update",
    description: "Edit company details",
  },
  {
    level: "system",
    resource: "company",
    action: "delete",
    description: "Delete company records",
  },
  {
    level: "system",
    resource: "company",
    action: "manage",
    description: "Full access to manage companies",
  },

  // Company Payment
  {
    level: "system",
    resource: "company_payment",
    action: "create",
    description: "Create new company payment entries",
  },
  {
    level: "system",
    resource: "company_payment",
    action: "read",
    description: "View a specific company payment",
  },
  {
    level: "system",
    resource: "company_payment",
    action: "list",
    description: "List company payments with filters and pagination",
  },
  {
    level: "system",
    resource: "company_payment",
    action: "update",
    description: "Edit company payment details",
  },
  {
    level: "system",
    resource: "company_payment",
    action: "delete",
    description: "Delete company payment records",
  },
  {
    level: "system",
    resource: "company_payment",
    action: "manage",
    description: "Full access to manage company payments",
  },

  // Medicine
  {
    level: "system",
    resource: "medicine",
    action: "create",
    description: "Create new medicine records",
  },
  {
    level: "system",
    resource: "medicine",
    action: "read",
    description: "View a specific medicine's details",
  },
  {
    level: "system",
    resource: "medicine",
    action: "list",
    description: "List medicines with filters and pagination",
  },
  {
    level: "system",
    resource: "medicine",
    action: "update",
    description: "Edit medicine details",
  },
  {
    level: "system",
    resource: "medicine",
    action: "delete",
    description: "Delete medicine records",
  },
  {
    level: "system",
    resource: "medicine",
    action: "manage",
    description: "Full access to manage medicines",
  },

  // Customer
  {
    level: "system",
    resource: "customer",
    action: "create",
    description: "Create new customer records",
  },
  {
    level: "system",
    resource: "customer",
    action: "read",
    description: "View a specific customer's details",
  },
  {
    level: "system",
    resource: "customer",
    action: "list",
    description: "List customers with filters and pagination",
  },
  {
    level: "system",
    resource: "customer",
    action: "update",
    description: "Edit customer details",
  },
  {
    level: "system",
    resource: "customer",
    action: "delete",
    description: "Delete customer records",
  },
  {
    level: "system",
    resource: "customer",
    action: "manage",
    description: "Full access to manage customers",
  },

  // Customer Payment
  {
    level: "system",
    resource: "customer_payment",
    action: "create",
    description: "Create new customer payment entries",
  },
  {
    level: "system",
    resource: "customer_payment",
    action: "read",
    description: "View a specific customer payment",
  },
  {
    level: "system",
    resource: "customer_payment",
    action: "list",
    description: "List customer payments with filters and pagination",
  },
  {
    level: "system",
    resource: "customer_payment",
    action: "update",
    description: "Edit customer payment details",
  },
  {
    level: "system",
    resource: "customer_payment",
    action: "delete",
    description: "Delete customer payment records",
  },
  {
    level: "system",
    resource: "customer_payment",
    action: "manage",
    description: "Full access to manage customer payments",
  },

  // Salary
  {
    level: "system",
    resource: "salary",
    action: "create",
    description: "Create new salary records",
  },
  {
    level: "system",
    resource: "salary",
    action: "read",
    description: "View a specific salary record",
  },
  {
    level: "system",
    resource: "salary",
    action: "list",
    description: "List salary records with filters and pagination",
  },
  {
    level: "system",
    resource: "salary",
    action: "update",
    description: "Edit salary records",
  },
  {
    level: "system",
    resource: "salary",
    action: "delete",
    description: "Delete salary records",
  },
  {
    level: "system",
    resource: "salary",
    action: "manage",
    description: "Full access to manage salaries",
  },

  // Sale
  {
    level: "system",
    resource: "sale",
    action: "create",
    description: "Create new sale entries",
  },
  {
    level: "system",
    resource: "sale",
    action: "read",
    description: "View a specific sale and its line items",
  },
  {
    level: "system",
    resource: "sale",
    action: "list",
    description: "List sale records with filters and pagination",
  },
  {
    level: "system",
    resource: "sale",
    action: "update",
    description: "Edit sale details and line items",
  },
  {
    level: "system",
    resource: "sale",
    action: "delete",
    description: "Delete sale records",
  },
  {
    level: "system",
    resource: "sale",
    action: "manage",
    description: "Full access to manage sales",
  },

  // Sale Closing
  {
    level: "system",
    resource: "sale_closing",
    action: "create",
    description: "Create new sale closing entries",
  },
  {
    level: "system",
    resource: "sale_closing",
    action: "read",
    description: "View a specific sale closing record",
  },
  {
    level: "system",
    resource: "sale_closing",
    action: "list",
    description: "List sale closing records with filters and pagination",
  },
  {
    level: "system",
    resource: "sale_closing",
    action: "update",
    description: "Edit sale closing records",
  },
  {
    level: "system",
    resource: "sale_closing",
    action: "delete",
    description: "Delete sale closing records",
  },
  {
    level: "system",
    resource: "sale_closing",
    action: "manage",
    description: "Full access to manage sale closings",
  },

  // Expense
  {
    level: "system",
    resource: "expense",
    action: "create",
    description: "Record new expenses",
  },
  {
    level: "system",
    resource: "expense",
    action: "read",
    description: "View a specific expense",
  },
  {
    level: "system",
    resource: "expense",
    action: "list",
    description: "List expenses with filters and pagination",
  },
  {
    level: "system",
    resource: "expense",
    action: "update",
    description: "Edit expense entries",
  },
  {
    level: "system",
    resource: "expense",
    action: "delete",
    description: "Delete expense entries",
  },
  {
    level: "system",
    resource: "expense",
    action: "manage",
    description: "Full access to manage expenses",
  },
];

export const permissionsData: Array<CreatePermissionType> = [
  ...selfPermissions,
  ...systemPermissions,
];

export async function seedPermission(
  db: DatabaseType
): Promise<Array<PermissionDataModel>> {
  console.log("🌱 Seeding permissions...");

  await insertChunked(permissionsData, (chunk) =>
    db.insert(PermissionTable).values(chunk).onConflictDoNothing()
  );

  const permissions = await db.select().from(PermissionTable);

  console.log(`✅ ${permissions.length} Permissions ready`);
  return permissions;
}

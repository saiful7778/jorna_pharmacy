import { and, eq, isNull } from "drizzle-orm";

import { getApiMessages } from "#/constant/apiMessage";
import type { DatabaseType } from "#/db/clients/drizzle-client";
import { CustomerTable } from "#/db/schemas";
import type { InsertCustomer } from "#/db/schemas";

export async function resolveCustomer(
  db: DatabaseType,
  {
    id,
    name,
    phone,
    address,
  }: {
    id: string | undefined;
    name: string | undefined;
    phone?: string | undefined;
    address?: string | undefined;
  }
): Promise<
  { success: true; id: string } | { success: false; message: string }
> {
  if (id) {
    const [existCustomer] = await db
      .select({ id: CustomerTable.id })
      .from(CustomerTable)
      .where(
        and(
          eq(CustomerTable.isActive, true),
          isNull(CustomerTable.deletedAt),
          eq(CustomerTable.id, id)
        )
      )
      .limit(1);
    if (!existCustomer) {
      return { success: false, message: getApiMessages().CUSTOMER.NOT_FOUND };
    }
    return { success: true, id: existCustomer.id };
  }

  const trimmedName = name?.trim();
  const trimmedPhone = phone?.trim();

  if (!trimmedName) {
    return { success: false, message: getApiMessages().CUSTOMER.NOT_CREATE };
  }

  const customerWhere = [
    eq(CustomerTable.isActive, true),
    isNull(CustomerTable.deletedAt),
    eq(CustomerTable.name, trimmedName),
  ];

  if (trimmedPhone) {
    customerWhere.push(eq(CustomerTable.phone, trimmedPhone));
  }

  const [existCustomer] = await db
    .select({ id: CustomerTable.id })
    .from(CustomerTable)
    .where(and(...customerWhere))
    .limit(1);

  if (existCustomer) {
    return { success: true, id: existCustomer.id };
  }

  const [newCustomer] = await db
    .insert(CustomerTable)
    .values({
      name: trimmedName,
      phone: trimmedPhone,
      address,
    } satisfies InsertCustomer)
    .returning({ id: CustomerTable.id });

  if (!newCustomer) {
    return { success: false, message: getApiMessages().CUSTOMER.NOT_CREATE };
  }

  return { success: true, id: newCustomer.id };
}

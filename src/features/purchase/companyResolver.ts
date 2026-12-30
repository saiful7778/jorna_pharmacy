import { and, eq, isNull } from "drizzle-orm";

import { getApiMessages } from "#/constant/apiMessage";
import type { DatabaseType } from "#/db/clients/drizzle-client";
import { CompanyTable } from "#/db/schemas";
import type { InsertCompany } from "#/db/schemas";

export async function resolveCompany(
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
    const [existCompany] = await db
      .select({ id: CompanyTable.id })
      .from(CompanyTable)
      .where(
        and(
          eq(CompanyTable.isActive, true),
          isNull(CompanyTable.deletedAt),
          eq(CompanyTable.id, id)
        )
      )
      .limit(1);
    if (!existCompany) {
      return { success: false, message: getApiMessages().COMPANY.NOT_FOUND };
    }
    return { success: true, id: existCompany.id };
  }

  const trimmedName = name?.trim();
  const trimmedPhone = phone?.trim();

  if (!trimmedName) {
    return { success: false, message: getApiMessages().COMPANY.NOT_CREATE };
  }

  const companyWhere = [
    eq(CompanyTable.isActive, true),
    isNull(CompanyTable.deletedAt),
    eq(CompanyTable.name, trimmedName),
  ];

  if (trimmedPhone) {
    companyWhere.push(eq(CompanyTable.phone, trimmedPhone));
  }

  const [existCompany] = await db
    .select({ id: CompanyTable.id })
    .from(CompanyTable)
    .where(and(...companyWhere))
    .limit(1);

  if (existCompany) {
    return { success: true, id: existCompany.id };
  }

  const [newCompany] = await db
    .insert(CompanyTable)
    .values({
      name: trimmedName,
      phone: trimmedPhone,
      address,
    } satisfies InsertCompany)
    .returning({ id: CompanyTable.id });

  if (!newCompany) {
    return { success: false, message: getApiMessages().COMPANY.NOT_CREATE };
  }

  return { success: true, id: newCompany.id };
}

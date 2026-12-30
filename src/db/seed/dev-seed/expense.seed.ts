import { faker } from "@faker-js/faker";

import type { DatabaseType } from "../../clients/drizzle-client";
import type { UserDataModel } from "../../schemas";
import { ExpenseTable } from "../../schemas";
import { EXPENSE_CATEGORY } from "../../schemas/enums/enum-values";
import type { ExpenseCategoryEnumType } from "../../schemas/enums/zod-db-enums";
import { daysAgo, insertChunkedReturning } from "../seed-utils";
import { seedConfigs } from "../seed.config";

const CATEGORY_AMOUNT_RANGES: Record<
  ExpenseCategoryEnumType,
  [number, number]
> = {
  electricity: [500, 5000],
  rent: [5000, 25000],
  packing: [100, 1500],
  snacks: [50, 600],
  transport: [50, 1000],
  internet: [500, 2000],
  water: [100, 1000],
  gas: [500, 3000],
  cleaning: [100, 1200],
  maintenance: [200, 5000],
  stationery: [50, 800],
  marketing: [500, 3000],
  other: [50, 2000],
};

export async function seedExpenses(
  db: DatabaseType,
  { users }: { users: Array<UserDataModel> }
) {
  console.log("🌱 Seeding expenses...");

  const expensesData: Array<typeof ExpenseTable.$inferInsert> = Array.from(
    { length: seedConfigs.targets.expenses },
    () => {
      const category = faker.helpers.arrayElement(EXPENSE_CATEGORY);
      const [min, max] = CATEGORY_AMOUNT_RANGES[category];
      const createdAt = faker.date.between({
        from: daysAgo(90),
        to: new Date(),
      });

      return {
        category,
        amount: faker.number.int({ min, max }),
        note: faker.datatype.boolean(0.6) ? faker.lorem.sentence() : null,
        createdBy: faker.helpers.arrayElement(users).id,
        createdAt,
        deletedAt: faker.datatype.boolean(0.1)
          ? faker.date.between({ from: createdAt, to: new Date() })
          : null,
      };
    }
  );

  const expenses = await insertChunkedReturning(expensesData, (chunk) =>
    db.insert(ExpenseTable).values(chunk).returning()
  );

  console.log(`✅ ${expenses.length} Expenses seeded`);

  return expenses;
}

import {
  createExpenseProcedure,
  deleteExpenseProcedure,
  expenseImpl,
  expenseStatsProcedure,
  listExpenseProcedure,
  updateExpenseProcedure,
} from "./expense.procedure";
import {
  deleteAllExpenseProcedure,
  listExpenseBinProcedure,
  removeAllExpenseProcedure,
  removeExpenseProcedure,
  restoreAllExpenseProcedure,
  restoreExpenseProcedure,
} from "./expenseDelete.procedure";

export const expenseRouter = expenseImpl.router({
  list: listExpenseProcedure,
  listBin: listExpenseBinProcedure,
  stats: expenseStatsProcedure,
  create: createExpenseProcedure,
  update: updateExpenseProcedure,
  delete: deleteExpenseProcedure,
  deleteAll: deleteAllExpenseProcedure,
  restore: restoreExpenseProcedure,
  restoreAll: restoreAllExpenseProcedure,
  remove: removeExpenseProcedure,
  removeAll: removeAllExpenseProcedure,
});

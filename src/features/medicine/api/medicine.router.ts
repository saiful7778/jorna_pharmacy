import {
  createMedicineProcedure,
  listMedicineForSearchProcedure,
  listMedicineProcedure,
  medicineImpl,
  medicineStatsProcedure,
  updateMedicineProcedure,
} from "./medicine.procedure";

export const medicineRouter = medicineImpl.router({
  list: listMedicineProcedure,
  listForSearch: listMedicineForSearchProcedure,
  stats: medicineStatsProcedure,
  create: createMedicineProcedure,
  update: updateMedicineProcedure,
});

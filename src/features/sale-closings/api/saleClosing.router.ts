import {
  listSaleClosingProcedure,
  saleClosingCreateProcedure,
  saleClosingDetailsProcedure,
  saleClosingImpl,
  saleClosingPreviewProcedure,
  saleClosingStatsProcedure,
} from "./saleClosing.procedure";

export const saleClosingRouter = saleClosingImpl.router({
  list: listSaleClosingProcedure,
  preview: saleClosingPreviewProcedure,
  create: saleClosingCreateProcedure,
  stats: saleClosingStatsProcedure,
  details: saleClosingDetailsProcedure,
});

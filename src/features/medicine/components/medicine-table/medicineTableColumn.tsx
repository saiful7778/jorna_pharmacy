import { DataTableColumnHeader } from "#/components/data-table/data-table-column-header";
import { FormatDateCell } from "#/components/FormatDateCell";
import { Badge } from "#/components/ui/badge";
import { Checkbox } from "#/components/ui/checkbox";
import type { ColumnDef } from "#/types/data-table";
import { formatCurrency } from "#/utils/formatCurrency";

import type { ListMedicineContractType } from "../../api/medicine.contract";
import { MedicineExpiryBadge } from "../MedicineExpiryBadge";
import { MedicineTableRowAction } from "./MedicineTableRowAction";

type MedicineRowType =
  ListMedicineContractType["output"]["data"]["data"][number];

export const medicineTableColumn: Array<ColumnDef<MedicineRowType>> = [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        aria-label="Select all medicines on this page"
        checked={table.getIsAllPageRowsSelected()}
        indeterminate={table.getIsSomePageRowsSelected()}
        onCheckedChange={(checked) => table.toggleAllPageRowsSelected(checked)}
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        aria-label={`Select ${row.original.name}`}
        checked={row.getIsSelected()}
        disabled={!row.getCanSelect()}
        onCheckedChange={(checked) => row.toggleSelected(checked)}
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    id: "medicine",
    accessorKey: "name",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} label="Medicine" />
    ),
    cell: ({ row, getValue }) => (
      <div className="max-w-sm min-w-56">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium">
            {getValue<MedicineRowType["name"]>()}
          </span>
          {!row.original.isActive && (
            <Badge variant="secondary">Inactive</Badge>
          )}
          {row.original.minimumStock > 0 &&
            row.original.stock <= row.original.minimumStock && (
              <Badge variant="outline">Low stock</Badge>
            )}
        </div>
        <div className="mt-1 flex flex-col text-xs text-muted-foreground">
          <span>
            {row.original.genericName ?? "No generic name"}
            {row.original.strength ? ` · ${row.original.strength}` : ""}
          </span>
          <span>
            {row.original.company?.name ?? "No company"}
            {row.original.rackLocation
              ? ` · Rack ${row.original.rackLocation}`
              : ""}
          </span>
        </div>
      </div>
    ),
    meta: { label: "Medicine" },
    enableSorting: false,
    enableHiding: false,
  },
  {
    id: "type",
    accessorKey: "type",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} label="Type" />
    ),
    cell: ({ row }) => (
      <span className="text-sm capitalize">
        {row.original.type}
        <span className="text-muted-foreground">
          {" "}
          / {row.original.baseUnit}
        </span>
      </span>
    ),
    meta: { label: "Type" },
    enableSorting: false,
  },
  {
    id: "stock",
    accessorKey: "stock",
    header: ({ column }) => (
      <DataTableColumnHeader
        className="justify-end"
        column={column}
        label="Stock"
      />
    ),
    cell: ({ row }) => {
      const { stock, minimumStock } = row.original;

      if (stock <= 0) {
        return (
          <div className="text-right font-medium text-destructive tabular-nums">
            Out of stock
          </div>
        );
      }

      return (
        <div className="text-right tabular-nums">
          <span className={stock <= minimumStock ? "font-medium" : undefined}>
            {stock}
          </span>
          <span className="text-xs text-muted-foreground">
            {" "}
            / min {minimumStock}
          </span>
        </div>
      );
    },
    meta: { label: "Stock" },
    enableSorting: true,
  },
  {
    id: "sellPerUnit",
    accessorKey: "sellPerUnit",
    header: ({ column }) => (
      <DataTableColumnHeader
        className="justify-end"
        column={column}
        label="Price"
      />
    ),
    cell: ({ getValue }) => {
      const price = getValue<MedicineRowType["sellPerUnit"]>();

      return price === null ? (
        <div className="text-right text-muted-foreground">—</div>
      ) : (
        <div className="text-right tabular-nums">{formatCurrency(price)}</div>
      );
    },
    meta: { label: "Price" },
    enableSorting: false,
  },
  {
    id: "expiryDate",
    accessorKey: "expiryDate",
    header: ({ column }) => (
      <DataTableColumnHeader column={column} label="Expiry" />
    ),
    cell: ({ row }) =>
      row.original.expiryDate ? (
        <div className="flex flex-col gap-1">
          <FormatDateCell
            format="dd MMM, yyyy"
            value={row.original.expiryDate}
            className="text-muted-foreground"
          />
          <MedicineExpiryBadge expiryDate={row.original.expiryDate} />
        </div>
      ) : (
        <span className="text-muted-foreground">No expiry</span>
      ),
    meta: { label: "Expiry" },
    enableSorting: false,
  },
  {
    id: "actions",
    cell: ({ row }) => <MedicineTableRowAction medicineData={row.original} />,
    enableSorting: false,
    enableHiding: false,
  },
];
